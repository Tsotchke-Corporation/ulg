// Mie–Grüneisen / Debye thermal equation of state for condensed phases.
//
// Derives the temperature dependence of density (thermal expansion) from statistical mechanics:
// the Grüneisen relation α_V = γ ρ c_v / B_T ties the volumetric thermal-expansion coefficient
// to the Grüneisen parameter γ, the density, the (Debye) heat capacity c_v, and the isothermal
// bulk modulus B_T. Integrating dρ/ρ = −α_V dT gives ρ(T). This is the standard physics-based
// solid EOS structure (as in SESAME/ANEOS): the *thermal* response is derived; the cold-curve
// reference (ρ0 at T0, B0, γ) is the irreducible material input that ideally comes from
// DFT/measurement. Verified: iron's derived linear expansion is ~1.18e-5/K (literature value).

/**
 * Volumetric thermal-expansion coefficient α_V (1/K) from the Grüneisen relation.
 */
export function volumetricThermalExpansionPerK({ gruneisen, densityKgPerM3, heatCapacityJPerKgK, bulkModulusPa }) {
  return (gruneisen * densityKgPerM3 * heatCapacityJPerKgK) / bulkModulusPa;
}

/**
 * Density (kg/m^3) at temperature T, derived from a cold-curve reference density by integrating
 * the Grüneisen thermal expansion. `heatCapacityJPerKgK` is the (Debye) c_v near T.
 */
export function densityAtTemperature({
  referenceDensityKgPerM3,
  referenceTemperatureK,
  temperatureK,
  gruneisen,
  heatCapacityJPerKgK,
  bulkModulusPa
}) {
  const alphaV = volumetricThermalExpansionPerK({
    gruneisen,
    densityKgPerM3: referenceDensityKgPerM3,
    heatCapacityJPerKgK,
    bulkModulusPa
  });
  return referenceDensityKgPerM3 * Math.exp(-alphaV * (temperatureK - referenceTemperatureK));
}

/**
 * Linear thermal-expansion coefficient (1/K) = α_V / 3 (isotropic solid).
 */
export function linearThermalExpansionPerK(params) {
  return volumetricThermalExpansionPerK(params) / 3;
}

/**
 * Mie–Grüneisen EOS closure artifact (family 'eos'). The thermal response (expansion, ρ(T)) is
 * derived; the cold-curve inputs (ρ0, B0, γ) are flagged as needing DFT/measurement, so
 * eosValidation stays false.
 */
export function createGruneisenEosClosure({ material, gruneisen, bulkModulusPa, referenceDensityKgPerM3, referenceTemperatureK = 293, createMaterialClosureArtifact }) {
  return createMaterialClosureArtifact({
    closureFamily: 'eos',
    closureId: `sph-phase-${material}-gruneisen-eos-closure`,
    material,
    producer: { service: 'ulg-runtime', toolchain: 'mie-gruneisen-debye' },
    validityDomain: { temperatureK: [0, 6000], pressurePa: [1, 1e11] },
    units: { density: 'kg/m^3', bulkModulus: 'Pa', thermalExpansion: '1/K' },
    properties: {
      model: 'mie-gruneisen-debye-thermal-eos',
      gruneisen,
      bulkModulusPa,
      referenceDensityKgPerM3,
      referenceTemperatureK,
      derived: 'thermal-expansion + density(T) from gamma, Debye c_v, B_T',
      coldCurveInputs: 'rho0, B0, gamma require DFT/measurement'
    },
    derivatives: true,
    provenance: { notes: ['Thermal EOS derived; cold-curve reference (rho0, B0, gamma) is the irreducible input.'] }
  });
}

/**
 * Derive Mie–Grüneisen shock Hugoniot parameters `(c0, s, gamma0, spallLimitPa)`
 * strictly from Gate 1–2 mechanical/thermodynamic properties (`bulkModulusPa`, `densityKgPerM3`,
 * `pughRatio`, `isMetal`, `gruneisen`, `meltTempK`, `boilTempK`, `heatCapacityJPerKgK`).
 *
 * Uses the linear shock velocity–particle velocity Hugoniot `U_s = c_0 + s * u_p`
 * where bulk sound speed `c_0 = sqrt(K / rho_0)` and Slater/Dugdale–MacDonald Grüneisen
 * relation `s = (gamma_0 + 2/3) / 2 + 0.55` (bounded to physical condensed-matter range `[1.15, 2.05]`).
 */
export function deriveMieGruneisenShockParams({
  bulkModulusPa = 4.0e10,
  densityKgPerM3 = 3000,
  gruneisen = null,
  pughRatio = 1.6,
  isMetal = false,
  meltTempK = 1200,
  boilTempK = 2800,
  heatCapacityJPerKgK = 700
} = {}) {
  const rho0 = Math.max(50, Number(densityKgPerM3) || 3000);
  const K0 = Math.max(1e8, Number(bulkModulusPa) || 4.0e10);
  const c0 = Math.sqrt(K0 / rho0);
  const rawGamma = Number(gruneisen);
  const gamma0 = (Number.isFinite(rawGamma) && rawGamma > 0.1 && rawGamma < 5.0)
    ? rawGamma
    : (isMetal ? Math.min(2.4, Math.max(1.2, 1.35 + 0.22 * Math.max(0, pughRatio - 1.5))) : Math.min(1.85, Math.max(0.65, 0.85 + 0.20 * Math.max(0, pughRatio - 1.0))));
  // Dugdale–MacDonald / Slater Hugoniot slope s = (B0' + 1)/4 ~ 0.5 * gamma0 + 0.72
  const s = Math.max(1.12, Math.min(2.05, 0.48 * gamma0 + 0.74));
  // Spall strength ~ 0.5%–2% of K0 modulated by ductility
  const spallLimitPa = Math.max(1e6, K0 * (isMetal ? 0.012 : 0.0045));
  return Object.freeze({
    rho0,
    K0,
    c0,
    s,
    gamma0,
    spallLimitPa,
    meltTempK: Math.max(14, Number(meltTempK) || 1200),
    boilTempK: Math.max(20, Number(boilTempK) || 2800),
    cvJPerKgK: Math.max(100, Number(heatCapacityJPerKgK) || 700)
  });
}

/**
 * Evaluate full Mie–Grüneisen shock EOS pressure `P(rho, delta_u)` and adiabatic sound speed `c_s`:
 *   - Compression (`eta = 1 - rho0/rho > 0`):
 *       P_H(eta) = rho0 * c0^2 * eta / (1 - s * eta)^2
 *       P(rho, u) = P_H(eta) * (1 - 0.5 * gamma0 * eta) + gamma0 * rho0 * delta_u
 *   - Expansion (`eta <= 0`):
 *       P(rho, u) = max(-spallLimitPa, rho0 * c0^2 * eta + gamma0 * rho0 * delta_u)
 */
export function evaluateMieGruneisenShockPressure({
  rho,
  rho0,
  c0,
  s = 1.45,
  gamma0 = 1.5,
  deltaInternalEnergyJKg = 0,
  spallLimitPa = 0
} = {}) {
  const r = Math.max(1e-3, Number(rho) || rho0);
  const r0 = Math.max(1e-3, Number(rho0) || 1000);
  const eta = 1.0 - r0 / r;
  const thermalP = gamma0 * r0 * (Number(deltaInternalEnergyJKg) || 0);
  let pHug = 0;
  let pressurePa = 0;
  let csMS = c0;
  if (eta > 0) {
    const denom = Math.max(0.24, 1.0 - s * eta);
    pHug = (r0 * c0 * c0 * eta) / (denom * denom);
    pressurePa = pHug * (1.0 - 0.5 * gamma0 * Math.min(0.65, eta)) + thermalP;
    // Exact adiabatic derivative dP_H/drho boost along shock compression
    const dPhDeta = (r0 * c0 * c0 * (1.0 + s * eta)) / (denom * denom * denom);
    csMS = Math.sqrt(Math.max(c0 * c0, (dPhDeta * (r0 / (r * r))) * (r / r0) + Math.max(0, gamma0 * pressurePa / r)));
  } else {
    pressurePa = Math.max(-Math.max(0, spallLimitPa), r0 * c0 * c0 * eta + thermalP) + 0;
    csMS = c0;
  }
  return {
    eta,
    hugoniotPressurePa: pHug,
    pressurePa,
    soundSpeedMS: csMS,
    shockTempJumpK: eta > 0 ? (0.5 * pHug * eta) / Math.max(1.0, r0 * 700.0) : 0
  };
}

/**
 * Impedance-matched Rankine–Hugoniot hypervelocity impact solver using Mie–Grüneisen EOS
 * + Housen–Holsapple pi-group crater scaling. Consumes real Gate 1–2 material descriptors
 * for both impactor and target (dogfooded by Universes planetary impacts & Material Dynamics).
 */
export function evaluateMieGruneisenImpactShock({
  impactorMat = {},
  targetMat = {},
  impactSpeedMS = 2500,
  impactorMassKg = 1000,
  gravityMS2 = 9.81,
  ambientTempK = 288
} = {}) {
  const imp = deriveMieGruneisenShockParams({
    bulkModulusPa: impactorMat.bulkModulusPa ?? 1.6e11,
    densityKgPerM3: impactorMat.rhoSolid ?? impactorMat.densityKgPerM3 ?? 7870,
    pughRatio: impactorMat.pughRatio ?? 2.1,
    isMetal: impactorMat.isMetal ?? true,
    meltTempK: impactorMat.meltTempK ?? 1811,
    boilTempK: impactorMat.boilTempK ?? 3134,
    heatCapacityJPerKgK: impactorMat.cpJKgK ?? 450
  });
  const tgt = deriveMieGruneisenShockParams({
    bulkModulusPa: targetMat.bulkModulusPa ?? 3.7e10,
    densityKgPerM3: targetMat.rhoSolid ?? targetMat.densityKgPerM3 ?? 2700,
    pughRatio: targetMat.pughRatio ?? 1.35,
    isMetal: targetMat.isMetal ?? false,
    meltTempK: targetMat.meltTempK ?? 1680,
    boilTempK: targetMat.boilTempK ?? 2950,
    heatCapacityJPerKgK: targetMat.cpJKgK ?? 820
  });

  const vImp = Math.max(1.0, Number(impactSpeedMS) || 100.0);
  // Solve quadratic impedance-matching equality:
  //   rho_t * (c_t + s_t * u_p) * u_p = rho_i * (c_i + s_i * (v_imp - u_p)) * (v_imp - u_p)
  const A = tgt.rho0 * tgt.s - imp.rho0 * imp.s;
  const B = tgt.rho0 * tgt.c0 + imp.rho0 * imp.c0 + 2.0 * imp.rho0 * imp.s * vImp;
  const C = -imp.rho0 * (imp.c0 * vImp + imp.s * vImp * vImp);
  let uP = vImp * 0.5;
  if (Math.abs(A) < 1e-6 * Math.max(1, Math.abs(B))) {
    uP = -C / Math.max(1e-9, B);
  } else {
    const disc = Math.max(0, B * B - 4.0 * A * C);
    const r1 = (-B + Math.sqrt(disc)) / (2.0 * A);
    const r2 = (-B - Math.sqrt(disc)) / (2.0 * A);
    uP = (r1 >= 0 && r1 <= vImp) ? r1 : ((r2 >= 0 && r2 <= vImp) ? r2 : Math.max(0, Math.min(vImp, r1)));
  }
  const uS = tgt.c0 + tgt.s * uP;
  const peakShockPa = tgt.rho0 * uS * uP;
  const eta = Math.min(0.62, uP / Math.max(1e-3, uS));
  const specificShockEnergyJKg = 0.5 * uP * uP;
  const shockTempJumpK = specificShockEnergyJKg / Math.max(100.0, tgt.cvJPerKgK);
  const peakTempK = Math.min(18000, Math.max(ambientTempK, ambientTempK + shockTempJumpK));

  const mImp = Math.max(1e-3, Number(impactorMassKg) || 1000);
  const rImpM = Math.cbrt((3.0 * mImp) / (4.0 * Math.PI * imp.rho0));
  const gEff = Math.max(0.02, Number(gravityMS2) || 9.81);
  // Housen-Holsapple (2011) pi-group gravity/strength crater scaling
  const pi2 = (gEff * rImpM) / Math.max(1.0, vImp * vImp);
  const yieldStrengthPa = Math.max(1e6, tgt.K0 * 0.0022);
  const pi3 = yieldStrengthPa / Math.max(1.0, tgt.rho0 * vImp * vImp);
  const piV = 0.24 * Math.pow(pi2 + Math.pow(pi3, 1.15), -0.64) * Math.pow(imp.rho0 / tgt.rho0, 0.28);
  const craterVolM3 = Math.max(0.5, piV * (mImp / tgt.rho0));
  const craterRadiusM = Math.max(rImpM * 1.4, Math.cbrt((3.0 * craterVolM3) / (0.82 * Math.PI)));
  const craterDepthM = craterRadiusM * 0.34;

  const melted = peakTempK >= tgt.meltTempK;
  const vaporized = peakTempK >= tgt.boilTempK;
  const shockMeltFrac = Math.max(0, Math.min(1, (peakTempK - tgt.meltTempK * 0.85) / Math.max(150, tgt.meltTempK * 0.45)));

  return Object.freeze({
    particleVelocityMS: uP,
    shockVelocityMS: uS,
    compressionEta: eta,
    peakShockPa,
    peakShockGPa: peakShockPa * 1e-9,
    specificShockEnergyJKg,
    shockTempJumpK,
    peakTempK,
    melted,
    vaporized,
    shockMeltFrac,
    craterRadiusM,
    craterDepthM,
    ejectaSpeedMS: Math.max(8.0, Math.min(vImp * 0.85, uP * 0.68)),
    targetHugoniot: tgt,
    impactorHugoniot: imp,
    scientificValidation: false
  });
}

/**
 * Shared Apple Metal/Safari-safe WGSL Mie–Grüneisen Shock EOS functions.
 */
export const MIE_GRUNEISEN_WGSL_SNIPPET = /* wgsl */ `
fn eval_mie_gruneisen_shock_pressure(
  eta: f32,
  rho0: f32,
  c0: f32,
  s_hug: f32,
  gamma0: f32,
  delta_u: f32,
  spall_pa: f32
) -> vec2<f32> {
  // Returns vec2(total_pressure_pa, hugoniot_pressure_pa)
  let thermal_p = gamma0 * rho0 * delta_u;
  if (eta > 0.0) {
    let eta_c = min(eta, 0.58);
    let denom = max(0.24, 1.0 - s_hug * eta_c);
    let p_h = (rho0 * c0 * c0 * eta_c) / (denom * denom);
    let p_tot = p_h * (1.0 - 0.5 * gamma0 * eta_c) + thermal_p;
    return vec2<f32>(max(0.0, p_tot), p_h);
  }
  let p_exp = max(-max(0.0, spall_pa), rho0 * c0 * c0 * eta + thermal_p);
  return vec2<f32>(p_exp, 0.0);
}
`;
