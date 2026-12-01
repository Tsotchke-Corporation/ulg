// Compatibility re-export forwarding legacy `ulgTokamakDemo.js` imports to
// ULG Nuclear Infrastructure (`src/demos/ulgNuclearInfrastructureDemo.js`).
export {
  NUCLEAR_FACILITIES,
  NUCLEAR_PRESETS,
  TOKAMAK_PRESETS,
  bootNuclearInfrastructureDemo,
  bootNuclearInfrastructureDemo as bootTokamakDemo
} from './ulgNuclearInfrastructureDemo.js';
