// First-Principles Deployed Workshop Machine Runtime for ULG Universes (`universes.html`)
// (`src/runtime/astrophysics/deployedWorkshopMachineRuntime.js`).
//
// Strictly complies with ADR-0001 & AGENTS.md Rules 6-7:
//   - Every deployed Workshop machine compiles & executes on `universes.html`'s live `GPUDevice`
//     via ULG's real `createWorkshopMultiphysicsSessionWebGpu` (Mesh-PPF, exact Baerentzen-Aanaes
//     voxelization, EM/MHD, 2-group neutronics, compressible FVM, Gate 2 chemistry, MLS-MPM).
//   - Zero functional role tags, zero lumped-JS vehicle/machine sidecars!
//   - Coupled directly to local planetary gravity `g`, deformed terrain height & slope normal,
//     ambient surface temperature & pressure, 3D CFD atmospheric wind, UFO Tractor Beam,
//     EM Laser / Antimatter thermal flux, PeerCompute CAS lease ownership, and direct
//     48-byte `SURFACE_MESH_WGSL` Cook-Torrance GGX PBR + TinyPlanet-curvature GPU rendering!

import {
  normalizeWorkshopAssembly,
  quatMul,
  quatNorm,
  quatRotateVec
} from '../unified/workshopAssemblyCompiler.js';
import { createWorkshopMultiphysicsSessionWebGpu } from '../unified/workshopMultiphysicsGpu.js';
import { buildRawSubPrimitiveMesh } from '../unified/workshopMeshPpfGpu.js';
import { GPU_BUFFER_USAGE } from '../unified/unifiedAbi.js';

export const MAX_DEPLOYED_WORKSHOP_MACHINES = 8;

function subTriNormal(a, b, c) {
  const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2];
  const e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
  const nx = e1y * e2z - e1z * e2y;
  const ny = e1z * e2x - e1x * e2z;
  const nz = e1x * e2y - e1y * e2x;
  const l = Math.hypot(nx, ny, nz) || 1;
  return [nx / l, ny / l, nz / l];
}

function buildCompiledRenderSubMeshes(compiled) {
  const out = [];
  const mats = compiled.materialBank?.materials || [];
  for (let si = 0; si < compiled.subPrims.length; si += 1) {
    const s = compiled.subPrims[si];
    const raw = buildRawSubPrimitiveMesh(s);
    const mat = mats[s.matIdx];
    const rgb = mat?.pbr?.baseColorLinear || mat?.baseColorLinear || mat?.srgb || [0.68, 0.72, 0.76];
    const tMelt = Number(mat?.meltingPointK) || 1500;
    const tris = [];
    for (let t = 0; t < raw.tris.length; t += 1) {
      const [i0, i1, i2] = raw.tris[t];
      const p0 = raw.verts[i0], p1 = raw.verts[i1], p2 = raw.verts[i2];
      const nf = subTriNormal(p0, p1, p2);
      tris.push({ p0, p1, p2, nf });
    }
    out.push({
      bodyIdx: s.bodyIdx,
      localPos: s.localPos || [0, 0, 0],
      localQuat: s.localQuat || [0, 0, 0, 1],
      rgb: [
        Math.max(0.05, Math.min(1.0, Number(rgb[0]) || 0.65)),
        Math.max(0.05, Math.min(1.0, Number(rgb[1]) || 0.68)),
        Math.max(0.05, Math.min(1.0, Number(rgb[2]) || 0.72))
      ],
      tMelt,
      tris
    });
  }
  return out;
}

export function createDeployedWorkshopMachineRuntime(device, {
  multiplayer = null,
  onMachinesChanged = null
} = {}) {
  const machines = new Map(); // id -> machineRecord
  let vertBuf = null;
  let vertBufCapBytes = 0;
  let lastVertCount = 0;
  let stepping = false;
  let stepTick = 0;
  let disposed = false;

  const notifyChanged = () => {
    if (typeof onMachinesChanged === 'function') onMachinesChanged(listMachines());
  };

  function shiftAssemblyToAnchor(assemblyIn, anchorPos) {
    const norm = normalizeWorkshopAssembly(assemblyIn);
    // Compute assembly lowest Y so its bottom rests cleanly right on planetary terrain!
    let minY = Infinity;
    for (const p of norm.parts) {
      const halfY = Math.max(0.02, p.scale?.[1] || 0.14);
      const bot = p.pos[1] - halfY;
      if (bot < minY) minY = bot;
    }
    const baseOffsetY = Number.isFinite(minY) ? -minY : 0;
    const ax = Number(anchorPos?.[0]) || 0;
    const ay = Number(anchorPos?.[1]) || 0;
    const az = Number(anchorPos?.[2]) || 0;
    return {
      ...norm,
      parts: norm.parts.map((p) => ({
        ...p,
        pos: [
          ax + p.pos[0],
          ay + p.pos[1] + baseOffsetY + 0.04,
          az + p.pos[2]
        ]
      }))
    };
  }

  function deployMachine(assemblyIn, {
    id = null,
    systemKey = 'sol',
    bodyId = 'earth',
    anchorPos = [0, 0, 0],
    ownerPeerId = null,
    leaseEpoch = 1,
    broadcast = true,
    surfaceEnv = null
  } = {}) {
    if (disposed || !device) return null;
    const cleanOrig = normalizeWorkshopAssembly(assemblyIn);
    if (cleanOrig.parts.length === 0) return null;

    const machId = id || `mach-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    // Evict oldest machine if exceeding MAX_DEPLOYED_WORKSHOP_MACHINES
    if (!machines.has(machId) && machines.size >= MAX_DEPLOYED_WORKSHOP_MACHINES) {
      const oldestKey = machines.keys().next().value;
      removeMachine(oldestKey, { broadcast: true });
    }
    if (machines.has(machId)) {
      const prev = machines.get(machId);
      try { prev.session?.dispose?.(); } catch {}
      machines.delete(machId);
    }

    const shifted = shiftAssemblyToAnchor(cleanOrig, anchorPos);
    const session = createWorkshopMultiphysicsSessionWebGpu(device, shifted, {
      gridDims: [20, 16, 20],
      substepsPerFrame: 4,
      ppfIterations: 10,
      label: `ulg-uv-${machId}`
    });

    if (surfaceEnv) {
      const g = Math.max(0, Number(surfaceEnv.gravityMS2) || 9.81);
      const n = Array.isArray(surfaceEnv.groundNormal) ? surfaceEnv.groundNormal : [0, 1, 0];
      const floorD = anchorPos[0] * n[0] + anchorPos[1] * n[1] + anchorPos[2] * n[2];
      session.setEnvironment({
        gravityVec: [0, -g, 0],
        floorPlaneNormal: n,
        floorPlaneD: floorD,
        ambientTempK: Number(surfaceEnv.surfaceTempK) || 288,
        ambientPressurePa: Number(surfaceEnv.pressurePa) ?? 101325,
        rhoAtmKgM3: Number(surfaceEnv.rhoAtmKgM3) ?? 1.225,
        windVecMS: Array.isArray(surfaceEnv.windVecMS) ? surfaceEnv.windVecMS : [0, 0, 0],
        windDragCoeff: 0.85
      });
    }

    const selfId = multiplayer?.getStatus?.()?.selfId || 'local';
    const owner = ownerPeerId || selfId;
    const renderSubs = buildCompiledRenderSubMeshes(session.compiled);
    const initialTel = session.getTelemetry();

    const rec = {
      id: machId,
      name: cleanOrig.name || 'Workshop Machine',
      assembly: cleanOrig,
      systemKey: String(systemKey || 'sol'),
      bodyId: String(bodyId || 'earth'),
      anchorPos: [Number(anchorPos[0]) || 0, Number(anchorPos[1]) || 0, Number(anchorPos[2]) || 0],
      ownerPeerId: owner,
      leaseEpoch,
      session,
      renderSubs,
      lastTelemetry: initialTel,
      remoteBodyPoses: null,
      simSteps: 0
    };
    machines.set(machId, rec);

    if (broadcast && multiplayer?.isConnected) {
      multiplayer.broadcastMachineSpawn({
        id: rec.id,
        name: rec.name,
        assembly: rec.assembly,
        systemKey: rec.systemKey,
        bodyId: rec.bodyId,
        anchorPos: rec.anchorPos,
        ownerPeerId: owner,
        leaseEpoch
      });
    }
    notifyChanged();
    return rec;
  }

  function removeMachine(machId, { broadcast = true } = {}) {
    const rec = machines.get(machId);
    if (!rec) return false;
    try { rec.session?.dispose?.(); } catch {}
    machines.delete(machId);
    if (broadcast && multiplayer?.isConnected) {
      multiplayer.broadcastMachineRemove(machId);
    }
    notifyChanged();
    return true;
  }

  function claimMachine(machId) {
    const rec = machines.get(machId);
    if (!rec) return false;
    const selfId = multiplayer?.getStatus?.()?.selfId || 'local';
    const nextEpoch = (rec.leaseEpoch || 1) + 1;
    if (multiplayer?.isConnected) {
      const res = multiplayer.claimMachineLease(machId, { force: true, leaseEpoch: nextEpoch });
      if (!res.claimed) return false;
    }
    // Sync latest remote body poses into local GPU session before taking over authority!
    if (Array.isArray(rec.remoteBodyPoses)) {
      for (let bi = 0; bi < rec.remoteBodyPoses.length; bi += 1) {
        const bp = rec.remoteBodyPoses[bi];
        if (bp?.pos && bp?.quat) {
          rec.session.setBodyPose(bi, bp.pos, bp.quat, bp.vel || null, bp.omega || null);
        }
      }
    }
    rec.ownerPeerId = selfId;
    rec.leaseEpoch = nextEpoch;
    rec.remoteBodyPoses = null;
    notifyChanged();
    return true;
  }

  function applyRemoteMachineState(machId, bodyPoses, fromPeerId, leaseEpoch = 1) {
    const rec = machines.get(machId);
    if (!rec) return;
    const selfId = multiplayer?.getStatus?.()?.selfId || 'local';
    if (rec.ownerPeerId === selfId && leaseEpoch <= (rec.leaseEpoch || 1)) return;
    rec.ownerPeerId = fromPeerId || rec.ownerPeerId;
    rec.leaseEpoch = Math.max(rec.leaseEpoch || 1, leaseEpoch);
    rec.remoteBodyPoses = bodyPoses;
  }

  function handleRemoteClaim(machId, newOwnerPeerId, leaseEpoch = 1) {
    const rec = machines.get(machId);
    if (!rec) return;
    if (leaseEpoch >= (rec.leaseEpoch || 1)) {
      rec.ownerPeerId = newOwnerPeerId;
      rec.leaseEpoch = leaseEpoch;
      notifyChanged();
    }
  }

  function rebroadcastAllOwnedMachines() {
    if (!multiplayer?.isConnected) return;
    const selfId = multiplayer.getStatus().selfId;
    for (const rec of machines.values()) {
      if (rec.ownerPeerId === selfId) {
        multiplayer.broadcastMachineSpawn({
          id: rec.id,
          name: rec.name,
          assembly: rec.assembly,
          systemKey: rec.systemKey,
          bodyId: rec.bodyId,
          anchorPos: rec.anchorPos,
          ownerPeerId: rec.ownerPeerId,
          leaseEpoch: rec.leaseEpoch
        });
      }
    }
  }

  /**
   * Step all locally leased machines on the active planet surface using ULG's real GPU multiphysics
   * solver coupled strictly from first principles to local planetary gravity, deformed terrain,
   * ambient temperature/pressure, 3D CFD wind, UFO tractor beam, and EM laser heating!
   */
  function stepSurfaceMachines(dtSec, {
    systemKey = 'sol',
    bodyId = 'earth',
    surfaceSession = null,
    climate = null,
    tractorTarget = null,
    laserHitPos = null,
    laserPowerW = 0
  } = {}) {
    if (disposed || stepping || !surfaceSession) return;
    const selfId = multiplayer?.getStatus?.()?.selfId || 'local';
    const mpConnected = Boolean(multiplayer?.isConnected);
    const activeList = [];
    for (const rec of machines.values()) {
      if (rec.systemKey !== systemKey || rec.bodyId !== bodyId) continue;
      const isLocalOwner = !mpConnected || rec.ownerPeerId === selfId;
      if (isLocalOwner) activeList.push(rec);
    }
    if (activeList.length === 0) return;

    stepTick += 1;
    const doRead = (stepTick % 2) === 0;
    const env = surfaceSession.env || {};
    const gravityMS2 = Math.max(0, Number(env.gravityMS2) || 9.81);
    const pressurePa = Math.max(0, Number(env.pressurePa) ?? 101325);
    const rhoAtm = Math.max(0, Number(env.rhoAtmKgM3) ?? 1.225);
    const tempK = Number(climate?.surfaceTempK ?? env.surfaceTempK ?? 288);
    const cfdTel = surfaceSession.getTelemetry?.()?.cfd || surfaceSession.lastCfdTelemetry || null;
    const windVec = Array.isArray(cfdTel?.craftWindMS) ? cfdTel.craftWindMS : [0, 0, 0];

    stepping = true;
    (async () => {
      try {
        for (const rec of activeList) {
          if (disposed || !machines.has(rec.id)) continue;
          // Evaluate live terrain height & normal directly under the machine's dynamic COM
          const bodies = rec.lastTelemetry?.bodies || [];
          let cx = rec.anchorPos[0], cz = rec.anchorPos[2];
          if (bodies.length > 0) {
            let sx = 0, sz = 0, cnt = 0;
            for (const b of bodies) {
              if (b.intactFrac >= 0.05) { sx += b.pos[0]; sz += b.pos[2]; cnt += 1; }
            }
            if (cnt > 0) { cx = sx / cnt; cz = sz / cnt; }
          }
          const groundY = typeof surfaceSession.evaluateGroundHeight === 'function'
            ? surfaceSession.evaluateGroundHeight(cx, cz)
            : rec.anchorPos[1];
          const nFloor = typeof surfaceSession.evaluateGroundNormal === 'function'
            ? surfaceSession.evaluateGroundNormal(cx, cz)
            : [0, 1, 0];
          const floorPlaneD = cx * nFloor[0] + groundY * nFloor[1] + cz * nFloor[2];

          rec.session.setEnvironment({
            gravityVec: [0, -gravityMS2, 0],
            floorPlaneNormal: nFloor,
            floorPlaneD,
            ambientTempK: tempK,
            ambientPressurePa: pressurePa,
            rhoAtmKgM3: rhoAtm,
            windVecMS: windVec,
            windDragCoeff: 0.85,
            floorMuScale: 1.0
          });

          // First-principles UFO Tractor Beam or EM Laser thermal coupling (area mode = -2)
          if (tractorTarget) {
            const dT = Math.hypot(cx - tractorTarget[0], cz - tractorTarget[2]);
            if (dT < 16.0) {
              rec.session.setInteraction({
                mode: 1,
                bodyIdx: -2,
                pos: [tractorTarget[0], tractorTarget[1], tractorTarget[2]],
                strength: 45,
                radius: 8.0
              });
            } else {
              rec.session.setInteraction(null);
            }
          } else if (laserHitPos && laserPowerW > 1e3) {
            const dL = Math.hypot(cx - laserHitPos[0], cz - laserHitPos[2]);
            if (dL < 12.0) {
              rec.session.setInteraction({
                mode: 2,
                bodyIdx: -2,
                pos: [laserHitPos[0], laserHitPos[1], laserHitPos[2]],
                strength: Math.min(4.0e7, laserPowerW * 1e-4),
                radius: 4.5
              });
            } else {
              rec.session.setInteraction(null);
            }
          } else {
            rec.session.setInteraction(null);
          }

          const tel = await rec.session.step(Math.min(0.02, Math.max(0.004, dtSec)), { readTelemetry: doRead });
          rec.simSteps += 1;
          if (tel && doRead) {
            rec.lastTelemetry = tel;
            if (mpConnected && (stepTick % 4 === 0)) {
              multiplayer.renewMachineLease(rec.id);
              const compactPoses = (tel.bodies || []).map((b) => ({
                pos: b.pos,
                quat: b.quat,
                vel: b.vel,
                omega: b.omega,
                tempK: b.tempK,
                intactFrac: b.intactFrac
              }));
              multiplayer.broadcastMachineState(rec.id, compactPoses, rec.leaseEpoch);
            }
          }
        }
      } catch (err) {
        console.warn('[ulg-deployed-machine-step]', err?.message || err);
      } finally {
        stepping = false;
      }
    })();
  }

  /**
   * Build 48-byte `SURFACE_MESH_WGSL` PBR + TinyPlanet-curved GPU vertex buffer for all
   * deployed Workshop machines on the active planet surface!
   */
  function buildSurfaceRenderBuffer({
    systemKey = 'sol',
    bodyId = 'earth',
    focusPos = [0, 0, 0],
    curvInv2R = 0.0
  } = {}) {
    if (disposed) return { buffer: null, vertCount: 0 };
    const fx = focusPos[0] || 0;
    const fz = focusPos[2] || 0;

    let totalTris = 0;
    const activeRecs = [];
    for (const rec of machines.values()) {
      if (rec.systemKey !== systemKey || rec.bodyId !== bodyId) continue;
      activeRecs.push(rec);
      for (const rs of rec.renderSubs) totalTris += rs.tris.length;
    }
    if (totalTris === 0) {
      lastVertCount = 0;
      return { buffer: null, vertCount: 0 };
    }

    const floats = new Float32Array(totalTris * 3 * 12);
    let o = 0;

    for (const rec of activeRecs) {
      const bodyStates = Array.isArray(rec.remoteBodyPoses) && rec.remoteBodyPoses.length > 0
        ? rec.remoteBodyPoses
        : (rec.lastTelemetry?.bodies || []);

      for (const rs of rec.renderSubs) {
        const bSt = bodyStates[rs.bodyIdx];
        if (!bSt || (bSt.intactFrac !== undefined && bSt.intactFrac < 0.05)) continue;
        const bPos = bSt.pos || rec.anchorPos;
        const bQuat = bSt.quat || [0, 0, 0, 1];
        const subOffW = quatRotateVec(bQuat, rs.localPos);
        const wpSub = [bPos[0] + subOffW[0], bPos[1] + subOffW[1], bPos[2] + subOffW[2]];
        const wqSub = quatNorm(quatMul(bQuat, rs.localQuat));

        // Thermal blackbody glow when heated by EM/combustion/fission/laser!
        const tempK = Number(bSt.tempK) || 300;
        const heatFrac = Math.max(0, Math.min(1, (tempK - 750) / Math.max(400, rs.tMelt - 600)));
        const r = Math.min(1.0, rs.rgb[0] * (1 - heatFrac * 0.4) + heatFrac * 1.0);
        const g = Math.min(1.0, rs.rgb[1] * (1 - heatFrac * 0.6) + heatFrac * 0.42);
        const bl = Math.min(1.0, rs.rgb[2] * (1 - heatFrac * 0.8) + heatFrac * 0.08);
        const emiss = heatFrac > 0.02 ? heatFrac * 2.5 : 0.0;

        for (let t = 0; t < rs.tris.length; t += 1) {
          const tr = rs.tris[t];
          const wn = quatRotateVec(wqSub, tr.nf);
          for (const lp of [tr.p0, tr.p1, tr.p2]) {
            const rp = quatRotateVec(wqSub, lp);
            const wx = wpSub[0] + rp[0];
            const wy = wpSub[1] + rp[1];
            const wz = wpSub[2] + rp[2];
            const dx = wx - fx;
            const dz = wz - fz;
            const yCurv = wy - (dx * dx + dz * dz) * curvInv2R;
            floats[o + 0] = wx;
            floats[o + 1] = yCurv;
            floats[o + 2] = wz;
            floats[o + 3] = wy;
            floats[o + 4] = wn[0];
            floats[o + 5] = wn[1];
            floats[o + 6] = wn[2];
            floats[o + 7] = 4.0; // tag=4 -> Cook-Torrance PBR metal/dielectric vehicle solid
            floats[o + 8] = r;
            floats[o + 9] = g;
            floats[o + 10] = bl;
            floats[o + 11] = emiss;
            o += 12;
          }
        }
      }
    }

    const vertCount = Math.floor(o / 12);
    lastVertCount = vertCount;
    if (vertCount === 0) return { buffer: null, vertCount: 0 };

    const byteLen = vertCount * 48;
    if (!vertBuf || vertBufCapBytes < byteLen) {
      try { vertBuf?.destroy(); } catch {}
      vertBufCapBytes = Math.max(4096, Math.ceil(byteLen / 4096) * 4096 * 2);
      vertBuf = device.createBuffer({
        label: 'ulg-uv-deployed-machines-vb',
        size: vertBufCapBytes,
        usage: GPU_BUFFER_USAGE.VERTEX | GPU_BUFFER_USAGE.COPY_DST
      });
    }
    device.queue.writeBuffer(vertBuf, 0, floats.buffer, 0, byteLen);
    return { buffer: vertBuf, vertCount };
  }

  function listMachines() {
    const out = [];
    for (const rec of machines.values()) {
      out.push({
        id: rec.id,
        name: rec.name,
        systemKey: rec.systemKey,
        bodyId: rec.bodyId,
        anchorPos: [...rec.anchorPos],
        ownerPeerId: rec.ownerPeerId,
        leaseEpoch: rec.leaseEpoch,
        bodyCount: rec.session.compiled.bodyCount,
        simSteps: rec.simSteps,
        bodies: rec.lastTelemetry?.bodies || []
      });
    }
    return out;
  }

  function getMachineAssembly(machId) {
    return machines.get(machId)?.assembly || null;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const rec of machines.values()) {
      try { rec.session?.dispose?.(); } catch {}
    }
    machines.clear();
    try { vertBuf?.destroy(); } catch {}
    vertBuf = null;
  }

  return {
    deployMachine,
    removeMachine,
    claimMachine,
    applyRemoteMachineState,
    handleRemoteClaim,
    rebroadcastAllOwnedMachines,
    stepSurfaceMachines,
    buildSurfaceRenderBuffer,
    listMachines,
    getMachineAssembly,
    get count() { return machines.size; },
    get lastVertCount() { return lastVertCount; },
    dispose
  };
}
