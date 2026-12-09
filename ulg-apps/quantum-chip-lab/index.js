/**
 * @file index.js
 * @brief Application vertical entry descriptor for `ulg-apps/quantum-chip-lab/`.
 *
 * Imports ONLY `ulg-core` and `ulg-view` (zero circular imports into `src/runtime/sph/`).
 */

import {
  defaultWorkbenchConfig,
  runWannierAndBdgStage,
  runQgtlTopologicalStage,
  runLindbladAndQecStage,
  runRtlPhysicsCosimStage,
  buildQuantumChipViewFrame,
  runQuantumChipCoDesignPipeline,
} from './quantumChipWorkbench.js';

export const QUANTUM_CHIP_LAB_MANIFEST = Object.freeze({
  id: 'quantum-chip-lab',
  name: 'Quantum Materials & Hardware Co-Design Workbench',
  version: '2.0.0',
  htmlEntry: './quantum-chip-lab/quantum-chip-lab.html',
  coreDependencies: Object.freeze([
    'ulg-core/bridges/browserStackBridge.js',
    'ulg-core/bridges/ulg_wannier_export',
    'ulg-core/bridges/ulg_qgtl_bridge',
    'ulg-core/bridges/ulg_noise_channel_bridge',
    'ulg-core/bridges/ulg_rtl_physics_cosim',
  ]),
  viewDependencies: Object.freeze([
    'ulg-view/renderContract.js',
    'ulg-view/browserWebGpuView.js',
  ]),
  capabilities: Object.freeze([
    'wannier90-hr-export',
    'bdg-2d-superconductivity',
    'qgtl-fhs-chern-berry-qgt-qfi',
    'lindblad-t1-t2-open-systems',
    'libirrep-qec-bb72-bb144-bb288-surface-color-hgp',
    'rtl-physics-vmtj-photonic-superconducting-cosim',
    'closed-loop-thermal-em-strain-feedback',
  ]),
  zeroLegacySphImports: true,
});

export function createQuantumChipLabApp(initialOverrides = {}) {
  let lastResult = null;
  return Object.freeze({
    manifest: QUANTUM_CHIP_LAB_MANIFEST,
    getDefaultConfig: () => defaultWorkbenchConfig(initialOverrides),
    run(overrides = {}, options = {}) {
      lastResult = runQuantumChipCoDesignPipeline(
        { ...initialOverrides, ...overrides },
        options
      );
      return lastResult;
    },
    getLastResult: () => lastResult,
  });
}

export {
  defaultWorkbenchConfig,
  runWannierAndBdgStage,
  runQgtlTopologicalStage,
  runLindbladAndQecStage,
  runRtlPhysicsCosimStage,
  buildQuantumChipViewFrame,
  runQuantumChipCoDesignPipeline,
};
