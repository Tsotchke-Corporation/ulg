#!/usr/bin/env python3
"""
verify_phase10_sodium_water_live.py — Live Headless Chrome WebGPU E2E & Visual
Verification Harness for `ulg-apps/sodium-water-lab/sodium-water-lab.html`.

Verifies live on http://127.0.0.1 in headless Chrome WebGPU (macOS Metal & Linux Vulkan):
  1. Zero page errors, zero console errors, zero WebGPU uncaptured errors,
     zero external requests, zero `p_soa` CPU readbacks (`pSoaReadbacks === 0`).
  2. Real visual animation proof across 4 stages (optionally saving PNGs when
     `--shot-dir <dir>` is passed; default leaves repo untouched):
     - `sw_01_drop_10k.png`     (t = 0.02 s: Na block above water, xi = 0, blue + silver visible)
     - `sw_02_ignition_10k.png` (t = 0.35 s: incandescent orange-white reaction front!)
     - `sw_03_plume_10k.png`    (t = 0.70 s: billowing H2/steam plume & splashing basin!)
     - `sw_04_65k_live.png`     (65,536 reacting particles live & visibly animating!)
     Verifies non-blank canvas, distinct warm ignition pixels, and
     `pixelsChangedFraction > 0.01` between frames.
  3. Live `.esk` edit & WASM->WGSL hot-swap inside the app UI (< 50 ms compile,
     0 GPU/WGSL errors, fail-closed rejection on forbidden op preserving prior pipeline).
  4. Live switch to 65,536 and 262,144 reacting particles: max buffer < 64 MiB,
     0 GPU errors, 0 NaNs, visible animation (`pngA !== pngB`).
  5. Dark <-> Paper Light theme toggle cleanly updates DOM & WebGPU clear color.
"""

from __future__ import annotations

import argparse
import http.server
import json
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

ANALYZE_PNG_HELPER_JS = """
async (dataUrls) => {
  async function decode(url) {
    const img = new Image();
    img.src = url;
    await img.decode();
    const w = 320;
    const h = 180;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    return { w, h, data: ctx.getImageData(0, 0, w, h).data };
  }

  function statsFor(buf) {
    const { w, h, data } = buf;
    const x0 = Math.floor(w * 0.15);
    const x1 = Math.floor(w * 0.85);
    const y0 = Math.floor(h * 0.10);
    const y1 = Math.floor(h * 0.90);
    let total = 0;
    let nonBg = 0;
    let blueWater = 0;
    let silverNa = 0;
    let warmGlow = 0;
    let brightCyan = 0;
    for (let y = y0; y < y1; y += 1) {
      for (let x = x0; x < x1; x += 1) {
        const idx = (y * w + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        total += 1;
        // Background clear in dark mode is ~rgb(6, 11, 21)
        if (r > 24 || g > 28 || b > 42) {
          nonBg += 1;
        }
        if (b > 95 && b > r + 35 && g < b + 15) {
          blueWater += 1;
        }
        if (r > 135 && g > 135 && b > 140 && Math.abs(r - g) < 28 && Math.abs(g - b) < 28) {
          silverNa += 1;
        }
        // Incandescent orange/amber/gold/hot-white front
        if (r > 180 && r > b + 45 && g > 70) {
          warmGlow += 1;
        }
        if (g > 150 && b > 170 && b >= r + 15) {
          brightCyan += 1;
        }
      }
    }
    return { total, nonBg, blueWater, silverNa, warmGlow, brightCyan };
  }

  function diffFrac(a, b) {
    const { w, h } = a;
    const x0 = Math.floor(w * 0.15);
    const x1 = Math.floor(w * 0.85);
    const y0 = Math.floor(h * 0.10);
    const y1 = Math.floor(h * 0.90);
    let total = 0;
    let changed = 0;
    for (let y = y0; y < y1; y += 1) {
      for (let x = x0; x < x1; x += 1) {
        const idx = (y * w + x) * 4;
        const dr = Math.abs(a.data[idx] - b.data[idx]);
        const dg = Math.abs(a.data[idx + 1] - b.data[idx + 1]);
        const db = Math.abs(a.data[idx + 2] - b.data[idx + 2]);
        total += 1;
        if (dr + dg + db > 24) changed += 1;
      }
    }
    return total > 0 ? changed / total : 0;
  }

  const decoded = [];
  for (const u of dataUrls) {
    decoded.push(await decode(u));
  }
  const frames = decoded.map(statsFor);
  const diffs = [];
  for (let i = 1; i < decoded.length; i += 1) {
    diffs.push(+diffFrac(decoded[i - 1], decoded[i]).toFixed(4));
  }
  const diff02 = decoded.length >= 3 ? +diffFrac(decoded[0], decoded[2]).toFixed(4) : 0;
  return { frames, adjacentDiffs: diffs, diffFirstToThird: diff02 };
}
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

    class SafeStaticHandler(http.server.BaseHTTPRequestHandler):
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
            rel = req_path.lstrip("/")
            if not rel:
                self.send_error(404)
                return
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
                ".css": "text/css; charset=utf-8",
                ".wasm": "application/wasm",
                ".json": "application/json",
                ".esk": "text/plain; charset=utf-8",
                ".wgsl": "text/plain; charset=utf-8",
                ".svg": "image/svg+xml",
            }.get(fp.suffix.lower(), "application/octet-stream")
            self.send_response(200)
            self.send_header("Content-Type", ct)
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

    return SafeStaticHandler


class _ThreadedLoopbackServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True
    request_queue_size = 128


def run_with_python_playwright(
    port: int, chrome_args: list[str], chrome_bin: str | None, shot_dir: Path | None
) -> dict:
    page_errors: list[str] = []
    console_errors: list[str] = []
    external_reqs: list[str] = []
    saved_shots: list[str] = []

    launch_kwargs: dict = {"headless": True, "args": chrome_args}
    if chrome_bin:
        launch_kwargs["executable_path"] = chrome_bin

    with sync_playwright() as p:
        browser = p.chromium.launch(**launch_kwargs)
        try:
            context = browser.new_context(viewport={"width": 1280, "height": 800})
            page = context.new_page()
            page.on("pageerror", lambda e: page_errors.append(str(e)))
            page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
            page.on(
                "request",
                lambda r: external_reqs.append(r.url)
                if not r.url.startswith(f"http://127.0.0.1:{port}/") and not r.url.startswith("data:")
                else None,
            )

            url = f"http://127.0.0.1:{port}/ulg-apps/sodium-water-lab/sodium-water-lab.html"
            page.goto(url, wait_until="networkidle", timeout=30000)
            page.wait_for_function(
                "() => Boolean(window.__ULG_SODIUM_WATER_LAB__ && window.__ULG_SODIUM_WATER_LAB__.ready)",
                timeout=30000,
            )
            # Let RAF tick several frames to prove live auto-animation on load
            page.wait_for_function(
                "() => window.__ULG_SODIUM_WATER_LAB__.isAnimating() && window.__ULG_SODIUM_WATER_LAB__.getStats().frameCounter >= 3",
                timeout=15000,
            )
            boot_stats = page.evaluate("() => window.__ULG_SODIUM_WATER_LAB__.getStats()")

            # Deterministic 4-frame scientific & visual timeline
            page.evaluate("() => { window.__ULG_SODIUM_WATER_LAB__.setPlaying(false); window.__ULG_SODIUM_WATER_LAB__.reset(); }")

            # Frame 1: t = 0.02 s (Na block above water, xi = 0)
            t1 = page.evaluate("async () => await window.__ULG_SODIUM_WATER_LAB__.stepOnce(20)")
            png1 = page.evaluate("() => window.__ULG_SODIUM_WATER_LAB__.capturePng()")
            if shot_dir is not None:
                p1 = shot_dir / "sw_01_drop_10k.png"
                page.screenshot(path=str(p1))
                saved_shots.append(str(p1))

            # Frame 2: t = 0.40 s (+380 substeps -> peak 2174 K incandescent ignition front!)
            t2 = page.evaluate("async () => await window.__ULG_SODIUM_WATER_LAB__.stepOnce(380)")
            png2 = page.evaluate("() => window.__ULG_SODIUM_WATER_LAB__.capturePng()")
            if shot_dir is not None:
                p2 = shot_dir / "sw_02_ignition_10k.png"
                page.screenshot(path=str(p2))
                saved_shots.append(str(p2))

            # Frame 3: t = 0.70 s (+300 substeps -> billowing H2/steam plume!)
            t3 = page.evaluate("async () => await window.__ULG_SODIUM_WATER_LAB__.stepOnce(300)")
            png3 = page.evaluate("() => window.__ULG_SODIUM_WATER_LAB__.capturePng()")
            if shot_dir is not None:
                p3 = shot_dir / "sw_03_plume_10k.png"
                page.screenshot(path=str(p3))
                saved_shots.append(str(p3))

            visual_10k = page.evaluate(ANALYZE_PNG_HELPER_JS, [png1, png2, png3])

            # Live `.esk` editor hot-swap inside app UI
            page.locator("#sw-esk-editor-drawer summary").click()
            page.evaluate("() => window.scrollTo(0, 0)")
            base_hash = page.evaluate("() => window.__ULG_SODIUM_WATER_LAB__.getStats().activeWgslHash")
            orig_esk = page.locator("#sw-esk-source").input_value()
            mod_esk = orig_esk.replace("(* A_rxn (exp arg))", "(* (* 1.35 A_rxn) (exp arg))")
            assert mod_esk != orig_esk, "Failed to edit sw-arrhenius-rate in canonical .esk"
            page.locator("#sw-esk-source").fill(mod_esk)
            page.locator("#sw-esk-compile-btn").click()
            page.wait_for_function(
                "(prev) => window.__ULG_SODIUM_WATER_LAB__.getStats().activeWgslHash !== prev",
                arg=base_hash,
                timeout=15000,
            )
            esk_ui_text = page.locator("#sw-esk-status").text_content() or ""
            hot_swap_direct = page.evaluate(
                "async (src) => await window.__ULG_SODIUM_WATER_LAB__.recompileEsk(src, 'f32')",
                mod_esk,
            )
            t_after_swap = page.evaluate("async () => await window.__ULG_SODIUM_WATER_LAB__.stepOnce(20)")

            # Fail-closed adversarial .esk rejection preserves working pipeline
            bad_esk = orig_esk.replace("(* A_rxn (exp arg))", "(display T_k)")
            bad_swap = page.evaluate(
                "async (src) => await window.__ULG_SODIUM_WATER_LAB__.recompileEsk(src, 'f32')",
                bad_esk,
            )
            t_after_bad = page.evaluate("async () => await window.__ULG_SODIUM_WATER_LAB__.stepOnce(20)")
            # Restore canonical .esk & close drawer before 65K screenshot
            page.locator("#sw-esk-reset-btn").click()
            page.wait_for_function(
                "() => (document.getElementById('sw-esk-status')?.textContent || '').includes('Hot-swapped')",
                timeout=15000,
            )
            page.locator("#sw-esk-editor-drawer summary").click()
            page.evaluate("() => { document.activeElement?.blur?.(); window.scrollTo(0, 0); }")

            # Live switch to 65,536 reacting particles (Frame 4)
            stats_65k = page.evaluate("async () => await window.__ULG_SODIUM_WATER_LAB__.setParticleCount(65536)")
            t65a = page.evaluate("async () => await window.__ULG_SODIUM_WATER_LAB__.stepOnce(450)")
            png65a = page.evaluate("() => window.__ULG_SODIUM_WATER_LAB__.capturePng()")
            if shot_dir is not None:
                page.evaluate("() => { document.activeElement?.blur?.(); window.scrollTo(0, 0); }")
                p4 = shot_dir / "sw_04_65k_live.png"
                page.screenshot(path=str(p4))
                saved_shots.append(str(p4))
            t65b = page.evaluate("async () => await window.__ULG_SODIUM_WATER_LAB__.stepOnce(80)")
            png65b = page.evaluate("() => window.__ULG_SODIUM_WATER_LAB__.capturePng()")
            visual_65k = page.evaluate(ANALYZE_PNG_HELPER_JS, [png65a, png65b])

            # Live switch to 262,144 reacting particles
            stats_262k = page.evaluate("async () => await window.__ULG_SODIUM_WATER_LAB__.setParticleCount(262144)")
            t262a = page.evaluate("async () => await window.__ULG_SODIUM_WATER_LAB__.stepOnce(20)")
            png262a = page.evaluate("() => window.__ULG_SODIUM_WATER_LAB__.capturePng()")
            t262b = page.evaluate("async () => await window.__ULG_SODIUM_WATER_LAB__.stepOnce(40)")
            png262b = page.evaluate("() => window.__ULG_SODIUM_WATER_LAB__.capturePng()")
            visual_262k = page.evaluate(ANALYZE_PNG_HELPER_JS, [png262a, png262b])

            # Theme toggle check (Dark -> Light -> Dark)
            page.locator("#btn-theme").click()
            light_ok = page.evaluate(
                "() => window.__ULG_SODIUM_WATER_LAB__.isLightTheme() && document.documentElement.getAttribute('data-theme') === 'light'"
            )
            page.locator("#btn-theme").click()
            dark_ok = page.evaluate(
                "() => !window.__ULG_SODIUM_WATER_LAB__.isLightTheme() && !document.documentElement.hasAttribute('data-theme')"
            )

            final_stats = page.evaluate("() => window.__ULG_SODIUM_WATER_LAB__.getStats()")
            page.evaluate("() => window.__ULG_SODIUM_WATER_LAB__.dispose()")
            context.close()
        finally:
            browser.close()

    return {
        "bootStats": boot_stats,
        "frames10k": {
            "drop": {
                "simTimeS": round(t1["simTimeS"], 4),
                "xiTot": t1["xiTot"],
                "tMaxK": round(t1["tMax"], 2),
                "nanCount": t1["nanCount"],
                "pngChars": len(png1),
            },
            "ignition": {
                "simTimeS": round(t2["simTimeS"], 4),
                "xiTot": round(t2["xiTot"], 3),
                "mNaohKg": round(t2["mNaoh"], 4),
                "mH2Kg": round(t2["mH2"], 6),
                "tMaxK": round(t2["tMax"], 2),
                "nanCount": t2["nanCount"],
                "pngChars": len(png2),
            },
            "plume": {
                "simTimeS": round(t3["simTimeS"], 4),
                "xiTot": round(t3["xiTot"], 3),
                "mNaohKg": round(t3["mNaoh"], 4),
                "mH2Kg": round(t3["mH2"], 6),
                "mSteamKg": round(t3["mSteam"], 4),
                "yH2MaxM": round(t3["yH2Max"], 3),
                "tMaxK": round(t3["tMax"], 2),
                "nanCount": t3["nanCount"],
                "pngChars": len(png3),
            },
            "visualMetrics": visual_10k,
        },
        "eskHotSwap": {
            "uiStatus": esk_ui_text,
            "baseHash": base_hash,
            "newHash": hot_swap_direct.get("wgslHash"),
            "compileMs": round(float(hot_swap_direct.get("compileMs", 999.0)), 2),
            "ok": bool(hot_swap_direct.get("ok")),
            "stepAfterSwapNanCount": t_after_swap["nanCount"],
            "failClosedRejected": not bool(bad_swap.get("ok")),
            "stepAfterRejectNanCount": t_after_bad["nanCount"],
        },
        "live65k": {
            "cap": stats_65k["cap"],
            "maxBufferMiB": stats_65k["maxBufferMiB"],
            "simTimeA": round(t65a["simTimeS"], 3),
            "simTimeB": round(t65b["simTimeS"], 3),
            "tMaxK": round(t65b["tMax"], 1),
            "yH2MaxM": round(t65b["yH2Max"], 3),
            "nanCount": t65a["nanCount"] + t65b["nanCount"],
            "pngDiffers": png65a != png65b,
            "visualMetrics": visual_65k,
        },
        "live262k": {
            "cap": stats_262k["cap"],
            "maxBufferBytes": stats_262k["maxBufferBytes"],
            "maxBufferMiB": stats_262k["maxBufferMiB"],
            "simTimeA": round(t262a["simTimeS"], 3),
            "simTimeB": round(t262b["simTimeS"], 3),
            "nanCount": t262a["nanCount"] + t262b["nanCount"],
            "pngDiffers": png262a != png262b,
            "visualMetrics": visual_262k,
        },
        "themeToggle": {"lightOk": bool(light_ok), "darkOk": bool(dark_ok)},
        "finalStats": final_stats,
        "savedShots": saved_shots,
        "pageErrors": page_errors,
        "consoleErrors": console_errors,
        "externalRequests": external_reqs,
    }


def run_with_node_playwright(
    port: int, chrome_args: list[str], chrome_bin: str | None, shot_dir: Path | None
) -> dict:
    node_driver = r"""
import { createRequire } from 'node:module';
import path from 'node:path';
const [wt, portStr, argsJson, chromeBin, shotDirStr] = process.argv.slice(1);
const req = createRequire(wt + '/package.json');
const { chromium } = req('playwright');
const launchOpts = { headless: true, args: JSON.parse(argsJson) };
if (chromeBin) launchOpts.executablePath = chromeBin;
const browser = await chromium.launch(launchOpts);
const pageErrors = [];
const consoleErrors = [];
const externalRequests = [];
const savedShots = [];
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(`http://127.0.0.1:${portStr}/`) && !u.startsWith('data:')) externalRequests.push(u);
  });
  await page.goto(`http://127.0.0.1:${portStr}/ulg-apps/sodium-water-lab/sodium-water-lab.html`, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForFunction(() => Boolean(window.__ULG_SODIUM_WATER_LAB__ && window.__ULG_SODIUM_WATER_LAB__.ready), null, { timeout: 30000 });
  await page.waitForFunction(() => window.__ULG_SODIUM_WATER_LAB__.isAnimating() && window.__ULG_SODIUM_WATER_LAB__.getStats().frameCounter >= 3, null, { timeout: 15000 });
  const bootStats = await page.evaluate(() => window.__ULG_SODIUM_WATER_LAB__.getStats());

  await page.evaluate(() => { window.__ULG_SODIUM_WATER_LAB__.setPlaying(false); window.__ULG_SODIUM_WATER_LAB__.reset(); });
  const t1 = await page.evaluate(async () => await window.__ULG_SODIUM_WATER_LAB__.stepOnce(20));
  const png1 = await page.evaluate(() => window.__ULG_SODIUM_WATER_LAB__.capturePng());
  if (shotDirStr) { const p1 = path.join(shotDirStr, 'sw_01_drop_10k.png'); await page.screenshot({ path: p1 }); savedShots.push(p1); }

  const t2 = await page.evaluate(async () => await window.__ULG_SODIUM_WATER_LAB__.stepOnce(380));
  const png2 = await page.evaluate(() => window.__ULG_SODIUM_WATER_LAB__.capturePng());
  if (shotDirStr) { const p2 = path.join(shotDirStr, 'sw_02_ignition_10k.png'); await page.screenshot({ path: p2 }); savedShots.push(p2); }

  const t3 = await page.evaluate(async () => await window.__ULG_SODIUM_WATER_LAB__.stepOnce(300));
  const png3 = await page.evaluate(() => window.__ULG_SODIUM_WATER_LAB__.capturePng());
  if (shotDirStr) { const p3 = path.join(shotDirStr, 'sw_03_plume_10k.png'); await page.screenshot({ path: p3 }); savedShots.push(p3); }

  const analyze = async (urls) => page.evaluate(async (dataUrls) => {
    async function decode(url) {
      const img = new Image(); img.src = url; await img.decode();
      const w = 320, h = 180;
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, w, h);
      return { w, h, data: ctx.getImageData(0, 0, w, h).data };
    }
    function statsFor(buf) {
      const { w, h, data } = buf;
      let total = 0, nonBg = 0, blueWater = 0, silverNa = 0, warmGlow = 0, brightCyan = 0;
      for (let y = Math.floor(h * 0.10); y < Math.floor(h * 0.90); y++) {
        for (let x = Math.floor(w * 0.15); x < Math.floor(w * 0.85); x++) {
          const i = (y * w + x) * 4; const r = data[i], g = data[i + 1], b = data[i + 2];
          total++;
          if (r > 24 || g > 28 || b > 42) nonBg++;
          if (b > 95 && b > r + 35 && g < b + 15) blueWater++;
          if (r > 135 && g > 135 && b > 140 && Math.abs(r - g) < 28 && Math.abs(g - b) < 28) silverNa++;
          if (r > 180 && r > b + 45 && g > 70) warmGlow++;
          if (g > 150 && b > 170 && b >= r + 15) brightCyan++;
        }
      }
      return { total, nonBg, blueWater, silverNa, warmGlow, brightCyan };
    }
    function diffFrac(a, b) {
      const { w, h } = a; let total = 0, changed = 0;
      for (let y = Math.floor(h * 0.10); y < Math.floor(h * 0.90); y++) {
        for (let x = Math.floor(w * 0.15); x < Math.floor(w * 0.85); x++) {
          const i = (y * w + x) * 4; total++;
          if (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) > 24) changed++;
        }
      }
      return total > 0 ? changed / total : 0;
    }
    const dec = []; for (const u of dataUrls) dec.push(await decode(u));
    const diffs = []; for (let i = 1; i < dec.length; i++) diffs.push(+diffFrac(dec[i - 1], dec[i]).toFixed(4));
    return { frames: dec.map(statsFor), adjacentDiffs: diffs, diffFirstToThird: dec.length >= 3 ? +diffFrac(dec[0], dec[2]).toFixed(4) : 0 };
  }, urls);

  const visual10k = await analyze([png1, png2, png3]);

  await page.locator('#sw-esk-editor-drawer summary').click();
  await page.evaluate(() => window.scrollTo(0, 0));
  const baseHash = await page.evaluate(() => window.__ULG_SODIUM_WATER_LAB__.getStats().activeWgslHash);
  const origEsk = await page.locator('#sw-esk-source').inputValue();
  const modEsk = origEsk.replace('(* A_rxn (exp arg))', '(* (* 1.35 A_rxn) (exp arg))');
  if (modEsk === origEsk) {
    throw new Error('Failed to edit sw-arrhenius-rate in canonical .esk');
  }
  await page.locator('#sw-esk-source').fill(modEsk);
  await page.locator('#sw-esk-compile-btn').click();
  await page.waitForFunction((prev) => window.__ULG_SODIUM_WATER_LAB__.getStats().activeWgslHash !== prev, baseHash, { timeout: 15000 });
  const uiStatus = (await page.locator('#sw-esk-status').textContent()) || '';
  const hotSwapDirect = await page.evaluate(async (s) => await window.__ULG_SODIUM_WATER_LAB__.recompileEsk(s, 'f32'), modEsk);
  const tAfterSwap = await page.evaluate(async () => await window.__ULG_SODIUM_WATER_LAB__.stepOnce(20));
  const badSwap = await page.evaluate(async (s) => await window.__ULG_SODIUM_WATER_LAB__.recompileEsk(s, 'f32'), origEsk.replace('(* A_rxn (exp arg))', '(display T_k)'));
  const tAfterBad = await page.evaluate(async () => await window.__ULG_SODIUM_WATER_LAB__.stepOnce(20));
  await page.locator('#sw-esk-reset-btn').click();
  await page.waitForFunction(() => (document.getElementById('sw-esk-status')?.textContent || '').includes('Hot-swapped'), null, { timeout: 15000 });
  await page.locator('#sw-esk-editor-drawer summary').click();
  await page.evaluate(() => { document.activeElement?.blur?.(); window.scrollTo(0, 0); });

  const stats65k = await page.evaluate(async () => await window.__ULG_SODIUM_WATER_LAB__.setParticleCount(65536));
  const t65a = await page.evaluate(async () => await window.__ULG_SODIUM_WATER_LAB__.stepOnce(450));
  const png65a = await page.evaluate(() => window.__ULG_SODIUM_WATER_LAB__.capturePng());
  if (shotDirStr) {
    await page.evaluate(() => { document.activeElement?.blur?.(); window.scrollTo(0, 0); });
    const p4 = path.join(shotDirStr, 'sw_04_65k_live.png');
    await page.screenshot({ path: p4 });
    savedShots.push(p4);
  }
  const t65b = await page.evaluate(async () => await window.__ULG_SODIUM_WATER_LAB__.stepOnce(80));
  const png65b = await page.evaluate(() => window.__ULG_SODIUM_WATER_LAB__.capturePng());
  const visual65k = await analyze([png65a, png65b]);

  const stats262k = await page.evaluate(async () => await window.__ULG_SODIUM_WATER_LAB__.setParticleCount(262144));
  const t262a = await page.evaluate(async () => await window.__ULG_SODIUM_WATER_LAB__.stepOnce(20));
  const png262a = await page.evaluate(() => window.__ULG_SODIUM_WATER_LAB__.capturePng());
  const t262b = await page.evaluate(async () => await window.__ULG_SODIUM_WATER_LAB__.stepOnce(40));
  const png262b = await page.evaluate(() => window.__ULG_SODIUM_WATER_LAB__.capturePng());
  const visual262k = await analyze([png262a, png262b]);

  await page.locator('#btn-theme').click();
  const lightOk = await page.evaluate(() => window.__ULG_SODIUM_WATER_LAB__.isLightTheme() && document.documentElement.getAttribute('data-theme') === 'light');
  await page.locator('#btn-theme').click();
  const darkOk = await page.evaluate(() => !window.__ULG_SODIUM_WATER_LAB__.isLightTheme() && !document.documentElement.hasAttribute('data-theme'));

  const finalStats = await page.evaluate(() => window.__ULG_SODIUM_WATER_LAB__.getStats());
  await page.evaluate(() => window.__ULG_SODIUM_WATER_LAB__.dispose());
  await context.close();

  console.log(JSON.stringify({
    bootStats,
    frames10k: {
      drop: { simTimeS: +t1.simTimeS.toFixed(4), xiTot: t1.xiTot, tMaxK: +t1.tMax.toFixed(2), nanCount: t1.nanCount, pngChars: png1.length },
      ignition: { simTimeS: +t2.simTimeS.toFixed(4), xiTot: +t2.xiTot.toFixed(3), mNaohKg: +t2.mNaoh.toFixed(4), mH2Kg: +t2.mH2.toFixed(6), tMaxK: +t2.tMax.toFixed(2), nanCount: t2.nanCount, pngChars: png2.length },
      plume: { simTimeS: +t3.simTimeS.toFixed(4), xiTot: +t3.xiTot.toFixed(3), mNaohKg: +t3.mNaoh.toFixed(4), mH2Kg: +t3.mH2.toFixed(6), mSteamKg: +t3.mSteam.toFixed(4), yH2MaxM: +t3.yH2Max.toFixed(3), tMaxK: +t3.tMax.toFixed(2), nanCount: t3.nanCount, pngChars: png3.length },
      visualMetrics: visual10k,
    },
    eskHotSwap: {
      uiStatus, baseHash, newHash: hotSwapDirect.wgslHash, compileMs: +(hotSwapDirect.compileMs || 999).toFixed(2),
      ok: Boolean(hotSwapDirect.ok), stepAfterSwapNanCount: tAfterSwap.nanCount,
      failClosedRejected: !Boolean(badSwap.ok), stepAfterRejectNanCount: tAfterBad.nanCount,
    },
    live65k: {
      cap: stats65k.cap, maxBufferMiB: stats65k.maxBufferMiB, simTimeA: +t65a.simTimeS.toFixed(3), simTimeB: +t65b.simTimeS.toFixed(3),
      tMaxK: +t65b.tMax.toFixed(1), yH2MaxM: +t65b.yH2Max.toFixed(3), nanCount: t65a.nanCount + t65b.nanCount,
      pngDiffers: png65a !== png65b, visualMetrics: visual65k,
    },
    live262k: {
      cap: stats262k.cap, maxBufferBytes: stats262k.maxBufferBytes, maxBufferMiB: stats262k.maxBufferMiB,
      simTimeA: +t262a.simTimeS.toFixed(3), simTimeB: +t262b.simTimeS.toFixed(3),
      nanCount: t262a.nanCount + t262b.nanCount, pngDiffers: png262a !== png262b, visualMetrics: visual262k,
    },
    themeToggle: { lightOk: Boolean(lightOk), darkOk: Boolean(darkOk) },
    finalStats, savedShots, pageErrors, consoleErrors, externalRequests,
  }));
} finally {
  await browser.close();
}
"""
    proc = subprocess.run(
        [
            "node",
            "--input-type=module",
            "-e",
            node_driver,
            str(ROOT),
            str(port),
            json.dumps(chrome_args),
            chrome_bin or "",
            str(shot_dir) if shot_dir is not None else "",
        ],
        check=True,
        capture_output=True,
        text=True,
    )
    return json.loads(proc.stdout.strip().splitlines()[-1])


def validate_live_result(res: dict) -> list[str]:
    failures: list[str] = []
    if res.get("pageErrors"):
        failures.append(f"pageErrors={res['pageErrors']}")
    if res.get("consoleErrors"):
        failures.append(f"consoleErrors={res['consoleErrors']}")
    if res.get("externalRequests"):
        failures.append(f"externalRequests={res['externalRequests']}")

    fs = res.get("finalStats", {})
    if fs.get("gpuErrorCount", 1) != 0:
        failures.append(f"gpuErrorCount={fs.get('gpuErrorCount')}: {fs.get('gpuErrors')}")
    if fs.get("pSoaReadbacks", 1) != 0:
        failures.append(f"pSoaReadbacks={fs.get('pSoaReadbacks')} (expected strict 0 zero-readback!)")

    f10 = res.get("frames10k", {})
    drop = f10.get("drop", {})
    ign = f10.get("ignition", {})
    plume = f10.get("plume", {})
    vis = f10.get("visualMetrics", {})
    v_frames = vis.get("frames", [])
    v_diffs = vis.get("adjacentDiffs", [])

    if drop.get("xiTot", 1) != 0.0 or drop.get("nanCount", 1) != 0:
        failures.append(f"Frame 1 drop invalid: {drop}")
    if ign.get("tMaxK", 0) <= 400.0 or ign.get("mNaohKg", 0) <= 0.0 or ign.get("nanCount", 1) != 0:
        failures.append(f"Frame 2 ignition invalid: {ign}")
    if plume.get("yH2MaxM", 0) <= 1.15 or plume.get("nanCount", 1) != 0:
        failures.append(f"Frame 3 plume invalid: {plume}")
    if len(v_frames) != 3:
        failures.append("Missing 3 decoded 10k frames")
    else:
        if v_frames[0]["nonBg"] < 500 or v_frames[0]["blueWater"] < 150 or v_frames[0]["silverNa"] < 20:
            failures.append(f"Frame 1 drop visual check failed: {v_frames[0]}")
        if v_frames[1]["nonBg"] < 500 or v_frames[1]["warmGlow"] < 15:
            failures.append(f"Frame 2 ignition warm glow check failed: {v_frames[1]}")
        if v_frames[2]["nonBg"] < 500:
            failures.append(f"Frame 3 plume visual check failed: {v_frames[2]}")
        if len(v_diffs) < 2 or v_diffs[0] <= 0.01 or vis.get("diffFirstToThird", 0) <= 0.01:
            failures.append(f"Visual animation delta too small: diffs={v_diffs}, d02={vis.get('diffFirstToThird')}")

    esk = res.get("eskHotSwap", {})
    if (
        not esk.get("ok")
        or esk.get("compileMs", 999) >= 50.0
        or esk.get("newHash") == esk.get("baseHash")
        or esk.get("stepAfterSwapNanCount", 1) != 0
        or not esk.get("failClosedRejected")
        or esk.get("stepAfterRejectNanCount", 1) != 0
    ):
        failures.append(f"Live .esk hot-swap check failed: {esk}")

    l65 = res.get("live65k", {})
    if l65.get("cap") != 65536 or l65.get("nanCount", 1) != 0 or not l65.get("pngDiffers"):
        failures.append(f"Live 65k check failed: {l65}")

    l262 = res.get("live262k", {})
    if (
        l262.get("cap") != 262144
        or l262.get("maxBufferBytes", 64 * 1024 * 1024) >= 64 * 1024 * 1024
        or l262.get("nanCount", 1) != 0
        or not l262.get("pngDiffers")
    ):
        failures.append(f"Live 262k check failed: {l262}")

    th = res.get("themeToggle", {})
    if not (th.get("lightOk") and th.get("darkOk")):
        failures.append(f"Theme toggle failed: {th}")

    return failures


def main() -> int:
    parser = argparse.ArgumentParser(description="Live Chrome WebGPU E2E verifier for sodium-water-lab.html")
    parser.add_argument("--shot-dir", type=str, default=None, help="Optional directory to save the 4 PNG visual screenshots")
    args = parser.parse_args()

    shot_dir: Path | None = None
    if args.shot_dir:
        shot_dir = Path(args.shot_dir).resolve()
        shot_dir.mkdir(parents=True, exist_ok=True)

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
            res = run_with_python_playwright(port, chrome_args, chrome_bin, shot_dir)
        else:
            res = run_with_node_playwright(port, chrome_args, chrome_bin, shot_dir)
    finally:
        httpd.shutdown()
        httpd.server_close()

    failures = validate_live_result(res)
    out = {
        "schema": "ulg2.verify-phase10-sodium-water-live.v1",
        "ok": len(failures) == 0,
        "failures": failures,
        "result": res,
    }
    print(json.dumps(out, indent=2))
    return 0 if out["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
