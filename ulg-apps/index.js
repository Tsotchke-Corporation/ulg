/**
 * @file index.js
 * @brief Unified Application Vertical Registry (`ulg-apps/`).
 *
 * Registers all 5 cleanly separated vertical applications:
 *   1. `quantum-chip-lab` — Quantum Materials & Hardware Co-Design Workbench
 *   2. `workshop`         — Fabrication (forging, quenching, casting, machining)
 *   3. `elements-lab`     — Periodic-Table Microphysics, Dirac-KS & Helmholtz EOS
 *   4. `nuclear-tokamak`  — Fusion Plasma DEC-MHD & 4-Group Neutronics
 *   5. `universes-astro`  — Multi-Scale Orbital & 1 AU + 1 mm `sf64` Astrophysics
 *
 * Architectural invariant: EVERY vertical app imports ONLY `ulg-core` and
 * `ulg-view` with ZERO imports from `src/runtime/sph/`, `src/visualization/`,
 * or `three`.
 */

import {
  QUANTUM_CHIP_LAB_MANIFEST,
  createQuantumChipLabApp,
} from './quantum-chip-lab/index.js';
import {
  WORKSHOP_APP_MANIFEST,
  createWorkshopApp,
} from './workshop/index.js';
import {
  ELEMENTS_LAB_MANIFEST,
  createElementsLabApp,
} from './elements-lab/index.js';
import {
  NUCLEAR_TOKAMAK_MANIFEST,
  createNuclearTokamakApp,
} from './nuclear-tokamak/index.js';
import {
  UNIVERSES_ASTRO_MANIFEST,
  createUniversesAstroApp,
} from './universes-astro/index.js';

export const ULG_APP_REGISTRY = Object.freeze({
  'quantum-chip-lab': Object.freeze({
    manifest: QUANTUM_CHIP_LAB_MANIFEST,
    create: createQuantumChipLabApp,
  }),
  workshop: Object.freeze({
    manifest: WORKSHOP_APP_MANIFEST,
    create: createWorkshopApp,
  }),
  'elements-lab': Object.freeze({
    manifest: ELEMENTS_LAB_MANIFEST,
    create: createElementsLabApp,
  }),
  'nuclear-tokamak': Object.freeze({
    manifest: NUCLEAR_TOKAMAK_MANIFEST,
    create: createNuclearTokamakApp,
  }),
  'universes-astro': Object.freeze({
    manifest: UNIVERSES_ASTRO_MANIFEST,
    create: createUniversesAstroApp,
  }),
});

export function listAppManifests() {
  return Object.freeze(
    Object.values(ULG_APP_REGISTRY).map((entry) => entry.manifest)
  );
}

export function getAppDescriptor(appId) {
  if (typeof appId !== 'string' || !Object.hasOwn(ULG_APP_REGISTRY, appId)) {
    throw new RangeError(`[ulg-apps] Unknown application vertical '${appId}'`);
  }
  return ULG_APP_REGISTRY[appId];
}

export function createAppById(appId, ...args) {
  return getAppDescriptor(appId).create(...args);
}

export function verifyRegistryManifestInvariants() {
  const manifests = listAppManifests();
  const ids = manifests.map((m) => m.id);
  const expected = [
    'quantum-chip-lab',
    'workshop',
    'elements-lab',
    'nuclear-tokamak',
    'universes-astro',
  ];
  const errors = [];
  for (const reqId of expected) {
    if (!ids.includes(reqId)) errors.push(`Missing vertical app '${reqId}'`);
  }
  for (const m of manifests) {
    if (m.zeroLegacySphImports !== true) {
      errors.push(`App '${m.id}' must declare zeroLegacySphImports === true`);
    }
    if (!Array.isArray(m.coreDependencies) || m.coreDependencies.length === 0) {
      errors.push(`App '${m.id}' missing ulg-core dependency manifest`);
    }
    if (!Array.isArray(m.viewDependencies) || m.viewDependencies.length === 0) {
      errors.push(`App '${m.id}' missing ulg-view dependency manifest`);
    }
    for (const dep of [...m.coreDependencies, ...m.viewDependencies]) {
      if (dep.includes('src/runtime/sph') || dep.includes('src/visualization')) {
        errors.push(`App '${m.id}' declares forbidden legacy dependency '${dep}'`);
      }
    }
  }
  return Object.freeze({
    valid: errors.length === 0,
    appCount: manifests.length,
    ids: Object.freeze(ids),
    errors: Object.freeze(errors),
  });
}

export {
  QUANTUM_CHIP_LAB_MANIFEST,
  WORKSHOP_APP_MANIFEST,
  ELEMENTS_LAB_MANIFEST,
  NUCLEAR_TOKAMAK_MANIFEST,
  UNIVERSES_ASTRO_MANIFEST,
  createQuantumChipLabApp,
  createWorkshopApp,
  createElementsLabApp,
  createNuclearTokamakApp,
  createUniversesAstroApp,
};
