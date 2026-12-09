/**
 * @file index.js
 * @brief Public entry point for `@tsotchkecorp/ulg-view`.
 */

export {
  ULG_VIEW_FRAME_SCHEMA,
  ULG_VIEW_PASS_NAMES,
  ULG_PHASE_CODES,
  evaluateOpticalRefractiveIndex,
  evaluateOpticalRgbBands,
  createStandardOpticalDescriptors,
  createViewFrameDescriptor,
  validateViewFrameDescriptor,
} from './renderContract.js';

export {
  ULG_STUDIO_ENGINE_MODES,
  renderMultiPassFrame,
  summarizeMultiPassStats,
  encodePassToRgba,
  createBrowserWebGpuView,
  createStudioEngineToggle,
} from './browserWebGpuView.js';

export {
  buildViewFrameFromStudioBuffers,
  createSphPhaseSceneAdapter,
} from './sphPhaseSceneAdapter.js';
