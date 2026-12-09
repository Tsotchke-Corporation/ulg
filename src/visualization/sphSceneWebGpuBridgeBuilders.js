import {
  buildOpticalGpuTable,
  uploadOpticalGpuTable
} from '../runtime/material/opticalGpuBuffers.js';
import {
  SPH_NATIVE_WEBGPU_BACKGROUND_WGSL,
  SPH_RESIDENT_SURFACE_DRAW_COMPACT_POSITION_CAMERA_UNIFORM_BYTE_LENGTH,
  SPH_RESIDENT_SURFACE_DRAW_COMPACT_POSITION_WGSL,
  SPH_RESIDENT_SURFACE_DRAW_OVERLAY_WGSL
} from './nativeSurfaceMaterialWgsl.js';
import {
  rendererCanvasResizeRequired,
  resolveNativeSurfaceConsumerDeviceTransition
} from './nativeSurfaceResourceLifecycle.js';

const DEFAULT_GPU_TEXTURE_USAGE = {
  COPY_SRC: globalThis.GPUTextureUsage?.COPY_SRC ?? 1,
  COPY_DST: globalThis.GPUTextureUsage?.COPY_DST ?? 2,
  TEXTURE_BINDING: globalThis.GPUTextureUsage?.TEXTURE_BINDING ?? 4,
  RENDER_ATTACHMENT: globalThis.GPUTextureUsage?.RENDER_ATTACHMENT ?? 16
};

const DEFAULT_GPU_BUFFER_USAGE = {
  MAP_READ: globalThis.GPUBufferUsage?.MAP_READ ?? 1,
  COPY_SRC: globalThis.GPUBufferUsage?.COPY_SRC ?? 4,
  COPY_DST: globalThis.GPUBufferUsage?.COPY_DST ?? 8,
  UNIFORM: globalThis.GPUBufferUsage?.UNIFORM ?? 64,
  STORAGE: globalThis.GPUBufferUsage?.STORAGE ?? 128,
  INDIRECT: globalThis.GPUBufferUsage?.INDIRECT ?? 256
};

const DEFAULT_GPU_SHADER_STAGE = {
  VERTEX: globalThis.GPUShaderStage?.VERTEX ?? 1,
  FRAGMENT: globalThis.GPUShaderStage?.FRAGMENT ?? 2
};

const DEFAULT_NATIVE_WEBGPU_SURFACE_CANVAS_USAGE =
  DEFAULT_GPU_TEXTURE_USAGE.RENDER_ATTACHMENT
  | DEFAULT_GPU_TEXTURE_USAGE.COPY_SRC
  | DEFAULT_GPU_TEXTURE_USAGE.COPY_DST;

const DEFAULT_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE = 'native-webgpu-surface-consumer';
const DEFAULT_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_STATUS = 'native-webgpu-surface-consumer-ready';
const DEFAULT_SURFACE_DRAW_DEPTH_FORMAT = 'depth24plus';
const DEFAULT_SURFACE_REFRACTION_BACKFACE_DEPTH_FORMAT = 'depth32float';
const DEFAULT_SURFACE_DRAW_OIT_ACCUM_FORMAT = 'rgba16float';
const DEFAULT_SURFACE_DRAW_OIT_REVEAL_FORMAT = 'rgba8unorm';
const DEFAULT_SURFACE_DRAW_TEMPORAL_SWAP_POLICY = 'retain-last-overlay-until-replacement-ready';

function defaultNowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

export function ensureSphNativeWebGpuSurfaceConsumerRecord({
  device = null,
  renderer = null,
  sceneUserData = null,
  container = null,
  navigatorRef = null,
  width = 1,
  height = 1,
  knownLostDeviceSet = null,
  watchConsumerDeviceFn = null,
  resolvePixelRatioFn = (ratio) => Math.max(1, Number(ratio) || 1),
  nativeCanvasUsage = DEFAULT_NATIVE_WEBGPU_SURFACE_CANVAS_USAGE,
  nowMsFn = defaultNowMs
} = {}) {
  if (!renderer?.isNativeWebGPURenderer) return null;
  const schema = 'peercompute.ulg.sph-native-webgpu-surface-consumer.v0';
  const gpu = navigatorRef?.gpu || globalThis.navigator?.gpu;
  const canvas = renderer.domElement;
  const previous = renderer.userData?.sphNativeWebGpuSurfaceConsumer || null;
  const publish = (value) => {
    if (renderer.userData) renderer.userData.sphNativeWebGpuSurfaceConsumer = value;
    if (sceneUserData) sceneUserData.sphNativeWebGpuSurfaceConsumer = value;
    return value;
  };
  if (!device?.queue?.writeBuffer || !device?.createRenderPipeline) {
    return publish({
      schema,
      status: 'native-webgpu-surface-consumer-blocked-device',
      reason: 'native WebGPU main-canvas consumer requires the resident GPUDevice',
      requested: true,
      engineIntegration: 'engine-owned-main-canvas',
      usesResidentDevice: true,
      device: null,
      runtimeValidated: false,
      pixelValidationStatus: 'not-run',
      readbackSmokeValidationStatus: 'not-run',
      offscreenValidationStatus: 'not-run'
    });
  }
  try {
    if (!canvas?.getContext || !gpu?.getPreferredCanvasFormat) {
      throw new Error('native WebGPU main-canvas context unavailable');
    }
    const context = previous?.context || canvas.getContext('webgpu');
    if (!context) throw new Error('canvas.getContext("webgpu") returned null');
    const format = previous?.format || gpu.getPreferredCanvasFormat();
    const ownerView = canvas.ownerDocument?.defaultView || container?.ownerDocument?.defaultView || globalThis;
    const pixelRatio = resolvePixelRatioFn(ownerView.devicePixelRatio ?? globalThis.devicePixelRatio);
    const cssWidth = container?.clientWidth || width;
    const cssHeight = container?.clientHeight || height;
    const currentPixelRatio = renderer.getPixelRatio?.() ?? null;
    const resizeNeeded = rendererCanvasResizeRequired({
      canvasWidth: canvas.width,
      canvasHeight: canvas.height,
      width: cssWidth,
      height: cssHeight,
      pixelRatio,
      currentPixelRatio
    });
    if (resizeNeeded) {
      if (
        !Number.isFinite(Number(currentPixelRatio))
        || Math.abs(Number(currentPixelRatio) - pixelRatio) > 1e-6
      ) {
        renderer.setPixelRatio(pixelRatio);
      }
      renderer.setSize(cssWidth, cssHeight, false);
    }
    const needsConfigure = Boolean(
      previous?.device !== device
      || previous?.format !== format
      || previous?.context !== context
      || previous?.configuredCanvasWidth !== canvas.width
      || previous?.configuredCanvasHeight !== canvas.height
      || previous?.configuredUsage !== nativeCanvasUsage
      || previous?.configuredAlphaMode !== 'opaque'
    );
    const canReuseConsumer = Boolean(
      !needsConfigure
      && previous?.schema === schema
      && previous.status === 'native-webgpu-surface-consumer-context-ready'
      && previous.canvas === canvas
      && previous.context === context
      && previous.format === format
      && previous.device === device
      && previous.gpuDevice === device
      && previous.configuredFormat === format
      && previous.configuredDevice === device
      && previous.runtimeValidated === true
      && previous.textureViewReady === true
      && previous.renderTargetReady === true
      && previous.deviceLost !== true
      && !knownLostDeviceSet?.has(device)
    );
    if (canReuseConsumer) {
      previous.deviceTransitionStatus = 'native-surface-consumer-same-device';
      previous.sameDeviceTransition = true;
      previous.updatedAtMs = nowMsFn();
      watchConsumerDeviceFn?.(previous);
      return publish(previous);
    }
    const deviceTransition = resolveNativeSurfaceConsumerDeviceTransition({
      previous,
      device,
      presentationReconfigured: Boolean(needsConfigure && previous?.device === device),
      deviceKnownLost: Boolean(knownLostDeviceSet?.has(device))
    });
    if (deviceTransition.deviceKnownLost) {
      throw new Error(deviceTransition.deviceLostReason);
    }
    if (needsConfigure) {
      context.configure({
        device,
        format,
        usage: nativeCanvasUsage,
        alphaMode: 'opaque'
      });
    }
    const contextConfigureCount = (previous?.contextConfigureCount || 0) + (needsConfigure ? 1 : 0);
    const consumer = {
      schema,
      status: 'native-webgpu-surface-consumer-context-ready',
      reason: null,
      requested: true,
      engineIntegration: 'engine-owned-main-canvas',
      canvas,
      context,
      format,
      device,
      gpuDevice: device,
      usesResidentDevice: true,
      textureViewReady: true,
      renderTargetReady: true,
      runtimeValidated: true,
      deviceTransitionStatus: deviceTransition.status,
      sameDeviceTransition: deviceTransition.sameDevice,
      pixelValidationStatus: deviceTransition.pixelValidationStatus,
      deviceLost: deviceTransition.deviceLost,
      deviceLostReason: deviceTransition.deviceLostReason,
      deviceLostInfo: deviceTransition.deviceLostInfo,
      readbackSmokeValidationStatus: deviceTransition.readbackSmokeValidationStatus,
      readbackSmokeValidationReason: deviceTransition.readbackSmokeValidationReason,
      readbackSmokeValidationSample: deviceTransition.readbackSmokeValidationSample,
      configuredCanvasWidth: canvas.width,
      configuredCanvasHeight: canvas.height,
      configuredFormat: format,
      configuredDevice: device,
      configuredUsage: nativeCanvasUsage,
      configuredAlphaMode: 'opaque',
      contextConfigureCount,
      lastContextConfigureReason: needsConfigure
        ? 'native-surface-consumer-ensure'
        : (previous?.lastContextConfigureReason ?? null),
      offscreenValidationStatus: deviceTransition.offscreenValidationStatus,
      offscreenValidationReason: deviceTransition.offscreenValidationReason,
      offscreenValidationSample: deviceTransition.offscreenValidationSample,
      offscreenValidationNonzeroPixelCount: deviceTransition.offscreenValidationNonzeroPixelCount,
      offscreenValidationPixelCount: deviceTransition.offscreenValidationPixelCount,
      offscreenValidationWidth: deviceTransition.offscreenValidationWidth,
      offscreenValidationHeight: deviceTransition.offscreenValidationHeight,
      getCurrentTextureView() {
        return context.getCurrentTexture().createView();
      },
      updatedAtMs: nowMsFn(),
      scientificValidation: false,
      sphValidation: false,
      surfaceExtractionValidation: false,
      fullPhysicsValidation: false
    };
    watchConsumerDeviceFn?.(consumer);
    return publish(consumer);
  } catch (error) {
    return publish({
      schema,
      status: 'native-webgpu-surface-consumer-context-error',
      reason: error instanceof Error ? error.message : String(error),
      requested: true,
      engineIntegration: 'engine-owned-main-canvas',
      canvas,
      context: null,
      format: null,
      device,
      gpuDevice: device,
      usesResidentDevice: true,
      textureViewReady: false,
      renderTargetReady: false,
      runtimeValidated: false,
      deviceLost: Boolean(knownLostDeviceSet?.has(device)),
      deviceLostReason: knownLostDeviceSet?.has(device)
        ? 'native WebGPU device is already known lost'
        : null,
      pixelValidationStatus: 'not-run',
      readbackSmokeValidationStatus: 'not-run',
      offscreenValidationStatus: 'not-run',
      updatedAtMs: nowMsFn(),
      scientificValidation: false,
      sphValidation: false,
      surfaceExtractionValidation: false,
      fullPhysicsValidation: false
    });
  }
}

export function configureSphNativeWebGpuSurfaceConsumerCanvas(bridge, {
  reason = 'native-webgpu-surface-consumer-draw',
  nativeConsumer = null,
  sceneUserData = null,
  provisionalReceipt = null,
  nativeConsumerBridgeMode = DEFAULT_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE,
  nativeCanvasUsage = DEFAULT_NATIVE_WEBGPU_SURFACE_CANVAS_USAGE,
  nowMsFn = defaultNowMs
} = {}) {
  if (bridge?.rendererBridge !== nativeConsumerBridgeMode) return false;
  const canvas = bridge.canvas;
  const context = bridge.context;
  const device = bridge.device;
  const format = bridge.format;
  if (!canvas || !context?.configure || !device || !format) return false;
  const needsConfigure = Boolean(
    bridge.configuredCanvasWidth !== canvas.width
    || bridge.configuredCanvasHeight !== canvas.height
    || bridge.configuredFormat !== format
    || bridge.configuredDevice !== device
    || bridge.configuredUsage !== nativeCanvasUsage
    || bridge.configuredAlphaMode !== 'opaque'
  );
  if (!needsConfigure) return false;
  context.configure({
    device,
    format,
    usage: nativeCanvasUsage,
    alphaMode: 'opaque'
  });
  if (provisionalReceipt) {
    provisionalReceipt.nativeContextReconfigured = true;
  }
  bridge.configuredCanvasWidth = canvas.width;
  bridge.configuredCanvasHeight = canvas.height;
  bridge.configuredFormat = format;
  bridge.configuredDevice = device;
  bridge.configuredUsage = nativeCanvasUsage;
  bridge.configuredAlphaMode = 'opaque';
  bridge.contextConfigureCount = (bridge.contextConfigureCount || 0) + 1;
  bridge.lastContextConfigureReason = reason;
  if (nativeConsumer?.context === context) {
    nativeConsumer.configuredCanvasWidth = canvas.width;
    nativeConsumer.configuredCanvasHeight = canvas.height;
    nativeConsumer.configuredFormat = format;
    nativeConsumer.configuredDevice = device;
    nativeConsumer.configuredUsage = nativeCanvasUsage;
    nativeConsumer.configuredAlphaMode = 'opaque';
    nativeConsumer.contextConfigureCount = (nativeConsumer.contextConfigureCount || 0) + 1;
    nativeConsumer.lastContextConfigureReason = reason;
    nativeConsumer.updatedAtMs = nowMsFn();
    if (sceneUserData) {
      sceneUserData.sphNativeWebGpuSurfaceConsumer = nativeConsumer;
    }
  }
  return true;
}

export function ensureSphNativeSurfaceBackgroundRendererPipeline(bridge, {
  provisionalReceipt = null,
  depthFormat = DEFAULT_SURFACE_DRAW_DEPTH_FORMAT,
  gpuBufferUsage = DEFAULT_GPU_BUFFER_USAGE
} = {}) {
  if (!bridge?.device || !bridge?.format) return null;
  const existing = bridge.backgroundImageRenderer;
  if (existing?.pipeline && existing?.stagedMrtPipeline) return existing;
  const module = bridge.device.createShaderModule({
    label: 'ulg-sph-native-surface-background',
    code: SPH_NATIVE_WEBGPU_BACKGROUND_WGSL
  });
  const stagedMrtPipeline = bridge.device.createRenderPipeline({
    label: 'ulg-sph-native-surface-background-staged-mrt',
    layout: 'auto',
    vertex: { module, entryPoint: 'vs_main' },
    fragment: {
      module,
      entryPoint: 'fs_staged_mrt_main',
      targets: [{ format: bridge.format }, { format: bridge.format }]
    },
    primitive: { topology: 'triangle-list' },
    depthStencil: {
      format: depthFormat,
      depthWriteEnabled: false,
      depthCompare: 'always'
    }
  });
  if (existing?.pipeline) {
    existing.stagedMrtPipeline = stagedMrtPipeline;
    if (
      bridge.backgroundImageTexture
      && existing.sampler
      && existing.uniformBuffer
    ) {
      existing.stagedMrtBindGroup = bridge.device.createBindGroup({
        label: 'ulg-sph-native-surface-background-staged-mrt',
        layout: stagedMrtPipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: bridge.backgroundImageTexture.createView() },
          { binding: 1, resource: existing.sampler },
          { binding: 2, resource: { buffer: existing.uniformBuffer } }
        ]
      });
    }
    return existing;
  }
  const pipeline = bridge.device.createRenderPipeline({
    label: 'ulg-sph-native-surface-background',
    layout: 'auto',
    vertex: { module, entryPoint: 'vs_main' },
    fragment: {
      module,
      entryPoint: 'fs_main',
      targets: [{ format: bridge.format }]
    },
    primitive: { topology: 'triangle-list' },
    depthStencil: {
      format: depthFormat,
      depthWriteEnabled: false,
      depthCompare: 'always'
    }
  });
  const sampler = bridge.device.createSampler({
    label: 'ulg-sph-native-surface-background',
    magFilter: 'linear',
    minFilter: 'linear',
    addressModeU: 'clamp-to-edge',
    addressModeV: 'clamp-to-edge'
  });
  const uniformBuffer = bridge.device.createBuffer({
    label: 'ulg-sph-native-surface-background-cover',
    size: 4 * Float32Array.BYTES_PER_ELEMENT,
    usage: gpuBufferUsage.UNIFORM | gpuBufferUsage.COPY_DST
  });
  bridge.backgroundImageRenderer = {
    pipeline,
    stagedMrtPipeline,
    sampler,
    uniformBuffer,
    bindGroup: null,
    stagedMrtBindGroup: null,
    coverScaleKey: null,
    imageWidth: 0,
    imageHeight: 0
  };
  provisionalReceipt?.newDestroyableResources.set(
    uniformBuffer,
    { kind: 'candidate-background-image-uniform-buffer' }
  );
  return bridge.backgroundImageRenderer;
}

export function ensureSphResidentSurfaceDrawDepthViewTarget(bridge, {
  provisionalReceipt = null,
  depthFormat = DEFAULT_SURFACE_DRAW_DEPTH_FORMAT,
  gpuTextureUsage = DEFAULT_GPU_TEXTURE_USAGE
} = {}) {
  if (!bridge?.device || !bridge?.canvas) return null;
  const widthPx = bridge.canvas.width || 1;
  const heightPx = bridge.canvas.height || 1;
  if (
    bridge.depthTexture
    && bridge.depthTextureWidth === widthPx
    && bridge.depthTextureHeight === heightPx
  ) {
    return bridge.depthTexture.createView();
  }
  const previousDepthTexture = bridge.depthTexture ?? null;
  let nextDepthTexture = null;
  let nextDepthView = null;
  try {
    nextDepthTexture = bridge.device.createTexture({
      label: 'ulg-sph-resident-surface-draw-depth',
      size: [widthPx, heightPx],
      format: depthFormat,
      usage: gpuTextureUsage.RENDER_ATTACHMENT | gpuTextureUsage.COPY_SRC
    });
    nextDepthView = nextDepthTexture.createView();
  } catch (error) {
    try { nextDepthTexture?.destroy?.(); } catch { /* device teardown */ }
    throw error;
  }
  if (provisionalReceipt) {
    provisionalReceipt.newDepthTextures.add(nextDepthTexture);
    if (previousDepthTexture) {
      provisionalReceipt.deferredDepthTextures.add(previousDepthTexture);
    }
  } else {
    previousDepthTexture?.destroy?.();
  }
  bridge.depthTexture = nextDepthTexture;
  bridge.depthTextureWidth = widthPx;
  bridge.depthTextureHeight = heightPx;
  bridge.depthAttachmentReady = true;
  return nextDepthView;
}

export function ensureSphNativeSurfaceBoxWireframePipeline(bridge, {
  pipelineCache = null,
  provisionalReceipt = null,
  boxWireframeWgsl,
  uniformByteLength = 96,
  uniformFloats = 24,
  depthFormat = DEFAULT_SURFACE_DRAW_DEPTH_FORMAT,
  gpuBufferUsage = DEFAULT_GPU_BUFFER_USAGE
} = {}) {
  if (!bridge?.device || !bridge?.format) return null;
  if (bridge.boxWireframe?.pipeline) return bridge.boxWireframe;
  const device = bridge.device;
  let pipelineByFormat = pipelineCache?.get(device);
  if (!pipelineByFormat && pipelineCache) {
    pipelineByFormat = new Map();
    pipelineCache.set(device, pipelineByFormat);
  }
  let pipeline = pipelineByFormat?.get(bridge.format) || null;
  if (!pipeline) {
    const module = device.createShaderModule({
      label: 'ulg-sph-native-surface-box-wireframe',
      code: boxWireframeWgsl
    });
    pipeline = device.createRenderPipeline({
      label: 'ulg-sph-native-surface-box-wireframe',
      layout: 'auto',
      vertex: { module, entryPoint: 'vs_main' },
      fragment: {
        module,
        entryPoint: 'fs_main',
        targets: [{
          format: bridge.format,
          blend: {
            color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
            alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }
          }
        }]
      },
      primitive: { topology: 'line-list' },
      depthStencil: {
        format: depthFormat,
        depthWriteEnabled: false,
        depthCompare: 'less-equal'
      }
    });
    pipelineByFormat?.set(bridge.format, pipeline);
  }
  let uniformBuffer = null;
  try {
    uniformBuffer = device.createBuffer({
      label: 'ulg-sph-native-surface-box-wireframe-params',
      size: uniformByteLength,
      usage: gpuBufferUsage.UNIFORM | gpuBufferUsage.COPY_DST
    });
    const bindGroup = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer: uniformBuffer } }]
    });
    bridge.boxWireframe = {
      pipeline,
      uniformBuffer,
      bindGroup,
      paramsArray: new Float32Array(uniformFloats)
    };
    provisionalReceipt?.newDestroyableResources.set(
      uniformBuffer,
      { kind: 'candidate-box-wireframe-uniform-buffer' }
    );
    return bridge.boxWireframe;
  } catch (error) {
    uniformBuffer?.destroy?.();
    throw error;
  }
}

export function ensureSphResidentSurfaceDrawOitTargetsForBridge(bridge, {
  oitAccumFormat = DEFAULT_SURFACE_DRAW_OIT_ACCUM_FORMAT,
  oitRevealFormat = DEFAULT_SURFACE_DRAW_OIT_REVEAL_FORMAT,
  gpuTextureUsage = DEFAULT_GPU_TEXTURE_USAGE
} = {}) {
  if (!bridge?.device || !bridge?.canvas) return null;
  const widthPx = bridge.canvas.width || 1;
  const heightPx = bridge.canvas.height || 1;
  if (
    bridge.oitAccumTexture
    && bridge.oitRevealTexture
    && bridge.oitWidth === widthPx
    && bridge.oitHeight === heightPx
  ) {
    return {
      accumView: bridge.oitAccumTexture.createView(),
      revealView: bridge.oitRevealTexture.createView()
    };
  }
  bridge.oitAccumTexture?.destroy?.();
  bridge.oitRevealTexture?.destroy?.();
  bridge.oitAccumTexture = bridge.device.createTexture({
    label: 'ulg-sph-resident-surface-draw-oit-accum',
    size: [widthPx, heightPx],
    format: oitAccumFormat,
    usage: gpuTextureUsage.RENDER_ATTACHMENT | gpuTextureUsage.TEXTURE_BINDING
  });
  bridge.oitRevealTexture = bridge.device.createTexture({
    label: 'ulg-sph-resident-surface-draw-oit-reveal',
    size: [widthPx, heightPx],
    format: oitRevealFormat,
    usage: gpuTextureUsage.RENDER_ATTACHMENT | gpuTextureUsage.TEXTURE_BINDING
  });
  bridge.oitWidth = widthPx;
  bridge.oitHeight = heightPx;
  bridge.oitTargetsReady = true;
  return {
    accumView: bridge.oitAccumTexture.createView(),
    revealView: bridge.oitRevealTexture.createView()
  };
}

export function ensureSphNativeWebGpuSurfacePixelValidationTextureForBridge(bridge, {
  provisionalReceipt = null,
  gpuTextureUsage = DEFAULT_GPU_TEXTURE_USAGE
} = {}) {
  if (!bridge?.device || !bridge?.format) return null;
  if (bridge.pixelValidationTexture && bridge.pixelValidationTextureFormat === bridge.format) {
    return bridge.pixelValidationTexture;
  }
  const previousTexture = bridge.pixelValidationTexture ?? null;
  const nextTexture = bridge.device.createTexture({
    label: 'ulg-sph-native-webgpu-surface-consumer-pixel-validation-target',
    size: [1, 1],
    format: bridge.format,
    usage: gpuTextureUsage.RENDER_ATTACHMENT | gpuTextureUsage.COPY_SRC
  });
  if (provisionalReceipt) {
    provisionalReceipt.newDestroyableResources.set(
      nextTexture,
      { kind: 'candidate-pixel-validation-texture' }
    );
    if (previousTexture) {
      provisionalReceipt.deferredDestroyableResources.set(
        previousTexture,
        {
          kind: 'superseded-pixel-validation-texture',
          reason:
            'native-pixel-validation-texture-replaced-after-composite-submit'
        }
      );
    }
  } else {
    previousTexture?.destroy?.();
  }
  bridge.pixelValidationTexture = nextTexture;
  bridge.pixelValidationTextureFormat = bridge.format;
  return bridge.pixelValidationTexture;
}

export function buildSphResidentSurfaceDrawRenderBridge({
  device = null,
  surfaceDrawExecution = null,
  nativeConsumer = null,
  navigatorRef = null,
  previousBridge = null,
  opticalGpuTable = null,
  currentMaterialProperties = null,
  enableNativeSurfacePixelValidation = false,
  resolveOverlayPolicyFn = () => ({ enabled: false, status: 'disabled', reason: 'overlay-policy-unavailable' }),
  resolveNativeDrawInputFn = () => ({ buffer: null, layout: 'unavailable' }),
  ensureOverlayCanvasFn = () => null,
  resizeOverlayCanvasFn = () => {},
  opticalGpuTableBindingLayoutSignatureFn = () => '',
  retryPendingProvisionalResourceReceiptFn = () => false,
  canReuseNativeBridgeFn = () => false,
  opticalGpuTableBufferContentsEqualFn = () => false,
  residentSurfaceDrawOrderFn = () => [],
  residentSurfaceCameraPositionMFn = () => [0, 0, 0],
  compactResidentSurfaceDrawSurfacesFn = (surfaces) => surfaces,
  resolveNativeSurfaceDebugModeFn = () => 'none',
  backgroundClearValueFn = () => ({ r: 0, g: 0, b: 0, a: 1 }),
  stageRenderBridgeCandidateFn = (candidate) => candidate,
  nativeConsumerBridgeMode = DEFAULT_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE,
  nativeConsumerBridgeStatus = DEFAULT_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_STATUS,
  nativeCanvasUsage = DEFAULT_NATIVE_WEBGPU_SURFACE_CANVAS_USAGE,
  depthFormat = DEFAULT_SURFACE_DRAW_DEPTH_FORMAT,
  refractionBackfaceDepthFormat = DEFAULT_SURFACE_REFRACTION_BACKFACE_DEPTH_FORMAT,
  temporalSwapPolicy = DEFAULT_SURFACE_DRAW_TEMPORAL_SWAP_POLICY,
  gpuTextureUsage = DEFAULT_GPU_TEXTURE_USAGE,
  gpuBufferUsage = DEFAULT_GPU_BUFFER_USAGE,
  gpuShaderStage = DEFAULT_GPU_SHADER_STAGE
} = {}) {
  const bridgeOwnedAllocations = new Set();
  const trackBridgeOwnedAllocation = (resource) => {
    if (resource && typeof resource.destroy === 'function') {
      bridgeOwnedAllocations.add(resource);
    }
    return resource;
  };
  const releaseBridgeOwnedAllocations = () => {
    for (const resource of bridgeOwnedAllocations) {
      try { resource.destroy(); } catch { /* device teardown */ }
    }
    bridgeOwnedAllocations.clear();
  };
  const useNativeConsumer = Boolean(nativeConsumer?.context && nativeConsumer?.canvas);
  const overlayPolicy = useNativeConsumer
    ? {
        schema: 'peercompute.ulg.sph-resident-surface-draw-overlay-policy.v0',
        status: 'surface-draw-native-webgpu-main-canvas',
        reason: null,
        mode: 'native-webgpu-main-canvas',
        enabled: true,
        scientificValidation: false,
        sphValidation: false,
        fullPhysicsValidation: false
      }
    : resolveOverlayPolicyFn({ refresh: true });
  if (!overlayPolicy.enabled) {
    return {
      schema: 'peercompute.ulg.sph-resident-surface-draw-render-bridge.v0',
      status: overlayPolicy.status,
      reason: overlayPolicy.reason,
      rendererBridge: 'pending-three-webgpu-binding',
      visibleRenderSource: 'three-marching-cubes-fallback',
      overlayPolicy,
      scientificValidation: false,
      sphValidation: false,
      surfaceExtractionValidation: false,
      fullPhysicsValidation: false
    };
  }
  try {
    const gpu = navigatorRef?.gpu || globalThis.navigator?.gpu;
    const nativeDrawInput = resolveNativeDrawInputFn(surfaceDrawExecution);
    const surfaceInputBuffer = nativeDrawInput.buffer || null;
    const surfaceInputLayout = nativeDrawInput.layout;
    const useCompactPositionRows =
      surfaceInputLayout === 'webgpu-marching-cubes-compact-position-rows';
    const cameraBufferByteLength = useCompactPositionRows
      ? SPH_RESIDENT_SURFACE_DRAW_COMPACT_POSITION_CAMERA_UNIFORM_BYTE_LENGTH
      : 16 * Float32Array.BYTES_PER_ELEMENT;
    if (!device?.createRenderPipeline || !surfaceInputBuffer || !surfaceDrawExecution?.drawIndirectRowsBuffer) {
      return {
        status: 'surface-draw-overlay-unavailable',
        reason: 'retained surface input and indirect buffers are required'
      };
    }
    const canvas = useNativeConsumer
      ? nativeConsumer.canvas
      : ensureOverlayCanvasFn();
    const context = useNativeConsumer
      ? nativeConsumer.context
      : canvas?.getContext?.('webgpu');
    if (!canvas || !context || !gpu?.getPreferredCanvasFormat) {
      return {
        status: 'surface-draw-overlay-unavailable',
        reason: 'WebGPU canvas context unavailable'
      };
    }
    const format = nativeConsumer?.format || gpu.getPreferredCanvasFormat();
    if (!useNativeConsumer) resizeOverlayCanvasFn({ canvas });
    if (!useNativeConsumer) {
      context.configure({
        device,
        format,
        usage: gpuTextureUsage.RENDER_ATTACHMENT,
        alphaMode: 'opaque'
      });
    }
    const bridgeOpticalGpuTable = opticalGpuTable?.recordCount > 0
      ? opticalGpuTable
      : buildOpticalGpuTable([{ material: 'unknown', phase: 'unknown' }], {
          materialProperties: currentMaterialProperties || {}
        });
    const bridgeOpticalGpuTableReuseKey = [
      bridgeOpticalGpuTable.recordCount,
      bridgeOpticalGpuTable.recordStrideFloats,
      bridgeOpticalGpuTable.spectralSampleCount,
      bridgeOpticalGpuTable.spectralSampleStrideFloats
    ].join(':');
    const bridgeOpticalGpuTableBindingLayoutSignature =
      opticalGpuTableBindingLayoutSignatureFn(bridgeOpticalGpuTable);
    retryPendingProvisionalResourceReceiptFn(previousBridge);
    const canReuseNativeBridge = Boolean(
      useNativeConsumer
      && canReuseNativeBridgeFn(previousBridge, {
        device,
        context,
        format,
        surfaceInputLayout,
        cameraBufferByteLength
      })
    );
    if (canReuseNativeBridge) {
      const opticalGpuBufferUpdateRequired =
        !opticalGpuTableBufferContentsEqualFn(
          previousBridge.opticalGpuTable,
          bridgeOpticalGpuTable
        );
      const nextOpticalGpuBuffers = opticalGpuBufferUpdateRequired
        ? uploadOpticalGpuTable(device, bridgeOpticalGpuTable)
        : previousBridge.opticalGpuBuffers;
      const candidateAllocations = new Set();
      if (opticalGpuBufferUpdateRequired) {
        trackBridgeOwnedAllocation(nextOpticalGpuBuffers.recordsBuffer);
        trackBridgeOwnedAllocation(nextOpticalGpuBuffers.spectralSamplesBuffer);
        candidateAllocations.add(nextOpticalGpuBuffers.recordsBuffer);
        candidateAllocations.add(nextOpticalGpuBuffers.spectralSamplesBuffer);
      }
      const opticalGpuBufferUpdate = opticalGpuBufferUpdateRequired
        ? {
            updated: true,
            status: 'optical-gpu-buffers-candidate-replacement-staged'
          }
        : {
            updated: false,
            status: 'optical-gpu-buffers-current-table-retained'
          };
      const bindGroup = device.createBindGroup({
        label: 'ulg-sph-resident-surface-draw-overlay-bind-group',
        layout: previousBridge.bindGroupLayout,
        entries: [
          { binding: 0, resource: { buffer: surfaceInputBuffer } },
          { binding: 1, resource: { buffer: previousBridge.cameraBuffer } },
          { binding: 2, resource: { buffer: nextOpticalGpuBuffers.recordsBuffer } },
          { binding: 3, resource: { buffer: nextOpticalGpuBuffers.spectralSamplesBuffer } },
          {
            binding: 4,
            resource: {
              buffer: nativeDrawInput.normalBuffer || previousBridge.fieldGradientDummyBuffer
            }
          },
          {
            binding: 5,
            resource: {
              buffer: nativeDrawInput.temperatureBuffer || previousBridge.temperatureDummyBuffer
            }
          }
        ]
      });
      const indirectStrideBytes = 4 * Uint32Array.BYTES_PER_ELEMENT;
      const drawOrder = residentSurfaceDrawOrderFn(surfaceDrawExecution.surfaces || [], {
        indirectStrideBytes,
        cameraPositionM: residentSurfaceCameraPositionMFn()
      });
      const drawOrderSurfaceIndices = drawOrder.map((row) => row.surfaceIndex);
      const drawOrderIndirectOffsets = drawOrder.map((row) => row.indirectOffsetBytes);
      const surfaceDrawSurfaces = compactResidentSurfaceDrawSurfacesFn(
        surfaceDrawExecution.surfaces || [],
        8,
        bridgeOpticalGpuTable
      );
      const nativeSurfaceDebugMode = resolveNativeSurfaceDebugModeFn();
      const updateCount = Math.max(0, Math.round(Number(previousBridge.updateCount) || 0)) + 1;
      const drawState = {
        bindGroup,
        surfaceDrawExecution,
        surfaceInputBuffer,
        additionalSurfaceDraws: (
          !opticalGpuBufferUpdateRequired
          && previousBridge.drawState?.surfaceDrawExecution
            ?.schroederSpatialSourceFamily
            === surfaceDrawExecution?.schroederSpatialSourceFamily
          && Array.isArray(previousBridge.drawState?.additionalSurfaceDraws)
        )
          ? previousBridge.drawState.additionalSurfaceDraws
          : [],
        drawIndirectRowsBuffer: surfaceDrawExecution.drawIndirectRowsBuffer,
        surfaceCount: surfaceDrawExecution.surfaceCount,
        sourceSurfaceCount: surfaceDrawExecution.surfaceCount,
        surfaces: surfaceDrawSurfaces,
        drawOrder,
        drawOrderSurfaceIndices,
        drawOrderIndirectOffsets,
        drawOrderingPolicy: 'resident-surface-render-order-depth-policy',
        depthPolicy: 'all-surfaces-depth-write',
        depthAttachmentFormat: depthFormat,
        transparencyCompositeMode: 'disabled-opaque-pbr',
        surfaceAlphaMode: 'opaque',
        surfaceBlendEnabled: false,
        surfaceDepthWriteEnabled: true,
        oitAccumFormat: null,
        oitRevealFormat: null,
        opticalRenderSource: 'closure-derived-optical-gpu-table',
        opticalGpuBufferUpdateStatus: opticalGpuBufferUpdate.status,
        opticalRecordCount: bridgeOpticalGpuTable.recordCount,
        opticalRecordStrideFloats: bridgeOpticalGpuTable.recordStrideFloats,
        opticalSpectralSampleCount: bridgeOpticalGpuTable.spectralSampleCount,
        opticalSpectralSampleStrideFloats: bridgeOpticalGpuTable.spectralSampleStrideFloats,
        temporalSwapPolicy,
        indirectStrideBytes,
        surfaceInputLayout,
        surfaceInputRowStrideFloats: nativeDrawInput.rowStrideFloats,
        packedNormalBuffer: nativeDrawInput.normalBuffer || null,
        packedNormalBufferByteLength: nativeDrawInput.normalBufferByteLength || 0,
        packedNormalRowCount: nativeDrawInput.normalRowCount || 0,
        packedNormalEncoding: nativeDrawInput.normalEncoding || null,
        packedNormalSurfaceGenerationId: nativeDrawInput.normalSurfaceGenerationId ?? null,
        vertexTemperatureBuffer: nativeDrawInput.temperatureBuffer || null,
        vertexTemperatureBufferByteLength: nativeDrawInput.temperatureBufferByteLength || 0,
        vertexTemperatureRowCount: nativeDrawInput.temperatureRowCount || 0,
        vertexTemperatureEncoding: nativeDrawInput.temperatureEncoding || null,
        vertexTemperatureSurfaceGenerationId:
          nativeDrawInput.temperatureSurfaceGenerationId ?? null,
        vertexTemperatureVolumeGenerationId:
          nativeDrawInput.temperatureVolumeGenerationId ?? null,
        vertexTemperatureAdditionalSubmitCount:
          nativeDrawInput.temperatureAdditionalSubmitCount ?? null,
        compactPositionDrawState: nativeDrawInput.compactPositionDrawState
      };
      const stagedBridge = Object.assign(Object.create(previousBridge), {
        backgroundImageRenderer: previousBridge.backgroundImageRenderer
          ? { ...previousBridge.backgroundImageRenderer }
          : null,
        boxWireframe: previousBridge.boxWireframe
          ? {
              ...previousBridge.boxWireframe,
              paramsArray: previousBridge.boxWireframe.paramsArray
                ? new Float32Array(previousBridge.boxWireframe.paramsArray)
                : new Float32Array(24)
            }
          : null,
        additionalSurfaceCameraBuffers: new Map(
          previousBridge.additionalSurfaceCameraBuffers || []
        ),
        nativeSurfaceDeferredResourceReleases: [
          ...(previousBridge.nativeSurfaceDeferredResourceReleases || [])
        ],
        retiredSurfaceResourceOwners: [
          ...(previousBridge.retiredSurfaceResourceOwners || [])
        ],
        retiredBackgroundImageTextures: [
          ...(previousBridge.retiredBackgroundImageTextures || [])
        ]
      });
      Object.assign(stagedBridge, {
        released: false,
        status: nativeConsumerBridgeStatus,
        rendererBridge: nativeConsumerBridgeMode,
        visibleRenderSource: 'resident-surface-draw-native-webgpu-consumer',
        reason: null,
        overlayPolicy,
        canvas,
        context,
        device,
        format,
        engineIntegration: 'native-webgpu-engine-main-canvas-no-overlay',
        externalGpuBufferGeometry: true,
        externalGpuBufferByteLength: nativeDrawInput.byteLength,
        externalGpuBufferVertexRowStrideFloats: nativeDrawInput.rowStrideFloats,
        externalGpuBufferInputLayout: surfaceInputLayout,
        externalGpuBufferNormalAttribute: Boolean(nativeDrawInput.normalAttribute),
        externalGpuBufferPackedNormalByteLength: nativeDrawInput.normalBufferByteLength || 0,
        externalGpuBufferPackedNormalRowCount: nativeDrawInput.normalRowCount || 0,
        externalGpuBufferPackedNormalEncoding: nativeDrawInput.normalEncoding || null,
        externalGpuBufferPackedNormalSurfaceGenerationId:
          nativeDrawInput.normalSurfaceGenerationId ?? null,
        externalGpuBufferPackedNormalAdditionalSubmitCount:
          nativeDrawInput.normalAdditionalSubmitCount ?? null,
        externalGpuBufferVertexTemperature: Boolean(nativeDrawInput.temperatureAttribute),
        externalGpuBufferVertexTemperatureByteLength:
          nativeDrawInput.temperatureBufferByteLength || 0,
        externalGpuBufferVertexTemperatureRowCount:
          nativeDrawInput.temperatureRowCount || 0,
        externalGpuBufferVertexTemperatureEncoding:
          nativeDrawInput.temperatureEncoding || null,
        externalGpuBufferVertexTemperatureSurfaceGenerationId:
          nativeDrawInput.temperatureSurfaceGenerationId ?? null,
        externalGpuBufferVertexTemperatureVolumeGenerationId:
          nativeDrawInput.temperatureVolumeGenerationId ?? null,
        externalGpuBufferVertexTemperatureAdditionalSubmitCount:
          nativeDrawInput.temperatureAdditionalSubmitCount ?? null,
        externalGpuBufferVertexTemperatureDisabledReason:
          nativeDrawInput.temperatureAttributeDisabledReason ?? null,
        externalGpuBufferNormalAttributeDisabledReason:
          nativeDrawInput.normalAttributeDisabledReason,
        compactPositionDirectInput: useCompactPositionRows,
        compactPositionDirectInputByteLength:
          useCompactPositionRows ? nativeDrawInput.byteLength : 0,
        compactPositionDirectInputVertexCount:
          useCompactPositionRows ? nativeDrawInput.sourceVertexRowCount : 0,
        externalGpuBufferIndirect: Boolean(surfaceDrawExecution?.drawIndirectRowsBufferRetained),
        externalGpuBufferIndirectRuntimeValidated: true,
        externalGpuBufferIndirectDisabledReason: null,
        nativeWebGpuSurfaceConsumer: true,
        nativeWebGpuSurfaceConsumerEngineIntegration: nativeConsumer?.engineIntegration ?? null,
        nativeWebGpuSurfaceConsumerRuntimeValidated: Boolean(nativeConsumer?.runtimeValidated),
        deviceLost: Boolean(nativeConsumer?.deviceLost),
        deviceLostReason: nativeConsumer?.deviceLostReason ?? null,
        deviceLostInfo: nativeConsumer?.deviceLostInfo ?? null,
        nativeWebGpuSurfaceConsumerPixelValidationStatus:
          nativeConsumer?.pixelValidationStatus || previousBridge.nativeWebGpuSurfaceConsumerPixelValidationStatus || 'not-run',
        configuredCanvasWidth: nativeConsumer?.configuredCanvasWidth ?? canvas.width ?? null,
        configuredCanvasHeight: nativeConsumer?.configuredCanvasHeight ?? canvas.height ?? null,
        configuredFormat: nativeConsumer?.configuredFormat ?? format,
        configuredDevice: nativeConsumer?.configuredDevice ?? device,
        configuredUsage: nativeConsumer?.configuredUsage ?? nativeCanvasUsage,
        contextConfigureCount: nativeConsumer?.contextConfigureCount ?? previousBridge.contextConfigureCount ?? 0,
        lastContextConfigureReason:
          nativeConsumer?.lastContextConfigureReason ?? previousBridge.lastContextConfigureReason ?? null,
        pixelValidationStatus:
          nativeConsumer?.pixelValidationStatus || previousBridge.pixelValidationStatus || 'not-run',
        nativeWebGpuSurfaceConsumerOffscreenValidationStatus:
          nativeConsumer?.offscreenValidationStatus || previousBridge.nativeWebGpuSurfaceConsumerOffscreenValidationStatus || 'not-run',
        nativeSurfaceDebugMode,
        lastNativeSurfaceDebugMode: nativeSurfaceDebugMode,
        lastNativeSurfaceDebugStatus: null,
        lastNativeSurfaceDebugSkippedDrawCount: null,
        lastNativeSurfaceDebugClearValue: null,
        readbackSmokeValidationStatus:
          nativeConsumer?.readbackSmokeValidationStatus || previousBridge.readbackSmokeValidationStatus || 'not-run',
        readbackSmokeValidationReason:
          nativeConsumer?.readbackSmokeValidationReason || previousBridge.readbackSmokeValidationReason || null,
        readbackSmokeValidationSample: Array.isArray(nativeConsumer?.readbackSmokeValidationSample)
          ? [...nativeConsumer.readbackSmokeValidationSample]
          : (Array.isArray(previousBridge.readbackSmokeValidationSample)
            ? [...previousBridge.readbackSmokeValidationSample]
            : null),
        offscreenValidationStatus:
          nativeConsumer?.offscreenValidationStatus || previousBridge.offscreenValidationStatus || 'not-run',
        offscreenValidationReason:
          nativeConsumer?.offscreenValidationReason || previousBridge.offscreenValidationReason || null,
        offscreenValidationSample: Array.isArray(nativeConsumer?.offscreenValidationSample)
          ? [...nativeConsumer.offscreenValidationSample]
          : (Array.isArray(previousBridge.offscreenValidationSample)
            ? [...previousBridge.offscreenValidationSample]
            : null),
        offscreenValidationNonzeroPixelCount:
          nativeConsumer?.offscreenValidationNonzeroPixelCount ?? previousBridge.offscreenValidationNonzeroPixelCount ?? null,
        offscreenValidationPixelCount:
          nativeConsumer?.offscreenValidationPixelCount ?? previousBridge.offscreenValidationPixelCount ?? null,
        backgroundClearValue: backgroundClearValueFn(),
        drawState,
        surfaceInputLayout,
        surfaceInputRowStrideFloats: nativeDrawInput.rowStrideFloats,
        cameraBufferByteLength,
        drawOrderingPolicy: 'resident-surface-render-order-depth-policy',
        drawOrderSurfaceIndices,
        drawOrderIndirectOffsets,
        drawOrderCount: drawOrder.length,
        depthPolicy: 'all-surfaces-depth-write',
        depthAttachmentFormat: depthFormat,
        transparencyCompositeMode: 'disabled-opaque-pbr',
        surfaceAlphaMode: 'opaque',
        surfaceBlendEnabled: false,
        surfaceDepthWriteEnabled: true,
        oitAccumFormat: null,
        oitRevealFormat: null,
        opticalRenderSource: 'closure-derived-optical-gpu-table',
        opticalGpuBuffers: nextOpticalGpuBuffers,
        opticalGpuTable: bridgeOpticalGpuTable,
        opticalGpuTableReuseKey: bridgeOpticalGpuTableReuseKey,
        opticalGpuTableBindingLayoutSignature:
          bridgeOpticalGpuTableBindingLayoutSignature,
        opticalGpuBufferUpdateStatus: opticalGpuBufferUpdate.status,
        opticalRecordCount: bridgeOpticalGpuTable.recordCount,
        opticalRecordStrideFloats: bridgeOpticalGpuTable.recordStrideFloats,
        opticalSpectralSampleCount: bridgeOpticalGpuTable.spectralSampleCount,
        opticalSpectralSampleStrideFloats: bridgeOpticalGpuTable.spectralSampleStrideFloats,
        temporalSwapPolicy,
        retainedPreviousOverlay: false,
        lastRenderStatus: 'native-webgpu-surface-consumer-pending',
        threeRenderBridgeReused: true,
        updateCount,
        nativeSurfaceRenderBridgeReuseStatus: 'native-webgpu-surface-consumer-bridge-reused'
      });
      const stagedCandidate = stageRenderBridgeCandidateFn(
        stagedBridge,
        {
          kind: 'reuse',
          previousBridge,
          previousOpticalGpuTable: previousBridge.opticalGpuTable,
          previousOpticalGpuBuffers: previousBridge.opticalGpuBuffers,
          nextOpticalGpuTable: bridgeOpticalGpuTable,
          nextOpticalGpuBuffers,
          opticalGpuBufferUpdateRequired,
          opticalGpuBufferUpdate,
          candidateAllocations,
          candidateAllocationsTransferred: false
        }
      );
      bridgeOwnedAllocations.clear();
      return stagedCandidate;
    }
    const module = device.createShaderModule({
      label: 'ulg-sph-resident-surface-draw-overlay',
      code: useCompactPositionRows
        ? SPH_RESIDENT_SURFACE_DRAW_COMPACT_POSITION_WGSL
        : SPH_RESIDENT_SURFACE_DRAW_OVERLAY_WGSL
    });
    const opticalGpuBuffers = uploadOpticalGpuTable(
      device,
      bridgeOpticalGpuTable
    );
    trackBridgeOwnedAllocation(opticalGpuBuffers.recordsBuffer);
    trackBridgeOwnedAllocation(opticalGpuBuffers.spectralSamplesBuffer);
    const bindGroupLayout = device.createBindGroupLayout({
      label: 'ulg-sph-resident-surface-draw-overlay-bind-group-layout',
      entries: [
        {
          binding: 0,
          visibility: gpuShaderStage.VERTEX,
          buffer: { type: 'read-only-storage' }
        },
        {
          binding: 1,
          visibility: gpuShaderStage.VERTEX | gpuShaderStage.FRAGMENT,
          buffer: { type: 'uniform' }
        },
        {
          binding: 2,
          visibility: gpuShaderStage.FRAGMENT,
          buffer: { type: 'read-only-storage' }
        },
        {
          binding: 3,
          visibility: gpuShaderStage.FRAGMENT,
          buffer: { type: 'read-only-storage' }
        },
        {
          binding: 4,
          visibility: gpuShaderStage.VERTEX,
          buffer: { type: 'read-only-storage' }
        },
        {
          binding: 5,
          visibility: gpuShaderStage.VERTEX,
          buffer: { type: 'read-only-storage' }
        }
      ]
    });
    const refractionBindGroupLayout = device.createBindGroupLayout({
      label: 'ulg-sph-resident-surface-draw-refraction-bind-group-layout',
      entries: [
        {
          binding: 0,
          visibility: gpuShaderStage.FRAGMENT,
          texture: { sampleType: 'float' }
        },
        {
          binding: 1,
          visibility: gpuShaderStage.FRAGMENT,
          sampler: { type: 'filtering' }
        },
        {
          binding: 2,
          visibility: gpuShaderStage.FRAGMENT,
          texture: { sampleType: 'float' }
        },
        {
          binding: 3,
          visibility: gpuShaderStage.FRAGMENT,
          sampler: { type: 'filtering' }
        },
        {
          binding: 4,
          visibility: gpuShaderStage.FRAGMENT,
          texture: { sampleType: 'depth' }
        },
        {
          binding: 5,
          visibility: gpuShaderStage.FRAGMENT,
          texture: { sampleType: 'depth' }
        }
      ]
    });
    const pipelineLayout = device.createPipelineLayout({
      label: 'ulg-sph-resident-surface-draw-overlay-pipeline-layout',
      bindGroupLayouts: [bindGroupLayout, refractionBindGroupLayout]
    });
    const createOverlayPipeline = ({
      label,
      depthWriteEnabled = true,
      blend = null
    }) => device.createRenderPipeline({
      label,
      layout: pipelineLayout,
      vertex: {
        module,
        entryPoint: 'vs_main'
      },
      fragment: {
        module,
        entryPoint: 'fs_main',
        targets: [{
          format,
          ...(blend ? { blend } : {})
        }]
      },
      primitive: {
        topology: 'triangle-list',
        cullMode: 'back'
      },
      depthStencil: {
        format: depthFormat,
        depthWriteEnabled,
        depthCompare: 'less-equal'
      }
    });
    const opaquePipeline = createOverlayPipeline({
      label: 'ulg-sph-resident-surface-draw-overlay-opaque-depth'
    });
    const refractivePipeline = createOverlayPipeline({
      label: 'ulg-sph-resident-surface-draw-overlay-refractive-depth-write'
    });
    const vaporPipeline = createOverlayPipeline({
      label: 'ulg-sph-resident-surface-draw-overlay-vapor-alpha-blend',
      depthWriteEnabled: false,
      blend: {
        color: {
          srcFactor: 'one',
          dstFactor: 'one-minus-src-alpha',
          operation: 'add'
        },
        alpha: {
          srcFactor: 'one',
          dstFactor: 'one-minus-src-alpha',
          operation: 'add'
        }
      }
    });
    const refractiveBackfacePipeline = useCompactPositionRows
      ? device.createRenderPipeline({
          label: 'ulg-sph-resident-surface-draw-refractive-backface-depth',
          layout: pipelineLayout,
          vertex: {
            module,
            entryPoint: 'vs_main'
          },
          primitive: {
            topology: 'triangle-list',
            cullMode: 'front'
          },
          depthStencil: {
            format: refractionBackfaceDepthFormat,
            depthWriteEnabled: true,
            depthCompare: 'less'
          }
        })
      : null;
    const cameraBuffer = trackBridgeOwnedAllocation(device.createBuffer({
      label: 'ulg-sph-resident-surface-draw-camera',
      size: cameraBufferByteLength,
      usage: gpuBufferUsage.UNIFORM | gpuBufferUsage.COPY_DST
    }));
    const refractionSampler = device.createSampler({
      label: 'ulg-sph-resident-surface-draw-refraction-sampler',
      magFilter: 'linear',
      minFilter: 'linear',
      addressModeU: 'clamp-to-edge',
      addressModeV: 'clamp-to-edge'
    });
    const refractionDummyTexture = trackBridgeOwnedAllocation(device.createTexture({
      label: 'ulg-sph-resident-surface-draw-refraction-dummy',
      size: [1, 1, 1],
      format: 'rgba8unorm',
      usage: gpuTextureUsage.TEXTURE_BINDING | gpuTextureUsage.COPY_DST
    }));
    const refractionBackfaceDummyTexture = trackBridgeOwnedAllocation(device.createTexture({
      label: 'ulg-sph-resident-surface-draw-refraction-backface-dummy',
      size: [1, 1, 1],
      format: refractionBackfaceDepthFormat,
      usage: gpuTextureUsage.TEXTURE_BINDING | gpuTextureUsage.RENDER_ATTACHMENT
    }));
    const refractionBackfaceDummyView = refractionBackfaceDummyTexture.createView();
    const refractionOpaqueDepthDummyTexture = trackBridgeOwnedAllocation(device.createTexture({
      label: 'ulg-sph-resident-surface-draw-refraction-opaque-depth-dummy',
      size: [1, 1, 1],
      format: depthFormat,
      usage: gpuTextureUsage.TEXTURE_BINDING | gpuTextureUsage.RENDER_ATTACHMENT
    }));
    const refractionOpaqueDepthDummyView = refractionOpaqueDepthDummyTexture.createView();
    const envSampler = device.createSampler({
      label: 'ulg-sph-resident-surface-draw-env-sampler',
      magFilter: 'linear',
      minFilter: 'linear',
      mipmapFilter: 'linear',
      addressModeU: 'repeat',
      addressModeV: 'clamp-to-edge'
    });
    const envDummyTexture = trackBridgeOwnedAllocation(device.createTexture({
      label: 'ulg-sph-resident-surface-draw-env-dummy',
      size: [1, 1, 1],
      format: 'rgba8unorm',
      usage: gpuTextureUsage.TEXTURE_BINDING | gpuTextureUsage.COPY_DST
    }));
    const envDummyView = envDummyTexture.createView();
    const refractionDummyBindGroup = device.createBindGroup({
      label: 'ulg-sph-resident-surface-draw-refraction-dummy-bind-group',
      layout: refractionBindGroupLayout,
      entries: [
        { binding: 0, resource: refractionDummyTexture.createView() },
        { binding: 1, resource: refractionSampler },
        { binding: 2, resource: envDummyView },
        { binding: 3, resource: envSampler },
        { binding: 4, resource: refractionBackfaceDummyView },
        { binding: 5, resource: refractionOpaqueDepthDummyView }
      ]
    });
    const fieldGradientDummyBuffer = trackBridgeOwnedAllocation(device.createBuffer({
      label: 'ulg-sph-resident-surface-draw-field-gradient-dummy',
      size: 16,
      usage: gpuBufferUsage.STORAGE
    }));
    const temperatureDummyBuffer = trackBridgeOwnedAllocation(device.createBuffer({
      label: 'ulg-sph-resident-surface-draw-temperature-dummy',
      size: 16,
      usage: gpuBufferUsage.STORAGE
    }));
    const bindGroup = device.createBindGroup({
      label: 'ulg-sph-resident-surface-draw-overlay-bind-group',
      layout: bindGroupLayout,
      entries: [
        { binding: 0, resource: { buffer: surfaceInputBuffer } },
        { binding: 1, resource: { buffer: cameraBuffer } },
        { binding: 2, resource: { buffer: opticalGpuBuffers.recordsBuffer } },
        { binding: 3, resource: { buffer: opticalGpuBuffers.spectralSamplesBuffer } },
        {
          binding: 4,
          resource: {
            buffer: nativeDrawInput.normalBuffer || fieldGradientDummyBuffer
          }
        },
        {
          binding: 5,
          resource: {
            buffer: nativeDrawInput.temperatureBuffer || temperatureDummyBuffer
          }
        }
      ]
    });
    const indirectStrideBytes = 4 * Uint32Array.BYTES_PER_ELEMENT;
    const drawOrder = residentSurfaceDrawOrderFn(surfaceDrawExecution.surfaces || [], {
      indirectStrideBytes,
      cameraPositionM: residentSurfaceCameraPositionMFn()
    });
    const surfaceDrawSurfaces = compactResidentSurfaceDrawSurfacesFn(
      surfaceDrawExecution.surfaces || [],
      8,
      bridgeOpticalGpuTable
    );
    const nativeSurfaceDebugMode = useNativeConsumer
      ? resolveNativeSurfaceDebugModeFn()
      : 'none';
    const bridge = {
      released: false,
      schema: 'peercompute.ulg.sph-resident-surface-draw-render-bridge.v0',
      status: useNativeConsumer
        ? nativeConsumerBridgeStatus
        : 'webgpu-storage-indirect-overlay-ready',
      rendererBridge: useNativeConsumer
        ? nativeConsumerBridgeMode
        : 'webgpu-storage-indirect-overlay',
      visibleRenderSource: useNativeConsumer
        ? 'resident-surface-draw-native-webgpu-consumer'
        : 'resident-surface-draw-buffers',
      overlayPolicy,
      canvas,
      context,
      device,
      format,
      engineIntegration: useNativeConsumer
        ? 'native-webgpu-engine-main-canvas-no-overlay'
        : 'webgpu-overlay-canvas',
      externalGpuBufferGeometry: useNativeConsumer,
      externalGpuBufferByteLength:
        useNativeConsumer ? nativeDrawInput.byteLength : 0,
      externalGpuBufferVertexRowStrideFloats:
        useNativeConsumer ? nativeDrawInput.rowStrideFloats : 0,
      externalGpuBufferInputLayout: useNativeConsumer ? surfaceInputLayout : null,
      externalGpuBufferNormalAttribute: Boolean(nativeDrawInput.normalAttribute),
      externalGpuBufferPackedNormalByteLength: nativeDrawInput.normalBufferByteLength || 0,
      externalGpuBufferPackedNormalRowCount: nativeDrawInput.normalRowCount || 0,
      externalGpuBufferPackedNormalEncoding: nativeDrawInput.normalEncoding || null,
      externalGpuBufferPackedNormalSurfaceGenerationId:
        nativeDrawInput.normalSurfaceGenerationId ?? null,
      externalGpuBufferPackedNormalAdditionalSubmitCount:
        nativeDrawInput.normalAdditionalSubmitCount ?? null,
      externalGpuBufferVertexTemperature: Boolean(nativeDrawInput.temperatureAttribute),
      externalGpuBufferVertexTemperatureByteLength:
        nativeDrawInput.temperatureBufferByteLength || 0,
      externalGpuBufferVertexTemperatureRowCount:
        nativeDrawInput.temperatureRowCount || 0,
      externalGpuBufferVertexTemperatureEncoding:
        nativeDrawInput.temperatureEncoding || null,
      externalGpuBufferVertexTemperatureSurfaceGenerationId:
        nativeDrawInput.temperatureSurfaceGenerationId ?? null,
      externalGpuBufferVertexTemperatureVolumeGenerationId:
        nativeDrawInput.temperatureVolumeGenerationId ?? null,
      externalGpuBufferVertexTemperatureAdditionalSubmitCount:
        nativeDrawInput.temperatureAdditionalSubmitCount ?? null,
      externalGpuBufferVertexTemperatureDisabledReason:
        nativeDrawInput.temperatureAttributeDisabledReason ?? null,
      externalGpuBufferNormalAttributeDisabledReason: useNativeConsumer
        ? nativeDrawInput.normalAttributeDisabledReason
        : null,
      compactPositionDirectInput: Boolean(useNativeConsumer && useCompactPositionRows),
      compactPositionDirectInputByteLength:
        useNativeConsumer && useCompactPositionRows ? nativeDrawInput.byteLength : 0,
      compactPositionDirectInputVertexCount:
        useNativeConsumer && useCompactPositionRows ? nativeDrawInput.sourceVertexRowCount : 0,
      externalGpuBufferIndirect: Boolean(
        useNativeConsumer && surfaceDrawExecution?.drawIndirectRowsBufferRetained
      ),
      externalGpuBufferIndirectRuntimeValidated: useNativeConsumer,
      externalGpuBufferIndirectDisabledReason: null,
      nativeWebGpuSurfaceConsumer: useNativeConsumer,
      nativeWebGpuSurfaceConsumerEngineIntegration:
        nativeConsumer?.engineIntegration ?? null,
      nativeWebGpuSurfaceConsumerRuntimeValidated: Boolean(nativeConsumer?.runtimeValidated),
      deviceLost: Boolean(nativeConsumer?.deviceLost),
      deviceLostReason: nativeConsumer?.deviceLostReason ?? null,
      deviceLostInfo: nativeConsumer?.deviceLostInfo ?? null,
      nativeWebGpuSurfaceConsumerPixelValidationStatus:
        nativeConsumer?.pixelValidationStatus || 'not-run',
      configuredCanvasWidth: nativeConsumer?.configuredCanvasWidth ?? canvas.width ?? null,
      configuredCanvasHeight: nativeConsumer?.configuredCanvasHeight ?? canvas.height ?? null,
      configuredFormat: nativeConsumer?.configuredFormat ?? format,
      configuredDevice: nativeConsumer?.configuredDevice ?? device,
      configuredUsage: nativeConsumer?.configuredUsage ?? nativeCanvasUsage,
      contextConfigureCount: nativeConsumer?.contextConfigureCount ?? 0,
      lastContextConfigureReason: nativeConsumer?.lastContextConfigureReason ?? null,
      pixelValidationStatus: nativeConsumer?.pixelValidationStatus || 'not-run',
      enableRuntimePixelReadback: enableNativeSurfacePixelValidation,
      pixelValidationReadbackSource: enableNativeSurfacePixelValidation
        ? 'native-canvas-current-texture'
        : 'disabled',
      nativeWebGpuSurfaceConsumerOffscreenValidationStatus:
        nativeConsumer?.offscreenValidationStatus || 'not-run',
      nativeSurfaceDebugMode,
      lastNativeSurfaceDebugMode: nativeSurfaceDebugMode,
      lastNativeSurfaceDebugStatus: null,
      lastNativeSurfaceDebugSkippedDrawCount: null,
      lastNativeSurfaceDebugClearValue: null,
      nativeSurfaceDeferredResourceReleases: [],
      nativeSurfaceDeferredResourceReleaseStatus:
        'native-webgpu-surface-resource-release-idle',
      nativeSurfaceDeferredResourceReleaseReason: null,
      nativeSurfaceDeferredResourceReleasePending: 0,
      nativeSurfaceConsumerInFlightSubmitCount: 0,
      readbackSmokeValidationStatus: nativeConsumer?.readbackSmokeValidationStatus || 'not-run',
      readbackSmokeValidationReason: nativeConsumer?.readbackSmokeValidationReason || null,
      readbackSmokeValidationSample: Array.isArray(nativeConsumer?.readbackSmokeValidationSample)
        ? [...nativeConsumer.readbackSmokeValidationSample]
        : null,
      readbackSmokeValidationAttemptCount: 0,
      offscreenValidationStatus: nativeConsumer?.offscreenValidationStatus || 'not-run',
      offscreenValidationReason: nativeConsumer?.offscreenValidationReason || null,
      offscreenValidationSample: Array.isArray(nativeConsumer?.offscreenValidationSample)
        ? [...nativeConsumer.offscreenValidationSample]
        : null,
      offscreenValidationNonzeroPixelCount:
        nativeConsumer?.offscreenValidationNonzeroPixelCount ?? null,
      offscreenValidationPixelCount: nativeConsumer?.offscreenValidationPixelCount ?? null,
      offscreenValidationAttemptCount: 0,
      backgroundClearValue: useNativeConsumer
        ? backgroundClearValueFn()
        : { r: 0, g: 0, b: 0, a: 0 },
      pipeline: opaquePipeline,
      opaquePipeline,
      refractivePipeline,
      vaporPipeline,
      refractiveBackfacePipeline,
      transparentPipeline: null,
      transparentOitPipeline: null,
      bindGroupLayout,
      pipelineLayout,
      oitCompositePipeline: null,
      oitCompositeBindGroupLayout: null,
      oitCompositePipelineLayout: null,
      oitSampler: null,
      cameraBuffer,
      cameraBufferByteLength,
      fieldGradientDummyBuffer,
      temperatureDummyBuffer,
      refractionBindGroupLayout,
      refractionSampler,
      refractionDummyTexture,
      refractionBackfaceDummyTexture,
      refractionBackfaceDummyView,
      refractionOpaqueDepthDummyTexture,
      refractionOpaqueDepthDummyView,
      refractionDummyBindGroup,
      envSampler,
      envDummyTexture,
      envDummyView,
      surfaceInputLayout,
      surfaceInputRowStrideFloats: nativeDrawInput.rowStrideFloats,
      drawState: {
        bindGroup,
        surfaceDrawExecution,
        surfaceInputBuffer,
        additionalSurfaceDraws: [],
        drawIndirectRowsBuffer: surfaceDrawExecution.drawIndirectRowsBuffer,
        surfaceCount: surfaceDrawExecution.surfaceCount,
        sourceSurfaceCount: surfaceDrawExecution.surfaceCount,
        surfaces: surfaceDrawSurfaces,
        drawOrder,
        drawOrderSurfaceIndices: drawOrder.map((row) => row.surfaceIndex),
        drawOrderIndirectOffsets: drawOrder.map((row) => row.indirectOffsetBytes),
        drawOrderingPolicy: 'resident-surface-render-order-depth-policy',
        depthPolicy: 'all-surfaces-depth-write',
        depthAttachmentFormat: depthFormat,
        transparencyCompositeMode: 'disabled-opaque-pbr',
        surfaceAlphaMode: 'opaque',
        surfaceBlendEnabled: false,
        surfaceDepthWriteEnabled: true,
        oitAccumFormat: null,
        oitRevealFormat: null,
        opticalRenderSource: 'closure-derived-optical-gpu-table',
        opticalRecordCount: bridgeOpticalGpuTable.recordCount,
        opticalRecordStrideFloats: bridgeOpticalGpuTable.recordStrideFloats,
        opticalSpectralSampleCount: bridgeOpticalGpuTable.spectralSampleCount,
        opticalSpectralSampleStrideFloats: bridgeOpticalGpuTable.spectralSampleStrideFloats,
        temporalSwapPolicy,
        indirectStrideBytes,
        surfaceInputLayout,
        surfaceInputRowStrideFloats: nativeDrawInput.rowStrideFloats,
        packedNormalBuffer: nativeDrawInput.normalBuffer || null,
        packedNormalBufferByteLength: nativeDrawInput.normalBufferByteLength || 0,
        packedNormalRowCount: nativeDrawInput.normalRowCount || 0,
        packedNormalEncoding: nativeDrawInput.normalEncoding || null,
        packedNormalSurfaceGenerationId: nativeDrawInput.normalSurfaceGenerationId ?? null,
        vertexTemperatureBuffer: nativeDrawInput.temperatureBuffer || null,
        vertexTemperatureBufferByteLength: nativeDrawInput.temperatureBufferByteLength || 0,
        vertexTemperatureRowCount: nativeDrawInput.temperatureRowCount || 0,
        vertexTemperatureEncoding: nativeDrawInput.temperatureEncoding || null,
        vertexTemperatureSurfaceGenerationId:
          nativeDrawInput.temperatureSurfaceGenerationId ?? null,
        vertexTemperatureVolumeGenerationId:
          nativeDrawInput.temperatureVolumeGenerationId ?? null,
        vertexTemperatureAdditionalSubmitCount:
          nativeDrawInput.temperatureAdditionalSubmitCount ?? null,
        compactPositionDrawState: nativeDrawInput.compactPositionDrawState
      },
      drawOrderingPolicy: 'resident-surface-render-order-depth-policy',
      drawOrderSurfaceIndices: drawOrder.map((row) => row.surfaceIndex),
      drawOrderIndirectOffsets: drawOrder.map((row) => row.indirectOffsetBytes),
      drawOrderCount: drawOrder.length,
      depthPolicy: 'all-surfaces-depth-write',
      depthAttachmentFormat: depthFormat,
      depthAttachmentReady: false,
      transparencyCompositeMode: 'disabled-opaque-pbr',
      surfaceAlphaMode: 'opaque',
      surfaceBlendEnabled: false,
      surfaceDepthWriteEnabled: true,
      oitAccumFormat: null,
      oitRevealFormat: null,
      oitTargetsReady: false,
      opticalGpuBuffers,
      opticalGpuTable: bridgeOpticalGpuTable,
      opticalGpuTableReuseKey: bridgeOpticalGpuTableReuseKey,
      opticalGpuTableBindingLayoutSignature:
        bridgeOpticalGpuTableBindingLayoutSignature,
      opticalGpuBufferUpdateStatus: 'optical-gpu-buffers-uploaded',
      opticalRenderSource: 'closure-derived-optical-gpu-table',
      opticalRecordCount: bridgeOpticalGpuTable.recordCount,
      opticalRecordStrideFloats: bridgeOpticalGpuTable.recordStrideFloats,
      opticalSpectralSampleCount: bridgeOpticalGpuTable.spectralSampleCount,
      opticalSpectralSampleStrideFloats: bridgeOpticalGpuTable.spectralSampleStrideFloats,
      temporalSwapPolicy,
      retainedPreviousOverlay: false,
      frameCount: 0,
      lastRenderStatus: useNativeConsumer ? 'native-webgpu-surface-consumer-pending' : 'pending',
      threeRenderBridgeReused: false,
      updateCount: 0,
      nativeSurfaceRenderBridgeReuseStatus: useNativeConsumer
        ? 'native-webgpu-surface-consumer-bridge-created'
        : 'webgpu-overlay-bridge-created',
      scientificValidation: false,
      sphValidation: false,
      surfaceExtractionValidation: false,
      fullPhysicsValidation: false
    };
    const stagedBridge = stageRenderBridgeCandidateFn(bridge, {
      kind: 'fresh'
    });
    bridgeOwnedAllocations.clear();
    return stagedBridge;
  } catch (error) {
    releaseBridgeOwnedAllocations();
    return {
      schema: 'peercompute.ulg.sph-resident-surface-draw-render-bridge.v0',
      status: 'surface-draw-overlay-error',
      reason: error instanceof Error ? error.message : String(error),
      rendererBridge: 'pending-three-webgpu-binding',
      visibleRenderSource: 'three-marching-cubes-fallback',
      overlayPolicy: resolveOverlayPolicyFn(),
      scientificValidation: false,
      sphValidation: false,
      surfaceExtractionValidation: false,
      fullPhysicsValidation: false
    };
  }
}
