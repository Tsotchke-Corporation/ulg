import {
  SPH_GPU_RENDER_SURFACE_VERTEX_FLOATS
} from '../runtime/sph/sphRenderGpuKernel.js';
import {
  SPH_RESIDENT_SURFACE_DRAW_COMPACT_POSITION_CAMERA_UNIFORM_BYTE_LENGTH
} from './nativeSurfaceMaterialWgsl.js';
import {
  ULG_NATIVE_SURFACE_TEMPERATURE_LAYOUT_NAME,
  ULG_NATIVE_SURFACE_TEMPERATURE_ROWS_SCHEMA
} from './nativeSurfaceTemperatureWgsl.js';

const DEFAULT_FIELD_PADDING = 0.22;
const DEFAULT_RESIDENT_FULL_READBACK_MODE = 'full-parity-readback';
const DEFAULT_NORMAL_LIGHTING_PROFILE = Object.freeze({
  nativeAmbientSuppression: 0,
  nativeDirectSuppression: 0,
  nativeEnvironmentSuppression: 0,
  nativeContainerWireOpacity: 0.42
});
const DEFAULT_SURFACE_VERTEX_ROW_INDEX = Object.freeze({
  surfaceIndex: 0,
  status: 15
});

function clampScalar(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function defaultNowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

export const SPH_NATIVE_SURFACE_BOX_WIREFRAME_VERTEX_COUNT = 24;
export const SPH_NATIVE_SURFACE_BOX_WIREFRAME_UNIFORM_FLOATS = 24;
export const SPH_NATIVE_SURFACE_BOX_WIREFRAME_UNIFORM_BYTE_LENGTH =
  SPH_NATIVE_SURFACE_BOX_WIREFRAME_UNIFORM_FLOATS * Float32Array.BYTES_PER_ELEMENT;

export const SPH_NATIVE_SURFACE_BOX_WIREFRAME_WGSL = /* wgsl */`
struct BoxParams {
  view_projection: mat4x4<f32>,
  dims_m: vec4<f32>,
  color: vec4<f32>,
};
@group(0) @binding(0) var<uniform> params: BoxParams;

const BOX_EDGES = array<vec3<f32>, 24>(
  vec3<f32>(0., 0., 0.), vec3<f32>(1., 0., 0.),
  vec3<f32>(1., 0., 0.), vec3<f32>(1., 0., 1.),
  vec3<f32>(1., 0., 1.), vec3<f32>(0., 0., 1.),
  vec3<f32>(0., 0., 1.), vec3<f32>(0., 0., 0.),
  vec3<f32>(0., 1., 0.), vec3<f32>(1., 1., 0.),
  vec3<f32>(1., 1., 0.), vec3<f32>(1., 1., 1.),
  vec3<f32>(1., 1., 1.), vec3<f32>(0., 1., 1.),
  vec3<f32>(0., 1., 1.), vec3<f32>(0., 1., 0.),
  vec3<f32>(0., 0., 0.), vec3<f32>(0., 1., 0.),
  vec3<f32>(1., 0., 0.), vec3<f32>(1., 1., 0.),
  vec3<f32>(1., 0., 1.), vec3<f32>(1., 1., 1.),
  vec3<f32>(0., 0., 1.), vec3<f32>(0., 1., 1.)
);

@vertex
fn vs_main(@builtin(vertex_index) index: u32) -> @builtin(position) vec4<f32> {
  let corner = BOX_EDGES[index] * params.dims_m.xyz;
  var clip = params.view_projection * vec4<f32>(corner, 1.0);
  clip.z = clip.z * 0.5 + clip.w * 0.5;
  return clip;
}

@fragment
fn fs_main() -> @location(0) vec4<f32> {
  return vec4<f32>(params.color.rgb * params.color.a, params.color.a);
}
`;

export const SPH_STAGED_CANDIDATE_PRESENTATION_DIFF_WGSL = `
struct ChangedPixelCounter {
  value: atomic<u32>,
};

@group(0) @binding(0) var base_color: texture_2d<f32>;
@group(0) @binding(1) var composite_color: texture_2d<f32>;
@group(0) @binding(2) var<storage, read_write> changed_pixels: ChangedPixelCounter;

// Every invocation owns one cell, so the first invocation can reduce an
// exact workgroup-local count after the barrier.  This deliberately retains
// the full-resolution comparison while avoiding a globally contended atomic
// operation for every changed pixel in a refractive candidate frame.
var<workgroup> workgroup_changed_pixels: array<u32, 64>;

@compute @workgroup_size(8, 8, 1)
fn main(
  @builtin(global_invocation_id) id: vec3<u32>,
  @builtin(local_invocation_index) local_index: u32
) {
  let dimensions = textureDimensions(base_color);
  var changed = 0u;
  // Do not return before the workgroup barrier: out-of-bounds lanes still
  // contribute an explicit zero so partial edge workgroups remain exact.
  if (id.x < dimensions.x && id.y < dimensions.y) {
    let coordinate = vec2<i32>(i32(id.x), i32(id.y));
    let base = textureLoad(base_color, coordinate, 0);
    let composite = textureLoad(composite_color, coordinate, 0);
    if (any(base != composite)) {
      changed = 1u;
    }
  }
  workgroup_changed_pixels[local_index] = changed;
  workgroupBarrier();
  if (local_index == 0u) {
    var workgroup_changed_count = 0u;
    for (var index = 0u; index < 64u; index = index + 1u) {
      workgroup_changed_count = workgroup_changed_count + workgroup_changed_pixels[index];
    }
    if (workgroup_changed_count > 0u) {
      atomicAdd(&changed_pixels.value, workgroup_changed_count);
    }
  }
}
`;

export function finiteVector3(value, fallback = [0, 0, 0]) {
  const source = Array.isArray(value) || ArrayBuffer.isView(value) ? value : fallback;
  return [
    Number.isFinite(Number(source[0])) ? Number(source[0]) : fallback[0],
    Number.isFinite(Number(source[1])) ? Number(source[1]) : fallback[1],
    Number.isFinite(Number(source[2])) ? Number(source[2]) : fallback[2]
  ];
}

export function normalizeVector3ForUniform(value, fallback = [0, 1, 0]) {
  const v = finiteVector3(value, fallback);
  const length = Math.hypot(v[0], v[1], v[2]);
  if (!(length > 1e-12)) return [...fallback];
  return [v[0] / length, v[1] / length, v[2] / length];
}

export function packNativeSurfaceBoxWireframeUniforms({
  target = new Float32Array(SPH_NATIVE_SURFACE_BOX_WIREFRAME_UNIFORM_FLOATS),
  viewProjection,
  dims,
  colorRgb = [0.36, 0.82, 0.74],
  opacity = DEFAULT_NORMAL_LIGHTING_PROFILE.nativeContainerWireOpacity
} = {}) {
  const matrixSource = Array.isArray(viewProjection?.elements) || ArrayBuffer.isView(viewProjection?.elements)
    ? viewProjection.elements
    : (Array.isArray(viewProjection) || ArrayBuffer.isView(viewProjection) ? viewProjection : null);
  if (matrixSource) {
    for (let i = 0; i < 16; i += 1) {
      target[i] = Number.isFinite(Number(matrixSource[i])) ? Number(matrixSource[i]) : 0;
    }
  }
  const safeDims = finiteVector3(dims, [1, 1, 1]);
  const safeColor = finiteVector3(colorRgb, [0.36, 0.82, 0.74]);
  target[16] = safeDims[0];
  target[17] = safeDims[1];
  target[18] = safeDims[2];
  target[19] = 0;
  target[20] = safeColor[0];
  target[21] = safeColor[1];
  target[22] = safeColor[2];
  target[23] = Number.isFinite(Number(opacity)) ? Number(opacity) : 0;
  return target;
}

export function buildNativeSurfaceCameraInteractionState({
  active = false,
  sequence = 0,
  startSequence = 0,
  endSequence = 0,
  dampingSettledEndSequence = 0,
  lastEvent = null,
  lastEventAtMs = 0
} = {}) {
  return Object.freeze({
    schema: 'peercompute.ulg.sph-native-surface-camera-interaction.v0',
    active: active === true,
    sequence,
    startSequence,
    endSequence,
    dampingSettledEndSequence,
    lastEvent,
    lastEventAtMs
  });
}

export function settleNativeSurfaceCameraDampingForPresentationState({
  interaction,
  expectedInteractionEndSequence = null,
  dampingSettledEndSequence = 0,
  controls = null,
  camera = null,
  onSettled = null,
  publishInteractionState = null,
  nowMsFn = defaultNowMs
} = {}) {
  const expectedEndSequence = Number.isSafeInteger(
    Number(expectedInteractionEndSequence)
  )
    ? Number(expectedInteractionEndSequence)
    : null;
  if (interaction?.active) {
    return Object.freeze({
      schema: 'peercompute.ulg.sph-native-surface-camera-damping-settle.v0',
      status: 'native-surface-camera-damping-settle-interaction-active',
      settled: false,
      interaction,
      updatedAtMs: nowMsFn()
    });
  }
  if (
    expectedEndSequence != null
    && (interaction?.endSequence ?? 0) < expectedEndSequence
  ) {
    return Object.freeze({
      schema: 'peercompute.ulg.sph-native-surface-camera-damping-settle.v0',
      status: 'native-surface-camera-damping-settle-end-not-observed',
      settled: false,
      interaction,
      expectedInteractionEndSequence: expectedEndSequence,
      updatedAtMs: nowMsFn()
    });
  }
  if (dampingSettledEndSequence === interaction?.endSequence) {
    return Object.freeze({
      schema: 'peercompute.ulg.sph-native-surface-camera-damping-settle.v0',
      status: 'native-surface-camera-damping-already-settled',
      settled: true,
      interaction,
      controlsChanged: false,
      updatedAtMs: nowMsFn()
    });
  }
  const dampingWasEnabled = controls?.enableDamping;
  let controlsChanged = false;
  try {
    // OrbitControls clears its pending spherical/pan deltas when damping is
    // disabled. One update therefore reaches the same endpoint as the
    // damping tail, without making native presentation timing depend on RAF
    // cadence or GPU load.
    if (controls) {
      controls.enableDamping = false;
      controlsChanged = controls.update?.() === true;
    }
    camera?.updateMatrixWorld?.();
    camera?.matrixWorldInverse?.copy?.(camera.matrixWorld)?.invert?.();
    onSettled?.(interaction?.endSequence ?? 0);
  } finally {
    if (controls) {
      controls.enableDamping = dampingWasEnabled;
    }
  }
  const settledInteraction = typeof publishInteractionState === 'function'
    ? publishInteractionState()
    : interaction;
  return Object.freeze({
    schema: 'peercompute.ulg.sph-native-surface-camera-damping-settle.v0',
    status: 'native-surface-camera-damping-settled',
    settled: true,
    interaction: settledInteraction,
    controlsChanged,
    updatedAtMs: nowMsFn()
  });
}

export function resolveCompactPositionSurfaceDrawState(surfaceDrawExecution = {}) {
  const surface = Array.isArray(surfaceDrawExecution?.surfaces)
    ? (surfaceDrawExecution.surfaces[0] || {})
    : {};
  const positionTransform = surfaceDrawExecution?.positionTransform || {};
  const positionClamp = surfaceDrawExecution?.positionClamp || {};
  const transformEnabled = Boolean(positionTransform.enabled);
  const clampEnabled = Boolean(positionClamp.enabled);
  return {
    vertexCount: Math.max(0, Math.floor(Number(
      surfaceDrawExecution?.sourceVertexRowCount
        ?? surfaceDrawExecution?.compactPositionRowsVertexCount
        ?? surfaceDrawExecution?.compactPositionRowsBufferRowCount
        ?? surfaceDrawExecution?.vertexCount
    ) || 0)),
    sourceStrideFloats: Math.max(3, Math.round(Number(
      surfaceDrawExecution?.compactPositionRowsStrideFloats
        ?? surfaceDrawExecution?.sourceVertexStrideFloats
        ?? 4
    ) || 4)),
    surfaceIndex: Math.max(0, Math.round(Number(surface.surfaceIndex ?? surfaceDrawExecution?.surfaceIndex) || 0)),
    triangleCount: Math.max(0, Math.floor(Number(surface.triangleCount ?? surfaceDrawExecution?.triangleCount) || 0)),
    materialId: Number.isFinite(Number(surface.materialId ?? surfaceDrawExecution?.materialId))
      ? Number(surface.materialId ?? surfaceDrawExecution?.materialId)
      : 0,
    phaseId: Number.isFinite(Number(surface.phaseId ?? surfaceDrawExecution?.phaseId))
      ? Number(surface.phaseId ?? surfaceDrawExecution?.phaseId)
      : 0,
    opticalStateId: Number.isFinite(Number(surface.opticalStateId ?? surfaceDrawExecution?.opticalStateId))
      ? Number(surface.opticalStateId ?? surfaceDrawExecution?.opticalStateId)
      : 0,
    density: Number.isFinite(Number(surfaceDrawExecution?.density)) ? Number(surfaceDrawExecution.density) : 0,
    isolation: Number.isFinite(Number(surfaceDrawExecution?.isolation)) ? Number(surfaceDrawExecution.isolation) : 0,
    sourceVoxelBase: Number.isFinite(Number(surfaceDrawExecution?.sourceVoxelLinearIndex))
      ? Number(surfaceDrawExecution.sourceVoxelLinearIndex)
      : 0,
    transparencyClassId: Number.isFinite(Number(surface.transparencyClassId ?? surfaceDrawExecution?.transparencyClassId))
      ? Number(surface.transparencyClassId ?? surfaceDrawExecution?.transparencyClassId)
      : 0,
    depthWriteFlag: Number.isFinite(Number(surface.depthWriteFlag ?? surfaceDrawExecution?.depthWriteFlag))
      ? Number(surface.depthWriteFlag ?? surfaceDrawExecution?.depthWriteFlag)
      : 1,
    renderOrder: Number.isFinite(Number(surface.renderOrder ?? surfaceDrawExecution?.renderOrder))
      ? Number(surface.renderOrder ?? surfaceDrawExecution?.renderOrder)
      : Number(surface.surfaceIndex ?? 0),
    fallbackNormal: normalizeVector3ForUniform(surfaceDrawExecution?.fallbackNormal, [0, 1, 0]),
    positionScaleM: transformEnabled && Number.isFinite(Number(positionTransform.scaleM))
      ? Number(positionTransform.scaleM)
      : 1,
    positionOriginM: transformEnabled ? finiteVector3(positionTransform.originM, [0, 0, 0]) : [0, 0, 0],
    positionGridBias: transformEnabled && Number.isFinite(Number(positionTransform.gridBias))
      ? Number(positionTransform.gridBias)
      : 0,
    positionTransformEnabled: transformEnabled ? 1 : 0,
    positionClampMinM: clampEnabled ? finiteVector3(positionClamp.minM, [0, 0, 0]) : [0, 0, 0],
    positionClampMaxM: clampEnabled ? finiteVector3(positionClamp.maxM, [0, 0, 0]) : [0, 0, 0],
    positionClampEnabled: clampEnabled ? 1 : 0,
    boundsCenterM: finiteVector3(surface.boundsCenterM, [0, 0, 0]),
    boundsRadiusM: Number.isFinite(Number(surface.boundsRadiusM)) ? Number(surface.boundsRadiusM) : 0,
    fieldGradientDims: finiteVector3(surfaceDrawExecution?.renderFieldGradientVolume?.dims, [0, 0, 0]),
    fieldGradientStrides: finiteVector3(
      surfaceDrawExecution?.renderFieldGradientVolume?.scalarStrides,
      [0, 0, 0]
    ),
    fieldGradientOffset: Math.max(0, Math.round(Number(
      surfaceDrawExecution?.renderFieldGradientVolume?.scalarOffset
    ) || 0)),
    fieldGradientEnabled: surfaceDrawExecution?.renderFieldGradientVolume?.buffer ? 1 : 0,
    emissiveTemperatureK: Math.max(0, Number(
      surface.emissiveTemperatureK
        ?? surfaceDrawExecution?.emissiveTemperatureK
    ) || 0)
  };
}

export function compactPositionCameraUniformPayload({
  viewProjection,
  inverseViewProjection,
  compactPositionDrawState,
  cameraPosition = null,
  lightingProfile = DEFAULT_NORMAL_LIGHTING_PROFILE
} = {}) {
  const payload = new ArrayBuffer(SPH_RESIDENT_SURFACE_DRAW_COMPACT_POSITION_CAMERA_UNIFORM_BYTE_LENGTH);
  const matrix = new Float32Array(payload, 0, 16);
  const matrixSource = Array.isArray(viewProjection?.elements) || ArrayBuffer.isView(viewProjection?.elements)
    ? viewProjection.elements
    : (Array.isArray(viewProjection) || ArrayBuffer.isView(viewProjection) ? viewProjection : null);
  if (matrixSource) {
    matrix.set(Array.from(matrixSource).slice(0, 16), 0);
  }
  const inverseMatrix = new Float32Array(payload, 256, 16);
  const inverseMatrixSource = Array.isArray(inverseViewProjection?.elements)
    || ArrayBuffer.isView(inverseViewProjection?.elements)
    ? inverseViewProjection.elements
    : (Array.isArray(inverseViewProjection) || ArrayBuffer.isView(inverseViewProjection)
        ? inverseViewProjection
        : null);
  if (inverseMatrixSource) {
    inverseMatrix.set(Array.from(inverseMatrixSource).slice(0, 16), 0);
  }
  const view = new DataView(payload);
  const state = compactPositionDrawState || {};
  const fallbackNormal = finiteVector3(state.fallbackNormal, [0, 1, 0]);
  const originM = finiteVector3(state.positionOriginM, [0, 0, 0]);
  const clampMinM = finiteVector3(state.positionClampMinM, [0, 0, 0]);
  const clampMaxM = finiteVector3(state.positionClampMaxM, [0, 0, 0]);
  const boundsCenterM = finiteVector3(state.boundsCenterM, [0, 0, 0]);
  const f32 = (offset, value) => view.setFloat32(
    64 + offset,
    Number.isFinite(Number(value)) ? Number(value) : 0,
    true
  );
  const u32 = (offset, value) => view.setUint32(
    64 + offset,
    Math.max(0, Math.round(Number(value) || 0)),
    true
  );
  u32(0, state.vertexCount);
  u32(4, Math.max(3, state.sourceStrideFloats));
  u32(8, state.surfaceIndex);
  u32(12, state.triangleCount);
  f32(16, state.materialId);
  f32(20, state.phaseId);
  f32(24, state.opticalStateId);
  f32(28, state.density);
  f32(32, state.isolation);
  f32(36, state.sourceVoxelBase);
  f32(40, state.transparencyClassId);
  f32(44, state.depthWriteFlag);
  f32(48, state.renderOrder);
  f32(52, fallbackNormal[0]);
  f32(56, fallbackNormal[1]);
  f32(60, fallbackNormal[2]);
  f32(64, state.positionScaleM ?? 1);
  f32(68, originM[0]);
  f32(72, originM[1]);
  f32(76, originM[2]);
  f32(80, state.positionGridBias);
  f32(84, state.positionTransformEnabled);
  f32(88, lightingProfile?.nativeAmbientSuppression);
  f32(92, lightingProfile?.nativeDirectSuppression);
  f32(96, clampMinM[0]);
  f32(100, clampMinM[1]);
  f32(104, clampMinM[2]);
  f32(108, clampMaxM[0]);
  f32(112, clampMaxM[1]);
  f32(116, clampMaxM[2]);
  f32(120, state.positionClampEnabled);
  f32(124, lightingProfile?.nativeEnvironmentSuppression);
  f32(128, boundsCenterM[0]);
  f32(132, boundsCenterM[1]);
  f32(136, boundsCenterM[2]);
  f32(140, state.boundsRadiusM);
  const fieldDims = finiteVector3(state.fieldGradientDims, [0, 0, 0]);
  const fieldStrides = finiteVector3(state.fieldGradientStrides, [0, 0, 0]);
  u32(144, fieldDims[0]);
  u32(148, fieldDims[1]);
  u32(152, fieldDims[2]);
  u32(156, fieldStrides[0]);
  u32(160, fieldStrides[1]);
  u32(164, fieldStrides[2]);
  u32(168, state.fieldGradientOffset);
  f32(172, state.fieldGradientEnabled ? 1 : 0);
  const cameraPositionM = finiteVector3(cameraPosition, [0, 0, 0]);
  f32(176, cameraPositionM[0]);
  f32(180, cameraPositionM[1]);
  f32(184, cameraPositionM[2]);
  f32(188, state.emissiveTemperatureK);
  return payload;
}

export function packedNormalRowsCoverCompactPositionPrefixLocal({
  normalRowCount = 0,
  normalBufferByteLength = 0,
  compactPositionVertexCount = 0
} = {}) {
  const drawVertexCount = Math.max(
    0,
    Math.floor(Number(compactPositionVertexCount) || 0)
  );
  const rowCount = Math.max(0, Math.floor(Number(normalRowCount) || 0));
  const byteLength = Math.max(0, Math.floor(Number(normalBufferByteLength) || 0));
  return drawVertexCount >= 3
    && rowCount >= drawVertexCount
    && byteLength >= drawVertexCount * Uint32Array.BYTES_PER_ELEMENT;
}

export function resolveNativeSurfaceDrawInput(
  surfaceDrawExecution = {},
  {
    successorSurfaceAdmission = null,
    successorSurfaceLineageReady = true,
    validateTemperatureAttachment = null,
    checkNormalPrefix = packedNormalRowsCoverCompactPositionPrefixLocal
  } = {}
) {
  if (!successorSurfaceLineageReady) {
    return {
      layout: 'successor-surface-lineage-invalid',
      buffer: null,
      byteLength: 0,
      sourceVertexRowCount: 0,
      rowStrideFloats: 0,
      normalAttribute: false,
      normalAttributeDisabledReason:
        'successor surface failed exact scene admission',
      temperatureAttribute: false,
      temperatureAttributeDisabledReason:
        'successor surface failed exact scene admission',
      compactPositionDrawState: null
    };
  }
  const compactPositionRowsBuffer = surfaceDrawExecution?.compactPositionRowsBuffer || null;
  const compactPositionRowsBufferByteLength = Math.max(
    0,
    Math.round(Number(surfaceDrawExecution?.compactPositionRowsBufferByteLength) || 0)
  );
  const compactPositionVertexCount = Math.max(0, Math.floor(Number(
    surfaceDrawExecution?.sourceVertexRowCount
      ?? surfaceDrawExecution?.compactPositionRowsVertexCount
      ?? surfaceDrawExecution?.compactPositionRowsBufferRowCount
      ?? surfaceDrawExecution?.vertexCount
  ) || 0));
  const compactNormalRowsBuffer = surfaceDrawExecution?.compactNormalRowsBuffer || null;
  const compactNormalRowsBufferByteLength = Math.max(
    0,
    Math.round(Number(surfaceDrawExecution?.compactNormalRowsBufferByteLength) || 0)
  );
  const compactNormalRowCount = Math.max(
    0,
    Math.floor(Number(surfaceDrawExecution?.compactNormalRowsBufferRowCount) || 0)
  );
  const compactNormalGenerationMatches = Boolean(
    Number.isInteger(Number(surfaceDrawExecution?.compactNormalRowsSurfaceGenerationId))
    && surfaceDrawExecution?.compactNormalRowsSurfaceGenerationId
      === surfaceDrawExecution?.compactPositionRowsSurfaceGenerationId
    && (
      surfaceDrawExecution?.compactNormalRowsVolumeGenerationId == null
      || surfaceDrawExecution?.compactPositionRowsVolumeGenerationId == null
      || surfaceDrawExecution?.compactNormalRowsVolumeGenerationId
        === surfaceDrawExecution?.compactPositionRowsVolumeGenerationId
    )
  );
  const compactNormalReady = Boolean(
    compactNormalRowsBuffer
    && checkNormalPrefix({
      normalRowCount: compactNormalRowCount,
      normalBufferByteLength: compactNormalRowsBufferByteLength,
      compactPositionVertexCount
    })
    && surfaceDrawExecution?.compactNormalRowsSchema
      === 'peercompute.webgpu-marching-cubes.packed-normal-rows.v0'
    && surfaceDrawExecution?.compactNormalRowsLayoutName
      === 'peercompute.webgpu-marching-cubes.layout.normal-octahedral-snorm16x2.v0'
    && surfaceDrawExecution?.compactNormalRowsEncoding === 'octahedral-snorm16x2'
    && surfaceDrawExecution?.compactNormalRowsSemantic === 'oriented-scalar-gradient'
    && surfaceDrawExecution?.compactNormalRowsSourceSemantic === 'scalar-gradient'
    && surfaceDrawExecution?.compactNormalRowsNormalSign === -1
    && surfaceDrawExecution?.compactNormalRowsAdditionalSubmitCount === 0
    && compactNormalGenerationMatches
  );
  const compactTemperatureRowsBuffer =
    surfaceDrawExecution?.compactTemperatureRowsBuffer || null;
  const compactTemperatureRowsBufferByteLength = Math.max(
    0,
    Math.round(Number(surfaceDrawExecution?.compactTemperatureRowsBufferByteLength) || 0)
  );
  const compactTemperatureRowCount = Math.max(
    0,
    Math.floor(Number(surfaceDrawExecution?.compactTemperatureRowsBufferRowCount) || 0)
  );
  const compactTemperatureVolumeGenerationMatches = Boolean(
    surfaceDrawExecution?.compactTemperatureRowsVolumeGenerationId == null
      && surfaceDrawExecution?.compactPositionRowsVolumeGenerationId == null
      ? true
      : Number.isInteger(surfaceDrawExecution?.compactTemperatureRowsVolumeGenerationId)
        && Number.isInteger(surfaceDrawExecution?.compactPositionRowsVolumeGenerationId)
        && surfaceDrawExecution.compactTemperatureRowsVolumeGenerationId
          === surfaceDrawExecution.compactPositionRowsVolumeGenerationId
  );
  const compactTemperatureGenerationMatches = Boolean(
    Number.isInteger(surfaceDrawExecution?.compactTemperatureRowsSurfaceGenerationId)
    && surfaceDrawExecution.compactTemperatureRowsSurfaceGenerationId
      === surfaceDrawExecution?.compactPositionRowsSurfaceGenerationId
    && compactTemperatureVolumeGenerationMatches
  );
  const compactTemperatureExactLineageReady =
    successorSurfaceAdmission?.sourceFamily
    ? (typeof validateTemperatureAttachment === 'function'
      ? validateTemperatureAttachment(surfaceDrawExecution)
      : false)
    : true;
  const compactTemperatureReady = Boolean(
    compactTemperatureRowsBuffer
    && compactTemperatureRowCount >= compactPositionVertexCount
    && compactTemperatureRowsBufferByteLength
      >= compactPositionVertexCount * Float32Array.BYTES_PER_ELEMENT
    && surfaceDrawExecution?.compactTemperatureRowsSchema
      === ULG_NATIVE_SURFACE_TEMPERATURE_ROWS_SCHEMA
    && surfaceDrawExecution?.compactTemperatureRowsLayoutName
      === ULG_NATIVE_SURFACE_TEMPERATURE_LAYOUT_NAME
    && surfaceDrawExecution?.compactTemperatureRowsEncoding === 'f32-kelvin'
    && surfaceDrawExecution?.compactTemperatureRowsSemantic
      === 'density-weighted-render-field-temperature-k'
    && surfaceDrawExecution?.compactTemperatureRowsCoverageComplete === true
    && surfaceDrawExecution?.compactTemperatureRowsAdditionalSubmitCount === 1
    && compactTemperatureGenerationMatches
    && compactTemperatureExactLineageReady
  );
  if (
    compactPositionRowsBuffer
    && compactPositionRowsBufferByteLength > 0
    && compactPositionVertexCount >= 3
    && surfaceDrawExecution?.directCompactPositionDraw === true
    && compactNormalReady
  ) {
    return {
      layout: 'webgpu-marching-cubes-compact-position-rows',
      buffer: compactPositionRowsBuffer,
      byteLength: compactPositionRowsBufferByteLength,
      sourceVertexRowCount: compactPositionVertexCount - (compactPositionVertexCount % 3),
      rowStrideFloats: Math.max(3, Math.round(Number(
        surfaceDrawExecution?.compactPositionRowsStrideFloats
          ?? surfaceDrawExecution?.sourceVertexStrideFloats
          ?? 4
      ) || 4)),
      normalAttribute: true,
      normalBuffer: compactNormalRowsBuffer,
      normalBufferByteLength: compactNormalRowsBufferByteLength,
      normalRowCount: compactNormalRowCount,
      normalEncoding: surfaceDrawExecution.compactNormalRowsEncoding,
      normalSemantic: surfaceDrawExecution.compactNormalRowsSemantic,
      normalSign: surfaceDrawExecution.compactNormalRowsNormalSign,
      normalSurfaceGenerationId:
        surfaceDrawExecution.compactNormalRowsSurfaceGenerationId,
      normalVolumeGenerationId:
        surfaceDrawExecution.compactNormalRowsVolumeGenerationId,
      normalAdditionalSubmitCount:
        surfaceDrawExecution.compactNormalRowsAdditionalSubmitCount,
      normalAttributeDisabledReason: null,
      temperatureAttribute: compactTemperatureReady,
      temperatureBuffer: compactTemperatureReady ? compactTemperatureRowsBuffer : null,
      temperatureBufferByteLength: compactTemperatureReady
        ? compactTemperatureRowsBufferByteLength
        : 0,
      temperatureRowCount: compactTemperatureReady ? compactTemperatureRowCount : 0,
      temperatureEncoding: compactTemperatureReady
        ? surfaceDrawExecution.compactTemperatureRowsEncoding
        : null,
      temperatureSemantic: compactTemperatureReady
        ? surfaceDrawExecution.compactTemperatureRowsSemantic
        : null,
      temperatureSurfaceGenerationId: compactTemperatureReady
        ? surfaceDrawExecution.compactTemperatureRowsSurfaceGenerationId
        : null,
      temperatureVolumeGenerationId: compactTemperatureReady
        ? surfaceDrawExecution.compactTemperatureRowsVolumeGenerationId
        : null,
      temperatureAdditionalSubmitCount: compactTemperatureReady
        ? surfaceDrawExecution.compactTemperatureRowsAdditionalSubmitCount
        : null,
      temperatureAttributeDisabledReason: compactTemperatureReady
        ? null
        : 'generation-matched native surface temperature rows are unavailable',
      compactPositionDrawState: resolveCompactPositionSurfaceDrawState(surfaceDrawExecution)
    };
  }
  const vertexRowsBuffer = surfaceDrawExecution?.compactedVertexRowsBuffer || null;
  const vertexRowsBufferByteLength = Math.max(
    0,
    Math.round(Number(surfaceDrawExecution?.compactedVertexRowsBufferByteLength) || 0)
  );
  const sourceVertexRowCount = Math.max(
    0,
    Math.floor(Number(
      surfaceDrawExecution?.sourceVertexRowCount
        ?? surfaceDrawExecution?.vertexCount
        ?? (vertexRowsBufferByteLength / (SPH_GPU_RENDER_SURFACE_VERTEX_FLOATS * Float32Array.BYTES_PER_ELEMENT))
    ) || 0)
  );
  return {
    layout: 'peercompute.ulg.sph-gpu-render-surface-vertex-row.v0',
    buffer: vertexRowsBuffer,
    byteLength: vertexRowsBufferByteLength,
    sourceVertexRowCount,
    rowStrideFloats: SPH_GPU_RENDER_SURFACE_VERTEX_FLOATS,
    normalAttribute: false,
    normalAttributeDisabledReason:
      'native WebGPU surface consumer reads packed normals directly from retained compact vertex rows',
    temperatureAttribute: false,
    temperatureAttributeDisabledReason:
      'native per-vertex temperatures require retained compact marching-cubes position rows',
    compactPositionDrawState: null
  };
}

export function summarizeThreeCompactSurfaceVertexRows(
  compactedRows,
  surfaces = [],
  { surfaceVertexRowIndex = DEFAULT_SURFACE_VERTEX_ROW_INDEX } = {}
) {
  const rowStride = SPH_GPU_RENDER_SURFACE_VERTEX_FLOATS;
  const rowCount = compactedRows instanceof Float32Array
    ? Math.floor(compactedRows.length / rowStride)
    : 0;
  const countsBySurface = new Map();
  let vertexCount = 0;
  for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
    const offset = rowIndex * rowStride;
    if (!(compactedRows[offset + surfaceVertexRowIndex.status] > 0)) continue;
    const surfaceIndex = Math.max(0, Math.round(Number(
      compactedRows[offset + surfaceVertexRowIndex.surfaceIndex]
    ) || 0));
    countsBySurface.set(surfaceIndex, (countsBySurface.get(surfaceIndex) || 0) + 1);
    vertexCount += 1;
  }
  const sourceSurfaces = Array.isArray(surfaces) ? surfaces : [];
  const surfaceRecords = sourceSurfaces.length
    ? sourceSurfaces.map((surface, index) => {
      const surfaceIndex = Math.max(0, Math.round(Number(surface?.surfaceIndex ?? index) || 0));
      const surfaceVertexCount = countsBySurface.get(surfaceIndex) || 0;
      return {
        ...surface,
        surfaceIndex,
        vertexOffset: null,
        vertexCount: surfaceVertexCount,
        triangleOffset: null,
        triangleCount: Math.floor(surfaceVertexCount / 3),
        status: surfaceVertexCount > 0 ? 'surface-draw-ready' : 'surface-draw-empty'
      };
    })
    : [...countsBySurface.entries()]
      .sort(([a], [b]) => a - b)
      .map(([surfaceIndex, surfaceVertexCount]) => ({
        surfaceIndex,
        vertexOffset: null,
        vertexCount: surfaceVertexCount,
        triangleOffset: null,
        triangleCount: Math.floor(surfaceVertexCount / 3),
        status: surfaceVertexCount > 0 ? 'surface-draw-ready' : 'surface-draw-empty'
      }));
  return {
    surfaceRecords,
    activeSurfaceCount: [...countsBySurface.values()].filter((count) => count > 0).length,
    vertexCount,
    triangleCount: Math.floor(vertexCount / 3)
  };
}

export function createSphSurfaceDrawExecutionFromSurfaceVertices(
  surfaceVerticesExecution,
  {
    readbackMode = DEFAULT_RESIDENT_FULL_READBACK_MODE,
    surfaceVertexRowIndex = DEFAULT_SURFACE_VERTEX_ROW_INDEX
  } = {}
) {
  const compactedVertexRows = surfaceVerticesExecution?.vertexRows instanceof Float32Array
    ? surfaceVerticesExecution.vertexRows
    : new Float32Array();
  const summary = summarizeThreeCompactSurfaceVertexRows(
    compactedVertexRows,
    surfaceVerticesExecution?.surfaces || [],
    { surfaceVertexRowIndex }
  );
  const sourceVertexRowCount = Math.floor(
    compactedVertexRows.length / SPH_GPU_RENDER_SURFACE_VERTEX_FLOATS
  );
  return {
    schema: 'peercompute.ulg.sph-gpu-render-surface-draw.v0',
    backend: 'webgpu-surface-vertex-readback-bridge',
    status: summary.vertexCount > 0 ? 'surface-draw-metadata-ready' : 'surface-draw-metadata-empty',
    reason: 'Three compact bridge skips serial surface-draw metadata shader and uses surface vertex rows directly',
    sourceSurfaceVertexSchema: surfaceVerticesExecution?.schema ?? null,
    sourceSurfaceVertexBackend: surfaceVerticesExecution?.backend ?? null,
    surfaceCount: surfaceVerticesExecution?.surfaceCount ?? summary.surfaceRecords.length,
    activeSurfaceCount: summary.activeSurfaceCount,
    vertexCount: summary.vertexCount,
    triangleCount: summary.triangleCount,
    sourceVertexRowCount,
    compactedVertexRows,
    surfaces: summary.surfaceRecords,
    drawRows: new Float32Array(),
    drawIndirectRows: new Uint32Array(),
    drawRowsBufferRetained: false,
    drawRowsBufferByteLength: 0,
    drawIndirectSchema: null,
    drawIndirectRowStrideUints: 0,
    drawIndirectRowsBufferRetained: false,
    drawIndirectRowsBufferByteLength: 0,
    drawAggregateIndirectRowsBufferRetained: false,
    drawAggregateIndirectRowsBufferByteLength: 0,
    compactedVertexRowsBufferRetained: false,
    compactedVertexRowsBufferByteLength: 0,
    residentBufferLeaseLedgerStatus: null,
    residentBufferLeaseResourceCount: 0,
    residentBufferLeaseActiveLeaseCount: 0,
    residentBufferLeaseSummary: null,
    readbackMode,
    surfaceDrawReadback: true,
    surfaceDrawSummaryReadback: false,
    surfaceDrawSummaryReadbackByteLength: 0,
    fullSurfaceDrawReadback: false,
    compactionMode: 'surface-vertex-readback-cpu-compact',
    queueCompletionStatus: surfaceVerticesExecution?.queueCompletionStatus ?? null,
    queueCompletionMethod: surfaceVerticesExecution?.queueCompletionMethod ?? null,
    releaseSurfaceDrawBufferLeases() {},
    destroySurfaceDrawBuffers() {}
  };
}

export function clampSurfaceMeshToWorldBounds(mesh, {
  minWorld,
  maxWorld,
  refEdgeM = 1,
  fieldPadding = DEFAULT_FIELD_PADDING,
  insideStatus = 'inside-bounds',
  clippedStatus = 'clipped-to-bounds'
} = {}) {
  const geometry = mesh?.geometry;
  const position = geometry?.attributes?.position;
  const array = position?.array;
  if (!array || !position.count) {
    return { status: 'clip-unavailable', clampedVertexCount: 0 };
  }
  const drawStart = Math.max(0, Math.round(Number(geometry.drawRange?.start) || 0));
  const rawDrawCount = Number(geometry.drawRange?.count);
  const drawCount = Number.isFinite(rawDrawCount) && rawDrawCount >= 0
    ? Math.min(position.count - drawStart, Math.round(rawDrawCount))
    : position.count - drawStart;
  const drawEnd = Math.min(position.count, drawStart + Math.max(0, drawCount));
  if (drawEnd <= drawStart) {
    return { status: insideStatus, clampedVertexCount: 0 };
  }
  const span = Math.max(1e-12, 1 - 2 * fieldPadding);
  const localScaleM = refEdgeM / (2 * span);
  const minLocal = minWorld.map((value) => (value - refEdgeM / 2) / localScaleM);
  const maxLocal = maxWorld.map((value) => (value - refEdgeM / 2) / localScaleM);
  const itemSize = position.itemSize || 3;
  let clampedVertexCount = 0;
  for (let vertexIndex = drawStart; vertexIndex < drawEnd; vertexIndex += 1) {
    const offset = vertexIndex * itemSize;
    let clamped = false;
    for (let axis = 0; axis < 3; axis += 1) {
      const source = array[offset + axis];
      const next = clampScalar(source, minLocal[axis], maxLocal[axis]);
      if (next !== source) {
        array[offset + axis] = next;
        clamped = true;
      }
    }
    if (clamped) clampedVertexCount += 1;
  }
  if (clampedVertexCount > 0) {
    position.needsUpdate = true;
    mesh.geometry.computeVertexNormals?.();
    mesh.geometry.computeBoundingBox?.();
    mesh.geometry.computeBoundingSphere?.();
  }
  const status = clampedVertexCount > 0 ? clippedStatus : insideStatus;
  return { status, clampedVertexCount };
}

export function finiteSurfaceBounds(bounds = null) {
  if (!bounds?.min || !bounds?.max) return null;
  const min = bounds.min.map(Number);
  const max = bounds.max.map(Number);
  if (!min.every(Number.isFinite) || !max.every(Number.isFinite)) return null;
  return { min, max };
}

export function surfaceMeshWorldBounds(mesh, {
  refEdgeM = 1,
  fieldPadding = DEFAULT_FIELD_PADDING
} = {}) {
  const geometry = mesh?.geometry;
  const position = geometry?.attributes?.position;
  const array = position?.array;
  if (!array || !position.count) return null;
  const drawStart = Math.max(0, Math.round(Number(geometry.drawRange?.start) || 0));
  const rawDrawCount = Number(geometry.drawRange?.count);
  const drawCount = Number.isFinite(rawDrawCount) && rawDrawCount >= 0
    ? Math.min(position.count - drawStart, Math.round(rawDrawCount))
    : position.count - drawStart;
  const drawEnd = Math.min(position.count, drawStart + Math.max(0, drawCount));
  if (drawEnd <= drawStart) return null;
  const span = Math.max(1e-12, 1 - 2 * fieldPadding);
  const localScaleM = refEdgeM / (2 * span);
  const itemSize = position.itemSize || 3;
  const min = [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY];
  const max = [Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY];
  for (let vertexIndex = drawStart; vertexIndex < drawEnd; vertexIndex += 1) {
    const offset = vertexIndex * itemSize;
    for (let axis = 0; axis < 3; axis += 1) {
      const world = array[offset + axis] * localScaleM + refEdgeM / 2;
      if (!Number.isFinite(world)) continue;
      if (world < min[axis]) min[axis] = world;
      if (world > max[axis]) max[axis] = world;
    }
  }
  if (!min.every(Number.isFinite) || !max.every(Number.isFinite)) return null;
  return { min, max, vertexCount: drawEnd - drawStart };
}

export function retainedSurfaceMeshBoundsStatus(mesh, clip = null, {
  refEdgeM = 1,
  fieldPadding = DEFAULT_FIELD_PADDING
} = {}) {
  const bounds = finiteSurfaceBounds(clip?.bounds);
  const paddingM = Number(clip?.paddingM);
  if (!bounds || !Number.isFinite(paddingM)) {
    return {
      status: 'retention-surface-bounds-unavailable',
      within: true,
      maxOutsideM: 0,
      meshBounds: null
    };
  }
  const meshBounds = surfaceMeshWorldBounds(mesh, { refEdgeM, fieldPadding });
  if (!meshBounds) {
    return {
      status: 'retention-mesh-bounds-unavailable',
      within: false,
      maxOutsideM: Number.POSITIVE_INFINITY,
      meshBounds: null
    };
  }
  const slackM = Math.max(0.005, paddingM * 0.1);
  const expandedPaddingM = paddingM + slackM;
  let maxOutsideM = 0;
  for (let axis = 0; axis < 3; axis += 1) {
    maxOutsideM = Math.max(maxOutsideM, bounds.min[axis] - expandedPaddingM - meshBounds.min[axis]);
    maxOutsideM = Math.max(maxOutsideM, meshBounds.max[axis] - (bounds.max[axis] + expandedPaddingM));
  }
  return {
    status: maxOutsideM > 0 ? 'retention-mesh-outside-current-surface-bounds' : 'retention-mesh-inside-current-surface-bounds',
    within: !(maxOutsideM > 0),
    maxOutsideM: Number.isFinite(maxOutsideM) ? maxOutsideM : 0,
    meshBounds,
    paddingM,
    slackM
  };
}

export function surfaceBoundsPaddingMFromRadius(radiusM) {
  return clampScalar(Number(radiusM) * 3, 0.04, 0.15);
}
