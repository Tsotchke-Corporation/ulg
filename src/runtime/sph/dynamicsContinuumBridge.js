// Canonical Bidirectional Material Dynamics <-> Continuum Studio Bridge
// (`src/runtime/sph/dynamicsContinuumBridge.js`).
//
// Translates live multi-material scenes seamlessly between:
//   - ULG Material Dynamics (`dynamics.html`: SE(3) DLM Rigid + Articulated Joints + Localized WCSPH)
//   - ULG Continuum Studio (`index.html`: 3-level Schroeder Spatial `air3` + MLS-MPM + Law-IR + 2^-149 Ledgers)
// via shareable URL state, `BroadcastChannel`, and ExoWebTUI `exoBridge.openSiblingLab`.

import {
  buildBlankCustomConfig,
  serializeStagedConfigToUrlSearchParams
} from '../../visualization/ulgSimStudioModel.js';
import { resolveDynamicsMaterial } from './materialDynamicsBank.js';

export const ULG_DYNAMICS_CONTINUUM_BRIDGE_SCHEMA =
  'peercompute.ulg.dynamics-continuum-bridge.v1';
export const ULG_DYNAMICS_CONTINUUM_CHANNEL = 'ulg-dynamics-continuum-bridge-v1';

function canonicalStudioMaterialKey(rawKey) {
  const s = String(rawKey || 'Fe').trim();
  if (!s) return 'Fe';
  const low = s.toLowerCase();
  if (low === 'h2o' || low === 'water' || low === 'ice') return 'h2o';
  if (low === 'fe' || low === 'iron') return 'fe';
  if (low === 'na' || low === 'sodium') return 'Na';
  if (low === 'cs' || low === 'cesium') return 'Cs';
  if (low === 'f' || low === 'f2' || low === 'fluorine') return 'F';
  return s;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Translate a live ULG Material Dynamics Toychest configuration into a valid,
 * non-overlapping, 3-level First-Class Air (`air3`) ULG Continuum Studio URL!
 */
export function buildContinuumStudioUrlFromDynamics(dynamicsState = {}, {
  basePath = './index.html',
  theme = null
} = {}) {
  const matsRaw = Array.isArray(dynamicsState.materials) && dynamicsState.materials.length > 0
    ? dynamicsState.materials
    : [dynamicsState.selectedMaterial || 'Fe', 'H2O'];
  const dropKeyRaw = matsRaw[0] || 'Fe';
  const baseKeyRaw = dynamicsState.waterBath ? 'H2O' : (matsRaw[1] || matsRaw[0] || 'H2O');

  const dropMat = resolveDynamicsMaterial(dropKeyRaw);
  const baseMat = resolveDynamicsMaterial(baseKeyRaw);

  const floorT = clamp(Number(dynamicsState.floorTempK) || 293.15, 100, 2200);
  const ceilT = clamp(Number(dynamicsState.ceilingTempK) || 220, 100, 1200);
  const dropTempK = clamp(
    Number(dynamicsState.dropTempK)
      || (floorT > dropMat.meltTempK ? Math.min(2200, dropMat.meltTempK + 80) : Math.max(240, Math.min(2000, Number(dynamicsState.sphereTempK) || 293.15))),
    120,
    2200
  );
  const baseTempK = clamp(
    Number(dynamicsState.baseTempK)
      || (dynamicsState.waterBath ? 293.15 : Math.min(baseMat.meltTempK * 0.9, 293.15)),
    120,
    2000
  );

  const cfg = buildBlankCustomConfig();
  cfg.presetId = 'custom';
  cfg.basePresetId = null;
  cfg.boxDimensionsM = [2, 2, 2];
  cfg.wallModel = 'infinite-fixed-temperature-reservoir';
  cfg.walls = {
    xMin: 293.15,
    xMax: 293.15,
    yMin: floorT,
    yMax: ceilT,
    zMin: 293.15,
    zMax: 293.15
  };
  cfg.environment = {
    mode: 'air',
    temperatureK: 293.15,
    pressurePa: 101325,
    humidityPercent: 50,
    nucleiPerCm3: 5000,
    twoLevelAir: false,
    airHierarchyLevels: 3
  };
  cfg.laws = {
    gravity: Number(dynamicsState.gravityY ?? -9.81) !== 0,
    thermal: true,
    reactions: Number(dynamicsState.reactionGain ?? 0) > 0 || Boolean(dynamicsState.waterBathChemical),
    viscosity: true,
    surfaceTension: false,
    rigidSolids: true,
    cohesiveFracture: true,
    multilevelSolids: true
  };
  cfg.bodies = [
    {
      id: 'base',
      domainId: 1,
      material: canonicalStudioMaterialKey(baseKeyRaw),
      centerM: [0, 0.32, 0],
      sizeM: [0.80, 0.64, 0.80],
      particlesPerEdge: [4, 4, 4],
      temperatureK: baseTempK,
      velocityMPerS: [0, 0, 0]
    },
    {
      id: 'drop',
      domainId: 2,
      material: canonicalStudioMaterialKey(dropKeyRaw),
      centerM: [0, 1.08, 0],
      sizeM: [0.48, 0.48, 0.48],
      particlesPerEdge: [3, 3, 3],
      temperatureK: dropTempK,
      velocityMPerS: [0, 0, 0]
    }
  ];

  const params = serializeStagedConfigToUrlSearchParams(cfg, { autoPlayWhenReady: true });
  params.set('studio', '1');
  params.set('from', 'dynamics');
  if (theme) params.set('theme', theme);
  return `${basePath}?${params.toString()}`;
}

/**
 * Translate a live ULG Continuum Studio `StagedConfig` into a ULG Material Dynamics
 * Toychest URL preserving materials, temperatures, water bath, reactions, and gravity!
 */
export function buildMaterialDynamicsUrlFromContinuum(stagedConfig = {}, {
  basePath = './dynamics.html',
  theme = null
} = {}) {
  const bodies = Array.isArray(stagedConfig.bodies) ? stagedConfig.bodies : [];
  const rawMats = [];
  const seen = new Set();
  let hasLiquidWater = false;

  for (const b of bodies) {
    const raw = String(b?.material || '').trim();
    if (!raw) continue;
    const mat = resolveDynamicsMaterial(raw);
    if (mat.key.toLowerCase() === 'h2o' && (Number(b.temperatureK) || 293.15) >= 273.15) {
      hasLiquidWater = true;
    }
    const low = mat.key.toLowerCase();
    if (!seen.has(low)) {
      seen.add(low);
      rawMats.push(mat.key);
    }
  }
  if (rawMats.length === 0) rawMats.push('Fe', 'H2O');

  const params = new URLSearchParams();
  params.set('preset', 'custom');
  params.set('mats', rawMats.slice(0, 6).join(','));
  params.set('count', '96');
  params.set('res', '2');

  const floorT = clamp(Number(stagedConfig.walls?.yMin) || 293.15, 100, 2200);
  const ceilT = clamp(Number(stagedConfig.walls?.yMax) || 180, 100, 800);
  const maxBodyT = bodies.reduce((mx, b) => Math.max(mx, Number(b?.temperatureK) || 293.15), 293.15);

  params.set('floorT', String(Math.round(floorT)));
  params.set('ceilT', String(Math.round(ceilT)));
  if (maxBodyT > 420) {
    params.set('sphereT', String(Math.round(clamp(maxBodyT, 100, 2200))));
  }
  if (hasLiquidWater) {
    params.set('bath', '1');
    params.set('bathDepth', '10');
    params.set('bathThermo', '1');
  }
  if (stagedConfig.laws?.reactions) {
    params.set('rxn', '1.8');
    if (hasLiquidWater) params.set('bathChem', '1');
  }
  if (stagedConfig.laws?.gravity === false) {
    params.set('grav', '0');
  }
  params.set('from', 'studio');
  if (theme) params.set('theme', theme);
  return `${basePath}?${params.toString()}`;
}

export function openContinuumStudioFromDynamics(dynamicsState, exoBridge = null) {
  const theme = typeof document !== 'undefined' && document.documentElement?.dataset?.ulgThemeMode === 'light'
    ? 'paper'
    : null;
  const url = buildContinuumStudioUrlFromDynamics(dynamicsState, { theme });
  const qs = url.includes('?') ? url.slice(url.indexOf('?')) : '';
  if (typeof BroadcastChannel === 'function') {
    try {
      const bc = new BroadcastChannel(ULG_DYNAMICS_CONTINUUM_CHANNEL);
      bc.postMessage({ type: 'handoff-to-studio', url, dynamicsState });
      bc.close();
    } catch {}
  }
  if (exoBridge?.isEmbedded && typeof exoBridge.openSiblingLab === 'function') {
    exoBridge.openSiblingLab('studio', qs);
    return url;
  }
  if (typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener');
  }
  return url;
}

export function openMaterialDynamicsFromContinuum(stagedConfig, exoBridge = null) {
  const theme = typeof document !== 'undefined' && document.documentElement?.dataset?.ulgThemeMode === 'light'
    ? 'paper'
    : null;
  const url = buildMaterialDynamicsUrlFromContinuum(stagedConfig, { theme });
  const qs = url.includes('?') ? url.slice(url.indexOf('?')) : '';
  if (typeof BroadcastChannel === 'function') {
    try {
      const bc = new BroadcastChannel(ULG_DYNAMICS_CONTINUUM_CHANNEL);
      bc.postMessage({ type: 'handoff-to-dynamics', url, stagedConfig });
      bc.close();
    } catch {}
  }
  if (exoBridge?.isEmbedded && typeof exoBridge.openSiblingLab === 'function') {
    exoBridge.openSiblingLab('dynamics', qs);
    return url;
  }
  if (typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener');
  }
  return url;
}
