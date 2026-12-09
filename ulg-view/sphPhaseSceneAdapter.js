/**
 * @file sphPhaseSceneAdapter.js
 * @brief Thin decoupled facade bridging the read-only `ulg-view/` contract to
 *        legacy `src/visualization/sphPhaseScene.js` data descriptors without
 *        importing DOM, Three.js, or `src/visualization/` into `ulg-core/`.
 *
 * Accepts any legacy `createSphPhaseScene(...)` handle (duck-typed) or raw
 * Studio particle upload buffers (`stateBuffer`: 8 floats/particle,
 * `thermoBuffer`: 12 floats/particle) and emits a validated, strictly read-only
 * `ulg.view-frame-descriptor.v1` frame descriptor.
 */

import {
  createStandardOpticalDescriptors,
  createViewFrameDescriptor,
} from './renderContract.js';

const STATE_STRIDE_FLOATS = 8;  // [px, py, pz, mass, vx, vy, vz, rho]
const THERMO_STRIDE_FLOATS = 12; // [matId, phase, tempK, ..., radius]

function finiteCoord(v, fallback) {
  const raw = v ?? fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

function extractCameraFromScene(sceneHandle) {
  const cam = sceneHandle?.camera;
  if (!cam) {
    return {
      position: [0, 0.35, 2.4],
      target: [0, 0, 0],
      up: [0, 1, 0],
      fovYDeg: 45,
      near: 0.02,
      far: 200,
    };
  }
  const pos = cam.position
    ? [
        finiteCoord(cam.position.x, 0),
        finiteCoord(cam.position.y, 0.35),
        finiteCoord(cam.position.z, 2.4),
      ]
    : [0, 0.35, 2.4];
  const tgt = cam.target
    ? [
        finiteCoord(cam.target.x, 0),
        finiteCoord(cam.target.y, 0),
        finiteCoord(cam.target.z, 0),
      ]
    : [0, 0, 0];
  const up = cam.up
    ? [
        finiteCoord(cam.up.x, 0),
        finiteCoord(cam.up.y, 1),
        finiteCoord(cam.up.z, 0),
      ]
    : [0, 1, 0];
  const near = Number.isFinite(cam.near) && cam.near > 0 ? cam.near : 0.02;
  const far = Number.isFinite(cam.far) && cam.far > near ? cam.far : Math.max(200, near + 10);
  return {
    position: pos,
    target: tgt,
    up,
    fovYDeg: Number.isFinite(cam.fov) && cam.fov > 1 && cam.fov < 179 ? cam.fov : 45,
    near,
    far,
  };
}

function extractOpticalDescriptors(sceneHandle) {
  const table = typeof sceneHandle?.getOpticalGpuTable === 'function'
    ? sceneHandle.getOpticalGpuTable()
    : sceneHandle?.opticalGpuTable;

  if (!table || !Array.isArray(table.rows) || table.rows.length === 0) {
    return createStandardOpticalDescriptors();
  }

  return table.rows.map((row, idx) => ({
    id: String(row.id || row.materialId || `studio-opt-${idx}`),
    name: String(row.name || row.label || `Studio Optical Row ${idx}`),
    model: row.cauchyB ? 'cauchy' : (row.plasmaEnergyEv ? 'drude-lorentz' : 'constant'),
    n: Number.isFinite(row.n) && row.n > 0 ? row.n : 1.333,
    k: Number.isFinite(row.k) && row.k >= 0 ? row.k : 0.0,
    cauchyA: Number.isFinite(row.cauchyA) ? row.cauchyA : undefined,
    cauchyB: Number.isFinite(row.cauchyB) ? row.cauchyB : undefined,
    plasmaEnergyEv: Number.isFinite(row.plasmaEnergyEv) ? row.plasmaEnergyEv : undefined,
    dampingEv: Number.isFinite(row.dampingEv) ? row.dampingEv : undefined,
    roughness: Number.isFinite(row.roughness) ? row.roughness : 0.25,
    metallic: Number.isFinite(row.metallic) ? row.metallic : 0.15,
    albedoRgb: Array.isArray(row.albedoRgb) && row.albedoRgb.length === 3
      ? row.albedoRgb
      : [0.52, 0.64, 0.78],
  }));
}

/**
 * Unpack legacy Studio split `stateFloat32` (8 floats/particle) and
 * `thermoFloat32` (12 floats/particle) into a frozen read-only View Frame Descriptor.
 */
export function buildViewFrameFromStudioBuffers({
  stateFloat32 = null,
  thermoFloat32 = null,
  gpuUpload = null,
  boxDimsM = [2, 2, 2],
  camera = null,
  opticalDescriptors = null,
  frameIndex = 0,
  timeS = 0,
  dtS = 1 / 60,
  engine = 'legacy-studio',
} = {}) {
  const hasHost = stateFloat32 instanceof Float32Array && stateFloat32.length >= STATE_STRIDE_FLOATS;
  const count = hasHost
    ? Math.floor(stateFloat32.length / STATE_STRIDE_FLOATS)
    : (Number.isInteger(gpuUpload?.particleCount) ? gpuUpload.particleCount : 0);

  let positions = null;
  let velocities = null;
  let temperatures = null;
  let phases = null;
  let radii = null;
  let densities = null;
  let pressures = null;
  let materialIds = null;

  if (hasHost) {
    positions = new Float32Array(count * 3);
    velocities = new Float32Array(count * 3);
    temperatures = new Float32Array(count);
    phases = new Uint8Array(count);
    radii = new Float32Array(count);
    densities = new Float32Array(count);
    pressures = new Float32Array(count);
    materialIds = new Uint16Array(count);

    const hasThermo = thermoFloat32 instanceof Float32Array
      && thermoFloat32.length >= count * THERMO_STRIDE_FLOATS;

    for (let i = 0; i < count; i += 1) {
      const sb = i * STATE_STRIDE_FLOATS;
      positions[i * 3 + 0] = stateFloat32[sb + 0];
      positions[i * 3 + 1] = stateFloat32[sb + 1];
      positions[i * 3 + 2] = stateFloat32[sb + 2];
      velocities[i * 3 + 0] = stateFloat32[sb + 4];
      velocities[i * 3 + 1] = stateFloat32[sb + 5];
      velocities[i * 3 + 2] = stateFloat32[sb + 6];
      const rho = stateFloat32[sb + 7];
      densities[i] = Number.isFinite(rho) && rho > 0 ? rho : 1000.0;
      pressures[i] = 101325.0;

      if (hasThermo) {
        const tb = i * THERMO_STRIDE_FLOATS;
        materialIds[i] = Math.max(0, Math.round(thermoFloat32[tb + 0])) & 0xffff;
        phases[i] = Math.max(0, Math.min(255, Math.round(thermoFloat32[tb + 1])));
        const t = thermoFloat32[tb + 2];
        temperatures[i] = Number.isFinite(t) && t >= 0 ? t : 300.0;
        const p = thermoFloat32[tb + 3];
        if (Number.isFinite(p)) pressures[i] = p;
        const visR = thermoFloat32[tb + 11];
        radii[i] = Number.isFinite(visR) && visR > 1e-5 ? visR : 0.05;
      } else {
        materialIds[i] = 0;
        phases[i] = 1;
        temperatures[i] = 300.0;
        radii[i] = 0.05;
      }
    }
  }

  const rawPosHandle = gpuUpload ? (gpuUpload.stateBufferHandle ?? (gpuUpload.stateBuffer ? 'studio-state-ro' : null)) : null;
  const rawThermoHandle = gpuUpload ? (gpuUpload.thermoBufferHandle ?? (gpuUpload.thermoBuffer ? 'studio-thermo-ro' : null)) : null;
  const rawPhaseHandle = gpuUpload ? (gpuUpload.identityBufferHandle ?? (gpuUpload.identityBuffer ? 'studio-identity-ro' : null)) : null;
  const rawOptHandle = gpuUpload ? (gpuUpload.opticalTableHandle ?? null) : null;
  const hasAnyGpuHandle = rawPosHandle != null || rawThermoHandle != null || rawPhaseHandle != null || rawOptHandle != null;

  const gpuHandles = hasAnyGpuHandle
    ? {
        positionsHandle: rawPosHandle,
        velocitiesHandle: rawPosHandle,
        temperaturesHandle: rawThermoHandle,
        phasesHandle: rawPhaseHandle,
        opticalTableHandle: rawOptHandle,
        strideBytes: STATE_STRIDE_FLOATS * 4,
        byteLength: count * STATE_STRIDE_FLOATS * 4,
        backendLabel: 'sphPhaseScene-readonly-bridge',
      }
    : null;

  if (!hasHost && !hasAnyGpuHandle) {
    throw new TypeError('[ulg-view] buildViewFrameFromStudioBuffers requires host particle buffers or non-null GPU handles');
  }

  const hx = (Number(boxDimsM[0]) || 2) * 0.5;
  const hy = (Number(boxDimsM[1]) || 2) * 0.5;
  const hz = (Number(boxDimsM[2]) || 2) * 0.5;

  return createViewFrameDescriptor({
    particleCount: count,
    positions,
    velocities,
    temperatures,
    phases,
    radii,
    densities,
    pressures,
    materialIds,
    gpuHandles,
    opticalDescriptors: opticalDescriptors || createStandardOpticalDescriptors(),
    camera: camera || undefined,
    bounds: { min: [-hx, -hy, -hz], max: [hx, hy, hz] },
    frameIndex,
    timeS,
    dtS,
    metadata: {
      sourceApp: 'sphPhaseScene-adapter',
      engine,
      coordinateUnits: 'm',
    },
  });
}

/**
 * Create a thin read-only adapter wrapping a legacy `createSphPhaseScene` instance.
 */
export function createSphPhaseSceneAdapter(sceneHandle, { engineToggle = null } = {}) {
  if (!sceneHandle || typeof sceneHandle !== 'object') {
    throw new TypeError('[ulg-view] createSphPhaseSceneAdapter requires a scene descriptor/handle');
  }
  let frameIndex = 0;

  return Object.freeze({
    captureViewFrame({ timeS = 0, dtS = 1 / 60 } = {}) {
      const boxDimsM = typeof sceneHandle.getBoxDimensionsM === 'function'
        ? sceneHandle.getBoxDimensionsM()
        : [2, 2, 2];
      const gpuUpload = typeof sceneHandle.getSphGpuParticleUpload === 'function'
        ? sceneHandle.getSphGpuParticleUpload()
        : null;
      const particleState = typeof sceneHandle.getSphGpuParticleState === 'function'
        ? sceneHandle.getSphGpuParticleState()
        : null;
      const engine = engineToggle ? engineToggle.resolveEffectiveEngine() : 'legacy-studio';

      const descriptor = buildViewFrameFromStudioBuffers({
        stateFloat32: particleState?.stateFloat32 || particleState?.state || null,
        thermoFloat32: particleState?.thermoFloat32 || particleState?.thermo || null,
        gpuUpload,
        boxDimsM,
        camera: extractCameraFromScene(sceneHandle),
        opticalDescriptors: extractOpticalDescriptors(sceneHandle),
        frameIndex,
        timeS,
        dtS,
        engine,
      });
      frameIndex += 1;
      return descriptor;
    },
    getLegacyCapabilities() {
      return Object.freeze({
        hasSphGpuUpload: typeof sceneHandle.getSphGpuParticleUpload === 'function',
        hasMlsMpmUpload: typeof sceneHandle.getMlsMpmGpuParticleUpload === 'function',
        hasOpticalTable: typeof sceneHandle.getOpticalGpuTable === 'function',
        hasThermalTable: typeof sceneHandle.getSphThermalMaterialTable === 'function',
        mutationAuthority: 'none',
      });
    },
  });
}
