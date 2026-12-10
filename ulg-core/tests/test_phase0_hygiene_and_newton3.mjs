#!/usr/bin/env node
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '../..');

function walkFiles(dir, exts, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      walkFiles(full, exts, out);
    } else if (exts.some((ext) => entry.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

// ============================================================================
// 1. Newton's 3rd Law Pairwise Restitution Impulse Verification
//    (`src/runtime/unified/workshopMultiphysicsGpu.js`)
// ============================================================================
function verifyWorkshopNewton3() {
  const wsPath = path.join(REPO_ROOT, 'src/runtime/unified/workshopMultiphysicsGpu.js');
  const wsSrc = readFileSync(wsPath, 'utf8');

  // Static verification against the live WGSL shader source
  const scaleMatch = wsSrc.match(/const\s+GRAM_DV_SCALE:\s*f32\s*=\s*([0-9.eE+-]+)\s*;/);
  assert.ok(scaleMatch, 'GRAM_DV_SCALE constant must exist in workshopMultiphysicsGpu.js');
  const GRAM_DV_SCALE = Number(scaleMatch[1]);
  assert.ok(GRAM_DV_SCALE > 0, 'GRAM_DV_SCALE must be positive');

  const tauScaleMatch = wsSrc.match(/const\s+GRAM_TAU_SCALE:\s*f32\s*=\s*([0-9.eE+-]+)\s*;/);
  assert.ok(tauScaleMatch, 'GRAM_TAU_SCALE constant must exist in workshopMultiphysicsGpu.js');
  const GRAM_TAU_SCALE = Number(tauScaleMatch[1]);
  assert.ok(GRAM_TAU_SCALE > 0, 'GRAM_TAU_SCALE must be positive');

  const impCapMatch = wsSrc.match(/const\s+REST_IMP_PER_CONTACT_CAP:\s*f32\s*=\s*([0-9.eE+-]+)\s*;/);
  assert.ok(impCapMatch, 'REST_IMP_PER_CONTACT_CAP constant must exist in workshopMultiphysicsGpu.js');
  const REST_IMP_CAP = Number(impCapMatch[1]);
  // 64 simultaneous contacts on heavy body must NEVER overflow signed i32 (INT32_MAX = 2147483647)
  assert.ok(64 * REST_IMP_CAP * GRAM_DV_SCALE < 2147483647, '64 contacts must fit safely below INT32_MAX');

  // Verify the buggy bounce_cnt division and unilateral post-hoc 28 m/s clamp are GONE
  assert.equal(
    /GRAM_DV_SCALE\s*\*\s*f32\(\s*bounce_cnt\s*\)/.test(wsSrc),
    false,
    'ppf_recover_velocities must NOT divide restitution impulse by f32(bounce_cnt)'
  );
  assert.equal(
    /if\s*\(\s*v_len\s*>\s*28\.0\s*\)/.test(wsSrc),
    false,
    'ppf_recover_velocities must NOT unilaterally clamp velocity to 28 m/s after momentum accumulation'
  );
  assert.ok(
    /fn\s+is_dynamic_body\s*\(/.test(wsSrc) && /is_finite_pos\s*\(\s*b\.pos_m\.w\s*\)/.test(wsSrc) && /b\.info\.w\s*<=\s*0\.5/.test(wsSrc),
    'workshopMultiphysicsGpu.js must guard static (info.w > 0.5) and +Inf/non-finite masses consistently'
  );
  assert.ok(
    /const\s+GRAM_WORDS\s*=\s*36\s*;/.test(wsSrc)
      && /const\s+GRAM_BYTES\s*=\s*144\s*;/.test(wsSrc)
      && /const\s+GRAM_WORDS_U:\s*u32\s*=\s*36u\s*;/.test(wsSrc),
    'workshopMultiphysicsGpu.js must use 16-byte-aligned GRAM_WORDS=36 (144 B/body) keeping dx (23..25), Knuth pos_lo (26..28), and angular tau_rest (29..31) disjoint'
  );
  assert.ok(
    /fn\s+ppf_count_bounce\s*\(/.test(wsSrc)
      && /let\s+deg_pair\s*=\s*f32\(max\(1i,\s*max\(deg_a,\s*deg_b\)\)\)/.test(wsSrc)
      && /min\(j_rest_raw,\s*j_rest_pair_cap\)\s*\/\s*deg_pair/.test(wsSrc),
    'workshopMultiphysicsGpu.js must pre-count bounce degree (ppf_count_bounce) and apply symmetric w_e = 1 / max(deg_a, deg_b) normalization'
  );
  assert.ok(
    /atomicAdd\(&gram_accum\[off \+ 13u\],\s*q_jx\)/.test(wsSrc)
      && /atomicAdd\(&gram_accum\[off \+ 13u\],\s*-q_jx\)/.test(wsSrc)
      && /atomicAdd\(&gram_accum\[off \+ 29u\],\s*q_tax\)/.test(wsSrc)
      && /atomicAdd\(&gram_accum\[off \+ 29u\],\s*q_tbx\)/.test(wsSrc)
      && !/atomicAdd\(&gram_accum\[off \+ 23u\],\s*q_ta/.test(wsSrc)
      && !/atomicAdd\(&gram_accum\[off \+ 23u\],\s*q_tb/.test(wsSrc),
    'ppf_accumulate_contacts must apply exact opposite quantized linear (13..15) AND angular (29..31) restitution impulses without colliding with dx (23..25)'
  );
  assert.ok(
    /var\s+P\s*=\s*\(dx_final\s*\/\s*dt\)\s*\*\s*b\.pos_m\.w;/.test(wsSrc)
      && /atomicStore\(&gram_accum\[off \+ 26u\],\s*bitcast<i32>\(lo_new\.x\)\)/.test(wsSrc)
      && /gram_load\(&gram_accum\[off \+ 29u\],\s*inv_tau\)/.test(wsSrc)
      && /P\s*=\s*P\s*\+\s*j_rest;/.test(wsSrc)
      && /L\s*=\s*L\s*\+\s*tau_rest;/.test(wsSrc),
    'ppf_recover_velocities must use cancellation-free dx_final/dt + Knuth TwoSum pos_lo (26..28) and accumulate linear (13..15) & angular (29..31) momentum directly without unilateral clamping'
  );

  // Execute the exact WGSL integer-quantized impulse accumulation + recovery math in f32
  // on an asymmetric 1-body-vs-3-body simultaneous collision (body 0 has 3 contacts,
  // bodies 1, 2, 3 each have 1 contact) AND unequal masses + high-speed pairwise clamp!
  const f32 = Math.fround;
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const dot3 = (a, b) => f32(f32(a[0] * b[0]) + f32(a[1] * b[1]) + f32(a[2] * b[2]));
  const cross3 = (a, b) => [
    f32(f32(a[1] * b[2]) - f32(a[2] * b[1])),
    f32(f32(a[2] * b[0]) - f32(a[0] * b[2])),
    f32(f32(a[0] * b[1]) - f32(a[1] * b[0]))
  ];
  const norm3 = (v) => {
    const l = Math.hypot(v[0], v[1], v[2]);
    return [f32(v[0] / l), f32(v[1] / l), f32(v[2] / l)];
  };

  function runPairwiseRestitutionStep(bodies, contacts) {
    // [jx, jy, jz, bounce_deg, tax, tay, taz]
    const accum = bodies.map(() => new Int32Array(7));
    const ghat = f32(0.004);
    const pairwiseSpeedCap = (v0, dvUnit, maxSpeed) => {
      const a = dot3(dvUnit, dvUnit);
      if (a <= 1e-12) return 1e30;
      const bTerm = dot3(v0, dvUnit);
      const cTerm = dot3(v0, v0) - maxSpeed * maxSpeed;
      if (cTerm >= 0) return Math.max(0, -2.0 * bTerm / a);
      const disc = Math.max(0, bTerm * bTerm - a * cTerm);
      return Math.max(0, (-bTerm + Math.sqrt(disc)) / a);
    };
    // Pass 1: symmetric bounce-degree pre-count (mirrors ppf_count_bounce)
    for (const c of contacts) {
      const ba = bodies[c.a];
      const bb = bodies[c.b];
      const dynA = !ba.static && Number.isFinite(ba.mass) && ba.mass > 0;
      const dynB = !bb.static && Number.isFinite(bb.mass) && bb.mass > 0;
      if (!dynA && !dynB) continue;
      const n = norm3(c.n);
      const va_pt = [f32(ba.v[0] + cross3(ba.w, c.ra)[0]), f32(ba.v[1] + cross3(ba.w, c.ra)[1]), f32(ba.v[2] + cross3(ba.w, c.ra)[2])];
      const vb_pt = [f32(bb.v[0] + cross3(bb.w, c.rb)[0]), f32(bb.v[1] + cross3(bb.w, c.rb)[1]), f32(bb.v[2] + cross3(bb.w, c.rb)[2])];
      const v_rel_n = dot3([va_pt[0] - vb_pt[0], va_pt[1] - vb_pt[1], va_pt[2] - vb_pt[2]], n);
      const rest_val = f32(clamp(c.restitution, 0.0, 0.92));
      const v_excess = f32(Math.max(0.0, f32(-v_rel_n) - f32(0.35)));
      const g_rest = f32(clamp(1.0 - Math.max(0.0, c.gap) / Math.max(1e-4, 0.5 * ghat), 0.0, 1.0));
      if (v_excess > 1e-4 && rest_val > 0.05 && g_rest > 0.0) {
        if (dynA) accum[c.a][3] = (accum[c.a][3] + 1) | 0;
        if (dynB) accum[c.b][3] = (accum[c.b][3] + 1) | 0;
      }
    }
    // Pass 2: symmetric w_e = 1 / max(deg_a, deg_b) impulse accumulation (mirrors ppf_accumulate_contacts)
    for (const c of contacts) {
      const ba = bodies[c.a];
      const bb = bodies[c.b];
      const dynA = !ba.static && Number.isFinite(ba.mass) && ba.mass > 0;
      const dynB = !bb.static && Number.isFinite(bb.mass) && bb.mass > 0;
      const inv_ma = dynA ? f32(1.0 / ba.mass) : 0.0;
      const inv_mb = dynB ? f32(1.0 / bb.mass) : 0.0;
      if (inv_ma + inv_mb <= 0.0) continue;
      const n = norm3(c.n);
      const rxa_n = cross3(c.ra, n);
      const rxb_n = cross3(c.rb, n);
      const k_rot_a = dynA ? dot3(rxa_n, [rxa_n[0] / ba.I[0], rxa_n[1] / ba.I[1], rxa_n[2] / ba.I[2]]) : 0.0;
      const k_rot_b = dynB ? dot3(rxb_n, [rxb_n[0] / bb.I[0], rxb_n[1] / bb.I[1], rxb_n[2] / bb.I[2]]) : 0.0;
      const k_a = f32(inv_ma + k_rot_a);
      const k_b = f32(inv_mb + k_rot_b);
      const va_pt = [
        f32(ba.v[0] + cross3(ba.w, c.ra)[0]),
        f32(ba.v[1] + cross3(ba.w, c.ra)[1]),
        f32(ba.v[2] + cross3(ba.w, c.ra)[2])
      ];
      const vb_pt = [
        f32(bb.v[0] + cross3(bb.w, c.rb)[0]),
        f32(bb.v[1] + cross3(bb.w, c.rb)[1]),
        f32(bb.v[2] + cross3(bb.w, c.rb)[2])
      ];
      const v_rel_n = dot3([va_pt[0] - vb_pt[0], va_pt[1] - vb_pt[1], va_pt[2] - vb_pt[2]], n);
      const rest_val = f32(clamp(c.restitution, 0.0, 0.92));
      const v_excess = f32(Math.max(0.0, f32(-v_rel_n) - f32(0.35)));
      const g_rest = f32(clamp(1.0 - Math.max(0.0, c.gap) / Math.max(1e-4, 0.5 * ghat), 0.0, 1.0));
      const j_rest_raw = (v_excess > 1e-4 && rest_val > 0.05 && g_rest > 0.0)
        ? f32(f32(rest_val * v_excess * g_rest) / Math.max(1e-5, f32(k_a + k_b)))
        : 0.0;
      const max_inv_m_pair = Math.max(inv_ma, inv_mb);
      const r_arm_max = Math.max(Math.hypot(...c.ra), Math.hypot(...c.rb));
      const j_tau_safe_cap = REST_IMP_CAP / Math.max(1.0, r_arm_max);
      let j_rest_pair_cap = max_inv_m_pair > 0 ? Math.min(Math.min(REST_IMP_CAP, j_tau_safe_cap), f32(12.0 / max_inv_m_pair)) : 0.0;
      if (inv_ma > 0) {
        j_rest_pair_cap = Math.min(j_rest_pair_cap, pairwiseSpeedCap(ba.v, [n[0] * inv_ma, n[1] * inv_ma, n[2] * inv_ma], 28.0));
      }
      if (inv_mb > 0) {
        j_rest_pair_cap = Math.min(j_rest_pair_cap, pairwiseSpeedCap(bb.v, [-n[0] * inv_mb, -n[1] * inv_mb, -n[2] * inv_mb], 28.0));
      }
      const degA = dynA ? accum[c.a][3] : 0;
      const degB = dynB ? accum[c.b][3] : 0;
      const degPair = f32(Math.max(1, Math.max(degA, degB)));
      const j_rest_scalar = f32(Math.min(j_rest_raw, j_rest_pair_cap) / degPair);
      if (j_rest_scalar > 1e-5) {
        const qx = Math.round(clamp(f32(n[0] * j_rest_scalar), -REST_IMP_CAP, REST_IMP_CAP) * GRAM_DV_SCALE) | 0;
        const qy = Math.round(clamp(f32(n[1] * j_rest_scalar), -REST_IMP_CAP, REST_IMP_CAP) * GRAM_DV_SCALE) | 0;
        const qz = Math.round(clamp(f32(n[2] * j_rest_scalar), -REST_IMP_CAP, REST_IMP_CAP) * GRAM_DV_SCALE) | 0;
        const jq = [f32(qx / GRAM_DV_SCALE), f32(qy / GRAM_DV_SCALE), f32(qz / GRAM_DV_SCALE)];
        const tauA = cross3(c.ra, jq);
        const tauB = cross3(c.rb, [-jq[0], -jq[1], -jq[2]]);
        const qtax = Math.round(clamp(tauA[0], -REST_IMP_CAP, REST_IMP_CAP) * GRAM_TAU_SCALE) | 0;
        const qtay = Math.round(clamp(tauA[1], -REST_IMP_CAP, REST_IMP_CAP) * GRAM_TAU_SCALE) | 0;
        const qtaz = Math.round(clamp(tauA[2], -REST_IMP_CAP, REST_IMP_CAP) * GRAM_TAU_SCALE) | 0;
        const qtbx = Math.round(clamp(tauB[0], -REST_IMP_CAP, REST_IMP_CAP) * GRAM_TAU_SCALE) | 0;
        const qtby = Math.round(clamp(tauB[1], -REST_IMP_CAP, REST_IMP_CAP) * GRAM_TAU_SCALE) | 0;
        const qtbz = Math.round(clamp(tauB[2], -REST_IMP_CAP, REST_IMP_CAP) * GRAM_TAU_SCALE) | 0;
        // Assert no signed i32 wraparound on either body
        assert.ok(Math.abs(accum[c.a][0] + qx) < 2147483647 && Math.abs(accum[c.b][0] - qx) < 2147483647, 'i32 linear overflow!');
        if (dynA) {
          accum[c.a][0] = (accum[c.a][0] + qx) | 0;
          accum[c.a][1] = (accum[c.a][1] + qy) | 0;
          accum[c.a][2] = (accum[c.a][2] + qz) | 0;
          accum[c.a][4] = (accum[c.a][4] + qtax) | 0;
          accum[c.a][5] = (accum[c.a][5] + qtay) | 0;
          accum[c.a][6] = (accum[c.a][6] + qtaz) | 0;
        }
        if (dynB) {
          accum[c.b][0] = (accum[c.b][0] - qx) | 0;
          accum[c.b][1] = (accum[c.b][1] - qy) | 0;
          accum[c.b][2] = (accum[c.b][2] - qz) | 0;
          accum[c.b][4] = (accum[c.b][4] + qtbx) | 0;
          accum[c.b][5] = (accum[c.b][5] + qtby) | 0;
          accum[c.b][6] = (accum[c.b][6] + qtbz) | 0;
        }
      }
    }
    const inv_imp = f32(1.0 / GRAM_DV_SCALE);
    const inv_tau = f32(1.0 / GRAM_TAU_SCALE);
    return bodies.map((b, idx) => {
      if (accum[idx][3] <= 0 || b.static || !Number.isFinite(b.mass)) {
        return { dp: [0, 0, 0], dv: [0, 0, 0], dL: [0, 0, 0] };
      }
      const jx = f32(accum[idx][0] * inv_imp);
      const jy = f32(accum[idx][1] * inv_imp);
      const jz = f32(accum[idx][2] * inv_imp);
      const tx = f32(accum[idx][4] * inv_tau);
      const ty = f32(accum[idx][5] * inv_tau);
      const tz = f32(accum[idx][6] * inv_tau);
      return {
        dp: [jx, jy, jz],
        dv: [f32(jx / f32(b.mass)), f32(jy / f32(b.mass)), f32(jz / f32(b.mass))],
        dL: [tx, ty, tz]
      };
    });
  }

  // Asymmetric 1-body-vs-3-body simultaneous collision (body 0 hits bodies 1, 2, 3 at once)
  const bodies = [
    { mass: 5.2, I: [0.45, 0.50, 0.40], v: [6.4, -3.1, 2.2], w: [0.5, -0.3, 0.2] },
    { mass: 1.3, I: [0.12, 0.14, 0.11], v: [-2.0, 1.0, -0.5], w: [0.0, 0.0, 0.0] },
    { mass: 2.7, I: [0.22, 0.25, 0.20], v: [-1.5, 2.4, 0.8], w: [0.1, 0.2, -0.1] },
    { mass: 0.75, I: [0.08, 0.09, 0.07], v: [-3.2, 0.5, -1.9], w: [-0.2, 0.4, 0.1] }
  ];
  const contacts = [
    { a: 0, b: 1, n: [-0.85, 0.42, -0.31], ra: [0.15, -0.05, 0.04], rb: [-0.10, 0.03, -0.02], gap: 0.0, restitution: 0.82 },
    { a: 0, b: 2, n: [-0.60, 0.75, -0.28], ra: [0.12, -0.08, 0.06], rb: [-0.09, 0.07, -0.05], gap: 0.0004, restitution: 0.65 },
    { a: 0, b: 3, n: [-0.70, 0.20, -0.68], ra: [0.10, 0.02, 0.11], rb: [-0.08, -0.01, -0.07], gap: 0.0, restitution: 0.90 }
  ];

  const out = runPairwiseRestitutionStep(bodies, contacts);
  const deltaPDirect = [0, 0, 0];
  const deltaPFromDv = [0, 0, 0];
  let totalImpulseMag = 0;
  for (let i = 0; i < bodies.length; i += 1) {
    deltaPDirect[0] += out[i].dp[0];
    deltaPDirect[1] += out[i].dp[1];
    deltaPDirect[2] += out[i].dp[2];
    deltaPFromDv[0] += f32(bodies[i].mass) * out[i].dv[0];
    deltaPFromDv[1] += f32(bodies[i].mass) * out[i].dv[1];
    deltaPFromDv[2] += f32(bodies[i].mass) * out[i].dv[2];
    totalImpulseMag += Math.hypot(...out[i].dp);
  }
  const deltaPNormDirect = Math.hypot(...deltaPDirect);
  const deltaPNormFromDv = Math.hypot(...deltaPFromDv);
  assert.ok(totalImpulseMag > 1.0, `Expected non-trivial collision impulse, got ${totalImpulseMag}`);
  assert.ok(
    deltaPNormDirect < 1e-6 && deltaPNormFromDv < 1e-6,
    `Newton's 3rd Law violated on asymmetric 1v3 collision: |Delta P_direct|=${deltaPNormDirect}, |sum(m*dv)|=${deltaPNormFromDv}`
  );

  // High-speed pairwise-clamped asymmetric mass test (0.5 kg vs 15.0 kg at 40 m/s relative)
  const highSpeedBodies = [
    { mass: 0.5, I: [0.05, 0.05, 0.05], v: [25.0, -10.0, 5.0], w: [0, 0, 0] },
    { mass: 15.0, I: [2.0, 2.0, 2.0], v: [-15.0, 8.0, -3.0], w: [0, 0, 0] }
  ];
  const highSpeedContacts = [
    { a: 0, b: 1, n: [-0.9, 0.35, -0.25], ra: [0.04, 0, 0], rb: [-0.1, 0, 0], gap: 0.0, restitution: 0.92 }
  ];
  const hsOut = runPairwiseRestitutionStep(highSpeedBodies, highSpeedContacts);
  const hsDeltaP = [
    hsOut[0].dp[0] + hsOut[1].dp[0],
    hsOut[0].dp[1] + hsOut[1].dp[1],
    hsOut[0].dp[2] + hsOut[1].dp[2]
  ];
  const hsDeltaPDv = [
    f32(highSpeedBodies[0].mass) * hsOut[0].dv[0] + f32(highSpeedBodies[1].mass) * hsOut[1].dv[0],
    f32(highSpeedBodies[0].mass) * hsOut[0].dv[1] + f32(highSpeedBodies[1].mass) * hsOut[1].dv[1],
    f32(highSpeedBodies[0].mass) * hsOut[0].dv[2] + f32(highSpeedBodies[1].mass) * hsOut[1].dv[2]
  ];
  const hsNorm = Math.hypot(...hsDeltaP);
  const hsDvNorm = Math.hypot(...hsDeltaPDv);
  assert.ok(
    hsNorm < 1e-6 && hsDvNorm < 1e-6,
    `Newton's 3rd Law violated on clamped unequal-mass collision: |Delta P|=${hsNorm}, |sum(m*dv)|=${hsDvNorm}`
  );

  // Heavy 64-simultaneous-contact test (5000 kg vs 64 x 2000 kg) + off-center angular momentum conservation!
  const heavyBodies = [
    { pos: [0.0, 0.0, 0.0], mass: 5000.0, I: [1200, 1200, 1200], v: [20.0, -5.0, 3.0], w: [0.2, -0.1, 0.05] }
  ];
  const heavyContacts = [];
  for (let k = 0; k < 64; k += 1) {
    const ra = [0.4, 0.15 * Math.cos(k), 0.15 * Math.sin(k)];
    const rb = [-0.3, -0.12 * Math.sin(k), 0.1 * Math.cos(k)];
    const pc = [heavyBodies[0].pos[0] + ra[0], heavyBodies[0].pos[1] + ra[1], heavyBodies[0].pos[2] + ra[2]];
    const posB = [pc[0] - rb[0], pc[1] - rb[1], pc[2] - rb[2]];
    heavyBodies.push({
      pos: posB,
      mass: 2000.0,
      I: [400, 450, 380],
      v: [-12.0, 4.0, -2.0],
      w: [0.0, 0.0, 0.0]
    });
    heavyContacts.push({
      a: 0,
      b: k + 1,
      n: [-0.92, 0.28 * Math.cos(k), 0.26 * Math.sin(k)],
      ra,
      rb,
      gap: 0.0,
      restitution: 0.90
    });
  }
  const heavyOut = runPairwiseRestitutionStep(heavyBodies, heavyContacts);
  const heavyDP = [0, 0, 0];
  const heavyDJ = [0, 0, 0]; // Total angular momentum change sum(x x dP + dL)
  let heavyMag = 0;
  for (let i = 0; i < heavyBodies.length; i += 1) {
    heavyDP[0] += heavyOut[i].dp[0];
    heavyDP[1] += heavyOut[i].dp[1];
    heavyDP[2] += heavyOut[i].dp[2];
    const rxdp = [
      heavyBodies[i].pos[1] * heavyOut[i].dp[2] - heavyBodies[i].pos[2] * heavyOut[i].dp[1],
      heavyBodies[i].pos[2] * heavyOut[i].dp[0] - heavyBodies[i].pos[0] * heavyOut[i].dp[2],
      heavyBodies[i].pos[0] * heavyOut[i].dp[1] - heavyBodies[i].pos[1] * heavyOut[i].dp[0]
    ];
    heavyDJ[0] += rxdp[0] + heavyOut[i].dL[0];
    heavyDJ[1] += rxdp[1] + heavyOut[i].dL[1];
    heavyDJ[2] += rxdp[2] + heavyOut[i].dL[2];
    heavyMag += Math.hypot(...heavyOut[i].dp);
  }
  const heavyDPNorm = Math.hypot(...heavyDP);
  const heavyDJNorm = Math.hypot(...heavyDJ);
  const heavyRelDP = heavyDPNorm / heavyMag;
  const heavyRelDJ = heavyDJNorm / heavyMag;
  assert.ok(heavyMag > 1e4, `Expected large heavy-body total impulse, got ${heavyMag}`);
  assert.ok(heavyRelDP < 1e-6, `Heavy 64-contact linear momentum relative drift: |Delta P|/|J|=${heavyRelDP} (abs=${heavyDPNorm})`);
  assert.ok(heavyRelDJ < 1e-5, `Heavy 64-contact total angular momentum sum(x x P + L) relative drift: |Delta J|/|J|=${heavyRelDJ} (abs=${heavyDJNorm})`);

  // 50-redundant-contact mesh manifold passivity test (64-segment gear/bearing): must NOT amplify bounce by 50x!
  const gearPair = [
    { pos: [0.0, 0.5, 0.0], mass: 1.2, I: [0.04, 0.04, 0.06], v: [2.0, 0.0, 0.0], w: [0.0, 0.0, 6.0] },
    { pos: [0.34, 0.5, 0.0], mass: 1.2, I: [0.04, 0.04, 0.06], v: [-2.0, 0.0, 0.0], w: [0.0, 0.0, -6.0] }
  ];
  const singleManifold = [
    { a: 0, b: 1, n: [-1.0, 0.0, 0.0], ra: [0.17, 0.02, 0.0], rb: [-0.17, 0.02, 0.0], gap: 0.0, restitution: 0.65 }
  ];
  const fiftyManifold = Array.from({ length: 50 }, () => ({ ...singleManifold[0] }));
  const out1 = runPairwiseRestitutionStep(gearPair, singleManifold);
  const out50 = runPairwiseRestitutionStep(gearPair, fiftyManifold);
  const ratio50 = Math.hypot(...out50[0].dp) / Math.max(1e-6, Math.hypot(...out1[0].dp));
  const dP50 = Math.hypot(out50[0].dp[0] + out50[1].dp[0], out50[0].dp[1] + out50[1].dp[1], out50[0].dp[2] + out50[1].dp[2]);
  assert.ok(
    ratio50 > 0.90 && ratio50 <= 1.05 && dP50 < 1e-6,
    `50-contact redundant manifold must be mesh-resolution invariant (ratio~1, |Delta P|=0): ratio=${ratio50}, |Delta P|=${dP50}`
  );

  // Static & +Inf mass guard test
  const infBodies = [
    { pos: [0, 0, 0], mass: Infinity, I: [1, 1, 1], v: [0, 0, 0], w: [0, 0, 0] },
    { pos: [1, 0, 0], mass: 5.0, I: [1, 1, 1], v: [-10, 0, 0], w: [0, 0, 0], static: true }
  ];
  const infOut = runPairwiseRestitutionStep(infBodies, [
    { a: 0, b: 1, n: [-1, 0, 0], ra: [0.5, 0, 0], rb: [-0.5, 0, 0], gap: 0, restitution: 0.9 }
  ]);
  assert.deepEqual(infOut[0].dp, [0, 0, 0]);
  assert.deepEqual(infOut[1].dp, [0, 0, 0]);

  console.log(
    `[PASS] Newton's 3rd Law & angular momentum conservation: 1v3 |Delta P|=${deltaPNormDirect.toExponential(3)}, `
      + `high-speed |Delta P|=${hsNorm.toExponential(3)}, `
      + `64-contact heavy |Delta P|=${heavyDPNorm.toExponential(3)} |Delta J_tot|=${heavyDJNorm.toExponential(3)}, `
      + `50-contact manifold ratio=${ratio50.toFixed(4)} |Delta P|=${dP50.toExponential(3)}`
  );
}

// ============================================================================
// 2. Zero Static Circular SCCs Across ALL of `src/runtime/` (Tarjan SCC)
// ============================================================================
function verifyZeroCircularSccs() {
  const runtimeDir = path.join(REPO_ROOT, 'src/runtime');
  const files = walkFiles(runtimeDir, ['.js', '.mjs']).map((f) => path.normalize(f)).sort();
  const fileSet = new Set(files);
  const staticImportRe =
    /(?:import\s+(?:[\s\S]*?\s+from\s+)?|export\s+(?:\*|\{[\s\S]*?\})\s+from\s+)['"](\.[^'"]+)['"]/g;

  const adj = new Map();
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    const dir = path.dirname(f);
    const deps = new Set();
    let m;
    while ((m = staticImportRe.exec(src))) {
      const target = path.normalize(path.resolve(dir, m[1]));
      if (fileSet.has(target) && target !== f) {
        deps.add(target);
      }
    }
    adj.set(f, [...deps].sort());
  }

  let index = 0;
  const stack = [];
  const onStack = new Set();
  const indices = new Map();
  const lowlink = new Map();
  const circularSccs = [];

  function strongConnect(v) {
    indices.set(v, index);
    lowlink.set(v, index);
    index += 1;
    stack.push(v);
    onStack.add(v);

    for (const w of adj.get(v) || []) {
      if (!indices.has(w)) {
        strongConnect(w);
        lowlink.set(v, Math.min(lowlink.get(v), lowlink.get(w)));
      } else if (onStack.has(w)) {
        lowlink.set(v, Math.min(lowlink.get(v), indices.get(w)));
      }
    }

    if (lowlink.get(v) === indices.get(v)) {
      const scc = [];
      while (true) {
        const w = stack.pop();
        onStack.delete(w);
        scc.push(path.relative(REPO_ROOT, w));
        if (w === v) break;
      }
      if (scc.length > 1) {
        circularSccs.push(scc.sort());
      }
    }
  }

  for (const v of files) {
    if (!indices.has(v)) strongConnect(v);
  }

  assert.equal(
    circularSccs.length,
    0,
    `Expected 0 static circular SCCs across src/runtime/, found ${circularSccs.length}: ${JSON.stringify(circularSccs)}`
  );
  console.log(`[PASS] Tarjan static SCC audit across ${files.length} files in src/runtime/: 0 circular SCCs`);
}

// ============================================================================
// 3. Zero Root Junk, Zero Retired 63-Limb Files, Zero Vite Regex-Strip Hacks,
//    and Parameterized Gas Adapter WGSL
// ============================================================================
function verifyHygieneAndRetiredCleanup() {
  assert.equal(existsSync(path.join(REPO_ROOT, 'sncu.cpuprofile')), false, 'sncu.cpuprofile must be deleted');
  assert.equal(existsSync(path.join(REPO_ROOT, 'oldagents.md')), false, 'oldagents.md must be deleted');

  const retiredRe = /(?:^|\/)(?:sphExactRational(?:Quantity|Projection)Wgsl|sphExactPhaseCarrier(?:Stage|Quantity)Gpu|sphExactPhaseInitialQuantityGpu|sphExactG2pQuantity(?:Gpu|Wgsl)|sphExactHistory(?:P2g|G2p)(?:Gpu|Wgsl)|sphExactHistoryGasVolumeWgsl|sphExactMechanicsRefresh(?:Gpu|Wgsl)|sphExactThermalQuantityGpu|sphExactCarriedReactionGpu|sphExactReactionSourceGpu|sphExactReactionOutput(?:Gpu|Wgsl)|sphExactReactionChemistryBudget(?:Wgsl|Metadata)|sphExactPlacement[A-Za-z0-9_]*|sphExactAerosolQuantities|sphExactVaporAerosol(?:Quantities|Endpoints)Gpu|sphExactResidentProductHistoryWgsl)\.js$/;
  const sphFiles = walkFiles(path.join(REPO_ROOT, 'src/runtime/sph'), ['.js', '.mjs']);
  const remainingRetired = sphFiles.filter((f) => retiredRe.test(f));
  assert.equal(
    remainingRetired.length,
    0,
    `Expected 0 retired 63-limb files in src/runtime/sph/, found ${remainingRetired.length}`
  );

  // Verify zero references in src/ to deleted retired filenames or root junk
  const allSrcFiles = walkFiles(path.join(REPO_ROOT, 'src'), ['.js', '.mjs']);
  for (const f of allSrcFiles) {
    const txt = readFileSync(f, 'utf8');
    assert.equal(txt.includes('sncu.cpuprofile'), false, `Reference to sncu.cpuprofile found in ${f}`);
    assert.equal(txt.includes('oldagents.md'), false, `Reference to oldagents.md found in ${f}`);
    const importMatches = txt.match(/['"]\.\/sphExact[A-Za-z0-9_]+\.js['"]/g) || [];
    for (const m of importMatches) {
      const bare = m.slice(1, -1);
      assert.equal(retiredRe.test(bare), false, `Retired 63-limb import ${bare} still referenced in ${f}`);
    }
  }

  // Verify Vite configs have ZERO regex-strip hacks
  for (const cfg of ['vite.config.mjs', 'vite.pages.config.mjs']) {
    const txt = readFileSync(path.join(REPO_ROOT, cfg), 'utf8');
    for (const banned of [
      'RETIRED_63_LIMB_MODULE_RE',
      'extractModuleExportNames',
      'extractPagesModuleExportNames',
      'stripExportedFunctionBodies',
      'stripPagesExportedFunctionBodies',
      'excludeRetiredProductionRoutes'
    ]) {
      assert.equal(txt.includes(banned), false, `${cfg} must not contain retired regex hack ${banned}`);
    }
  }

  // Verify adapterPipelines in sphSpatialGasLedgerEosGpu.js uses parameterized WGSL (no .split(before) patch loop)
  const gasEosSrc = readFileSync(path.join(REPO_ROOT, 'src/runtime/sph/sphSpatialGasLedgerEosGpu.js'), 'utf8');
  assert.ok(
    gasEosSrc.includes('export function createSphSpatialGasLedgerCandidateUnionAdapterWgsl'),
    'sphSpatialGasLedgerEosGpu.js must expose parameterized createSphSpatialGasLedgerCandidateUnionAdapterWgsl'
  );
  assert.equal(
    gasEosSrc.includes('Original gas adapter changed:'),
    false,
    'adapterPipelines must not use fragile string-patching loop'
  );

  // Verify vite.pages.config.mjs has worktree sibling '../../../' lookup matching vite.config.mjs
  const vitePagesTxt = readFileSync(path.join(REPO_ROOT, 'vite.pages.config.mjs'), 'utf8');
  assert.ok(vitePagesTxt.includes("'../../../'"), 'vite.pages.config.mjs must include ../../../ worktree sibling lookup');

  // Verify iron_ice_quench_sse1_bench.py has no hardcoded agent scratch path
  const benchPyTxt = readFileSync(path.join(REPO_ROOT, 'ulg-core/bench/iron_ice_quench_sse1_bench.py'), 'utf8');
  assert.equal(benchPyTxt.includes('/Users/tyr/.gemini/'), false, 'iron_ice_quench_sse1_bench.py must not hardcode agent scratch path');

  // Verify zero @workgroup_size(1) in schroederSpatialThermalProposalsGpu.js & webgpuRadixScanUnique.js
  for (const rel of [
    'src/runtime/sph/schroederSpatialThermalProposalsGpu.js',
    'src/runtime/webgpuRadixScanUnique.js'
  ]) {
    const src = readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    assert.equal(/@workgroup_size\s*\(\s*1\s*(?:,\s*1\s*(?:,\s*1\s*)?)?\)/.test(src), false, `${rel} must have zero @workgroup_size(1) kernels`);
  }

  console.log('[PASS] Repo hygiene: 0 junk files, 0 retired 63-limb files, 0 Vite regex hacks, clean gas adapter template, 0 wg(1) in thermal/radix');
}

// ============================================================================
// 4. Worktree-Safe `scripts/stage-service-assets.mjs` Execution
// ============================================================================
function verifyStageServiceAssets() {
  const stdout = execFileSync(
    process.execPath,
    [path.join(REPO_ROOT, 'scripts/stage-service-assets.mjs'), '--dry-run', '--json'],
    { cwd: REPO_ROOT, encoding: 'utf8' }
  );
  const summary = JSON.parse(stdout);
  assert.equal(summary.schema, 'ulg.service-assets.staging.v0');
  assert.equal(summary.dryRun, true);
  assert.ok(Array.isArray(summary.staged) && summary.staged.length >= 6);
  const ulgCoreAssets = summary.staged.filter(
    (item) => item.action === 'would-copy' && String(item.source || '').includes('/ulg-core/generated/')
  );
  const names = ulgCoreAssets.map((item) => path.basename(item.source)).sort();
  assert.deepEqual(names, [
    'libirrep_core.mjs',
    'libirrep_core.wasm',
    'sbnn_surrogate.mjs',
    'sbnn_surrogate.wasm',
    'ulg_mpm_emitter.mjs',
    'ulg_mpm_emitter.wasm'
  ]);
  console.log(`[PASS] stage-service-assets.mjs --dry-run exited 0 (projectsRoot=${summary.projectsRoot}, 6/6 ulg-core WASM assets located)`);
}

// ============================================================================
// 5. ADR-0006 & ADR-0007 Schemas, Scoped Architecture Regexes & Plan Archive
// ============================================================================
function verifyGovernanceAndAdrs() {
  const requiredKeys = [
    'consequences',
    'context',
    'created_at',
    'decision',
    'id',
    'links',
    'schema_version',
    'status',
    'tags',
    'title',
    'updated_at'
  ];
  const adrs = [
    ['ADR-0006', '.icc/adrs/ADR-0006-ulg-core-view-apps-separation-and-public-abi.json', 'plan/notes/ADR-0006-ulg-core-view-apps-separation-and-public-abi.md'],
    ['ADR-0007', '.icc/adrs/ADR-0007-atoms-to-qubits-to-silicon-codesign-contracts.json', 'plan/notes/ADR-0007-atoms-to-qubits-to-silicon-codesign-contracts.md']
  ];
  for (const [expectedId, jsonRel, mdRel] of adrs) {
    const parsed = JSON.parse(readFileSync(path.join(REPO_ROOT, jsonRel), 'utf8'));
    assert.deepEqual(Object.keys(parsed).sort(), requiredKeys, `${jsonRel} must match ADR-0001..0005 flat schema`);
    assert.equal(parsed.id, expectedId);
    assert.equal(parsed.schema_version, '1.0');
    assert.equal(parsed.status, 'accepted');
    assert.ok(Array.isArray(parsed.tags) && parsed.tags.length > 0);
    assert.ok(existsSync(path.join(REPO_ROOT, mdRel)), `Missing markdown ADR note: ${mdRel}`);
  }

  // Verify .icc/architecture-model.yaml no longer has the 4 unanchored false-positive regexes
  const archModel = readFileSync(path.join(REPO_ROOT, '.icc/architecture-model.yaml'), 'utf8');
  for (const unanchored of [
    'pattern: "clamp\\\\("',
    'pattern: "101325\\\\.0"',
    'pattern: "0\\\\.72"',
    'pattern: "1967000"'
  ]) {
    assert.equal(archModel.includes(unanchored), false, `Unanchored false-positive regex still present: ${unanchored}`);
  }

  // Verify plan/ARCHIVE-INDEX.md exists and is linked from plan/CURRENT-PLAN.md
  const archiveIndex = readFileSync(path.join(REPO_ROOT, 'plan/ARCHIVE-INDEX.md'), 'utf8');
  const currentPlan = readFileSync(path.join(REPO_ROOT, 'plan/CURRENT-PLAN.md'), 'utf8');
  assert.ok(currentPlan.includes('ARCHIVE-INDEX.md'), 'plan/CURRENT-PLAN.md must link plan/ARCHIVE-INDEX.md');
  assert.ok(archiveIndex.includes('ADR-0006-ulg-core-view-apps-separation-and-public-abi.md'));
  assert.ok(archiveIndex.includes('ADR-0007-atoms-to-qubits-to-silicon-codesign-contracts.md'));

  console.log('[PASS] Governance: ADR-0006 & ADR-0007 JSON/MD valid, architecture-model regexes scoped, plan/ARCHIVE-INDEX.md linked');
}

verifyWorkshopNewton3();
verifyZeroCircularSccs();
verifyHygieneAndRetiredCleanup();
verifyStageServiceAssets();
verifyGovernanceAndAdrs();
console.log('ALL PHASE 0 HYGIENE, ZERO-SCC, AND NEWTON-3 VERIFICATION CHECKS PASSED!');
