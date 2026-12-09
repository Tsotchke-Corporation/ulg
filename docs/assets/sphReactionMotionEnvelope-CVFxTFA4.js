import{n as e,r as t,t as n}from"./sphCanonicalContactMotionBound-BuikTuId.js";var r=`peercompute.ulg.sph-reaction-motion-envelope.v2`,i=`peercompute.ulg.schroeder-spatial-reaction-activation-observation.v3`,a=`ERR_ULG_REACTION_MOTION_ENVELOPE_WATCH_FATAL`,o=4294967295,s=`canonical-reaction-motion-envelope-cfl-separation-contact-thermal-phase-latch-v3`,c=`reactant-pair-material-phase-temperature-with-cfl-separation-contact-and-thermal-phase-latch`,l=`f32-cuberoot-wall-shell-contact-trust-position-store-and-thermal-phase-latch-v5`,u=`terminal-exact-when-static-trigger-positive-before-evolution`,d=`target-horizon-thermal-phase-rest-volume-trigger-positive-v1`,f=`all-fixed-phase-carrier-slots`,p=`terminal-upper-under-declared-no-writer-premise`,m=`future-upper-unclaimed-trigger-positive`,h=16777215,g=h,_=new Float32Array(1),v=new Uint32Array(_.buffer),y=(v[0]=2139095039,_[0]),b=`dt>=0;max(g2p,separation,canonicalContactTrust)+K*positionStoreRounding(maxAbsPosition,contactRadius,physicalReach)`,x=`active-terminal-position-inside-sealed-physical-box`,S=`terminal-upper-only-with-no-rest-volume-writer-else-trigger-positive`;function C(e){return Number.isFinite(e)&&Math.abs(e)<y}function w(e,t,n=`reactionTable`){if(!(e instanceof Float32Array))throw TypeError(`${n} records must be a Float32Array`);if(!Number.isSafeInteger(t)||t<1||t>16777215)throw RangeError(`${n}.reactionCount must be an exact positive f32 integer`);let r=t*12;if(e.length<r)throw RangeError(`${n} does not contain every reaction header`);for(let r=0;r<t;r+=1){let t=r*12;for(let i=0;i<12;i+=1)if(!C(e[t+i]))throw TypeError(`${n} reaction ${r} contains a non-finite motion-watch operand`);let i=e[t+8];if(![1,254,255].includes(i))throw TypeError(`${n} reaction ${r} has an unrecognized row status`);if(i!==1)continue;let a=e[t],o=e[t+1],s=e[t+2],c=e[t+3],l=e[t+5],u=e[t+6],d=e[t+7],f=e=>Number.isInteger(e)&&e>=0&&e<=g,p=e=>Number.isInteger(e)&&e>=0&&e<=2147483647,m=Math.fround(l*l);if(!f(a)||!f(o)||a===o||!f(s)||c<0||l<0||!C(m)||!p(u)||!p(d))throw TypeError(`${n} reaction ${r} violates the active motion-watch rule contract`)}return!0}function T(e,t){if(typeof e!=`number`||!Number.isFinite(e)||e<=0)throw RangeError(`${t} must be a positive finite number`);_[0]=e;let n=_[0];if(!Number.isFinite(n)||n<=0||Math.abs(n)>=y)throw RangeError(`${t} must remain positive in the admitted finite f32 domain`);return Object.freeze({value:n,bits:v[0]>>>0})}function E(e,t){if(typeof e!=`number`||!Number.isFinite(e)||e<0)throw RangeError(`${t} must be a nonnegative finite number`);_[0]=e;let n=_[0];if(!Number.isFinite(n)||n<0||Math.abs(n)>=y)throw RangeError(`${t} must remain nonnegative in the admitted finite f32 domain`);return Object.freeze({value:n,bits:v[0]>>>0})}function D(e){if(typeof e!=`number`||!Number.isSafeInteger(e)||e<1||e>128)throw RangeError(`maxFutureSubsteps must be an integer in [1, 128]`);return e}function O(e){if(!Array.isArray(e)&&!ArrayBuffer.isView(e))throw TypeError(`boxDimsM must contain exactly three dimensions`);if(e.length!==3)throw RangeError(`boxDimsM must contain exactly three dimensions`);let t=Array.from(e,(e,t)=>T(e,`boxDimsM[${t}]`));return Object.freeze({values:Object.freeze(t.map(({value:e})=>e)),bits:Object.freeze(t.map(({bits:e})=>e))})}function k(e){if(!e||typeof e!=`object`||Array.isArray(e))return!1;try{let t=Object.getPrototypeOf(e);return t===Object.prototype||t===null}catch{return!1}}function A({maxFutureSubsteps:i,dtS:a,gridSpacingM:o,cflFactor:c,boxDimsM:h,separationDisplacementEnabled:g=!0,contactCorrectionEnabled:_=!1,thermalPhaseEvolutionEnabled:v=!1}={}){let y=D(i),C=E(a,`dtS`),w=T(o,`gridSpacingM`),k=T(c,`cflFactor`),A=O(h),j=T(e,`contactPositionToleranceAbsoluteM`);if(typeof g!=`boolean`)throw TypeError(`separationDisplacementEnabled must be a boolean`);if(typeof _!=`boolean`)throw TypeError(`contactCorrectionEnabled must be a boolean`);if(typeof v!=`boolean`)throw TypeError(`thermalPhaseEvolutionEnabled must be a boolean`);return Object.freeze({schema:r,status:`reaction-motion-envelope-sealed`,predicateRevision:s,numericSafetyRevision:l,maxFutureSubsteps:y,dtS:C.value,dtF32Bits:C.bits,gridSpacingM:w.value,gridSpacingF32Bits:w.bits,cflFactor:k.value,cflFactorF32Bits:k.bits,boxDimsM:A.values,boxDimsF32Bits:A.bits,separationDisplacementEnabled:g,contactCorrectionEnabled:_,thermalPhaseLatchRevision:d,thermalPhaseEvolutionEnabled:v,thermalPhaseEvolutionPolicy:u,thermalPhaseLatchCountPolicy:f,contactMotionBoundRevision:n,contactPositionTrustDiameters:1,contactPositionToleranceAbsoluteM:j.value,contactPositionToleranceAbsoluteF32Bits:j.bits,contactPositionToleranceEpsilonMultiplier:64,wallShellEuclideanUpperF32Bits:t,terminalPositionDomain:x,futureRestDiameterPolicy:S,futureRestDiameterBoundStatus:v?m:p,relativeReachFormula:b,conservativeSuperset:!0})}function j(e,t){if(!k(e)||t&&!Object.isFrozen(e)||e.schema!==`peercompute.ulg.sph-reaction-motion-envelope.v2`||e.status!==`reaction-motion-envelope-sealed`||e.predicateRevision!==`canonical-reaction-motion-envelope-cfl-separation-contact-thermal-phase-latch-v3`||e.numericSafetyRevision!==`f32-cuberoot-wall-shell-contact-trust-position-store-and-thermal-phase-latch-v5`||e.relativeReachFormula!==b||e.terminalPositionDomain!==x||e.futureRestDiameterPolicy!==S||e.thermalPhaseEvolutionPolicy!==`terminal-exact-when-static-trigger-positive-before-evolution`||e.thermalPhaseLatchRevision!==`target-horizon-thermal-phase-rest-volume-trigger-positive-v1`||e.thermalPhaseLatchCountPolicy!==`all-fixed-phase-carrier-slots`||e.futureRestDiameterBoundStatus!==(e.thermalPhaseEvolutionEnabled?`future-upper-unclaimed-trigger-positive`:`terminal-upper-under-declared-no-writer-premise`)||e.contactMotionBoundRevision!==`canonical-contact-epoch-trust-wall-shell-v2`||e.contactPositionTrustDiameters!==1||e.contactPositionToleranceEpsilonMultiplier!==64||e.wallShellEuclideanUpperF32Bits!==1071494104||e.conservativeSuperset!==!0||typeof e.separationDisplacementEnabled!=`boolean`||typeof e.contactCorrectionEnabled!=`boolean`||typeof e.thermalPhaseEvolutionEnabled!=`boolean`||!Array.isArray(e.boxDimsM)||e.boxDimsM.length!==3||!Array.isArray(e.boxDimsF32Bits)||e.boxDimsF32Bits.length!==3||t&&(!Object.isFrozen(e.boxDimsM)||!Object.isFrozen(e.boxDimsF32Bits)))return!1;try{let t=A(e),n=Object.keys(e).sort(),r=Object.keys(t).sort();return n.length===r.length&&n.every((e,t)=>e===r[t])&&t.maxFutureSubsteps===e.maxFutureSubsteps&&t.dtS===e.dtS&&t.dtF32Bits===e.dtF32Bits&&t.gridSpacingM===e.gridSpacingM&&t.gridSpacingF32Bits===e.gridSpacingF32Bits&&t.cflFactor===e.cflFactor&&t.cflFactorF32Bits===e.cflFactorF32Bits&&t.boxDimsM.every((t,n)=>t===e.boxDimsM?.[n])&&t.boxDimsF32Bits.every((t,n)=>t===e.boxDimsF32Bits?.[n])&&t.separationDisplacementEnabled===e.separationDisplacementEnabled&&t.contactCorrectionEnabled===e.contactCorrectionEnabled&&t.thermalPhaseEvolutionEnabled===e.thermalPhaseEvolutionEnabled&&t.contactPositionToleranceAbsoluteM===e.contactPositionToleranceAbsoluteM&&t.contactPositionToleranceAbsoluteF32Bits===e.contactPositionToleranceAbsoluteF32Bits}catch{return!1}}function M(e){return j(e,!0)}function N(e){return j(e,!1)}function P(e,t,n=`boxDimsM`){if(!M(e))throw TypeError(`box comparison requires an exact sealed envelope`);let r=O(t);if(!r.bits.every((t,n)=>t===e.boxDimsF32Bits[n]))throw RangeError(`${n} does not bit-match the sealed reaction motion envelope`);return r.values}var F=`
const REACTION_MOTION_F32_MAX_BITS: u32 = 0x7f7fffffu;
const REACTION_MOTION_UPWARD_ULPS: u32 = 64u;
const REACTION_MOTION_ROUNDING_PER_SUBSTEP: f32 = 0.000003814697265625;
const REACTION_MOTION_F32_EPSILON: f32 = 1.1920928955078125e-7;
const REACTION_MOTION_CONTACT_TRUST_DIAMETERS: f32 =
  1.0;
const REACTION_MOTION_CONTACT_TOLERANCE_ABSOLUTE_M: f32 =
  ${e};
const REACTION_MOTION_CONTACT_TOLERANCE_EPSILON_MULTIPLIER: f32 =
  64.0;
const REACTION_MOTION_SQRT_THREE_UPPER: f32 = bitcast<f32>(
  ${t}u
);

fn reaction_motion_finite(value: f32) -> bool {
  // Reserve the largest finite f32 bit pattern as an in-band arithmetic
  // failure marker. WGSL validation rejects a constant-expression infinity,
  // while this value is portable and every watch treats it as non-finite.
  return (bitcast<u32>(value) & 0x7fffffffu)
    < REACTION_MOTION_F32_MAX_BITS;
}

fn reaction_motion_vec4_finite(value: vec4<f32>) -> bool {
  return all(vec4<bool>(
    reaction_motion_finite(value.x),
    reaction_motion_finite(value.y),
    reaction_motion_finite(value.z),
    reaction_motion_finite(value.w)
  ));
}

fn reaction_motion_upward(value: f32) -> f32 {
  if (!(value > 0.0) || !reaction_motion_finite(value)) {
    return value;
  }
  let bits = bitcast<u32>(value);
  if (bits > REACTION_MOTION_F32_MAX_BITS - REACTION_MOTION_UPWARD_ULPS) {
    return bitcast<f32>(REACTION_MOTION_F32_MAX_BITS);
  }
  return bitcast<f32>(bits + REACTION_MOTION_UPWARD_ULPS);
}

fn reaction_motion_ceil_div_3(value: i32) -> i32 {
  if (value >= 0) {
    return (value + 2) / 3;
  }
  return -((-value) / 3);
}

fn reaction_motion_rest_diameter_upper(rest_volume_m3: f32) -> f32 {
  if (!(rest_volume_m3 > 0.0) || !reaction_motion_finite(rest_volume_m3)) {
    return 0.0;
  }
  // The mechanics separation kernel evaluates cbrt(max(V, 1e-18)). For a
  // positive normal f32 with unbiased exponent e, V < 2^(e+1), hence
  // cbrt(V) < 2^ceil((e+1)/3). Constructing that power directly avoids an
  // implementation-dependent pow underestimate in the safety envelope.
  // max(V, 1e-18) is normal, so no subnormal exponent branch is required.
  let bounded_volume = max(rest_volume_m3, 1.0e-18);
  let volume_bits = bitcast<u32>(bounded_volume);
  let unbiased_exponent = i32((volume_bits >> 23u) & 0xffu) - 127;
  let upper_exponent = reaction_motion_ceil_div_3(unbiased_exponent + 1);
  let upper_exponent_bits = u32(upper_exponent + 127) << 23u;
  return reaction_motion_upward(bitcast<f32>(upper_exponent_bits));
}

fn reaction_motion_box_dims_admitted(box_dims_m: vec3<f32>) -> bool {
  return all(vec3<bool>(
    reaction_motion_finite(box_dims_m.x) && box_dims_m.x > 0.0,
    reaction_motion_finite(box_dims_m.y) && box_dims_m.y > 0.0,
    reaction_motion_finite(box_dims_m.z) && box_dims_m.z > 0.0
  ));
}

fn reaction_motion_position_inside_box(
  position_m: vec3<f32>,
  box_dims_m: vec3<f32>
) -> bool {
  return reaction_motion_box_dims_admitted(box_dims_m)
    && all(position_m >= vec3<f32>(0.0))
    && all(position_m <= box_dims_m);
}

fn reaction_motion_wall_shell_transition_upper(
  grid_spacing_m: f32,
  box_dims_m: vec3<f32>
) -> f32 {
  let minimum_box_dimension_m = min(
    box_dims_m.x,
    min(box_dims_m.y, box_dims_m.z)
  );
  let grid_clearance_upper_m = reaction_motion_upward(
    0.5 * reaction_motion_upward(grid_spacing_m)
  );
  let box_clearance_upper_m = reaction_motion_upward(
    0.49 * reaction_motion_upward(minimum_box_dimension_m)
  );
  let axis_shell_upper_m = min(
    grid_clearance_upper_m,
    box_clearance_upper_m
  );
  return reaction_motion_upward(
    REACTION_MOTION_SQRT_THREE_UPPER * axis_shell_upper_m
  );
}

fn reaction_motion_position_store_rounding_upper(
  max_abs_position_m: f32,
  maximum_contact_radius_m: f32,
  physical_relative_reach_m: f32,
  max_future_substeps: u32
) -> f32 {
  let position_scale_m = reaction_motion_upward(
    reaction_motion_upward(max_abs_position_m)
      + reaction_motion_upward(maximum_contact_radius_m)
      + reaction_motion_upward(physical_relative_reach_m)
  );
  if (!(position_scale_m > 0.0) || !reaction_motion_finite(position_scale_m)) {
    return bitcast<f32>(REACTION_MOTION_F32_MAX_BITS);
  }
  let scale_bits = bitcast<u32>(position_scale_m);
  let exponent_bits = (scale_bits >> 23u) & 0xffu;
  // One exact power-of-two quantum at eight f32 ULPs of the enclosing
  // coordinate binade covers both 3-D endpoints, their store additions, and
  // the later distance arithmetic. Clamp tiny coordinates to the minimum
  // normal quantum; this is deliberately loose and remains finite.
  var rounding_quantum_m = bitcast<f32>(0x00800000u);
  if (exponent_bits > 20u) {
    rounding_quantum_m = bitcast<f32>((exponent_bits - 20u) << 23u);
  }
  return reaction_motion_upward(
    reaction_motion_upward(f32(max_future_substeps))
      * rounding_quantum_m
  );
}

fn reaction_motion_relative_reach_upper(
  max_future_substeps: u32,
  cfl_factor: f32,
  grid_spacing_m: f32,
  max_rest_diameter_m: f32,
  separation_enabled: bool,
  contact_correction_enabled: bool,
  box_dims_m: vec3<f32>,
  max_abs_position_m: f32,
  maximum_contact_radius_m: f32
) -> f32 {
  let advective_one_particle = reaction_motion_upward(
    reaction_motion_upward(cfl_factor) * reaction_motion_upward(grid_spacing_m)
  );
  let wall_shell_transition_m = reaction_motion_wall_shell_transition_upper(
    grid_spacing_m,
    box_dims_m
  );
  let g2p_one_particle = reaction_motion_upward(
    advective_one_particle + wall_shell_transition_m
  );
  let separation_one_particle = reaction_motion_upward(
    reaction_motion_upward(
      g2p_one_particle
        + reaction_motion_upward(0.5 * max_rest_diameter_m)
    ) + wall_shell_transition_m
  );
  let contact_trust_without_tolerance = reaction_motion_upward(
    reaction_motion_upward(
      REACTION_MOTION_CONTACT_TRUST_DIAMETERS * max_rest_diameter_m
    ) + reaction_motion_upward(
      2.0 * advective_one_particle
    ) + reaction_motion_upward(
      3.0 * wall_shell_transition_m
    )
  );
  let contact_tolerance_m = reaction_motion_upward(max(
    REACTION_MOTION_CONTACT_TOLERANCE_ABSOLUTE_M,
    reaction_motion_upward(
      REACTION_MOTION_CONTACT_TOLERANCE_EPSILON_MULTIPLIER
        * REACTION_MOTION_F32_EPSILON
        * max(contact_trust_without_tolerance, 1.0)
    )
  ));
  let contact_one_particle = reaction_motion_upward(
    contact_trust_without_tolerance + contact_tolerance_m
  );
  let one_particle_per_substep = max(
    g2p_one_particle,
    max(
      select(g2p_one_particle, separation_one_particle, separation_enabled),
      select(
        g2p_one_particle,
        contact_one_particle,
        contact_correction_enabled
      )
    )
  );
  let raw_relative = reaction_motion_upward(
    reaction_motion_upward(2.0 * f32(max_future_substeps))
      * one_particle_per_substep
  );
  let accumulated_rounding = reaction_motion_upward(
    1.0 + f32(max_future_substeps)
      * REACTION_MOTION_ROUNDING_PER_SUBSTEP
  );
  let physical_relative_reach = reaction_motion_upward(
    raw_relative * accumulated_rounding
  );
  let position_store_rounding = reaction_motion_position_store_rounding_upper(
    max_abs_position_m,
    maximum_contact_radius_m,
    physical_relative_reach,
    max_future_substeps
  );
  return reaction_motion_upward(
    physical_relative_reach + position_store_rounding
  );
}
`;export{a,w as c,N as d,F as f,s as i,A as l,h as n,i as o,c as r,P as s,o as t,M as u};