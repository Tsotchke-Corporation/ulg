import { typedArrayContentFingerprint, webGpuBufferDevice } from './sphGpuDeviceIdentity.js';

export function thermalResponseGraphContentFingerprint({
  thermalClosureGraphBank = null,
  thermalPhaseResponseTable = null
} = {}) {
  if (!thermalClosureGraphBank || !thermalPhaseResponseTable) return null;
  return [
    typedArrayContentFingerprint(thermalPhaseResponseTable.records),
    typedArrayContentFingerprint(thermalPhaseResponseTable.responses),
    typedArrayContentFingerprint(
      thermalPhaseResponseTable.responseThermalConductivities
    ),
    typedArrayContentFingerprint(thermalClosureGraphBank.nodeRows),
    typedArrayContentFingerprint(thermalClosureGraphBank.sampleRows)
  ].join('|');
}

export function thermalResponseGraphUploadMatchesDevice(upload, device, {
  thermalClosureGraphBank = null,
  thermalPhaseResponseTable = null
} = {}) {
  if (
    upload?.status !== 'webgpu-uploaded'
    || upload.destroyed === true
    || !device
  ) return false;
  const buffersMatch = [
    upload.responseRecordBuffer,
    upload.responseBuffer,
    upload.responseThermalConductivityBuffer,
    upload.graphNodeBuffer,
    upload.graphSampleBuffer
  ].every((buffer) => buffer && webGpuBufferDevice(buffer) === device);
  const expectedContentFingerprint = thermalResponseGraphContentFingerprint({
    thermalClosureGraphBank,
    thermalPhaseResponseTable
  });
  return Boolean(buffersMatch && (
    !expectedContentFingerprint
    || upload.contentFingerprint === expectedContentFingerprint
  ));
}
