#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const strictMode = args.includes('--strict');
const jsonOutput = args.includes('--json');
const moonlabOnly = args.includes('--moonlab-only');
const eshkolOnly = args.includes('--eshkol-only');
const SIBLING_ROOT_CANDIDATES = Object.freeze(['../', '../../../', '../../../../']);

function resolveProjectsRoot() {
  const explicit = valueFor('--projects-root') || process.env.ULG_PROJECTS_ROOT;
  if (explicit) return path.resolve(explicit);
  for (const rel of SIBLING_ROOT_CANDIDATES) {
    const candidate = path.resolve(repoRoot, rel);
    if (
      existsSync(path.join(candidate, 'eshkol'))
      || existsSync(path.join(candidate, 'moonlab'))
      || existsSync(path.join(candidate, 'quantum_simulator'))
      || existsSync(path.join(candidate, 'peercompute'))
    ) {
      return candidate;
    }
  }
  return path.resolve(repoRoot, '..');
}

function resolveMoonLabCoreRoot(rootDir) {
  const candidates = [
    path.join(rootDir, 'moonlab', 'bindings', 'javascript', 'packages', 'core'),
    path.join(rootDir, 'quantum_simulator', 'bindings', 'javascript', 'packages', 'core')
  ];
  for (const candidate of candidates) {
    if (existsSync(path.join(candidate, 'dist', 'moonlab.wasm')) || existsSync(path.join(candidate, 'references'))) {
      return candidate;
    }
  }
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return candidates[0];
}

const projectsRoot = resolveProjectsRoot();
const createdAt = valueFor('--created-at') || process.env.ULG_STAGE_CREATED_AT || null;

const moonlabCoreRoot = resolveMoonLabCoreRoot(projectsRoot);
const eshkolRoot = path.join(projectsRoot, 'eshkol');
const ulgCoreGeneratedDir = path.join(repoRoot, 'ulg-core', 'generated');
const ulgCoreOperatorsDir = path.join(repoRoot, 'ulg-core', 'operators');
const ulgCoreTargetDir = path.join(repoRoot, 'public', 'service-assets', 'ulg-core');
const eshkolServiceRootDir = path.join(repoRoot, 'public', 'service-assets', 'eshkol');
const eshkolVmTargetDir = path.join(eshkolServiceRootDir, 'vm');
const moonlabTargetDir = path.join(repoRoot, 'public', 'service-assets', 'moonlab');
const moonlabReferenceSuiteTarget = path.join(moonlabTargetDir, 'magnetar-reference-contracts.json');
const moonlabWebGpuParityScopeTarget = path.join(moonlabTargetDir, 'webgpu-complex64-parity-scope.json');
const moonlabWebGpuParityHandoffSummaryTarget =
  path.join(moonlabTargetDir, 'webgpu-complex64-parity-handoff-summary.json');
const eshkolClosureBundleName = 'magnetar-closure';
const eshkolTargetDir = path.join(repoRoot, 'public', 'service-assets', 'eshkol', 'closures', eshkolClosureBundleName);
const SHA256_DIGEST_PATTERN = /^sha256:[a-f0-9]{64}$/;
const ESHKOL_PRODUCTION_HANDLER_BOUNDARY_SCHEMA = 'eshkol.ulg.production-handler-boundary.v0';
const ESHKOL_PRODUCTION_HANDLER_IMPLEMENTATION_SCHEMA = 'eshkol.ulg.production-handler-implementation.v0';
const ESHKOL_PRODUCTION_HANDLER_RUNTIME_EXECUTION_SCHEMA =
  'eshkol.ulg.production-handler-runtime-execution.v0';
const ESHKOL_FULL_PHYSICS_VALIDATION_REQUIREMENTS_SCHEMA =
  'eshkol.ulg.full-physics-validation-requirements.v0';
const ESHKOL_PRODUCTION_HANDLER_DISPATCH_PREFLIGHT_SCHEMA = 'eshkol.ulg.production-handler-dispatch-preflight.v0';
const ESHKOL_PRODUCTION_HANDLER_DISPATCH_PREFLIGHT_CHECK_SUMMARY_SCHEMA =
  'eshkol.ulg.production-handler-dispatch-preflight-check-summary.v0';
const PEERCOMPUTE_DISPATCH_HANDLER_CONTEXT_SCHEMA = 'peercompute.ulg.dispatch-service-handler-context.v0';
const ESHKOL_PRODUCTION_HOST_IMPORT_CANDIDATE_SCHEMA = 'eshkol.ulg.production-host-import-candidate.v0';
const ESHKOL_PRODUCTION_CANDIDATE_RUNTIME_PROBE_SCHEMA = 'eshkol.ulg.production-candidate-runtime-probe.v0';
const MOONLAB_WEBGPU_BROWSER_BACKEND_PREFLIGHT_SCHEMA = 'moonlab.webgpu.complex64-browser-backend-preflight.v0';
const MOONLAB_WEBGPU_COMPLEX64_PARITY_HANDOFF_SUMMARY_SCHEMA =
  'moonlab.webgpu.complex64-parity-handoff-summary.v0';
const MOONLAB_NATIVE_OPERATION_REQUIRED_DECLARATIONS = Object.freeze([
  'hadamard',
  'pauli_x',
  'pauli_z',
  'cnot'
]);
const MOONLAB_WEBGPU_COMPLEX64_REQUIRED_COVERAGE = Object.freeze([
  ...MOONLAB_NATIVE_OPERATION_REQUIRED_DECLARATIONS,
  'compute_probabilities'
]);

function valueFor(name) {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : null;
}

function ensureFile(filePath, label) {
  if (!existsSync(filePath)) {
    throw new Error(`${label} not found: ${filePath}`);
  }
}

function copyAsset(
  source,
  target,
  label,
  { optional = false, dryRunAction = 'would-copy', copyAction = 'copied' } = {}
) {
  if (!existsSync(source)) {
    if (optional && !strictMode) {
      return {
        label,
        source,
        target,
        byteLength: null,
        action: 'skipped-optional-missing',
        reason: `${label} not built/present at ${source}`
      };
    }
    ensureFile(source, label);
  }
  if (!dryRun) {
    mkdirSync(path.dirname(target), { recursive: true });
    copyFileSync(source, target);
  }
  return {
    label,
    source,
    target,
    byteLength: statSync(source).size,
    action: dryRun ? dryRunAction : copyAction
  };
}

function gitHeadDescribe(cwd) {
  const rev = spawnSync('git', ['-C', cwd, 'rev-parse', '--short=9', 'HEAD'], { encoding: 'utf8' });
  const desc = spawnSync('git', ['-C', cwd, 'describe', '--tags', '--always'], { encoding: 'utf8' });
  const sha = rev.status === 0 ? rev.stdout.trim() : 'unknown';
  const tag = desc.status === 0 ? desc.stdout.trim() : sha;
  return { sha, tag };
}

function resolveEshkolStaticDir() {
  const candidates = [
    path.join(eshkolRoot, 'site', 'static'),
    ...SIBLING_ROOT_CANDIDATES.map((rel) => path.resolve(repoRoot, rel, 'eshkol', 'site', 'static'))
  ];
  for (const dir of candidates) {
    if (existsSync(path.join(dir, 'eshkol-vm.js')) && existsSync(path.join(dir, 'eshkol-vm.wasm'))) {
      return dir;
    }
  }
  for (const dir of candidates) {
    if (existsSync(dir)) return dir;
  }
  return candidates[0];
}

function stageEshkolVmAssets() {
  const staticDir = resolveEshkolStaticDir();
  const vmEshkolRepoRoot = path.resolve(staticDir, '..', '..');
  const vmFiles = [
    ['eshkol-vm.js', 'Eshkol browser VM JS loader'],
    ['eshkol-vm.wasm', 'Eshkol browser VM WASM'],
    ['eshkol-vm-modules.js', 'Eshkol browser VM stdlib module pack'],
    ['eshkol-webgpu.js', 'Eshkol browser WebGPU compute bridge']
  ];
  const staged = vmFiles.map(([fileName, label]) =>
    copyAsset(
      path.join(staticDir, fileName),
      path.join(eshkolVmTargetDir, fileName),
      label,
      { optional: true }
    )
  );
  if (!dryRun && staged.every((item) => item.action === 'copied')) {
    const { sha, tag } = gitHeadDescribe(vmEshkolRepoRoot);
    const lines = [
      `eshkol upstream/master ${sha} (${tag}) site/static: WebGPU-capable VM (ADR-0029, EshkolWebGPU.attachVm)`
    ];
    for (const [fileName] of vmFiles) {
      const digest = sha256File(path.join(eshkolVmTargetDir, fileName)).replace(/^sha256:/, '');
      lines.push(`${digest}  ${fileName}`);
    }
    writeFileSync(path.join(eshkolVmTargetDir, 'SOURCE.txt'), `${lines.join('\n')}\n`, 'utf8');
  }
  return staged;
}

function stageUlgCoreGeneratedAssets() {
  const coreAssets = [
    ['ulg_mpm_emitter.mjs', path.join(eshkolServiceRootDir, 'ulg_mpm_emitter.mjs'), 'ULG Eshkol MPM emitter JS loader'],
    ['ulg_mpm_emitter.wasm', path.join(eshkolServiceRootDir, 'ulg_mpm_emitter.wasm'), 'ULG Eshkol MPM emitter WASM'],
    ['sbnn_surrogate.mjs', path.join(ulgCoreTargetDir, 'sbnn_surrogate.mjs'), 'ULG SBNN surrogate JS loader'],
    ['sbnn_surrogate.wasm', path.join(ulgCoreTargetDir, 'sbnn_surrogate.wasm'), 'ULG SBNN surrogate WASM'],
    ['libirrep_core.mjs', path.join(ulgCoreTargetDir, 'libirrep_core.mjs'), 'ULG libirrep_core JS loader'],
    ['libirrep_core.wasm', path.join(ulgCoreTargetDir, 'libirrep_core.wasm'), 'ULG libirrep_core WASM']
  ];
  // Track 10B Sodium-Water Lab vertical assets use distinct 'would-stage'/'staged'
  // actions to preserve Phase 0's frozen 6-asset 'would-copy' check while staging
  // all 5 runtime/shader/operator files directly into public/service-assets/eshkol/.
  const sodiumWaterAssets = [
    [
      path.join(ulgCoreGeneratedDir, 'ulg_sodium_water_emitter.mjs'),
      path.join(eshkolServiceRootDir, 'ulg_sodium_water_emitter.mjs'),
      'ULG Eshkol Sodium-Water emitter JS loader'
    ],
    [
      path.join(ulgCoreGeneratedDir, 'ulg_sodium_water_emitter.wasm'),
      path.join(eshkolServiceRootDir, 'ulg_sodium_water_emitter.wasm'),
      'ULG Eshkol Sodium-Water emitter WASM'
    ],
    [
      path.join(ulgCoreGeneratedDir, 'sodium_water_f32.wgsl'),
      path.join(eshkolServiceRootDir, 'sodium_water_f32.wgsl'),
      'ULG Eshkol Sodium-Water f32 WGSL kernel'
    ],
    [
      path.join(ulgCoreGeneratedDir, 'sodium_water_sf64.wgsl'),
      path.join(eshkolServiceRootDir, 'sodium_water_sf64.wgsl'),
      'ULG Eshkol Sodium-Water sf64 WGSL kernel'
    ],
    [
      path.join(ulgCoreOperatorsDir, 'sodium_water_multimat.esk'),
      path.join(eshkolServiceRootDir, 'sodium_water_multimat.esk'),
      'ULG Eshkol Sodium-Water canonical .esk physics laws'
    ]
  ];
  return [
    ...coreAssets.map(([fileName, target, label]) =>
      copyAsset(path.join(ulgCoreGeneratedDir, fileName), target, label, { optional: false })
    ),
    ...sodiumWaterAssets.map(([source, target, label]) =>
      copyAsset(source, target, label, {
        optional: false,
        dryRunAction: 'would-stage',
        copyAction: 'staged'
      })
    )
  ];
}

function sha256File(filePath) {
  return `sha256:${createHash('sha256').update(readFileSync(filePath)).digest('hex')}`;
}

function arraysEqual(left = [], right = []) {
  return Array.isArray(left)
    && Array.isArray(right)
    && left.length === right.length
    && left.every((value, index) => value === right[index]);
}

function stageMoonLabReferenceSuite() {
  const input = path.join(moonlabCoreRoot, 'references', 'magnetar-calibrated-reference-contracts.json');
  const target = moonlabReferenceSuiteTarget;
  ensureFile(input, 'MoonLab magnetar reference contracts');

  const command = [
    'pnpm',
    'ulg:artifact',
    '--',
    '--normalize-references',
    input,
    '--canonical',
    '--strict',
    '--out',
    target
  ];

  if (!dryRun) {
    mkdirSync(path.dirname(target), { recursive: true });
    const result = spawnSync(command[0], command.slice(1), {
      cwd: moonlabCoreRoot,
      encoding: 'utf8'
    });
    if (result.status !== 0) {
      throw new Error([
        `MoonLab reference suite normalization failed with status ${result.status}`,
        result.stdout.trim(),
        result.stderr.trim()
      ].filter(Boolean).join('\n'));
    }

    const suite = JSON.parse(readFileSync(target, 'utf8'));
    const references = Array.isArray(suite.references) ? suite.references : [];
    if (suite.schema !== 'moonlab.magnetar.normalized-reference-suite.v0') {
      throw new Error('MoonLab staged reference asset is missing normalized reference-suite schema');
    }
    if (suite.status !== 'reference-contract-suite-ready' || suite.ready !== true) {
      throw new Error(`MoonLab staged reference suite is not ready: ${suite.status || 'unknown'}`);
    }
    if (references.length !== 4 || references.some((reference) => reference.ready !== true)) {
      throw new Error(`expected 4 ready MoonLab references, found ${references.filter((reference) => reference.ready === true).length}/${references.length}`);
    }
    if (suite.fidelityRuntimeScope?.schema !== 'ulg.magnetar.fidelity-runtime-scope.v0') {
      throw new Error('MoonLab staged reference suite is missing fidelity/runtime scope metadata');
    }
    if (suite.fidelityRuntimeScope.fullFidelityMagnetarSimulation !== false
      || suite.fidelityRuntimeScope.fullPhysicsValidation !== false) {
      throw new Error('MoonLab staged reference suite overstates full-fidelity physics validation');
    }
    if (references.some((reference) => reference.fidelityRuntimeScope?.schema !== 'ulg.magnetar.fidelity-runtime-scope.v0')) {
      throw new Error('MoonLab staged references are missing fidelity/runtime scope metadata');
    }
    if (references.some((reference) => (
      reference.fidelityRuntimeScope.fullFidelityMagnetarSimulation !== false
      || reference.fidelityRuntimeScope.fullPhysicsValidation !== false
    ))) {
      throw new Error('MoonLab staged references overstate full-fidelity physics validation');
    }
  }

  return {
    label: 'MoonLab normalized magnetar reference suite',
    source: input,
    target,
    command,
    contentHash: dryRun ? null : sha256File(target),
    byteLength: dryRun ? null : statSync(target).size,
    action: dryRun ? 'would-normalize' : 'normalized'
  };
}

function stageMoonLabWebGpuParityScope() {
  const target = moonlabWebGpuParityScopeTarget;
  const command = [
    'pnpm',
    'webgpu:complex64:browser-smoke',
    '--',
    '--require-backend',
    '--canonical',
    '--out',
    target
  ];
  if (createdAt != null) {
    command.push('--generated-at', createdAt);
  }

  if (!dryRun) {
    mkdirSync(path.dirname(target), { recursive: true });
    const result = spawnSync(command[0], command.slice(1), {
      cwd: moonlabCoreRoot,
      encoding: 'utf8'
    });
    if (result.status !== 0) {
      throw new Error([
        `MoonLab WebGPU complex64 parity scope generation failed with status ${result.status}`,
        result.stdout.trim(),
        result.stderr.trim()
      ].filter(Boolean).join('\n'));
    }

    const artifact = JSON.parse(readFileSync(target, 'utf8'));
    if (artifact.schema !== 'moonlab.webgpu.complex64-parity-scope.v0') {
      throw new Error('MoonLab WebGPU parity scope asset is missing expected schema');
    }
    if (artifact.contractReady !== true || artifact.contractValidation?.valid !== true) {
      throw new Error('MoonLab WebGPU parity scope contract did not validate');
    }
    if (artifact.status !== 'scope-ready-backend-detected'
      || artifact.reducedFixtureOnly !== true
      || artifact.fullFidelityMagnetarSimulation !== false
      || artifact.fullPhysicsValidation !== false) {
      throw new Error('MoonLab WebGPU parity scope overstates fidelity or physics validation');
    }
    if (artifact.fidelityRuntimeScope?.schema !== 'ulg.magnetar.fidelity-runtime-scope.v0'
      || artifact.fidelityRuntimeScope.fullFidelityMagnetarSimulation !== false
      || artifact.fidelityRuntimeScope.fullPhysicsValidation !== false) {
      throw new Error('MoonLab WebGPU parity scope is missing reduced fidelity/runtime scope metadata');
    }
    if (artifact.backendAvailable !== true
      || artifact.requireBackend !== true
      || artifact.webgpuParity?.executed !== true
      || artifact.webgpuParity?.passed !== true
      || !(Number(artifact.webgpuParity?.maxProbabilityAbsDiff) <= Number(artifact.webgpuParity?.tolerance))) {
      throw new Error('MoonLab WebGPU parity scope must carry executed browser WebGPU evidence in ULG staging');
    }
    const backendPreflight = artifact.browserBackendPreflight;
    if (backendPreflight?.schema !== MOONLAB_WEBGPU_BROWSER_BACKEND_PREFLIGHT_SCHEMA
      || backendPreflight.probeKind !== 'browser-webgpu-adapter-device-preflight'
      || backendPreflight.stage !== 'device-acquired'
      || backendPreflight.navigatorGpuAvailable !== true
      || backendPreflight.adapterAvailable !== true
      || backendPreflight.deviceAcquired !== true
      || typeof backendPreflight.reason !== 'string'
      || backendPreflight.reason.length === 0) {
      throw new Error('MoonLab WebGPU parity scope is missing device-acquired backend preflight evidence');
    }
    const blockers = Array.isArray(artifact.blockers) ? artifact.blockers : [];
    if (blockers.length !== 0) {
      throw new Error(`MoonLab WebGPU parity scope still has blockers: ${blockers.join(', ')}`);
    }
    if (artifact.complex64Preflight?.passed !== true) {
      throw new Error('MoonLab WebGPU parity scope complex64 preflight did not pass');
    }
    const coverage = Array.isArray(artifact.coverage?.nativeWebGpu) ? artifact.coverage.nativeWebGpu : [];
    for (const operation of MOONLAB_WEBGPU_COMPLEX64_REQUIRED_COVERAGE) {
      const result = coverage.find((entry) => entry?.operation === operation);
      if (result?.covered !== true
        || result.required !== true
        || result.fallbackAllowed !== false
        || result.status !== 'covered-by-browser-webgpu') {
        throw new Error(`MoonLab WebGPU parity scope did not cover ${operation} through browser WebGPU`);
      }
    }
    const browserKernelProbe = artifact.browserKernelProbe;
    if (browserKernelProbe?.schema !== 'moonlab.webgpu.complex64-probability-kernel-probe.v0'
      || browserKernelProbe.probeKind !== 'browser-webgpu-complex64-probability-kernel'
      || browserKernelProbe.kernel !== 'compute_probabilities') {
      throw new Error('MoonLab WebGPU parity scope is missing the browser probability-kernel probe');
    }
    if (browserKernelProbe.executed !== true
      || browserKernelProbe.passed !== true
      || !(Number(browserKernelProbe.maxProbabilityAbsDiff) <= Number(browserKernelProbe.tolerance))
      || !Array.isArray(browserKernelProbe.coveredNativeOperations)
      || !browserKernelProbe.coveredNativeOperations.includes('compute_probabilities')) {
      throw new Error('MoonLab browser WebGPU probability-kernel probe did not execute and cover compute_probabilities');
    }
    const browserNativeOperationProbe = artifact.browserNativeOperationProbe;
    if (browserNativeOperationProbe?.schema !== 'moonlab.webgpu.complex64-native-operation-probe.v0'
      || browserNativeOperationProbe.probeKind !== 'browser-webgpu-complex64-native-operation-probe') {
      throw new Error('MoonLab WebGPU parity scope is missing the browser native-operation probe');
    }
    if (browserNativeOperationProbe.executed !== true
      || browserNativeOperationProbe.passed !== true
      || !(Number(browserNativeOperationProbe.maxAmplitudeAbsDiff) <= Number(browserNativeOperationProbe.tolerance))
      || !Array.isArray(browserNativeOperationProbe.coveredNativeOperations)
      || !arraysEqual(browserNativeOperationProbe.coveredNativeOperations, MOONLAB_NATIVE_OPERATION_REQUIRED_DECLARATIONS)) {
      throw new Error('MoonLab browser WebGPU native-operation probe did not execute all required native operations');
    }
    const nativeOperationResults = Array.isArray(browserNativeOperationProbe.operationResults)
      ? browserNativeOperationProbe.operationResults
      : [];
    for (const operation of MOONLAB_NATIVE_OPERATION_REQUIRED_DECLARATIONS) {
      const result = nativeOperationResults.find((entry) => entry?.operation === operation);
      if (!result) {
        throw new Error(`MoonLab WebGPU native-operation probe is missing the ${operation} result`);
      }
    }
    for (const result of nativeOperationResults) {
      const operation = String(result?.operation || 'unknown-operation');
      if (result.covered !== true
        || result.executed !== true
        || result.passed !== true
        || !(Number(result.maxAmplitudeAbsDiff) <= Number(result.tolerance))) {
        throw new Error(`MoonLab ${operation} native-operation probe did not execute within tolerance in ULG staging`);
      }
    }
  }

  return {
    label: 'MoonLab WebGPU complex64 parity scope',
    source: path.join(moonlabCoreRoot, 'scripts', 'webgpu-complex64-browser-smoke.mjs'),
    target,
    command,
    contentHash: dryRun ? null : sha256File(target),
    byteLength: dryRun ? null : statSync(target).size,
    action: dryRun ? 'would-generate' : 'generated'
  };
}

function validateMoonLabWebGpuParityHandoffSummary(summary) {
  if (summary.schema !== MOONLAB_WEBGPU_COMPLEX64_PARITY_HANDOFF_SUMMARY_SCHEMA) {
    throw new Error('MoonLab WebGPU parity handoff summary asset is missing expected schema');
  }
  if (summary.sourceSchema !== 'moonlab.webgpu.complex64-parity-scope.v0') {
    throw new Error('MoonLab WebGPU parity handoff summary does not identify the source parity-scope schema');
  }
  if (summary.artifactKind !== 'browser-webgpu-complex64-parity-handoff-summary') {
    throw new Error('MoonLab WebGPU parity handoff summary has unexpected artifact kind');
  }
  if (summary.status !== 'scope-ready-backend-detected'
    || summary.reducedFixtureOnly !== true
    || summary.reducedFixtureWebGpuParityReady !== true
    || summary.backendAvailable !== true
    || summary.requireBackend !== true
    || summary.contractValidationValid !== true
    || summary.runtimeBackendReady !== false
    || summary.fullFidelityMagnetarSimulation !== false
    || summary.fullPhysicsValidation !== false
    || summary.readinessClaim !== 'integration-tolerance-gate-only') {
    throw new Error('MoonLab WebGPU parity handoff summary overstates readiness or physics validation');
  }
  if (summary.backendPreflight?.stage !== 'device-acquired'
    || summary.backendPreflight.navigatorGpuAvailable !== true
    || summary.backendPreflight.adapterAvailable !== true
    || summary.backendPreflight.deviceAcquired !== true) {
    throw new Error('MoonLab WebGPU parity handoff summary lacks device-acquired backend preflight evidence');
  }
  if (Array.isArray(summary.blockers) && summary.blockers.length > 0) {
    throw new Error(`MoonLab WebGPU parity handoff summary still has blockers: ${summary.blockers.join(', ')}`);
  }
  if (Array.isArray(summary.validationErrors) && summary.validationErrors.length > 0) {
    throw new Error(`MoonLab WebGPU parity handoff summary has validation errors: ${summary.validationErrors.join(', ')}`);
  }
  const nativeCoverage = summary.nativeCoverage || {};
  if (!arraysEqual(nativeCoverage.required || [], MOONLAB_WEBGPU_COMPLEX64_REQUIRED_COVERAGE)
    || !arraysEqual(nativeCoverage.covered || [], MOONLAB_WEBGPU_COMPLEX64_REQUIRED_COVERAGE)
    || !Array.isArray(nativeCoverage.missing)
    || nativeCoverage.missing.length !== 0
    || !Array.isArray(nativeCoverage.excluded)
    || !nativeCoverage.excluded.includes('phase')) {
    throw new Error('MoonLab WebGPU parity handoff summary does not cover the required reduced operations');
  }
  if (summary.webgpuParity?.executed !== true
    || summary.webgpuParity.passed !== true
    || !(Number(summary.webgpuParity.maxProbabilityAbsDiff) <= Number(summary.webgpuParity.tolerance))) {
    throw new Error('MoonLab WebGPU parity handoff summary lacks passing WebGPU parity evidence');
  }
  if (summary.probes?.probabilityKernel?.executed !== true
    || summary.probes.probabilityKernel.passed !== true
    || !Array.isArray(summary.probes.probabilityKernel.coveredNativeOperations)
    || !summary.probes.probabilityKernel.coveredNativeOperations.includes('compute_probabilities')) {
    throw new Error('MoonLab WebGPU parity handoff summary lacks compute_probabilities probe evidence');
  }
  if (summary.probes?.nativeOperations?.executed !== true
    || summary.probes.nativeOperations.passed !== true
    || !arraysEqual(
      summary.probes.nativeOperations.coveredNativeOperations || [],
      MOONLAB_NATIVE_OPERATION_REQUIRED_DECLARATIONS
    )) {
    throw new Error('MoonLab WebGPU parity handoff summary lacks native operation probe evidence');
  }
}

function stageMoonLabWebGpuParityHandoffSummary() {
  const target = moonlabWebGpuParityHandoffSummaryTarget;
  const command = [
    'pnpm',
    'webgpu:complex64:browser-smoke',
    '--',
    '--summary',
    '--require-backend',
    '--canonical',
    '--out',
    target
  ];
  if (createdAt != null) {
    command.push('--generated-at', createdAt);
  }

  if (!dryRun) {
    mkdirSync(path.dirname(target), { recursive: true });
    const result = spawnSync(command[0], command.slice(1), {
      cwd: moonlabCoreRoot,
      encoding: 'utf8'
    });
    if (result.status !== 0) {
      throw new Error([
        `MoonLab WebGPU complex64 parity handoff summary generation failed with status ${result.status}`,
        result.stdout.trim(),
        result.stderr.trim()
      ].filter(Boolean).join('\n'));
    }
    validateMoonLabWebGpuParityHandoffSummary(JSON.parse(readFileSync(target, 'utf8')));
  }

  return {
    label: 'MoonLab WebGPU complex64 parity handoff summary',
    source: path.join(moonlabCoreRoot, 'scripts', 'webgpu-complex64-browser-smoke.mjs'),
    target,
    command,
    contentHash: dryRun ? null : sha256File(target),
    byteLength: dryRun ? null : statSync(target).size,
    action: dryRun ? 'would-generate' : 'generated'
  };
}

function stageMoonLabAssets() {
  const loaderSource = path.join(moonlabCoreRoot, 'dist', 'moonlab.js');
  const wasmSource = path.join(moonlabCoreRoot, 'dist', 'moonlab.wasm');
  const refInput = path.join(moonlabCoreRoot, 'references', 'magnetar-calibrated-reference-contracts.json');
  const parityScript = path.join(moonlabCoreRoot, 'scripts', 'webgpu-complex64-browser-smoke.mjs');

  const staged = [
    copyAsset(
      loaderSource,
      path.join(moonlabTargetDir, 'moonlab.js'),
      'MoonLab browser loader',
      { optional: true }
    ),
    copyAsset(
      wasmSource,
      path.join(moonlabTargetDir, 'moonlab.wasm'),
      'MoonLab WASM module',
      { optional: true }
    )
  ];
  if (!dryRun && staged.every((item) => item.action === 'copied')) {
    const moonlabRepoRoot = path.resolve(moonlabCoreRoot, '..', '..', '..', '..');
    const { sha, tag } = gitHeadDescribe(moonlabRepoRoot);
    const jsDigest = sha256File(path.join(moonlabTargetDir, 'moonlab.js')).replace(/^sha256:/, '');
    const wasmDigest = sha256File(path.join(moonlabTargetDir, 'moonlab.wasm')).replace(/^sha256:/, '');
    const sourceLines = [
      `MoonLab WASM (WebGPU gpu_* API), staged from moonlab ${sha} (${tag})`,
      `${jsDigest}  moonlab.js`,
      `${wasmDigest}  moonlab.wasm`
    ];
    writeFileSync(path.join(moonlabTargetDir, 'SOURCE.txt'), `${sourceLines.join('\n')}\n`, 'utf8');
  }
  if (existsSync(refInput) || strictMode) {
    staged.push(stageMoonLabReferenceSuite());
  } else {
    staged.push({
      label: 'MoonLab normalized magnetar reference suite',
      source: refInput,
      target: moonlabReferenceSuiteTarget,
      action: 'skipped-optional-missing',
      reason: `MoonLab reference contracts not found at ${refInput}`
    });
  }
  if (existsSync(parityScript) || strictMode) {
    staged.push(stageMoonLabWebGpuParityScope());
    staged.push(stageMoonLabWebGpuParityHandoffSummary());
  } else {
    staged.push({
      label: 'MoonLab WebGPU complex64 parity scope',
      source: parityScript,
      target: moonlabWebGpuParityScopeTarget,
      action: 'skipped-optional-missing',
      reason: `MoonLab WebGPU parity script not found at ${parityScript}`
    });
    staged.push({
      label: 'MoonLab WebGPU complex64 parity handoff summary',
      source: parityScript,
      target: moonlabWebGpuParityHandoffSummaryTarget,
      action: 'skipped-optional-missing',
      reason: `MoonLab WebGPU parity script not found at ${parityScript}`
    });
  }
  return staged;
}

function stageEshkolAssets() {
  const helper = path.join(eshkolRoot, 'scripts', 'export_ulg_closure_bundle.py');
  const input = path.join(eshkolRoot, 'examples', 'magnetar_closure.esk');
  const metadata = path.join(eshkolRoot, 'examples', 'magnetar_closure.ulg-metadata.json');
  const eshkolRun = valueFor('--eshkol-run') || process.env.ESHKOL_RUN || path.join(eshkolRoot, 'build', 'eshkol-run');
  if (!strictMode && (!existsSync(helper) || !existsSync(input) || !existsSync(metadata) || !existsSync(eshkolRun))) {
    return {
      label: 'Eshkol magnetar closure descriptor bundle',
      source: input,
      target: eshkolTargetDir,
      action: 'skipped-optional-missing',
      reason: `Optional external sibling Eshkol magnetar closure toolchain not built under ${eshkolRoot} (in-repo ulg_mpm_emitter WASM staged directly)`
    };
  }
  ensureFile(helper, 'Eshkol closure bundle helper');
  ensureFile(input, 'Eshkol magnetar closure source');
  ensureFile(metadata, 'Eshkol magnetar closure metadata');
  ensureFile(eshkolRun, 'eshkol-run binary');

  const command = [
    'python3',
    helper,
    input,
    '--eshkol-run',
    eshkolRun,
    '--output-dir',
    eshkolTargetDir,
    '--name',
    eshkolClosureBundleName,
    '--metadata-json',
    metadata,
    '--require-export',
    'main'
  ];
  if (createdAt != null) {
    command.push('--created-at', createdAt);
  }

  if (!dryRun) {
    mkdirSync(eshkolTargetDir, { recursive: true });
    const result = spawnSync(command[0], command.slice(1), {
      cwd: eshkolRoot,
      encoding: 'utf8'
    });
    if (result.status !== 0) {
      throw new Error([
        `Eshkol bundle export failed with status ${result.status}`,
        result.stdout.trim(),
        result.stderr.trim()
      ].filter(Boolean).join('\n'));
    }

    const artifactPath = path.join(eshkolTargetDir, `${eshkolClosureBundleName}.ulg.json`);
    const artifact = JSON.parse(readFileSync(artifactPath, 'utf8'));
    if (artifact.closureKind !== 'magnetar-closure-descriptor-fixture') {
      throw new Error(`Eshkol staged artifact has unexpected closure kind: ${artifact.closureKind || 'unknown'}`);
    }
    const outputSemantics = artifact.validation?.outputSemantics;
    if (artifact.validation?.status !== 'runtime-smoke'
      || artifact.validation?.validationMode !== 'eshkol-deterministic-magnetar-tensor-abi-smoke'
      || outputSemantics?.schema !== 'eshkol.ulg.closure-output-semantics.v0'
      || outputSemantics.semanticScope !== 'smoke-fixture'
      || outputSemantics.scientificScope !== 'none'
      || outputSemantics.scientificValidation !== false
      || outputSemantics.entryExport !== 'main'
      || !arraysEqual(outputSemantics.entryArgs, [131072, 131136])
      || outputSemantics.expectedEntryResult !== 0
      || outputSemantics.stdout?.sha256 !== 'sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
      || outputSemantics.stdout?.byteLength !== 0) {
      throw new Error('Eshkol staged artifact does not preserve deterministic runtime-smoke output semantics');
    }
    if (artifact.validation?.closureDescriptor?.schema !== 'eshkol.ulg.magnetar-closure-descriptor.v0') {
      throw new Error('Eshkol staged artifact is missing magnetar closure descriptor metadata');
    }
    if (artifact.validation?.closureDescriptor?.scientificValidation !== false) {
      throw new Error('Eshkol staged magnetar descriptor must not claim scientific validation');
    }
    const descriptorBinding = artifact.validation?.closureDescriptor?.descriptorBinding;
    const tensorContract = artifact.validation?.closureDescriptor?.tensorContract;
    const fidelityRuntimeScope = descriptorBinding?.fidelityRuntimeScope;
    if (fidelityRuntimeScope?.schema !== 'ulg.magnetar.fidelity-runtime-scope.v0') {
      throw new Error('Eshkol staged magnetar descriptor is missing fidelity/runtime scope metadata');
    }
    if (fidelityRuntimeScope.hostRuntimeSmokeFixture !== true
      || fidelityRuntimeScope.fullFidelityMagnetarSimulation !== false
      || fidelityRuntimeScope.fullPhysicsValidation !== false) {
      throw new Error('Eshkol staged magnetar descriptor overstates runtime or full-physics validation');
    }
    const moonlabSuite = descriptorBinding?.moonlabNormalizedReferenceSuite;
    const moonlabSuiteScope = moonlabSuite?.fidelityRuntimeScope;
    if (moonlabSuite?.schema !== 'moonlab.magnetar.normalized-reference-suite.v0') {
      throw new Error('Eshkol staged magnetar descriptor is missing MoonLab normalized reference suite binding');
    }
    if (!SHA256_DIGEST_PATTERN.test(String(moonlabSuite.contentHash || ''))) {
      throw new Error('Eshkol staged magnetar descriptor has invalid MoonLab reference suite hash');
    }
    if (existsSync(moonlabReferenceSuiteTarget) && moonlabSuite.contentHash !== sha256File(moonlabReferenceSuiteTarget)) {
      throw new Error('Eshkol staged magnetar descriptor MoonLab reference suite hash does not match staged MoonLab asset');
    }
    if (moonlabSuiteScope?.schema !== 'ulg.magnetar.fidelity-runtime-scope.v0'
      || moonlabSuiteScope.fullFidelityMagnetarSimulation !== false
      || moonlabSuiteScope.fullPhysicsValidation !== false) {
      throw new Error('Eshkol staged MoonLab reference suite binding is missing reduced fidelity/runtime scope metadata');
    }
    const interpolationTable = descriptorBinding?.ulgInterpolationTable;
    const tensorRuntimeContract = descriptorBinding?.closureTensorRuntimeContract;
    const tensorRuntimeSampleShapeValidation = tensorRuntimeContract?.sampleShapeValidation;
    const tensorRuntimeInterpolationTable = tensorRuntimeContract?.interpolationTable;
    const tensorLinearMemoryBinding = tensorRuntimeContract?.linearMemoryBinding;
    const tensorLinearMemorySmokeBinding = tensorLinearMemoryBinding?.smokeBinding;
    const tensorEntryExportOffsetProbe = tensorLinearMemoryBinding?.entryExportOffsetProbe;
    const productionHandlerBoundary = descriptorBinding?.productionHandlerBoundary;
    const productionCandidateRuntimeProbe = productionHandlerBoundary?.productionCandidateRuntimeProbe || {};
    if (tensorRuntimeContract?.schema !== 'eshkol.ulg.magnetar-closure-tensor-runtime-contract.v0') {
      throw new Error('Eshkol staged magnetar descriptor is missing tensor runtime contract metadata');
    }
    if (tensorRuntimeContract.status !== 'declared-fixture-contract'
      || tensorRuntimeContract.runtimeStatus !== 'deterministic-runtime-smoke-executed'
      || tensorRuntimeContract.executionClaim !== 'deterministic-tensor-runtime-smoke-only'
      || tensorRuntimeContract.scientificValidation !== false
      || tensorRuntimeContract.fullPhysicsValidation !== false) {
      throw new Error('Eshkol staged tensor runtime contract overstates execution or physics validation');
    }
    if (!SHA256_DIGEST_PATTERN.test(String(tensorRuntimeContract.contractHash || ''))) {
      throw new Error('Eshkol staged tensor runtime contract hash is invalid');
    }
    if (tensorRuntimeContract.entryExport !== artifact.validation?.closureDescriptor?.entryExport
      || tensorRuntimeContract.coordinateSystem !== tensorContract?.coordinateSystem
      || !arraysEqual(tensorRuntimeContract.inputTensorIds, tensorContract?.inputIds)
      || !arraysEqual(tensorRuntimeContract.outputTensorIds, tensorContract?.outputIds)) {
      throw new Error('Eshkol staged tensor runtime contract does not match descriptor tensor ids');
    }
    if (tensorRuntimeInterpolationTable?.id !== interpolationTable?.id
      || tensorRuntimeInterpolationTable?.contentHash !== interpolationTable?.contentHash
      || tensorRuntimeInterpolationTable?.sampleCount !== interpolationTable?.sampleCount) {
      throw new Error('Eshkol staged tensor runtime contract does not match interpolation table metadata');
    }
    if (tensorRuntimeSampleShapeValidation?.schema !== 'eshkol.ulg.tensor-sample-shape-validation.v0'
      || tensorRuntimeSampleShapeValidation.status !== 'pass'
      || tensorRuntimeSampleShapeValidation.validatedSampleCount !== interpolationTable?.sampleCount
      || tensorRuntimeSampleShapeValidation.scientificValidation !== false) {
      throw new Error('Eshkol staged tensor runtime sample-shape validation is not ready');
    }
    if (tensorLinearMemoryBinding?.schema !== 'eshkol.ulg.tensor-linear-memory-binding.v0'
      || tensorLinearMemoryBinding.status !== 'entry-export-runtime-smoke-passed'
      || tensorLinearMemoryBinding.runtimeStatus !== 'deterministic-host-runtime-smoke-executed'
      || tensorLinearMemoryBinding.executionClaim !== 'deterministic-tensor-runtime-smoke-only'
      || tensorLinearMemoryBinding.entryExportConsumesOffsets !== true
      || tensorLinearMemoryBinding.scientificValidation !== false
      || tensorLinearMemoryBinding.fullPhysicsValidation !== false
      || tensorLinearMemoryBinding.fullFidelityMagnetarSimulation !== false) {
      throw new Error('Eshkol staged tensor linear-memory binding overstates execution or physics validation');
    }
    if (tensorLinearMemoryBinding.elementType !== 'f64'
      || tensorLinearMemoryBinding.elementByteLength !== 8
      || tensorLinearMemoryBinding.alignmentBytes !== 8) {
      throw new Error('Eshkol staged tensor linear-memory binding has unexpected element layout');
    }
    if (tensorLinearMemoryBinding.memoryImport?.module !== 'env'
      || tensorLinearMemoryBinding.memoryImport?.name !== '__linear_memory'
      || tensorLinearMemoryBinding.memoryImport?.baseOffset !== 131072
      || tensorLinearMemoryBinding.memoryImport?.totalByteLength !== 168
      || tensorLinearMemoryBinding.memoryImport?.minimumPages !== 3) {
      throw new Error('Eshkol staged tensor linear-memory binding has unexpected memory import layout');
    }
    const linearMemoryTensors = Array.isArray(tensorLinearMemoryBinding.tensors)
      ? tensorLinearMemoryBinding.tensors
      : [];
    const expectedLinearMemoryTensors = [
      ['magnetar-state-vector', 'input', 131072, 64, 8],
      ['closure-control-vector', 'input', 131136, 32, 4],
      ['magnetar-closure-update', 'output', 131168, 64, 8],
      ['closure-residual', 'output', 131232, 8, 1]
    ];
    if (linearMemoryTensors.length !== expectedLinearMemoryTensors.length) {
      throw new Error(`Eshkol staged tensor linear-memory binding has unexpected tensor count: ${linearMemoryTensors.length}`);
    }
    for (const [index, [id, direction, byteOffset, byteLength, elementCount]] of expectedLinearMemoryTensors.entries()) {
      const tensor = linearMemoryTensors[index] || {};
      if (tensor.id !== id
        || tensor.direction !== direction
        || tensor.dtype !== 'f64'
        || tensor.layout !== 'dense-row-major'
        || tensor.byteOffset !== byteOffset
        || tensor.byteLength !== byteLength
        || tensor.elementCount !== elementCount
        || tensor.consumedByEntryExport !== true) {
        throw new Error(`Eshkol staged tensor linear-memory binding has unexpected tensor layout for ${id}`);
      }
    }
    if (tensorLinearMemorySmokeBinding?.schema !== 'eshkol.ulg.tensor-linear-memory-smoke-binding.v0'
      || tensorLinearMemorySmokeBinding.status !== 'entry-export-runtime-smoke-passed'
      || tensorLinearMemorySmokeBinding.entryExportConsumesOffsets !== true
      || tensorLinearMemorySmokeBinding.scientificValidation !== false
      || tensorLinearMemorySmokeBinding.outputInitialization !== 'entry-export-produced'
      || !arraysEqual(tensorLinearMemorySmokeBinding.writeTensorIds, tensorRuntimeContract.inputTensorIds)
      || !arraysEqual(tensorLinearMemorySmokeBinding.readbackTensorIds, tensorRuntimeContract.inputTensorIds)
      || !arraysEqual(tensorLinearMemorySmokeBinding.outputTensorIds, tensorRuntimeContract.outputTensorIds)) {
      throw new Error('Eshkol staged tensor linear-memory smoke binding is not ready');
    }
    if (tensorEntryExportOffsetProbe?.schema !== 'eshkol.ulg.tensor-entry-export-offset-probe.v0'
      || tensorEntryExportOffsetProbe.status !== 'runtime-smoke-passed'
      || tensorEntryExportOffsetProbe.entryExport !== artifact.validation?.closureDescriptor?.entryExport
      || tensorEntryExportOffsetProbe.entryExportConsumesOffsets !== true
      || tensorEntryExportOffsetProbe.outputTensorsProducedByEntryExport !== true
      || tensorEntryExportOffsetProbe.changedBytesInDeclaredTensorRange !== 64
      || tensorEntryExportOffsetProbe.observedStdoutInvariantAcrossArgs !== false
      || tensorEntryExportOffsetProbe.scientificValidation !== false
      || tensorEntryExportOffsetProbe.fullPhysicsValidation !== false
      || tensorEntryExportOffsetProbe.hostImportOptions?.factory !== 'createEshkolHostImportObject'
      || tensorEntryExportOffsetProbe.hostImportOptions?.runtimeSmokeStubs !== true
      || tensorEntryExportOffsetProbe.hostImportOptions?.f64TensorMemoryImports !== true
      || tensorEntryExportOffsetProbe.hostImportOptions?.stubScope !== 'deterministic-f64-linear-memory-smoke'
      || tensorEntryExportOffsetProbe.blocker !== 'none-for-deterministic-runtime-smoke-production-physics-unvalidated') {
      throw new Error('Eshkol staged tensor entry-export offset probe does not preserve deterministic runtime-smoke evidence');
    }
    if (productionHandlerBoundary?.schema !== ESHKOL_PRODUCTION_HANDLER_BOUNDARY_SCHEMA
      || productionHandlerBoundary.dispatchSchema !== PEERCOMPUTE_DISPATCH_HANDLER_CONTEXT_SCHEMA) {
      throw new Error('Eshkol staged magnetar descriptor is missing production handler boundary metadata');
    }
    if (productionHandlerBoundary.status !== 'production-handler-runtime-smoke-executed'
      || productionHandlerBoundary.handlerReady !== true
      || productionHandlerBoundary.runtimeExecution !== true
      || productionHandlerBoundary.derivativeStatus !== 'declared-not-computed'
      || productionHandlerBoundary.scientificValidation !== false
      || productionHandlerBoundary.fullPhysicsValidation !== false
      || productionHandlerBoundary.fullFidelityMagnetarSimulation !== false) {
      throw new Error('Eshkol staged production handler boundary lost runtime-smoke evidence or overstates physics validation');
    }
    if (productionHandlerBoundary.entryExport !== artifact.validation?.closureDescriptor?.entryExport
      || productionHandlerBoundary.runtimeAbi !== tensorRuntimeContract.runtimeAbi
      || productionHandlerBoundary.tensorMemoryModel !== tensorRuntimeContract.tensorMemoryModel
      || !arraysEqual(productionHandlerBoundary.inputTensorIds, tensorRuntimeContract.inputTensorIds)
      || !arraysEqual(productionHandlerBoundary.outputTensorIds, tensorRuntimeContract.outputTensorIds)) {
      throw new Error('Eshkol staged production handler boundary does not match tensor runtime contract');
    }
    if (productionHandlerBoundary.moduleRef?.source !== 'artifact.execution.module'
      || productionHandlerBoundary.moduleRef?.contentAddressing !== 'required'
      || productionHandlerBoundary.moduleRef?.sha256Field !== 'artifact.execution.module.sha256') {
      throw new Error('Eshkol staged production handler boundary has invalid module reference metadata');
    }
    const expectedFullPhysicsFamilies = [
      'magnetosphere-mhd',
      'pic-kinetic-plasma',
      'radiation-transport',
      'relativistic-correction',
      'cross-family-conservation-coupling'
    ];
    const expectedFullPhysicsSchemas = [
      'peercompute.multiscale.magnetosphere-mhd.runtime-validation.v0',
      'peercompute.multiscale.pic-kinetic-plasma.runtime-validation.v0',
      'peercompute.multiscale.radiation-transport.runtime-validation.v0',
      'peercompute.multiscale.relativistic-correction.runtime-validation.v0',
      'peercompute.multiscale.cross-family-conservation-coupling.runtime-validation.v0'
    ];
    const expectedFullPhysicsHashFields = [
      'referenceHash',
      'toleranceHash',
      'runtimeOutputHash',
      'evidenceHash'
    ];
    const expectedProductionHandlerBlockers = [
      'full-physics-validation-not-run'
    ];
    const expectedProductionHandlerContractEvidence = [
      'content-addressed-wasm-module',
      'entry-export-main-signature-i32-i32-to-i32',
      'production-candidate-host-imports',
      'validated-f64-tensor-memory-binding',
      'production-candidate-runtime-probe',
      'production-magnetar-handler-implementation',
      'production-handler-runtime-execution',
      'full-physics-validation-pass'
    ];
    const productionHandlerContract = productionHandlerBoundary.productionHandlerContract || {};
    if (productionHandlerContract.schema !== 'eshkol.ulg.production-handler-contract.v0'
      || productionHandlerContract.status !== 'implemented-runtime-smoke-pending-full-physics'
      || productionHandlerContract.handlerId !== productionHandlerBoundary.handlerId
      || productionHandlerContract.dispatchSchema !== productionHandlerBoundary.dispatchSchema
      || productionHandlerContract.entryExport !== productionHandlerBoundary.entryExport
      || productionHandlerContract.runtimeAbi !== productionHandlerBoundary.runtimeAbi
      || productionHandlerContract.tensorMemoryModel !== productionHandlerBoundary.tensorMemoryModel
      || !arraysEqual(productionHandlerContract.inputTensorIds, productionHandlerBoundary.inputTensorIds)
      || !arraysEqual(productionHandlerContract.outputTensorIds, productionHandlerBoundary.outputTensorIds)
      || productionHandlerContract.invocation?.moduleSource !== 'artifact.execution.module'
      || productionHandlerContract.invocation?.entryExport !== 'main'
      || productionHandlerContract.invocation?.argumentMode !== 'linear-memory-offsets'
      || !arraysEqual(productionHandlerContract.invocation?.parameterTypes, ['i32', 'i32'])
      || !arraysEqual(productionHandlerContract.invocation?.resultTypes, ['i32'])
      || productionHandlerContract.invocation?.inputOffsetParam !== 0
      || productionHandlerContract.invocation?.outputOffsetParam !== 1
      || productionHandlerContract.invocation?.expectedReturn !== 0
      || !arraysEqual(productionHandlerContract.requiredEvidence, expectedProductionHandlerContractEvidence)
      || !arraysEqual(productionHandlerContract.blockedBy, expectedProductionHandlerBlockers)) {
      throw new Error('Eshkol staged production handler contract changed');
    }
    const productionHandlerImplementation = productionHandlerBoundary.productionHandlerImplementation || {};
    const expectedProductionHandlerImplementationEvidence = [
      'content-addressed-wasm-module',
      'entry-export-main-signature-i32-i32-to-i32',
      'production-candidate-host-imports',
      'validated-f64-tensor-memory-binding',
      'production-candidate-runtime-probe'
    ];
    if (productionHandlerImplementation.schema !== ESHKOL_PRODUCTION_HANDLER_IMPLEMENTATION_SCHEMA
      || productionHandlerImplementation.status !== 'implemented-production-candidate-runtime-smoke'
      || productionHandlerImplementation.handlerId !== productionHandlerBoundary.handlerId
      || productionHandlerImplementation.handlerKind !== productionHandlerBoundary.handlerKind
      || productionHandlerImplementation.implementationScope !== 'deterministic-magnetar-tensor-abi-smoke'
      || productionHandlerImplementation.moduleSource !== 'artifact.execution.module'
      || productionHandlerImplementation.entryExport !== productionHandlerBoundary.entryExport
      || productionHandlerImplementation.runtimeAbi !== productionHandlerBoundary.runtimeAbi
      || productionHandlerImplementation.dispatchSchema !== productionHandlerBoundary.dispatchSchema
      || productionHandlerImplementation.tensorMemoryModel !== productionHandlerBoundary.tensorMemoryModel
      || !arraysEqual(productionHandlerImplementation.inputTensorIds, productionHandlerBoundary.inputTensorIds)
      || !arraysEqual(productionHandlerImplementation.outputTensorIds, productionHandlerBoundary.outputTensorIds)
      || productionHandlerImplementation.invocation?.moduleSource !== 'artifact.execution.module'
      || productionHandlerImplementation.invocation?.entryExport !== 'main'
      || productionHandlerImplementation.invocation?.argumentMode !== 'linear-memory-offsets'
      || !arraysEqual(productionHandlerImplementation.invocation?.parameterTypes, ['i32', 'i32'])
      || !arraysEqual(productionHandlerImplementation.invocation?.resultTypes, ['i32'])
      || productionHandlerImplementation.invocation?.inputOffsetParam !== 0
      || productionHandlerImplementation.invocation?.outputOffsetParam !== 1
      || productionHandlerImplementation.invocation?.expectedReturn !== 0
      || productionHandlerImplementation.executionClaim !== 'production-candidate-host-import-runtime-smoke-only'
      || !arraysEqual(productionHandlerImplementation.evidence, expectedProductionHandlerImplementationEvidence)
      || productionHandlerImplementation.scientificValidation !== false
      || productionHandlerImplementation.fullPhysicsValidation !== false
      || productionHandlerImplementation.fullFidelityMagnetarSimulation !== false
      || !arraysEqual(productionHandlerImplementation.blockedBy, expectedProductionHandlerBlockers)) {
      throw new Error('Eshkol staged production handler implementation evidence changed');
    }
    const fullPhysicsRequirements = productionHandlerBoundary.fullPhysicsValidationRequirements || {};
    const requiredRuntimeEvidence = Array.isArray(fullPhysicsRequirements.requiredRuntimeEvidence)
      ? fullPhysicsRequirements.requiredRuntimeEvidence
      : [];
    if (fullPhysicsRequirements.schema !== ESHKOL_FULL_PHYSICS_VALIDATION_REQUIREMENTS_SCHEMA
      || fullPhysicsRequirements.status !== 'declared-not-run'
      || fullPhysicsRequirements.ready !== false
      || fullPhysicsRequirements.validationScope !== 'magnetar-production-handler-full-physics'
      || fullPhysicsRequirements.producerSchema !== 'peercompute.multiscale.scenario-runtime-evidence-manifest.v0'
      || fullPhysicsRequirements.requiredValidationSchema
        !== 'peercompute.multiscale.scenario-scientific-runtime-validation.v0'
      || fullPhysicsRequirements.requiredValidationScope !== 'magnetar-scientific-runtime-reference-validation'
      || !arraysEqual(fullPhysicsRequirements.requiredRuntimeEvidenceFamilies, expectedFullPhysicsFamilies)
      || !arraysEqual(fullPhysicsRequirements.requiredHashFields, expectedFullPhysicsHashFields)
      || requiredRuntimeEvidence.length !== expectedFullPhysicsFamilies.length
      || !requiredRuntimeEvidence.every((entry, index) => (
        entry.family === expectedFullPhysicsFamilies[index]
        && entry.schema === expectedFullPhysicsSchemas[index]
        && entry.status === 'required-not-provided'
        && entry.required === true
      ))
      || !arraysEqual(fullPhysicsRequirements.blockedBy, expectedProductionHandlerBlockers)) {
      throw new Error('Eshkol staged full-physics validation requirements changed');
    }
    if (productionHandlerBoundary.hostImports?.required !== artifact.validity?.requiresHostImports
      || productionHandlerBoundary.hostImports?.factory !== 'createEshkolHostImportObject') {
      throw new Error('Eshkol staged production handler boundary has invalid host import metadata');
    }
    const productionHostImports = productionHandlerBoundary.hostImports || {};
    const productionHostImportCandidate = productionHostImports.productionCandidate || {};
    const expectedProductionCandidateReadiness = [
      'non-stub-host-runtime-imports',
      'validated-f64-tensor-memory-imports',
      'full-physics-validation-pass'
    ];
    const expectedProductionDispatchChecks = [
      'artifact-module-sha256-matches-module-ref',
      'entry-export-main-signature-i32-i32-to-i32',
      'production-handler-contract-declared',
      'non-stub-host-imports-present',
      'f64-tensor-memory-binding-validated',
      'production-candidate-runtime-probe-passed',
      'runtime-smoke-stubs-rejected-for-production',
      'handler-ready-flag-true',
      'runtime-execution-flag-true',
      'full-physics-validation-evidence-present'
    ];
    const expectedProductionDispatchPassedChecks = [
      'artifact-module-sha256-matches-module-ref',
      'entry-export-main-signature-i32-i32-to-i32',
      'production-handler-contract-declared',
      'non-stub-host-imports-present',
      'f64-tensor-memory-binding-validated',
      'production-candidate-runtime-probe-passed',
      'runtime-smoke-stubs-rejected-for-production',
      'handler-ready-flag-true',
      'runtime-execution-flag-true'
    ];
    const expectedProductionDispatchBlockedChecks = [
      'full-physics-validation-evidence-present'
    ];
    if (productionHostImports.runtimeScope !== 'production-candidate-host-imports'
      || productionHostImports.implementationStatus !== 'production-candidate-runtime-imports-present'
      || productionHostImportCandidate.schema !== ESHKOL_PRODUCTION_HOST_IMPORT_CANDIDATE_SCHEMA
      || productionHostImportCandidate.status !== 'production-candidate-runtime-imports-implemented'
      || productionHostImportCandidate.factory !== 'createEshkolHostImportObject'
      || productionHostImportCandidate.smokeRuntimeAbi !== 'wasm32-unknown-unknown:eshkol-host-imports-smoke-v0'
      || productionHostImportCandidate.productionRuntimeAbi !== 'wasm32-unknown-unknown:eshkol-host-imports-production-candidate-v0'
      || productionHostImportCandidate.runtimeScope !== 'production-candidate-host-imports'
      || productionHostImportCandidate.implementationStatus !== 'production-candidate-runtime-imports-present'
      || productionHostImportCandidate.runtimeSmokeStubsAllowed !== false
      || !arraysEqual(productionHostImportCandidate.tensorMemoryImports, ['ulg_read_f64', 'ulg_write_f64'])
      || !Array.isArray(productionHostImportCandidate.requiredNonStubImports)
      || productionHostImportCandidate.requiredNonStubImports.length === 0
      || !arraysEqual(productionHostImportCandidate.readinessRequires, expectedProductionCandidateReadiness)
      || !arraysEqual(productionHostImportCandidate.blockedBy, expectedProductionHandlerBlockers)) {
      throw new Error('Eshkol staged production host import candidate requirements changed');
    }
    const allowedExecutionClaims = Array.isArray(productionHandlerBoundary.allowedExecutionClaims)
      ? productionHandlerBoundary.allowedExecutionClaims
      : [];
    if (!allowedExecutionClaims.includes(tensorRuntimeContract.executionClaim)
      || !allowedExecutionClaims.includes('production-candidate-host-import-runtime-smoke-only')) {
      throw new Error('Eshkol staged production handler boundary does not allow the tensor runtime execution claim');
    }
    if (productionHandlerBoundary.tensorMemoryBinding?.source !== 'validation.closureDescriptor.descriptorBinding.closureTensorRuntimeContract.linearMemoryBinding'
      || productionHandlerBoundary.tensorMemoryBinding?.status !== tensorLinearMemoryBinding.status
      || productionHandlerBoundary.tensorMemoryBinding?.executionClaim !== tensorLinearMemoryBinding.executionClaim
      || productionHandlerBoundary.tensorMemoryBinding?.entryExportConsumesOffsets !== true) {
      throw new Error('Eshkol staged production handler boundary does not match tensor memory binding metadata');
    }
    if (productionCandidateRuntimeProbe.schema !== ESHKOL_PRODUCTION_CANDIDATE_RUNTIME_PROBE_SCHEMA
      || productionCandidateRuntimeProbe.status !== 'production-candidate-runtime-smoke-passed'
      || productionCandidateRuntimeProbe.executionClaim !== 'production-candidate-host-import-runtime-smoke-only'
      || productionCandidateRuntimeProbe.runtimeScope !== 'production-candidate-host-imports'
      || productionCandidateRuntimeProbe.implementationStatus !== 'production-candidate-runtime-imports-present'
      || productionCandidateRuntimeProbe.entryExport !== artifact.validation?.closureDescriptor?.entryExport
      || !arraysEqual(productionCandidateRuntimeProbe.entryArgs, [131072, 131136])
      || productionCandidateRuntimeProbe.expectedEntryResult !== 0
      || productionCandidateRuntimeProbe.changedBytesInDeclaredTensorRange !== 64
      || productionCandidateRuntimeProbe.outputTensorsProducedByEntryExport !== true
      || productionCandidateRuntimeProbe.productionHandlerReady !== true
      || productionCandidateRuntimeProbe.productionHandlerRuntimeExecution !== true
      || productionCandidateRuntimeProbe.scientificValidation !== false
      || productionCandidateRuntimeProbe.fullPhysicsValidation !== false
      || productionCandidateRuntimeProbe.fullFidelityMagnetarSimulation !== false
      || productionCandidateRuntimeProbe.hostImportOptions?.factory !== 'createEshkolHostImportObject'
      || productionCandidateRuntimeProbe.hostImportOptions?.productionCandidateRuntimeImports !== true
      || productionCandidateRuntimeProbe.hostImportOptions?.runtimeSmokeStubs !== false
      || productionCandidateRuntimeProbe.hostImportOptions?.f64TensorMemoryImports !== true
      || productionCandidateRuntimeProbe.hostImportCallCounts?.ulg_read_f64 !== 12
      || productionCandidateRuntimeProbe.hostImportCallCounts?.ulg_write_f64 !== 9
      || productionCandidateRuntimeProbe.blocker !== 'full-physics-validation-not-run') {
      throw new Error('Eshkol staged production candidate runtime probe does not preserve smoke-only runtime evidence');
    }
    const productionHandlerRuntimeExecution = productionHandlerBoundary.productionHandlerRuntimeExecution || {};
    if (productionHandlerRuntimeExecution.schema !== ESHKOL_PRODUCTION_HANDLER_RUNTIME_EXECUTION_SCHEMA
      || productionHandlerRuntimeExecution.status !== 'production-handler-runtime-smoke-executed'
      || productionHandlerRuntimeExecution.handlerId !== productionHandlerBoundary.handlerId
      || productionHandlerRuntimeExecution.moduleSource !== 'artifact.execution.module'
      || productionHandlerRuntimeExecution.entryExport !== productionHandlerBoundary.entryExport
      || productionHandlerRuntimeExecution.runtimeAbi !== productionHandlerBoundary.runtimeAbi
      || productionHandlerRuntimeExecution.runtimeScope !== 'production-candidate-host-imports'
      || productionHandlerRuntimeExecution.executionClaim !== 'production-candidate-host-import-runtime-smoke-only'
      || productionHandlerRuntimeExecution.argumentMode !== 'linear-memory-offsets'
      || !arraysEqual(productionHandlerRuntimeExecution.parameterTypes, ['i32', 'i32'])
      || !arraysEqual(productionHandlerRuntimeExecution.resultTypes, ['i32'])
      || !arraysEqual(productionHandlerRuntimeExecution.entryArgs, productionCandidateRuntimeProbe.entryArgs)
      || productionHandlerRuntimeExecution.entryResult !== productionCandidateRuntimeProbe.expectedEntryResult
      || productionHandlerRuntimeExecution.sampleSource !== productionCandidateRuntimeProbe.sampleSource
      || productionHandlerRuntimeExecution.linearMemoryBindingSource !== productionCandidateRuntimeProbe.linearMemoryBindingSource
      || productionHandlerRuntimeExecution.changedBytesInDeclaredTensorRange
        !== productionCandidateRuntimeProbe.changedBytesInDeclaredTensorRange
      || productionHandlerRuntimeExecution.outputTensorsProducedByEntryExport !== true
      || productionHandlerRuntimeExecution.hostImportCallCounts?.ulg_read_f64 !== 12
      || productionHandlerRuntimeExecution.hostImportCallCounts?.ulg_write_f64 !== 9
      || productionHandlerRuntimeExecution.scientificValidation !== false
      || productionHandlerRuntimeExecution.fullPhysicsValidation !== false
      || productionHandlerRuntimeExecution.fullFidelityMagnetarSimulation !== false
      || !arraysEqual(productionHandlerRuntimeExecution.blockedBy, expectedProductionHandlerBlockers)) {
      throw new Error('Eshkol staged production handler runtime execution evidence changed');
    }
    const productionDispatchPreflight = productionHandlerBoundary.dispatchPreflight || {};
    if (productionDispatchPreflight.schema !== ESHKOL_PRODUCTION_HANDLER_DISPATCH_PREFLIGHT_SCHEMA
      || productionDispatchPreflight.status !== 'blocked'
      || productionDispatchPreflight.ready !== false
      || productionDispatchPreflight.dispatchSchema !== PEERCOMPUTE_DISPATCH_HANDLER_CONTEXT_SCHEMA
      || productionDispatchPreflight.entryExport !== artifact.validation?.closureDescriptor?.entryExport
      || productionDispatchPreflight.currentRuntimeAbi !== tensorRuntimeContract.runtimeAbi
      || productionDispatchPreflight.requiredRuntimeAbi !== productionHostImportCandidate.productionRuntimeAbi
      || productionDispatchPreflight.moduleContentAddressing !== 'required'
      || productionDispatchPreflight.moduleSha256Field !== 'artifact.execution.module.sha256'
      || productionDispatchPreflight.tensorMemoryBindingSource !== 'validation.closureDescriptor.descriptorBinding.closureTensorRuntimeContract.linearMemoryBinding'
      || productionDispatchPreflight.hostImportsCandidateSource !== 'productionHandlerBoundary.hostImports.productionCandidate'
      || !arraysEqual(productionDispatchPreflight.requiredChecks, expectedProductionDispatchChecks)
      || !arraysEqual(productionDispatchPreflight.rejectedRuntimeScopes, ['deterministic-runtime-smoke-stubs'])
      || productionDispatchPreflight.runtimeSmokeStubsAllowed !== false
      || productionDispatchPreflight.handlerReadyRequired !== true
      || productionDispatchPreflight.runtimeExecutionRequired !== true
      || productionDispatchPreflight.fullPhysicsValidationRequired !== true
      || productionDispatchPreflight.scientificValidationRequired !== true
      || !arraysEqual(productionDispatchPreflight.blockedBy, expectedProductionHandlerBlockers)) {
      throw new Error('Eshkol staged production handler dispatch preflight requirements changed');
    }
    const productionDispatchCheckResults = Array.isArray(productionDispatchPreflight.checkResults)
      ? productionDispatchPreflight.checkResults
      : [];
    const productionDispatchCheckSummary = productionDispatchPreflight.checkSummary || {};
    const passedChecksFromResults = productionDispatchCheckResults
      .filter((entry) => entry?.ready === true)
      .map((entry) => entry.check);
    const blockedChecksFromResults = productionDispatchCheckResults
      .filter((entry) => entry?.ready !== true)
      .map((entry) => entry.check);
    if (productionDispatchCheckSummary.schema !== ESHKOL_PRODUCTION_HANDLER_DISPATCH_PREFLIGHT_CHECK_SUMMARY_SCHEMA
      || productionDispatchCheckSummary.status !== 'blocked'
      || productionDispatchCheckSummary.ready !== false
      || productionDispatchCheckSummary.totalRequiredCheckCount !== expectedProductionDispatchChecks.length
      || productionDispatchCheckSummary.passedCount !== expectedProductionDispatchPassedChecks.length
      || productionDispatchCheckSummary.blockedCount !== expectedProductionDispatchBlockedChecks.length
      || !arraysEqual(productionDispatchCheckSummary.passedChecks, expectedProductionDispatchPassedChecks)
      || !arraysEqual(productionDispatchCheckSummary.blockedChecks, expectedProductionDispatchBlockedChecks)
      || !arraysEqual(productionDispatchCheckResults.map((entry) => entry?.check), expectedProductionDispatchChecks)
      || !arraysEqual(passedChecksFromResults, expectedProductionDispatchPassedChecks)
      || !arraysEqual(blockedChecksFromResults, expectedProductionDispatchBlockedChecks)) {
      throw new Error('Eshkol staged production handler dispatch preflight check evidence changed');
    }
    const handlerBoundaryBlockers = Array.isArray(productionHandlerBoundary.blockers)
      ? productionHandlerBoundary.blockers
      : [];
    if (!arraysEqual(handlerBoundaryBlockers, expectedProductionHandlerBlockers)) {
      throw new Error(
        `Eshkol staged production handler boundary blockers changed: ${handlerBoundaryBlockers.join(', ') || 'none'}`
      );
    }
    if (artifact.execution?.module?.url !== `${eshkolClosureBundleName}.wasm`) {
      throw new Error(`Eshkol staged artifact has unexpected module URL: ${artifact.execution?.module?.url || 'unknown'}`);
    }
    if (artifact.execution?.serviceWorkerSafe !== true || artifact.validity?.requiresDynamicCode !== false) {
      throw new Error('Eshkol staged magnetar closure must remain service-worker-safe and dynamic-code-free');
    }
  }

  return {
    label: 'Eshkol magnetar closure descriptor bundle',
    source: input,
    target: eshkolTargetDir,
    command,
    action: dryRun ? 'would-export' : 'exported'
  };
}

function main() {
  if (moonlabOnly && eshkolOnly) {
    throw new Error('choose at most one of --moonlab-only or --eshkol-only');
  }
  const staged = [];
  if (!moonlabOnly) staged.push(...stageUlgCoreGeneratedAssets());
  if (!moonlabOnly) staged.push(...stageEshkolVmAssets());
  if (!eshkolOnly) staged.push(...stageMoonLabAssets());
  if (!moonlabOnly) staged.push(stageEshkolAssets());

  const summary = {
    schema: 'ulg.service-assets.staging.v0',
    repoRoot,
    projectsRoot,
    strictMode,
    createdAt,
    dryRun,
    staged
  };
  if (jsonOutput) {
    console.log(JSON.stringify(summary, null, 2));
    return;
  }
  for (const item of staged) {
    console.log(`${item.action}: ${item.label}`);
    console.log(`  source: ${item.source}`);
    console.log(`  target: ${item.target}`);
  }
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
