import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createReferenceMaterialClosures } from '../src/runtime/material/materialClosures.js';
import { specificInternalEnergyJPerKg } from '../src/runtime/material/thermoState.js';
import { createPhaseAwareEos } from '../src/runtime/sph/multiMaterialEos.js';

const closures = createReferenceMaterialClosures();
const materialProperties = { fe: closures.fe.properties, h2o: closures.h2o.properties };
const eos = createPhaseAwareEos(materialProperties);

// Energies that place a particle squarely in a given phase.
const liquidWaterU = specificInternalEnergyJPerKg(materialProperties.h2o, 300); // 27 C liquid
const steamU = specificInternalEnergyJPerKg(materialProperties.h2o, 450); // > boiling -> gas
const moltenIronU = specificInternalEnergyJPerKg(materialProperties.fe, 1850); // liquid iron

test('condensed water at its rest density carries ~zero pressure (incompressible reference)', () => {
  const p = eos({ density: 1000, specificInternalEnergyJPerKg: liquidWaterU, particle: { material: 'h2o' } });
  assert.ok(Math.abs(p.pressurePa) < 1e3); // rho == rho0 -> p ~ 0
  assert.ok(p.soundSpeedMPerS > 0);
});

test('compressing condensed water raises pressure steeply (Tait)', () => {
  const p = eos({ density: 1050, specificInternalEnergyJPerKg: liquidWaterU, particle: { material: 'h2o' } });
  assert.ok(p.pressurePa > 1e6); // 5% compression -> strong restoring pressure
});

test('expanded condensed water cavitates at zero gauge pressure (no artificial tensile cohesion)', () => {
  const p = eos({ density: 900, specificInternalEnergyJPerKg: liquidWaterU, particle: { material: 'h2o' } });
  assert.equal(p.pressurePa, 0);
  assert.ok(Number.isFinite(p.pressurePa));
  assert.ok(p.soundSpeedMPerS > 0);
});

test('molten iron is pinned near its liquid rest density, not puffed up like a gas', () => {
  const atRest = eos({ density: 7000, specificInternalEnergyJPerKg: moltenIronU, particle: { material: 'fe' } });
  assert.ok(Math.abs(atRest.pressurePa) < 1e3); // huge internal energy does NOT create gas-like pressure
});

test('just-vaporized (liquid-packed) steam carries a bounded positive pressure that drives expansion', () => {
  const packed = eos({ density: 1000, specificInternalEnergyJPerKg: steamU, particle: { material: 'h2o' } });
  // rho >> rho0_gas -> expansion drive, but capped near the rest density so a
  // condensed-packed vapor particle pushes at saturation scale instead of
  // c^2*(rho_liquid - rho0) (which detonated particles at the CFL clamp).
  assert.ok(packed.pressurePa > 1e4);
  assert.ok(packed.pressurePa < 1e7);
  // Once expanded to near the gas rest density, the drive vanishes.
  const expanded = eos({ density: 0.804, specificInternalEnergyJPerKg: steamU, particle: { material: 'h2o' } });
  assert.ok(expanded.pressurePa < 1e3);
  assert.ok(packed.pressurePa > expanded.pressurePa);
});

test('vaporization-plateau partial pressure scales as soundSpeedScale^2 to preserve P_vap/K invariance', () => {
  // Midpoint on water's boiling plateau (50% liquid, 50% steam -> stablePhase 'liquid', gasFraction ~ 0.5)
  const uBoilingMid = specificInternalEnergyJPerKg(materialProperties.h2o, 373.15)
    + 0.45 * materialProperties.h2o.transitions.find((t) => t.from === 'liquid' && t.to === 'gas').latentHeatJPerKg;
  const unscaled = eos({ density: 1000, specificInternalEnergyJPerKg: uBoilingMid, particle: { material: 'h2o' } });
  const scaledEos = createPhaseAwareEos(materialProperties, { soundSpeedScale: 0.1 });
  const scaled = scaledEos({ density: 1000, specificInternalEnergyJPerKg: uBoilingMid, particle: { material: 'h2o' } });
  assert.ok(unscaled.pressurePa > 1e4 && unscaled.pressurePa < 101325, `expected unscaled saturation push, got ${unscaled.pressurePa}`);
  const ratio = scaled.pressurePa / unscaled.pressurePa;
  assert.ok(Math.abs(ratio - 0.01) < 1e-6, `expected exact scale^2 = 0.01 pressure ratio, got ${ratio}`);

  // Continuity across K = 0 vs K = 1e-3 under cflMaxSoundSpeedMPerS > 0, plus finite non-negative guards for degenerate inputs
  const mpK0 = { h2o: structuredClone(materialProperties.h2o) };
  mpK0.h2o.phases[1].bulkModulusPa = 0;
  const mpK1 = { h2o: structuredClone(materialProperties.h2o) };
  mpK1.h2o.phases[1].bulkModulusPa = 1e-3;
  const pK0 = createPhaseAwareEos(mpK0, { cflMaxSoundSpeedMPerS: 20 })({ density: 1000, specificInternalEnergyJPerKg: uBoilingMid, particle: { material: 'h2o' } });
  const pK1 = createPhaseAwareEos(mpK1, { cflMaxSoundSpeedMPerS: 20 })({ density: 1000, specificInternalEnergyJPerKg: uBoilingMid, particle: { material: 'h2o' } });
  assert.ok(Math.abs(pK1.pressurePa - pK0.pressurePa) < 1e-3, `K=0 vs K=1e-3 pressure must be continuous (${pK0.pressurePa} vs ${pK1.pressurePa})`);

  for (const [opts, density] of [
    [{ soundSpeedScale: -0.1 }, 1000],
    [{ soundSpeedScale: Number.NaN }, 1000],
    [{ soundSpeedScale: 0 }, 1e60],
    [{ soundSpeedScale: Number.NaN }, 1e60],
    [{ soundSpeedScale: 0.1 }, 1e60],
    [{ soundSpeedScale: 0.1 }, 0],
    [{ soundSpeedScale: 0.1 }, -500]
  ]) {
    const out = createPhaseAwareEos(materialProperties, opts)({ density, specificInternalEnergyJPerKg: uBoilingMid, particle: { material: 'h2o' } });
    assert.ok(Number.isFinite(out.pressurePa) && out.pressurePa >= 0, `degenerate EOS pressure invalid: ${JSON.stringify(out)}`);
    assert.ok(Number.isFinite(out.soundSpeedMPerS) && out.soundSpeedMPerS >= 0, `degenerate EOS sound speed invalid: ${JSON.stringify(out)}`);
  }
});
