import { defineConfig } from 'vite';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const pagesRepoRoot = fileURLToPath(new URL('.', import.meta.url));
const pagesPeercomputeRoot = (() => {
  for (const base of ['../', '../../../', '../../../../']) {
    const candidate = fileURLToPath(new URL(`${base}peercompute/peercompute`, import.meta.url));
    if (existsSync(candidate)) return realpathSync(candidate);
  }
  return fileURLToPath(new URL('../peercompute/peercompute', import.meta.url));
})();
const pagesExotuiRoot = (() => {
  for (const base of ['../', '../../../', '../../../../']) {
    const candidate = fileURLToPath(new URL(`${base}exotui`, import.meta.url));
    if (existsSync(candidate)) return realpathSync(candidate);
  }
  return fileURLToPath(new URL('../exotui', import.meta.url));
})();
// GitHub Pages build of the standalone ULG simulation studio.
// base: './' makes every asset reference relative, so the build works served from any subfolder
// (e.g. https://user.github.io/<repo>/). Output goes to docs/ (GitHub Pages "/docs" source).
const UNUSED_INFERENCE_VIRTUAL_ID = '\0ulg-pages-unused-inference';

function excludeUnusedPeerComputeInference() {
  return {
    name: 'ulg-pages-exclude-unused-peercompute-inference',
    enforce: 'pre',
    resolveId(source, importer) {
      if (
        source.includes('@huggingface/transformers')
        || source.includes('onnxruntime-web')
        || source.includes('peercompute-diffusion-ort')
        || source.includes('@wllama/')
        || source.includes('@kaminos/webgpu-inference-kit')
        || source === 'bun-webgpu'
        || source.endsWith('/runtime/bun_webgpu.ts')
        || source.endsWith('/runtime/bun_webgpu.js')
        || (
          importer && importer.includes('/peercompute/') && !importer.includes('/networkManager/')
          && (
            source.includes('/inference/')
            || source.startsWith('../inference/')
            || source.startsWith('./inference/')
            || source.includes('sf3d')
            || source.includes('ModelInferenceService')
          )
        )
      ) {
        return UNUSED_INFERENCE_VIRTUAL_ID;
      }
      return null;
    },
    load(id) {
      if (id !== UNUSED_INFERENCE_VIRTUAL_ID) return null;
      return `
        export class ModelInferenceService {
          constructor() { throw new Error('ModelInferenceService is not bundled in the ULG physics Pages build.'); }
        }
        export class ResidentModelAdmission {
          constructor() { throw new Error('ResidentModelAdmission is not bundled in the ULG physics Pages build.'); }
        }
        export const diffusionRuntimeDefinition = null;
        export const ggufRuntimeDefinition = null;
        export const meshRuntimeDefinition = null;
        export const sf3dRuntimeDefinition = null;
        export const speechRuntimeDefinition = null;
        export const env = {};
        export const InferenceSession = null;
        export const Tensor = null;
        export async function ensureBunWebGpuInitialized() {}
        export default {};
      `;
    }
  };
}

function emitCompanionWasmForMjsAssets() {
  const generatedDir = resolve(pagesRepoRoot, 'ulg-core/generated');
  return {
    name: 'ulg-pages-emit-companion-wasm',
    generateBundle(_options, bundle) {
      const emittedWasm = new Set();
      for (const [fileName, item] of Object.entries(bundle)) {
        if (!fileName.endsWith('.mjs') || item.type !== 'asset') continue;
        const src = typeof item.source === 'string'
          ? item.source
          : Buffer.from(item.source).toString('utf8');
        for (const match of src.matchAll(/\bnew\s+URL\s*\(\s*(['"`])([^'"`]+\.wasm)\1\s*,\s*import\.meta\.url\s*\)/g)) {
          const wasmName = match[2];
          if (wasmName.includes('/') || wasmName.includes('..')) continue;
          const outPath = `${dirname(fileName)}/${wasmName}`;
          if (emittedWasm.has(outPath)) continue;
          const wasmSrcPath = resolve(generatedDir, wasmName);
          if (existsSync(wasmSrcPath)) {
            emittedWasm.add(outPath);
            this.emitFile({
              type: 'asset',
              fileName: outPath,
              source: readFileSync(wasmSrcPath)
            });
          }
        }
      }
    }
  };
}

export default defineConfig({
  base: './',
  resolve: {
    alias: {
      '@exotui': pagesExotuiRoot,
      '../../../peercompute/peercompute/src/peercompute/core.js': resolve(pagesPeercomputeRoot, 'src/peercompute/core.js')
    },
    dedupe: ['three']
  },
  plugins: [excludeUnusedPeerComputeInference(), emitCompanionWasmForMjsAssets()],
  worker: {
    // The supervised workers are module workers, and the ULG runtime reaches
    // code-split SPH modules that cannot be emitted as one IIFE.
    format: 'es',
    plugins: () => [excludeUnusedPeerComputeInference()]
  },
  build: {
    outDir: 'docs',
    emptyOutDir: true,
    // Page and resident-worker entries share large SPH chunks. Vite's browser
    // module-preload helper dereferences `document`, so it cannot be injected
    // into a chunk that a module worker also imports.
    modulePreload: false,
    rollupOptions: {
      input: {
        pages: fileURLToPath(new URL('./pages.html', import.meta.url)),
        desktop: fileURLToPath(new URL('./desktop.html', import.meta.url)),
        dynamics: fileURLToPath(new URL('./dynamics.html', import.meta.url)),
        workshop: fileURLToPath(new URL('./workshop.html', import.meta.url)),
        nuclearInfrastructure: fileURLToPath(new URL('./nuclear-infrastructure.html', import.meta.url)),
        tokamak: fileURLToPath(new URL('./tokamak.html', import.meta.url)),
        locomotive: fileURLToPath(new URL('./locomotive.html', import.meta.url)),
        elementsLab: fileURLToPath(new URL('./elements-lab.html', import.meta.url)),
        organicLab: fileURLToPath(new URL('./organic-lab.html', import.meta.url)),
        lifeLab: fileURLToPath(new URL('./life-lab.html', import.meta.url)),
        universes: fileURLToPath(new URL('./universes.html', import.meta.url)),
        quantumChipLab: fileURLToPath(
          new URL('./ulg-apps/quantum-chip-lab/quantum-chip-lab.html', import.meta.url)
        ),
        sodiumWaterLab: fileURLToPath(
          new URL('./ulg-apps/sodium-water-lab/sodium-water-lab.html', import.meta.url)
        ),
        peercomputeComputeWorker: resolve(
          pagesPeercomputeRoot,
          'src/peercompute/computeManager/computeWorker.js'
        ),
        peercomputeWorkerTaskHost: resolve(
          pagesPeercomputeRoot,
          'src/peercompute/computeManager/workerTaskHost.js'
        ),
        sphMlsMpmGpuStep: fileURLToPath(
          new URL('./src/runtime/sph/sphMlsMpmGpuStep.js', import.meta.url)
        ),
        ulgMechanicsResidentStageRunner: fileURLToPath(
          new URL('./src/services/ulgMechanicsResidentStage.worker.js', import.meta.url)
        ),
        residentRenderCandidateMailbox: fileURLToPath(
          new URL('./src/visualization/residentRenderCandidateMailbox.js', import.meta.url)
        ),
        webgpuDeviceLimits: fileURLToPath(
          new URL('./src/runtime/webgpuDeviceLimits.js', import.meta.url)
        ),
        webgpuComputeLayout: fileURLToPath(
          new URL('./src/runtime/webgpuComputeLayout.js', import.meta.url)
        ),
        workerOwnedIsosurfacePresenter: fileURLToPath(
          new URL('./src/services/workerOwnedIsosurfacePresenter.js', import.meta.url)
        ),
        workerPresentationOpportunity: fileURLToPath(
          new URL('./src/services/workerPresentationOpportunity.js', import.meta.url)
        ),
        workerOwnedIsosurfaceMotion: fileURLToPath(
          new URL('./src/services/workerOwnedIsosurfaceMotion.js', import.meta.url)
        ),
        schroederWorkerScheduleRouteEvidence: fileURLToPath(
          new URL('./src/runtime/sph/schroederWorkerScheduleRouteEvidence.js', import.meta.url)
        ),
        residentPresentationSubmissionGap: fileURLToPath(
          new URL('./src/runtime/sph/residentPresentationSubmissionGap.js', import.meta.url)
        ),
        sphWorkerPresentationQos: fileURLToPath(
          new URL('./src/runtime/sph/sphWorkerPresentationQos.js', import.meta.url)
        )
      },
      preserveEntrySignatures: 'exports-only',
      output: {
        entryFileNames(chunk) {
          if (chunk.name === 'peercomputeComputeWorker') {
            return 'assets/peercomputeCompute.worker.js';
          }
          if (chunk.name === 'peercomputeWorkerTaskHost') {
            return 'assets/workerTaskHost.js';
          }
          if (chunk.name === 'sphMlsMpmGpuStep') return 'assets/sphMlsMpmGpuStep.js';
          if (chunk.name === 'ulgMechanicsResidentStageRunner') {
            return 'assets/ulgMechanicsResidentStage.worker.js';
          }
          // The offscreen worker is created through an injectable worker
          // factory, so Vite preserves it as a source asset instead of
          // bundling its static imports. Emit those imports at the exact
          // relative locations the copied worker resolves from assets/.
          if (chunk.name === 'residentRenderCandidateMailbox') {
            return 'visualization/residentRenderCandidateMailbox.js';
          }
          if (chunk.name === 'webgpuDeviceLimits') {
            return 'runtime/webgpuDeviceLimits.js';
          }
          if (chunk.name === 'webgpuComputeLayout') {
            return 'runtime/webgpuComputeLayout.js';
          }
          if (chunk.name === 'workerOwnedIsosurfacePresenter') {
            return 'assets/workerOwnedIsosurfacePresenter.js';
          }
          if (chunk.name === 'workerPresentationOpportunity') {
            return 'assets/workerPresentationOpportunity.js';
          }
          if (chunk.name === 'workerOwnedIsosurfaceMotion') {
            return 'assets/workerOwnedIsosurfaceMotion.js';
          }
          if (chunk.name === 'schroederWorkerScheduleRouteEvidence') {
            return 'runtime/sph/schroederWorkerScheduleRouteEvidence.js';
          }
          if (chunk.name === 'residentPresentationSubmissionGap') {
            return 'runtime/sph/residentPresentationSubmissionGap.js';
          }
          if (chunk.name === 'sphWorkerPresentationQos') {
            return 'runtime/sph/sphWorkerPresentationQos.js';
          }
          return 'assets/[name]-[hash].js';
        }
      }
    }
  }
});
