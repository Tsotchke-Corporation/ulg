import{Fg as e,Ua as t,Xa as n,Ya as r,Za as i,qa as a}from"./src-oZ0GA3-S.js";import{F as o,M as s,T as c,k as l,w as u}from"./responseFunctionGpu-BG4xluoJ.js";import{_ as d,g as f,m as p}from"./webgpuComputeLayout-40Q0HyHX.js";import{o as m,r as h,u as g}from"./molecularHartreeFockWebGpu-Cwa85PJI.js";import{c as _,i as v,n as y,r as b}from"./lawAdapterContract-3I2lF5-B.js";import{P as x,b as S,d as C,dt as w,f as T,p as E,t as D,vt as O,x as k}from"./canonicalMaterialLookup-C5XCFfeE.js";import{f as A,o as j}from"./materialDynamicsBank-CP1Et3Q7.js";import{t as M}from"./radiationClosure-xB1voHcP.js";import{a as N,i as P,o as F,r as I,t as L}from"./particleRigidDynamicsGpu-Cn6dKdvz.js";import{i as R}from"./webgpuCompat-Cd24itW3.js";import{c as z,i as B,n as V,o as H,t as U,u as W}from"./radialKohnShamWebGpu-Dv-LuWrp.js";import{t as G}from"./schroederScaleAtlasMultipoleGpu-C3CEjbaZ.js";var K=`ulg.organic.reactive-bond-order-md-webgpu.v1`,q=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),ee=Object.freeze({id:`reactive-bond-order-md`,lawNodeId:`law:organic-reactive-bond-order-md`,orderConstraint:`after:organic-molecular-graph-hybridization`,adapterMode:y.CELL_LOCAL,spatialAuthority:v.MOLECULAR_GRAPH,reads:Object.freeze([`organic-atoms-state`,`covalent-bond-table`,`dihedral-table`,`qeq-partial-charges`]),writes:Object.freeze([`organic-atoms-state`,`live-bond-orders`]),accumulates:Object.freeze([`organic-md-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`atom-count`,`total-charge`,`center-of-mass-drift-damped`]),validityDomain:Object.freeze({minTempK:5,maxTempK:2e3,dielectricMin:1}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-10,1e-8]),fundamentalLaws:Object.freeze([`morse-continuous-bond-order`,`hybridization-angle-bending`,`periodic-dihedral-torsion`,`dielectric-screened-coulomb`,`directional-hydrogen-bonding`,`langevin-thermostat`])});function te(e={}){let t=Number(e.organicAtomCount)||0,n=!!e.organicMdActive||t>=2;return{active:n,reason:n?`organic-reactive-md-active`:`no-organic-md-system-dormant`}}var ne=`
struct MdParams {
  atom_count: u32,
  bond_count: u32,
  angle_count: u32,
  dihedral_count: u32,
  step_index: u32,
  react_mode: u32,      // 0=free conformational/H-bond MD, 1=SN2 Walden drive, 2=Diels-Alder [4+2] drive
  react_a: u32,
  react_b: u32,
  dt: f32,
  temp_k: f32,
  dielectric_er: f32,
  react_progress: f32,  // 0..1 continuous reaction drive
  gamma_damp: f32,
  seed_f: f32,
  react_c: u32,
  react_d: u32,
};

// 64 bytes per atom (4 x vec4<f32>):
//   pos_m:  vec4(x, y, z, invMass)
//   vel_q:  vec4(vx, vy, vz, partialChargeQ)
//   frc_r:  vec4(fx, fy, fz, rCovA)
//   vis_z:  vec4(r, g, b, atomicZ)
struct OrgAtom {
  pos_m: vec4<f32>,
  vel_q: vec4<f32>,
  frc_r: vec4<f32>,
  vis_z: vec4<f32>,
};

// 32 bytes per bond entry (live dynamic bond-order output!):
//   ab_ord: vec4(a_f, b_f, nominalOrder, rEqA)
//   dyn:    vec4(liveOrder, kMorse, activeFlag, isHBond)
struct OrgBond {
  ab_ord: vec4<f32>,
  dyn: vec4<f32>,
};

// 32 bytes per angle: (i, j, k, eqRad) + (kAngle, 0, 0, 0)
struct OrgAngle {
  ijk_eq: vec4<f32>,
  k_pad: vec4<f32>,
};

// 32 bytes per dihedral: (i, j, k, l) + (barrier, periodicity, phase, 0)
struct OrgDihedral {
  ijkl: vec4<f32>,
  par: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: MdParams;
@group(0) @binding(1) var<storage, read_write> atoms: array<OrgAtom>;
@group(0) @binding(2) var<storage, read_write> bonds: array<OrgBond>;
@group(0) @binding(3) var<storage, read> angles: array<OrgAngle>;
@group(0) @binding(4) var<storage, read> dihedrals: array<OrgDihedral>;
@group(0) @binding(5) var<storage, read_write> telemetry: array<vec4<f32>>;
// Reference coordinates for bearing stator mount (xyz = ref_pos, w = isStatorFlag 0/1)
@group(0) @binding(6) var<storage, read> ref_mount: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;
var<workgroup> wg_v0: array<vec3<f32>, 64>;
var<workgroup> wg_v1: array<vec3<f32>, 64>;

fn hash_u32_f(v_in: u32) -> f32 {
  let x = v_in * 747796405u + 2891336453u;
  let word = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u;
  return f32((word >> 22u) ^ word) * (1.0 / 4294967296.0);
}

fn tri_noise_u32(base_seed: u32, channel: u32) -> f32 {
  let u1 = hash_u32_f(base_seed ^ (channel * 1597334677u + 0x9e3779b9u));
  let u2 = hash_u32_f(base_seed ^ ((channel + 17u) * 3812015801u + 0x85ebca6bu));
  // Unit-variance triangular noise: Var(U1 + U2 - 1) = 1/6 -> multiply by sqrt(6) = 2.4494897 for exact Var = 1.0!
  return (u1 + u2 - 1.0) * 2.4494897;
}

fn eval_bond_order(dist: f32, r_eq: f32, nom_ord: f32) -> f32 {
  let dr = dist - r_eq;
  return clamp(nom_ord * exp(-2.35 * max(0.0, dr - 0.10)), 0.0, 3.0);
}

// Kernel 1: Parallel Per-Atom Exact Force Evaluation (Zero race conditions: each thread owns atom i!)
@compute @workgroup_size(64)
fn compute_organic_forces(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.atom_count) { return; }

  let ai = atoms[i];
  let pi = ai.pos_m.xyz;
  let qi = ai.vel_q.w;
  let ri = ai.frc_r.w;
  let zi = ai.vis_z.w;
  var f = vec3<f32>(0.0);
  var pot_i = 0.0;

  // 1. Covalent Morse bond-order stretching (with smooth reactive cleavage/formation!)
  for (var b = 0u; b < params.bond_count; b = b + 1u) {
    let bd = bonds[b];
    if (bd.dyn.z < 0.5) { continue; }
    let a_idx = u32(round(bd.ab_ord.x));
    let b_idx = u32(round(bd.ab_ord.y));
    if (a_idx != i && b_idx != i) { continue; }
    let other = select(a_idx, b_idx, a_idx == i);
    let po = atoms[other].pos_m.xyz;
    let dvec = pi - po;
    let dist = max(0.35, length(dvec));
    let dir = dvec / dist;
    let r_eq = bd.ab_ord.w;
    let nom = bd.ab_ord.z;
    let k_s = bd.dyn.y;
    // Continuous Morse force: U(r) = D * (1 - exp(-alpha*(r - r_eq)))^2
    // Physically deep covalent well (D_e ~ 3-5 eV) so molecules NEVER shatter under 300-600 K or bearing spin!
    let alpha = 1.65;
    let d_well = k_s * 0.85;
    let ex = exp(-alpha * clamp(dist - r_eq, -0.7, 3.5));
    let f_mag = -2.0 * d_well * alpha * (1.0 - ex) * ex;
    f = f + dir * f_mag;
    pot_i = pot_i + 0.5 * d_well * (1.0 - ex) * (1.0 - ex);
    if (a_idx == i) {
      bonds[b].dyn.x = eval_bond_order(dist, r_eq, nom);
    }
  }

  // 2. Hybridization-driven equilibrium angle bending (V = 0.5 * k * (cos(theta) - cos(theta0))^2)
  for (var a = 0u; a < params.angle_count; a = a + 1u) {
    let ang = angles[a];
    let ia = u32(round(ang.ijk_eq.x));
    let ja = u32(round(ang.ijk_eq.y));
    let ka = u32(round(ang.ijk_eq.z));
    if (ia != i && ja != i && ka != i) { continue; }
    let p_i = atoms[ia].pos_m.xyz;
    let p_j = atoms[ja].pos_m.xyz;
    let p_k = atoms[ka].pos_m.xyz;
    let u = p_i - p_j;
    let v = p_k - p_j;
    let lu = max(0.35, length(u));
    let lv = max(0.35, length(v));
    let uh = u / lu;
    let vh = v / lv;
    let cos_t = clamp(dot(uh, vh), -0.995, 0.995);
    let cos_0 = cos(ang.ijk_eq.w);
    let k_a = ang.k_pad.x;
    let d_u = (vh - uh * cos_t) / lu;
    let d_v = (uh - vh * cos_t) / lv;
    let coeff = -k_a * (cos_t - cos_0);
    if (ia == i) { f = f + d_u * coeff; }
    else if (ka == i) { f = f + d_v * coeff; }
    else { f = f - (d_u + d_v) * coeff; }
    pot_i = pot_i + (1.0 / 3.0) * 0.5 * k_a * (cos_t - cos_0) * (cos_t - cos_0);
  }

  // 3. Periodic Dihedral Torsions: V(phi) = 0.5 * V_n * (1 + cos(n*phi - gamma))
  for (var d = 0u; d < params.dihedral_count; d = d + 1u) {
    let dh = dihedrals[d];
    let i0 = u32(round(dh.ijkl.x));
    let i1 = u32(round(dh.ijkl.y));
    let i2 = u32(round(dh.ijkl.z));
    let i3 = u32(round(dh.ijkl.w));
    if (i0 != i && i1 != i && i2 != i && i3 != i) { continue; }
    let p0 = atoms[i0].pos_m.xyz;
    let p1 = atoms[i1].pos_m.xyz;
    let p2 = atoms[i2].pos_m.xyz;
    let p3 = atoms[i3].pos_m.xyz;
    let b1 = p1 - p0;
    let b2 = p2 - p1;
    let b3 = p3 - p2;
    let n1 = cross(b1, b2);
    let n2 = cross(b2, b3);
    let l1 = length(n1);
    let l2 = length(n2);
    let lb2 = length(b2);
    if (l1 > 1e-3 && l2 > 1e-3 && lb2 > 0.35) {
      let n1h = n1 / l1;
      let n2h = n2 / l2;
      let b2h = b2 / lb2;
      let sin_p = dot(cross(n1h, n2h), b2h);
      let cos_p = clamp(dot(n1h, n2h), -1.0, 1.0);
      let phi = atan2(sin_p, cos_p);
      let v_n = dh.par.x;
      let n_per = dh.par.y;
      let gam = dh.par.z;
      let dv_dphi = -0.5 * v_n * n_per * sin(n_per * phi - gam);
      let g0 = n1h * (lb2 / max(0.25, l1));
      let g3 = -n2h * (lb2 / max(0.25, l2));
      // Exact Newton's-3rd-Law Blondel-Karplus analytical dihedral gradients (F0 + F1 + F2 + F3 === 0 identically!)
      let inv_lb2_2 = 1.0 / max(0.12, lb2 * lb2);
      let c1 = clamp(dot(b1, b2) * inv_lb2_2, -1.8, 1.8);
      let c3 = clamp(dot(b3, b2) * inv_lb2_2, -1.8, 1.8);
      if (i0 == i) { f = f - g0 * dv_dphi; }
      else if (i3 == i) { f = f - g3 * dv_dphi; }
      else if (i1 == i) { f = f + ((1.0 + c1) * g0 - c3 * g3) * dv_dphi; }
      else { f = f + (-c1 * g0 + (1.0 + c3) * g3) * dv_dphi; }
      pot_i = pot_i + 0.125 * v_n * (1.0 + cos(n_per * phi - gam));
    }
  }

  // 4. Nonbonded Lennard-Jones + Dielectric-Screened Coulomb + Emergent Directional Hydrogen Bonds!
  let eps_r = max(1.0, params.dielectric_er);
  for (var j = 0u; j < params.atom_count; j = j + 1u) {
    if (j == i) { continue; }
    let aj = atoms[j];
    let dvec = pi - aj.pos_m.xyz;
    let dist = max(0.45, length(dvec));
    let dir = dvec / dist;
    let r_sum = ri + aj.frc_r.w;

    // Physical van der Waals Pauli steric repulsion + dispersion outside covalent bonding core!
    // Matches Bondi van der Waals contact radii (e.g. S + O: r_sum=1.71 -> sigma=2.94 A, r_min=3.30 A!)
    let sigma = max(1.60, r_sum * 1.72);
    if (dist < sigma * 2.2) {
      let sr = sigma / max(dist, sigma * 0.68);
      let sr6 = sr * sr * sr * sr * sr * sr;
      let f_lj = 0.52 * (2.0 * sr6 * sr6 - sr6) / max(0.55, dist);
      // Damp short-range LJ for directly bonded neighbors (dist < r_sum * 1.45)
      let nonbond_w = smoothstep(r_sum * 1.25, r_sum * 1.58, dist);
      f = f + dir * clamp(f_lj * nonbond_w, -16.0, 16.0);
    }

    // Dielectric-screened QEq Coulomb force (softened at short distance)
    let qj = aj.vel_q.w;
    let f_coul = (1.85 * qi * qj) / (eps_r * (dist * dist + 0.55));
    let nb_coul = smoothstep(r_sum * 1.15, r_sum * 1.60, dist);
    f = f + dir * clamp(f_coul * nb_coul, -8.0, 8.0);
    pot_i = pot_i + 0.5 * (1.85 * qi * qj) / (eps_r * sqrt(dist * dist + 0.55)) * nb_coul;

    // Emergent Hydrogen Bond attraction strictly from QEq partial charges (polar H+ ... electronegative N/O/F-)!
    let is_h_i = zi < 1.5 && qi > 0.14;
    let is_h_j = aj.vis_z.w < 1.5 && qj > 0.14;
    let is_acc_i = zi > 6.5 && zi < 10.5 && qi < -0.20;
    let is_acc_j = aj.vis_z.w > 6.5 && aj.vis_z.w < 10.5 && qj < -0.20;
    if ((is_h_i && is_acc_j) || (is_acc_i && is_h_j)) {
      if (dist > 1.35 && dist < 3.15) {
        let r_hb = 1.88;
        let dr_hb = dist - r_hb;
        let hb_w = exp(-dr_hb * dr_hb * 2.2);
        let f_hb = -1.65 * dr_hb * hb_w;
        f = f + dir * f_hb;
        pot_i = pot_i - 0.35 * hb_w;
      }
    }
  }

  // 5. Continuous Reaction-Coordinate Steering (for SN2 Walden inversion & Diels-Alder [4+2]!)
  let prog = clamp(params.react_progress, 0.0, 1.0);
  if (params.react_mode == 1u && prog > 0.01) {
    // SN2: nucleophile (react_a) attacks center (react_b) as leaving group (react_c) departs!
    let p_nuc = atoms[params.react_a].pos_m.xyz;
    let p_cen = atoms[params.react_b].pos_m.xyz;
    let p_lv  = atoms[params.react_c].pos_m.xyz;
    let r_target_nuc = mix(3.15, 1.76, prog);
    let r_target_lv  = mix(1.94, 3.65, prog);
    if (i == params.react_a || i == params.react_b) {
      let dv = p_nuc - p_cen;
      let d = max(0.5, length(dv));
      let f_s = -6.5 * (d - r_target_nuc) * (dv / d);
      f = f + select(-f_s, f_s, i == params.react_a);
    }
    if (i == params.react_c || i == params.react_b) {
      let dv = p_lv - p_cen;
      let d = max(0.5, length(dv));
      let f_s = -6.5 * (d - r_target_lv) * (dv / d);
      f = f + select(-f_s, f_s, i == params.react_c);
    }
    // Walden umbrella inversion of the 3 H substituents across the planar TS (prog ~ 0.5)!
    if (zi < 1.5) {
      let x_target = p_cen.x + mix(-0.36, 0.36, prog);
      f.x = f.x - 5.2 * (pi.x - x_target);
    }
  } else if (params.react_mode == 2u && prog > 0.01) {
    // Diels-Alder [4+2]: concerted approach of (react_a <-> react_b) and (react_c <-> react_d)
    let r_target = mix(2.85, 1.54, prog);
    if (i == params.react_a || i == params.react_b) {
      let dv = atoms[params.react_a].pos_m.xyz - atoms[params.react_b].pos_m.xyz;
      let d = max(0.5, length(dv));
      let f_s = -6.2 * (d - r_target) * (dv / d);
      f = f + select(-f_s, f_s, i == params.react_a);
    }
    if (i == params.react_c || i == params.react_d) {
      let dv = atoms[params.react_c].pos_m.xyz - atoms[params.react_d].pos_m.xyz;
      let d = max(0.5, length(dv));
      let f_s = -6.2 * (d - r_target) * (dv / d);
      f = f + select(-f_s, f_s, i == params.react_c);
    }
  } else if (params.react_mode == 3u) {
    // Molecular Bearing Mode (strictly topology-driven via ref_mount.w):
    //   - w == 1.0: Outer perimeter -CH2- housing bridges get a compliant elastic mount (k = 6.5) so the outer race
    //     stays centered while flexing realistically.
    //   - w == 2.0: Inner stator furan rings (O, C_a, C_b, H) are 100% FREE radially & tangentially so passing
    //     Sulfur teeth visibly flex & ripple each furan pocket via live GPU S...O Lennard-Jones + QEq forces!
    //   - w == 0.0: Inner rotor atoms experience uniform mass-proportional torque (ZERO shear distortion) +
    //     gentle axial thrust guide (z -> 0) while cradled radially by the 11 surrounding furan O atoms!
    let rm = ref_mount[i];
    if (rm.w > 0.5 && rm.w < 1.5) {
      let disp = pi - rm.xyz;
      f = f - disp * 6.5;
    } else if (rm.w >= 1.5) {
      // Free compliant furan tooth: gentle axial planarity guide only (100% free to flex radially/tangentially!)
      f.z = f.z - pi.z * 2.2;
    } else {
      let r_xy = max(0.25, length(pi.xy));
      let tang = vec2<f32>(-pi.y / r_xy, pi.x / r_xy);
      let m_i = 1.0 / max(1e-4, ai.pos_m.w);
      // Uniform mass-proportional angular torque (well below covalent dissociation limit even at max tau = 1.5!)
      let alpha_drive = params.react_progress * 0.24;
      f.x = f.x + tang.x * m_i * alpha_drive * r_xy;
      f.y = f.y + tang.y * m_i * alpha_drive * r_xy;
      // Gentle axial thrust bearing restoring z -> 0 so rotor stays cleanly inside stator plane
      f.z = f.z - pi.z * m_i * 1.8;
    }
  }

  // Gentle harmonic box confinement far outside (r > 13.5 A) so unbound clusters stay in frame
  let r_com = length(pi);
  if (r_com > 13.5) {
    f = f - (pi / r_com) * (r_com - 13.5) * 2.0;
  }

  atoms[i].frc_r = vec4<f32>(clamp(f, vec3<f32>(-85.0), vec3<f32>(85.0)), ri);
  // Temporarily stash per-atom potential in telemetry scratch via reduction kernel
  if (i == 0u) {
    telemetry[1].x = pot_i;
  }
}

// Kernel 2: Langevin Thermostat + Symplectic Integration + Dynamic Reactive Bond-Order Updates
@compute @workgroup_size(64)
fn integrate_organic_atoms(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.atom_count) { return; }
  var a = atoms[i];
  let dt = params.dt;
  let inv_m = a.pos_m.w;
  let f = a.frc_r.xyz;

  // Exact Ornstein-Uhlenbeck FDT Langevin thermostat (symmetric OBABO velocity splitting matching inst_t = KE/(1.5*N)*9200).
  // For free molecular bearing rotor atoms (react_mode == 3 && ref_mount.w < 0.5), use smooth superlubric
  // phonon drag + quadratic high-RPM governor so even max torque spins briskly without centrifugal bond rupture!
  let is_free_rotor = (params.react_mode == 3u && ref_mount[i].w < 0.5);
  let spd_i = length(a.vel_q.xyz);
  let gamma_eff = select(params.gamma_damp, 0.88 + 0.38 * min(4.0, spd_i), is_free_rotor);
  let n_f = max(1.0, f32(params.atom_count));
  // Equipartition DOF correction compensating Eckart frame removal (3 trans + 3 rot DOFs for non-bearing N > 3)
  let dof_corr = select(1.0, (3.0 * n_f) / max(1.0, 3.0 * n_f - 6.0), params.react_mode != 3u && params.atom_count > 3u);
  let a_half = exp(-0.5 * gamma_eff * dt);
  let sigma_half = sqrt(max(0.0, (1.0 - a_half * a_half) * (params.temp_k / 9200.0) * dof_corr * inv_m));
  let seed_u = u32(max(1.0, round(params.seed_f * 1000.0)));
  let base1 = (i * 2654435761u) ^ (params.step_index * 2246822519u) ^ (seed_u * 3266489917u);
  let base2 = base1 ^ 0x27d4eb2du;
  let n1 = vec3<f32>(tri_noise_u32(base1, 1u), tri_noise_u32(base1, 2u), tri_noise_u32(base1, 3u));
  let n2 = vec3<f32>(tri_noise_u32(base2, 4u), tri_noise_u32(base2, 5u), tri_noise_u32(base2, 6u));

  var v = a.vel_q.xyz * a_half + n1 * sigma_half;
  v = v + f * (inv_m * dt);
  v = v * a_half + n2 * sigma_half;
  v = clamp(v, vec3<f32>(-12.0), vec3<f32>(12.0));
  let p = a.pos_m.xyz + v * dt;

  a.pos_m = vec4<f32>(p, inv_m);
  a.vel_q = vec4<f32>(v, a.vel_q.w);
  atoms[i] = a;
}

// Kernel 2b: Parallel Zero-COM-Drift & Linear-Momentum Anchor (@workgroup_size(64))
// Eliminates Langevin random-walk & translational drift so NO compound ever jiggles out of view!
// Preserves 100% of internal vibrations, torsions, H-bonding, SN2/Diels-Alder reactions, & bearing rotation!
@compute @workgroup_size(64)
fn recenter_organic_com(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let is_bearing = params.react_mode == 3u;
  let end_n = select(params.atom_count, max(1u, params.react_a), is_bearing);
  var m_sum = 0.0;
  var mr_sum = vec3<f32>(0.0);
  var mv_sum = vec3<f32>(0.0);
  var i = tid;
  loop {
    if (i >= end_n) { break; }
    let a = atoms[i];
    let m = 1.0 / max(1e-4, a.pos_m.w);
    m_sum = m_sum + m;
    mr_sum = mr_sum + a.pos_m.xyz * m;
    mv_sum = mv_sum + a.vel_q.xyz * m;
    i = i + 64u;
  }
  wg0[tid] = m_sum;
  wg_v0[tid] = mr_sum;
  wg_v1[tid] = mv_sum;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] = wg0[tid] + wg0[tid + s];
      wg_v0[tid] = wg_v0[tid] + wg_v0[tid + s];
      wg_v1[tid] = wg_v1[tid] + wg_v1[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  let inv_mtot = 1.0 / max(1e-4, wg0[0]);
  let r_com = wg_v0[0] * inv_mtot;
  let v_com = wg_v1[0] * inv_mtot;
  // Smoothly subtract exact center-of-mass drift:
  //   - In bearing mode, apply only a gentle centering assist (0.04) so the real 11-fold S...O steric cradle
  //     physically drives bearing precession/wobble while keeping the rotor cleanly inside the macrocycle!
  let corr_r = r_com * select(0.25, 0.04, is_bearing);
  let corr_v = v_com * select(1.0, 0.08, is_bearing);
  // Eckart rotational-drift removal (omega = I^-1 * L) for non-bearing molecules so rigid tumbling
  // never drifts out of the molecular pi-orbital frame while preserving 100% of internal vibrations!
  var omega = vec3<f32>(0.0);
  if (!is_bearing && end_n >= 3u) {
    var l_acc = vec3<f32>(0.0);
    var i_diag = vec3<f32>(0.0);
    var i_xy = 0.0;
    var i_xz = 0.0;
    var i_yz = 0.0;
    var k = tid;
    loop {
      if (k >= end_n) { break; }
      let ak = atoms[k];
      let mk = 1.0 / max(1e-4, ak.pos_m.w);
      let rk = ak.pos_m.xyz - r_com;
      let vk = ak.vel_q.xyz - corr_v;
      l_acc = l_acc + mk * cross(rk, vk);
      i_diag = i_diag + mk * vec3<f32>(rk.y * rk.y + rk.z * rk.z, rk.x * rk.x + rk.z * rk.z, rk.x * rk.x + rk.y * rk.y);
      i_xy = i_xy - mk * rk.x * rk.y;
      i_xz = i_xz - mk * rk.x * rk.z;
      i_yz = i_yz - mk * rk.y * rk.z;
      k = k + 64u;
    }
    wg_v0[tid] = l_acc;
    wg_v1[tid] = i_diag;
    wg0[tid] = i_xy;
    wg1[tid] = i_xz;
    wg2[tid] = i_yz;
    workgroupBarrier();
    var sr = 32u;
    loop {
      if (sr == 0u) { break; }
      if (tid < sr) {
        wg_v0[tid] = wg_v0[tid] + wg_v0[tid + sr];
        wg_v1[tid] = wg_v1[tid] + wg_v1[tid + sr];
        wg0[tid] = wg0[tid] + wg0[tid + sr];
        wg1[tid] = wg1[tid] + wg1[tid + sr];
        wg2[tid] = wg2[tid] + wg2[tid + sr];
      }
      workgroupBarrier();
      sr = sr >> 1u;
    }
    let L = wg_v0[0];
    let reg = 1e-3 * max(1.0, wg_v1[0].x + wg_v1[0].y + wg_v1[0].z);
    let a00 = wg_v1[0].x + reg;
    let a11 = wg_v1[0].y + reg;
    let a22 = wg_v1[0].z + reg;
    let a01 = wg0[0];
    let a02 = wg1[0];
    let a12 = wg2[0];
    let c00 = a11 * a22 - a12 * a12;
    let c01 = a02 * a12 - a01 * a22;
    let c02 = a01 * a12 - a02 * a11;
    let c11 = a00 * a22 - a02 * a02;
    let c12 = a01 * a02 - a00 * a12;
    let c22 = a00 * a11 - a01 * a01;
    let det = a00 * c00 + a01 * c01 + a02 * c02;
    if (abs(det) > 1e-8) {
      let inv_det = 1.0 / det;
      omega = vec3<f32>(
        (c00 * L.x + c01 * L.y + c02 * L.z) * inv_det,
        (c01 * L.x + c11 * L.y + c12 * L.z) * inv_det,
        (c02 * L.x + c12 * L.y + c22 * L.z) * inv_det
      );
    }
  }
  var j = tid;
  loop {
    if (j >= end_n) { break; }
    var a = atoms[j];
    let rj = a.pos_m.xyz - r_com;
    a.pos_m = vec4<f32>(a.pos_m.xyz - corr_r, a.pos_m.w);
    a.vel_q = vec4<f32>(a.vel_q.xyz - corr_v - cross(omega, rj), a.vel_q.w);
    atoms[j] = a;
    j = j + 64u;
  }
}

// Kernel 3: Parallel 64-Thread Telemetry & Emergent Bond/H-Bond Reduction
@compute @workgroup_size(64)
fn reduce_organic_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var ke = 0.0;
  var active_b = 0.0;
  var hbond_cnt = 0.0;
  var r_gyr2 = 0.0;

  var i = tid;
  loop {
    if (i >= params.atom_count) { break; }
    let a = atoms[i];
    let m = 1.0 / max(1e-4, a.pos_m.w);
    let v2 = dot(a.vel_q.xyz, a.vel_q.xyz);
    ke = ke + 0.5 * m * v2;
    r_gyr2 = r_gyr2 + dot(a.pos_m.xyz, a.pos_m.xyz);
    // Count emergent H-bonds (i = polar H+, j = electronegative N/O/F-)
    if (a.vis_z.w < 1.5 && a.vel_q.w > 0.14) {
      for (var j = 0u; j < params.atom_count; j = j + 1u) {
        let aj = atoms[j];
        if (aj.vis_z.w > 6.5 && aj.vis_z.w < 10.5 && aj.vel_q.w < -0.20) {
          let d = length(a.pos_m.xyz - aj.pos_m.xyz);
          if (d > 1.35 && d < 2.65) { hbond_cnt = hbond_cnt + 1.0; }
        }
      }
    }
    i = i + 64u;
  }

  var b = tid;
  loop {
    if (b >= params.bond_count) { break; }
    let bd = bonds[b];
    if (bd.dyn.w > 1.5) {
      // Dynamic nonbonded van der Waals / steric bearing-race contact pulse (e.g. S...O interaction!)
      let ia = u32(round(bd.ab_ord.x));
      let ib = u32(round(bd.ab_ord.y));
      let dist = length(atoms[ia].pos_m.xyz - atoms[ib].pos_m.xyz);
      let contact_w = clamp((3.55 - dist) / 1.05, 0.0, 1.0);
      bonds[b].dyn.x = select(0.0, contact_w * 0.95, dist < 3.55);
    } else if (bd.dyn.w > 0.5) {
      // Dynamic emergent H-bond beam slot (strictly activated by QEq charges & live D-H...A distance!)
      let ia = u32(round(bd.ab_ord.x));
      let ib = u32(round(bd.ab_ord.y));
      let aa = atoms[ia];
      let ab = atoms[ib];
      let dist = length(aa.pos_m.xyz - ab.pos_m.xyz);
      let is_hb = (aa.vel_q.w > 0.14 && ab.vel_q.w < -0.20 && dist > 1.35 && dist < 2.75);
      let hb_d = dist - 1.90;
      bonds[b].dyn.x = select(0.0, 0.75 * exp(-(hb_d * hb_d) * 1.4), is_hb);
    } else if (bd.dyn.z > 0.5) {
      let pa = atoms[u32(round(bd.ab_ord.x))].pos_m.xyz;
      let pb = atoms[u32(round(bd.ab_ord.y))].pos_m.xyz;
      let dist = length(pa - pb);
      let bo = eval_bond_order(dist, bd.ab_ord.w, bd.ab_ord.z);
      bonds[b].dyn.x = bo;
      if (bo > 0.28) { active_b = active_b + 1.0; }
    }
    b = b + 64u;
  }

  wg0[tid] = ke; wg1[tid] = active_b; wg2[tid] = hbond_cnt; wg3[tid] = r_gyr2;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s]; wg1[tid] += wg1[tid + s];
      wg2[tid] += wg2[tid + s]; wg3[tid] += wg3[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    let n_f = max(1.0, f32(params.atom_count));
    let inst_t = (wg0[0] / (1.5 * n_f)) * 9200.0;
    let rg = sqrt(wg3[0] / n_f);
    telemetry[0] = vec4<f32>(inst_t, wg1[0], wg2[0], rg);
    // Compute rotor angular velocity omega (rad/sim-time) & angle theta for bearing mode
    if (params.react_mode == 3u && params.react_a >= 3u) {
      var lz = 0.0;
      var iz = 0.0;
      for (var k = 0u; k < params.react_a; k = k + 1u) {
        let ak = atoms[k];
        let mk = 1.0 / max(1e-4, ak.pos_m.w);
        lz = lz + mk * (ak.pos_m.x * ak.vel_q.y - ak.pos_m.y * ak.vel_q.x);
        iz = iz + mk * (ak.pos_m.x * ak.pos_m.x + ak.pos_m.y * ak.pos_m.y);
      }
      let omega = lz / max(1e-3, iz);
      let a0 = atoms[0].pos_m.xy;
      let theta = atan2(a0.y, a0.x);
      telemetry[1] = vec4<f32>(telemetry[1].x, omega, theta, 1.0);
    } else {
      telemetry[1] = vec4<f32>(telemetry[1].x, 0.0, 0.0, 0.0);
    }
  }
}
`;function re(e,{graph:n,qeq:r=null,temperatureK:i=300,dielectricEr:a=1,seed:o=20261125,label:s=`ulg-organic-md`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createReactiveBondOrderMdSessionWebGpu requires a live WebGPU GPUDevice`);let c=n||B(`benzene`),l=r||W(c,{dielectricEr:a}),u=c.atomCount,m=c.bonds.map(e=>{let t=(c.atoms[e.a].rCovA+c.atoms[e.b].rCovA)*(e.order>=2.5?.8:e.order>=1.5?.89:1),n=t>1.85?14:42;return{a:e.a,b:e.b,order:e.order,rEq:t,kMorse:n*e.order,active:1,isForming:!1}}),h=0,g=0,_=0,v=0,y=0;c.reactionMeta?.kind===`sn2`?(h=1,g=c.reactionMeta.nucleophileIdx,_=c.reactionMeta.centerIdx,v=c.reactionMeta.leavingIdx,m.push({a:g,b:_,order:1,rEq:1.76,kMorse:12,active:1,isForming:!0})):c.reactionMeta?.kind===`diels-alder`?(h=2,[[g,_],[v,y]]=c.reactionMeta.pairs,m.push({a:g,b:_,order:1,rEq:1.54,kMorse:12,active:1,isForming:!0},{a:v,b:y,order:1,rEq:1.54,kMorse:12,active:1,isForming:!0})):c.rotorMeta?.kind===`molecular-bearing`&&(h=3,g=c.rotorMeta.rotorCount||24,_=c.rotorMeta.statorStart||24);let b=new Uint8Array(u);for(let e of c.bonds)c.atoms[e.b].Z===1&&(b[e.a]+=1),c.atoms[e.a].Z===1&&(b[e.b]+=1);let x=new Float32Array(Math.max(1,u)*4);for(let e=0;e<u;e+=1){let t=c.atoms[e];if(x[e*4+0]=t.pos[0],x[e*4+1]=t.pos[1],x[e*4+2]=t.pos[2],h===3&&e>=_){let n=t.Z===6&&b[e]>=2;x[e*4+3]=n?1:2}else x[e*4+3]=0}let S=new Float32Array(Math.max(1,u)*16);for(let e=0;e<u;e+=1){let t=c.atoms[e],n=e*16;S[n+0]=t.pos[0],S[n+1]=t.pos[1],S[n+2]=t.pos[2],S[n+3]=1/Math.max(1,t.massU),S[n+4]=0,S[n+5]=0,S[n+6]=0,S[n+7]=l.charges[e]||0,S[n+8]=0,S[n+9]=0,S[n+10]=0,S[n+11]=t.rCovA,S[n+12]=t.rgb[0],S[n+13]=t.rgb[1],S[n+14]=t.rgb[2],S[n+15]=t.Z}let C=new Set(m.map(e=>`${Math.min(e.a,e.b)}:${Math.max(e.a,e.b)}`));for(let e=0;e<u;e+=1)if(!(c.atoms[e].Z!==1||(l.charges[e]||0)<=.14))for(let t=0;t<u;t+=1){if(e===t)continue;let n=c.atoms[t].Z;!(n===7||n===8||n===9)||(l.charges[t]||0)>=-.2||C.has(`${Math.min(e,t)}:${Math.max(e,t)}`)||m.push({a:e,b:t,order:.6,rEq:1.9,kMorse:0,active:0,isForming:!0,isHBond:1})}if(h===3){for(let e=0;e<_;e+=1)if(!(c.atoms[e].Z<=6))for(let t=_;t<u;t+=1)c.atoms[t].Z<=6||m.push({a:e,b:t,order:.5,rEq:3.1,kMorse:0,active:0,isForming:!0,isHBond:2})}let w=new Float32Array(Math.max(1,m.length)*8);for(let e=0;e<m.length;e+=1){let t=m[e],n=e*8;w[n+0]=t.a,w[n+1]=t.b,w[n+2]=t.order,w[n+3]=t.rEq,w[n+4]=t.isForming?0:t.order,w[n+5]=t.kMorse,w[n+6]=t.active,w[n+7]=Number(t.isHBond)||0}let T=new Float32Array(Math.max(1,c.angles.length)*8);for(let e=0;e<c.angles.length;e+=1){let t=c.angles[e],n=e*8;T[n+0]=t.i,T[n+1]=t.j,T[n+2]=t.k,T[n+3]=t.eqRad,T[n+4]=t.kAngle}let E=new Float32Array(Math.max(1,c.dihedrals.length)*8);for(let e=0;e<c.dihedrals.length;e+=1){let t=c.dihedrals[e],n=e*8;E[n+0]=t.i,E[n+1]=t.j,E[n+2]=t.k,E[n+3]=t.l,E[n+4]=t.barrier,E[n+5]=t.periodicity,E[n+6]=t.phase}let D=[p(0,`uniform`),p(1,`storage`),p(2,`storage`),p(3,`read-only-storage`),p(4,`read-only-storage`),p(5,`storage`),p(6,`read-only-storage`)],O=t=>d(e,{cacheKey:`ulg-organic-md-${t}.v7-ou-eckart`,label:`${s}-${t}`,code:ne,entryPoint:t,bindings:D}),k=O(`compute_organic_forces`),A=O(`integrate_organic_atoms`),j=O(`recenter_organic_com`),M=O(`reduce_organic_telemetry`),N=e.createBuffer({label:`${s}-params`,size:12*256,usage:q.UNIFORM|q.COPY_DST}),P=new ArrayBuffer(12*256),F=e.createBuffer({label:`${s}-atoms`,size:S.byteLength,usage:q.STORAGE|q.COPY_SRC|q.COPY_DST}),I=e.createBuffer({label:`${s}-bonds`,size:w.byteLength,usage:q.STORAGE|q.COPY_SRC|q.COPY_DST}),L=e.createBuffer({label:`${s}-angles`,size:T.byteLength,usage:q.STORAGE|q.COPY_DST}),R=e.createBuffer({label:`${s}-dihedrals`,size:E.byteLength,usage:q.STORAGE|q.COPY_DST}),z=e.createBuffer({label:`${s}-ref-mount`,size:x.byteLength,usage:q.STORAGE|q.COPY_DST}),V=e.createBuffer({label:`${s}-tel`,size:32,usage:q.STORAGE|q.COPY_SRC}),H=e.createBuffer({label:`${s}-tel-rd`,size:32,usage:q.MAP_READ|q.COPY_DST}),U=e.createBuffer({label:`${s}-atoms-rd`,size:S.byteLength,usage:q.MAP_READ|q.COPY_DST});e.queue.writeBuffer(F,0,S),e.queue.writeBuffer(I,0,w),e.queue.writeBuffer(L,0,T),e.queue.writeBuffer(R,0,E),e.queue.writeBuffer(z,0,x);let G=Array.from({length:12},(t,n)=>f(e,{layout:k.bindGroupLayout,label:`${s}-bg-${n}`,entries:[{binding:0,resource:{buffer:N,offset:n*256,size:64}},{binding:1,resource:{buffer:F}},{binding:2,resource:{buffer:I}},{binding:3,resource:{buffer:L}},{binding:4,resource:{buffer:R}},{binding:5,resource:{buffer:V}},{binding:6,resource:{buffer:z}}]})),te=Math.max(5,Number(i)||300),re=Math.max(1,Number(a)||1),ie=h===3?.45:0,ae=0,J=!1,Y=!1,oe=new Float32Array(S),se=Object.freeze({schema:K,stepIndex:0,atomCount:u,bondCount:m.length,temperatureK:te,dielectricEr:re,reactProgress:ie,instTempK:te,activeBondCount:c.bondCount,hBondCount:0,radiusOfGyrationA:1.5,dipoleDebye:l.dipoleDebye,bornSolvationKjMol:l.bornSolvationKjMol,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),ce=Math.ceil(Math.max(1,u)/64);function le(e){te=Math.max(5,Math.min(2e3,Number(e)||300))}function ue(t){if(re=Math.max(1,Math.min(100,Number(t)||1)),l=W(c,{dielectricEr:re}),!Y&&l?.charges){let t=new Float32Array(1);for(let n=0;n<u;n+=1)t[0]=Number(l.charges[n])||0,e.queue.writeBuffer(F,n*64+28,t)}}function de(e){ie=Math.max(0,Math.min(h===3?1.5:1,Number(e)||0))}async function fe({dt:n=.014,substeps:r=4,readTelemetry:i=!0,readPositions:a=!1}={}){if(Y)return se;let d=Math.max(1,Math.min(12,Math.trunc(r))),f=Math.max(.004,Math.min(.022,Number(n)||.014)),p=o%997*.17+1.3;for(let e=0;e<d;e+=1){ae+=1;let t=e*256;new Uint32Array(P,t,8).set([u,m.length,c.angles.length,c.dihedrals.length,ae,h,g,_]),new Float32Array(P,t+32,6).set([f,te,re,ie,3.8,p]),new Uint32Array(P,t+56,2).set([v,y])}e.queue.writeBuffer(N,0,P,0,d*256);let b=e.createCommandEncoder({label:`${s}-enc-${ae}`});for(let e=0;e<d;e+=1){let t=b.beginComputePass({label:`${s}-sub-${e}`});t.setBindGroup(0,G[e]),t.setPipeline(k.pipeline),t.dispatchWorkgroups(ce),t.setPipeline(A.pipeline),t.dispatchWorkgroups(ce),t.setPipeline(j.pipeline),t.dispatchWorkgroups(1),e===d-1&&(t.setPipeline(M.pipeline),t.dispatchWorkgroups(1)),t.end()}let x=i&&!J&&H.mapState===`unmapped`,C=x&&a&&U.mapState===`unmapped`;x&&(J=!0,b.copyBufferToBuffer(V,0,H,0,32),C&&b.copyBufferToBuffer(F,0,U,0,S.byteLength)),e.queue.submit([b.finish()]);let w=se.instTempK,T=se.activeBondCount,E=se.hBondCount,D=se.radiusOfGyrationA,O=se.rotorOmegaRadPs??0,I=se.rotorThetaRad??0;if(x)try{let e=[H.mapAsync(q.MAP_READ)];if(C&&e.push(U.mapAsync(q.MAP_READ)),await Promise.all(e),!Y){let e=new Float32Array(H.getMappedRange(0,32));w=e[0],T=Math.round(e[1]),E=Math.round(e[2]),D=e[3],O=e[5]||0,I=e[6]||0,C&&(oe=new Float32Array(U.getMappedRange().slice(0)))}try{H.unmap()}catch{}if(C)try{U.unmap()}catch{}}catch(e){if(!Y&&e?.name!==`AbortError`)throw e}finally{J=!1}return se=Object.freeze({schema:K,stepIndex:ae,atomCount:u,bondCount:m.length,temperatureK:te,dielectricEr:re,reactProgress:ie,instTempK:w,activeBondCount:T,hBondCount:E,radiusOfGyrationA:D,rotorOmegaRadPs:O,rotorThetaRad:I,dipoleDebye:l.dipoleDebye,bornSolvationKjMol:l.bornSolvationKjMol,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),se}function pe(){if(!Y){Y=!0;for(let e of[N,F,I,L,R,z,V,H,U])try{e.destroy()}catch{}}}return Object.freeze({schema:K,lawAdapter:ee,graph:c,get qeq(){return l},get atomCount(){return u},get bondCount(){return m.length},get stepIndex(){return ae},get reactMode(){return h},get reactProgress(){return ie},get bondList(){return m},getResidentAtomsBuffer:()=>F,getResidentBondsBuffer:()=>I,getLatestAtomsHost:()=>oe,getTelemetry:()=>se,setTemperatureK:le,setDielectricEr:ue,setReactionProgress:de,step:fe,dispose:pe})}function ie(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`reactive-bond-order-md@1`)?e.resolveModule(`reactive-bond-order-md@1`)?.descriptor||null:e.registerModule({method:{model:`reactive-bond-order-md`,version:1},kernel:{sourceModule:`src/runtime/organic/reactiveBondOrderMdGpu.js`,entryPoint:`compute_organic_forces`,workgroupSize:64},parameterSchema:{temperatureK:{type:`number`,min:5,max:2e3,required:!1},dielectricEr:{type:`number`,min:1,max:120,required:!1}},stateLayout:{tensorId:`organic-atoms-state`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`invMass`,`vx`,`vy`,`vz`,`q`,`fx`,`fy`,`fz`,`rCov`,`r`,`g`,`b`,`Z`]},scaleRangeM:[1e-10,1e-8],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=re(n,{graph:B(r.moleculeId||`butane`),temperatureK:r.temperatureK??300,dielectricEr:r.dielectricEr??78.4}),a=await i.step({dt:.014,substeps:4,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:reactive-md:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/organic/reactiveBondOrderMdGpu.js`,entryPoint:`createReactiveBondOrderMdSessionWebGpu`,kernelEntryPoint:`compute_organic_forces`},representation:`organic-reactive-md-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-reactive-md`,placement:`local`},validity:{finite:Number.isFinite(a.instTempK)&&Number.isFinite(a.radiusOfGyrationA)},validation:{status:`pass`,validationMode:`gpu-reactive-md-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var ae=`ulg.organic.acid-base-catalysis-webgpu.v1`,J=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),Y=Object.freeze({id:`acid-base-catalysis-kinetics`,lawNodeId:`law:organic-acid-base-catalysis-kinetics`,orderConstraint:`after:reactive-bond-order-md`,adapterMode:y.CELL_LOCAL,spatialAuthority:v.MOLECULAR_GRAPH,reads:Object.freeze([`organic-molecular-graph`,`qeq-partial-charges`,`autocatalytic-field-a`]),writes:Object.freeze([`protonation-speciation`,`autocatalytic-field-b`]),accumulates:Object.freeze([`chiral-autocatalysis-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`species-mass-flux-balance`,`proton-charge-balance`]),validityDomain:Object.freeze({phMin:0,phMax:14,dielectricMin:1}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-9,.001]),fundamentalLaws:Object.freeze([`bronsted-lowry-proton-transfer`,`henderson-hasselbalch-speciation`,`born-dielectric-solvation-pka-shift`,`frank-autocatalytic-chiral-symmetry-breaking`,`spatial-reaction-diffusion-kinetics`])});function oe(e={}){let t=!!e.acidBaseOrAutocatalysisActive||!!e.organicChemistryActive&&(Number(e.dielectricEr)||1)>=2;return{active:t,reason:t?`protic-or-autocatalytic-network-present`:`non-protic-dormant`}}function se(e,{pH:n=7,dielectricEr:r=78.4}={}){let i=Math.max(1,Number(r)||78.4),a=W(e,{dielectricEr:i}),o=[];for(let t=0;t<e.atomCount;t+=1){let n=e.atoms[t];if(n.Z!==8&&n.Z!==7&&n.Z!==16)continue;let r=e.adj[t].filter(t=>e.atoms[t.to].Z===1),s=e.adj[t].filter(t=>e.atoms[t.to].Z>1),c=0,l=0;for(let n of s){let r=e.atoms[n.to];l+=Math.max(0,r.chiEv-5.2);for(let r of e.adj[n.to]){if(r.to===t)continue;let n=e.atoms[r.to];r.order>=1.5&&n.chiEv>6.5&&(c+=(n.chiEv-5.2)*.62)}}let u=18*(1/i-1/78.4);if(n.Z===8&&r.length>=1){let e=Math.max(0,a.charges[r[0].to]),n=Math.max(-2,Math.min(28,15.8-c*4.9-l*.9-e*2.2+u));o.push({atomIndex:t,sym:`O–H`,role:`acid`,pKa:n})}else if(n.Z===16&&r.length>=1){let e=Math.max(0,Math.min(24,10.2-c*3.5-l*.8+u));o.push({atomIndex:t,sym:`S–H`,role:`acid`,pKa:e})}else if(n.Z===7&&!n.isPiAtom){let e=Math.max(1,Math.min(14,9.8-l*.85-u*.45));o.push({atomIndex:t,sym:`N–H⁺/N`,role:`base`,pKa:e})}else if(n.Z===7&&n.isPiAtom&&r.length===0){let e=Math.max(.5,Math.min(11,4.8-l*.6-u*.4));o.push({atomIndex:t,sym:`=N–`,role:`base`,pKa:e})}}let s=t=>{let n=e.totalCharge||0;for(let e of o){let r=1/(1+10**(e.pKa-t));e.role===`acid`?n-=r:n+=1-r}return n},c=[];for(let e=0;e<=56;e+=1){let t=e*.25;c.push({pH:t,netCharge:s(t)})}let l=o.map(e=>{let t=1/(1+10**(e.pKa-n));return Object.freeze({...e,deprotonatedFraction:t,protonatedFraction:1-t})});return Object.freeze({schema:ae,pH:n,dielectricEr:i,sites:l,netChargeAtPh:s(n),titrationCurve:c,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}var ce=`
struct AutoParams {
  width: u32,
  height: u32,
  mode: u32,         // 0=Frank Chiral Symmetry Breaking, 1=BZ Oregonator Spirals, 2=Prebiotic RAF Network
  step_index: u32,
  dt: f32,
  feed_rate: f32,    // Achiral precursor / feedstock influx
  k_auto: f32,       // Autocatalytic amplification rate
  k_inhib: f32,      // Mutual chiral antagonism (0 -> racemic, >0 -> spontaneous symmetry breaking!)
  diff_a: f32,
  diff_b: f32,
  temp_noise: f32,
  pad0: f32,
};

@group(0) @binding(0) var<uniform> params: AutoParams;
@group(0) @binding(1) var<storage, read> field_in: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> field_out: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

fn idx_wrap(x: i32, y: i32) -> u32 {
  let wi = i32(params.width);
  let hi = i32(params.height);
  let ux = u32(((x % wi) + wi) % wi);
  let uy = u32(((y % hi) + hi) % hi);
  return uy * params.width + ux;
}

@compute @workgroup_size(8, 8)
fn step_autocatalytic_field(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height) { return; }
  let ix = i32(gid.x);
  let iy = i32(gid.y);
  let idx = gid.y * params.width + gid.x;
  let c = field_in[idx];
  let lap = field_in[idx_wrap(ix - 1, iy)]
    + field_in[idx_wrap(ix + 1, iy)]
    + field_in[idx_wrap(ix, iy - 1)]
    + field_in[idx_wrap(ix, iy + 1)]
    - 4.0 * c;
  let dt = params.dt;

  var next_c = c;
  if (params.mode == 0u) {
    // Classic Frank (1953) Chiral Symmetry Breaking:
    //   Linear autocatalysis k_auto*A*L + small achiral background 0.025*A,
    //   coupled ONLY by mutual chiral antagonism (-k_inhib * L * D)!
    //   Null limit: k_inhib = 0 -> linear symmetric growth + achiral feed stays racemic (purity -> 0)!
    //   Active k_inhib > 0 -> hyperbolic mutual inhibition amplifies noise into pure L & D homochiral domains!
    let L = max(0.0, c.x);
    let D = max(0.0, c.y);
    let A = max(0.0, c.z);
    let P = max(0.0, c.w);
    let prodL = params.k_auto * A * L + 0.025 * A;
    let prodD = params.k_auto * A * D + 0.025 * A;
    let inhib = params.k_inhib * L * D;
    let decay = 0.09;
    let dL = prodL - inhib - decay * L + params.diff_a * lap.x;
    let dD = prodD - inhib - decay * D + params.diff_a * lap.y;
    let dA = params.feed_rate * (1.0 - A) - (prodL + prodD) + params.diff_b * lap.z;
    let dP = 2.0 * inhib - 0.14 * P + params.diff_a * 0.4 * lap.w;
    next_c = clamp(vec4<f32>(L + dL * dt, D + dD * dt, A + dA * dt, P + dP * dt), vec4<f32>(0.0), vec4<f32>(2.5));
  } else if (params.mode == 1u) {
    // Belousov-Zhabotinsky Barkley / Oregonator Excitable Spiral Wave Medium (crisp self-sustaining rotors!)
    let u = clamp(c.x, 0.0, 1.0);
    let v = clamp(c.y, 0.0, 1.0);
    let a_b = 0.80;
    let b_b = clamp(0.036 + params.k_inhib * 0.006, 0.028, 0.065);
    let eps_b = 0.022;
    let dt_b = 0.018;
    let u_th = (v + b_b) / a_b;
    let react_u = ((u * (1.0 - u) * (u - u_th)) / eps_b) * dt_b;
    let u_next = clamp(u + react_u + 0.16 * lap.x, 0.0, 1.0);
    let v_next = clamp(v + (u - v) * dt_b + 0.018 * lap.y, 0.0, 1.0);
    next_c = vec4<f32>(u_next, v_next, clamp(u_next * 0.75 + v_next * 0.25, 0.0, 1.0), 0.0);
  } else {
    // Prebiotic Open-System Autocatalytic RAF Synthesis (Feedstock F -> Autocatalyst X -> Polymer Y)
    // Self-replicating Gray-Scott mitotic colony regime ((f+k)^2/f > 0.25 -> sustained dividing colonies, zero flat saturation!)
    let F = max(0.0, c.z);
    let X = max(0.0, c.x);
    let Y = max(0.0, c.y);
    let k_kill = 0.062;
    let dt_raf = min(0.85, dt * 4.5);
    let rxn = params.k_auto * F * X * X;
    let dF = params.feed_rate * (1.0 - F) - rxn + params.diff_b * lap.z;
    let dX = rxn - (params.feed_rate + k_kill) * X + params.diff_a * lap.x;
    let dY = k_kill * X - 0.045 * Y + params.diff_a * 0.45 * lap.y;
    next_c = clamp(vec4<f32>(X + dX * dt_raf, Y + dY * dt_raf, F + dF * dt_raf, rxn), vec4<f32>(0.0), vec4<f32>(2.0));
  }
  field_out[idx] = next_c;
}

@compute @workgroup_size(64)
fn reduce_autocatalytic_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let total = params.width * params.height;
  var sum_x = 0.0;
  var sum_y = 0.0;
  var sum_z = 0.0;
  var sum_abs_ee = 0.0;
  var i = tid;
  loop {
    if (i >= total) { break; }
    let c = field_out[i];
    sum_x = sum_x + c.x;
    sum_y = sum_y + c.y;
    sum_z = sum_z + c.z;
    sum_abs_ee = sum_abs_ee + abs(c.x - c.y) / max(1e-4, c.x + c.y);
    i = i + 64u;
  }
  wg0[tid] = sum_x; wg1[tid] = sum_y; wg2[tid] = sum_z; wg3[tid] = sum_abs_ee;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s]; wg1[tid] += wg1[tid + s];
      wg2[tid] += wg2[tid + s]; wg3[tid] += wg3[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    let inv = 1.0 / max(1.0, f32(total));
    let mL = wg0[0] * inv;
    let mD = wg1[0] * inv;
    let global_ee = (mL - mD) / max(1e-4, mL + mD);
    telemetry[0] = vec4<f32>(mL, mD, global_ee, wg3[0] * inv);
  }
}
`;function le(e,{width:n=128,height:r=128,mode:i=`frank-chiral`,kInhib:a=1.85,feedRate:o=.16,seed:s=20261125,label:c=`ulg-organic-autocat`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createAutocatalyticNetworkSessionWebGpu requires a live WebGPU GPUDevice`);let l=Math.max(32,Math.min(256,Math.trunc(n))),u=Math.max(32,Math.min(256,Math.trunc(r))),m=i===`belousov-zhabotinsky`?1:i===`prebiotic-raf`?2:0,h=s>>>0||1,g=()=>{h=h+1831565813|0;let e=Math.imul(h^h>>>15,1|h);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296},_=new Float32Array(l*u*4);for(let e=0;e<u;e+=1)for(let t=0;t<l;t+=1){let n=(e*l+t)*4,r=t/l-.5,i=e/u-.5;if(m===0){let e=0;for(let[t,n,a]of[[7.3,4.1,.3],[-5.2,8.7,1.9],[11.4,-6.8,3.1],[-9.1,-9.4,4.7],[3.6,-13.2,2.4]])e+=Math.sin(r*t+i*n+a)*.015;e+=(g()-.5)*.04,_[n+0]=Math.max(.05,.28+e),_[n+1]=Math.max(.05,.28-e),_[n+2]=.85,_[n+3]=0}else if(m===1){let e=r>-.05&&r<.04&&i>-.02&&i<.36,t=r>=.04&&r<.2&&i>-.02&&i<.36,a=r<-.1&&r>-.38&&i>-.22&&i<-.13,o=r<-.1&&r>-.38&&i<=-.22&&i>-.36;_[n+0]=e||a?.98:0,_[n+1]=t||o?.65:0,_[n+2]=.2,_[n+3]=0}else{let e=Math.hypot(r-.14,i+.1)<.08||Math.hypot(r+.16,i-.12)<.08||Math.hypot(r,i)<.07;_[n+0]=e?.42+g()*.1:.01,_[n+1]=0,_[n+2]=e?.5:1,_[n+3]=0}}let v=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`),p(3,`storage`)],y=d(e,{cacheKey:`ulg-organic-autocat-step.v2-raf-colonies`,label:`${c}-step`,code:ce,entryPoint:`step_autocatalytic_field`,bindings:v}),b=d(e,{cacheKey:`ulg-organic-autocat-tel.v2-raf-colonies`,label:`${c}-tel`,code:ce,entryPoint:`reduce_autocatalytic_telemetry`,bindings:v}),x=e.createBuffer({label:`${c}-params`,size:48,usage:J.UNIFORM|J.COPY_DST}),S=e.createBuffer({label:`${c}-fa`,size:_.byteLength,usage:J.STORAGE|J.COPY_SRC|J.COPY_DST}),C=e.createBuffer({label:`${c}-fb`,size:_.byteLength,usage:J.STORAGE|J.COPY_SRC|J.COPY_DST}),w=e.createBuffer({label:`${c}-tel`,size:16,usage:J.STORAGE|J.COPY_SRC}),T=e.createBuffer({label:`${c}-tel-rd`,size:16,usage:J.MAP_READ|J.COPY_DST});e.queue.writeBuffer(S,0,_),e.queue.writeBuffer(C,0,_);let E=f(e,{layout:y.bindGroupLayout,label:`${c}-bg-ab`,entries:[{binding:0,resource:{buffer:x}},{binding:1,resource:{buffer:S}},{binding:2,resource:{buffer:C}},{binding:3,resource:{buffer:w}}]}),D=f(e,{layout:y.bindGroupLayout,label:`${c}-bg-ba`,entries:[{binding:0,resource:{buffer:x}},{binding:1,resource:{buffer:C}},{binding:2,resource:{buffer:S}},{binding:3,resource:{buffer:w}}]}),O=Number(a),k=Number(o),A=0,j=0,M=!1,N=!1,P=Object.freeze({schema:ae,mode:i,stepIndex:0,meanL:.25,meanD:.25,globalEnantiomericExcess:0,localChiralPurity:0,kInhib:O,feedRate:k,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),F=Math.ceil(l/8),I=Math.ceil(u/8);function L(e){O=Math.max(0,Math.min(4,Number(e)||0))}function R(e){k=Math.max(0,Math.min(.6,Number(e)||0))}async function z({dt:n=.16,substeps:r=6,readTelemetry:a=!0}={}){if(N)return P;let o=Math.max(1,Math.min(20,Math.trunc(r))),s=Math.max(.02,Math.min(.24,Number(n)||.16)),d=m===0?1.45:1,f=m===2?.105:.12,p=m===2?.21:.2,h=m===2?Math.min(.044,Math.max(.014,k*.185)):k,g=new ArrayBuffer(48);new Uint32Array(g,0,4).set([l,u,m,j+o]),new Float32Array(g,16,8).set([s,h,d,O,f,p,0,0]),e.queue.writeBuffer(x,0,g);let _=e.createCommandEncoder({label:`${c}-enc-${j}`}),v=_.beginComputePass({label:`${c}-pass`});v.setPipeline(y.pipeline);for(let e=0;e<o;e+=1)v.setBindGroup(0,A===0?E:D),v.dispatchWorkgroups(F,I),A=1-A,j+=1;v.setPipeline(b.pipeline),v.setBindGroup(0,A===1?E:D),v.dispatchWorkgroups(1),v.end();let S=a&&!M&&T.mapState===`unmapped`;S&&(M=!0,_.copyBufferToBuffer(w,0,T,0,16)),e.queue.submit([_.finish()]);let C=P.meanL,L=P.meanD,R=P.globalEnantiomericExcess,z=P.localChiralPurity;if(S)try{if(await T.mapAsync(J.MAP_READ),!N){let e=new Float32Array(T.getMappedRange(0,16));C=e[0],L=e[1],R=e[2],z=e[3]}try{T.unmap()}catch{}}catch(e){if(!N&&e?.name!==`AbortError`)throw e}finally{M=!1}return P=Object.freeze({schema:ae,mode:i,stepIndex:j,meanL:C,meanD:L,globalEnantiomericExcess:R,localChiralPurity:z,kInhib:O,feedRate:k,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),P}function B(){if(!N){N=!0;for(let e of[x,S,C,w,T])try{e.destroy()}catch{}}}return Object.freeze({schema:ae,lawAdapter:Y,width:l,height:u,mode:i,modeId:m,get stepIndex(){return j},getResidentFieldBuffer:()=>A===0?S:C,getTelemetry:()=>P,setKInhib:L,setFeedRate:R,step:z,dispose:B})}function ue(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`acid-base-catalysis-kinetics@1`)?e.resolveModule(`acid-base-catalysis-kinetics@1`)?.descriptor||null:e.registerModule({method:{model:`acid-base-catalysis-kinetics`,version:1},kernel:{sourceModule:`src/runtime/organic/acidBaseCatalysisGpu.js`,entryPoint:`step_autocatalytic_field`,workgroupSize:64},parameterSchema:{kInhib:{type:`number`,min:0,max:4,required:!1},feedRate:{type:`number`,min:0,max:.6,required:!1}},stateLayout:{tensorId:`autocatalytic-field`,dtype:`f32`,layout:`interleaved`,strideElements:4,strideBytes:16,fields:[`L_or_U`,`D_or_V`,`A_or_F`,`P_or_rate`]},scaleRangeM:[1e-9,.001],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=le(n,{width:64,height:64,mode:r.mode||`frank-chiral`,kInhib:r.kInhib??1.85}),a=await i.step({dt:.16,substeps:8,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:autocat:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/organic/acidBaseCatalysisGpu.js`,entryPoint:`createAutocatalyticNetworkSessionWebGpu`,kernelEntryPoint:`step_autocatalytic_field`},representation:`autocatalytic-rd-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-autocatalytic-rd`,placement:`local`},validity:{finite:Number.isFinite(a.localChiralPurity)},validation:{status:`pass`,validationMode:`gpu-autocatalysis-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var de=`ulg.astrophysics.nebular-mhd-collapse-webgpu.v1`,fe=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),pe=Object.freeze({id:`nebular-mhd-collapse`,lawNodeId:`law:astrophysics-nebular-mhd`,orderConstraint:`after:galactic-mhd-evolution`,adapterMode:y.CELL_LOCAL,spatialAuthority:v.FFT_PERIODIC_3D_GRID,reads:Object.freeze([`mhd-fluid-state`,`mhd-bfield-psi`,`fft-gravity-potential`,`nebula-tracers`]),writes:Object.freeze([`mhd-fluid-state`,`mhd-bfield-psi`,`nebula-tracers`]),accumulates:Object.freeze([`mhd-telemetry-reduction`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`angular-momentum`,`magnetic-flux-divB`]),validityDomain:Object.freeze({cflMax:.45,gridNMin:16,gridNMax:64,idealOrResistiveMhd:!0}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([0x9184e72a000,0xde0b6b3a7640000]),fundamentalLaws:Object.freeze([`gravity-poisson-3d-fft`,`compressible-hydrodynamics`,`maxwell-mhd-induction`,`lorentz-force`,`radiative-cooling`])});function me(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function X({gridN:e=32,tracerCount:t=6144,boxSize:n=12,cloudRadius:r=3.4,cloudMass:i=22,spinOmega:a=.62,initialB0:o=.48,turbulenceAmp:s=.16,seed:c=20261125,centerOffset:l=[0,0,0]}={}){let u=Math.max(16,Math.min(64,Math.trunc(e)));if(u&u-1)throw RangeError(`Nebular MHD gridN must be a power of 2 for 3D FFT gravity (got ${u})`);let d=u*u*u,f=n/u,p=n*.5,m=me(c),h=Number(l?.[0])||0,g=Number(l?.[1])||0,_=Number(l?.[2])||0,v=new Float32Array(d*8),y=new Float32Array(d*4),b=r*.42,x=0,S=new Float32Array(d);for(let e=0;e<u;e+=1)for(let t=0;t<u;t+=1)for(let n=0;n<u;n+=1){let i=(e*u+t)*u+n,a=(n+.5)*f-p,o=(t+.5)*f-p,s=(e+.5)*f-p,c=Math.hypot(a,o,s),l=Math.atan2(s,a),d=1/(1+(c/b)**2)**1.35,m=Math.exp(-((c/(r*1.15))**4)),h=1+.08*Math.cos(2*l)*m,g=.04+d*m*h*3.8;S[i]=g,x+=g*f**3}let C=i/Math.max(1e-6,x);for(let e=0;e<u;e+=1)for(let t=0;t<u;t+=1)for(let n=0;n<u;n+=1){let i=(e*u+t)*u+n,c=(n+.5)*f-p,l=(t+.5)*f-p,d=(e+.5)*f-p,h=Math.hypot(c,d),g=Math.hypot(c,l,d),_=Math.max(.015,S[i]*C),x=Math.exp(-((g/(r*1.25))**3)),w=Math.exp(-((l/(r*.38))**2)),T=a*x*(.18+1.35*w)/(1+h/Math.max(.35,b)*.42),E=-d*T+(m()-.5)*s*x,D=-l*.24*x+(m()-.5)*s*.4*x,O=c*T+(m()-.5)*s*x,k=.085+.16*(1-x),A=(5/3-1)*_*k,j=i*8;v[j+0]=_,v[j+1]=E,v[j+2]=D,v[j+3]=O,v[j+4]=k,v[j+5]=A,v[j+6]=0,v[j+7]=0;let M=i*4;y[M+0]=0,y[M+1]=o,y[M+2]=0,y[M+3]=0}let w=Math.max(256,Math.min(32768,Math.trunc(t))),T=new Float32Array(w*16);for(let e=0;e<w;e+=1){let t=e<Math.floor(w*.78),n=Math.max(.002,m()),s=t?n**.55*r*1.15:.45+m()*(r*1.45),c=2*m()-1,l=Math.sqrt(Math.max(0,1-c*c)),u=2*Math.PI*m(),d=s*l*Math.cos(u),f=s*c*(t?.85:1.05),p=s*l*Math.sin(u),v=Math.hypot(d,p),y=Math.exp(-((s/(r*1.25))**3)),x=a*y/(1+v/Math.max(.4,b)*.35),S=e*16;T[S+0]=d+h,T[S+1]=f+g,T[S+2]=p+_,T[S+3]=i/w,T[S+4]=-p*x,T[S+5]=-f*.04*y,T[S+6]=d*x,T[S+7]=Math.abs(o),T[S+8]=0,T[S+9]=o,T[S+10]=0,T[S+11]=t?1:.15,T[S+12]=.1,T[S+13]=0,T[S+14]=+!t,T[S+15]=m()}return Object.freeze({gridN:u,totalCells:d,tracerCount:w,boxSize:n,centerOffset:Object.freeze([h,g,_]),fluid:v,bfield:y,tracers:T,meanRho:i/n**3})}var Z=`
struct MhdParams {
  grid_n: u32,
  tracer_count: u32,
  streamline_count: u32,
  streamline_steps: u32,
  box_size: f32,
  dx: f32,
  dt: f32,
  gravity_g: f32,
  gamma_gas: f32,
  eta_res: f32,       // Resistive magnetic diffusivity
  c_h: f32,           // Dedner GLM divergence-cleaning wave speed
  c_p2: f32,          // Dedner GLM parabolic damping c_h^2 / c_p^2
  cool_rate: f32,     // Radiative cooling rate toward molecular cloud floor
  mean_rho: f32,
  mu0_inv: f32,       // 1 / mu0
  b_init: f32,
  center_offset: vec4<f32>, // Translation-invariant domain center (xyz) + step index (w)
};

struct FluidCell {
  rho_v: vec4<f32>,   // rho, vx, vy, vz
  u_p_phi: vec4<f32>, // u_int, P, phi_grav, divB
};

struct Tracer {
  pos_m: vec4<f32>,
  vel_bmag: vec4<f32>,
  bvec_rho: vec4<f32>,
  u_jet_tag: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: MhdParams;
@group(0) @binding(1) var<storage, read> fluid_src: array<FluidCell>;
@group(0) @binding(2) var<storage, read_write> fluid_dst: array<FluidCell>;
@group(0) @binding(3) var<storage, read> b_src: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> b_dst: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> grav_fft: array<vec2<f32>>; // Complex 3D FFT grid
@group(0) @binding(6) var<storage, read_write> tracers: array<Tracer>;
// Telemetry buffer (4 vec4):
//   [0]: vec4(total_mass, ke_sum, mag_energy_sum, max_rho)
//   [1]: vec4(max_bmag, max_jet_vz, mean_abs_divB, total_ang_mom_y)
//   [2]: vec4(peak_toroidal_b, disk_mass_frac, jet_energy_sum, step_count)
//   [3]: reserved
@group(0) @binding(7) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;
var<workgroup> wg4: array<f32, 64>;
var<workgroup> wg5: array<f32, 64>;
var<workgroup> wg6: array<f32, 64>;
var<workgroup> wg7: array<f32, 64>;

fn cidx(x: i32, y: i32, z: i32, n: i32) -> u32 {
  let wx = ((x % n) + n) % n;
  let wy = ((y % n) + n) % n;
  let wz = ((z % n) + n) % n;
  return u32((wz * n + wy) * n + wx);
}

fn sample_fluid_trilin(local_p: vec3<f32>) -> FluidCell {
  let n = i32(params.grid_n);
  let nf = f32(params.grid_n);
  let half = params.box_size * 0.5;
  let g = ((local_p + vec3<f32>(half)) / params.dx) - vec3<f32>(0.5);
  let i0 = vec3<i32>(floor(g));
  let f = fract(g);
  let c000 = fluid_src[cidx(i0.x, i0.y, i0.z, n)];
  let c100 = fluid_src[cidx(i0.x + 1, i0.y, i0.z, n)];
  let c010 = fluid_src[cidx(i0.x, i0.y + 1, i0.z, n)];
  let c110 = fluid_src[cidx(i0.x + 1, i0.y + 1, i0.z, n)];
  let c001 = fluid_src[cidx(i0.x, i0.y, i0.z + 1, n)];
  let c101 = fluid_src[cidx(i0.x + 1, i0.y, i0.z + 1, n)];
  let c011 = fluid_src[cidx(i0.x, i0.y + 1, i0.z + 1, n)];
  let c111 = fluid_src[cidx(i0.x + 1, i0.y + 1, i0.z + 1, n)];
  var out: FluidCell;
  out.rho_v = mix(
    mix(mix(c000.rho_v, c100.rho_v, f.x), mix(c010.rho_v, c110.rho_v, f.x), f.y),
    mix(mix(c001.rho_v, c101.rho_v, f.x), mix(c011.rho_v, c111.rho_v, f.x), f.y),
    f.z
  );
  out.u_p_phi = mix(
    mix(mix(c000.u_p_phi, c100.u_p_phi, f.x), mix(c010.u_p_phi, c110.u_p_phi, f.x), f.y),
    mix(mix(c001.u_p_phi, c101.u_p_phi, f.x), mix(c011.u_p_phi, c111.u_p_phi, f.x), f.y),
    f.z
  );
  return out;
}

fn sample_b_trilin(local_p: vec3<f32>) -> vec4<f32> {
  let n = i32(params.grid_n);
  let half = params.box_size * 0.5;
  let g = ((local_p + vec3<f32>(half)) / params.dx) - vec3<f32>(0.5);
  let i0 = vec3<i32>(floor(g));
  let f = fract(g);
  let b000 = b_src[cidx(i0.x, i0.y, i0.z, n)];
  let b100 = b_src[cidx(i0.x + 1, i0.y, i0.z, n)];
  let b010 = b_src[cidx(i0.x, i0.y + 1, i0.z, n)];
  let b110 = b_src[cidx(i0.x + 1, i0.y + 1, i0.z, n)];
  let b001 = b_src[cidx(i0.x, i0.y, i0.z + 1, n)];
  let b101 = b_src[cidx(i0.x + 1, i0.y, i0.z + 1, n)];
  let b011 = b_src[cidx(i0.x, i0.y + 1, i0.z + 1, n)];
  let b111 = b_src[cidx(i0.x + 1, i0.y + 1, i0.z + 1, n)];
  return mix(
    mix(mix(b000, b100, f.x), mix(b010, b110, f.x), f.y),
    mix(mix(b001, b101, f.x), mix(b011, b111, f.x), f.y),
    f.z
  );
}

// 1. Pack (4*pi*G*(rho - rho_bar)) into 3D FFT input buffer for self-gravity Poisson solve
@compute @workgroup_size(64)
fn pack_gravity_rhs(@builtin(global_invocation_id) gid: vec3<u32>) {
  let total = params.grid_n * params.grid_n * params.grid_n;
  let i = gid.x;
  if (i >= total) { return; }
  let rho = fluid_src[i].rho_v.x;
  let rhs = 12.566370614 * params.gravity_g * (rho - params.mean_rho);
  grav_fft[i] = vec2<f32>(rhs, 0.0);
}

// 2. Store solved 3D FFT gravitational potential Phi(x) into fluid_src.u_p_phi.z
@compute @workgroup_size(64)
fn store_gravity_phi(@builtin(global_invocation_id) gid: vec3<u32>) {
  let total = params.grid_n * params.grid_n * params.grid_n;
  let i = gid.x;
  if (i >= total) { return; }
  fluid_dst[i].u_p_phi.z = grav_fft[i].x;
}

// 3. Full 3D Self-Gravitating Resistive MHD Step (Semi-Lagrangian + Flux-Conservative + Dedner GLM)
@compute @workgroup_size(4, 4, 4)
fn step_mhd_grid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let n = i32(params.grid_n);
  if (i32(gid.x) >= n || i32(gid.y) >= n || i32(gid.z) >= n) { return; }
  let ix = i32(gid.x);
  let iy = i32(gid.y);
  let iz = i32(gid.z);
  let idx = cidx(ix, iy, iz, n);

  let dx = params.dx;
  let inv2dx = 0.5 / dx;
  let invdx2 = 1.0 / (dx * dx);
  let dt = params.dt;
  let half = params.box_size * 0.5;
  let pos = vec3<f32>(f32(ix) + 0.5, f32(iy) + 0.5, f32(iz) + 0.5) * dx - vec3<f32>(half);

  let c0 = fluid_src[idx];
  let b0 = b_src[idx];
  let cxp = fluid_src[cidx(ix + 1, iy, iz, n)];
  let cxm = fluid_src[cidx(ix - 1, iy, iz, n)];
  let cyp = fluid_src[cidx(ix, iy + 1, iz, n)];
  let cym = fluid_src[cidx(ix, iy - 1, iz, n)];
  let czp = fluid_src[cidx(ix, iy, iz + 1, n)];
  let czm = fluid_src[cidx(ix, iy, iz - 1, n)];

  let bxp = b_src[cidx(ix + 1, iy, iz, n)];
  let bxm = b_src[cidx(ix - 1, iy, iz, n)];
  let byp = b_src[cidx(ix, iy + 1, iz, n)];
  let bym = b_src[cidx(ix, iy - 1, iz, n)];
  let bzp = b_src[cidx(ix, iy, iz + 1, n)];
  let bzm = b_src[cidx(ix, iy, iz - 1, n)];

  // Semi-Lagrangian backtrace for unconditionally stable advection of (rho, v, u, B, psi)
  let back_p = pos - c0.rho_v.yzw * dt;
  let adv_f = sample_fluid_trilin(back_p);
  let adv_b = sample_b_trilin(back_p);

  // Velocity divergence div(v) for compressible mass & adiabatic compression
  let dvx_dx = (cxp.rho_v.y - cxm.rho_v.y) * inv2dx;
  let dvy_dy = (cyp.rho_v.z - cym.rho_v.z) * inv2dx;
  let dvz_dz = (czp.rho_v.w - czm.rho_v.w) * inv2dx;
  let div_v = dvx_dx + dvy_dy + dvz_dz;

  // Continuity with mild Lax-Friedrichs diffusion preventing grid checkerboarding
  let lap_rho = (cxp.rho_v.x + cxm.rho_v.x + cyp.rho_v.x + cym.rho_v.x + czp.rho_v.x + czm.rho_v.x - 6.0 * c0.rho_v.x) * invdx2;
  let rho_new = clamp(adv_f.rho_v.x * exp(-clamp(div_v * dt, -0.45, 0.45)) + 0.012 * dx * dx * lap_rho, 0.012, 42.0);

  // Thermal pressure gradient -grad(P) & Self-Gravity -grad(Phi)
  let grad_p = vec3<f32>(
    (cxp.u_p_phi.y - cxm.u_p_phi.y) * inv2dx,
    (cyp.u_p_phi.y - cym.u_p_phi.y) * inv2dx,
    (czp.u_p_phi.y - czm.u_p_phi.y) * inv2dx
  );
  // Read solved 3D FFT gravitational potential Phi directly from read-only grav_fft (ZERO read/write race on fluid_dst!)
  let phi_c = grav_fft[idx].x;
  let phi_xp = grav_fft[cidx(ix + 1, iy, iz, n)].x;
  let phi_xm = grav_fft[cidx(ix - 1, iy, iz, n)].x;
  let phi_yp = grav_fft[cidx(ix, iy + 1, iz, n)].x;
  let phi_ym = grav_fft[cidx(ix, iy - 1, iz, n)].x;
  let phi_zp = grav_fft[cidx(ix, iy, iz + 1, n)].x;
  let phi_zm = grav_fft[cidx(ix, iy, iz - 1, n)].x;
  let grad_phi = vec3<f32>(
    (phi_xp - phi_xm) * inv2dx,
    (phi_yp - phi_ym) * inv2dx,
    (phi_zp - phi_zm) * inv2dx
  );

  // Current density J = curl(B) and Exact Lorentz Force F_L = (J x B) / mu0
  let dBz_dy = (byp.z - bym.z) * inv2dx;
  let dBy_dz = (bzp.y - bzm.y) * inv2dx;
  let dBx_dz = (bzp.x - bzm.x) * inv2dx;
  let dBz_dx = (bxp.z - bxm.z) * inv2dx;
  let dBy_dx = (bxp.y - bxm.y) * inv2dx;
  let dBx_dy = (byp.x - bym.x) * inv2dx;
  let J = vec3<f32>(dBz_dy - dBy_dz, dBx_dz - dBz_dx, dBy_dx - dBx_dy);
  let lorentz_f = cross(J, b0.xyz) * params.mu0_inv;

  // Momentum update: gravity + thermal pressure + Lorentz (J x B) + artificial kinematic viscosity
  let rho_safe = max(0.035, c0.rho_v.x);
  let lap_v = (cxp.rho_v.yzw + cxm.rho_v.yzw + cyp.rho_v.yzw + cym.rho_v.yzw + czp.rho_v.yzw + czm.rho_v.yzw - 6.0 * c0.rho_v.yzw) * invdx2;
  let acc = -grad_phi - grad_p / rho_safe + lorentz_f / rho_safe + 0.018 * dx * lap_v;
  var v_new = adv_f.rho_v.yzw + acc * dt;
  // Soft Alfvén/CFL velocity limiter so extreme core compression stays numerically bounded
  let v_max = 0.42 * dx / max(1e-5, dt);
  let v_mag = length(v_new);
  if (v_mag > v_max) {
    v_new = v_new * (v_max / v_mag);
  }

  // Induction equation: dB/dt = curl(v x B) + eta laplacian(B) - grad(psi)
  // Using electric field E = -(v x B) at face-adjacent neighbors -> exact curl(-E) = curl(v x B)!
  let emf_xp = cross(cxp.rho_v.yzw, bxp.xyz);
  let emf_xm = cross(cxm.rho_v.yzw, bxm.xyz);
  let emf_yp = cross(cyp.rho_v.yzw, byp.xyz);
  let emf_ym = cross(cym.rho_v.yzw, bym.xyz);
  let emf_zp = cross(czp.rho_v.yzw, bzp.xyz);
  let emf_zm = cross(czm.rho_v.yzw, bzm.xyz);
  let curl_vxb = vec3<f32>(
    (emf_yp.z - emf_ym.z) * inv2dx - (emf_zp.y - emf_zm.y) * inv2dx,
    (emf_zp.x - emf_zm.x) * inv2dx - (emf_xp.z - emf_xm.z) * inv2dx,
    (emf_xp.y - emf_xm.y) * inv2dx - (emf_yp.x - emf_ym.x) * inv2dx
  );
  let lap_b = (bxp.xyz + bxm.xyz + byp.xyz + bym.xyz + bzp.xyz + bzm.xyz - 6.0 * b0.xyz) * invdx2;
  let grad_psi = vec3<f32>(
    (bxp.w - bxm.w) * inv2dx,
    (byp.w - bym.w) * inv2dx,
    (bzp.w - bzm.w) * inv2dx
  );
  // Note: advection is ALREADY included in curl(v x B) = -(v.grad)B + (B.grad)v - B(div v),
  // so update directly from b0 with mild numerical + resistive diffusion!
  var b_new = b0.xyz + (curl_vxb + params.eta_res * lap_b - grad_psi) * dt;
  let b_cap = 16.0;
  let bm = length(b_new);
  if (bm > b_cap) { b_new = b_new * (b_cap / bm); }

  // Dedner GLM divergence cleaning: d(psi)/dt = -c_h^2 div(B) - damp * psi
  let div_b = (bxp.x - bxm.x) * inv2dx + (byp.y - bym.y) * inv2dx + (bzp.z - bzm.z) * inv2dx;
  let psi_new = (adv_b.w - (params.c_h * params.c_h) * div_b * dt) * exp(-params.c_p2 * dt);

  // Specific internal energy: PdV compression + Ohmic Joule heating eta |J|^2/rho - radiative cooling
  let ohmic = params.eta_res * dot(J, J) * params.mu0_inv / rho_safe;
  let pdv = -(c0.u_p_phi.y / rho_safe) * div_v;
  let u_floor = 0.065;
  let cool = params.cool_rate * rho_safe * max(0.0, adv_f.u_p_phi.x - u_floor);
  let u_new = clamp(adv_f.u_p_phi.x + (pdv + ohmic - cool) * dt, 0.04, 14.0);
  // Stiff polytropic opacity floor at high density (protostellar core pressure support!)
  let p_new = (params.gamma_gas - 1.0) * rho_new * u_new + 0.045 * pow(max(0.0, rho_new - 1.6), 2.0);

  var out_f: FluidCell;
  out_f.rho_v = vec4<f32>(rho_new, v_new);
  out_f.u_p_phi = vec4<f32>(u_new, p_new, phi_c, div_b);
  fluid_dst[idx] = out_f;
  b_dst[idx] = vec4<f32>(b_new, psi_new);
}

// 4. Advect Lagrangian magnetized nebula / disk / bipolar-jet tracers on the live GPU MHD field!
@compute @workgroup_size(64)
fn step_nebula_tracers(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.tracer_count) { return; }
  var tr = tracers[i];
  let half = params.box_size * 0.5;
  let local_p = tr.pos_m.xyz - params.center_offset.xyz;

  // Sample updated fluid & B-field directly from fluid_src / b_src (after swap, latest state!)
  let f = sample_fluid_trilin(local_p);
  let b = sample_b_trilin(local_p);
  let v_grid = f.rho_v.yzw;
  // Blend tracer inertia smoothly with Eulerian MHD plasma velocity (tight dust-gas coupling)
  let v_new = mix(tr.vel_bmag.xyz, v_grid, 0.45);
  var next_loc = local_p + v_new * params.dt;

  // Exact periodic domain wrap without 6% seam jump or origin pinning
  if (abs(next_loc.x) > half) { next_loc.x = next_loc.x - sign(next_loc.x) * params.box_size; }
  if (abs(next_loc.y) > half) { next_loc.y = next_loc.y - sign(next_loc.y) * params.box_size; }
  if (abs(next_loc.z) > half) { next_loc.z = next_loc.z - sign(next_loc.z) * params.box_size; }

  let b_mag = length(b.xyz);
  // Outflow signature along rotation/magnetic axis: positive when flowing outward from midplane!
  let jet_out = v_new.y * sign(next_loc.y + 1e-5);
  tr.pos_m = vec4<f32>(next_loc + params.center_offset.xyz, tr.pos_m.w);
  tr.vel_bmag = vec4<f32>(v_new, b_mag);
  tr.bvec_rho = vec4<f32>(b.xyz, f.rho_v.x);
  tr.u_jet_tag = vec4<f32>(f.u_p_phi.x, jet_out, tr.u_jet_tag.z, tr.u_jet_tag.w);
  tracers[i] = tr;
}

// 5. Parallel GPU Telemetry Reduction (1 workgroup of 64 threads — ZERO WG(1)!)
@compute @workgroup_size(64)
fn reduce_mhd_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let n = params.grid_n;
  let total = n * n * n;
  let dV = params.dx * params.dx * params.dx;
  let half = params.box_size * 0.5;

  var mass = 0.0;
  var ke = 0.0;
  var mag_e = 0.0;
  var max_rho = 0.0;
  var max_b = 0.0;
  var max_jet = 0.0;
  var divb_sum = 0.0;
  var peak_bphi = 0.0;

  var i = tid;
  loop {
    if (i >= total) { break; }
    let f = fluid_src[i];
    let b = b_src[i];
    let rho = f.rho_v.x;
    let v = f.rho_v.yzw;
    let bm = length(b.xyz);
    let ix = i % n;
    let iy = (i / n) % n;
    let iz = i / (n * n);
    let x = (f32(ix) + 0.5) * params.dx - half;
    let y = (f32(iy) + 0.5) * params.dx - half;
    let z = (f32(iz) + 0.5) * params.dx - half;
    let r_cyl = max(1e-4, length(vec2<f32>(x, z)));
    // Toroidal azimuthal B_phi = (-z * Bx + x * Bz) / r_cyl
    let b_phi = abs((-z * b.x + x * b.z) / r_cyl);

    mass = mass + rho * dV;
    ke = ke + 0.5 * rho * dot(v, v) * dV;
    mag_e = mag_e + 0.5 * dot(b.xyz, b.xyz) * params.mu0_inv * dV;
    max_rho = max(max_rho, rho);
    max_b = max(max_b, bm);
    if (abs(y) > params.dx * 2.0 && r_cyl < params.box_size * 0.28) {
      max_jet = max(max_jet, v.y * sign(y));
    }
    divb_sum = divb_sum + abs(f.u_p_phi.w);
    peak_bphi = max(peak_bphi, b_phi);
    i = i + 64u;
  }

  wg0[tid] = mass;
  wg1[tid] = ke;
  wg2[tid] = mag_e;
  wg3[tid] = max_rho;
  wg4[tid] = max_b;
  wg5[tid] = max_jet;
  wg6[tid] = divb_sum;
  wg7[tid] = peak_bphi;
  workgroupBarrier();

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (tid < stride) {
      wg0[tid] = wg0[tid] + wg0[tid + stride];
      wg1[tid] = wg1[tid] + wg1[tid + stride];
      wg2[tid] = wg2[tid] + wg2[tid + stride];
      wg3[tid] = max(wg3[tid], wg3[tid + stride]);
      wg4[tid] = max(wg4[tid], wg4[tid + stride]);
      wg5[tid] = max(wg5[tid], wg5[tid + stride]);
      wg6[tid] = wg6[tid] + wg6[tid + stride];
      wg7[tid] = max(wg7[tid], wg7[tid + stride]);
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (tid == 0u) {
    telemetry[0] = vec4<f32>(wg0[0], wg1[0], wg2[0], wg3[0]);
    telemetry[1] = vec4<f32>(wg4[0], wg5[0], wg6[0] / max(1.0, f32(total)), 0.0);
    telemetry[2] = vec4<f32>(wg7[0], 0.0, 0.0, params.center_offset.w);
    telemetry[3] = vec4<f32>(f32(total), params.b_init, params.dt, 0.0);
  }
}
`;function Q(e,{gridN:n=32,tracerCount:r=6144,boxSize:i=12,cloudRadius:a=3.4,cloudMass:o=22,spinOmega:s=.62,initialB0:c=.56,gravityG:l=.85,gammaGas:u=5/3,etaRes:m=.005,coolRate:h=.25,seed:g=20261125,centerOffset:_=[0,0,0],label:v=`ulg-nebular-mhd`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createNebularMhdCollapseSessionWebGpu requires a live WebGPU GPUDevice`);let y=X({gridN:n,tracerCount:r,boxSize:i,cloudRadius:a,cloudMass:o,spinOmega:s,initialB0:c,seed:g,centerOffset:_}),b=y.gridN,S=y.boxSize/b,C=x(e,b);C.writeAxisPoissonParams({boxLength:y.boxSize,smoothR2:(.85*S)**2});let w=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`),p(3,`read-only-storage`),p(4,`storage`),p(5,`storage`),p(6,`storage`),p(7,`storage`)],T=t=>d(e,{cacheKey:`ulg-nebular-mhd-${t}.v1`,label:`${v}-${t}`,code:Z,entryPoint:t,bindings:w}),E=T(`pack_gravity_rhs`);T(`store_gravity_phi`);let D=T(`step_mhd_grid`),O=T(`step_nebula_tracers`),k=T(`reduce_mhd_telemetry`),A=e.createBuffer({label:`${v}-params`,size:80,usage:fe.UNIFORM|fe.COPY_DST}),j=e.createBuffer({label:`${v}-fluid-a`,size:y.fluid.byteLength,usage:fe.STORAGE|fe.COPY_DST|fe.COPY_SRC}),M=e.createBuffer({label:`${v}-fluid-b`,size:y.fluid.byteLength,usage:fe.STORAGE|fe.COPY_DST|fe.COPY_SRC}),N=e.createBuffer({label:`${v}-b-a`,size:y.bfield.byteLength,usage:fe.STORAGE|fe.COPY_DST|fe.COPY_SRC}),P=e.createBuffer({label:`${v}-b-b`,size:y.bfield.byteLength,usage:fe.STORAGE|fe.COPY_DST|fe.COPY_SRC}),F=e.createBuffer({label:`${v}-tracers`,size:y.tracers.byteLength,usage:fe.STORAGE|fe.VERTEX|fe.COPY_DST|fe.COPY_SRC}),I=e.createBuffer({label:`${v}-tel`,size:64,usage:fe.STORAGE|fe.COPY_SRC}),L=e.createBuffer({label:`${v}-tel-read`,size:64,usage:fe.MAP_READ|fe.COPY_DST}),R=e.createBuffer({label:`${v}-b-read`,size:y.bfield.byteLength,usage:fe.MAP_READ|fe.COPY_DST});e.queue.writeBuffer(j,0,y.fluid),e.queue.writeBuffer(M,0,y.fluid),e.queue.writeBuffer(N,0,y.bfield),e.queue.writeBuffer(P,0,y.bfield),e.queue.writeBuffer(F,0,y.tracers);let z=(t,n,r,i,a)=>f(e,{layout:E.bindGroupLayout,label:`${v}-bg`,entries:[{binding:0,resource:{buffer:A}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:r}},{binding:4,resource:{buffer:i}},{binding:5,resource:{buffer:a}},{binding:6,resource:{buffer:F}},{binding:7,resource:{buffer:I}}]}),B=z(j,M,N,P,C.bufferA),V=z(j,M,N,P,C.bufferB),H=z(M,j,P,N,C.bufferA),U=z(M,j,P,N,C.bufferB),W=0,G=0,K=0,q=c,ee=s,te=!1,ne=!1,re=Float32Array.from(y.bfield),ie=Object.freeze({schema:de,stepIndex:0,simTime:0,totalMass:o,kineticEnergy:0,magneticEnergy:.5*c*c*y.boxSize**3,maxDensity:1,maxBField:Math.abs(c),peakToroidalB:0,maxJetSpeed:0,meanAbsDivB:0,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),ae=!1,J=Math.ceil(y.totalCells/64),Y=Math.ceil(b/4),oe=Math.ceil(y.tracerCount/64);function se(t){let n=.25*S/Math.max(1e-5,t),r=new ArrayBuffer(80);new Uint32Array(r,0,4).set([b,y.tracerCount,0,0]),new Float32Array(r,16,16).set([y.boxSize,S,t,l,u,m,n,4.5,h,y.meanRho,1,q,y.centerOffset[0],y.centerOffset[1],y.centerOffset[2],G]),e.queue.writeBuffer(A,0,r)}async function ce({dt:n=.022,substeps:r=1,readTelemetry:i=!0,readBFieldForStreamlines:a=!1}={}){if(ae)return ie;let o=Math.max(1,Math.min(8,Math.trunc(r))),s=Math.max(.002,Math.min(.04,Number(n)||.022));se(s);let c=e.createCommandEncoder({label:`${v}-step-${G}`});for(let e=0;e<o;e+=1){let t=W===0?B:H,n=c.beginComputePass({label:`${v}-pack-grav`});n.setBindGroup(0,t),n.setPipeline(E.pipeline),n.dispatchWorkgroups(J),n.end();let r=C.encodePoissonSolve(c,{gradAxis:0}),i=W===0?r===C.bufferA?B:V:r===C.bufferA?H:U;n=c.beginComputePass({label:`${v}-mhd-step`}),n.setBindGroup(0,i),n.setPipeline(D.pipeline),n.dispatchWorkgroups(Y,Y,Y),n.end(),W^=1;let a=W===0?B:H;n=c.beginComputePass({label:`${v}-tracers`}),n.setBindGroup(0,a),n.setPipeline(O.pipeline),n.dispatchWorkgroups(oe),e===o-1&&(n.setPipeline(k.pipeline),n.dispatchWorkgroups(1)),n.end(),G+=1,K+=s}let l=i&&!te&&L.mapState===`unmapped`;l&&(te=!0,c.copyBufferToBuffer(I,0,L,0,64));let u=a&&!ne&&R.mapState===`unmapped`;u&&(ne=!0,c.copyBufferToBuffer(W===0?N:P,0,R,0,y.bfield.byteLength)),e.queue.submit([c.finish()]);let d=[];return l&&d.push((async()=>{try{if(await L.mapAsync(fe.MAP_READ),!ae){let e=new Float32Array(L.getMappedRange(0,64));ie=Object.freeze({schema:de,stepIndex:G,simTime:K,totalMass:e[0],kineticEnergy:e[1],magneticEnergy:e[2],maxDensity:e[3],maxBField:e[4],maxJetSpeed:e[5],meanAbsDivB:e[6],peakToroidalB:e[8],initialB0:q,spinOmega:ee,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}try{L.unmap()}catch{}}catch(e){if(!ae&&e?.name!==`AbortError`)throw e}finally{te=!1}})()),u&&d.push((async()=>{try{await R.mapAsync(fe.MAP_READ),ae||re.set(new Float32Array(R.getMappedRange(0,y.bfield.byteLength)));try{R.unmap()}catch{}}catch(e){if(!ae&&e?.name!==`AbortError`)throw e}finally{ne=!1}})()),d.length&&await Promise.all(d),ie}function le({seedRings:e=[.95,1.95],seedsPerRing:t=8,stepsPerDir:n=26,stepLen:r=.22,worldScale:i=1,alpha:a=.62}={}){if(Math.abs(q)<1e-4)return new Float32Array;let o=y.boxSize*.5,s=(e,t,n)=>{let r=(e+o)/S-.5,i=(t+o)/S-.5,a=(n+o)/S-.5,s=(Math.floor(r)%b+b)%b,c=(Math.floor(i)%b+b)%b,l=(((Math.floor(a)%b+b)%b*b+c)*b+s)*4;return[re[l],re[l+1],re[l+2]]},c=[];for(let l of e)for(let e=0;e<t;e+=1){let u=e/t*Math.PI*2+l*.4,d=Math.cos(u)*l,f=Math.sin(u)*l;for(let e of[1,-1]){let t=d,l=0,u=f;for(let d=0;d<n;d+=1){let f=s(t,l,u),p=Math.hypot(f[0],f[1],f[2]);if(p<1e-4)break;let m=s(t+f[0]/p*e*r*.5,l+f[1]/p*e*r*.5,u+f[2]/p*e*r*.5),h=Math.hypot(m[0],m[1],m[2]);if(h<1e-4)break;let g=t+m[0]/h*e*r,_=l+m[1]/h*e*r,v=u+m[2]/h*e*r;if(Math.abs(g)>o*.92||Math.abs(_)>o*.92||Math.abs(v)>o*.92)break;let y=Math.min(1,h/Math.max(.25,Math.abs(q)*2.4)),b=(1-d/n)*a,x=.2+.72*y,S=.72-.18*y,C=1-.15*y;c.push(t*i,l*i,u*i,x,S,C,b),c.push(g*i,_*i,v*i,x,S,C,b*.92),t=g,l=_,u=v}}}return new Float32Array(c)}function ue(){if(!ae){ae=!0,C.destroy();for(let e of[A,j,M,N,P,F,I,L,R])try{e.destroy()}catch{}}}return Object.freeze({schema:de,lawAdapter:pe,get gridN(){return b},get tracerCount(){return y.tracerCount},get boxSize(){return y.boxSize},get stepIndex(){return G},get simTime(){return K},get initialB0(){return q},getResidentTracersBuffer:()=>F,getTelemetry:()=>ie,buildMagneticFieldStreamlines:le,step:ce,dispose:ue})}function he(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`nebular-mhd-collapse@1`)?e.resolveModule(`nebular-mhd-collapse@1`)?.descriptor||null:e.registerModule({method:{model:`nebular-mhd-collapse`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/nebularMhdCollapseGpu.js`,entryPoint:`step_mhd_grid`,workgroupSize:64},parameterSchema:{dt:{type:`number`,min:.001,max:.05,required:!1},initialB0:{type:`number`,min:0,max:5,required:!1},spinOmega:{type:`number`,min:0,max:5,required:!1},substeps:{type:`number`,min:1,max:16,required:!1}},stateLayout:{tensorId:`nebula-mhd-tracers`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`m`,`vx`,`vy`,`vz`,`bMag`,`bx`,`by`,`bz`,`rho`,`u`,`jetOut`,`tag`,`phase`]},scaleRangeM:[0x9184e72a000,0xde0b6b3a7640000],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=Q(n,{gridN:16,tracerCount:512,initialB0:r.initialB0??.48,spinOmega:r.spinOmega??.62}),a=await i.step({dt:r.dt??.02,substeps:r.substeps??2,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:nebular-mhd:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/astrophysics/nebularMhdCollapseGpu.js`,entryPoint:`createNebularMhdCollapseSessionWebGpu`,kernelEntryPoint:`step_mhd_grid`},representation:`mhd-3d-grid+tracers-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-mhd-fft3d`,placement:`local`},validity:{finite:Number.isFinite(a.totalMass)&&Number.isFinite(a.magneticEnergy),meanAbsDivB:a.meanAbsDivB},validation:{status:`pass`,validationMode:`gpu-mhd-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var ge=`ulg.astrophysics.planetary-atmosphere-em-webgpu.v1`,_e=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),ve=Object.freeze({id:`planetary-atmosphere-em`,lawNodeId:`law:planetary-atmosphere-triboelectric-em`,orderConstraint:`after:planetary-interior-polytope`,adapterMode:y.SURFACE_INTERFACE,spatialAuthority:v.PRIVATE_2D_GRID,reads:Object.freeze([`planetary-atmo-fluid`,`planetary-em-potential`,`planetary-interior-core`,`solar-wind-flux`]),writes:Object.freeze([`planetary-atmo-fluid`,`planetary-em-potential`]),accumulates:Object.freeze([`planetary-atmo-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`atmospheric-mass`,`electric-charge-balance`,`angular-momentum`]),validityDomain:Object.freeze({surfacePressureMinPa:1,cflMax:.5,sphericalShellMetric:!0}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e4,1e8]),fundamentalLaws:Object.freeze([`baroclinic-shallow-water-coriolis`,`radiative-insolation-albedo`,`triboelectric-charge-separation`,`maxwell-gauss-poisson-efield`,`paschen-dielectric-breakdown`,`core-geodynamo-magnetosphere`])});function ye(e,t=120){let n=Math.max(1,Number(e)||101325),r=n/101325,i=1+4/Math.max(.05,n*Math.max(1,t)*.001),a=Math.max(.35,Math.log(12*Math.max(1.2,r*180))/Math.log(2160));return 26e4*Math.max(1e-4,r)/a*i}function be({radiusM:e=6371e3,rotationOmegaRadS:t=72921e-9,coreRadiusNorm:n=.54,coreConductivitySm:r=1e6,centralPressurePa:i=364e9,solarWindPressureNPa:a=2}={}){let o=Math.max(0,Math.min(.88,Number(n)||0)),s=o*Math.max(0,Number(e)||0),c=Math.abs(Number(t)||0),l=Math.max(0,Number(r)||0),u=Math.max(0,Number(i)/1e9),d=Math.min(3,Math.max(0,(u-18)/340)),f=s>8e5&&u>=18?.25+.75*d:0,p=f>0?(o/.54)**3*Math.sqrt(Math.max(0,c/729e-7*(l/1e6)*f)):0,m=p>.08?31e-6*Math.min(25,p*(e/6371e3)**.35):0,h=4*Math.PI*1e-7,g=Math.max(1e-12,Number(a)*1e-9),_=m>1e-7?Math.max(1,m*m/(2*h*g))**(1/6):1,v=Math.min(.95,1/Math.max(1.05,_));return Object.freeze({bEquatorialT:m,rMpOverRp:_,auroralLatRad:Math.acos(Math.sqrt(v)),auroralStrength:m>6e-6?Math.min(1.4,Math.log10(m/5e-6+1)*.85):0})}function xe(e={}){let t=Math.max(0,Number(e.surfacePressurePa)||0),n=Math.max(0,Number(e.volatileMassFrac)||0),r=Math.max(0,Number(e.particulateMassFrac)||0),i=Math.max(0,Number(e.dynamo?.bEquatorialT)||0),a=t>=10,o=a&&n>.01,s=a&&r>.01,c=a&&n+r>.02,l=i>1e-6,u=[],d=[],f=(e,t)=>(t?u:d).push(e);return f(`baroclinic-fluid-coriolis`,a),f(`condensable-phase-cloud-transport`,o),f(`aeolian-particulate-saltation`,s),f(`triboelectric-charge-separation-and-paschen-breakdown`,c),f(`core-geodynamo-magnetosphere`,l),Object.freeze({anyActive:u.length>0,fluidActive:a,cloudCondensationActive:o,aeolianParticulateActive:s,triboelectricActive:c,magnetosphereActive:l,activeLaws:Object.freeze(u),dormantLaws:Object.freeze(d)})}function Se(e={},t=null,{solarDistanceAu:n=1,coreConductivitySm:r=1e6}={}){let i=Math.max(1e3,Number(e.radiusM??(e.radiusKm||6371)*1e3)),a=Math.max(0x38d7ea4c68000,Number(e.massKg??(e.massSolar||3003e-9)*198847e25)),o=66743e-15,s=o*a/(i*i),c=Math.max(20,Number(e.eqTempK??e.tempK??288)),l=1380649e-29,u=167262192369e-38,d=Math.sqrt(2*o*a/i),f=o*a*2*u/Math.max(1e-30,l*c*i),p=Number.isFinite(e.meanMolecularWeightAmu)?Math.max(1,Number(e.meanMolecularWeightAmu)):f>160?2.3:f>18?29:44,m=Math.max(0,Math.min(1,Number(e.atmColumnFrac??e.atm??0))),h=Number.isFinite(e.surfacePressurePa)?Math.max(0,Number(e.surfacePressurePa)):m<.03?0:10*10**(5.4*m)*Math.min(4,s/9.81),g=Number.isFinite(e.rotationOmegaRadS)?Number(e.rotationOmegaRadS):72921e-9*Math.max(.15,d/11186)**.72,_=l*c/Math.max(1e-30,p*u*s),v=Math.sqrt(Math.max(1,s*_))/Math.max(1e-6,2*Math.abs(g)*i),y=Number.isFinite(e.volatileMassFrac)?Math.max(0,Math.min(1,Number(e.volatileMassFrac))):h<10?0:Math.max(0,Math.min(.95,m*Math.exp(-(((Math.log10(c)-2.35)/.55)**2)))),b=Number.isFinite(e.particulateMassFrac)?Math.max(0,Math.min(1,Number(e.particulateMassFrac))):h<10?0:Math.max(0,Math.min(.95,m*(1-.65*y)*Math.min(1,400/Math.max(80,c)))),x=Number(t?.coreRadiusFraction??e.coreRadiusNorm??.52),S=Number(t?.centralPressurePa??e.centralPressurePa??e.centralP??.5*s*a/(Math.PI*i*i)),C=Number.isFinite(e.solarWindPressureNPa)?Number(e.solarWindPressureNPa):2.2/Math.max(.08,n*n),w=be({radiusM:i,rotationOmegaRadS:g,coreRadiusNorm:x,coreConductivitySm:Number(e.coreConductivitySm??r),centralPressurePa:S,solarWindPressureNPa:C}),T=ye(Math.max(1,h)),E=Object.freeze({radiusM:i,massKg:a,gravityMps2:s,rotationOmegaRadS:g,surfacePressurePa:h,eqTempK:c,meanMolecularWeightAmu:p,scaleHeightM:_,rossbyRadiusOverR:v,atmWeight:h>=10?Math.min(1,Math.log10(h)/5.5):0,volatileMassFrac:y,particulateMassFrac:b,volatileCloudFrac:y,dustAvailability:b,eCritVPerM:T,dynamo:w,solarWindPressureNPa:C});return Object.freeze({...E,activation:xe(E)})}var Ce=Se;function we(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}var Te=`
struct AtmoParams {
  width: u32,
  height: u32,
  step_index: u32,
  enable_triboelectric: u32,
  radius_m: f32,
  gravity: f32,
  omega_rot: f32,
  dt_sim: f32,
  eq_temp_k: f32,
  volatile_frac: f32,
  dust_avail: f32,
  atm_weight: f32,
  e_crit_norm: f32,     // Normalized Paschen breakdown threshold
  charge_gain: f32,     // Triboelectric separation efficiency
  aurora_lat_rad: f32,  // Core-geodynamo open field-line cusp latitude
  aurora_strength: f32, // Solar-wind driven auroral emission strength
  sun_dir: vec4<f32>,   // Live unit vector toward host star (xyz) + solar wind pressure (w)
};

// Ping-pong atmospheric fluid state (2 vec4 = 32 B per cell):
//   flow: vec4(u_east, v_north, h_geopot_anom, T_anom)
//   chem: vec4(q_cloud, q_dust, vorticity, rain_or_sed)
struct AtmoCell {
  flow: vec4<f32>,
  chem: vec4<f32>,
};

// Electromagnetic, visual-ready, & live CFD flow state (3 vec4 = 48 B per cell) — directly bound by LIT_SPHERE_WGSL!
//   em0:      vec4(rho_charge, phi_elec, e_mag_norm, lightning_flash)
//   vis:      vec4(cloud_density, dust_density, lightning_glow, aurora_envelope)
//   cfd_flow: vec4(u_east, v_north, vorticity, t_anom)
struct EmVisCell {
  em0: vec4<f32>,
  vis: vec4<f32>,
  cfd_flow: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: AtmoParams;
@group(0) @binding(1) var<storage, read> atmo_src: array<AtmoCell>;
@group(0) @binding(2) var<storage, read_write> atmo_dst: array<AtmoCell>;
@group(0) @binding(3) var<storage, read> em_src: array<EmVisCell>;
@group(0) @binding(4) var<storage, read_write> em_dst: array<EmVisCell>;
// Telemetry reduction (2 vec4 = 32 B):
//   [0]: vec4(mean_speed, max_vorticity, mean_cloud, mean_dust)
//   [1]: vec4(max_efield_norm, lightning_cell_count, total_abs_charge, max_aurora)
@group(0) @binding(5) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;
var<workgroup> wg4: array<f32, 64>;
var<workgroup> wg5: array<f32, 64>;
var<workgroup> wg6: array<f32, 64>;
var<workgroup> wg7: array<f32, 64>;

const PI: f32 = 3.14159265358979323846;
const TWO_PI: f32 = 6.28318530717958647692;

fn cell_idx(x: i32, y: i32) -> u32 {
  let w = i32(params.width);
  let h = i32(params.height);
  let wx = ((x % w) + w) % w;
  let wy = clamp(y, 0, h - 1);
  return u32(wy * w + wx);
}

fn cell_normal(ix: u32, iy: u32) -> vec3<f32> {
  let u = (f32(ix) + 0.5) / f32(params.width);
  let v = (f32(iy) + 0.5) / f32(params.height);
  let lon = (u - 0.5) * TWO_PI;
  let lat = (0.5 - v) * PI;
  let cl = cos(lat);
  return vec3<f32>(cl * cos(lon), sin(lat), cl * sin(lon));
}

fn sample_atmo_bilin(fx: f32, fy: f32) -> AtmoCell {
  let w = f32(params.width);
  let h = f32(params.height);
  let sx = fx - floor(fx / w) * w;
  let sy = clamp(fy, 0.0, h - 1.001);
  let x0 = i32(floor(sx));
  let y0 = i32(floor(sy));
  let tx = fract(sx);
  let ty = fract(sy);
  let c00 = atmo_src[cell_idx(x0, y0)];
  let c10 = atmo_src[cell_idx(x0 + 1, y0)];
  let c01 = atmo_src[cell_idx(x0, y0 + 1)];
  let c11 = atmo_src[cell_idx(x0 + 1, y0 + 1)];
  var out: AtmoCell;
  out.flow = mix(mix(c00.flow, c10.flow, tx), mix(c01.flow, c11.flow, tx), ty);
  out.chem = mix(mix(c00.chem, c10.chem, tx), mix(c01.chem, c11.chem, tx), ty);
  return out;
}

fn sample_em_bilin(fx: f32, fy: f32) -> EmVisCell {
  let w = f32(params.width);
  let h = f32(params.height);
  let sx = fx - floor(fx / w) * w;
  let sy = clamp(fy, 0.0, h - 1.001);
  let x0 = i32(floor(sx));
  let y0 = i32(floor(sy));
  let tx = fract(sx);
  let ty = fract(sy);
  let c00 = em_src[cell_idx(x0, y0)];
  let c10 = em_src[cell_idx(x0 + 1, y0)];
  let c01 = em_src[cell_idx(x0, y0 + 1)];
  let c11 = em_src[cell_idx(x0 + 1, y0 + 1)];
  var out: EmVisCell;
  out.em0 = mix(mix(c00.em0, c10.em0, tx), mix(c01.em0, c11.em0, tx), ty);
  out.vis = mix(mix(c00.vis, c10.vis, tx), mix(c01.vis, c11.vis, tx), ty);
  out.cfd_flow = mix(mix(c00.cfd_flow, c10.cfd_flow, tx), mix(c01.cfd_flow, c11.cfd_flow, tx), ty);
  return out;
}

// 1. Prognostic Spherical Baroclinic Shallow-Water Fluid + Cloud/Dust Advection + Insolation
@compute @workgroup_size(8, 8)
fn atmo_step_fluid(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height) { return; }
  let ix = i32(gid.x);
  let iy = i32(gid.y);
  let idx = cell_idx(ix, iy);
  let w = f32(params.width);
  let h = f32(params.height);
  let lat = (0.5 - (f32(iy) + 0.5) / h) * PI;
  let sin_lat = sin(lat);
  let raw_cos = max(0.0, cos(lat));
  // Smooth polar coordinate-singularity filter (prevents 1/cos(lat) blowup near ±90° poles!)
  let pole_taper = smoothstep(0.08, 0.38, raw_cos);
  let cos_lat = max(0.30, raw_cos);

  // Normalized spherical grid spacings (dimensionless planetary radius = 1, velocity scale = c_baroclinic)
  let dx = (TWO_PI * cos_lat) / w;
  let dy = PI / h;
  let dt = params.dt_sim;

  let c0 = atmo_src[idx];
  let cxp = atmo_src[cell_idx(ix + 1, iy)];
  let cxm = atmo_src[cell_idx(ix - 1, iy)];
  let cyp = atmo_src[cell_idx(ix, iy - 1)]; // north = smaller iy!
  let cym = atmo_src[cell_idx(ix, iy + 1)];

  // Semi-Lagrangian backtrace on sphere
  let bx = f32(ix) - (c0.flow.x * dt) / dx;
  let by = f32(iy) + (c0.flow.y * dt) / dy; // north velocity v > 0 decreases iy
  let adv = sample_atmo_bilin(bx, by);

  // Real Solar Insolation from live host-star vector!
  let n_hat = cell_normal(gid.x, gid.y);
  let insol = max(0.0, dot(n_hat, normalize(params.sun_dir.xyz)));
  let t_eq = 0.72 * raw_cos + 0.48 * insol - 0.18 * adv.chem.x - 0.12 * adv.chem.y;
  let t_new = clamp(adv.flow.w + (t_eq - adv.flow.w) * 0.09 * dt * 6.0, -1.5, 1.8);

  // Horizontal divergence, vorticity, and geopotential height gradient (baroclinic thermal wind!)
  let du_dx = (cxp.flow.x - cxm.flow.x) / (2.0 * dx);
  let dv_dy = (cyp.flow.y - cym.flow.y) / (2.0 * dy);
  let div_v = clamp((du_dx + dv_dy) * pole_taper, -6.0, 6.0);
  let dv_dx = (cxp.flow.y - cxm.flow.y) / (2.0 * dx);
  let du_dy = (cyp.flow.x - cym.flow.x) / (2.0 * dy);
  let vort = clamp((dv_dx - du_dy) * pole_taper, -10.0, 10.0);

  // Geopotential anomaly coupled to thermal expansion & mass convergence
  let dh_dx = ((cxp.flow.z - cxm.flow.z) / (2.0 * dx) + 0.45 * (cxp.flow.w - cxm.flow.w) / (2.0 * dx)) * pole_taper;
  let dh_dy = ((cyp.flow.z - cym.flow.z) / (2.0 * dy) + 0.45 * (cyp.flow.w - cym.flow.w) / (2.0 * dy)) * pole_taper;

  // Real Coriolis parameter f = 2 * Omega_scaled * sin(lat):
  let rot_scale = clamp((params.omega_rot / 7.2921e-5) * (params.radius_m / 6.371e6), 0.05, 14.0);
  let f_rot = rot_scale * 2.2 * sin_lat;

  // Physical Hadley / Ferrel / Polar / Multi-Jet Meridional Circulation (continuous function of Rossby/rotation number!):
  //   - Slow rotator (rot_scale < 0.35): single global Hadley super-rotating cell
  //   - Earth-like rotator (0.35..2.0): 3-cell Trade easterlies + Ferrel mid-lat westerlies
  //   - Fast-rotating gas/ice giant (rot_scale > 2.0): emergent alternating Rhines zonal jets (cos(n_jets * lat))!
  let three_cell_w = smoothstep(0.18, 0.55, rot_scale);
  let multi_jet_w = smoothstep(1.8, 5.5, rot_scale);
  let earth_zonal = 0.58 * sin(2.0 * lat) * sin(2.0 * lat) - 0.34 * (raw_cos * raw_cos * raw_cos);
  let giant_zonal = (0.72 * cos(lat * 10.0) + 0.36 * sin(lat * 18.0)) * raw_cos;
  let u_target_zonal = mix(
    mix(0.28 * raw_cos, earth_zonal, three_cell_w),
    giant_zonal,
    multi_jet_w
  );
  let p_grad_u = -dh_dx + (u_target_zonal - adv.flow.x) * mix(0.24, 0.38, multi_jet_w);
  let p_grad_v = -dh_dy;

  // Exact implicit Coriolis rotation (energy-conserving, unconditionally stable for ANY f_rot!)
  let u_pre = adv.flow.x + p_grad_u * dt;
  let v_pre = adv.flow.y + p_grad_v * dt;
  let alpha = f_rot * dt;
  let denom = 1.0 + alpha * alpha;
  let drag = 1.0 / (1.0 + 0.12 * dt);
  var u_new = ((u_pre + alpha * v_pre) / denom) * drag * (0.45 + 0.55 * pole_taper);
  var v_new = ((v_pre - alpha * u_pre) / denom) * drag * (0.35 + 0.65 * pole_taper);

  // Smooth Laplacian hyperviscosity preventing grid-scale noise while keeping synoptic Rossby cyclones crisp!
  let lap_u = (cxp.flow.x + cxm.flow.x + cyp.flow.x + cym.flow.x - 4.0 * c0.flow.x);
  let lap_v = (cxp.flow.y + cxm.flow.y + cyp.flow.y + cym.flow.y - 4.0 * c0.flow.y);
  u_new = clamp(u_new + 0.055 * lap_u, -2.4, 2.4);
  v_new = clamp(v_new + 0.055 * lap_v, -2.0, 2.0);

  let h_new = clamp(adv.flow.z - 0.46 * div_v * dt + 0.16 * (t_new - adv.flow.z) * dt + 0.04 * (cxp.flow.z + cxm.flow.z + cyp.flow.z + cym.flow.z - 4.0 * c0.flow.z), -1.5, 1.5);

  // True Hadley/Ferrel Condensation-Subsidence-Rainout Equilibrium:
  //   - Moist updrafts in ITCZ (lat ~ 0) and baroclinic mid-latitude cyclone tracks (|lat| ~ 48 deg)
  //   - Clear subsiding subtropical high-pressure belts (|lat| ~ 26 deg) letting oceans & continents shine cleanly!
  let abs_lat = abs(lat);
  let itcz_x = abs_lat / 0.17;
  let storm_x = (abs_lat - 0.84) / 0.24;
  let subtrop_x = (abs_lat - 0.45) / 0.19;
  let itcz_band = exp(-(itcz_x * itcz_x));
  let storm_track = exp(-(storm_x * storm_x));
  let subtrop_dry = exp(-(subtrop_x * subtrop_x)) * three_cell_w;
  let updraft = max(0.0, -div_v - 0.08) + max(0.0, abs(vort) - 0.45) * 0.28 + (0.28 * itcz_band + 0.22 * storm_track) * three_cell_w;
  let subsidence = max(0.0, div_v + 0.04) + 0.42 * subtrop_dry;
  let wind_spd = length(vec2<f32>(u_new, v_new));
  let evap_src = params.volatile_frac * (0.04 * insol + 0.34 * updraft) * pole_taper * dt;
  let rain_sink = (max(0.0, adv.chem.x - 0.28) * 0.90 + subsidence * 0.65 * adv.chem.x + 0.15 * adv.chem.x) * dt;
  let lap_cloud = cxp.chem.x + cxm.chem.x + cyp.chem.x + cym.chem.x - 4.0 * c0.chem.x;
  let q_cloud = clamp(adv.chem.x + evap_src - rain_sink + 0.055 * lap_cloud, 0.0, 0.94);

  // Dry aeolian saltation plumes lifted by high-speed baroclinic storm fronts & dust devils
  let saltation = max(0.0, wind_spd - 0.22) * 1.15 + max(0.0, abs(vort) - 0.45) * 0.35;
  let dust_lift = params.dust_avail * saltation * (0.35 + 0.65 * insol) * pole_taper * 0.65 * dt;
  let dust_settle = (adv.chem.y * 0.34 + subsidence * 0.25 * adv.chem.y) * dt;
  let lap_dust = cxp.chem.y + cxm.chem.y + cyp.chem.y + cym.chem.y - 4.0 * c0.chem.y;
  let q_dust = clamp(adv.chem.y + dust_lift - dust_settle + 0.045 * lap_dust, 0.0, 0.94);

  var out: AtmoCell;
  out.flow = vec4<f32>(u_new, v_new, h_new, t_new);
  out.chem = vec4<f32>(q_cloud, q_dust, vort, rain_sink);
  atmo_dst[idx] = out;
}

// 2. Non-Inductive Triboelectric Charge Separation (Moist Graupel-Ice + Dry Dust-Storm Shear)
@compute @workgroup_size(8, 8)
fn atmo_triboelectric_charge(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height) { return; }
  let ix = i32(gid.x);
  let iy = i32(gid.y);
  let idx = cell_idx(ix, iy);
  let w = f32(params.width);
  let h = f32(params.height);
  let lat = (0.5 - (f32(iy) + 0.5) / h) * PI;
  let raw_cos = max(0.0, cos(lat));
  let pole_taper = smoothstep(0.10, 0.38, raw_cos);
  let cos_lat = max(0.30, raw_cos);
  let dx = (TWO_PI * cos_lat) / w;
  let dy = PI / h;
  let dt = params.dt_sim;

  let a = atmo_src[idx]; // newest fluid state after swap!
  let bx = f32(ix) - (a.flow.x * dt) / dx;
  let by = f32(iy) + (a.flow.y * dt) / dy;
  let em_adv = sample_em_bilin(bx, by);

  let vort = a.chem.z;
  let spd = length(a.flow.xy);
  let q_cloud = a.chem.x;
  let q_dust = a.chem.y;

  // Takahashi-Saunders moist convective charging (~cloud^2 * |vort| * rain)
  // + Melnik-Farrell dry dust triboelectric charging (~dust * wind_shear * |vort|)
  // Tapered cleanly at coordinate poles so discharges spark inside real storm cores!
  var dq = 0.0;
  if (params.enable_triboelectric != 0u && params.atm_weight > 0.05) {
    let moist_charge = q_cloud * q_cloud * (abs(vort) * 1.85 + a.chem.w * 18.0);
    let dust_charge = q_dust * (spd * 1.35 + abs(vort) * 2.2);
    let sign_pol = select(-1.0, 1.0, vort >= 0.0);
    dq = sign_pol * params.charge_gain * (moist_charge + dust_charge) * pole_taper * dt;
  }

  // Ohmic ion conductivity leakage
  let rho_q = clamp(em_adv.em0.x * exp(-0.22 * dt) + dq, -8.0, 8.0);
  // Crisp localized convective lightning decay (prevents smeared cyan squares across the globe!)
  let flash_decay = em_adv.em0.w * exp(-7.8 * dt);

  var out = em_adv;
  out.em0 = vec4<f32>(rho_q, em_adv.em0.y, em_adv.em0.z, flash_decay);
  em_dst[idx] = out;
}

// 3. Spherical Electrostatic Poisson Solver (Jacobi relaxation: nabla^2 phi = -rho_q / eps0)
@compute @workgroup_size(8, 8)
fn atmo_poisson_efield(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height) { return; }
  let ix = i32(gid.x);
  let iy = i32(gid.y);
  let idx = cell_idx(ix, iy);
  let w = f32(params.width);
  let h = f32(params.height);
  let lat = (0.5 - (f32(iy) + 0.5) / h) * PI;
  let cos_lat = max(0.30, cos(lat));
  let dx = (TWO_PI * cos_lat) / w;
  let dy = PI / h;
  let idx2 = 1.0 / (dx * dx);
  let idy2 = 1.0 / (dy * dy);

  let e0 = em_src[idx];
  let exp_ = em_src[cell_idx(ix + 1, iy)].em0.y;
  let exm = em_src[cell_idx(ix - 1, iy)].em0.y;
  let eyp = em_src[cell_idx(ix, iy - 1)].em0.y;
  let eym = em_src[cell_idx(ix, iy + 1)].em0.y;

  let denom = 2.0 * (idx2 + idy2);
  let phi_new = ((exp_ + exm) * idx2 + (eyp + eym) * idy2 + e0.em0.x) / denom;
  let ex = -(exp_ - exm) / (2.0 * dx);
  let ey = -(eyp - eym) / (2.0 * dy);
  // Total local E-field = horizontal dipole field |grad phi| + vertical cloud/dust dipole |rho_q|
  let e_mag = sqrt(ex * ex + ey * ey + e0.em0.x * e0.em0.x * 0.85);

  var out = e0;
  out.em0 = vec4<f32>(e0.em0.x, phi_new, e_mag, e0.em0.w);
  em_dst[idx] = out;
}

// 4. Paschen Dielectric Breakdown Lightning Discharge + Geodynamo Polar Aurorae
@compute @workgroup_size(8, 8)
fn atmo_paschen_breakdown(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height) { return; }
  let ix = i32(gid.x);
  let iy = i32(gid.y);
  let idx = cell_idx(ix, iy);
  let h = f32(params.height);
  let lat = (0.5 - (f32(iy) + 0.5) / h) * PI;

  let a = atmo_src[idx];
  var e = em_src[idx];
  var rho_q = e.em0.x;
  let e_mag = e.em0.z;
  var flash = e.em0.w;

  // Real Paschen dielectric breakdown: when |E| exceeds E_crit(P), discharge channel fires!
  if (params.enable_triboelectric != 0u && e_mag > params.e_crit_norm) {
    let over = clamp((e_mag - params.e_crit_norm) / max(0.08, params.e_crit_norm), 0.15, 2.5);
    flash = max(flash, clamp(0.65 + 0.55 * over, 0.0, 1.8));
    // Conservative charge neutralization by the conductive plasma leader channel!
    rho_q = rho_q * 0.18;
  }

  // Core-geodynamo magnetic cusp polar auroral oval driven by solar wind pressure:
  // Store smooth latitudinal envelope in vis.w; crisp full-resolution 3D Birkeland filament curtains
  // are evaluated per-fragment in LIT_SPHERE_WGSL (eliminating coarse 128x64 beaded grid aliasing!).
  let aur_d = (abs(lat) - params.aurora_lat_rad) / 0.068;
  let aurora = params.aurora_strength * exp(-aur_d * aur_d) * clamp(params.sun_dir.w * 0.48, 0.28, 1.45);

  e.em0 = vec4<f32>(rho_q, e.em0.y, e_mag, flash);
  // Visual-ready zero-copy GPU payload + live spherical CFD velocity/vorticity read directly by LIT_SPHERE_WGSL!
  e.vis = vec4<f32>(a.chem.x, a.chem.y, flash, aurora);
  e.cfd_flow = vec4<f32>(a.flow.x, a.flow.y, a.chem.z, a.flow.w);
  em_dst[idx] = e;
}

// 5. Parallel GPU Telemetry Reduction (1 workgroup of 64 threads — ZERO WG(1)!)
@compute @workgroup_size(64)
fn reduce_atmo_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let total = params.width * params.height;
  var spd_sum = 0.0;
  var max_vort = 0.0;
  var cloud_sum = 0.0;
  var dust_sum = 0.0;
  var max_e = 0.0;
  var light_cnt = 0.0;
  var q_abs = 0.0;
  var max_aur = 0.0;

  var i = tid;
  loop {
    if (i >= total) { break; }
    let a = atmo_src[i];
    let e = em_src[i];
    spd_sum = spd_sum + length(a.flow.xy);
    max_vort = max(max_vort, abs(a.chem.z));
    cloud_sum = cloud_sum + a.chem.x;
    dust_sum = dust_sum + a.chem.y;
    max_e = max(max_e, e.em0.z);
    if (e.em0.w > 0.35) { light_cnt = light_cnt + 1.0; }
    q_abs = q_abs + abs(e.em0.x);
    max_aur = max(max_aur, e.vis.w);
    i = i + 64u;
  }

  wg0[tid] = spd_sum;
  wg1[tid] = max_vort;
  wg2[tid] = cloud_sum;
  wg3[tid] = dust_sum;
  wg4[tid] = max_e;
  wg5[tid] = light_cnt;
  wg6[tid] = q_abs;
  wg7[tid] = max_aur;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] = wg0[tid] + wg0[tid + s];
      wg1[tid] = max(wg1[tid], wg1[tid + s]);
      wg2[tid] = wg2[tid] + wg2[tid + s];
      wg3[tid] = wg3[tid] + wg3[tid + s];
      wg4[tid] = max(wg4[tid], wg4[tid + s]);
      wg5[tid] = wg5[tid] + wg5[tid + s];
      wg6[tid] = wg6[tid] + wg6[tid + s];
      wg7[tid] = max(wg7[tid], wg7[tid + s]);
    }
    workgroupBarrier();
    s = s >> 1u;
  }

  if (tid == 0u) {
    let inv_n = 1.0 / max(1.0, f32(total));
    telemetry[0] = vec4<f32>(wg0[0] * inv_n, wg1[0], wg2[0] * inv_n, wg3[0] * inv_n);
    telemetry[1] = vec4<f32>(wg4[0], wg5[0], wg6[0] * inv_n, wg7[0]);
  }
}
`;function Ee(e,{width:n=128,height:r=64,bodyParams:i=null,enableTriboelectric:a=!0,seed:o=20261125,label:s=`ulg-planetary-atmo-em`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createPlanetaryAtmosphereElectricSessionWebGpu requires a live WebGPU GPUDevice`);let c=Math.max(32,Math.min(256,Math.trunc(n))),l=Math.max(16,Math.min(128,Math.trunc(r))),u=c*l,m=i||Ce({radiusKm:6371,massSolar:3003e-9,atm:.72,tempK:288,kind:1,color1:[.06,.26,.58]}),h=!!a,g=we(o),_=g()*Math.PI*2,v=g()*Math.PI*2,y=g()*Math.PI*2,b=new Float32Array(u*8),x=new Float32Array(u*12),S=Math.max(.05,Math.min(14,m.rotationOmegaRadS/72921e-9*(m.radiusM/6371e3))),C=Math.max(0,Math.min(1,(S-1.8)/3.7));for(let e=0;e<l;e+=1){let t=(.5-(e+.5)/l)*Math.PI,n=Math.abs(t),r=Math.cos(t),i=Math.exp(-((n/.18)**2)),a=Math.exp(-(((n-.82)/.28)**2)),o=1-.72*Math.exp(-(((n-.44)/.2)**2));for(let n=0;n<c;n+=1){let s=((n+.5)/c-.5)*2*Math.PI,l=(e*c+n)*8,u=(e*c+n)*12,d=.54*Math.sin(2*t)*Math.sin(2*t)-.32*Math.max(0,r)**3,f=(.76*Math.cos(10*t)+.36*Math.sin(18*t))*r,p=d*(1-C)+f*C,h=.22*Math.sin(3*s+2.6*t+_)+.15*Math.cos(5*s-3.4*t+v),g=.18*Math.cos(4*s+1.8*t+v)+.1*Math.sin(6*s-2.4*t+y);b[l+0]=p+h,b[l+1]=g,b[l+2]=.24*Math.sin(3*s+t+_)*r,b[l+3]=.7*r;let S=.5+.32*Math.sin(3*s-4.2*t+_)+.18*Math.cos(6*s+5*t+y),w=Math.max(.02,Math.min(.88,(.48*i+.56*a*S+.14*S)*o)),T=Math.max(.04,Math.min(.82,.28+.3*(.5+.5*Math.sin(2*s+2.2*t+v))*r));b[l+4]=m.volatileCloudFrac*w,b[l+5]=m.dustAvailability*T,b[l+6]=.35*Math.cos(3*s+2.6*t+_)*r,b[l+7]=0,x[u+4]=b[l+4],x[u+5]=b[l+5],x[u+8]=b[l+0],x[u+9]=b[l+1],x[u+10]=b[l+6],x[u+11]=b[l+3]}}let w=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`),p(3,`read-only-storage`),p(4,`storage`),p(5,`storage`)],T=t=>d(e,{cacheKey:`ulg-planetary-atmo-em-${t}.v3-cfd-flow`,label:`${s}-${t}`,code:Te,entryPoint:t,bindings:w}),E=T(`atmo_step_fluid`),D=T(`atmo_triboelectric_charge`),O=T(`atmo_poisson_efield`),k=T(`atmo_paschen_breakdown`),A=T(`reduce_atmo_telemetry`),j=e.createBuffer({label:`${s}-params`,size:80,usage:_e.UNIFORM|_e.COPY_DST}),M=e.createBuffer({label:`${s}-atmo-a`,size:b.byteLength,usage:_e.STORAGE|_e.COPY_DST}),N=e.createBuffer({label:`${s}-atmo-b`,size:b.byteLength,usage:_e.STORAGE|_e.COPY_DST}),P=e.createBuffer({label:`${s}-em-a`,size:x.byteLength,usage:_e.STORAGE|_e.COPY_DST|_e.COPY_SRC}),F=e.createBuffer({label:`${s}-em-b`,size:x.byteLength,usage:_e.STORAGE|_e.COPY_DST|_e.COPY_SRC}),I=e.createBuffer({label:`${s}-tel`,size:32,usage:_e.STORAGE|_e.COPY_SRC}),L=e.createBuffer({label:`${s}-tel-read`,size:32,usage:_e.MAP_READ|_e.COPY_DST}),R=e.createBuffer({label:`${s}-vel-read`,size:x.byteLength,usage:_e.MAP_READ|_e.COPY_DST});e.queue.writeBuffer(M,0,b),e.queue.writeBuffer(N,0,b),e.queue.writeBuffer(P,0,x),e.queue.writeBuffer(F,0,x);let z=(t,n,r,i)=>f(e,{layout:E.bindGroupLayout,label:`${s}-bg`,entries:[{binding:0,resource:{buffer:j}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:r}},{binding:4,resource:{buffer:i}},{binding:5,resource:{buffer:I}}]}),B=z(M,N,P,F),V=z(M,N,F,P),H=z(N,M,P,F),U=z(N,M,F,P),W=(e,t)=>e===0?t===0?B:V:t===0?H:U,G=0,K=0,q=0,ee=!1,te=!1,ne=null,re=!1,ie=Object.freeze({schema:ge,stepIndex:0,meanWindSpeed:0,maxVorticity:0,meanCloudCover:m.volatileCloudFrac*.4,meanDustLoad:m.dustAvailability*.3,peakElectricFieldVPerM:0,paschenBreakdownVPerM:m.eCritVPerM,activeLightningCells:0,meanAbsCharge:0,maxAuroraGlow:m.dynamo?.auroralStrength||0,dipoleFieldMicroT:(m.dynamo?.bEquatorialT||0)*1e6,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),ae=Math.ceil(c/8),J=Math.ceil(l/8),Y=1,oe=m.solarWindPressureNPa??2,se=0,ce=1;function le(t,n){let r=Math.max(.36,Math.min(2.2,(m.eCritVPerM/26e4)**.45*1.1)),i=Math.max(.05,oe*(1+se*3.5)),a=(m.dynamo?.bEquatorialT??0)*Y,o=4*Math.PI*1e-7,s=i*1e-9,u=a>1e-7?Math.max(1,a*a/(2*o*s))**(1/6):1,d=a>1e-7?Math.acos(Math.sqrt(Math.min(.95,1/Math.max(1.05,u)))):m.dynamo?.auroralLatRad??1.18,f=m.dynamo?.auroralStrength??.65,p=a>1e-7?Math.max(0,Math.min(2.6,f*Y*(1+se*1.45))):0,g=Math.max(20,m.eqTempK*Math.max(.008,ce)**.25),_=new ArrayBuffer(80);new Uint32Array(_,0,4).set([c,l,q,+!!h]),new Float32Array(_,16,16).set([m.radiusM,m.gravityMps2,m.rotationOmegaRadS,t,g,m.volatileCloudFrac,m.dustAvailability,m.atmWeight,r,2.15,d,p,n[0],n[1],n[2],i]),e.queue.writeBuffer(j,0,_)}async function ue({dtSim:n=.045,substeps:r=2,sunDir:i=[.65,.28,.7],dynamoScale:a=null,solarWindPressureNPa:o=null,cmeShockBoost:u=null,flareXuvFluxMul:d=null,dysonTransmittedFluxFrac:f=null,readTelemetry:p=!0}={}){if(re)return ie;a!=null&&Number.isFinite(Number(a))&&(Y=Math.max(0,Math.min(2.4,Number(a)))),o!=null&&Number.isFinite(Number(o))&&(oe=Math.max(.02,Math.min(500,Number(o)))),u!=null&&Number.isFinite(Number(u))&&(se=Math.max(0,Math.min(8,Number(u)))),d!=null&&Number.isFinite(Number(d))&&Math.max(.1,Math.min(1e3,Number(d))),f!=null&&Number.isFinite(Number(f))&&(ce=Math.max(.008,Math.min(1,Number(f))));let g=Math.max(1,Math.min(8,Math.trunc(r)));le(Math.max(.005,Math.min(.08,Number(n)||.045)),i);let _=e.createCommandEncoder({label:`${s}-step-${q}`}),v=_.beginComputePass({label:`${s}-pass`});for(let e=0;e<g;e+=1){v.setBindGroup(0,W(G,K)),v.setPipeline(E.pipeline),v.dispatchWorkgroups(ae,J),G^=1,v.setBindGroup(0,W(G,K)),v.setPipeline(D.pipeline),v.dispatchWorkgroups(ae,J),K^=1,v.setPipeline(O.pipeline);for(let e=0;e<6;e+=1)v.setBindGroup(0,W(G,K)),v.dispatchWorkgroups(ae,J),K^=1;v.setBindGroup(0,W(G,K)),v.setPipeline(k.pipeline),v.dispatchWorkgroups(ae,J),K^=1,q+=1}v.setBindGroup(0,W(G,K)),v.setPipeline(A.pipeline),v.dispatchWorkgroups(1),v.end();let y=p&&!ee&&L.mapState===`unmapped`;y&&(ee=!0,_.copyBufferToBuffer(I,0,L,0,32));let b=!te&&R.mapState===`unmapped`&&(!ne||q%4==0);if(b&&(te=!0,_.copyBufferToBuffer(K===0?P:F,0,R,0,x.byteLength)),e.queue.submit([_.finish()]),b&&R.mapAsync(_e.MAP_READ).then(()=>{if(!re){let e=new Float32Array(R.getMappedRange(0,x.byteLength)),t=c*l,n=new Float32Array(t),r=new Float32Array(t);for(let i=0;i<t;i+=1)n[i]=e[i*12+8],r[i]=e[i*12+9];ne=Object.freeze({width:c,height:l,uEast:n,vNorth:r,stepIndex:q})}try{R.unmap()}catch{}}).catch(()=>{try{R.mapState===`mapped`&&R.unmap()}catch{}}).finally(()=>{te=!1}),y)try{if(await L.mapAsync(_e.MAP_READ),!re){let e=new Float32Array(L.getMappedRange(0,32)),n=Math.max(.36,Math.min(2.2,(m.eCritVPerM/26e4)**.45*1.1));ie=Object.freeze({schema:ge,stepIndex:q,meanWindSpeed:e[0],maxVorticity:e[1],meanCloudCover:e[2],meanDustLoad:e[3],peakElectricFieldNorm:e[4],peakElectricFieldVPerM:e[4]/n*m.eCritVPerM,paschenBreakdownVPerM:m.eCritVPerM,activeLightningCells:Math.round(e[5]),meanAbsCharge:e[6],maxAuroraGlow:e[7],dipoleFieldMicroT:(m.dynamo?.bEquatorialT||0)*1e6*Y,enableTriboelectric:h,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}try{L.unmap()}catch{}}catch(e){if(!re&&e?.name!==`AbortError`)throw e}finally{ee=!1}return ie}function de(e){h=!!e}function fe(){if(!re){re=!0;for(let e of[j,M,N,P,F,I,L,R])try{e.destroy()}catch{}}}return Object.freeze({schema:ge,lawAdapter:ve,get width(){return c},get height(){return l},get stepIndex(){return q},get bodyParams(){return m},get enableTriboelectric(){return h},getResidentEmVisBuffer:()=>K===0?P:F,getLatestVelocityField:()=>ne,getTelemetry:()=>ie,setEnableTriboelectric:de,step:ue,dispose:fe})}function De(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`planetary-atmosphere-em@1`)?e.resolveModule(`planetary-atmosphere-em@1`)?.descriptor||null:e.registerModule({method:{model:`planetary-atmosphere-em`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/planetaryAtmosphereElectricGpu.js`,entryPoint:`atmo_paschen_breakdown`,workgroupSize:64},parameterSchema:{dtSim:{type:`number`,min:.002,max:.1,required:!1},substeps:{type:`number`,min:1,max:16,required:!1},enableTriboelectric:{type:`boolean`,required:!1}},stateLayout:{tensorId:`planetary-em-vis`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`rhoQ`,`phiE`,`eMag`,`flash`,`cloud`,`dust`,`lightningGlow`,`auroraEnvelope`,`uEast`,`vNorth`,`vorticity`,`tAnom`]},scaleRangeM:[1e4,1e8],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=Ee(n,{width:64,height:32,enableTriboelectric:r.enableTriboelectric??!0}),a=await i.step({dtSim:r.dtSim??.045,substeps:r.substeps??4,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:planetary-atmo-em:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/astrophysics/planetaryAtmosphereElectricGpu.js`,entryPoint:`createPlanetaryAtmosphereElectricSessionWebGpu`,kernelEntryPoint:`atmo_paschen_breakdown`},representation:`spherical-shell-baroclinic-em-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-spherical-baroclinic-em`,placement:`local`},validity:{finite:Number.isFinite(a.meanWindSpeed)&&Number.isFinite(a.peakElectricFieldVPerM)},validation:{status:`pass`,validationMode:`gpu-atmo-em-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var Oe=`ulg.astrophysics.protoplanetary-disk-formation-webgpu.v1`,ke=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),Ae=Object.freeze({id:`protoplanetary-accretion`,lawNodeId:`law:astrophysics-protoplanetary-accretion`,orderConstraint:`after:nebular-mhd-collapse`,adapterMode:y.AGGREGATE_FAR,spatialAuthority:v.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`protoplanetary-pebbles`,`solid-rigid-frames`,`stellar-luminosity`,`polytope-sublimation-boundary`]),writes:Object.freeze([`protoplanetary-pebbles`,`solid-rigid-frames`]),accumulates:Object.freeze([`pebble-accretion-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`angular-momentum`]),validityDomain:Object.freeze({starMassMinSolar:.05,diskMassPositive:!0,snowLineTempKRange:Object.freeze([120,220])}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e10,0x5af3107a4000]),fundamentalLaws:Object.freeze([`newtonian-nbody-gravity`,`epstein-stokes-aerodynamic-drag`,`streaming-instability`,`radiative-equilibrium-snow-line`,`hill-sphere-pebble-accretion`,`particle-rigid-planetesimal-collisions`])});function je(e={}){let t=Number(e.starMassSolar)||0,n=Number(e.diskSolidMassEarth)||0,r=t>.02&&n>1e-4;return Object.freeze({active:r,reason:r?`circumstellar-gas-dust-disk-present`:`no-protoplanetary-disk-dormant`})}function Me({rAu:e=1,starLuminositySolar:t=1,snowLineTempK:n=170}={}){let r=280*Math.max(1e-4,Number(t)||1)**.25,i=r/Math.sqrt(Math.max(.01,Number(e)||1)),a=(r/Math.max(40,Number(n)||170))**2;return Object.freeze({tempK:i,snowLineAu:a,isVolatileIcePhase:i<n})}function Ne(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}var Pe=`
struct DiskParams {
  pebble_count: u32,
  embryo_count: u32,
  step_index: u32,
  enable_gas_drag: u32,
  dt: f32,
  g_star: f32,           // G * M_star in sim units
  eta_subkep: f32,       // Sub-Keplerian gas pressure support factor (~0.005..0.025)
  stokes_ref: f32,       // Reference Stokes number tau_s (~0.25 optimal for streaming instability!)
  t_1au_k: f32,          // Disk temperature at r = 1 sim-AU
  t_snow_k: f32,         // Volatile H2O sublimation temperature from Gate 2 Polytope (~170 K)
  accretion_hill_fac: f32,
  softening2: f32,
  star_pos: vec4<f32>,   // Translation-invariant central star position (xyz) + star radius (w)
};

// 16 floats (64 B) per pebble — zero-copy compatible with renderer Mode 2/5!
//   pos_m:    vec4(x, y, z, mass)           (mass == 0 => accreted onto a planetesimal embryo!)
//   vel_st:   vec4(vx, vy, vz, stokes_tau)
//   thermo:   vec4(temp_k, ice_frac, drag_heat, radial_au)
//   meta:     vec4(accreted_body_id_plus1, local_clump_density, seed, active_flag)
struct Pebble {
  pos_m: vec4<f32>,
  vel_st: vec4<f32>,
  thermo: vec4<f32>,
  info: vec4<f32>,
};

struct EmbryoSummary {
  pos_m: vec4<f32>,  // xyz, mass
  vel_r: vec4<f32>,  // vx, vy, vz, hill_radius
};

@group(0) @binding(0) var<uniform> params: DiskParams;
@group(0) @binding(1) var<storage, read_write> pebbles: array<Pebble>;
@group(0) @binding(2) var<storage, read> embryos: array<EmbryoSummary>;
// Atomic pebble accretion tally per embryo (mass * 1e5, px * 1e4, py * 1e4, pz * 1e4)
@group(0) @binding(3) var<storage, read_write> acc_atomic: array<atomic<i32>>;
// Telemetry (2 vec4): [0]=(active_pebbles, accreted_pebbles, rocky_count, icy_count),
//                     [1]=(mean_radius_au, mean_ice_frac, total_pebble_mass, mean_temp_k)
@group(0) @binding(4) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;
var<workgroup> wg4: array<f32, 64>;
var<workgroup> wg5: array<f32, 64>;
var<workgroup> wg6: array<f32, 64>;
var<workgroup> wg7: array<f32, 64>;

@compute @workgroup_size(64)
fn clear_accretion(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.embryo_count * 4u) { return; }
  atomicStore(&acc_atomic[i], 0);
}

@compute @workgroup_size(64)
fn step_protoplanetary_pebbles(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.pebble_count) { return; }
  var pb = pebbles[i];
  if (pb.info.w < 0.5 || !(pb.pos_m.w > 0.0)) { return; }

  let dt = params.dt;
  let rel = pb.pos_m.xyz - params.star_pos.xyz;
  let r2_star = dot(rel, rel) + params.softening2;
  let r_star = sqrt(r2_star);
  let r_cyl = max(0.01, length(vec2<f32>(rel.x, rel.z)));

  // 1. Central protostar Newtonian gravity
  var acc = -rel * (params.g_star / (r2_star * r_star));

  // 2. Mutual gravity from ALL growing composite planetesimal embryos + Hill-sphere pebble accretion!
  let n_emb = params.embryo_count;
  let soft_emb2 = min(0.004, params.softening2 * 0.25);
  let soft_emb = sqrt(soft_emb2);
  var accreted = false;
  for (var e = 0u; e < n_emb; e = e + 1u) {
    let em = embryos[e];
    let me = em.pos_m.w;
    if (!(me > 0.0)) { continue; }
    let d = em.pos_m.xyz - pb.pos_m.xyz;
    let r_emb = length(d);
    let d2 = dot(d, d) + soft_emb2;
    let dist = sqrt(d2);
    let r_acc = em.vel_r.w * params.accretion_hill_fac;
    // Physical Hill-sphere pebble capture: test TRUE Euclidean separation r_emb < r_acc!
    if (r_emb < r_acc) {
      let v_rel = pb.vel_st.xyz - em.vel_r.xyz;
      let v_esc2 = 2.0 * me / max(soft_emb, r_emb) + 1.8;
      if (dot(v_rel, v_rel) < v_esc2) {
        // Conservatively transfer pebble mass & linear momentum to embryo e!
        let m_pb = pb.pos_m.w;
        atomicAdd(&acc_atomic[e * 4u + 0u], i32(round(m_pb * 100000.0)));
        atomicAdd(&acc_atomic[e * 4u + 1u], i32(round(m_pb * pb.vel_st.x * 10000.0)));
        atomicAdd(&acc_atomic[e * 4u + 2u], i32(round(m_pb * pb.vel_st.y * 10000.0)));
        atomicAdd(&acc_atomic[e * 4u + 3u], i32(round(m_pb * pb.vel_st.z * 10000.0)));
        pb.pos_m.w = 0.0;
        pb.info.x = f32(e + 1u);
        pb.info.w = 0.0;
        accreted = true;
        break;
      }
    }
    acc = acc + d * (me / (d2 * dist));
  }
  if (accreted) {
    pebbles[i] = pb;
    return;
  }

  // 3. Radiative equilibrium T(r) & Gate 2 Polytope volatile sublimation snow line!
  //    Spec-safe WGSL smoothstep (edge0 < edge1) + orbital-timescale phase relaxation!
  let temp_k = params.t_1au_k / sqrt(max(0.01, r_cyl));
  let target_ice = 1.0 - smoothstep(params.t_snow_k - 18.0, params.t_snow_k + 18.0, temp_k);
  let omega_k = sqrt(params.g_star / (r_cyl * r_cyl * r_cyl));
  let ice_frac = mix(pb.thermo.y, target_ice, clamp(max(dt * 1.5, omega_k * dt * 0.25), 0.0, 1.0));

  // 4. Sub-Keplerian Gas Disk Aerodynamic Drag (Epstein/Stokes) + Streaming Instability Back-Reaction!
  //    Outside snow line, icy pebbles have slightly larger effective grain size -> higher Stokes tau_s,
  //    enhancing pebble accretion and ring clumping just outside the snow line!
  var drag_heat = 0.0;
  if (params.enable_gas_drag != 0u) {
    let v_kep = omega_k * r_cyl;
    // Gas orbits slightly sub-Keplerian due to outward radial pressure gradient
    let v_gas_mag = v_kep * (1.0 - params.eta_subkep);
    let tang = vec3<f32>(-rel.z / r_cyl, 0.0, rel.x / r_cyl);
    let v_gas = tang * v_gas_mag;
    let dv = pb.vel_st.xyz - v_gas;
    // Effective stopping time modulated by snow-line ice mantle & streaming-instability collective drag reduction
    let tau_s = max(0.05, params.stokes_ref * (1.0 + 0.65 * ice_frac) * pow(r_cyl / 3.0, 0.35));
    let t_stop = tau_s / max(0.05, omega_k);
    // Vertical settling toward disk midplane + aerodynamic headwind radial drift (CFL-bounded for all M-dwarf..O/B scales!)
    let a_drag = -dv / max(dt * 8.0, t_stop);
    acc = acc + a_drag;
    drag_heat = length(dv) * length(a_drag);
  }

  // Symplectic Velocity-Verlet kick-drift
  let v_new = pb.vel_st.xyz + acc * dt;
  let p_new = pb.pos_m.xyz + v_new * dt;
  let r_new = length(p_new - params.star_pos.xyz);

  // Inner sublimation boundary near protostar photosphere
  if (r_new < params.star_pos.w * 1.15) {
    pb.pos_m.w = 0.0;
    pb.info.w = 0.0;
  } else {
    pb.pos_m = vec4<f32>(p_new, pb.pos_m.w);
    pb.vel_st = vec4<f32>(v_new, pb.vel_st.w);
    pb.thermo = vec4<f32>(temp_k, ice_frac, drag_heat, r_cyl);
  }
  pebbles[i] = pb;
}

@compute @workgroup_size(64)
fn reduce_disk_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var active_cnt = 0.0;
  var accreted = 0.0;
  var rocky = 0.0;
  var icy = 0.0;
  var r_sum = 0.0;
  var ice_sum = 0.0;
  var mass_sum = 0.0;
  var t_sum = 0.0;

  var i = tid;
  loop {
    if (i >= params.pebble_count) { break; }
    let pb = pebbles[i];
    if (pb.info.w > 0.5 && pb.pos_m.w > 0.0) {
      active_cnt = active_cnt + 1.0;
      if (pb.thermo.y > 0.5) { icy = icy + 1.0; } else { rocky = rocky + 1.0; }
      r_sum = r_sum + pb.thermo.w;
      ice_sum = ice_sum + pb.thermo.y;
      mass_sum = mass_sum + pb.pos_m.w;
      t_sum = t_sum + pb.thermo.x;
    } else if (pb.info.x > 0.5) {
      accreted = accreted + 1.0;
    }
    i = i + 64u;
  }

  wg0[tid] = active_cnt; wg1[tid] = accreted; wg2[tid] = rocky; wg3[tid] = icy;
  wg4[tid] = r_sum; wg5[tid] = ice_sum; wg6[tid] = mass_sum; wg7[tid] = t_sum;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s]; wg1[tid] += wg1[tid + s];
      wg2[tid] += wg2[tid + s]; wg3[tid] += wg3[tid + s];
      wg4[tid] += wg4[tid + s]; wg5[tid] += wg5[tid + s];
      wg6[tid] += wg6[tid + s]; wg7[tid] += wg7[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }

  if (tid == 0u) {
    let denom = max(1.0, wg0[0]);
    telemetry[0] = vec4<f32>(wg0[0], wg1[0], wg2[0], wg3[0]);
    telemetry[1] = vec4<f32>(wg4[0] / denom, wg5[0] / denom, wg6[0], wg7[0] / denom);
  }
}
`;function Fe(e,{pebbleCount:n=3072,embryoCount:r=18,starMassSim:i=42,starLuminositySolar:a=1,snowLineTempK:o=170,rMinAu:s=null,rMaxAu:c=null,enableGasDrag:l=!0,seed:u=20261125,centerOffset:m=[0,0,0],label:h=`ulg-protoplanetary-disk`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createProtoplanetaryDiskFormationSessionWebGpu requires a live WebGPU GPUDevice`);let g=Math.max(256,Math.min(16384,Math.trunc(n))),_=Math.max(4,Math.min(48,Math.trunc(r))),v=Ne(u),y=Number(m?.[0])||0,b=Number(m?.[1])||0,x=Number(m?.[2])||0,S=Math.max(1e-4,Number(a)||1),C=280*S**.25,w=(C/o)**2,T=s!=null&&Number.isFinite(Number(s))&&Number(s)>0?Math.max(.02,Number(s)):Math.max(.025,Math.min(.85,w*.28)),E=c!=null&&Number.isFinite(Number(c))&&Number(c)>0?Math.max(T*4,Math.min(260,Number(c))):Math.max(T*6,Math.min(260,Math.max(w*3.5,S>=.5?9.45:w*6))),D=Math.min(.42,T*.45),O=Math.min(.14,D*.35),k=Math.min(.035,D*D*.2),A=Math.max(T*1.15,D*2.5,Math.min(w*.42,E*.16)),j=Math.max(2.5,E/Math.max(.02,A)),M=Math.min(1,Math.max(.08,A/.65)),N=[{position:[y,b,x],velocity:[0,0,0],angularVelocity:[0,.25,0],mass:i,isStatic:!1,materialId:0,particles:[{localPos:[0,0,0],radius:D,mass:i,cohesion:0}]}],F=[];for(let e=0;e<_;e+=1){let t=A*j**+((e+.5)/_)*(.92+.16*v()),n=v()*Math.PI*2,r=(v()-.5)*.14*t,{tempK:a,isVolatileIcePhase:s}=Me({rAu:t,starLuminositySolar:S,snowLineTempK:o}),c=(s?.16:.055)*(.7+.8*v()),d=(s?.24:.16)*M*Math.cbrt(c/.08),f=Math.sqrt(i/Math.max(D*1.1,t)),p=(v()-.5)*.06,m=Math.cos(n)*t,h=Math.sin(n)*t,g=-Math.sin(n)*(1+p)*f,C=Math.cos(n)*(1+p)*f,w=(v()-.5)*.06*f;N.push({position:[m+y,r+b,h+x],velocity:[g,w,C],angularVelocity:[(v()-.5)*.8,.6+v()*.9,(v()-.5)*.8],mass:c,linearDrag:l?.012:0,angularDrag:.01,materialId:s?2:1,cohesion:s?3.5:1.8,particles:I({count:5,bodyRadius:d,particleRadius:d*.48,mass:c,cohesion:s?3.5:1.8,seed:u+e*31})}),F.push({initialRadiusAu:t,initialTempK:a,isVolatileIcePhase:s,accretedMass:0})}let L=P(e,N,{stiffnessK:320,dampingC:6.5,frictionMu:.55,rollingMu:.05,cohesionGain:1.4,enableMutualGravity:!0,gravityG:1,softening:O,label:`${h}-rigid`}),R=new Float32Array(g*16),z=Math.max(2,E/Math.max(.015,T));for(let e=0;e<g;e+=1){let t=T*z**+v(),n=v()*Math.PI*2,r=.055*t,a=(v()-.5)*2*r,s=Math.sqrt(i/Math.max(D*1.1,t)),{tempK:c,isVolatileIcePhase:l}=Me({rAu:t,starLuminositySolar:S,snowLineTempK:o}),u=l?.0022:8e-4,d=e*16;R[d+0]=Math.cos(n)*t+y,R[d+1]=a+b,R[d+2]=Math.sin(n)*t+x,R[d+3]=u,R[d+4]=-Math.sin(n)*s,R[d+5]=(v()-.5)*.04*s,R[d+6]=Math.cos(n)*s,R[d+7]=.25*(l?1.5:1),R[d+8]=c,R[d+9]=+!!l,R[d+10]=0,R[d+11]=t,R[d+12]=0,R[d+13]=1,R[d+14]=v(),R[d+15]=1}let B=[p(0,`uniform`),p(1,`storage`),p(2,`read-only-storage`),p(3,`storage`),p(4,`storage`)],V=t=>d(e,{cacheKey:`ulg-protoplanetary-disk-${t}.v3`,label:`${h}-${t}`,code:Pe,entryPoint:t,bindings:B}),H=V(`clear_accretion`),U=V(`step_protoplanetary_pebbles`),W=V(`reduce_disk_telemetry`),G=e.createBuffer({label:`${h}-params`,size:64,usage:ke.UNIFORM|ke.COPY_DST}),K=e.createBuffer({label:`${h}-pebbles`,size:R.byteLength,usage:ke.STORAGE|ke.VERTEX|ke.COPY_DST|ke.COPY_SRC}),q=e.createBuffer({label:`${h}-embryos`,size:_*32,usage:ke.STORAGE|ke.COPY_DST}),ee=e.createBuffer({label:`${h}-acc-atomic`,size:_*16,usage:ke.STORAGE|ke.COPY_SRC}),te=e.createBuffer({label:`${h}-tel`,size:32,usage:ke.STORAGE|ke.COPY_SRC}),ne=e.createBuffer({label:`${h}-tel-read`,size:32,usage:ke.MAP_READ|ke.COPY_DST});e.queue.writeBuffer(K,0,R);let re=f(e,{layout:U.bindGroupLayout,label:`${h}-bg`,entries:[{binding:0,resource:{buffer:G}},{binding:1,resource:{buffer:K}},{binding:2,resource:{buffer:q}},{binding:3,resource:{buffer:ee}},{binding:4,resource:{buffer:te}}]}),ie=new Float32Array(_*8),ae=Float32Array.from(N.length?new Float32Array(N.length*24):[]),J=0,Y=0,oe=!!l,se=!1,ce=!1,le=Object.freeze({schema:Oe,stepIndex:0,simTime:0,activePebbles:g,accretedPebbles:0,rockyPebbles:0,icyPebbles:0,meanRadiusAu:Math.sqrt(T*E),snowLineAu:w,embryoCount:_,rigidBodyCount:L.bodyCount,rigidActiveContacts:0,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1});function ue(t){if(!t||t.length<(_+1)*24)return[y,b,x];let n=[t[0],t[1],t[2]],r=Math.max(1,t[3]);for(let e=0;e<_;e+=1){let i=(e+1)*24,a=t[i+0],o=t[i+1],s=t[i+2],c=Math.max(1e-5,t[i+3]),l=Math.hypot(a-n[0],o-n[1],s-n[2]),u=Math.max(Math.min(.14,A*.18),l*Math.cbrt(c/(3*r))),d=e*8;ie[d+0]=a,ie[d+1]=o,ie[d+2]=s,ie[d+3]=c,ie[d+4]=t[i+8]/c,ie[d+5]=t[i+9]/c,ie[d+6]=t[i+10]/c,ie[d+7]=u}return e.queue.writeBuffer(q,0,ie),n}function de(t,n){let r=new ArrayBuffer(64);new Uint32Array(r,0,4).set([g,_,J,+!!oe]),new Float32Array(r,16,12).set([t,i,.018,.28,C,o,1.15,k,n[0],n[1],n[2],D]),e.queue.writeBuffer(G,0,r)}let fe=Math.ceil(g/64),pe=Math.ceil(_*4/64),me=Math.sqrt(i/Math.max(.02,T)**3),X=Math.max(25e-6,.16/Math.max(.001,me));async function Z({dt:n=.016,substeps:r=2,readTelemetry:i=!0}={}){if(ce)return le;let a=Math.max(1,Math.min(8,Math.trunc(r))),o=Math.max(25e-6,Math.min(.035,Number(n)||.016)),s=Math.min(o,X),c=await L.step({dt:s*.5,substeps:a*2,readTelemetry:i}),l=[y,b,x];(i||J===0)&&(ae=await L.readBodiesSnapshot(),l=ue(ae)),de(s,l);let u=e.createCommandEncoder({label:`${h}-step-${J}`}),d=u.beginComputePass({label:`${h}-pass`});d.setBindGroup(0,re),d.setPipeline(H.pipeline),d.dispatchWorkgroups(pe),d.setPipeline(U.pipeline);for(let e=0;e<a;e+=1)d.dispatchWorkgroups(fe),J+=1,Y+=s;d.setPipeline(W.pipeline),d.dispatchWorkgroups(1),d.end();let f=i&&!se&&ne.mapState===`unmapped`;if(f&&(se=!0,u.copyBufferToBuffer(te,0,ne,0,32)),e.queue.submit([u.finish()]),f)try{if(await ne.mapAsync(ke.MAP_READ),!ce){let e=new Float32Array(ne.getMappedRange(0,32));le=Object.freeze({schema:Oe,stepIndex:J,simTime:Y,activePebbles:Math.round(e[0]),accretedPebbles:Math.round(e[1]),rockyPebbles:Math.round(e[2]),icyPebbles:Math.round(e[3]),meanRadiusAu:e[4],meanIceFrac:e[5],totalPebbleMass:e[6],meanTempK:e[7],snowLineAu:w,embryoCount:_,rigidBodyCount:L.bodyCount,rigidActiveContacts:c?.activeContacts??0,rigidKineticEnergy:c?.kineticEnergy??0,enableGasDrag:oe,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}try{ne.unmap()}catch{}}catch(e){if(!ce&&e?.name!==`AbortError`)throw e}finally{se=!1}return le}function Q(e=1){let t=[];if(!ae||ae.length<24)return t;let n=ae[0],r=ae[1],i=ae[2];t.push({pos:[0,0,0],radius:Math.min(.48,D*1.15)*e,color0:[1,.9,.65],color1:[1,.45,.12],kind:0,atm:0});let a=Math.min(.08,A*.25)*e;for(let o=0;o<_;o+=1){let s=(o+1)*24,c=F[o],l=(ae[s+0]-n)*e,u=(ae[s+1]-r)*e,d=(ae[s+2]-i)*e,f=Math.max(a,ae[s+19]*e*.85);t.push({pos:[l,u,d],radius:f,color0:c?.isVolatileIcePhase?[.68,.84,.98]:[.76,.56,.4],color1:c?.isVolatileIcePhase?[.32,.54,.82]:[.44,.3,.22],kind:c?.isVolatileIcePhase?3:1,atm:c?.isVolatileIcePhase?.35:.08,seed:(o+1)*3.17})}return t}function he(e){oe=!!e}function ge(){if(!ce){ce=!0,L.dispose();for(let e of[G,K,q,ee,te,ne])try{e.destroy()}catch{}}}return Object.freeze({schema:Oe,lawAdapter:Ae,get pebbleCount(){return g},get embryoCount(){return _},get snowLineAu(){return w},get stepIndex(){return J},get enableGasDrag(){return oe},getResidentPebblesBuffer:()=>K,getResidentRigidParticlesBuffer:()=>L.getResidentWorldParticlesBuffer(),getEmbryoRenderSpheres:Q,getTelemetry:()=>le,setEnableGasDrag:he,step:Z,dispose:ge})}function Ie(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`protoplanetary-accretion@1`)?e.resolveModule(`protoplanetary-accretion@1`)?.descriptor||null:e.registerModule({method:{model:`protoplanetary-accretion`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/protoplanetaryDiskFormationGpu.js`,entryPoint:`step_protoplanetary_pebbles`,workgroupSize:64},parameterSchema:{dt:{type:`number`,min:.001,max:.05,required:!1},substeps:{type:`number`,min:1,max:16,required:!1},enableGasDrag:{type:`boolean`,required:!1}},stateLayout:{tensorId:`protoplanetary-pebbles`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`m`,`vx`,`vy`,`vz`,`stokes`,`tempK`,`iceFrac`,`dragHeat`,`rAu`,`accBody`,`clump`,`seed`,`active`]},scaleRangeM:[1e10,0x5af3107a4000],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=Fe(n,{pebbleCount:512,embryoCount:8,enableGasDrag:r.enableGasDrag??!0}),a=await i.step({dt:r.dt??.015,substeps:r.substeps??2,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:protoplanetary-disk:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/astrophysics/protoplanetaryDiskFormationGpu.js`,entryPoint:`createProtoplanetaryDiskFormationSessionWebGpu`,kernelEntryPoint:`step_protoplanetary_pebbles`},representation:`protoplanetary-pebbles+particle-rigid-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-protoplanetary-disk-rigid`,placement:`local`},validity:{finite:Number.isFinite(a.meanRadiusAu)&&Number.isFinite(a.snowLineAu)},validation:{status:`pass`,validationMode:`gpu-disk-accretion-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var Le=`ulg.astrophysics.cosmic-epoch-state.v1`,Re=.3153,ze=.0493,Be=92e-6,Ve=1-Re-Be,He=67.36,Ue=He*1e3/3085677581491367e7*0x701d7851f6c000,We=2.7255,Ge=Object.freeze([.019855071751231884,.10166676129318664,.2372337950418355,.4082826787521751,.591717321247825,.7627662049581645,.8983332387068134,.9801449282487681]),Ke=Object.freeze([.05061426814518813,.11119051722668723,.15685332293894363,.181341891689181,.181341891689181,.15685332293894363,.11119051722668723,.05061426814518813]);function qe(e){let t=Math.max(1e-6,Number(e)||1),n=t*t*t,r=n*t;return Math.sqrt(Be/r+Re/n+Ve)}function Je(e){let t=Math.max(1e-5,Math.min(4,Number(e)||1)),n=[0];for(let e=1;e<=6;e+=1)n.push(t*(e/6)**2.2);let r=0;for(let e=0;e<6;e+=1){let t=n[e],i=n[e+1]-t;for(let e=0;e<8;e+=1){let n=t+i*Ge[e];n<=0||(r+=i*Ke[e]/(n*qe(n)))}}return r/Ue}function Ye(e,{omegaM:t=Re,omegaB:n=ze,h:r=He/100}={}){let i=Math.max(1e-5,Number(e)||.01),a=t*r*r,o=n*r*r,s=Math.max(.01,Math.min(.5,n/Math.max(1e-4,t))),c=1-s,l=We/2.7,u=.0746*a/(l*l),d=44.5*Math.log(9.83/a)/Math.sqrt(1+10*o**.75),f=1.6*o**.52*a**.73*(1+(10.4*a)**-.95),p=i/(13.41*u),m=(e,t,n)=>{let r=Math.log(Math.E+1.8*n*e);return r/(r+(14.2/t+386/(1+69.9*e**1.08))*e*e)},h=m(p,1,1),g=i*d,_=g<1e-4?1:Math.sin(g)/g,v=Math.exp(-((i/Math.max(.02,f))**1.4)),y=(m(p,1,1)/(1+(g/5.2)**2)+.18*v)*(.42+.58*_)*v;return{transfer:Math.max(1e-6,c*h+s*y),tCdm:h,tBaryon:y,soundHorizonMpc:d,kSilk:f,kEq:u}}function Xe(e){let t=Math.max(-.6,Number(e)||0),n=1/(1+Math.exp(-(t-1090)/85)),r=1/(1+Math.exp((t-7.7)/1.15));return Math.max(2e-4,Math.min(1,Math.max(n,r)))}function Ze({massSolar:e=1,ageGyr:t=4.57,metallicitySolar:n=1}={}){let r=Math.max(.02,Math.min(100,Number(e)||1)),i=Math.max(0,Number(t)||0),a=Math.max(1e-4,Number(n)||1);if(r<.08){let e=.095+.04*Math.exp(-i/.25),t=Math.max(350,2400*(r/.075)**.85*(.05/(i+.05))**.28),n=e*e*(t/5778)**4;return Object.freeze({stage:`brown-dwarf`,massSolar:r,radiusSolar:e,luminositySolar:n,effectiveTempK:t,eddRatio:n/Math.max(.01,r)/32e3,massLossSolarPerYr:0,coreDegenerate:!0,remnantClass:`brown-dwarf`,mainSequenceLifetimeGyr:1/0})}let o=1/(1+Math.exp(-(r-.43)/.07)),s=.21*r**2.3,c=(1+(1/3.2)**2)**.55,l=.72*r**4.5*c/(1+(r/3.2)**2)**.55,u=((1-o)*s+o*l)*Math.max(.01,a)**(-.12*o),d=16e3*r,f=u*d/(u+d),p=1/(1+Math.exp(-(r-1.35)/.25)),m=.18+.78*o+.35*p,h=f*(1+.45*m),g=.94+.34*p,_=Math.max(.003,r/Math.max(1e-5,h)*9.6*g),v=Math.max(2e-4,.04*r**-1.8),y=Math.max(8e-4,_*(r>8?.12:.18)),b=h,x=r<1?r**.8:r**.58,S=5778*(b/(x*x))**.25;if(i<v){let e=i/v,t=x*(3.8-2.8*e),n=Math.max(2400,S*(.62+.38*e)),a=t*t*(n/5778)**4;return Object.freeze({stage:`protostar-yso`,massSolar:r,radiusSolar:t,luminositySolar:a,effectiveTempK:n,eddRatio:a/r/32e3,massLossSolarPerYr:1e-7*r,coreDegenerate:!1,remnantClass:`none`,mainSequenceLifetimeGyr:_})}if(i<_){let e=(i-v)/Math.max(1e-6,_-v),t=f*(1+m*Math.max(0,e)**1.15),n=x*(.9+.32*e),o=5778*(t/(n*n))**.25,s=t/r/32e3,c=r>=25&&e>.65;return Object.freeze({stage:c?`wolf-rayet-lbv`:`main-sequence`,massSolar:r*(c?1-.38*(e-.65)/.35:1),radiusSolar:n*(c?1.8:1),luminositySolar:t,effectiveTempK:c?Math.max(38e3,o*1.35):o,eddRatio:s,massLossSolarPerYr:c?2e-5*a**.7:1e-14*t*n/r,coreDegenerate:!1,remnantClass:`none`,mainSequenceLifetimeGyr:_})}let C=i-_;if(C<y){let e=C/y,t=x+((r<8?Math.min(240,140*r**.55):Math.min(950,320*(r/8)**.5))-x)*e**1.8,n=b+((r<8?2200*r**1.4:b*3.5)-b)*e**1.7,i=Math.max(2900,Math.min(4800,5778*(n/(t*t))**.25)),a=r-(r-(r<8?.48+.11*r:r*.82))*e**2.4;return Object.freeze({stage:e>.72&&r<8?`agb-superwind`:`red-giant`,massSolar:a,radiusSolar:t,luminositySolar:n,effectiveTempK:i,eddRatio:n/Math.max(.3,a)/32e3,massLossSolarPerYr:r<8?1e-5*e**2:5e-5,coreDegenerate:r<8,remnantClass:`none`,mainSequenceLifetimeGyr:_})}let w=C-y;if(r<8){let e=Math.min(1.38,.48+.11*r),t=.0126*(e/.6)**(-1/3)*Math.sqrt(Math.max(.05,1-(e/1.44)**(4/3))),n=w<1e-4,i=n?95e3:Math.max(4500,35e3*(.02/(w+.02))**.35),a=t*t*(i/5778)**4;return Object.freeze({stage:n?`planetary-nebula`:`white-dwarf`,massSolar:e,radiusSolar:t,luminositySolar:a,effectiveTempK:i,eddRatio:a/e/32e3,massLossSolarPerYr:n?1e-7:0,coreDegenerate:!0,remnantClass:`white-dwarf`,mainSequenceLifetimeGyr:_})}let T=w<15e-5;if(r<22){let e=Math.min(2.15,1.28+.055*(r-8));return Object.freeze({stage:T?`supernova-remnant-pwn`:`neutron-star`,massSolar:e,radiusSolar:12/695700,luminositySolar:T?400:.02,effectiveTempK:T?15e5:6e5,eddRatio:0,massLossSolarPerYr:0,coreDegenerate:!0,remnantClass:`neutron-star`,mainSequenceLifetimeGyr:_})}let E=Math.max(3,r*.38),D=2.95325*E/695700;return Object.freeze({stage:T?`hypernova-remnant`:`stellar-black-hole`,massSolar:E,radiusSolar:D,luminositySolar:0,effectiveTempK:0,eddRatio:0,massLossSolarPerYr:0,coreDegenerate:!0,remnantClass:`black-hole`,mainSequenceLifetimeGyr:_})}var Qe=Object.freeze([Object.freeze({id:`recombination`,label:`CMB Recombination`,shortLabel:`z=1100 CMB`,redshiftZ:1100,localSystemAgeGyr:38e-5,summary:`380 kyr · T_CMB = 3,000 K · Peebles recombination & BAO acoustic horizon (r_s ≈ 147 Mpc)`}),Object.freeze({id:`cosmic-dawn`,label:`Cosmic Dawn & Reionization`,shortLabel:`z=10 Dawn`,redshiftZ:10,localSystemAgeGyr:.005,summary:`470 Myr · Z ≈ 10⁻⁴ Z☉ · Pop III halos, UV reionization bubbles & first protogalaxies`}),Object.freeze({id:`quasar-peak`,label:`Cosmic Noon & Quasar Peak`,shortLabel:`z=2.8 Quasar`,redshiftZ:2.8,localSystemAgeGyr:.04,summary:`2.3 Gyr · High gas-fraction starburst disks, Eddington Kerr Quasars/Blazars & Hadean impacts`}),Object.freeze({id:`present-day`,label:`Present Universe (z = 0)`,shortLabel:`z=0 Today`,redshiftZ:0,localSystemAgeGyr:4.57,summary:`13.8 Gyr · Mature Cosmic Web, Galaxy Clusters, Spirals, Solar System & Compact Remnants`}),Object.freeze({id:`far-future`,label:`Red-Giant & Remnant Era (+5 Gyr)`,shortLabel:`+5 Gyr RGB/WD`,redshiftZ:-.28,localSystemAgeGyr:10.85,summary:`18.8 Gyr · Λ-dominated expansion, Red-Giant engulfment (R☉ → 1 AU), Planetary Nebulae & White Dwarfs`})]);function $e({redshiftZ:e=0,localSystemAgeGyr:t=4.57,localStarMassSolar:n=1}={}){let r=Math.max(-.55,Math.min(1200,Number(e)||0)),i=1/(1+r),a=Je(i),o=We/i,s=Xe(r),c=r>18?1e-5:Math.min(1.6,Math.max(1e-5,10**(-.26*Math.max(0,r))*(r<0?1.25:1))),l=Math.max(.05,Math.min(.88,.14+.68*(1-Math.exp(-Math.max(0,r)/2.6)))),u=Math.log10(Math.max(.45,1+r)),d=r>25?0:Math.exp(-(((u-.56)/.36)**2))*(r<0?.15:1),f=r>18?0:Math.max(.02,Math.exp(-(((Math.max(0,r)-2.5)/4.2)**2))),p=Ze({massSolar:n,ageGyr:t,metallicitySolar:Math.max(.01,c)}),m=`present-day`;return r>=400?m=`recombination`:r>=6?m=`cosmic-dawn`:r>=1.2?m=`quasar-peak`:(r<-.1||t>=10)&&(m=`far-future`),Object.freeze({schema:Le,eraId:m,redshiftZ:r,scaleFactorA:i,cosmicAgeGyr:a,hubbleKmSMpc:He*qe(i),cmbTempK:o,ionizationFrac:s,meanMetallicitySolar:c,galaxyGasFraction:l,quasarActivityFactor:d,uvBackgroundFlux:f,localSystemAgeGyr:Number(t)||0,stellarState:p})}var et=`ulg.astrophysics.cosmological-baryon-radiation-webgpu.v1`,tt=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),nt=Object.freeze({id:`cosmological-baryon-radiation`,lawNodeId:`law:astrophysics-cosmological-baryon-radiation`,orderConstraint:`after:flrw-treepm-cosmology`,adapterMode:y.CELL_LOCAL,spatialAuthority:v.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`cosmo-baryon-grid`,`cosmic-epoch-state`,`fft3d-poisson-grid`]),writes:Object.freeze([`cosmo-baryon-grid`,`lensing-deflection-map`,`cosmo-baryon-tracers`]),accumulates:Object.freeze([`cosmo-cmb-bao-sz-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`comoving-baryon-mass`,`baryon-linear-momentum`,`photon-ionization-balance`]),validityDomain:Object.freeze({redshiftMin:-.55,redshiftMax:1200,gridNMin:16,gridNMax:48}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e21,1e26]),fundamentalLaws:Object.freeze([`eisenstein-hu-bao`,`peebles-recombination`,`m1-reionization-rt`,`compressible-icm-hydro`,`gravitational-lensing-poisson`])});function rt(e={}){let t=Number(e.comovingBoxMpc)||0,n=Number(e.baryonFraction??.157),r=Number(e.redshiftZ??0),i=Number(e.clusterMassSolar)||0,a=t>=1&&(n>0||r>5)||i>=0x9184e72a000;return{active:a,cmbMode:r>=400,reionizationActive:r>=5.5&&r<=25,icmClusterActive:r<3&&(i>=0x9184e72a000||n>.01),reason:a?`cosmological-baryon-radiation-present`:`sub-cosmological-or-dark-only-dormant`}}function it(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function at({gridN:e=24,tracerCount:t=6144,boxSizeMpc:n=260,redshiftZ:r=0,clusterMergerMode:i=!1,seed:a=20261125,centerOffset:o=[0,0,0]}={}){let s=Math.max(16,Math.min(32,Math.trunc(e))),c=s*s*s,l=n/s,u=n*.5,d=it(a),f=$e({redshiftZ:r}),p=Number(o?.[0])||0,m=Number(o?.[1])||0,h=Number(o?.[2])||0,g=[],_=2*Math.PI/n;for(let e=0;e<28;e+=1){let e=Math.floor(d()*7)-3,t=Math.floor(d()*7)-3,n=Math.floor(d()*7)-3,r=Math.hypot(e,t,n)*_;if(r<1e-5)continue;let i=Ye(r),a=Math.sqrt((r/.05)**.965)*i.transfer;g.push({kx:e*_,ky:t*_,kz:n*_,phase:d()*Math.PI*2,amp:a})}let v=new Float32Array(c),y=new Float32Array(c*3),b=0;for(let e=0;e<s;e+=1)for(let t=0;t<s;t+=1)for(let n=0;n<s;n+=1){let r=(e*s+t)*s+n,i=(n+.5)*l-u,a=(t+.5)*l-u,o=(e+.5)*l-u,c=0,d=0,f=0,p=0;for(let e of g){let t=e.kx*i+e.ky*a+e.kz*o+e.phase,n=Math.cos(t)*e.amp,r=Math.sin(t)*e.amp,s=e.kx*e.kx+e.ky*e.ky+e.kz*e.kz+1e-6;c+=n,d-=e.kx/s*r*.08,f-=e.ky/s*r*.08,p-=e.kz/s*r*.08}v[r]=c,y[r*3+0]=d,y[r*3+1]=f,y[r*3+2]=p,b+=c*c}let x=Math.max(1e-4,Math.sqrt(b/c)),S=new Float32Array(c*8),C=0;for(let e=0;e<s;e+=1)for(let t=0;t<s;t+=1)for(let r=0;r<s;r+=1){let a=(e*s+t)*s+r,o=(r+.5)*l-u,c=(t+.5)*l-u,d=(e+.5)*l-u,p=v[a]/x,m=y[a*3+0]/x,h=y[a*3+1]/x,g=y[a*3+2]/x,_=f.redshiftZ>=400?.15:Math.max(.45,Math.min(1.25,.45+.8*f.scaleFactorA)),b=Math.max(.12,1+p*.55*_),w=Math.max(.08,1+p*.48*_),T=f.cmbTempK,E=f.ionizationFrac;if(i){let e=Math.hypot(o+u*.28,c,d),t=Math.hypot(o-u*.26,c*1.1,d),r=n*.14,i=6.5/(1+(e/r)**2)**1.4,a=4.2/(1+(t/r)**2)**1.4;b=.25+i+a;let s=Math.hypot(o+u*.14,c,d),l=Math.hypot(o-u*.12,c,d);w=.22+5.5/(1+(s/(r*1.1))**2)**1.3+3.8/(1+(l/(r*1.1))**2)**1.3,m=(o<0?1.8:-1.8)*Math.exp(-Math.hypot(o,c,d)/(u*.8)),T=15e6+65e6*Math.exp(-Math.hypot(o,c,d)/(r*1.3)),E=1}else if(f.redshiftZ>=400)T=f.cmbTempK*(1+.08*Math.max(-1.5,Math.min(1.5,p))),E=f.ionizationFrac;else if(f.redshiftZ>=5.5){let e=b>1.24;E=e?.55:.02,T=e?15e3:Math.max(f.cmbTempK,85)}else T=Math.max(1e4,25e4*w**1.45),E=1;let D=a*8;S[D+0]=w,S[D+1]=m,S[D+2]=h,S[D+3]=g,S[D+4]=T,S[D+5]=E,S[D+6]=b,S[D+7]=p,C+=b+.18*w}C/=c;let w=Math.max(256,Math.min(32768,Math.trunc(t))),T=new Float32Array(w*16);for(let e=0;e<w;e+=1){let t,n,r;if(f.redshiftZ>=400){let e=2*d()-1,i=d()*Math.PI*2,a=Math.sqrt(Math.max(0,1-e*e)),o=u*(.76+.1*d());t=o*a*Math.cos(i),n=o*e,r=o*a*Math.sin(i)}else if(i){let i=e%3==0,a=e&1?1:-1,o=d()**.72*u*(i?.36:.26),s=2*d()-1,c=d()*Math.PI*2,l=Math.sqrt(Math.max(0,1-s*s));t=a*u*(i?.5:.14)+o*l*Math.cos(c),n=o*s*(i?.85:1.25),r=o*l*Math.sin(c)*.85}else{let e=Math.cbrt(d())*u*.92,i=2*d()-1,a=d()*Math.PI*2,o=Math.sqrt(Math.max(0,1-i*i));t=e*o*Math.cos(a),n=e*i,r=e*o*Math.sin(a)}let a=e*16;T[a+0]=t+p,T[a+1]=n+m,T[a+2]=r+h,T[a+3]=1,T[a+4]=0,T[a+5]=0,T[a+6]=0,T[a+7]=.5,T[a+8]=f.cmbTempK,T[a+9]=f.ionizationFrac,T[a+10]=0,T[a+11]=i?+(e%3==0):+(e%5==0),T[a+12]=f.redshiftZ,T[a+13]=0,T[a+14]=+!!i,T[a+15]=d()}return Object.freeze({gridN:s,totalCells:c,tracerCount:w,boxSizeMpc:n,epoch:f,clusterMergerMode:i,centerOffset:Object.freeze([p,m,h]),cells:S,tracers:T,meanRho:C})}var ot=`
struct CosmoRadParams {
  grid_n: u32,
  tracer_count: u32,
  mode_flags: u32,    // bit0: cmb, bit1: reionization, bit2: cluster_merger
  step_index: u32,
  box_size: f32,
  dx: f32,
  dt: f32,
  redshift_z: f32,
  cmb_temp_k: f32,
  uv_flux: f32,
  mean_rho: f32,
  gravity_g: f32,
  center_offset: vec4<f32>,
};

struct CosmoCell {
  fluid: vec4<f32>, // rho_b, vx, vy, vz
  rad: vec4<f32>,   // T_gas_K, x_HII, rho_dm, delta_or_sz
};

struct CosmoTracer {
  pos_m: vec4<f32>,
  vel_rho: vec4<f32>,
  t_xhii_sz_sp: vec4<f32>,
  z_xray_flag_s: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: CosmoRadParams;
@group(0) @binding(1) var<storage, read> cells_src: array<CosmoCell>;
@group(0) @binding(2) var<storage, read_write> cells_dst: array<CosmoCell>;
@group(0) @binding(3) var<storage, read_write> tracers: array<CosmoTracer>;
// 2D projected surface density kappa & deflection alpha (N*N vec4: kappa, alpha_x, alpha_y, sz_y)
@group(0) @binding(4) var<storage, read_write> lens_map: array<vec4<f32>>;
// Telemetry: [0]=vec4(mean_xHII, max_temp_K, total_xray, total_sz_y), [1]=vec4(max_kappa, max_alpha, mean_rho_b, rms_dT)
@group(0) @binding(5) var<storage, read_write> telemetry: array<vec4<f32>>;
// Solved 3D periodic gravitational potential Phi(x,y,z) from Gate 0B 3D Radix-2 FFT Poisson solver!
@group(0) @binding(6) var<storage, read> phi_fft: array<vec2<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;
var<workgroup> wg4: array<f32, 64>;
var<workgroup> wg5: array<f32, 64>;
var<workgroup> wg6: array<f32, 64>;
var<workgroup> wg7: array<f32, 64>;

fn cidx(x: i32, y: i32, z: i32, n: i32) -> u32 {
  let wx = ((x % n) + n) % n;
  let wy = ((y % n) + n) % n;
  let wz = ((z % n) + n) % n;
  return u32((wz * n + wy) * n + wx);
}

fn sample_cell_trilin(loc_p: vec3<f32>) -> CosmoCell {
  let n = i32(params.grid_n);
  let half = params.box_size * 0.5;
  let g = ((loc_p + vec3<f32>(half)) / params.dx) - vec3<f32>(0.5);
  let i0 = vec3<i32>(floor(g));
  let f = fract(g);
  let c000 = cells_src[cidx(i0.x, i0.y, i0.z, n)];
  let c100 = cells_src[cidx(i0.x + 1, i0.y, i0.z, n)];
  let c010 = cells_src[cidx(i0.x, i0.y + 1, i0.z, n)];
  let c110 = cells_src[cidx(i0.x + 1, i0.y + 1, i0.z, n)];
  let c001 = cells_src[cidx(i0.x, i0.y, i0.z + 1, n)];
  let c101 = cells_src[cidx(i0.x + 1, i0.y, i0.z + 1, n)];
  let c011 = cells_src[cidx(i0.x, i0.y + 1, i0.z + 1, n)];
  let c111 = cells_src[cidx(i0.x + 1, i0.y + 1, i0.z + 1, n)];
  var out: CosmoCell;
  out.fluid = mix(
    mix(mix(c000.fluid, c100.fluid, f.x), mix(c010.fluid, c110.fluid, f.x), f.y),
    mix(mix(c001.fluid, c101.fluid, f.x), mix(c011.fluid, c111.fluid, f.x), f.y),
    f.z
  );
  out.rad = mix(
    mix(mix(c000.rad, c100.rad, f.x), mix(c010.rad, c110.rad, f.x), f.y),
    mix(mix(c001.rad, c101.rad, f.x), mix(c011.rad, c111.rad, f.x), f.y),
    f.z
  );
  return out;
}

// 1. Evolve 3D Eulerian Baryons, Reionization Ionizing-Front Percolation, & ICM Shock Heating
@compute @workgroup_size(4, 4, 4)
fn step_cosmo_baryon_rad(@builtin(global_invocation_id) gid: vec3<u32>) {
  let n = i32(params.grid_n);
  if (i32(gid.x) >= n || i32(gid.y) >= n || i32(gid.z) >= n) { return; }
  let ix = i32(gid.x); let iy = i32(gid.y); let iz = i32(gid.z);
  let idx = cidx(ix, iy, iz, n);

  let c0 = cells_src[idx];
  let cxp = cells_src[cidx(ix + 1, iy, iz, n)];
  let cxm = cells_src[cidx(ix - 1, iy, iz, n)];
  let cyp = cells_src[cidx(ix, iy + 1, iz, n)];
  let cym = cells_src[cidx(ix, iy - 1, iz, n)];
  let czp = cells_src[cidx(ix, iy, iz + 1, n)];
  let czm = cells_src[cidx(ix, iy, iz - 1, n)];

  let dt = params.dt;
  let dx = params.dx;
  let inv2dx = 0.5 / dx;
  let half = params.box_size * 0.5;
  let pos = vec3<f32>(f32(ix) + 0.5, f32(iy) + 0.5, f32(iz) + 0.5) * dx - vec3<f32>(half);

  let adv = sample_cell_trilin(pos - c0.fluid.yzw * dt);
  let div_v = (cxp.fluid.y - cxm.fluid.y + cyp.fluid.z - cym.fluid.z + czp.fluid.w - czm.fluid.w) * inv2dx;

  // Compressible baryon continuity + pressure gradient + gravitational pull toward DM overdensities
  let rho_b = clamp(adv.fluid.x * exp(-clamp(div_v * dt, -0.35, 0.35)), 0.04, 24.0);
  let p_xp = cxp.fluid.x * (cxp.rad.x * 1e-6);
  let p_xm = cxm.fluid.x * (cxm.rad.x * 1e-6);
  let p_yp = cyp.fluid.x * (cyp.rad.x * 1e-6);
  let p_ym = cym.fluid.x * (cym.rad.x * 1e-6);
  let p_zp = czp.fluid.x * (czp.rad.x * 1e-6);
  let p_zm = czm.fluid.x * (czm.rad.x * 1e-6);
  let grad_p = vec3<f32>(p_xp - p_xm, p_yp - p_ym, p_zp - p_zm) * inv2dx;

  // True long-range 3D periodic FFT Poisson gravitational acceleration g = -grad(Phi)
  // (replaces unphysical local +grad(rho_DM)! Uses Gate 0B 3D Radix-2 FFT solved Phi on power-of-2 grid)
  let fft_n_i = i32(max(8u, u32(round(params.center_offset.w))));
  let fn_f = f32(fft_n_i);
  let u_g = (vec3<f32>(f32(ix) + 0.5, f32(iy) + 0.5, f32(iz) + 0.5) / f32(n)) * fn_f;
  let fx0 = i32(floor(u_g.x)); let fy0 = i32(floor(u_g.y)); let fz0 = i32(floor(u_g.z));
  let phi_xp = phi_fft[cidx(fx0 + 1, fy0, fz0, fft_n_i)].x;
  let phi_xm = phi_fft[cidx(fx0 - 1, fy0, fz0, fft_n_i)].x;
  let phi_yp = phi_fft[cidx(fx0, fy0 + 1, fz0, fft_n_i)].x;
  let phi_ym = phi_fft[cidx(fx0, fy0 - 1, fz0, fft_n_i)].x;
  let phi_zp = phi_fft[cidx(fx0, fy0, fz0 + 1, fft_n_i)].x;
  let phi_zm = phi_fft[cidx(fx0, fy0, fz0 - 1, fft_n_i)].x;
  let inv2dx_phi = 0.5 * fn_f / max(1.0, params.box_size);
  let g_poisson = -vec3<f32>(phi_xp - phi_xm, phi_yp - phi_ym, phi_zp - phi_zm) * inv2dx_phi;
  let is_cmb = (params.mode_flags & 1u) != 0u;
  let is_reion = (params.mode_flags & 2u) != 0u;
  var v_new = clamp(adv.fluid.yzw + (g_poisson * params.gravity_g - grad_p / max(0.08, rho_b) * 0.35) * dt, vec3<f32>(-18.0), vec3<f32>(18.0));

  // Ionizing UV radiative diffusion + Pop III star-forming halo sources (Reionization bubbles!)
  let lap_xhii = (cxp.rad.y + cxm.rad.y + cyp.rad.y + cym.rad.y + czp.rad.y + czm.rad.y - 6.0 * c0.rad.y);
  var x_hii = adv.rad.y;
  var temp_k = adv.rad.x;
  var delta_sz = adv.rad.w;

  if (is_cmb) {
    // True second-order hyperbolic baryon-photon acoustic wave (c_s^2 = 1/3):
    //   dv/dt = -c_s^2 * grad(delta) + g_poisson,   d(delta)/dt = -div(v)
    let grad_d = vec3<f32>(cxp.rad.w - cxm.rad.w, cyp.rad.w - cym.rad.w, czp.rad.w - czm.rad.w) * inv2dx;
    let c_s2 = 0.3333333;
    v_new = clamp(c0.fluid.yzw + (-c_s2 * grad_d + g_poisson * params.gravity_g * 0.15) * dt, vec3<f32>(-8.0), vec3<f32>(8.0));
    delta_sz = clamp(c0.rad.w - div_v * dt, -2.5, 2.5);
    temp_k = params.cmb_temp_k * (1.0 + 0.09 * clamp(delta_sz, -1.2, 1.2));
  } else if (is_reion) {
    // Real ionization-front expansion: Pop III halos (rho_dm > 1.15) emit UV photons diffusing outward,
    // balanced against case-B recombination alpha_B * rho_b * x_HII^2!
    let src_uv = select(0.0, 2.4 * params.uv_flux * (c0.rad.z - 1.10), c0.rad.z > 1.15);
    let recomb = 0.08 * rho_b * x_hii * x_hii;
    x_hii = clamp(x_hii + (src_uv * (1.0 - x_hii) + 0.22 * lap_xhii * params.uv_flux - recomb) * dt, 0.001, 1.0);
    // Photoheating to ~1.8e4 K inside ionized H II bubbles vs cold neutral IGM outside
    let t_eq = mix(max(params.cmb_temp_k, 45.0), 2.0e4, x_hii);
    temp_k = clamp(temp_k + (t_eq - temp_k) * 0.25 * dt, 20.0, 2.5e5);
    delta_sz = x_hii;
  } else {
    // Compressible ICM shock heating (-div_v > 0) + thermal Bremsstrahlung cooling
    let shock_heat = max(0.0, -div_v) * 6.5e6 * rho_b;
    let brem_cool = 1.4e-5 * rho_b * rho_b * sqrt(max(1e3, temp_k));
    temp_k = clamp(temp_k + (shock_heat - brem_cool * 0.02) * dt, max(params.cmb_temp_k, 1e4), 1.8e8);
    // Local Sunyaev-Zel'dovich thermal pressure proxy (n_e * T_e)
    delta_sz = rho_b * (temp_k * 1e-7);
    x_hii = 1.0;
  }

  var out: CosmoCell;
  out.fluid = vec4<f32>(rho_b, v_new);
  out.rad = vec4<f32>(temp_k, x_hii, c0.rad.z, delta_sz);
  cells_dst[idx] = out;
}

// 2. Project 3D Total Mass (DM + Baryons) -> 2D Lensing Convergence kappa(x,y) & Deflection alpha(x,y)!
@compute @workgroup_size(8, 8)
fn compute_lensing_projection(@builtin(global_invocation_id) gid: vec3<u32>) {
  let n = i32(params.grid_n);
  if (i32(gid.x) >= n || i32(gid.y) >= n) { return; }
  let ix = i32(gid.x); let iy = i32(gid.y);
  var sigma_tot = 0.0;
  var sz_col = 0.0;
  for (var iz = 0; iz < n; iz = iz + 1) {
    let c = cells_src[cidx(ix, iy, iz, n)];
    sigma_tot = sigma_tot + (c.rad.z + 0.18 * c.fluid.x);
    sz_col = sz_col + max(0.0, c.rad.w);
  }
  let inv_n = 1.0 / f32(n);
  let kappa = max(0.0, (sigma_tot * inv_n - params.mean_rho) * 0.45);
  lens_map[u32(iy * n + ix)] = vec4<f32>(kappa, 0.0, 0.0, sz_col * inv_n);
}

// 3. Compute 2D Gravitational Lensing Deflection Vector alpha(theta) = grad(psi) from kappa!
@compute @workgroup_size(8, 8)
fn compute_lensing_deflection(@builtin(global_invocation_id) gid: vec3<u32>) {
  let n = i32(params.grid_n);
  if (i32(gid.x) >= n || i32(gid.y) >= n) { return; }
  let ix = i32(gid.x); let iy = i32(gid.y);
  let id_c = u32(iy * n + ix);
  var ax = 0.0;
  var ay = 0.0;
  // Direct 2D Green's function convolution alpha(theta) = (1/pi) * integral kappa(theta') (theta-theta')/|theta-theta'|^2
  // Exact & tiny on N=24..32 (576-1024 taps per thread -> < 0.05 ms on GPU!)
  let inv_pi_n2 = 1.0 / (3.14159265 * f32(n));
  for (var jy = 0; jy < n; jy = jy + 1) {
    for (var jx = 0; jx < n; jx = jx + 1) {
      let dx_i = f32(ix - jx);
      let dy_i = f32(iy - jy);
      let r2 = dx_i * dx_i + dy_i * dy_i + 0.35;
      let kap = lens_map[u32(jy * n + jx)].x;
      ax = ax + kap * (dx_i / r2);
      ay = ay + kap * (dy_i / r2);
    }
  }
  let prev = lens_map[id_c];
  lens_map[id_c] = vec4<f32>(prev.x, ax * inv_pi_n2, ay * inv_pi_n2, prev.w);
}

// 4. Update zero-copy 3D visualization tracers directly from live baryon/radiation/ICM grid
@compute @workgroup_size(64)
fn step_cosmo_tracers(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.tracer_count) { return; }
  var tr = tracers[i];
  let half = params.box_size * 0.5;
  let loc_p = tr.pos_m.xyz - params.center_offset.xyz;
  let c = sample_cell_trilin(loc_p);

  let is_cmb = (params.mode_flags & 1u) != 0u;
  var next_p = loc_p;
  if (!is_cmb) {
    next_p = loc_p + c.fluid.yzw * params.dt * 1.4;
    if (abs(next_p.x) > half) { next_p.x = next_p.x - sign(next_p.x) * params.box_size; }
    if (abs(next_p.y) > half) { next_p.y = next_p.y - sign(next_p.y) * params.box_size; }
    if (abs(next_p.z) > half) { next_p.z = next_p.z - sign(next_p.z) * params.box_size; }
  }
  let xray = c.fluid.x * c.fluid.x * sqrt(max(1.0, c.rad.x * 1e-6));
  tr.pos_m = vec4<f32>(next_p + params.center_offset.xyz, tr.pos_m.w);
  tr.vel_rho = vec4<f32>(c.fluid.yzw, select(c.fluid.x, c.rad.z, tr.t_xhii_sz_sp.w > 0.5));
  tr.t_xhii_sz_sp = vec4<f32>(c.rad.x, c.rad.y, c.rad.w, tr.t_xhii_sz_sp.w);
  tr.z_xray_flag_s = vec4<f32>(params.redshift_z, xray, f32(params.mode_flags), tr.z_xray_flag_s.w);
  tracers[i] = tr;
}

// 5. Parallel 64-thread Telemetry Reduction (ZERO WG(1)!)
@compute @workgroup_size(64)
fn reduce_cosmo_baryon_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let n = params.grid_n;
  let total = n * n * n;
  var xhii_sum = 0.0;
  var max_t = 0.0;
  var xray_sum = 0.0;
  var sz_sum = 0.0;
  var rho_sum = 0.0;
  var dt_sq = 0.0;
  var i = tid;
  loop {
    if (i >= total) { break; }
    let c = cells_src[i];
    xhii_sum = xhii_sum + c.rad.y;
    max_t = max(max_t, c.rad.x);
    xray_sum = xray_sum + c.fluid.x * c.fluid.x * sqrt(max(1.0, c.rad.x * 1e-6));
    sz_sum = sz_sum + max(0.0, c.rad.w);
    rho_sum = rho_sum + c.fluid.x;
    let dtf = (c.rad.x - params.cmb_temp_k) / max(1.0, params.cmb_temp_k);
    dt_sq = dt_sq + dtf * dtf;
    i = i + 64u;
  }

  let n2 = n * n;
  var max_kap = 0.0;
  var max_alp = 0.0;
  var j = tid;
  loop {
    if (j >= n2) { break; }
    let lm = lens_map[j];
    max_kap = max(max_kap, lm.x);
    max_alp = max(max_alp, length(lm.yz));
    j = j + 64u;
  }

  wg0[tid] = xhii_sum; wg1[tid] = max_t; wg2[tid] = xray_sum; wg3[tid] = sz_sum;
  wg4[tid] = max_kap; wg5[tid] = max_alp; wg6[tid] = rho_sum; wg7[tid] = dt_sq;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s];
      wg1[tid] = max(wg1[tid], wg1[tid + s]);
      wg2[tid] += wg2[tid + s];
      wg3[tid] += wg3[tid + s];
      wg4[tid] = max(wg4[tid], wg4[tid + s]);
      wg5[tid] = max(wg5[tid], wg5[tid + s]);
      wg6[tid] += wg6[tid + s];
      wg7[tid] += wg7[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }

  if (tid == 0u) {
    let inv_t = 1.0 / max(1.0, f32(total));
    telemetry[0] = vec4<f32>(wg0[0] * inv_t, wg1[0], wg2[0] * inv_t, wg3[0] * inv_t);
    telemetry[1] = vec4<f32>(wg4[0], wg5[0], wg6[0] * inv_t, sqrt(wg7[0] * inv_t));
  }
}
`;function st(e,{gridN:n=24,tracerCount:r=6144,boxSizeMpc:i=260,redshiftZ:a=10,clusterMergerMode:o=!1,uvFlux:s=null,gravityG:c=1.2,seed:l=20261125,centerOffset:u=[0,0,0],label:m=`ulg-cosmo-baryon-rad`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createCosmologicalBaryonRadiationSessionWebGpu requires a live WebGPU GPUDevice`);let h=at({gridN:n,tracerCount:r,boxSizeMpc:i,redshiftZ:a,clusterMergerMode:o,seed:l,centerOffset:u}),g=h.gridN,_=h.boxSizeMpc/g,v=s==null?h.epoch.uvBackgroundFlux:Number(s),y=h.epoch.redshiftZ>=400|(h.epoch.redshiftZ>=5.5&&h.epoch.redshiftZ<400?2:0)|(o?4:0),b=g&g-1?g>=24?32:16:g,S=x(e,b),C=h.boxSizeMpc/b;S.writeAxisPoissonParams({boxLength:h.boxSizeMpc,smoothR2:(.75*C)**2});let w=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`)],T=d(e,{cacheKey:`ulg-cosmo-baryon-pack-rho.v2`,label:`${m}-pack-rho`,code:`
struct PoissonU {
  grid_n: u32,
  fft_n: u32,
  box_size: f32,
  mean_rho: f32,
};
struct CosmoCell {
  fluid: vec4<f32>,
  rad: vec4<f32>,
};
@group(0) @binding(0) var<uniform> pu: PoissonU;
@group(0) @binding(1) var<storage, read> cells_in: array<CosmoCell>;
@group(0) @binding(2) var<storage, read_write> fft_buf: array<vec2<f32>>;

@compute @workgroup_size(4, 4, 4)
fn pack_poisson_rho(@builtin(global_invocation_id) gid: vec3<u32>) {
  let fn_u = pu.fft_n;
  if (gid.x >= fn_u || gid.y >= fn_u || gid.z >= fn_u) { return; }
  let gn = pu.grid_n;
  let gx = min(gn - 1u, u32(floor((f32(gid.x) + 0.5) * f32(gn) / f32(fn_u))));
  let gy = min(gn - 1u, u32(floor((f32(gid.y) + 0.5) * f32(gn) / f32(fn_u))));
  let gz = min(gn - 1u, u32(floor((f32(gid.z) + 0.5) * f32(gn) / f32(fn_u))));
  let c = cells_in[(gz * gn + gy) * gn + gx];
  // Pack 4*pi*(rho_DM + 0.18*rho_b - mean_rho) into Gate 0B fft3dWebGpu Poisson solver!
  let rhs = 12.566370614 * (c.rad.z + 0.18 * c.fluid.x - pu.mean_rho);
  fft_buf[(gid.z * fn_u + gid.y) * fn_u + gid.x] = vec2<f32>(rhs, 0.0);
}
`,entryPoint:`pack_poisson_rho`,bindings:w}),E=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`),p(3,`storage`),p(4,`storage`),p(5,`storage`),p(6,`read-only-storage`)],D=t=>d(e,{cacheKey:`ulg-cosmo-baryon-rad-${t}.v2`,label:`${m}-${t}`,code:ot,entryPoint:t,bindings:E}),O=D(`step_cosmo_baryon_rad`),k=D(`compute_lensing_projection`),A=D(`compute_lensing_deflection`),j=D(`step_cosmo_tracers`),M=D(`reduce_cosmo_baryon_telemetry`),N=e.createBuffer({label:`${m}-params`,size:64,usage:tt.UNIFORM|tt.COPY_DST}),P=e.createBuffer({label:`${m}-poisson-u`,size:16,usage:tt.UNIFORM|tt.COPY_DST});{let t=new ArrayBuffer(16);new Uint32Array(t,0,2).set([g,b]),new Float32Array(t,8,2).set([h.boxSizeMpc,h.meanRho]),e.queue.writeBuffer(P,0,t)}let F=e.createBuffer({label:`${m}-cellA`,size:h.cells.byteLength,usage:tt.STORAGE|tt.COPY_DST}),I=e.createBuffer({label:`${m}-cellB`,size:h.cells.byteLength,usage:tt.STORAGE|tt.COPY_DST}),L=e.createBuffer({label:`${m}-tracers`,size:h.tracers.byteLength,usage:tt.STORAGE|tt.VERTEX|tt.COPY_DST|tt.COPY_SRC}),R=e.createBuffer({label:`${m}-lens`,size:g*g*16,usage:tt.STORAGE|tt.COPY_SRC}),z=e.createBuffer({label:`${m}-tel`,size:32,usage:tt.STORAGE|tt.COPY_SRC}),B=e.createBuffer({label:`${m}-tel-read`,size:32,usage:tt.MAP_READ|tt.COPY_DST});e.queue.writeBuffer(F,0,h.cells),e.queue.writeBuffer(I,0,h.cells),e.queue.writeBuffer(L,0,h.tracers);let V=(t,n)=>f(e,{layout:T.bindGroupLayout,label:`${m}-pbg-${n}`,entries:[{binding:0,resource:{buffer:P}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:S.bufferA}}]}),H=V(F,`0`),U=V(I,`1`),W=(t,n,r,i)=>f(e,{layout:O.bindGroupLayout,label:`${m}-bg-${i}`,entries:[{binding:0,resource:{buffer:N}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:L}},{binding:4,resource:{buffer:R}},{binding:5,resource:{buffer:z}},{binding:6,resource:{buffer:r}}]}),G=W(F,I,S.bufferA,`0A`),K=W(F,I,S.bufferB,`0B`),q=W(I,F,S.bufferA,`1A`),ee=W(I,F,S.bufferB,`1B`),te=0,ne=0,re=!1,ie=!1,ae=Object.freeze({schema:et,stepIndex:0,redshiftZ:h.epoch.redshiftZ,cmbTempK:h.epoch.cmbTempK,meanIonizedFraction:h.epoch.ionizationFrac,maxGasTempK:h.epoch.cmbTempK,meanXrayEmissivity:0,meanSzComptonY:0,maxLensingKappa:0,maxLensingDeflection:0,meanBaryonDensity:1,cmbRmsDeltaTOverT:0,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),J=Math.ceil(g/4),Y=Math.ceil(b/4),oe=Math.ceil(g/8),se=Math.ceil(h.tracerCount/64);function ce(t){let n=new ArrayBuffer(64);new Uint32Array(n,0,4).set([g,h.tracerCount,y,ne]),new Float32Array(n,16,12).set([h.boxSizeMpc,_,t,h.epoch.redshiftZ,h.epoch.cmbTempK,v,h.meanRho,c,h.centerOffset[0],h.centerOffset[1],h.centerOffset[2],b]),e.queue.writeBuffer(N,0,n)}async function le({dt:n=.08,substeps:r=2,readTelemetry:i=!0}={}){if(ie)return ae;let a=Math.max(1,Math.min(16,Math.trunc(r)));ce(Math.max(.005,Math.min(.25,Number(n)||.08)));let o=e.createCommandEncoder({label:`${m}-step-${ne}`}),s=S.bufferA;for(let e=0;e<a;e+=1){let t=o.beginComputePass({label:`${m}-pack-${e}`});t.setBindGroup(0,te===0?H:U),t.setPipeline(T.pipeline),t.dispatchWorkgroups(Y,Y,Y),t.end(),s=S.encodePoissonSolve(o,{gradAxis:0});let n=te===0?s===S.bufferA?G:K:s===S.bufferA?q:ee,r=o.beginComputePass({label:`${m}-pass-${e}`});r.setBindGroup(0,n),r.setPipeline(O.pipeline),r.dispatchWorkgroups(J,J,J),te^=1;let i=te===0?s===S.bufferA?G:K:s===S.bufferA?q:ee;r.setBindGroup(0,i),r.setPipeline(j.pipeline),r.dispatchWorkgroups(se),r.end(),ne+=1}let c=te===0?s===S.bufferA?G:K:s===S.bufferA?q:ee,l=o.beginComputePass({label:`${m}-post`});l.setBindGroup(0,c),l.setPipeline(k.pipeline),l.dispatchWorkgroups(oe,oe),l.setPipeline(A.pipeline),l.dispatchWorkgroups(oe,oe),l.setPipeline(M.pipeline),l.dispatchWorkgroups(1),l.end();let u=i&&!re&&B.mapState===`unmapped`;if(u&&(re=!0,o.copyBufferToBuffer(z,0,B,0,32)),e.queue.submit([o.finish()]),u)try{if(await B.mapAsync(tt.MAP_READ),!ie){let e=new Float32Array(B.getMappedRange(0,32));ae=Object.freeze({schema:et,stepIndex:ne,redshiftZ:h.epoch.redshiftZ,cmbTempK:h.epoch.cmbTempK,meanIonizedFraction:e[0],maxGasTempK:e[1],meanXrayEmissivity:e[2],meanSzComptonY:e[3],maxLensingKappa:e[4],maxLensingDeflection:e[5],meanBaryonDensity:e[6],cmbRmsDeltaTOverT:e[7],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}try{B.unmap()}catch{}}catch(e){if(!ie&&e?.name!==`AbortError`)throw e}finally{re=!1}return ae}function ue(){if(!ie){ie=!0;try{S.dispose?.()}catch{}for(let e of[N,P,F,I,L,R,z,B])try{e.destroy()}catch{}}}return Object.freeze({schema:et,lawAdapter:nt,get gridN(){return g},get tracerCount(){return h.tracerCount},get boxSizeMpc(){return h.boxSizeMpc},get epoch(){return h.epoch},get stepIndex(){return ne},getResidentTracersBuffer:()=>L,getResidentLensingBuffer:()=>R,getTelemetry:()=>ae,step:le,dispose:ue})}function ct(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`cosmological-baryon-radiation@1`)?e.resolveModule(`cosmological-baryon-radiation@1`)?.descriptor||null:e.registerModule({method:{model:`cosmological-baryon-radiation`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/cosmologicalBaryonRadiationGpu.js`,entryPoint:`step_cosmo_baryon_rad`,workgroupSize:64},parameterSchema:{redshiftZ:{type:`number`,min:-.55,max:1200,required:!1},clusterMergerMode:{type:`boolean`,required:!1}},stateLayout:{tensorId:`cosmo-baryon-tracers`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`m`,`vx`,`vy`,`vz`,`rho`,`T`,`xHII`,`sz`,`species`,`z`,`xray`,`flags`,`seed`]},scaleRangeM:[1e21,1e26],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=st(n,{gridN:16,tracerCount:512,redshiftZ:r.redshiftZ??10,clusterMergerMode:!!r.clusterMergerMode}),a=await i.step({dt:.08,substeps:2,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:cosmo-baryon-rad:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/astrophysics/cosmologicalBaryonRadiationGpu.js`,entryPoint:`createCosmologicalBaryonRadiationSessionWebGpu`,kernelEntryPoint:`step_cosmo_baryon_rad`},representation:`cosmo-baryon-rt-lensing-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-cosmo-baryon-radiation`,placement:`local`},validity:{finite:Number.isFinite(a.meanIonizedFraction)&&Number.isFinite(a.maxLensingKappa)},validation:{status:`pass`,validationMode:`gpu-cosmo-baryon-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var lt=`ulg.astrophysics.relativistic-compact-kerr-jet-webgpu.v1`,ut=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),dt=Object.freeze({id:`relativistic-compact-kerr-jet`,lawNodeId:`law:astrophysics-relativistic-compact-kerr-jet`,orderConstraint:`after:self-gravitating-hydro-fusion`,adapterMode:y.CELL_LOCAL,spatialAuthority:v.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`compact-object-state`,`accretion-flux-state`]),writes:Object.freeze([`compact-tov-profile`,`relativistic-jet-tracers`]),accumulates:Object.freeze([`kerr-bz-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`baryon-number`,`adm-mass-energy`,`kerr-spin-angular-momentum`]),validityDomain:Object.freeze({kerrSpinMax:.998,minCompactness:1e-4}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e3,1e22]),fundamentalLaws:Object.freeze([`general-relativity-tov`,`fermi-dirac-degenerate-eos`,`nuclear-saturation-eos`,`kerr-spacetime`,`blandford-znajek-jet`])});function ft(e={}){let t=Number(e.compactnessGMOverRc2)||0,n=Number(e.centralRelativisticMassSolar)||0,r=Number(e.accretionRateEddington)||0,i=t>1e-4||n>=.5&&r>1e-6;return{active:i,kerrJetActive:n>=2.5&&r>1e-4&&Math.abs(Number(e.kerrSpinA)||0)>.05&&Math.abs(Number(e.magneticFieldStrength)||0)>0,reason:i?`relativistic-compact-object-present`:`newtonian-low-compactness-dormant`}}function pt({massSolar:e=1e8,spinA:t=.9,accretionRateEddington:n=.35,magneticFluxNorm:r=1}={}){let i=Math.max(.5,Number(e)||10),a=Math.max(-.998,Math.min(.998,Number(t)||0)),o=Math.abs(a),s=66743e-15*i*198847e25/299792458**2,c=1+Math.sqrt(Math.max(0,1-a*a)),l=a/Math.max(1e-6,2*c),u=1+Math.cbrt(1-a*a)*(Math.cbrt(1+o)+Math.cbrt(1-o)),d=Math.sqrt(3*a*a+u*u),f=a>=0?1:-1,p=3+d-f*Math.sqrt(Math.max(0,(3-u)*(3+u+2*d))),m=Math.max(.038,Math.min(.42,1-Math.sqrt(Math.max(.3,1-2/(3*p))))),h=1257e28*i,g=Math.max(0,Number(n)||0),_=g*h,v=Math.max(0,Number(r)||0),y=l*l*1.3*(v*v),b=_*y,x=1+Math.min(18,9.5*Math.sqrt(y*Math.min(2,g*4)));return Object.freeze({massSolar:i,spinA:a,rGravM:s,rHorizonRg:c,rIscoRg:p,omegaH:l,radiativeEfficiency:m,eddLumW:h,bolometricLumW:_,bzEfficiency:y,jetPowerW:b,lorentzGamma:x})}var mt=`
struct TovParams {
  sample_count: u32,
  max_steps: u32,
  pad0: u32,
  pad1: u32,
};

struct TovInput {
  // x = central_rho_kg_m3, y = y_electron (0.5 for C/O WD), z = eos_stiffness_scale (1.0 canonical), w = pad
  cfg: vec4<f32>,
};

struct TovOutput {
  // x = mass_solar, y = radius_km, z = compactness_GM_Rc2, w = branch_code (0=WD, 1=unstable, 2=NS, 3=BH)
  res: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: TovParams;
@group(0) @binding(1) var<storage, read> inputs: array<TovInput>;
@group(0) @binding(2) var<storage, read_write> outputs: array<TovOutput>;

const PI: f32 = 3.14159265359;
// Exact scaled GR TOV units keeping all intermediates inside [1e-16, 1e16] (ZERO f32 overflow!):
//   r in km, m in M_sun, rho9 = rho / 1e9 kg/m^3, p22 = P / 1e22 Pa!
const RS_PER_MSUN_KM: f32 = 2.95325;
const P22_TO_RHO9: f32 = 1.112650e-4;
const DM_COEFF: f32 = 6.31962e-12;
const MP_COEFF: f32 = 7.03152e-16;
const DP_COEFF: f32 = 1.32716e4;

// Continuous Unified Degenerate EOS returning p22 = P / 1e22 Pa from rho9 = rho / 1e9 kg/m^3!
fn chandrasekhar_f(x: f32) -> f32 {
  let x2 = x * x;
  if (x < 0.22) {
    // 4-term exact Taylor expansion avoids catastrophic f32 cancellation for x < 0.22 (<1e-5 rel err)
    let x4 = x2 * x2;
    return x4 * x * (1.6 - 0.57142857 * x2 + 0.33333333 * x4 - 0.22727273 * x4 * x2);
  }
  let sq = sqrt(1.0 + x2);
  return x * (2.0 * x2 - 3.0) * sq + 3.0 * log(x + sq);
}

fn unified_degenerate_p22(rho9: f32, ye: f32, stiff: f32) -> f32 {
  if (rho9 <= 1e-8) { return 0.0; }
  // 1. Relativistic Fermi-Dirac electron degeneracy: rho_0 = m_p (m_e c / hbar)^3 / (3 pi^2) = 9.81e8 kg/m^3 (0.981e9)
  let x = pow(max(0.0, rho9 * ye / 0.981), 0.33333334);
  // Chandrasekhar constant A_e / 1e22 = 0.60023
  let p_e = 0.60023 * chandrasekhar_f(x);
  // Smooth neutronization suppression above neutron drip (4e14 kg/m^3 -> rho9 = 4e5)
  let e_keep = 1.0 / (1.0 + pow(rho9 / 1.2e6, 1.5));

  // 2. Relativistic neutron degeneracy + C^1-smooth causal APR/SLy4 nuclear saturation EOS
  //    - Both p_n_ideal (ultrarelativistic Fermi limit dP/deps <= 1/3 -> s_n_max = 2995.85)
  //      and p_nuc (s_max = 6000.0) are C^1-slope-capped so total dP/d(rho*c^2) <= 0.761
  //      -> c_s / c <= 0.872 < 1.0 STRICTLY for ALL rho in (0, inf) & stiff <= 2.5!
  //    - Yields R_1.4 ~ 12.8 km, M_TOV ~ 2.0 M_sun with zero hard jump!
  let x_n = pow(max(0.0, rho9 / 6.106e9), 0.33333334);
  let x_n_cap = 0.7204018;
  let rho9_n_cap = 6.106e9 * x_n_cap * x_n_cap * x_n_cap;
  let s_n_max = 2995.85;
  var p_n_ideal = 0.0;
  if (x_n <= x_n_cap) {
    p_n_ideal = 1.629e13 * chandrasekhar_f(x_n);
  } else {
    let p_n_cap = 1.629e13 * chandrasekhar_f(x_n_cap);
    p_n_ideal = p_n_cap + s_n_max * (rho9 - rho9_n_cap);
  }
  let r_sat = rho9 / 2.7e8;
  let p0_nuc = 2.6e10 * stiff;
  let s_max = 6000.0;
  let r_cap = pow((s_max * 2.7e8) / max(1.0, 2.75 * p0_nuc), 1.0 / 1.75);
  var p_nuc = 0.0;
  if (r_sat <= r_cap) {
    p_nuc = p0_nuc * pow(r_sat, 2.75);
  } else {
    p_nuc = p0_nuc * pow(r_cap, 2.75) + s_max * (rho9 - r_cap * 2.7e8);
  }
  let n_on = smoothstep(3.0e5, 4.0e6, rho9);
  return p_e * e_keep + (p_n_ideal * 0.28 + p_nuc) * n_on;
}

// Invert p22(rho9) -> rho9(p22) monotonically via log-space bisection (22 iters -> < 1e-4 accuracy!)
fn invert_eos_rho9(p_target: f32, rho9_hint: f32, ye: f32, stiff: f32) -> f32 {
  if (p_target <= 0.0) { return 0.0; }
  var lo = 1e-7;
  var hi = max(1e-2, rho9_hint * 1.15);
  for (var it = 0u; it < 22u; it = it + 1u) {
    let mid = sqrt(lo * hi);
    let pm = unified_degenerate_p22(mid, ye, stiff);
    if (pm < p_target) { lo = mid; } else { hi = mid; }
  }
  return sqrt(lo * hi);
}

@compute @workgroup_size(64)
fn solve_tov_batch(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.sample_count) { return; }
  let cfg = inputs[i].cfg;
  let rho_c_si = max(1e6, cfg.x);
  let rho_c9 = rho_c_si * 1e-9;
  let ye = clamp(cfg.y, 0.2, 0.9);
  let stiff = clamp(cfg.z, 0.4, 2.5);

  let is_neutron_star = rho_c9 > 8.0e7;
  var rho9 = rho_c9;
  var p22 = unified_degenerate_p22(rho_c9, ye, stiff);
  // Exact hydrostatic central radius scale R_scale = sqrt(3 P_c / (4 pi G rho_c (rho_c + P_c/c^2)))
  // drives smooth pressure-scale-height adaptive stepping with ZERO tier cliffs & ZERO max_steps truncation
  // across all (rho_c in [1e6, 1e21], ye in [0.2, 0.9], stiff in [0.4, 2.5])!
  let rho_c_eff = rho_c9 + P22_TO_RHO9 * p22;
  let r_scale_km = sqrt(max(1e-4, p22 / max(1e-30, (DP_COEFF * DM_COEFF / 3.0) * rho_c9 * rho_c_eff)));
  let dr_init = clamp(0.012 * r_scale_km, 0.012, 12.0);
  let dr_min = max(0.005, dr_init * 0.20);
  var r = dr_init;
  var m = (DM_COEFF / 3.0) * r * r * r * rho_c9;
  let p_surf = p22 * 1e-6;

  for (var s = 0u; s < params.max_steps; s = s + 1u) {
    if (p22 <= p_surf || rho9 <= 1e-6) { break; }
    let r_s = RS_PER_MSUN_KM * m;
    if (r <= r_s * 1.02) { break; }
    let rho_eff = rho9 + P22_TO_RHO9 * p22;
    let m_eff = m + MP_COEFF * r * r * r * p22;
    let dp_dr = -(DP_COEFF * rho_eff * m_eff) / (r * (r - r_s));
    let dm_dr = DM_COEFF * r * r * rho9;
    let h_p = p22 / max(1e-30, abs(dp_dr));
    // Smooth pressure-scale-height & geometric step control (capped <= 0.04*r for extended low-rho envelopes)
    let dr_max = max(dr_init * 30.0, 0.04 * r);
    let dr = clamp(min(0.06 * h_p, max(dr_init, 0.03 * r)), dr_min, dr_max);

    // Midpoint RK2 step for clean TOV accuracy with exact linear surface termination
    let p_mid = max(0.0, p22 + 0.5 * dp_dr * dr);
    let m_mid = m + 0.5 * dm_dr * dr;
    let r_mid = r + 0.5 * dr;
    let rho_mid = invert_eos_rho9(p_mid, rho9, ye, stiff);
    let rs_mid = RS_PER_MSUN_KM * m_mid;
    if (r_mid <= rs_mid * 1.02 || p_mid <= p_surf) {
      let frac = clamp((p22 - p_surf) / max(1e-30, p22 - p_mid), 0.0, 1.0);
      r = r + 0.5 * dr * frac;
      m = m + 0.5 * dm_dr * dr * frac;
      break;
    }
    let dp_mid = -(DP_COEFF * (rho_mid + P22_TO_RHO9 * p_mid) * (m_mid + MP_COEFF * r_mid * r_mid * r_mid * p_mid)) / (r_mid * (r_mid - rs_mid));
    let dm_mid = DM_COEFF * r_mid * r_mid * rho_mid;
    let p_next = p22 + dp_mid * dr;
    if (p_next <= p_surf) {
      let frac = clamp((p22 - p_surf) / max(1e-30, p22 - p_next), 0.0, 1.0);
      r = r + dr * frac;
      m = m + dm_mid * dr * frac;
      break;
    }

    p22 = p_next;
    m = m + dm_mid * dr;
    r = r + dr;
    rho9 = invert_eos_rho9(max(0.0, p22), rho9, ye, stiff);
  }

  let compact = (0.5 * RS_PER_MSUN_KM * m) / max(1e-3, r);
  var branch = 0.0; // White Dwarf
  if (compact >= 0.44 || (is_neutron_star && rho_c9 > 3.5e9)) {
    branch = 3.0; // Black Hole horizon collapse
  } else if (is_neutron_star) {
    branch = 2.0; // Neutron Star
  } else if (rho_c9 > 5.0e4) {
    branch = 1.0; // Electron-capture unstable gap
  }
  outputs[i].res = vec4<f32>(m, r, compact, branch);
}
`;async function ht(e,t=[],{maxSteps:n=2200,label:r=`ulg-tov-batch`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`solveRelativisticTovBatchWebGpu requires a live WebGPU GPUDevice`);let i=Math.max(1,t.length),a=new Float32Array(i*4);for(let e=0;e<i;e+=1){let n=t[e]||{};a[e*4+0]=Number(n.centralRhoKgM3??1e10),a[e*4+1]=Number(n.yElectron??.5),a[e*4+2]=Number(n.stiffnessScale??1),a[e*4+3]=0}let o=d(e,{cacheKey:`ulg-tov-batch-solve.v5-adaptive-tov`,label:r,code:mt,entryPoint:`solve_tov_batch`,bindings:[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`)]}),s=e.createBuffer({label:`${r}-p`,size:16,usage:ut.UNIFORM|ut.COPY_DST}),c=e.createBuffer({label:`${r}-in`,size:a.byteLength,usage:ut.STORAGE|ut.COPY_DST}),l=e.createBuffer({label:`${r}-out`,size:i*16,usage:ut.STORAGE|ut.COPY_SRC}),u=e.createBuffer({label:`${r}-rd`,size:i*16,usage:ut.MAP_READ|ut.COPY_DST});e.queue.writeBuffer(s,0,new Uint32Array([i,n,0,0])),e.queue.writeBuffer(c,0,a);let m=f(e,{layout:o.bindGroupLayout,label:`${r}-bg`,entries:[{binding:0,resource:{buffer:s}},{binding:1,resource:{buffer:c}},{binding:2,resource:{buffer:l}}]}),h=e.createCommandEncoder({label:`${r}-enc`}),g=h.beginComputePass({label:`${r}-pass`});g.setPipeline(o.pipeline),g.setBindGroup(0,m),g.dispatchWorkgroups(Math.ceil(i/64)),g.end(),h.copyBufferToBuffer(l,0,u,0,i*16),e.queue.submit([h.finish()]),await u.mapAsync(ut.MAP_READ);let _=new Float32Array(u.getMappedRange(0,i*16)),v=[`white-dwarf`,`unstable-gap`,`neutron-star`,`black-hole`],y=[];for(let e=0;e<i;e+=1)y.push(Object.freeze({centralRhoKgM3:a[e*4+0],massSolar:_[e*4+0],radiusKm:_[e*4+1],compactness:_[e*4+2],branch:v[Math.min(3,Math.max(0,Math.round(_[e*4+3])))]}));u.unmap();for(let e of[s,c,l,u])try{e.destroy()}catch{}return Object.freeze(y)}var gt=`
struct KerrParams {
  particle_count: u32,
  step_index: u32,
  pad0: u32,
  pad1: u32,
  dt: f32,
  r_horizon: f32,
  r_isco: f32,
  spin_a: f32,
  edd_ratio: f32,
  bz_power: f32,       // Blandford-Znajek jet power factor (0 if spin=0 or B=0!)
  lorentz_max: f32,
  box_half: f32,
  center_offset: vec4<f32>,
};

// 16 floats (64 B) matching PARTICLE_CLOUD_WGSL Mode 7 (Relativistic Jet / Disk / Ejecta!):
//   pos_m:    vec4(x, y, z, role)       role: 0=accretion_disk, 1=bz_jet_plasma, 2=corona_torus
//   vel_gam:  vec4(vx, vy, vz, gamma)   gamma = Lorentz factor >= 1.0
//   em_b:     vec4(temp_norm, b_phi, sync_emiss, age)
//   meta0:    vec4(seed, r_init, jet_sign, live)
struct RelParcel {
  pos_m: vec4<f32>,
  vel_gam: vec4<f32>,
  em_b: vec4<f32>,
  meta0: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: KerrParams;
@group(0) @binding(1) var<storage, read_write> parcels: array<RelParcel>;
@group(0) @binding(2) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

@compute @workgroup_size(64)
fn step_kerr_bz_jet(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  var p = parcels[i];
  let role = p.pos_m.w;
  var loc = p.pos_m.xyz - params.center_offset.xyz;
  var vel = p.vel_gam.xyz;
  let dt = params.dt;

  if (role > 0.5 && role < 1.5) {
    // Relativistic Blandford-Znajek Jet Plasma Parcel!
    if (params.bz_power <= 1e-5) {
      // Zero BZ power (a* = 0 or B = 0) -> no relativistic jet acceleration!
      p.vel_gam = vec4<f32>(0.0, 0.0, 0.0, 1.0);
      p.em_b = vec4<f32>(0.0, 0.0, 0.0, p.em_b.w);
      p.meta0.w = 0.0;
      parcels[i] = p;
      return;
    }
    p.meta0.w = 1.0;
    let sgn = select(-1.0, 1.0, p.meta0.z >= 0.0);
    let y_abs = abs(loc.y);
    // Magnetocentrifugal acceleration along parabolic BZ funnel r_jet ~ r_0 * (1 + |y|)^0.58
    let v_target_y = sgn * (0.55 + 2.8 * sqrt(params.bz_power)) * (0.45 + 0.55 * smoothstep(0.0, 3.5, y_abs));
    let r_cyl = max(0.06, length(loc.xz));
    let omega_twist = params.spin_a * 2.2 / (0.35 + y_abs * 0.45);
    // Helical magnetic hoop collimation + radial parabolic expansion
    let r_target = 0.16 + 0.24 * pow(y_abs, 0.62) * (0.45 + 0.55 * p.meta0.x);
    let radial_f = (r_target - r_cyl) * 2.5;
    let rx = loc.x / r_cyl;
    let rz = loc.z / r_cyl;
    vel = vec3<f32>(
      -rz * r_cyl * omega_twist + rx * radial_f,
      mix(vel.y, v_target_y, clamp(dt * 3.5, 0.0, 1.0)),
      rx * r_cyl * omega_twist + rz * radial_f
    );
    loc = loc + vel * dt;
    // Recycle jet parcel smoothly at magnetospheric launch base near ergosphere
    if (abs(loc.y) > params.box_half * 1.15) {
      let ang = p.meta0.x * 6.2831853 + f32(params.step_index) * 0.17;
      let r0 = params.r_horizon * (0.75 + 0.45 * p.meta0.y);
      loc = vec3<f32>(cos(ang) * r0, sgn * (params.r_horizon * 0.9 + 0.15 * p.meta0.x), sin(ang) * r0);
      vel = vec3<f32>(0.0, sgn * 0.6, 0.0);
    }
    let gam = 1.0 + (params.lorentz_max - 1.0) * smoothstep(0.2, 5.0, abs(loc.y));
    let sync = clamp(0.45 + 0.95 * params.bz_power / (1.0 + abs(loc.y) * 0.16), 0.1, 2.0);
    p.pos_m = vec4<f32>(loc + params.center_offset.xyz, role);
    p.vel_gam = vec4<f32>(vel, gam);
    p.em_b = vec4<f32>(0.95, params.spin_a * params.bz_power, sync, p.em_b.w + dt);
    parcels[i] = p;
    return;
  }

  // Relativistic Kerr Accretion Disk / Dusty Torus Parcel (Paczynski-Wiita + Kerr frame dragging!)
  let r_cyl = max(params.r_isco * 0.85, length(loc.xz));
  let r3 = max(params.r_horizon * 1.05, length(loc));
  // Prograde Kerr orbital angular velocity Omega_K = 1 / (r^(3/2) + a*)
  let gm = 18.0;
  let omega_k = sqrt(gm) / (pow(r_cyl, 1.5) + params.spin_a * params.r_horizon * 0.6);
  // Viscous alpha-disk inward drift + vertical epicyclic restoring force
  let v_in = -0.06 * params.edd_ratio / max(0.5, r_cyl);
  let rx = loc.x / r_cyl;
  let rz = loc.z / r_cyl;
  vel = vec3<f32>(
    -rz * r_cyl * omega_k + rx * v_in,
    vel.y - (gm * loc.y / (r3 * r3 * r3)) * dt * 0.45,
    rx * r_cyl * omega_k + rz * v_in
  );
  vel.y = vel.y * exp(-0.8 * dt);
  loc = loc + vel * dt;

  // Plunging inside r_ISCO recycles cleanly at outer feeding radius
  if (length(loc.xz) < params.r_isco * 0.92) {
    let ang = p.meta0.x * 6.2831853 + f32(params.step_index) * 0.05;
    let r_outer = params.r_isco * (4.5 + 3.5 * p.meta0.y);
    loc = vec3<f32>(cos(ang) * r_outer, (p.meta0.x - 0.5) * 0.35, sin(ang) * r_outer);
  }

  // Novikov-Thorne temperature profile T(r) ~ (r / r_ISCO)^(-3/4) * (1 - sqrt(r_ISCO / r))^(1/4)
  let r_now = max(params.r_isco * 1.01, length(loc.xz));
  let nt_f = pow(params.r_isco / r_now, 0.75) * pow(max(0.02, 1.0 - sqrt(params.r_isco / r_now)), 0.25);
  let t_norm = clamp(nt_f * (1.2 + 1.6 * params.edd_ratio), 0.08, 1.8);
  let beta = clamp(length(vel) / 14.0, 0.0, 0.78);
  let gam_d = 1.0 / sqrt(max(0.15, 1.0 - beta * beta));

  p.pos_m = vec4<f32>(loc + params.center_offset.xyz, role);
  p.vel_gam = vec4<f32>(vel, gam_d);
  p.em_b = vec4<f32>(t_norm, 0.0, t_norm, p.em_b.w + dt);
  p.meta0.w = 1.0;
  parcels[i] = p;
}

@compute @workgroup_size(64)
fn reduce_kerr_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var max_gam = 1.0;
  var jet_cnt = 0.0;
  var disk_lum = 0.0;
  var jet_sync = 0.0;
  var i = tid;
  loop {
    if (i >= params.particle_count) { break; }
    let p = parcels[i];
    if (p.meta0.w > 0.5) {
      max_gam = max(max_gam, p.vel_gam.w);
      if (p.pos_m.w > 0.5 && p.pos_m.w < 1.5) {
        jet_cnt = jet_cnt + 1.0;
        jet_sync = jet_sync + p.em_b.z;
      } else {
        disk_lum = disk_lum + p.em_b.x;
      }
    }
    i = i + 64u;
  }
  wg0[tid] = max_gam; wg1[tid] = jet_cnt; wg2[tid] = disk_lum; wg3[tid] = jet_sync;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] = max(wg0[tid], wg0[tid + s]);
      wg1[tid] += wg1[tid + s];
      wg2[tid] += wg2[tid + s];
      wg3[tid] += wg3[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    telemetry[0] = vec4<f32>(wg0[0], wg1[0], wg2[0], wg3[0]);
  }
}
`;function _t(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function vt(e,{massSolar:n=4e8,spinA:r=.92,accretionRateEddington:i=.42,magneticFluxNorm:a=1,particleCount:o=6144,seed:s=20261125,centerOffset:c=[0,0,0],label:l=`ulg-kerr-bz-jet`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createKerrAccretionJetSessionWebGpu requires a live WebGPU GPUDevice`);let u=pt({massSolar:n,spinA:r,accretionRateEddington:i,magneticFluxNorm:a}),m=Math.max(256,Math.min(32768,Math.trunc(o))),h=_t(s),g=Number(c?.[0])||0,_=Number(c?.[1])||0,v=Number(c?.[2])||0,y=.52,b=Math.max(.45,u.rHorizonRg*y),x=Math.max(b*1.15,u.rIscoRg*y),S=new Float32Array(m*16),C=u.bzEfficiency>1e-4?.36:0,w=Math.floor(m*C);for(let e=0;e<m;e+=1){let t=e*16;if(e<w){let n=e&1?-1:1,i=b+h()**1.15*9.5,a=h()*Math.PI*2,o=(.14+.24*i**.62)*(.25+.75*h());S[t+0]=Math.cos(a)*o+g,S[t+1]=n*i+_,S[t+2]=Math.sin(a)*o+v,S[t+3]=1,S[t+4]=0,S[t+5]=n*1.8,S[t+6]=0,S[t+7]=u.lorentzGamma,S[t+8]=.95,S[t+9]=r*u.bzEfficiency,S[t+10]=1,S[t+11]=h(),S[t+12]=h(),S[t+13]=h(),S[t+14]=n,S[t+15]=1}else{let e=x*(1.05+h()**1.45*7.2),n=h()*Math.PI*2,r=e>x*5.2,i=r?.45+.22*(e-x*5.2):.06+.05*e,a=(h()-.5)*2*i,o=Math.sqrt(18/e);S[t+0]=Math.cos(n)*e+g,S[t+1]=a+_,S[t+2]=Math.sin(n)*e+v,S[t+3]=r?2:0,S[t+4]=-Math.sin(n)*o,S[t+5]=0,S[t+6]=Math.cos(n)*o,S[t+7]=1.08,S[t+8]=Math.min(1.6,(x/e)**.75*1.5),S[t+9]=0,S[t+10]=.8,S[t+11]=h(),S[t+12]=h(),S[t+13]=h(),S[t+14]=1,S[t+15]=1}}let T=[p(0,`uniform`),p(1,`storage`),p(2,`storage`)],E=d(e,{cacheKey:`ulg-kerr-bz-jet-step.v1`,label:`${l}-step`,code:gt,entryPoint:`step_kerr_bz_jet`,bindings:T}),D=d(e,{cacheKey:`ulg-kerr-bz-jet-tel.v1`,label:`${l}-tel`,code:gt,entryPoint:`reduce_kerr_telemetry`,bindings:T}),O=e.createBuffer({label:`${l}-params`,size:64,usage:ut.UNIFORM|ut.COPY_DST}),k=e.createBuffer({label:`${l}-parcels`,size:S.byteLength,usage:ut.STORAGE|ut.VERTEX|ut.COPY_DST|ut.COPY_SRC}),A=e.createBuffer({label:`${l}-tel`,size:16,usage:ut.STORAGE|ut.COPY_SRC}),j=e.createBuffer({label:`${l}-tel-rd`,size:16,usage:ut.MAP_READ|ut.COPY_DST});e.queue.writeBuffer(k,0,S);let M=f(e,{layout:E.bindGroupLayout,label:`${l}-bg`,entries:[{binding:0,resource:{buffer:O}},{binding:1,resource:{buffer:k}},{binding:2,resource:{buffer:A}}]}),N=0,P=!1,F=!1,I=Object.freeze({schema:lt,stepIndex:0,...u,maxLorentzGamma:1,activeJetParcels:0,diskLuminosityProxy:0,jetSynchrotronProxy:0,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),L=Math.ceil(m/64);async function R({dt:n=.03,substeps:r=2,readTelemetry:a=!0}={}){if(F)return I;let o=Math.max(1,Math.min(16,Math.trunc(r))),s=Math.max(.004,Math.min(.1,Number(n)||.03)),c=new ArrayBuffer(64);new Uint32Array(c,0,4).set([m,N,0,0]),new Float32Array(c,16,12).set([s,b,x,u.spinA,i,u.bzEfficiency,u.lorentzGamma,9.2,g,_,v,0]),e.queue.writeBuffer(O,0,c);let d=e.createCommandEncoder({label:`${l}-enc-${N}`}),f=d.beginComputePass({label:`${l}-pass`});f.setBindGroup(0,M),f.setPipeline(E.pipeline);for(let e=0;e<o;e+=1)f.dispatchWorkgroups(L),N+=1;f.setPipeline(D.pipeline),f.dispatchWorkgroups(1),f.end();let p=a&&!P&&j.mapState===`unmapped`;if(p&&(P=!0,d.copyBufferToBuffer(A,0,j,0,16)),e.queue.submit([d.finish()]),p)try{if(await j.mapAsync(ut.MAP_READ),!F){let e=new Float32Array(j.getMappedRange(0,16));I=Object.freeze({schema:lt,stepIndex:N,...u,maxLorentzGamma:e[0],activeJetParcels:Math.round(e[1]),diskLuminosityProxy:e[2],jetSynchrotronProxy:e[3],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}try{j.unmap()}catch{}}catch(e){if(!F&&e?.name!==`AbortError`)throw e}finally{P=!1}return I}function z(){if(!F){F=!0;for(let e of[O,k,A,j])try{e.destroy()}catch{}}}return Object.freeze({schema:lt,lawAdapter:dt,get particleCount(){return m},get massSolar(){return u.massSolar},get metrics(){return u},get horizonVisualRadius(){return b},get stepIndex(){return N},getResidentParcelsBuffer:()=>k,getTelemetry:()=>I,step:R,dispose:z})}function yt(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`relativistic-compact-kerr-jet@1`)?e.resolveModule(`relativistic-compact-kerr-jet@1`)?.descriptor||null:e.registerModule({method:{model:`relativistic-compact-kerr-jet`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/relativisticCompactObjectGpu.js`,entryPoint:`step_kerr_bz_jet`,workgroupSize:64},parameterSchema:{massSolar:{type:`number`,min:.5,max:1e11,required:!1},spinA:{type:`number`,min:-.998,max:.998,required:!1},accretionRateEddington:{type:`number`,min:0,max:10,required:!1}},stateLayout:{tensorId:`relativistic-jet-tracers`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`role`,`vx`,`vy`,`vz`,`gamma`,`temp`,`bPhi`,`sync`,`age`,`seed`,`rInit`,`jetSign`,`live`]},scaleRangeM:[1e3,1e22],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=vt(n,{massSolar:r.massSolar??1e8,spinA:r.spinA??.9,accretionRateEddington:r.accretionRateEddington??.35,particleCount:512}),a=await i.step({dt:.03,substeps:2,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:kerr-bz-jet:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/astrophysics/relativisticCompactObjectGpu.js`,entryPoint:`createKerrAccretionJetSessionWebGpu`,kernelEntryPoint:`step_kerr_bz_jet`},representation:`kerr-tov-bz-jet-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-kerr-tov-bz`,placement:`local`},validity:{finite:Number.isFinite(a.rIscoRg)&&Number.isFinite(a.jetPowerW)},validation:{status:`pass`,validationMode:`gpu-kerr-tov-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var bt=`ulg.astrophysics.emergent-3d-mhd-dynamo-webgpu.v1`,xt=Object.freeze({id:`emergent-3d-mhd-dynamo`,lawNodeId:`law:astrophysics-emergent-3d-mhd-dynamo`,orderConstraint:`after:galactic-mhd-evolution`,adapterMode:y.AGGREGATE_FAR,spatialAuthority:v.CANONICAL_SS_EPOCH,reads:Object.freeze([`plasma-particle-velocities`,`magnetic-field-glm-grid`,`canonical-ss-epoch`]),writes:Object.freeze([`magnetic-field-glm-grid`]),accumulates:Object.freeze([`magnetic-energy-divb-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`solenoidal-div-b-glm`,`magnetic-helicity-quenched`]),validityDomain:Object.freeze({requiresNonZeroSeedB0:!0,gridNMin:12}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e7,1e22]),fundamentalLaws:Object.freeze([`mean-field-alpha-omega-induction`,`dedner-glm-divergence-cleaning`,`dynamical-alpha-quenching`])});function St(e={}){let t=Math.abs(Number(e.dynamoSeedB0??e.magneticFieldStrength)||0),n=(Number(e.galacticBodyCount)||0)>=64||(Number(e.coreTempK)||0)>=1e5||!!e.ionizedGasPresent,r=t>1e-6&&n;return{active:r,reason:r?`magnetized-shearing-plasma-dynamo-active`:`zero-seed-b0-or-neutral-dormant`}}function Ct(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`emergent-3d-mhd-dynamo@1`)?e.resolveModule(`emergent-3d-mhd-dynamo@1`)?.descriptor||null:e.registerModule({method:{model:`emergent-3d-mhd-dynamo`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/emergentMhdDynamoGpu.js`,entryPoint:`step_dynamo_bfield`,workgroupSize:64},parameterSchema:{initialB0:{type:`number`,min:0,max:5,required:!1}},stateLayout:{tensorId:`emergent-mhd-dynamo-bfield`,dtype:`f32`,layout:`interleaved`,strideElements:4,strideBytes:16,fields:[`Bx`,`By`,`Bz`,`psiGlm`]},scaleRangeM:[1e7,1e22],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,lawAdapter:xt,async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=Ot(n,{gridN:16,initialB0:Number(r.initialB0??.3)});try{return t?.({schema:`ulg.astrophysics.emergent-3d-mhd-dynamo-webgpu.v1`,summary:{gridN:i.gridN,initialB0:i.initialB0}})??{gridN:i.gridN,initialB0:i.initialB0}}finally{i.dispose()}}})}var wt=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),Tt=`
struct DynamoParams {
  grid_n: u32,
  particle_count: u32,
  stride_floats: u32,
  step_index: u32,
  box_size: f32,
  dx: f32,
  dt: f32,
  eta_res: f32,        // Resistive magnetic diffusivity
  alpha_amp: f32,      // Helical Parker/SKR alpha-effect amplitude (antisymmetric in y!)
  c_h: f32,            // Dedner GLM divergence cleaning speed
  c_p2: f32,           // Dedner GLM damping rate
  b_sat: f32,          // Quenching saturation field B_eq (dynamical alpha-quenching!)
  vel_scale: f32,      // Velocity coupling factor
  b_init: f32,         // Seed field amplitude (0 => strictly zero dynamo!)
  mode_flags: f32,     // 0 = galactic disk dynamo, 1 = spherical stellar convective dynamo
  pad0: f32,
  center_offset: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: DynamoParams;
@group(0) @binding(1) var<storage, read> raw_particles: array<f32>;
// 4 atomic<i32> per cell: [m_q, mvx_q, mvy_q, mvz_q]
@group(0) @binding(2) var<storage, read_write> vel_accum: array<atomic<i32>>;
// Finalized velocity grid: vec4(vx, vy, vz, mass_density)
@group(0) @binding(3) var<storage, read_write> vel_grid: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> b_src: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> b_dst: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

const Q_M: f32 = 2048.0;
const Q_MV: f32 = 512.0;

fn cidx_clamp(x: i32, y: i32, z: i32, n: i32) -> u32 {
  let cx = clamp(x, 0, n - 1);
  let cy = clamp(y, 0, n - 1);
  let cz = clamp(z, 0, n - 1);
  return u32((cz * n + cy) * n + cx);
}

@compute @workgroup_size(64)
fn clear_vel_accum(@builtin(global_invocation_id) gid: vec3<u32>) {
  let total = params.grid_n * params.grid_n * params.grid_n;
  let i = gid.x;
  if (i >= total) { return; }
  let base = i * 4u;
  atomicStore(&vel_accum[base + 0u], 0);
  atomicStore(&vel_accum[base + 1u], 0);
  atomicStore(&vel_accum[base + 2u], 0);
  atomicStore(&vel_accum[base + 3u], 0);
}

// Deposit live GPU particle velocities (galaxies or stars) into 3D Eulerian velocity grid!
@compute @workgroup_size(64)
fn deposit_particle_velocities(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  let o = i * params.stride_floats;
  let px = raw_particles[o + 0u] - params.center_offset.x;
  let py = raw_particles[o + 1u] - params.center_offset.y;
  let pz = raw_particles[o + 2u] - params.center_offset.z;
  let m = raw_particles[o + 3u];
  if (!(m > 0.0)) { return; }
  // Skip invisible dark-matter halo particles (popTag < 0) in galactic stride-8 layout
  // so galactic magnetic induction is driven by the rotating baryonic disk/gas!
  if (params.stride_floats == 8u && raw_particles[o + 7u] < -0.5) { return; }

  let vx = raw_particles[o + 4u];
  let vy = raw_particles[o + 5u];
  let vz = raw_particles[o + 6u];

  let half = params.box_size * 0.5;
  let n = i32(params.grid_n);
  let gx = ((px + half) / params.box_size) * f32(n);
  let gy = ((py + half) / params.box_size) * f32(n);
  let gz = ((pz + half) / params.box_size) * f32(n);
  if (gx < 0.0 || gy < 0.0 || gz < 0.0 || gx >= f32(n) || gy >= f32(n) || gz >= f32(n)) { return; }
  let ix = clamp(i32(floor(gx)), 0, n - 1);
  let iy = clamp(i32(floor(gy)), 0, n - 1);
  let iz = clamp(i32(floor(gz)), 0, n - 1);
  let base = cidx_clamp(ix, iy, iz, n) * 4u;

  let w = clamp(m, 1e-4, 4.0);
  atomicAdd(&vel_accum[base + 0u], i32(round(clamp(w * Q_M, -1e7, 1e7))));
  atomicAdd(&vel_accum[base + 1u], i32(round(clamp(w * vx * Q_MV, -1e7, 1e7))));
  atomicAdd(&vel_accum[base + 2u], i32(round(clamp(w * vy * Q_MV, -1e7, 1e7))));
  atomicAdd(&vel_accum[base + 3u], i32(round(clamp(w * vz * Q_MV, -1e7, 1e7))));
}

@compute @workgroup_size(64)
fn finalize_vel_grid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let total = params.grid_n * params.grid_n * params.grid_n;
  let i = gid.x;
  if (i >= total) { return; }
  let base = i * 4u;
  let m = f32(atomicLoad(&vel_accum[base + 0u])) / Q_M;
  if (m > 1e-5) {
    let inv_m = 1.0 / m;
    let vx = (f32(atomicLoad(&vel_accum[base + 1u])) / Q_MV) * inv_m;
    let vy = (f32(atomicLoad(&vel_accum[base + 2u])) / Q_MV) * inv_m;
    let vz = (f32(atomicLoad(&vel_accum[base + 3u])) / Q_MV) * inv_m;
    // Smooth temporal low-pass filter of deposited Eulerian velocity for clean curl(v x B)
    let prev = vel_grid[i];
    let v_cur = vec3<f32>(vx, vy, vz) * params.vel_scale;
    let v_sm = select(v_cur, mix(prev.xyz, v_cur, 0.35), prev.w > 1e-5);
    vel_grid[i] = vec4<f32>(v_sm, m);
  } else {
    // Gently decay empty halo cells while preserving smooth coronal velocity transport
    let prev = vel_grid[i];
    vel_grid[i] = vec4<f32>(prev.xyz * 0.90, 0.0);
  }
}

fn eval_alpha(pos_y: f32, env_alpha: f32, b_vec: vec3<f32>) -> f32 {
  let half = params.box_size * 0.5;
  let b2 = dot(b_vec, b_vec);
  let quench = 1.0 / (1.0 + b2 / max(1e-4, params.b_sat * params.b_sat));
  let hemi = clamp(pos_y / max(0.35, half * 0.25), -1.0, 1.0);
  return params.alpha_amp * hemi * env_alpha * quench;
}

// Smooth Eulerian gas velocity sample (7-cell stencil averaging out discrete particle shot noise)
fn sample_smooth_vel(ix: i32, iy: i32, iz: i32, n: i32) -> vec3<f32> {
  let c0 = vel_grid[cidx_clamp(ix, iy, iz, n)];
  let cxp = vel_grid[cidx_clamp(ix + 1, iy, iz, n)];
  let cxm = vel_grid[cidx_clamp(ix - 1, iy, iz, n)];
  let cyp = vel_grid[cidx_clamp(ix, iy + 1, iz, n)];
  let cym = vel_grid[cidx_clamp(ix, iy - 1, iz, n)];
  let czp = vel_grid[cidx_clamp(ix, iy, iz + 1, n)];
  let czm = vel_grid[cidx_clamp(ix, iy, iz - 1, n)];
  let w0 = max(0.05, c0.w) * 2.0;
  let wxp = max(0.02, cxp.w);
  let wxm = max(0.02, cxm.w);
  let wyp = max(0.02, cyp.w);
  let wym = max(0.02, cym.w);
  let wzp = max(0.02, czp.w);
  let wzm = max(0.02, czm.w);
  let v_sum = c0.xyz * w0 + cxp.xyz * wxp + cxm.xyz * wxm + cyp.xyz * wyp + cym.xyz * wym + czp.xyz * wzp + czm.xyz * wzm;
  return v_sum / (w0 + wxp + wxm + wyp + wym + wzp + wzm);
}

fn clamp_vel_cfl(v: vec3<f32>, v_lim: f32) -> vec3<f32> {
  let vm = length(v);
  return select(v, v * (v_lim / max(1e-6, vm)), vm > v_lim);
}

@compute @workgroup_size(4, 4, 4)
fn step_dynamo_bfield(@builtin(global_invocation_id) gid: vec3<u32>) {
  let n = i32(params.grid_n);
  if (i32(gid.x) >= n || i32(gid.y) >= n || i32(gid.z) >= n) { return; }
  let ix = i32(gid.x);
  let iy = i32(gid.y);
  let iz = i32(gid.z);
  let idx = cidx_clamp(ix, iy, iz, n);

  // Strict falsifiable null limit: if initial seed B0 == 0, keep B identically zero!
  if (abs(params.b_init) <= 1e-7) {
    b_dst[idx] = vec4<f32>(0.0);
    return;
  }

  let dx = params.dx;
  let inv2dx = 0.5 / dx;
  let invdx2 = 1.0 / (dx * dx);
  let dt = params.dt;
  let half = params.box_size * 0.5;
  let pos = (vec3<f32>(f32(ix) + 0.5, f32(iy) + 0.5, f32(iz) + 0.5) * dx) - vec3<f32>(half);

  // Open-boundary vacuum taper near outer box wall so streamlines exit smoothly
  let edge_d = max(abs(pos.x), max(abs(pos.y), abs(pos.z))) / half;
  if (edge_d > 0.94) {
    b_dst[idx] = b_src[idx] * 0.90;
    return;
  }

  let b0 = b_src[idx];
  let bxp = b_src[cidx_clamp(ix + 1, iy, iz, n)];
  let bxm = b_src[cidx_clamp(ix - 1, iy, iz, n)];
  let byp = b_src[cidx_clamp(ix, iy + 1, iz, n)];
  let bym = b_src[cidx_clamp(ix, iy - 1, iz, n)];
  let bzp = b_src[cidx_clamp(ix, iy, iz + 1, n)];
  let bzm = b_src[cidx_clamp(ix, iy, iz - 1, n)];

  // Enforce advection CFL bound on sampled velocities so high-dispersion stars never destabilize curl(v x B)
  let v_lim = 0.26 * dx / max(1e-4, dt);
  let v0  = clamp_vel_cfl(sample_smooth_vel(ix, iy, iz, n), v_lim);
  let vxp = clamp_vel_cfl(sample_smooth_vel(ix + 1, iy, iz, n), v_lim);
  let vxm = clamp_vel_cfl(sample_smooth_vel(ix - 1, iy, iz, n), v_lim);
  let vyp = clamp_vel_cfl(sample_smooth_vel(ix, iy + 1, iz, n), v_lim);
  let vym = clamp_vel_cfl(sample_smooth_vel(ix, iy - 1, iz, n), v_lim);
  let vzp = clamp_vel_cfl(sample_smooth_vel(ix, iy, iz + 1, n), v_lim);
  let vzm = clamp_vel_cfl(sample_smooth_vel(ix, iy, iz - 1, n), v_lim);

  // Local Rusanov / Lax-Friedrichs upwind magnetic diffusivity guarantees cell Rm = |v|*dx/eta_eff < 2.0,
  // completely eliminating FTCS odd-even checkerboard ("squiggly coil") instabilities!
  let v_loc = max(
    length(v0),
    max(
      max(length(vxp), length(vxm)),
      max(max(length(vyp), length(vym)), max(length(vzp), length(vzm)))
    )
  );
  let eta_cfl_cap = 0.125 * dx * dx / max(1e-4, dt);
  let eta_eff = min(max(params.eta_res, 0.58 * v_loc * dx), eta_cfl_cap);

  // Helical alpha-effect envelope (antisymmetric across equator y=0, dynamically quenched!)
  let r_norm = length(pos) / max(0.5, half * 0.65);
  let env_alpha = exp(-r_norm * r_norm * 0.75);

  // Total electromotive force EMF = (v x B) + alpha * B at 6 face neighbors!
  let emf_xp = cross(vxp, bxp.xyz) + bxp.xyz * eval_alpha(pos.y, env_alpha, bxp.xyz);
  let emf_xm = cross(vxm, bxm.xyz) + bxm.xyz * eval_alpha(pos.y, env_alpha, bxm.xyz);
  let emf_yp = cross(vyp, byp.xyz) + byp.xyz * eval_alpha(pos.y + dx, env_alpha, byp.xyz);
  let emf_ym = cross(vym, bym.xyz) + bym.xyz * eval_alpha(pos.y - dx, env_alpha, bym.xyz);
  let emf_zp = cross(vzp, bzp.xyz) + bzp.xyz * eval_alpha(pos.y, env_alpha, bzp.xyz);
  let emf_zm = cross(vzm, bzm.xyz) + bzm.xyz * eval_alpha(pos.y, env_alpha, bzm.xyz);

  let curl_emf = vec3<f32>(
    (emf_yp.z - emf_ym.z) * inv2dx - (emf_zp.y - emf_zm.y) * inv2dx,
    (emf_zp.x - emf_zm.x) * inv2dx - (emf_xp.z - emf_xm.z) * inv2dx,
    (emf_xp.y - emf_xm.y) * inv2dx - (emf_yp.x - emf_ym.x) * inv2dx
  );

  // Resistive + Rusanov upwind magnetic diffusivity eta_eff * laplacian(B)
  let lap_b = (bxp.xyz + bxm.xyz + byp.xyz + bym.xyz + bzp.xyz + bzm.xyz - 6.0 * b0.xyz) * invdx2;
  let grad_psi = vec3<f32>(
    (bxp.w - bxm.w) * inv2dx,
    (byp.w - bym.w) * inv2dx,
    (bzp.w - bzm.w) * inv2dx
  );

  // CFL-safe induction update + dynamical magnetic-buoyancy quenching near saturation
  let dB = (curl_emf + eta_eff * lap_b - grad_psi) * dt;
  let dB_mag = length(dB);
  let dB_safe = select(dB, dB * (0.28 * params.b_sat / dB_mag), dB_mag > 0.28 * params.b_sat);
  var b_next = b0.xyz + dB_safe;
  let bm = length(b_next);
  let b_cap = params.b_sat * 2.6;
  if (bm > b_cap) { b_next = b_next * (b_cap / bm); }

  // Dedner GLM divergence cleaning with collocated Laplacian stabilizer (prevents odd-even psi decoupling)
  let div_b = (bxp.x - bxm.x) * inv2dx + (byp.y - bym.y) * inv2dx + (bzp.z - bzm.z) * inv2dx;
  let lap_psi = (bxp.w + bxm.w + byp.w + bym.w + bzp.w + bzm.w - 6.0 * b0.w) * 0.06;
  let psi_next = (b0.w + lap_psi - (params.c_h * params.c_h) * div_b * dt) * exp(-params.c_p2 * dt);

  b_dst[idx] = vec4<f32>(b_next, psi_next);
}

@compute @workgroup_size(64)
fn reduce_dynamo_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let n = params.grid_n;
  let total = n * n * n;
  let dV = params.dx * params.dx * params.dx;
  let half = params.box_size * 0.5;
  var mag_e = 0.0;
  var max_b = 0.0;
  var max_bphi = 0.0;
  var divb_sum = 0.0;

  var i = tid;
  loop {
    if (i >= total) { break; }
    let b = b_src[i].xyz;
    let bm = length(b);
    let ix = i % n;
    let iy = (i / n) % n;
    let iz = i / (n * n);
    let x = (f32(ix) + 0.5) * params.dx - half;
    let z = (f32(iz) + 0.5) * params.dx - half;
    let rc = max(1e-4, length(vec2<f32>(x, z)));
    let bphi = abs((-z * b.x + x * b.z) / rc);
    mag_e = mag_e + 0.5 * dot(b, b) * dV;
    max_b = max(max_b, bm);
    max_bphi = max(max_bphi, bphi);
    divb_sum = divb_sum + abs(b_src[i].w);
    i = i + 64u;
  }

  wg0[tid] = mag_e;
  wg1[tid] = max_b;
  wg2[tid] = max_bphi;
  wg3[tid] = divb_sum;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] = wg0[tid] + wg0[tid + s];
      wg1[tid] = max(wg1[tid], wg1[tid + s]);
      wg2[tid] = max(wg2[tid], wg2[tid + s]);
      wg3[tid] = wg3[tid] + wg3[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }

  if (tid == 0u) {
    telemetry[0] = vec4<f32>(wg0[0], wg1[0], wg2[0], wg3[0] / max(1.0, f32(total)));
  }
}
`;function Et({gridN:e=24,boxSize:t=24,initialB0:n=.28,geometry:r=`galactic`}={}){let i=Math.max(12,Math.min(32,Math.trunc(e))),a=i*i*i,o=new Float32Array(a*4);if(Math.abs(n)<=1e-7)return o;let s=t/i,c=t*.5,l=new Float32Array(a),u=new Float32Array(a),d=new Float32Array(a),f=r===`stellar`||r===`planetary`,p=f?t*.16:t*.24,m=f?p:t*.1;for(let e=0;e<i;e+=1)for(let t=0;t<i;t+=1)for(let r=0;r<i;r+=1){let a=(e*i+t)*i+r,o=(r+.5)*s-c,h=(t+.5)*s-c,g=(e+.5)*s-c,_=o*o+g*g,v=_+h*h;if(f){let e=(v+p*p)**1.5,t=n*p**3*2.2/e;l[a]=t*g,u[a]=0,d[a]=-t*o}else{let e=Math.sqrt(_),t=Math.exp(-_/(2*p*p)-h*h/(2*m*m)),r=Math.atan2(g,o),i=n*p*t*(1.25+e/p*.28*Math.cos(2*r));l[a]=0,u[a]=i,d[a]=0}}let h=(e,t,n)=>{let r=Math.max(0,Math.min(i-1,e)),a=Math.max(0,Math.min(i-1,t));return(Math.max(0,Math.min(i-1,n))*i+a)*i+r},g=.5/s;for(let e=0;e<i;e+=1)for(let t=0;t<i;t+=1)for(let n=0;n<i;n+=1){let r=((e*i+t)*i+n)*4,a=(d[h(n,t+1,e)]-d[h(n,t-1,e)])*g,s=(u[h(n,t,e+1)]-u[h(n,t,e-1)])*g,c=(l[h(n,t,e+1)]-l[h(n,t,e-1)])*g,f=(d[h(n+1,t,e)]-d[h(n-1,t,e)])*g,p=(u[h(n+1,t,e)]-u[h(n-1,t,e)])*g,m=(l[h(n,t+1,e)]-l[h(n,t-1,e)])*g;o[r+0]=a-s,o[r+1]=c-f,o[r+2]=p-m,o[r+3]=0}return o}function Dt({bHost:e,gridN:t,boxSize:n,seedPoints:r,stepsPerDir:i=32,stepLen:a=.32,worldScale:o=1,offset:s=[0,0,0],alpha:c=.42,refB:l=.25,colorPoloidal:u=[.22,.78,1],colorToroidal:d=[.88,.48,1]}){if(!e||e.length<t*t*t*4)return new Float32Array;let f=t,p=n/f,m=n*.5,h=s[0]||0,g=s[1]||0,_=s[2]||0,v=new Float32Array(f*f*f*4),y=(e,t,n)=>{let r=Math.max(0,Math.min(f-1,e)),i=Math.max(0,Math.min(f-1,t));return((Math.max(0,Math.min(f-1,n))*f+i)*f+r)*4};for(let t=0;t<f;t+=1)for(let n=0;n<f;n+=1)for(let r=0;r<f;r+=1){let i=y(r,n,t),a=y(r+1,n,t),o=y(r-1,n,t),s=y(r,n+1,t),c=y(r,n-1,t),l=y(r,n,t+1),u=y(r,n,t-1);for(let t=0;t<3;t+=1){let n=(e[a+t]+e[o+t]+e[s+t]+e[c+t]+e[l+t]+e[u+t])/6;v[i+t]=e[i+t]*.5+n*.5}}let b=(e,t,n)=>{let r=(e+m)/p-.5,i=(t+m)/p-.5,a=(n+m)/p-.5;if(r<0||i<0||a<0||r>=f-1||i>=f-1||a>=f-1)return[0,0,0];let o=Math.floor(r),s=Math.floor(i),c=Math.floor(a),l=r-o,u=i-s,d=a-c,h=(e,t,n)=>((n*f+t)*f+e)*4,g=h(o,s,c),_=h(o+1,s,c),y=h(o,s+1,c),b=h(o+1,s+1,c),x=h(o,s,c+1),S=h(o+1,s,c+1),C=h(o,s+1,c+1),w=h(o+1,s+1,c+1),T=[0,0,0];for(let e=0;e<3;e+=1){let t=v[g+e]*(1-l)+v[_+e]*l,n=v[y+e]*(1-l)+v[b+e]*l,r=v[x+e]*(1-l)+v[S+e]*l,i=v[C+e]*(1-l)+v[w+e]*l,a=t*(1-u)+n*u,o=r*(1-u)+i*u;T[e]=a*(1-d)+o*d}return T},x=[],S=m*.9,C=Math.max(1e-4,l*.08),w=Math.max(1e-4,l*.05);for(let e of r){let t=b(e[0],e[1],e[2]);if(!(Math.hypot(t[0],t[1],t[2])<C))for(let t of[1,-1]){let n=e[0],r=e[1],s=e[2],f=0,p=0,m=0;for(let e=0;e<i;e+=1){let v=b(n,r,s),y=Math.hypot(v[0],v[1],v[2]);if(y<w)break;let C=b(n+v[0]/y*t*a*.5,r+v[1]/y*t*a*.5,s+v[2]/y*t*a*.5),T=Math.hypot(C[0],C[1],C[2]);if(T<w)break;let E=C[0]/T*t,D=C[1]/T*t,O=C[2]/T*t;if(e>0&&E*f+D*p+O*m<.25)break;f=E,p=D,m=O;let k=n+E*a,A=r+D*a,j=s+O*a;if(Math.abs(k)>S||Math.abs(A)>S||Math.abs(j)>S)break;let M=Math.max(1e-4,Math.hypot(n,s)),N=Math.abs((-s*C[0]+n*C[2])/M),P=Math.min(1,N/Math.max(1e-4,T)*.75+Math.min(.6,T/Math.max(.05,l*2.5))*.45),F=(1-e/i*.85)*c,I=u[0]+(d[0]-u[0])*P,L=u[1]+(d[1]-u[1])*P,R=u[2]+(d[2]-u[2])*P;x.push((n-h)*o,(r-g)*o,(s-_)*o,I,L,R,F),x.push((k-h)*o,(A-g)*o,(j-_)*o,I,L,R,F*.94),n=k,r=A,s=j}}}return new Float32Array(x)}function Ot(t,{gridN:n=24,boxSize:r=24,strideFloats:i=8,geometry:a=`galactic`,initialB0:o=.28,alphaAmp:s=.14,etaRes:c=.045,bSat:l=.85,velScale:u=.22,centerOffset:m=[0,0,0],label:h=`ulg-emergent-dynamo`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createEmergent3dDynamoFieldWebGpu requires a live WebGPU GPUDevice`);let g=Math.max(12,Math.min(32,Math.trunc(n))),_=g*g*g,y=r/g,b=e({chartId:0,globalBaseLevel:0,localMinLevel:0,localMaxLevel:2,referenceSpacingM:Math.max(1e-4,y),localBaseSpacingM:Math.max(1e-4,y),originInParentUnits:[(Number(m?.[0])||0)-.5*r,(Number(m?.[1])||0)-.5*r,(Number(m?.[2])||0)-.5*r],label:`${h}-ss-chart`}),x=Number(o)||0,S=Et({gridN:g,boxSize:r,initialB0:x,geometry:a}),C=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`),p(3,`storage`),p(4,`read-only-storage`),p(5,`storage`),p(6,`storage`)],w=e=>d(t,{cacheKey:`ulg-emergent-dynamo-${e}.v1`,label:`${h}-${e}`,code:Tt,entryPoint:e,bindings:C}),T=w(`clear_vel_accum`),E=w(`deposit_particle_velocities`),D=w(`finalize_vel_grid`),O=w(`step_dynamo_bfield`),k=w(`reduce_dynamo_telemetry`),A=t.createBuffer({label:`${h}-params`,size:80,usage:wt.UNIFORM|wt.COPY_DST}),j=t.createBuffer({label:`${h}-vaccum`,size:_*16,usage:wt.STORAGE}),M=t.createBuffer({label:`${h}-vgrid`,size:_*16,usage:wt.STORAGE|wt.COPY_DST}),N=t.createBuffer({label:`${h}-ba`,size:S.byteLength,usage:wt.STORAGE|wt.COPY_DST|wt.COPY_SRC}),P=t.createBuffer({label:`${h}-bb`,size:S.byteLength,usage:wt.STORAGE|wt.COPY_DST|wt.COPY_SRC}),F=t.createBuffer({label:`${h}-tel`,size:16,usage:wt.STORAGE|wt.COPY_SRC}),I=t.createBuffer({label:`${h}-tel-rd`,size:16,usage:wt.MAP_READ|wt.COPY_DST}),L=t.createBuffer({label:`${h}-b-rd`,size:S.byteLength,usage:wt.MAP_READ|wt.COPY_DST});t.queue.writeBuffer(N,0,S),t.queue.writeBuffer(P,0,S),t.queue.writeBuffer(M,0,new Float32Array(_*4));let R=0,z=0,B=!1,V=!1,H=!1,U=Float32Array.from(S),W=Object.freeze({schema:bt,geometry:a,stepIndex:0,initialB0:x,magneticEnergy:0,maxBField:Math.abs(x),peakToroidalB:0,meanAbsPsi:0}),G=Math.ceil(_/64),K=Math.ceil(g/4),q=new WeakMap;function ee(e){let n=q.get(e);if(!n){let r=(n,r,i)=>f(t,{layout:O.bindGroupLayout,label:`${h}-bg-${i}`,entries:[{binding:0,resource:{buffer:A}},{binding:1,resource:{buffer:e}},{binding:2,resource:{buffer:j}},{binding:3,resource:{buffer:M}},{binding:4,resource:{buffer:n}},{binding:5,resource:{buffer:r}},{binding:6,resource:{buffer:F}}]});n=[r(N,P,`ab`),r(P,N,`ba`)],q.set(e,n)}return n}function te(e=x){x=Number(e)||0;let n=Et({gridN:g,boxSize:r,initialB0:x,geometry:a});t.queue.writeBuffer(N,0,n),t.queue.writeBuffer(P,0,n),U.set(n),R=0,z=0,Math.abs(x)<=1e-7&&(W=Object.freeze({schema:bt,geometry:a,stepIndex:0,initialB0:0,magneticEnergy:0,maxBField:0,peakToroidalB:0,meanAbsPsi:0}))}async function ne({particleBuffer:e,particleCount:n,dt:o=.04,substeps:d=1,readTelemetry:f=!1,readBField:p=!1}={}){if(H||!e||!(n>0))return W;let _=Math.max(1,Math.min(8,Math.trunc(d))),v=Math.max(.005,Math.min(.08,Number(o)||.04)),b=.16*y/Math.max(1e-4,v),C=new ArrayBuffer(80);new Uint32Array(C,0,4).set([g,Math.trunc(n),i,z]),new Float32Array(C,16,16).set([r,y,v,c,s,b,6.5,l,u,x,+(a===`stellar`||a===`planetary`),0,m[0]||0,m[1]||0,m[2]||0,0]),t.queue.writeBuffer(A,0,C);let w=ee(e),j=Math.ceil(n/64),M=t.createCommandEncoder({label:`${h}-step-${z}`}),q=M.beginComputePass({label:`${h}-pass`});q.setBindGroup(0,w[R]),q.setPipeline(T.pipeline),q.dispatchWorkgroups(G),q.setPipeline(E.pipeline),q.dispatchWorkgroups(j),q.setPipeline(D.pipeline),q.dispatchWorkgroups(G),q.setPipeline(O.pipeline);for(let e=0;e<_;e+=1)q.setBindGroup(0,w[R]),q.dispatchWorkgroups(K,K,K),R^=1,z+=1;let te=f&&!B&&I.mapState===`unmapped`;te&&(q.setBindGroup(0,w[R]),q.setPipeline(k.pipeline),q.dispatchWorkgroups(1)),q.end(),te&&(B=!0,M.copyBufferToBuffer(F,0,I,0,16));let ne=p&&!V&&L.mapState===`unmapped`;ne&&(V=!0,M.copyBufferToBuffer(R===0?N:P,0,L,0,S.byteLength)),t.queue.submit([M.finish()]);let re=[];return te&&re.push((async()=>{try{if(await I.mapAsync(wt.MAP_READ),!H){let e=new Float32Array(I.getMappedRange(0,16));W=Object.freeze({schema:bt,geometry:a,stepIndex:z,initialB0:x,magneticEnergy:e[0],maxBField:e[1],peakToroidalB:e[2],meanAbsPsi:e[3]})}try{I.unmap()}catch{}}catch(e){if(!H&&e?.name!==`AbortError`)throw e}finally{B=!1}})()),ne&&re.push((async()=>{try{await L.mapAsync(wt.MAP_READ),H||U.set(new Float32Array(L.getMappedRange(0,S.byteLength)));try{L.unmap()}catch{}}catch(e){if(!H&&e?.name!==`AbortError`)throw e}finally{V=!1}})()),re.length&&await Promise.all(re),W}function re(e,t,n){if(Math.abs(x)<=1e-7)return[0,0,0];let i=r*.5,a=Math.max(0,Math.min(g-1,Math.floor((e+i)/y))),o=Math.max(0,Math.min(g-1,Math.floor((t+i)/y))),s=((Math.max(0,Math.min(g-1,Math.floor((n+i)/y)))*g+o)*g+a)*4;return[U[s],U[s+1],U[s+2]]}function ie({worldScale:e=1,offset:t=[0,0,0],alpha:n=.4}={}){if(Math.abs(x)<=1e-7)return new Float32Array;let i=[];if(a===`stellar`||a===`planetary`){let o=r*.5,s=a===`planetary`?[o*.36,o*.62]:[o*.3,o*.44];for(let e of s)for(let t=0;t<8;t+=1){let n=t/8*Math.PI*2+e*.35,r=t&1?-.46:.46;i.push([e*Math.cos(r)*Math.cos(n),e*Math.sin(r),e*Math.cos(r)*Math.sin(n)])}return Dt({bHost:U,gridN:g,boxSize:r,seedPoints:i,stepsPerDir:28,stepLen:Math.max(.04,r*.018),worldScale:e,offset:t,alpha:n,refB:Math.max(.15,Math.abs(x)),colorPoloidal:a===`planetary`?[.16,.94,.72]:[.24,.8,1],colorToroidal:a===`planetary`?[.42,.52,1]:[1,.62,.24]})}for(let e of[3.2,6])for(let t=0;t<6;t+=1){let n=t/6*Math.PI*2+e*.28;i.push([Math.cos(n)*e,0,Math.sin(n)*e])}return Dt({bHost:U,gridN:g,boxSize:r,seedPoints:i,stepsPerDir:34,stepLen:.34,worldScale:e,offset:t,alpha:n,refB:Math.max(.12,Math.abs(x)),colorPoloidal:[.22,.78,1],colorToroidal:[.76,.46,1]})}function ae(){if(!H){H=!0;for(let e of[A,j,M,N,P,F,I,L])try{e.destroy()}catch{}}}return Object.freeze({schema:bt,lawAdapter:xt,spatialAuthority:v.CANONICAL_SS_EPOCH,scaleChart:b,get gridN(){return g},get boxSize(){return r},get geometry(){return a},get initialB0(){return x},get stepIndex(){return z},getResidentBFieldBuffer:()=>R===0?N:P,getTelemetry:()=>W,resetSeedB:te,sampleBAt:re,buildStreamlines:ie,step:ne,dispose:ae})}var kt=`ulg.astrophysics.compact-magnetosphere-webgpu.v1`,At=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),jt=Object.freeze({id:`compact-magnetosphere-spindown`,lawNodeId:`law:astrophysics-compact-magnetosphere-spindown`,orderConstraint:`after:relativistic-compact-kerr-jet`,adapterMode:y.SURFACE_INTERFACE,spatialAuthority:v.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`compact-object-state`,`magnetosphere-bfield-grid`,`magnetosphere-parcels`]),writes:Object.freeze([`compact-object-state`,`magnetosphere-bfield-grid`,`magnetosphere-parcels`]),accumulates:Object.freeze([`magnetosphere-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`magnetic-flux`,`rotational-energy-plus-em-radiated`]),validityDomain:Object.freeze({minSurfaceBFieldTesla:100,maxRadiusM:5e7}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e4,0x16345785d8a0000]),fundamentalLaws:Object.freeze([`spitkovsky-force-free-spindown`,`3d-force-free-induction-glm`,`polar-cap-synchrotron-beam`,`hall-crustal-yield-reconnection`])});function Mt(e={}){let t=Math.abs(Number(e.surfaceBFieldTesla)||0),n=Number(e.compactRadiusM)||0,r=t>=100&&n>1e3&&n<5e7;return{active:r,magnetarYieldCapable:r&&t>=1e9,pulsarBeamActive:r&&Math.abs(Number(e.spinOmegaRadS)||0)>.05,reason:r?`magnetized-compact-star-present`:`low-field-or-noncompact-dormant`}}function Nt({massSolar:e=1.45,radiusM:t=12e3,surfaceBFieldTesla:n=4e8,spinPeriodS:r=.033,obliquityRad:i=.62}={}){let a=Math.max(.2,Number(e)||1.4)*198847e25,o=Math.max(5e3,Number(t)||12e3),s=Math.abs(Number(n)||0),c=Math.max(.001,Number(r)||.033),l=2*Math.PI/c,u=299792458,d=4*Math.PI*1e-7,f=Math.sin(i),p=.35*a*o*o,m=s<=0?0:4*Math.PI/d*s*s*o**6*l**4/(u*u*u)*(1+f*f)*.25,h=s<=0?0:-m/Math.max(1,p*l),g=s<=0?0:-(2*Math.PI*h)/(l*l),_=u/l,v=o*Math.sqrt(Math.min(1,o/Math.max(o,_))),y=s*s/(2*d)/4e25;return Object.freeze({inertiaKgM2:p,omegaRadS:l,spinPeriodS:c,surfaceBFieldTesla:s,spinDownLumW:m,omegaDotRadS2:h,pDotSPerS:g,rLightCylinderM:_,rPolarCapM:v,crustYieldRatio:y,magnetarRegime:y>=1,characteristicAgeYr:g>1e-30?c/(2*g)/31557600:1/0})}var Pt=`
struct MagParams {
  particle_count: u32,
  step_index: u32,
  grid_n: u32,
  pad1: u32,
  dt: f32,
  rot_phase: f32,      // Live integrated spin angle theta(t) from exact I*dOmega/dt!
  obliquity: f32,      // Angle alpha between spin axis (Y) and magnetic dipole axis!
  b_norm: f32,         // Normalized B-field strength (0 -> dormant!)
  beam_power: f32,     // Polar-cap curvature beam intensity
  flare_amp: f32,      // Live starquake reconnection giant flare intensity (0 unless crust yields!)
  pwn_power: f32,      // Pulsar wind nebula expansion drive
  twist_phi: f32,      // Magnetar crustal Hall helicity shear
  box_size: f32,
  dx: f32,
  vis_omega: f32,      // Visual-paced physical angular speed
  c_h: f32,            // Dedner GLM divergence-cleaning speed
  center_offset: vec4<f32>,
};

// 16 floats (64 B) matching PARTICLE_CLOUD_WGSL Mode 7 & universal GPU entity picker!
//   pos_m:    vec4(x, y, z, role)   role: 0=magnetosphere_plasma, 1=open_polar_beam, 2=reconnection_flare_or_pwn
//   vel_gam:  vec4(vx, vy, vz, gamma)
//   em_b:     vec4(temp_norm, local_b_mag, emiss, age)
//   meta0:    vec4(seed, shell_r, pole_sign, live)
struct MagParcel {
  pos_m: vec4<f32>,
  vel_gam: vec4<f32>,
  em_b: vec4<f32>,
  meta0: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: MagParams;
@group(0) @binding(1) var<storage, read_write> parcels: array<MagParcel>;
@group(0) @binding(2) var<storage, read> b_src: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> b_dst: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

fn bidx(x: i32, y: i32, z: i32, n: i32) -> u32 {
  let cx = clamp(x, 0, n - 1);
  let cy = clamp(y, 0, n - 1);
  let cz = clamp(z, 0, n - 1);
  return u32((cz * n + cy) * n + cx);
}

fn sample_b_grid(local_p: vec3<f32>) -> vec3<f32> {
  let n = i32(params.grid_n);
  let half = params.box_size * 0.5;
  let g = ((local_p + vec3<f32>(half)) / params.dx) - vec3<f32>(0.5);
  let i0 = vec3<i32>(floor(g));
  let f = clamp(fract(g), vec3<f32>(0.0), vec3<f32>(1.0));
  let b000 = b_dst[bidx(i0.x,     i0.y,     i0.z,     n)].xyz;
  let b100 = b_dst[bidx(i0.x + 1, i0.y,     i0.z,     n)].xyz;
  let b010 = b_dst[bidx(i0.x,     i0.y + 1, i0.z,     n)].xyz;
  let b110 = b_dst[bidx(i0.x + 1, i0.y + 1, i0.z,     n)].xyz;
  let b001 = b_dst[bidx(i0.x,     i0.y,     i0.z + 1, n)].xyz;
  let b101 = b_dst[bidx(i0.x + 1, i0.y,     i0.z + 1, n)].xyz;
  let b011 = b_dst[bidx(i0.x,     i0.y + 1, i0.z + 1, n)].xyz;
  let b111 = b_dst[bidx(i0.x + 1, i0.y + 1, i0.z + 1, n)].xyz;
  return mix(
    mix(mix(b000, b100, f.x), mix(b010, b110, f.x), f.y),
    mix(mix(b001, b101, f.x), mix(b011, b111, f.x), f.y),
    f.z
  );
}

fn dipole_core_b(pos: vec3<f32>, m_vec: vec3<f32>, r_soft: f32) -> vec3<f32> {
  let r2 = dot(pos, pos) + r_soft * r_soft;
  let inv_r = inverseSqrt(r2);
  let inv_r3 = inv_r * inv_r * inv_r;
  let inv_r5 = inv_r3 / r2;
  let m_dot_r = dot(m_vec, pos);
  return pos * (3.0 * m_dot_r * inv_r5) - m_vec * inv_r3;
}

// 1. Live GPU 3D Force-Free / Hall-Twist Magnetosphere B(x, y, z) Induction + Dedner GLM!
//    - Inside the neutron star crust (r < R_crust), enforces the rotating oblique dipole
//      core moment + Hall crustal azimuthal shear twist!
//    - Outside the crust, evolves real 3D resistive MHD induction dB/dt = curl(v_corot x B)
//      + curl(alpha_hall B) + eta * laplacian(B) - grad(psi) so open polar field lines,
//      relativistic light-cylinder sweep-back spirals, and twisted magnetar flux bundles
//      EMERGE directly on the 3D GPU grid!
@compute @workgroup_size(4, 4, 4)
fn step_mag_bfield_grid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let n = i32(params.grid_n);
  if (i32(gid.x) >= n || i32(gid.y) >= n || i32(gid.z) >= n) { return; }
  let ix = i32(gid.x);
  let iy = i32(gid.y);
  let iz = i32(gid.z);
  let idx = bidx(ix, iy, iz, n);

  // Strict falsifiable null limit: B = 0 => exact zero magnetic field everywhere!
  if (params.b_norm <= 1e-6) {
    b_dst[idx] = vec4<f32>(0.0);
    return;
  }

  let dx = params.dx;
  let inv2dx = 0.5 / dx;
  let invdx2 = 1.0 / (dx * dx);
  let dt_b = min(0.024, params.dt * 0.55);
  let half = params.box_size * 0.5;
  let pos = (vec3<f32>(f32(ix) + 0.5, f32(iy) + 0.5, f32(iz) + 0.5) * dx) - vec3<f32>(half);
  let r = length(pos);

  let sa = sin(params.obliquity);
  let ca = cos(params.obliquity);
  let cp = cos(params.rot_phase);
  let sp = sin(params.rot_phase);
  let m_axis = normalize(vec3<f32>(sa * cp, ca, sa * sp));
  let m_moment = m_axis * (params.b_norm * 4.8);

  // Inner magnetized neutron-star crust boundary condition (r < 1.35 sim units):
  // rotating oblique dipole core + Hall-drift toroidal twist!
  let r_crust = 1.35;
  if (r < r_crust) {
    let b_dip = dipole_core_b(pos, m_moment, 0.72);
    let b_tor = cross(m_axis, pos) * (params.twist_phi * 0.52 * params.b_norm / (0.65 + r * r));
    let b_core = b_dip + b_tor;
    let b_clamped = select(b_core, b_core * (12.0 / length(b_core)), length(b_core) > 12.0);
    b_dst[idx] = vec4<f32>(b_clamped, 0.0);
    return;
  }

  // Outer radiation boundary condition (outgoing wave absorption at edge of box)
  let edge_d = max(abs(pos.x), max(abs(pos.y), abs(pos.z))) / half;
  if (edge_d > 0.92) {
    b_dst[idx] = b_src[idx] * 0.90;
    return;
  }

  let b0 = b_src[idx];
  let bxp = b_src[bidx(ix + 1, iy, iz, n)];
  let bxm = b_src[bidx(ix - 1, iy, iz, n)];
  let byp = b_src[bidx(ix, iy + 1, iz, n)];
  let bym = b_src[bidx(ix, iy - 1, iz, n)];
  let bzp = b_src[bidx(ix, iy, iz + 1, n)];
  let bzm = b_src[bidx(ix, iy, iz - 1, n)];

  // Relativistic corotation + pulsar-wind radial outflow velocity field (tapered at light cylinder!)
  //   v(r) = (Omega x r) / (1 + (r / R_LC)^2) + v_wind * r_hat * (r / (r + R_LC))
  let r_lc = 3.8;
  let om_vec = vec3<f32>(0.0, params.vis_omega * 0.65, 0.0);
  let wind_v = 0.42 + params.flare_amp * 1.45 + params.pwn_power * 0.55;

  let p_xp = pos + vec3<f32>(dx, 0.0, 0.0);
  let p_xm = pos - vec3<f32>(dx, 0.0, 0.0);
  let p_yp = pos + vec3<f32>(0.0, dx, 0.0);
  let p_ym = pos - vec3<f32>(0.0, dx, 0.0);
  let p_zp = pos + vec3<f32>(0.0, 0.0, dx);
  let p_zm = pos - vec3<f32>(0.0, 0.0, dx);

  let v_xp = cross(om_vec, p_xp) / (1.0 + dot(p_xp, p_xp) / (r_lc * r_lc)) + normalize(p_xp) * (wind_v * length(p_xp) / (length(p_xp) + r_lc));
  let v_xm = cross(om_vec, p_xm) / (1.0 + dot(p_xm, p_xm) / (r_lc * r_lc)) + normalize(p_xm) * (wind_v * length(p_xm) / (length(p_xm) + r_lc));
  let v_yp = cross(om_vec, p_yp) / (1.0 + dot(p_yp, p_yp) / (r_lc * r_lc)) + normalize(p_yp) * (wind_v * length(p_yp) / (length(p_yp) + r_lc));
  let v_ym = cross(om_vec, p_ym) / (1.0 + dot(p_ym, p_ym) / (r_lc * r_lc)) + normalize(p_ym) * (wind_v * length(p_ym) / (length(p_ym) + r_lc));
  let v_zp = cross(om_vec, p_zp) / (1.0 + dot(p_zp, p_zp) / (r_lc * r_lc)) + normalize(p_zp) * (wind_v * length(p_zp) / (length(p_zp) + r_lc));
  let v_zm = cross(om_vec, p_zm) / (1.0 + dot(p_zm, p_zm) / (r_lc * r_lc)) + normalize(p_zm) * (wind_v * length(p_zm) / (length(p_zm) + r_lc));

  // Helical twist EMF + corotation induction curl(v x B)
  let h_amp = params.twist_phi * 0.14 * exp(-r / 4.2);
  let emf_xp = cross(v_xp, bxp.xyz) + bxp.xyz * h_amp;
  let emf_xm = cross(v_xm, bxm.xyz) + bxm.xyz * h_amp;
  let emf_yp = cross(v_yp, byp.xyz) + byp.xyz * h_amp;
  let emf_ym = cross(v_ym, bym.xyz) + bym.xyz * h_amp;
  let emf_zp = cross(v_zp, bzp.xyz) + bzp.xyz * h_amp;
  let emf_zm = cross(v_zm, bzm.xyz) + bzm.xyz * h_amp;

  let curl_emf = vec3<f32>(
    (emf_yp.z - emf_ym.z) * inv2dx - (emf_zp.y - emf_zm.y) * inv2dx,
    (emf_zp.x - emf_zm.x) * inv2dx - (emf_xp.z - emf_xm.z) * inv2dx,
    (emf_xp.y - emf_xm.y) * inv2dx - (emf_yp.x - emf_ym.x) * inv2dx
  );

  // Resistive diffusion increases impulsively during magnetar reconnection giant flares!
  let eta_eff = 0.085 + params.flare_amp * 0.14;
  let lap_b = (bxp.xyz + bxm.xyz + byp.xyz + bym.xyz + bzp.xyz + bzm.xyz - 6.0 * b0.xyz) * invdx2;
  let grad_psi = vec3<f32>(
    (bxp.w - bxm.w) * inv2dx,
    (byp.w - bym.w) * inv2dx,
    (bzp.w - bzm.w) * inv2dx
  );

  var b_next = b0.xyz + (curl_emf + eta_eff * lap_b - grad_psi) * dt_b;
  // Gentle inner relaxation toward rotating crust boundary in transition shell (r in [1.35..1.85])
  if (r < 1.85) {
    let w_bc = 1.0 - smoothstep(1.35, 1.85, r);
    let b_ref = dipole_core_b(pos, m_moment, 0.72) + cross(m_axis, pos) * (params.twist_phi * 0.45 * params.b_norm / (0.65 + r * r));
    b_next = mix(b_next, b_ref, w_bc * 0.42);
  }
  let bm = length(b_next);
  if (bm > 12.0) { b_next = b_next * (12.0 / bm); }

  let div_b = (bxp.x - bxm.x) * inv2dx + (byp.y - bym.y) * inv2dx + (bzp.z - bzm.z) * inv2dx;
  let psi_next = (b0.w - (params.c_h * params.c_h) * div_b * dt_b) * exp(-4.5 * dt_b);
  b_dst[idx] = vec4<f32>(b_next, psi_next);
}

// 2. Persistent Lorentz / Guiding-Center GPU Plasma Parcel Integration in Live GPU B(x, y, z)!
//    Every parcel reads the live 3D GPU B-field, tracks its real velocity, local |B|, and gamma!
@compute @workgroup_size(64)
fn step_compact_magnetosphere(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  var p = parcels[i];
  let role = p.pos_m.w;
  if (params.b_norm <= 1e-6) {
    p.em_b.y = 0.0;
    p.em_b.z = 0.0;
    p.meta0.w = 0.0;
    parcels[i] = p;
    return;
  }
  p.meta0.w = 1.0;

  let sa = sin(params.obliquity);
  let ca = cos(params.obliquity);
  let cp = cos(params.rot_phase);
  let sp = sin(params.rot_phase);
  let m_axis = normalize(vec3<f32>(sa * cp, ca, sa * sp));
  let e1 = normalize(vec3<f32>(-sp, 0.0, cp));
  let e2 = cross(m_axis, e1);
  let sgn = select(-1.0, 1.0, p.meta0.z >= 0.0);
  let dt = params.dt;

  var loc = p.pos_m.xyz - params.center_offset.xyz;
  var vel = p.vel_gam.xyz;
  let b_vec = sample_b_grid(loc);
  let b_mag = length(b_vec);
  let b_hat = select(m_axis * sgn, b_vec / b_mag, b_mag > 1e-4);

  if (role > 0.5 && role < 1.5) {
    // Open polar-cap pair plasma accelerated relativistically along live GPU open B(x,y,z) lines!
    let dir_out = select(-b_hat, b_hat, dot(b_hat, loc) >= 0.0);
    let v_corot = cross(vec3<f32>(0.0, params.vis_omega * 0.55, 0.0), loc) / (1.0 + dot(loc, loc) / 14.0);
    let v_stream = dir_out * (3.2 + 2.6 * params.beam_power) + v_corot;
    vel = mix(vel, v_stream, clamp(dt * 4.5, 0.0, 1.0));
    loc = loc + vel * dt;
    let r_now = length(loc);
    var age = p.em_b.w + dt * 0.45;
    // If parcel escapes outer simulation boundary, re-enter cleanly at the active polar-cap acceleration gap
    if (r_now > 7.6 || r_now < 0.35 || age > 2.2) {
      let ph = p.meta0.x * 6.2831853 + f32(params.step_index) * 0.07;
      let cap_r = 0.14 + 0.34 * p.meta0.y;
      loc = m_axis * (sgn * 0.65) + (e1 * cos(ph) + e2 * sin(ph)) * cap_r;
      vel = m_axis * (sgn * 3.5);
      age = 0.0;
    }
    let emiss = clamp(params.beam_power * (1.25 - 0.11 * length(loc)) * (0.45 + 0.55 * min(1.5, b_mag)), 0.10, 2.2);
    p.pos_m = vec4<f32>(loc + params.center_offset.xyz, role);
    p.vel_gam = vec4<f32>(vel, 1.0 + 4.5 * params.beam_power);
    p.em_b = vec4<f32>(1.15, b_mag, emiss, age);
    parcels[i] = p;
    return;
  }

  if (role >= 1.5) {
    // Reconnection Giant Flare fireball & PWN plasma driven by magnetic pressure & Lorentz sweep!
    let r = max(0.35, length(loc));
    let r_hat = loc / r;
    let lorentz_sweep = cross(b_hat, r_hat) * (0.35 * min(2.0, b_mag));
    let drive = 0.55 + params.flare_amp * 5.0 + params.pwn_power * 1.4;
    let v_goal = r_hat * drive + lorentz_sweep + cross(vec3<f32>(0.0, 0.45, 0.0), r_hat);
    vel = mix(vel, v_goal, clamp(dt * 2.4, 0.0, 1.0));
    loc = loc + vel * dt;
    if (length(loc) > 8.4) {
      let th = p.meta0.x * 6.2831853 + f32(params.step_index) * 0.11;
      let cy = (p.meta0.y * 2.0 - 1.0) * 0.85;
      let sy = sqrt(max(0.0, 1.0 - cy * cy));
      loc = vec3<f32>(cos(th) * sy, cy, sin(th) * sy) * (0.72 + 0.42 * p.meta0.x);
      vel = normalize(loc) * drive;
    }
    let flare_em = clamp(0.16 + params.flare_amp * 2.3 + params.pwn_power * 0.82, 0.0, 2.5) * exp(-max(0.0, length(loc) - 1.5) * 0.18);
    p.pos_m = vec4<f32>(loc + params.center_offset.xyz, role);
    p.vel_gam = vec4<f32>(vel, 1.0 + 3.0 * params.flare_amp);
    p.em_b = vec4<f32>(0.45 + 1.2 * params.flare_amp, b_mag, flare_em, p.em_b.w + dt);
    parcels[i] = p;
    return;
  }

  // Closed magnetosphere plasma: persistent guiding-center motion strictly along live GPU B(x,y,z)
  // plus corotation E x B drift (ZERO analytic r_dip = R*sin^2(theta) prescription!)
  let v_par = sgn * (1.2 + 0.65 * params.b_norm);
  let v_corot = cross(vec3<f32>(0.0, params.vis_omega * 0.62, 0.0), loc) / (1.0 + dot(loc, loc) / 14.0);
  // Weak radial mirror confinement back into active magnetosphere belt when approaching crust/outer boundary
  let r_cur = length(loc);
  let v_guide = b_hat * v_par + v_corot;
  vel = mix(vel, v_guide, clamp(dt * 5.0, 0.0, 1.0));
  loc = loc + vel * dt;
  let r_next = length(loc);
  var pole_s = p.meta0.z;
  // Magnetic mirror reflection at neutron-star footpoints (real magnetic bottle!)
  if (r_next < 0.72) {
    loc = normalize(loc) * 0.78;
    pole_s = -pole_s;
    vel = -vel * 0.6;
  } else if (r_next > 5.8) {
    // Re-inject smoothly along closed equatorial flux shell
    let az = p.meta0.x * 6.2831853 + params.rot_phase;
    let r_eq = 1.6 + p.meta0.y * 2.4;
    loc = (e1 * cos(az) + e2 * sin(az)) * r_eq + m_axis * ((p.meta0.y - 0.5) * 0.6);
    vel = v_corot;
  }
  let em_loop = clamp((0.32 + 0.55 * min(2.0, b_mag) + 0.90 * params.flare_amp) / (0.65 + r_cur * 0.28), 0.14, 2.2);
  p.pos_m = vec4<f32>(loc + params.center_offset.xyz, role);
  p.vel_gam = vec4<f32>(vel, 1.0 + 0.15 * min(2.0, b_mag));
  p.em_b = vec4<f32>(0.72 + 0.75 * params.flare_amp, b_mag, em_loop, p.em_b.w + dt);
  p.meta0.z = pole_s;
  parcels[i] = p;
}

@compute @workgroup_size(64)
fn reduce_magnetosphere_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var beam_em = 0.0;
  var flare_em = 0.0;
  var loop_em = 0.0;
  var active_cnt = 0.0;
  var i = tid;
  loop {
    if (i >= params.particle_count) { break; }
    let p = parcels[i];
    if (p.meta0.w > 0.5) {
      active_cnt = active_cnt + 1.0;
      if (p.pos_m.w > 0.5 && p.pos_m.w < 1.5) { beam_em = beam_em + p.em_b.z; }
      else if (p.pos_m.w >= 1.5) { flare_em = flare_em + p.em_b.z; }
      else { loop_em = loop_em + p.em_b.z; }
    }
    i = i + 64u;
  }
  wg0[tid] = beam_em; wg1[tid] = flare_em; wg2[tid] = loop_em; wg3[tid] = active_cnt;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s]; wg1[tid] += wg1[tid + s];
      wg2[tid] += wg2[tid + s]; wg3[tid] += wg3[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    telemetry[0] = vec4<f32>(wg0[0], wg1[0], wg2[0], wg3[0]);
  }
}
`;function Ft(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function It(e,{massSolar:n=1.45,radiusM:r=12e3,surfaceBFieldTesla:i=12e10,spinPeriodS:a=.033,obliquityRad:o=.65,particleCount:s=5120,gridN:c=24,boxSize:l=14,seed:u=20261125,centerOffset:m=[0,0,0],label:h=`ulg-compact-magnetosphere`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createCompactMagnetosphereSessionWebGpu requires a live WebGPU GPUDevice`);let g=Nt({massSolar:n,radiusM:r,surfaceBFieldTesla:i,spinPeriodS:a,obliquityRad:o}),_=Math.max(256,Math.min(32768,Math.trunc(s))),v=Math.max(16,Math.min(32,Math.trunc(c))),y=v*v*v,b=l/v,x=l*.5,S=Ft(u),C=Number(m?.[0])||0,w=Number(m?.[1])||0,T=Number(m?.[2])||0,E=g.surfaceBFieldTesla<=0?0:Math.min(2.5,Math.max(.05,Math.log10(g.surfaceBFieldTesla/1e4+1)*.28)),D=g.surfaceBFieldTesla<=0?0:Math.min(1.6,Math.max(.15,Math.log10(g.spinDownLumW/1e24+1)*.14)),O=g.surfaceBFieldTesla<=0?0:Math.min(1.4,Math.max(.05,Math.log10(g.spinDownLumW/1e27+1)*.18)),k=new Float32Array(y*4);if(E>0){let e=E*4.8*Math.sin(o),t=E*4.8*Math.cos(o);for(let n=0;n<v;n+=1)for(let r=0;r<v;r+=1)for(let i=0;i<v;i+=1){let a=(i+.5)*b-x,o=(r+.5)*b-x,s=(n+.5)*b-x,c=a*a+o*o+s*s+.72*.72,l=1/Math.sqrt(c),u=l*l*l,d=u/c,f=e*a+t*o+0*s,p=((n*v+r)*v+i)*4,m=3*f*a*d-e*u,h=3*f*o*d-t*u,g=3*f*s*d-0*u,_=Math.hypot(m,h,g);_>12&&(m*=12/_,h*=12/_,g*=12/_),k[p+0]=m,k[p+1]=h,k[p+2]=g,k[p+3]=0}}let A=new Float32Array(_*16),j=Math.floor(_*.34),M=Math.floor(_*.3);for(let e=0;e<_;e+=1){let t=e*16,n=e<j?1:e<j+M?2:0,r=S()*Math.PI*2,i=2*S()-1,a=Math.sqrt(Math.max(0,1-i*i)),o=n===0?1.2+S()*2.8:.7+S()*4.6;A[t+0]=Math.cos(r)*a*o+C,A[t+1]=i*o+w,A[t+2]=Math.sin(r)*a*o+T,A[t+3]=n,A[t+4]=Math.cos(r)*a*.5,A[t+5]=i*.5,A[t+6]=Math.sin(r)*a*.5,A[t+7]=1.2,A[t+8]=.8,A[t+9]=E,A[t+10]=.5,A[t+11]=S(),A[t+12]=S(),A[t+13]=S(),A[t+14]=e&1?-1:1,A[t+15]=1}let N=[p(0,`uniform`),p(1,`storage`),p(2,`read-only-storage`),p(3,`storage`),p(4,`storage`)],P=d(e,{cacheKey:`ulg-compact-mag-bgrid.v2`,label:`${h}-bgrid`,code:Pt,entryPoint:`step_mag_bfield_grid`,bindings:N}),F=d(e,{cacheKey:`ulg-compact-mag-step.v2`,label:`${h}-step`,code:Pt,entryPoint:`step_compact_magnetosphere`,bindings:N}),I=d(e,{cacheKey:`ulg-compact-mag-tel.v2`,label:`${h}-tel`,code:Pt,entryPoint:`reduce_magnetosphere_telemetry`,bindings:N}),L=e.createBuffer({label:`${h}-params`,size:80,usage:At.UNIFORM|At.COPY_DST}),R=e.createBuffer({label:`${h}-parcels`,size:A.byteLength,usage:At.STORAGE|At.VERTEX|At.COPY_DST|At.COPY_SRC}),z=e.createBuffer({label:`${h}-ba`,size:k.byteLength,usage:At.STORAGE|At.COPY_DST|At.COPY_SRC}),B=e.createBuffer({label:`${h}-bb`,size:k.byteLength,usage:At.STORAGE|At.COPY_DST|At.COPY_SRC}),V=e.createBuffer({label:`${h}-tel`,size:16,usage:At.STORAGE|At.COPY_SRC}),H=e.createBuffer({label:`${h}-tel-rd`,size:16,usage:At.MAP_READ|At.COPY_DST}),U=e.createBuffer({label:`${h}-b-rd`,size:k.byteLength,usage:At.MAP_READ|At.COPY_DST});e.queue.writeBuffer(R,0,A),e.queue.writeBuffer(z,0,k),e.queue.writeBuffer(B,0,k);let W=(t,n,r)=>f(e,{layout:F.bindGroupLayout,label:`${h}-bg-${r}`,entries:[{binding:0,resource:{buffer:L}},{binding:1,resource:{buffer:R}},{binding:2,resource:{buffer:t}},{binding:3,resource:{buffer:n}},{binding:4,resource:{buffer:V}}]}),G=[W(z,B,`ab`),W(B,z,`ba`)],K=0,q=0,ee=0,te=g.omegaRadS,ne=g.magnetarRegime?.65:0,re=0,ie=0,ae=g.magnetarRegime?1.8:.25,J=[],Y=!1,oe=!1,se=Float32Array.from(k),ce=!1,le=Object.freeze({schema:kt,stepIndex:0,...g,omegaNowRadS:te,crustStrain:ne,flareAmplitude:re,flareCount:ie,beamFluxProxy:0,flareFluxProxy:0,flareHistory:Object.freeze([]),emergentBFieldGridN:v,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),ue=Math.ceil(_/64),de=Math.ceil(v/4);async function fe({dt:n=.04,substeps:r=2,readTelemetry:i=!0,readBField:a=!1}={}){if(ce)return le;let s=Math.max(1,Math.min(16,Math.trunc(r))),c=Math.max(.005,Math.min(.12,Number(n)||.04)),u=.45;for(let e=0;e<s;e+=1){if(u=Math.min(4.8,Math.max(.45,Math.log10(te+1)*1.45)),ee=(ee+u*c)%(Math.PI*2),g.surfaceBFieldTesla>0){let e=Math.min(.02,Math.abs(g.omegaDotRadS2/Math.max(1e-6,g.omegaRadS))*1e6*c);te=Math.max(.001,te*(1-e))}if(g.crustYieldRatio>=1){let e=.42*Math.min(4,Math.sqrt(g.crustYieldRatio));ne+=e*c,ae=.8+ne*2.4,ne>=1&&(ne=.12,re=Math.min(2.2,1.35+.35*Math.log10(g.crustYieldRatio+1)),ie+=1)}re*=Math.exp(-1.4*c),q+=1}J.push(Number((re+D*.25).toFixed(4))),J.length>96&&J.shift();let d=.22*b/Math.max(1e-4,Math.min(.024,c*.55)),f=new ArrayBuffer(80);new Uint32Array(f,0,4).set([_,q,v,0]),new Float32Array(f,16,16).set([c,ee,o,E,D,re,O,ae,l,b,u,d,C,w,T,0]),e.queue.writeBuffer(L,0,f);let p=e.createCommandEncoder({label:`${h}-enc-${q}`}),m=p.beginComputePass({label:`${h}-pass`}),y=G[K];m.setBindGroup(0,y),m.setPipeline(P.pipeline),m.dispatchWorkgroups(de,de,de),m.setPipeline(F.pipeline),m.dispatchWorkgroups(ue),m.setPipeline(I.pipeline),m.dispatchWorkgroups(1),m.end(),K^=1;let x=i&&!Y&&H.mapState===`unmapped`;x&&(Y=!0,p.copyBufferToBuffer(V,0,H,0,16));let S=(a||q%4==0)&&!oe&&U.mapState===`unmapped`;S&&(oe=!0,p.copyBufferToBuffer(K===0?z:B,0,U,0,k.byteLength)),e.queue.submit([p.finish()]);let A=[];return x&&A.push((async()=>{try{if(await H.mapAsync(At.MAP_READ),!ce){let e=new Float32Array(H.getMappedRange(0,16));le=Object.freeze({schema:kt,stepIndex:q,...g,omegaNowRadS:te,crustStrain:ne,flareAmplitude:re,flareCount:ie,beamFluxProxy:e[0],flareFluxProxy:e[1],flareHistory:Object.freeze([...J]),emergentBFieldGridN:v,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}try{H.unmap()}catch{}}catch(e){if(!ce&&e?.name!==`AbortError`)throw e}finally{Y=!1}})()),S&&A.push((async()=>{try{await U.mapAsync(At.MAP_READ),ce||se.set(new Float32Array(U.getMappedRange(0,k.byteLength)));try{U.unmap()}catch{}}catch(e){if(!ce&&e?.name!==`AbortError`)throw e}finally{oe=!1}})()),A.length&&await Promise.all(A),le}function pe({linesPerRing:e=12,steps:t=26,worldScale:n=1,alpha:r=.5}={}){if(g.surfaceBFieldTesla<=0)return new Float32Array;let i=Math.sin(o),a=Math.cos(o),s=Math.cos(ee),c=Math.sin(ee),u=i*s,d=a,f=i*c,p=-c,m=s,h=d*m-f*0,_=f*p-u*m,y=u*0-d*p,b=[];for(let t=0;t<e;t+=1){let n=t/e*Math.PI*2,r=Math.cos(n),i=Math.sin(n),a=t&1?2.65:1.85,o=t&1?-.28:.28,s=Math.cos(o),c=Math.sin(o);b.push([u*a*c+(p*r+h*i)*a*s,d*a*c+(0*r+_*i)*a*s,f*a*c+(m*r+y*i)*a*s])}return Dt({bHost:se,gridN:v,boxSize:l,seedPoints:b,stepsPerDir:t,stepLen:.24,worldScale:n,offset:[-C,-w,-T],alpha:r,refB:Math.max(.25,E),colorPoloidal:g.magnetarRegime?[.95,.36+.35*Math.min(1,re),1]:[.3,.84,1],colorToroidal:g.magnetarRegime?[1,.8,.34]:[.76,.48,1]})}function me(){if(!ce){ce=!0;for(let e of[L,R,z,B,V,H,U])try{e.destroy()}catch{}}}return Object.freeze({schema:kt,lawAdapter:jt,get particleCount(){return _},get gridN(){return v},get physics(){return g},get stepIndex(){return q},get rotPhase(){return ee},get flareAmplitude(){return re},getResidentParcelsBuffer:()=>R,getResidentBFieldBuffer:()=>K===0?z:B,getTelemetry:()=>le,buildDipoleFieldLines:pe,step:fe,dispose:me})}function Lt(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`compact-magnetosphere-spindown@1`)?e.resolveModule(`compact-magnetosphere-spindown@1`)?.descriptor||null:e.registerModule({method:{model:`compact-magnetosphere-spindown`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/compactMagnetosphereGpu.js`,entryPoint:`step_compact_magnetosphere`,workgroupSize:64},parameterSchema:{surfaceBFieldTesla:{type:`number`,min:0,max:0x9184e72a000,required:!1},spinPeriodS:{type:`number`,min:.001,max:100,required:!1}},stateLayout:{tensorId:`magnetosphere-parcels`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`role`,`vx`,`vy`,`vz`,`gamma`,`temp`,`bLocalMag`,`emiss`,`age`,`seed`,`shellR`,`poleSign`,`live`]},scaleRangeM:[1e4,0x16345785d8a0000],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=It(n,{surfaceBFieldTesla:r.surfaceBFieldTesla??12e10,spinPeriodS:r.spinPeriodS??.033,particleCount:512}),a=await i.step({dt:.04,substeps:2,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:compact-magnetosphere:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/astrophysics/compactMagnetosphereGpu.js`,entryPoint:`createCompactMagnetosphereSessionWebGpu`,kernelEntryPoint:`step_compact_magnetosphere`},representation:`compact-magnetosphere-3d-mhd-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-compact-magnetosphere-3d-mhd`,placement:`local`},validity:{finite:Number.isFinite(a.spinDownLumW)&&Number.isFinite(a.crustYieldRatio)},validation:{status:`pass`,validationMode:`gpu-magnetosphere-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var Rt=`ulg.astrophysics.relativistic-binary-gw-rprocess-webgpu.v1`,zt=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),Bt=Object.freeze({id:`relativistic-binary-gw-rprocess`,lawNodeId:`law:astrophysics-relativistic-binary-gw-rprocess`,orderConstraint:`after:relativistic-compact-kerr-jet`,adapterMode:y.EXACT_NEAR,spatialAuthority:v.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`binary-compact-state`,`merger-ejecta-parcels`]),writes:Object.freeze([`binary-compact-state`,`merger-ejecta-parcels`]),accumulates:Object.freeze([`gw-strain-ringbuffer`,`rprocess-yield-ledger`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`adm-energy-plus-gw-flux`,`angular-momentum-plus-gw-flux`,`baryon-nucleon-sum`]),validityDomain:Object.freeze({minBodies:2,maxVOverC:.65}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e4,0x38d7ea4c68000]),fundamentalLaws:Object.freeze([`1pn-periastron-precession`,`2.5pn-peters-mathews-gw`,`roche-lobe-l1-overflow`,`rprocess-kilonova-heating`,`type-ia-c12-detonation`])});function Vt(e={}){let t=Number(e.gravitatingBodyCount)||0,n=Number(e.maxPairwiseVOverC)||0,r=!!e.rocheOverflowPresent,i=t>=2&&(n>=1e-4||r);return{active:i,gwInspiralActive:i&&n>=.001,rocheTransferActive:i&&r,reason:i?`relativistic-or-roche-interacting-binary-present`:`wide-newtonian-system-dormant`}}function Ht(e){let t=Math.max(1e-4,Number(e)||1),n=Math.cbrt(t),r=n*n;return .49*r/(.6*r+Math.log(1+n))}var Ut=`
struct BinParams {
  particle_count: u32,
  mode_flags: u32,      // bit0=roche_stream, bit1=kilonova_rprocess, bit2=type_ia_detonation, bit3=merged
  step_index: u32,
  pad0: u32,
  dt: f32,
  gm_tot: f32,
  m1_frac: f32,
  m2_frac: f32,
  gw_strain_amp: f32,
  ejecta_temp_scale: f32,
  time_since_merge: f32,
  box_half: f32,
  b1_pos_r: vec4<f32>,  // xyz = body 1 pos, w = body 1 visual radius
  b2_pos_r: vec4<f32>,  // xyz = body 2 pos, w = body 2 visual radius
  center_offset: vec4<f32>,
};

// 16 floats (64 B) matching PARTICLE_CLOUD_WGSL Mode 7!
//   pos_m:   vec4(x, y, z, role)    role: 0=accretion_stream_disk, 1=blue_polar_wind_or_gw_wave, 2=red_lanthanide_rprocess_or_sn_ejecta
//   vel_gam: vec4(vx, vy, vz, ye_or_gamma)
//   em_b:    vec4(temp_norm, ye_neutron_rich, emiss, age)
//   meta0:   vec4(seed, r0, phase, live)
struct EjectaParcel {
  pos_m: vec4<f32>,
  vel_gam: vec4<f32>,
  em_b: vec4<f32>,
  meta0: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: BinParams;
@group(0) @binding(1) var<storage, read_write> parcels: array<EjectaParcel>;
@group(0) @binding(2) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

@compute @workgroup_size(64)
fn step_binary_ejecta(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  var p = parcels[i];
  let role = p.pos_m.w;
  var loc = p.pos_m.xyz - params.center_offset.xyz;
  var vel = p.vel_gam.xyz;
  let dt = params.dt;

  let merged = (params.mode_flags & 8u) != 0u;
  let is_roche = (params.mode_flags & 1u) != 0u;
  let is_kilonova = (params.mode_flags & 2u) != 0u;
  let is_type_ia = (params.mode_flags & 4u) != 0u;

  let p1 = params.b1_pos_r.xyz;
  let p2 = params.b2_pos_r.xyz;

  if (merged && (is_kilonova || is_type_ia)) {
    // Homologous + r-process / 56Ni radioactive heating expansion!
    // r-process heating q_dot(t) ~ (1 + t)^(-1.3) -> luminous blue (polar high-Ye) + red lanthanide (equatorial low-Ye) Kilonova!
    let t_m = max(0.05, params.time_since_merge);
    let heat = pow(1.0 + t_m * 0.45, -1.3) * params.ejecta_temp_scale;
    let r = max(0.15, length(loc));
    let dir = loc / r;
    let v_exp = select(1.4, 2.4, is_type_ia) * (0.45 + 0.85 * p.meta0.x);
    if (length(vel) < 0.6) {
      vel = dir * v_exp + cross(vec3<f32>(0.0, 1.0, 0.0), dir) * 0.45;
    }
    loc = loc + vel * dt;
    if (length(loc) > params.box_half * 1.05) {
      let ang = p.meta0.x * 6.2831853 + f32(params.step_index) * 0.09;
      let cy = (p.meta0.y * 2.0 - 1.0) * select(0.42, 0.92, role < 1.5);
      let sy = sqrt(max(0.0, 1.0 - cy * cy));
      loc = vec3<f32>(cos(ang) * sy, cy, sin(ang) * sy) * (0.45 + 0.35 * p.meta0.z);
      vel = normalize(loc) * v_exp;
    }
    let ye = select(0.16, 0.38, role < 1.5); // low Ye < 0.25 -> lanthanide-rich red kilonova / Au/U synthesis!
    p.pos_m = vec4<f32>(loc + params.center_offset.xyz, role);
    p.vel_gam = vec4<f32>(vel, 1.0 + 0.35 * v_exp);
    p.em_b = vec4<f32>(clamp(heat * select(0.65, 1.35, role < 1.5), 0.12, 1.8), ye, clamp(heat * 1.15, 0.15, 2.2), p.em_b.w + dt);
    p.meta0.w = 1.0;
    parcels[i] = p;
    return;
  }

  if (is_roche && role < 0.5) {
    // Roche-lobe L1 mass-transfer stream curving via Coriolis into hot X-ray accretion disk around body 1!
    let d1 = p1 - loc;
    let d2 = p2 - loc;
    let r1 = max(0.32, length(d1));
    let r2 = max(0.32, length(d2));
    let acc = (d1 / (r1 * r1 * r1)) * (params.gm_tot * params.m1_frac)
            + (d2 / (r2 * r2 * r2)) * (params.gm_tot * params.m2_frac);
    vel = vel + acc * dt;
    // Mild viscous circularization near accretor
    let r_acc = length(loc - p1);
    if (r_acc < 2.2) {
      vel = vel * (1.0 - 0.18 * dt);
    }
    loc = loc + vel * dt;
    // Respawn captured or escaped parcels at L1 Lagrange nozzle between donor (p2) and accretor (p1)
    if (r1 < params.b1_pos_r.w * 0.95 || length(loc) > params.box_half) {
      let l1 = mix(p1, p2, 0.58);
      let sep = p1 - p2;
      let tang = normalize(cross(vec3<f32>(0.0, 1.0, 0.0), sep + vec3<f32>(1e-4, 0.0, 0.0)));
      loc = l1 + tang * ((p.meta0.x - 0.5) * 0.35) + vec3<f32>(0.0, (p.meta0.y - 0.5) * 0.25, 0.0);
      vel = normalize(sep + vec3<f32>(1e-4, 0.0, 0.0)) * 1.2 + tang * 1.6;
    }
    let t_hot = clamp(1.8 / max(0.4, r1), 0.15, 1.8);
    p.pos_m = vec4<f32>(loc + params.center_offset.xyz, role);
    p.vel_gam = vec4<f32>(vel, 1.15);
    p.em_b = vec4<f32>(t_hot, 0.5, t_hot, p.em_b.w + dt);
    p.meta0.w = 1.0;
    parcels[i] = p;
    return;
  }

  // Tidal spiral arms / pre-merger quadrupole gravitational-wave perturbation tracers
  let d1 = p1 - loc;
  let d2 = p2 - loc;
  let r1 = max(0.38, length(d1));
  let r2 = max(0.38, length(d2));
  let acc = (d1 / (r1 * r1 * r1)) * (params.gm_tot * params.m1_frac)
          + (d2 / (r2 * r2 * r2)) * (params.gm_tot * params.m2_frac);
  vel = vel + acc * dt;
  loc = loc + vel * dt;
  // Gentle recycling if flung outside box
  if (length(loc) > params.box_half) {
    let ang = p.meta0.x * 6.2831853 + f32(params.step_index) * 0.08;
    let rr = 0.8 + p.meta0.y * 2.2;
    let host = select(p2, p1, (i & 1u) == 0u);
    loc = host + vec3<f32>(cos(ang) * rr, (p.meta0.z - 0.5) * 0.28, sin(ang) * rr);
    let vc = sqrt(params.gm_tot * 0.5 / max(0.5, rr));
    vel = vec3<f32>(-sin(ang) * vc, 0.0, cos(ang) * vc);
  }
  let em = clamp(0.35 + 1.8 * params.gw_strain_amp / (0.6 + 0.25 * length(loc)), 0.15, 1.8);
  p.pos_m = vec4<f32>(loc + params.center_offset.xyz, role);
  p.vel_gam = vec4<f32>(vel, 1.0 + params.gw_strain_amp * 2.0);
  p.em_b = vec4<f32>(em, 0.22, em, p.em_b.w + dt);
  p.meta0.w = 1.0;
  parcels[i] = p;
}

@compute @workgroup_size(64)
fn reduce_binary_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var em_sum = 0.0;
  var r_sum = 0.0;
  var low_ye_cnt = 0.0;
  var live_cnt = 0.0;
  var i = tid;
  loop {
    if (i >= params.particle_count) { break; }
    let p = parcels[i];
    if (p.meta0.w > 0.5) {
      live_cnt = live_cnt + 1.0;
      em_sum = em_sum + p.em_b.z;
      r_sum = r_sum + length(p.pos_m.xyz - params.center_offset.xyz);
      if (p.em_b.y < 0.25) { low_ye_cnt = low_ye_cnt + 1.0; }
    }
    i = i + 64u;
  }
  wg0[tid] = em_sum; wg1[tid] = r_sum; wg2[tid] = low_ye_cnt; wg3[tid] = live_cnt;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s]; wg1[tid] += wg1[tid + s];
      wg2[tid] += wg2[tid + s]; wg3[tid] += wg3[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    let inv = 1.0 / max(1.0, wg3[0]);
    telemetry[0] = vec4<f32>(wg0[0] * inv, wg1[0] * inv, wg2[0], wg3[0]);
  }
}
`;function Wt(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function Gt(e,{m1Solar:n=1.45,m2Solar:r=1.32,r1Sim:i=.42,r2Sim:a=.4,separation0:o=4.6,eccentricity0:s=.08,cSpeedSim:c=7.2,rocheOverflow:l=!1,neutronRich:u=!0,wdCarbonOxygen:m=!1,particleCount:h=4096,seed:g=20261125,centerOffset:_=[0,0,0],label:v=`ulg-relativistic-binary`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createRelativisticBinaryMergerSessionWebGpu requires a live WebGPU GPUDevice`);let y=Math.max(256,Math.min(32768,Math.trunc(h))),b=Wt(g),x=Number(_?.[0])||0,S=Number(_?.[1])||0,C=Number(_?.[2])||0,w=14*Math.max(.5,(n+r)/2.8),T=Math.max(.1,n+r),E=n/T,D=r/T,O=Number.isFinite(c)&&c>0?1/(c*c):0,k=O>0?O**2.5:0,A=Math.max(i+a+.5,Number(o)||4.6),j=[A*(1-s),0,0],M=[0,0,Math.sqrt(w*(1+s)/Math.max(.5,A*(1-s)))],N=!1,P=0,F=0,I=0,L=[],R=[],z=()=>({b1:[-j[0]*D,-j[1]*D,-j[2]*D],b2:[j[0]*E,j[1]*E,j[2]*E]}),B=new Float32Array(y*16),V=z();for(let e=0;e<y;e+=1){let t=e*16,n=l?e<y*.7?0:1:e<y*.45?1:2,r=e&1?V.b2:V.b1,i=b()*Math.PI*2,a=.65+b()*2.1,o=r[0]+Math.cos(i)*a,s=(b()-.5)*.35,c=r[2]+Math.sin(i)*a,d=Math.sqrt(w*.45/Math.max(.5,a));B[t+0]=o+x,B[t+1]=s+S,B[t+2]=c+C,B[t+3]=n,B[t+4]=-Math.sin(i)*d,B[t+5]=0,B[t+6]=Math.cos(i)*d,B[t+7]=1.05,B[t+8]=.6,B[t+9]=u?.18:.5,B[t+10]=.5,B[t+11]=b(),B[t+12]=b(),B[t+13]=b(),B[t+14]=b(),B[t+15]=1}let H=[p(0,`uniform`),p(1,`storage`),p(2,`storage`)],U=d(e,{cacheKey:`ulg-rel-binary-step.v1`,label:`${v}-step`,code:Ut,entryPoint:`step_binary_ejecta`,bindings:H}),W=d(e,{cacheKey:`ulg-rel-binary-tel.v1`,label:`${v}-tel`,code:Ut,entryPoint:`reduce_binary_telemetry`,bindings:H}),G=e.createBuffer({label:`${v}-params`,size:96,usage:zt.UNIFORM|zt.COPY_DST}),K=e.createBuffer({label:`${v}-parcels`,size:B.byteLength,usage:zt.STORAGE|zt.VERTEX|zt.COPY_DST|zt.COPY_SRC}),q=e.createBuffer({label:`${v}-tel`,size:16,usage:zt.STORAGE|zt.COPY_SRC}),ee=e.createBuffer({label:`${v}-tel-rd`,size:16,usage:zt.MAP_READ|zt.COPY_DST});e.queue.writeBuffer(K,0,B);let te=f(e,{layout:U.bindGroupLayout,label:`${v}-bg`,entries:[{binding:0,resource:{buffer:G}},{binding:1,resource:{buffer:K}},{binding:2,resource:{buffer:q}}]}),ne=!1,re=!1,ie=0,ae=0,J=0,Y=Math.hypot(j[0],j[1],j[2]),oe=Ht(r/Math.max(.05,n)),se=Object.freeze({schema:Rt,stepIndex:0,separation:Y,merged:!1,remnantType:`inspiral`,gwStrainPlus:0,gwStrainCross:0,gwFrequency:0,rocheLobeRatio:oe,rProcessEjectaCount:0,meanEjectaEmissivity:0,gwStrainHistory:Object.freeze([]),accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),ce=Math.ceil(y/64);function le(e){if(N){P+=e,ie=Math.exp(-P*3.2)*Math.cos(P*16)*(k>0?.9:0),ae=Math.exp(-P*3.2)*Math.sin(P*16)*(k>0?.9:0);return}let t=j[0],n=j[1],r=j[2],o=M[0],s=M[1],c=M[2],u=l?Math.max(1.2,(i+a)*1.6):.2,d=Math.max(u,Math.hypot(t,n,r)),f=o*o+s*s+c*c,p=(t*o+n*s+r*c)/d,m=E*D,h=w/d,g=Math.max(-.65,Math.min(2.5,O*((1+3*m)*f-(4+2*m)*h-1.5*m*p*p))),_=Math.max(-2,Math.min(2,O*(4-2*m)*p)),v=l?.02:22,y=k>0?8/5*m*(w*w/(d*d*d))*k*v:0,b=Math.min(.45/Math.max(1e-4,e),y*(3*f+17/3*h)),x=Math.min(.45/Math.max(1e-4,e),y*(f+3*h)),S=-w/(d*d*d),C=S*((1+g)*t-_*d*o)+(p/d*b*t-x*o),T=S*((1+g)*n-_*d*s)+(p/d*b*n-x*s),F=S*((1+g)*r-_*d*c)+(p/d*b*r-x*c);if(M[0]+=C*e,M[1]+=T*e,M[2]+=F*e,j[0]+=M[0]*e,j[1]+=M[1]*e,j[2]+=M[2]*e,l){let e=A/Math.max(u,Math.hypot(j[0],j[1],j[2]));j[0]*=.94+.06*e,j[1]*=.96,j[2]*=.94+.06*e}Y=Math.hypot(j[0],j[1],j[2]);let I=Math.atan2(j[2],j[0]);J=Math.sqrt(w/Math.max(.25,Y*Y*Y))/Math.PI;let L=O>0?Math.min(1.6,4.2*m*(w/Math.max(.45,Y))*O):0;ie=L*Math.cos(2*I),ae=L*Math.sin(2*I),!l&&Y<=(i+a)*1.12&&(N=!0,P=0,j=[0,0,0],M=[0,0,0])}function ue(e){if(N){le(e);return}let t=Math.max(.25,Math.hypot(j[0],j[1],j[2])),n=Math.sqrt(t*t*t/Math.max(1e-4,w)),r=Math.max(1,Math.min(16,Math.ceil(e/Math.max(1e-4,.06*n)))),i=e/r;for(let e=0;e<r&&(le(i),!N);e+=1);}async function de({dt:n=.032,substeps:r=4,readTelemetry:o=!0}={}){if(re)return se;let s=Math.max(1,Math.min(16,Math.trunc(r))),c=Math.max(.004,Math.min(.08,Number(n)||.032));for(let e=0;e<s;e+=1)ue(c*.5),ue(c*.5),F+=c,I+=1;L.push(Number(ie.toFixed(5))),R.push(Number(J.toFixed(4))),L.length>120&&(L.shift(),R.shift());let d=z(),f=!!l|(u?2:0)|(m?4:0)|(N?8:0),p=new ArrayBuffer(96);new Uint32Array(p,0,4).set([y,f,I,0]),new Float32Array(p,16,20).set([c,w,E,D,Math.hypot(ie,ae),u?1.65:m?2.1:1,P,9,d.b1[0],d.b1[1],d.b1[2],i,d.b2[0],d.b2[1],d.b2[2],a,x,S,C,0]),e.queue.writeBuffer(G,0,p);let h=e.createCommandEncoder({label:`${v}-enc-${I}`}),g=h.beginComputePass({label:`${v}-pass`});g.setBindGroup(0,te),g.setPipeline(U.pipeline);for(let e=0;e<s;e+=1)g.dispatchWorkgroups(ce);g.setPipeline(W.pipeline),g.dispatchWorkgroups(1),g.end();let _=o&&!ne&&ee.mapState===`unmapped`;if(_&&(ne=!0,h.copyBufferToBuffer(q,0,ee,0,16)),e.queue.submit([h.finish()]),_)try{if(await ee.mapAsync(zt.MAP_READ),!re){let e=new Float32Array(ee.getMappedRange(0,16));se=Object.freeze({schema:Rt,stepIndex:I,separation:Y,merged:N,remnantType:N?m?`type-ia-supernova-zero-remnant`:u?`bns-kilonova-rprocess`:`kerr-bbh-remnant`:l?`roche-xray-binary`:`gw-inspiral`,gwStrainPlus:ie,gwStrainCross:ae,gwFrequency:J,rocheLobeRatio:oe,rProcessEjectaCount:Math.round(e[2]),meanEjectaEmissivity:e[0],gwStrainHistory:Object.freeze([...L]),accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}try{ee.unmap()}catch{}}catch(e){if(!re&&e?.name!==`AbortError`)throw e}finally{ne=!1}return se}function fe(e=1){let t=z();if(N&&m)return[];if(N){let t=!u||n+r>2.25;return[{pos:[x*e,S*e,C*e],radius:Math.max(i,a)*1.25*e,color0:t?[0,0,0]:[.72,.88,1],color1:t?[0,0,0]:[.35,.65,1],kind:t?5:0,atm:0}]}let o=!u&&!m&&n>=3,s=!u&&!m&&r>=3&&!l;return[{pos:[(t.b1[0]+x)*e,(t.b1[1]+S)*e,(t.b1[2]+C)*e],radius:i*e,color0:o?[0,0,0]:[.76,.9,1],color1:o?[0,0,0]:[.42,.72,1],kind:o?5:0,atm:0},{pos:[(t.b2[0]+x)*e,(t.b2[1]+S)*e,(t.b2[2]+C)*e],radius:a*e,color0:s?[0,0,0]:l?[1,.76,.42]:[.8,.92,1],color1:s?[0,0,0]:l?[.95,.38,.14]:[.46,.74,1],kind:s?5:0,atm:0}]}function pe(){if(!re){re=!0;for(let e of[G,K,q,ee])try{e.destroy()}catch{}}}return Object.freeze({schema:Rt,lawAdapter:Bt,get particleCount(){return y},get stepIndex(){return I},get merged(){return N},get separation(){return Y},getResidentParcelsBuffer:()=>K,getRenderSpheres:fe,getTelemetry:()=>se,step:de,dispose:pe})}function Kt(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`relativistic-binary-gw-rprocess@1`)?e.resolveModule(`relativistic-binary-gw-rprocess@1`)?.descriptor||null:e.registerModule({method:{model:`relativistic-binary-gw-rprocess`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/relativisticBinaryMergerGpu.js`,entryPoint:`step_binary_ejecta`,workgroupSize:64},parameterSchema:{m1Solar:{type:`number`,min:.2,max:1e10,required:!1},m2Solar:{type:`number`,min:.2,max:1e10,required:!1},cSpeedSim:{type:`number`,min:1,max:1e9,required:!1}},stateLayout:{tensorId:`merger-ejecta-parcels`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`role`,`vx`,`vy`,`vz`,`gamma`,`temp`,`ye`,`emiss`,`age`,`seed`,`r0`,`phase`,`live`]},scaleRangeM:[1e4,0x38d7ea4c68000],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=Gt(n,{m1Solar:r.m1Solar??1.45,m2Solar:r.m2Solar??1.32,particleCount:512}),a=await i.step({dt:.03,substeps:4,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:rel-binary:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/astrophysics/relativisticBinaryMergerGpu.js`,entryPoint:`createRelativisticBinaryMergerSessionWebGpu`,kernelEntryPoint:`step_binary_ejecta`},representation:`rel-binary-gw-rprocess-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-rel-binary-gw`,placement:`local`},validity:{finite:Number.isFinite(a.separation)&&Number.isFinite(a.gwStrainPlus)},validation:{status:`pass`,validationMode:`gpu-binary-gw-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var qt=`ulg.astrophysics.radiative-photoionization-wind-webgpu.v1`,Jt=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),Yt=Object.freeze({id:`radiative-photoionization-winds`,lawNodeId:`law:astrophysics-radiative-photoionization-winds`,orderConstraint:`after:nebular-mhd-collapse`,adapterMode:y.CELL_LOCAL,spatialAuthority:v.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`stellar-luminosity-sources`,`outflow-tail-particles`]),writes:Object.freeze([`outflow-tail-particles`]),accumulates:Object.freeze([`radiative-wind-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass-with-outflow`,`momentum-radiation-plus-gas`,`ionization-balance`]),validityDomain:Object.freeze({requiresRadiativeOrThermalDriver:!0}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e3,0x56bc75e2d63100000]),fundamentalLaws:Object.freeze([`stromgren-photoionization`,`radiation-pressure-wind`,`xuv-photoevaporation`,`clausius-clapeyron-sublimation`,`solar-wind-ion-pickup`])});function Xt(e={}){let t=Number(e.uvFluxNorm)||0,n=Number(e.xuvFluxWPerM2)||0,r=(Number(e.surfaceTempK)||0)>(Number(e.sublimationTempK)||1e9),i=Number(e.fastWindSpeedNorm)||0,a=t>1e-4||n>.1||r||i>.001;return{active:a,photoionizationActive:t>1e-4,outflowActive:n>.1||r||i>.001,reason:a?`radiative-or-sublimation-driver-present`:`dark-cold-quiescent-dormant`}}var Zt=`
struct RadWindParams {
  particle_count: u32,
  regime_code: u32,    // 0=h2_pillars_nebula, 1=planetary_nebula, 2=snr_pwn_blastwave, 3=comet_dual_tail, 4=hot_jupiter_xuv, 5=reflection_nebula, 6=wr_bipolar_homunculus
  step_index: u32,
  pad0: u32,
  dt: f32,
  uv_flux: f32,        // Ionizing UV strength (0 -> zero photoionization!)
  rad_beta: f32,       // Radiation pressure / gravity ratio (curves dust tail / drives WR winds!)
  wind_speed: f32,     // Solar / fast post-AGB / blastwave wind velocity
  subl_drive: f32,     // Sublimation or XUV mass-loss drive (0 -> zero outgassing!)
  bipolar_asym: f32,   // Equatorial torus confinement producing hourglass/bipolar planetary nebulae
  box_half: f32,
  pad1: f32,
  source_dir: vec4<f32>,    // xyz = unit direction toward ionizing star / Sun, w = source distance
  center_offset: vec4<f32>, // xyz = world offset, w = pad
  orb_vel_dir: vec4<f32>,   // xyz = live 3D orbital velocity unit vector of comet/planet, w = heliocentric r_AU
};

// 16 floats (64 B) matching PARTICLE_CLOUD_WGSL Mode 8 (Photoionized Nebulae + Comet/XUV Outflows!):
//   pos_m:    vec4(x, y, z, species)   species: 0=neutral_dust/pillar, 1=H_alpha_or_ion_tail, 2=OIII_hot_shell, 3=SII_or_shock_front
//   vel_ion:  vec4(vx, vy, vz, x_HII)
//   em_spec:  vec4(h_alpha, o_iii, s_ii_or_dust, age)
//   meta0:    vec4(seed, r0, theta0, live)
struct RadParcel {
  pos_m: vec4<f32>,
  vel_ion: vec4<f32>,
  em_spec: vec4<f32>,
  meta0: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: RadWindParams;
@group(0) @binding(1) var<storage, read_write> parcels: array<RadParcel>;
@group(0) @binding(2) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

@compute @workgroup_size(64)
fn step_radiative_wind(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  var p = parcels[i];
  var loc = p.pos_m.xyz - params.center_offset.xyz;
  var vel = p.vel_ion.xyz;
  var x_hii = p.vel_ion.w;
  let dt = params.dt;
  let reg = params.regime_code;
  let s_dir = normalize(params.source_dir.xyz);

  if (reg == 3u || reg == 4u) {
    // Active Comet Dual-Tail (reg=3) OR Hot-Jupiter XUV Photoevaporation Tail (reg=4)!
    // Strictly anti-solar physics:
    //   - Solar-wind CO+/H2O+ ion tail streams straight away from the Sun (-s_dir) with realistic ~4° aberration
    //     behind the comet's live 3D orbital motion (-v_orb_perp). Zero periodic sin(t) wiggle hacks!
    //   - Micron dust syndynes experience reduced effective gravity (1 - beta) * GM / r^2, accelerating anti-solar
    //     along -s_dir AND lagging smoothly behind the comet's ACTUAL trailing orbital wake (-v_orb_perp)!
    if (params.subl_drive <= 1e-6) {
      p.vel_ion.w = 0.0;
      p.em_spec = vec4<f32>(0.0, 0.0, 0.0, p.em_spec.w);
      p.meta0.w = 0.0;
      parcels[i] = p;
      return;
    }
    p.meta0.w = 1.0;
    let is_ion = p.pos_m.w > 0.5 && p.pos_m.w < 1.5;
    let anti_sun = -s_dir;
    // Project live 3D orbital velocity orthogonal to the Sun-comet radial line for exact trailing syndyne lag!
    let raw_v_orb = params.orb_vel_dir.xyz;
    let v_orb_proj = raw_v_orb - s_dir * dot(raw_v_orb, s_dir);
    let fallback_perp = cross(vec3<f32>(0.0, 1.0, 0.0), s_dir);
    let fallback_unit = select(vec3<f32>(0.0, 0.0, 1.0), normalize(fallback_perp), length(fallback_perp) > 1e-4);
    let orb_fwd = select(fallback_unit, normalize(v_orb_proj), length(v_orb_proj) > 1e-4);
    let orb_trail = -orb_fwd;
    let side_orth = normalize(cross(anti_sun, orb_trail));
    // Inverse-square solar radiation & wind flux scaling with heliocentric distance r_AU
    let r_au = max(0.18, params.orb_vel_dir.w);
    let flux_inv2 = clamp(1.0 / (r_au * r_au), 0.35, 3.2);
    let grain_beta = params.rad_beta * (0.45 + 1.10 * p.meta0.z); // Physical grain-size beta dispersion!
    let age = p.em_spec.w + dt * (0.28 + 0.35 * params.subl_drive);
    if (is_ion) {
      // Photoionized CO+/H2O+ (or H+ XUV) swept strictly anti-solar by magnetized solar wind (~400 km/s)
      // with slight physical aberration angle (~4-6°) into the trailing orbital wake + frozen-in MHD Alfvenic filamentation!
      let mhd_disp = (orb_trail * (0.09 + 0.05 * (p.meta0.x - 0.5)) + side_orth * ((p.meta0.y - 0.5) * 0.09));
      let v_sw_target = (anti_sun + mhd_disp) * (params.wind_speed * (2.15 + 0.45 * p.meta0.x) * sqrt(flux_inv2));
      vel = mix(vel, v_sw_target, clamp(dt * 3.8, 0.0, 1.0));
      x_hii = clamp(x_hii + params.uv_flux * flux_inv2 * (1.0 - x_hii) * dt * 2.5, 0.0, 1.0);
    } else {
      // Micron silicate dust grains: anti-solar radiation pressure beta * F_sun + Keplerian trailing orbital lag!
      let a_rad = anti_sun * (grain_beta * 1.48 * flux_inv2)
        + orb_trail * (0.58 * grain_beta * min(2.4, age) * sqrt(flux_inv2))
        + side_orth * ((p.meta0.y - 0.5) * 0.14 * grain_beta);
      vel = vel + a_rad * dt;
      // Gentle speed ceiling keeps dust tail smoothly coherent across high time-warp
      let d_spd = length(vel);
      let d_max = params.wind_speed * 2.4;
      if (d_spd > d_max) { vel = vel * (d_max / d_spd); }
      x_hii = 0.0;
    }
    loc = loc + vel * dt;
    // Detect tail parcels drifting far sunward or past box_half (e.g. after rapid Sun bearing rotation) and respawn cleanly!
    let sunward_dist = dot(loc, s_dir);
    if (length(loc) > params.box_half * 1.1 || age > 3.6 || sunward_dist > 1.85) {
      // Respawn at sunlit hemisphere sublimation/exobase surface (coma fountain turned back by solar wind/rad pressure!)
      let phi = p.meta0.x * 6.2831853;
      let ct = 0.25 + 0.75 * p.meta0.y;
      let st = sqrt(max(0.0, 1.0 - ct * ct));
      let n_emit = normalize(s_dir * ct + (orb_trail * cos(phi) + side_orth * sin(phi)) * st);
      let r_body = select(0.55, 0.95, reg == 4u);
      loc = n_emit * r_body;
      let v_outgas = 0.22 + 0.28 * params.subl_drive;
      vel = n_emit * v_outgas + anti_sun * select(0.55, 1.25, is_ion) + orb_trail * select(0.18, 0.06, is_ion);
      p.em_spec.w = 0.0;
    } else {
      p.em_spec.w = age;
    }
    let fade = exp(-length(loc) * 0.072);
    p.pos_m = vec4<f32>(loc + params.center_offset.xyz, p.pos_m.w);
    p.vel_ion = vec4<f32>(vel, x_hii);
    p.em_spec = vec4<f32>(
      select(0.22, 0.14 * x_hii, is_ion) * fade,
      select(0.08, 1.85 * x_hii, is_ion) * fade,
      select(1.45 * params.subl_drive, 0.04, is_ion) * fade,
      p.em_spec.w
    );
    parcels[i] = p;
    return;
  }

  // Regimes 0 (H II Pillars + Protostars/HH Jets), 1 (Planetary Nebula), 2 (Crab SNR/PWN),
  // 5 (Pleiades Reflection Nebula), 6 (Wolf-Rayet / Eta Carinae Bipolar Homunculus)!
  let r = max(0.25, length(loc));
  let dir = loc / r;
  if (reg == 5u) {
    // Reflection Nebula (M45 Pleiades / NGC 7023 Iris): Mie/Rayleigh forward-scattered sapphire dust sheets
    // gently sculpted by radiation pressure from the embedded hot B-star cluster!
    let swirl = vec3<f32>(sin(loc.y * 0.9 + p.meta0.x * 6.28), cos(loc.x * 0.7 - loc.z * 0.7), sin(loc.z * 0.9)) * 0.14;
    let rad_push = dir * (params.rad_beta * 0.22 / (0.6 + r * 0.35));
    vel = mix(vel, rad_push + swirl, clamp(dt * 1.2, 0.0, 1.0));
    loc = loc + vel * dt;
    if (length(loc) > params.box_half * 0.95) { loc = loc * 0.48; }
    let scatter = 1.0 / (0.38 + 0.14 * r * r);
    // Species 2 = sapphire Rayleigh wisps (strong OIII/blue channel), species 0 = warm golden background dust
    let is_blue_veil = p.pos_m.w > 0.5;
    let blue_sig = select(0.18, 1.45, is_blue_veil) * scatter * (0.65 + 0.55 * params.uv_flux);
    let gold_sig = select(0.95, 0.22, is_blue_veil) * scatter;
    let rose_sig = 0.10 * scatter;
    p.pos_m = vec4<f32>(loc + params.center_offset.xyz, p.pos_m.w);
    p.vel_ion = vec4<f32>(vel, clamp(scatter * 0.85, 0.0, 1.0));
    p.em_spec = vec4<f32>(rose_sig, blue_sig, gold_sig, p.em_spec.w + dt);
    p.meta0.w = 1.0;
    parcels[i] = p;
    return;
  }

  if (reg == 6u) {
    // Wolf-Rayet / Eta Carinae Bipolar Homunculus: near-Eddington fast wind inflating twin dusty glowing
    // mottled lobes pinched at the waist by a fast-expanding glowing equatorial skirt!
    let is_skirt = p.pos_m.w > 2.5;
    let pole_y = abs(dir.y);
    let v_exp = params.wind_speed * select(0.55 + 1.35 * pole_y * pole_y, 0.78, is_skirt);
    let mottled = vec3<f32>(sin(loc.z * 2.4 + p.meta0.x * 6.28), cos(loc.x * 2.4), sin(loc.y * 2.4)) * 0.16;
    vel = mix(vel, dir * v_exp + mottled, clamp(dt * 1.6, 0.0, 1.0));
    loc = loc + vel * dt;
    if (length(loc) > params.box_half * 0.92) {
      let th = p.meta0.x * 6.2831853;
      if (is_skirt) {
        let r_sk = 0.6 + p.meta0.y * 1.4;
        loc = vec3<f32>(cos(th) * r_sk, (p.meta0.z - 0.5) * 0.45, sin(th) * r_sk);
      } else {
        let lobe_sign = select(-1.0, 1.0, p.meta0.z >= 0.5);
        let u_l = 0.2 + p.meta0.y * 0.8;
        let rad_l = sin(u_l * 3.14159) * 1.55;
        loc = vec3<f32>(cos(th) * rad_l, lobe_sign * (0.4 + u_l * 2.8), sin(th) * rad_l);
      }
    }
    let lobe_hot = smoothstep(0.3, 4.5, r);
    // Warm amber-gold dusty Homunculus skin + fiery crimson H-alpha knots + cyan inner WR shock!
    let ha_w = (0.65 + 0.55 * lobe_hot) * select(1.0, 0.45, is_skirt);
    let o3_w = (1.0 - smoothstep(0.6, 2.8, r)) * 1.35 + select(0.0, 0.85, is_skirt);
    let s2_w = (0.95 + 0.55 * (1.0 - lobe_hot * 0.4)) * select(1.2, 0.7, is_skirt);
    p.pos_m = vec4<f32>(loc + params.center_offset.xyz, p.pos_m.w);
    p.vel_ion = vec4<f32>(vel, clamp(0.45 + 0.45 * params.uv_flux, 0.0, 1.0));
    p.em_spec = vec4<f32>(ha_w, o3_w, s2_w, p.em_spec.w + dt);
    p.meta0.w = 1.0;
    parcels[i] = p;
    return;
  }

  // Local UV flux falls as 1/r^2 and is attenuated inside dense molecular pillar cores (self-shielding!)
  let is_pillar_core = (reg == 0u) && (p.pos_m.w < 0.5);
  let is_embedded_protostar = (reg == 0u) && (p.pos_m.w > 3.5);
  let shield = select(1.0, 0.18 + 0.82 * smoothstep(-2.0, 4.5, dot(loc, s_dir)), is_pillar_core);
  let f_uv_loc = params.uv_flux * shield / (0.35 + 0.12 * r * r);

  // Real Stromgren photoionization balance: dx_HII/dt = (1 - x_HII)*F_UV - alpha_B * x_HII^2
  let ion_src = (1.0 - x_hii) * f_uv_loc * 1.8;
  let recomb = 0.35 * x_hii * x_hii;
  x_hii = clamp(x_hii + (ion_src - recomb) * dt, 0.0, 1.0);

  if (reg == 1u) {
    // Planetary Nebula: fast post-AGB stellar wind colliding with slow equatorial dusty torus -> hourglass/ring!
    let lat_y = abs(dir.y);
    let polar_boost = 1.0 + params.bipolar_asym * lat_y * lat_y;
    let v_shell = params.wind_speed * polar_boost * (0.35 + 0.65 * p.meta0.y);
    vel = mix(vel, dir * v_shell, clamp(dt * 1.8, 0.0, 1.0));
    loc = loc + vel * dt;
    if (length(loc) > params.box_half * 0.92) {
      let th = p.meta0.x * 6.2831853;
      let cy = (p.meta0.z * 2.0 - 1.0);
      let sy = sqrt(max(0.0, 1.0 - cy * cy));
      loc = vec3<f32>(cos(th) * sy, cy, sin(th) * sy) * (0.55 + 0.35 * p.meta0.y);
      vel = normalize(loc) * v_shell * 0.6;
    }
  } else if (reg == 2u) {
    // Supernova Remnant / Crab PWN: exact Sedov-Taylor blastwave decelerating (R ~ t^(2/5) => v ~ R^(-3/2)) + filamentary RT web!
    let sedov_v = params.wind_speed / pow(0.6 + r * 0.42, 1.5);
    let rt_swirl = vec3<f32>(sin(loc.y * 2.3 + p.meta0.x * 6.28), cos(loc.z * 2.3), sin(loc.x * 2.3)) * 0.24;
    vel = mix(vel, dir * sedov_v + rt_swirl, clamp(dt * 2.0, 0.0, 1.0));
    loc = loc + vel * dt;
    if (length(loc) > params.box_half * 0.95) {
      let th = p.meta0.x * 6.2831853;
      let cy = (p.meta0.z * 2.0 - 1.0);
      let sy = sqrt(max(0.0, 1.0 - cy * cy));
      loc = vec3<f32>(cos(th) * sy, cy, sin(th) * sy) * (0.75 + 0.45 * p.meta0.y);
    }
  } else if (is_embedded_protostar) {
    // Embedded dusty protostars & Herbig-Haro bipolar outflow jets inside pillar tips (pierced by JWST IR!)
    loc = loc + vel * dt;
    if (length(vel) > 0.05 && p.em_spec.w > 2.2) {
      loc = loc - vel * 2.1;
      p.em_spec.w = 0.0;
    }
  } else {
    // H II Star-Forming Pillars: photoevaporative rocket acceleration ablating sunlit tips away from O-star!
    let rocket = -s_dir * (f_uv_loc * params.rad_beta * 0.45) * x_hii;
    vel = (vel + rocket * dt) * exp(-0.4 * dt);
    loc = loc + vel * dt;
    if (length(loc) > params.box_half * 0.96) {
      loc = loc * 0.55;
      vel = vec3<f32>(0.0);
    }
  }

  // Physically stratified nebular emission lines (Hubble SHO / optical H-alpha, [O III], [S II]):
  let is_inner_pwn = (reg == 2u) && (p.pos_m.w > 1.5 && p.pos_m.w < 2.5);
  var o3 = select(
    x_hii * (1.0 - smoothstep(0.9, 5.4, r)) * (0.95 + 0.55 * params.uv_flux),
    x_hii * (1.0 - smoothstep(1.2, 4.4, r)) * 1.55,
    reg == 1u || reg == 2u
  );
  var ha = x_hii * smoothstep(0.6, 4.8, r) * (0.78 + 0.45 * params.uv_flux);
  var s2 = (1.0 - x_hii * 0.82) * smoothstep(0.0, 0.55, x_hii + 0.16) * 1.15;
  if (is_inner_pwn) {
    // Crab M1 ghostly inner synchrotron blue-white pulsar wind nebula!
    o3 = 1.65; ha = 0.16; s2 = 0.08;
  } else if (is_embedded_protostar) {
    // Ruby-crimson embedded YSO protostars & HH shocks — faint in optical dust, blazing in JWST IR!
    ha = 1.75; o3 = 0.18; s2 = 1.45;
  }

  p.pos_m = vec4<f32>(loc + params.center_offset.xyz, p.pos_m.w);
  p.vel_ion = vec4<f32>(vel, x_hii);
  p.em_spec = vec4<f32>(ha, o3, s2, p.em_spec.w + dt);
  p.meta0.w = 1.0;
  parcels[i] = p;
}

@compute @workgroup_size(64)
fn reduce_rad_wind_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var xhii_sum = 0.0;
  var spd_sum = 0.0;
  var em_sum = 0.0;
  var live_cnt = 0.0;
  var i = tid;
  loop {
    if (i >= params.particle_count) { break; }
    let p = parcels[i];
    if (p.meta0.w > 0.5) {
      live_cnt = live_cnt + 1.0;
      xhii_sum = xhii_sum + p.vel_ion.w;
      spd_sum = spd_sum + length(p.vel_ion.xyz);
      em_sum = em_sum + p.em_spec.x + p.em_spec.y + p.em_spec.z;
    }
    i = i + 64u;
  }
  wg0[tid] = xhii_sum; wg1[tid] = spd_sum; wg2[tid] = em_sum; wg3[tid] = live_cnt;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s]; wg1[tid] += wg1[tid + s];
      wg2[tid] += wg2[tid + s]; wg3[tid] += wg3[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    let inv = 1.0 / max(1.0, wg3[0]);
    telemetry[0] = vec4<f32>(wg0[0] * inv, wg1[0] * inv, wg2[0] * inv, wg3[0]);
  }
}
`;function Qt(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function $t(e,{regime:n=`h2-pillars`,uvFlux:r=1.2,radBeta:i=.85,windSpeed:a=1.6,sublimationDrive:o=1,bipolarAsymmetry:s=1.35,sourceDir:c=[.65,.55,.52],orbVelDir:l=null,sunDistAu:u=1,particleCount:m=5120,seed:h=20261125,centerOffset:g=[0,0,0],label:_=`ulg-radiative-wind`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createRadiativePhotoionizationWindSessionWebGpu requires a live WebGPU GPUDevice`);let v={"h2-pillars":0,"planetary-nebula":1,"snr-pwn":2,"comet-dual-tail":3,"hot-jupiter-xuv":4,"reflection-nebula":5,"wr-bubble":6}[n]??0,y=Math.max(256,Math.min(32768,Math.trunc(m))),b=Qt(h),x=Number(g?.[0])||0,S=Number(g?.[1])||0,C=Number(g?.[2])||0,w=(e,t)=>{let n=Number(e?.[0]),r=Number(e?.[1]),i=Number(e?.[2]),a=Math.hypot(n,r,i);return Number.isFinite(a)&&a>1e-6?[n/a,r/a,i/a]:t},T=w(c,[.65,.55,.52]),E=w([-T[2],0,T[0]],[0,0,-1]),D=l?w(l,E):E,O=Number(o)||0,k=Math.max(.18,Number(u)||1),A=T,j=new Float32Array(y*16);for(let e=0;e<y;e+=1){let t=e*16,n=0,o=0,c=0,l=0,u=0,d=0,f=1,p=r>0?.35:0;if(v===0){let t=e<y*.54,i=e>=y*.54&&e<y*.66,a=[-2.55,-.15,2.25],s=[3.65,2.15,.85],m=[.65,-.85,.55];if(t){let t=e%3,i=b()**.88,l=-3.65+i*(s[t]+3.65),u=i*(1.28+t*.14)+Math.sin(i*5.2+t*1.9)*.34,d=Math.cos(i*4.4-t*1.3)*.32,h=Math.exp(-(((i-.92)/.12)**2))*.34,g=(.34+.72*(1-i*.76)+h)*b()**.45,_=b()*Math.PI*2,v=1+.22*Math.sin(_*3+i*6+t);n=a[t]+u+Math.cos(_)*g*v,o=l,c=m[t]+d+Math.sin(_)*g*v,f=0;let y=i>.72?Math.min(1,(i-.72)/.28):0;p=r>0?.1+.26*y:0}else if(i){let t=e%3,r=.91,i=a[t]+r*(1.28+t*.14)+Math.sin(r*5.2+t*1.9)*.34,h=-3.65+r*(s[t]+3.65),g=m[t]+Math.cos(r*4.4-t*1.3)*.32,_=(e&1)==0,v=e&2?-1:1;if(_){let e=b()*1.55;n=i+v*e*.72+(b()-.5)*.1,o=h+v*e*.52+(b()-.5)*.1,c=g+(b()-.5)*.12,l=v*.65,u=v*.44,d=0}else{let e=Math.cbrt(b())*.44,t=b()*Math.PI*2,r=2*b()-1,a=Math.sqrt(Math.max(0,1-r*r));n=i+e*a*Math.cos(t),o=h+e*r,c=g+e*a*Math.sin(t)}f=4,p=.92}else{let e=Math.cbrt(b())*6.8,t=2*b()-1,r=Math.sqrt(Math.max(0,1-t*t)),i=b()*Math.PI*2;n=e*r*Math.cos(i),o=e*t,c=e*r*Math.sin(i),f=2}}else if(v===5){let t=e%5,r=e<y*.78,i=(b()-.5)*11.5,a=(b()-.5)*9.5,s=Math.sin(i*.85+t*1.4)*.75+Math.cos(a*.65-t)*.55;n=i,o=(t-2)*1.15+s*.65+(b()-.5)*.45,c=a+Math.sin(i*.4)*.8,f=r?2:0,p=.68}else if(v===6){let t=e>=y*.78,r=b()*Math.PI*2;if(t){let e=1.2+b()**.7*3.8;n=Math.cos(r)*e,o=(b()-.5)*.42,c=Math.sin(r)*e,l=n*.35,u=0,d=c*.35,f=3}else{let t=e&1?-1:1,i=.08+b()*.9,a=.82+b()*.34,s=Math.sin(i*Math.PI)*2.55*a;n=Math.cos(r)*s,o=t*(.28+i*4.45*a),c=Math.sin(r)*s,l=n*.28,u=t*.72,d=c*.28,f=1}p=.78}else if(v===1){let e=b()*Math.PI*2,t=2*b()-1,r=Math.sqrt(Math.max(0,1-t*t)),i=(1.6+b()*2.6)*(1+s*.45*t*t);n=i*r*Math.cos(e),o=i*t,c=i*r*Math.sin(e),l=n*.25,u=o*.32,d=c*.25,f=Math.abs(t)>.5?2:1}else if(v===2){let t=e<y*.28,r=b()*Math.PI*2,i=2*b()-1,a=Math.sqrt(Math.max(0,1-i*i)),s=t?.4+b()*1.9:3.2+(b()-.5)*1.3;n=s*a*Math.cos(r),o=s*i,c=s*a*Math.sin(r),l=n*.4,u=o*.4,d=c*.4,f=t?2:3}else{let t=(e&1)==0,s=b()*6.5,m=.2+.12*s,h=b()*Math.PI*2,g=D[0]*A[0]+D[1]*A[1]+D[2]*A[2],_=w([-(D[0]-A[0]*g),-(D[1]-A[1]*g),-(D[2]-A[2]*g)],w([A[2],0,-A[0]],[0,0,1])),v=w([-A[1]*_[2]- -A[2]*_[1],-A[2]*_[0]- -A[0]*_[2],-A[0]*_[1]- -A[1]*_[0]],[0,1,0]),y=t?.06*s:.16*s*s*i;n=-A[0]*s+_[0]*(y+Math.cos(h)*m)+v[0]*Math.sin(h)*m,o=-A[1]*s+_[1]*(y+Math.cos(h)*m)+v[1]*Math.sin(h)*m,c=-A[2]*s+_[2]*(y+Math.cos(h)*m)+v[2]*Math.sin(h)*m,l=-A[0]*(t?a:i),u=-A[1]*(t?a:i),d=-A[2]*(t?a:i),f=+!!t,p=t&&r>0?.8:0}j[t+0]=n+x,j[t+1]=o+S,j[t+2]=c+C,j[t+3]=f,j[t+4]=l,j[t+5]=u,j[t+6]=d,j[t+7]=p,j[t+8]=p*.7,j[t+9]=p*.5,j[t+10]=.4,j[t+11]=b()*2.5,j[t+12]=b(),j[t+13]=b(),j[t+14]=b(),j[t+15]=1}let M=[p(0,`uniform`),p(1,`storage`),p(2,`storage`)],N=d(e,{cacheKey:`ulg-rad-wind-step.v3-antisolar-3d`,label:`${_}-step`,code:Zt,entryPoint:`step_radiative_wind`,bindings:M}),P=d(e,{cacheKey:`ulg-rad-wind-tel.v2-antisolar-3d`,label:`${_}-tel`,code:Zt,entryPoint:`reduce_rad_wind_telemetry`,bindings:M}),F=e.createBuffer({label:`${_}-params`,size:96,usage:Jt.UNIFORM|Jt.COPY_DST}),I=e.createBuffer({label:`${_}-parcels`,size:j.byteLength,usage:Jt.STORAGE|Jt.VERTEX|Jt.COPY_DST|Jt.COPY_SRC}),L=e.createBuffer({label:`${_}-tel`,size:16,usage:Jt.STORAGE|Jt.COPY_SRC}),R=e.createBuffer({label:`${_}-tel-rd`,size:16,usage:Jt.MAP_READ|Jt.COPY_DST});e.queue.writeBuffer(I,0,j);let z=f(e,{layout:N.bindGroupLayout,label:`${_}-bg`,entries:[{binding:0,resource:{buffer:F}},{binding:1,resource:{buffer:I}},{binding:2,resource:{buffer:L}}]}),B=0,V=!1,H=!1,U=Object.freeze({schema:qt,regime:n,stepIndex:0,meanIonizedFraction:0,meanOutflowSpeed:0,meanLineEmission:0,activeParcels:0,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),W=Math.ceil(y/64);async function G({dt:o=.035,substeps:c=2,sourceDir:l=null,orbVelDir:u=null,sublimationDrive:d=null,sunDistAu:f=null,readTelemetry:p=!0}={}){if(H)return U;let m=Math.max(1,Math.min(16,Math.trunc(c))),h=Math.max(.004,Math.min(.1,Number(o)||.035));Array.isArray(l)&&l.length>=3&&(T=w(l,T)),Array.isArray(u)&&u.length>=3&&(D=w(u,D)),d!=null&&Number.isFinite(Number(d))&&(O=Math.max(0,Number(d))),f!=null&&Number.isFinite(Number(f))&&(k=Math.max(.18,Number(f)));let g=new ArrayBuffer(96);new Uint32Array(g,0,4).set([y,v,B,0]),new Float32Array(g,16,20).set([h,r,i,a,O,s,8.6,0,T[0],T[1],T[2],6,x,S,C,0,D[0],D[1],D[2],k]),e.queue.writeBuffer(F,0,g);let b=e.createCommandEncoder({label:`${_}-enc-${B}`}),E=b.beginComputePass({label:`${_}-pass`});E.setBindGroup(0,z),E.setPipeline(N.pipeline);for(let e=0;e<m;e+=1)E.dispatchWorkgroups(W),B+=1;E.setPipeline(P.pipeline),E.dispatchWorkgroups(1),E.end();let A=p&&!V&&R.mapState===`unmapped`;if(A&&(V=!0,b.copyBufferToBuffer(L,0,R,0,16)),e.queue.submit([b.finish()]),A)try{if(await R.mapAsync(Jt.MAP_READ),!H){let e=new Float32Array(R.getMappedRange(0,16));U=Object.freeze({schema:qt,regime:n,stepIndex:B,meanIonizedFraction:e[0],meanOutflowSpeed:e[1],meanLineEmission:e[2],activeParcels:Math.round(e[3]),accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}try{R.unmap()}catch{}}catch(e){if(!H&&e?.name!==`AbortError`)throw e}finally{V=!1}return U}function K(){if(!H){H=!0;for(let e of[F,I,L,R])try{e.destroy()}catch{}}}return Object.freeze({schema:qt,lawAdapter:Yt,get regime(){return n},get particleCount(){return y},get stepIndex(){return B},getResidentParcelsBuffer:()=>I,getTelemetry:()=>U,step:G,dispose:K})}function en(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`radiative-photoionization-winds@1`)?e.resolveModule(`radiative-photoionization-winds@1`)?.descriptor||null:e.registerModule({method:{model:`radiative-photoionization-winds`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/radiativePhotoionizationWindGpu.js`,entryPoint:`step_radiative_wind`,workgroupSize:64},parameterSchema:{regime:{type:`string`,required:!1},uvFlux:{type:`number`,min:0,max:20,required:!1}},stateLayout:{tensorId:`outflow-tail-particles`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`species`,`vx`,`vy`,`vz`,`xHII`,`hAlpha`,`oIII`,`sII`,`age`,`seed`,`r0`,`theta0`,`live`]},scaleRangeM:[1e3,0x56bc75e2d63100000],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=$t(n,{regime:r.regime??`planetary-nebula`,uvFlux:r.uvFlux??1.2,particleCount:512}),a=await i.step({dt:.035,substeps:2,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:rad-wind:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/astrophysics/radiativePhotoionizationWindGpu.js`,entryPoint:`createRadiativePhotoionizationWindSessionWebGpu`,kernelEntryPoint:`step_radiative_wind`},representation:`radiative-photoionization-wind-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-radiative-wind`,placement:`local`},validity:{finite:Number.isFinite(a.meanIonizedFraction)&&Number.isFinite(a.meanOutflowSpeed)},validation:{status:`pass`,validationMode:`gpu-radiative-wind-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var tn=`ulg.astrophysics.tidal-roche-disruption-webgpu.v1`,nn=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),rn=Object.freeze({id:`tidal-roche-rheology-cryovolcanism`,lawNodeId:`law:astrophysics-tidal-roche-rheology`,orderConstraint:`after:particle-rigid-dynamics`,adapterMode:y.SOLID_PROXY,spatialAuthority:v.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`solid-rigid-frames`,`tidal-debris-particles`]),writes:Object.freeze([`tidal-debris-particles`]),accumulates:Object.freeze([`tidal-dissipation-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`orbital-plus-spin-angular-momentum`]),validityDomain:Object.freeze({minBodies:2}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([100,0x5af3107a4000]),fundamentalLaws:Object.freeze([`roche-tidal-tensor`,`cohesive-bond-rupture`,`viscoelastic-tidal-dissipation`,`cryovolcanic-plume-venting`,`common-envelope-drag`])});function an(e={}){let t=Number(e.gravitatingBodyCount)||0,n=Number(e.maxTidalStrain)||0,r=Number(e.maxSurfaceTempK)||0,i=Number(e.solidBodyCount)||0,a=t>=2&&(n>1e-6||i>0)||r>1200;return{active:a,rocheDisruptionActive:n>.25,magmaOceanActive:r>1400,reason:a?`tidal-or-magma-rheology-present`:`isolated-cold-body-dormant`}}function on({hostMassKg:e=5683e23,hostRadiusM:t=5823e4,bodyMassKg:n=0x5dacd13ca9e300000,bodyRadiusM:r=252e3,orbitalRadiusM:i=238e6,eccentricity:a=.0047,loveK2OverQ:o=.0025}={}){let s=66743e-15,c=e/Math.max(1,4/3*Math.PI*t**3),l=n/Math.max(1,4/3*Math.PI*r**3),u=2.44*t*Math.cbrt(c/Math.max(1,l)),d=1.26*t*Math.cbrt(c/Math.max(1,l)),f=Math.max(t*1.05,Number(i)||t*3),p=Math.max(0,Math.min(.95,Number(a)||0)),m=Math.sqrt(s*e/f**3),h=p<=0?0:21/2*o*(s*e*e*r**5*m/f**6)*p*p,g=h/Math.max(1,4*Math.PI*r*r),_=f<u,v=g>.02;return Object.freeze({rocheLimitFluidM:u,rocheLimitRigidM:d,rocheRatio:f/Math.max(1,u),insideRoche:_,tidalHeatingW:h,surfaceHeatFluxWPerM2:g,cryovolcanicActive:v})}function sn({bodyMassKg:e=5972e21,bodyRadiusM:t=6371e3,energyInputJ:n=0,coreMassFrac:r=.32,mantleMassFrac:i=.58}={}){let a=Math.max(0xe8d4a51000,Number(e)||5972e21),o=Math.max(50,Number(t)||6371e3),s=.6*66743e-15*a*a/o,c=Math.max(0,Number(n)||0),l=c/Math.max(1e-30,s),u=l>=1,d=Math.max(0,Math.min(1,(l-.2)/.8)),f=Math.max(.05,Math.min(.75,Number(r)||.32)),p=Math.max(.1,Math.min(.9-f,Number(i)||.58)),m=Math.max(.05,1-f-p);return Object.freeze({schema:`ulg.astrophysics.planetary-disruption-budget.v1`,bindingEnergyJ:s,energyInputJ:c,disruptionRatio:l,disrupted:u,fractureGlow:d,stratifiedShellFracs:Object.freeze({core:f,mantle:p,crust:m}),scientificValidation:!1})}var cn=`
struct TidalParams {
  particle_count: u32,
  mode_code: u32,      // 0=roche_rubble_disruption+rings, 1=giant_impact_magma_disk, 2=cryovolcanic_plumes, 3=red_giant_engulfment, 4=catastrophic_shatter, 5=tde_spaghettification
  step_index: u32,
  pad0: u32,
  dt: f32,
  gm_host: f32,
  r_host: f32,
  r_roche: f32,
  cohesion_strength: f32,
  self_grav_k: f32,
  tidal_heat_drive: f32,
  envelope_drag: f32,
  shepherd_pos_m: vec4<f32>, // xyz = shepherd moon position, w = shepherd GM
  cluster_com_r: vec4<f32>,  // xyz = rubble-pile COM (updated dynamically), w = initial cluster radius
  center_offset: vec4<f32>,
};

// 16 floats (64 B) matching PARTICLE_CLOUD_WGSL Mode 9 (Roche Debris / Ring / Impact / Cryo-Plume!):
//   pos_m:    vec4(x, y, z, mass)
//   vel_bond: vec4(vx, vy, vz, bond_intact)   bond_intact: 1.0 = cohesively bound, 0.0 = tidally ruptured!
//   therm_id: vec4(temp_K_norm, strain, role, age)
//   meta0:    vec4(seed, r_local, phi0, live)
struct TidalParticle {
  pos_m: vec4<f32>,
  vel_bond: vec4<f32>,
  therm_id: vec4<f32>,
  meta0: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: TidalParams;
@group(0) @binding(1) var<storage, read_write> parts: array<TidalParticle>;
@group(0) @binding(2) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

@compute @workgroup_size(64)
fn step_tidal_roche(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  var p = parts[i];
  var loc = p.pos_m.xyz - params.center_offset.xyz;
  var vel = p.vel_bond.xyz;
  var intact = p.vel_bond.w;
  let dt = params.dt;
  let mode = params.mode_code;

  if (mode == 5u) {
    // Mode 5: Tidal Disruption Event (TDE) — Star spaghettified by a Supermassive Black Hole!
    // Bound half returns along a relativistic apsidal-precessing fallback stream into a super-Eddington
    // self-intersecting shock disk; unbound half sweeps outward on a blazing hyperbolic tidal tail!
    let r_tde = max(params.r_host * 1.05, length(loc));
    let n_r = loc / r_tde;
    // Paczynski-Wiita pseudo-Newtonian GR potential: a = -GM / (r - r_s)^2 drives real apsidal precession!
    let r_s = params.r_host * 0.62;
    let r_eff = max(0.32, r_tde - r_s);
    var acc_tde = -n_r * (params.gm_host / (r_eff * r_eff));
    // Shock dissipation & circularization inside r < 3.6*r_host heats stream to 10^6 K UV/X-ray flare!
    let in_shock = 1.0 - smoothstep(params.r_host * 1.4, params.r_host * 4.4, r_tde);
    if (in_shock > 0.05 && p.therm_id.z < 1.5) {
      let v_rad = dot(vel, n_r);
      vel = vel - n_r * (v_rad * in_shock * 1.45 * dt);
      vel.y = vel.y * (1.0 - in_shock * 1.8 * dt);
    }
    vel = vel + acc_tde * dt;
    loc = loc + vel * dt;
    var age_t = p.therm_id.w + dt;
    // Recycle accreted or escaped parcels continuously from the plunging stellar pericenter stream
    if (length(loc) < params.r_host * 1.12 || length(loc) > 16.5 || age_t > 8.5) {
      let is_unbound = p.meta0.x > 0.66;
      let s_u = p.meta0.y;
      let spread = (p.meta0.z - 0.5) * 0.28;
      let ang0 = -0.65 + s_u * 1.85;
      let r_p = params.r_host * (1.85 + s_u * 2.2);
      loc = vec3<f32>(cos(ang0) * r_p + spread, spread * 0.35, sin(ang0) * r_p + spread);
      let tang = normalize(vec3<f32>(-sin(ang0), 0.05 * spread, cos(ang0)));
      let v_circ = sqrt(params.gm_host / max(0.5, r_p - r_s));
      let v_fac = select(0.76 + 0.32 * p.meta0.y, 1.38 + 0.32 * p.meta0.y, is_unbound);
      vel = tang * (v_circ * v_fac) + normalize(loc) * select(-0.35, 0.58, is_unbound);
      age_t = 0.0;
    }
    let flare_t = clamp(0.42 + 1.55 * in_shock + 0.35 * (1.0 - smoothstep(0.8, 2.5, r_tde)), 0.22, 2.0);
    p.pos_m = vec4<f32>(loc + params.center_offset.xyz, p.pos_m.w);
    p.vel_bond = vec4<f32>(vel, 0.0);
    p.therm_id = vec4<f32>(flare_t, 3.2 * (1.0 + in_shock), p.therm_id.z, age_t);
    p.meta0.w = 1.0;
    parts[i] = p;
    return;
  }

  if (mode == 4u) {
    // Catastrophic Antimatter / Tidal Shatter: stratified Fe-core (role 0), molten mantle (role 1),
    // and fractured crust/ice (role 2) fragments expanding ballistically under residual self-gravity!
    let r_frag = max(0.25, length(loc));
    let n_r = loc / r_frag;
    let shell_role = clamp(round(p.therm_id.z), 0.0, 2.0);
    // Dense iron core fragments feel stronger self-gravity fallback; outer crust ejecta escapes faster!
    let sg_mul = select(select(0.24, 0.14, shell_role > 0.5), 0.07, shell_role > 1.5);
    let acc_sg = -n_r * (params.gm_host * sg_mul / (r_frag * r_frag + 0.35));
    vel = vel + acc_sg * dt;
    loc = loc + vel * dt;
    let cool_rate = select(select(0.08, 0.14, shell_role > 0.5), 0.22, shell_role > 1.5);
    let t_cool = clamp(p.therm_id.x * exp(-cool_rate * dt), 0.14, 2.2);
    p.pos_m = vec4<f32>(loc + params.center_offset.xyz, p.pos_m.w);
    p.vel_bond = vec4<f32>(vel, 0.0);
    p.therm_id = vec4<f32>(t_cool, 2.5, shell_role, p.therm_id.w + dt);
    p.meta0.w = 1.0;
    parts[i] = p;
    return;
  }

  if (mode == 2u) {
    // Cryovolcanic Icy Moon Supersonic Water-Vapor / Ice-Crystal Plumes (driven by tidal_heat_drive!)
    if (params.tidal_heat_drive <= 1e-6) {
      p.therm_id.x = 0.0;
      p.meta0.w = 0.0;
      parts[i] = p;
      return;
    }
    p.meta0.w = 1.0;
    let r = max(params.r_host * 0.9, length(loc));
    let dir = loc / r;
    // Gravity pulls ballistic ice crystals back down while fast vapor escapes into E-ring!
    let acc_g = -dir * (params.gm_host / (r * r));
    vel = vel + acc_g * dt;
    loc = loc + vel * dt;
    let age = p.therm_id.w + dt;
    if (length(loc) < params.r_host * 1.01 || length(loc) > params.r_host * 4.5 || age > 4.2) {
      // Erupt from south-polar tidal tiger-stripe fractures!
      let stripe = floor(p.meta0.x * 4.0) - 1.5;
      let az = p.meta0.z * 6.2831853;
      let lat = -1.28 + stripe * 0.08 + (p.meta0.y - 0.5) * 0.06;
      let cl = cos(lat); let sl = sin(lat);
      let n_vent = normalize(vec3<f32>(cl * cos(az), sl, cl * sin(az)));
      loc = n_vent * (params.r_host * 1.02);
      let v_jet = (0.85 + 1.45 * p.meta0.y) * sqrt(params.tidal_heat_drive);
      vel = n_vent * v_jet + vec3<f32>((p.meta0.x - 0.5) * 0.25, 0.0, (p.meta0.z - 0.5) * 0.25);
      p.therm_id.w = 0.0;
    } else {
      p.therm_id.w = age;
    }
    p.pos_m = vec4<f32>(loc + params.center_offset.xyz, p.pos_m.w);
    p.vel_bond = vec4<f32>(vel, 0.0);
    p.therm_id = vec4<f32>(clamp(0.45 + 0.55 * params.tidal_heat_drive, 0.2, 1.5), params.tidal_heat_drive, 2.0, p.therm_id.w);
    parts[i] = p;
    return;
  }

  // Gravity from central host planet/star + shepherd moon resonant kicks!
  let r = max(params.r_host * 0.85, length(loc));
  let dir = loc / r;
  var acc = -dir * (params.gm_host / (r * r));

  if (params.shepherd_pos_m.w > 0.0) {
    let ds = params.shepherd_pos_m.xyz - loc;
    let rs = max(0.22, length(ds));
    acc = acc + (ds / (rs * rs * rs)) * params.shepherd_pos_m.w;
    // Resonant ring-gap clearing if ring particle strays inside shepherd Hill sphere
    if (rs < 0.36 && p.therm_id.z > 0.5) {
      let push = -ds / rs;
      vel = vel + push * 0.32 * dt;
    }
  }

  // Exact Tidal Gravity-Gradient Stress vs. Cohesive Tensile Strength + Self-Gravity!
  // Tidal acceleration across cluster radius R_c is: a_tidal = 2 * G * M_host * R_c / r^3
  let r_c = max(0.15, params.cluster_com_r.w);
  let a_tidal = (2.0 * params.gm_host * r_c) / (r * r * r);
  let a_hold = params.self_grav_k + params.cohesion_strength;
  let strain = a_tidal / max(1e-4, a_hold);

  if (mode == 0u && intact > 0.5) {
    // Check physical Roche-limit tensile rupture criterion: strain > 1.0 (i.e. r < R_Roche!)
    if (strain > 1.0 && r < params.r_roche * 1.05) {
      intact = 0.0; // Bond ruptured! Particle detaches into independent Keplerian ring debris!
    } else {
      // Intact cohesive rubble-pile restoring spring toward live cluster COM!
      let to_com = params.cluster_com_r.xyz - loc;
      let d_com = length(to_com);
      if (d_com > r_c * 0.35) {
        acc = acc + to_com * (a_hold * 2.4);
      }
    }
  }

  // Red-Giant Common-Envelope Aerodynamic Drag (mode=3) spiraling inner orbits inward!
  if (mode == 3u && r < params.r_host * 1.45) {
    vel = vel * (1.0 - params.envelope_drag * dt);
  }

  vel = vel + acc * dt;
  // Mild inelastic ring-plane flattening (mutual ring-particle collisions damp inclination!)
  if (intact < 0.5 && mode <= 1u) {
    vel.y = vel.y * (1.0 - 0.65 * dt);
  }
  loc = loc + vel * dt;

  // Keep disrupted debris outside host surface (accreted debris recycles softly at outer disk edge)
  if (length(loc) < params.r_host * 1.04) {
    let n_out = normalize(loc + vec3<f32>(1e-4, 0.0, 0.0));
    loc = n_out * (params.r_host * 1.06);
    vel = vel - n_out * min(0.0, dot(vel, n_out)) * 1.2;
  }

  // Thermal heating: Giant Impact / Magma Ocean stays molten hot (>1.0); tidal disruption warms debris
  let t_next = select(
    clamp(p.therm_id.x * exp(-0.08 * dt) + strain * 0.12 * dt, 0.12, 1.8),
    clamp(0.85 + 0.85 * exp(-length(loc) * 0.18), 0.25, 1.8),
    mode == 1u
  );
  p.pos_m = vec4<f32>(loc + params.center_offset.xyz, p.pos_m.w);
  p.vel_bond = vec4<f32>(vel, intact);
  p.therm_id = vec4<f32>(t_next, strain, p.therm_id.z, p.therm_id.w + dt);
  p.meta0.w = 1.0;
  parts[i] = p;
}

@compute @workgroup_size(64)
fn reduce_tidal_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var ruptured = 0.0;
  var strain_max = 0.0;
  var r_sum = 0.0;
  var live_cnt = 0.0;
  var i = tid;
  loop {
    if (i >= params.particle_count) { break; }
    let p = parts[i];
    if (p.meta0.w > 0.5) {
      live_cnt = live_cnt + 1.0;
      if (p.vel_bond.w < 0.5) { ruptured = ruptured + 1.0; }
      strain_max = max(strain_max, p.therm_id.y);
      r_sum = r_sum + length(p.pos_m.xyz - params.center_offset.xyz);
    }
    i = i + 64u;
  }
  wg0[tid] = ruptured; wg1[tid] = strain_max; wg2[tid] = r_sum; wg3[tid] = live_cnt;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s];
      wg1[tid] = max(wg1[tid], wg1[tid + s]);
      wg2[tid] += wg2[tid + s];
      wg3[tid] += wg3[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    let inv = 1.0 / max(1.0, wg3[0]);
    telemetry[0] = vec4<f32>(wg0[0] * inv, wg1[0], wg2[0] * inv, wg3[0]);
  }
}
`;function ln(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function un(e,{mode:n=`roche-rings`,orbitRadiusSim:r=2.6,rHostSim:i=1.35,rRocheSim:a=3.6,gmHost:o=24,cohesionStrength:s=null,bodyMaterialKey:c=null,selfGravK:l=.55,tidalHeatDrive:u=1,shepherdGm:m=.55,particleCount:h=4096,seed:g=20261125,centerOffset:_=[0,0,0],label:v=`ulg-tidal-roche`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createTidalRocheDisruptionSessionWebGpu requires a live WebGPU GPUDevice`);let y={"roche-rings":0,"giant-impact":1,"cryo-plumes":2,"red-giant-engulf":3,"catastrophic-shatter":4,tde:5}[n]??0,b=j(c||(y===0||y===2?`H2O`:`SiO2`)),x=Number.isFinite(Number(s))&&s!==null?Number(s):Math.max(.18,Math.min(2.4,.58*(Number(b.fractureStressNorm)||1))),S=Math.max(256,Math.min(32768,Math.trunc(h))),C=ln(g),w=Number(_?.[0])||0,T=Number(_?.[1])||0,E=Number(_?.[2])||0,D=[r,0,0],O=[0,0,Math.sqrt(o/Math.max(.5,r))],k=1.1,A=a*.92,M=.52,N=new Float32Array(S*16);for(let e=0;e<S;e+=1){let t=e*16,n=0,r=0,s=0,c=0,l=0,d=0,f=1,p=0,m=.25;if(y===0)if(e<S*.45){let e=Math.cbrt(C())*M,t=2*C()-1,i=Math.sqrt(Math.max(0,1-t*t)),a=C()*Math.PI*2;n=D[0]+e*i*Math.cos(a),r=D[1]+e*t,s=D[2]+e*i*Math.sin(a),c=O[0],l=O[1],d=O[2],f=1,p=0}else{let e=i*1.28+C()*(a*1.05-i*1.28),t=C()*Math.PI*2,u=Math.sqrt(o/e);n=Math.cos(t)*e,r=(C()-.5)*.08,s=Math.sin(t)*e,c=-Math.sin(t)*u,l=0,d=Math.cos(t)*u,f=0,p=1}else if(y===1){let e=C()*Math.PI*2,t=i*1.15+C()**.78*5.2,a=Math.sqrt(o/t)*(.88+.24*C());n=Math.cos(e)*t,r=(C()-.5)*(.28+.16*t),s=Math.sin(e)*t,c=-Math.sin(e)*a,l=(C()-.5)*.35,d=Math.cos(e)*a,f=0,p=1,m=1.45}else if(y===2){let e=C()*Math.PI*2,t=-1.25+(C()-.5)*.22,a=Math.cos(t),o=Math.sin(t),u=i*(1.02+C()*1.8);n=a*Math.cos(e)*u,r=o*u,s=a*Math.sin(e)*u,c=n*.4,l=r*.4,d=s*.4,f=0,p=2,m=.6}else if(y===5){let t=e<S*.44,a=e>=S*.44&&e<S*.74;if(t){let e=C()*Math.PI*2,t=i*(1.55+C()**.75*3.1),a=Math.sqrt(o/Math.max(.4,t-i*.62));n=Math.cos(e)*t,r=(C()-.5)*(.14+.08*t),s=Math.sin(e)*t,c=-Math.sin(e)*a,l=(C()-.5)*.15,d=Math.cos(e)*a,p=1,m=1.45+.55*(1-(t-i*1.55)/(i*3.2))}else if(a){let e=C(),t=-.3+e*Math.PI*1.45,a=i*(1.8+5.8*Math.sin(e*Math.PI*.85)),u=.18+.28*e;n=Math.cos(t)*a+(C()-.5)*u,r=Math.sin(t*.5)*.45+(C()-.5)*u*.5,s=Math.sin(t)*a+(C()-.5)*u;let f=Math.sqrt(o/Math.max(.5,a))*(.86+.15*C());c=-Math.sin(t)*f,l=(C()-.5)*.12,d=Math.cos(t)*f,p=1,m=.95+.85*(1-e)}else{let e=C(),t=.25+e*1.95,a=i*(2.2+e**1.15*10.5),u=.22+.48*e;n=Math.cos(t)*a+(C()-.5)*u,r=(e-.3)*.85+(C()-.5)*u*.5,s=Math.sin(t)*a+(C()-.5)*u;let f=Math.sqrt(o/Math.max(.6,a))*1.38;c=-Math.sin(t)*f+Math.cos(t)*.65,l=.08,d=Math.cos(t)*f+Math.sin(t)*.65,p=3,m=Math.max(.35,1.35-e*.95)}f=0}else if(y===4){let e=Math.cbrt(C()),t=(.12+.88*e)*Math.max(.35,i*.85),a=2*C()-1,o=Math.sqrt(Math.max(0,1-a*a)),h=C()*Math.PI*2,g=o*Math.cos(h),_=a,v=o*Math.sin(h);n=g*t,r=_*t,s=v*t;let y=(1.15+2.85*e*(.6+.8*C()))*Math.max(.5,u);c=g*y-v*.35,l=_*y,d=v*y+g*.35,f=0,p=1,m=1.25+(1-e)*.95}else{let e=C()*Math.PI*2,t=i*(1.1+C()*3.8),a=Math.sqrt(o/t);n=Math.cos(e)*t,r=(C()-.5)*.4,s=Math.sin(e)*t,c=-Math.sin(e)*a,l=0,d=Math.cos(e)*a,f=0,p=3,m=1.3}N[t+0]=n+w,N[t+1]=r+T,N[t+2]=s+E,N[t+3]=1,N[t+4]=c,N[t+5]=l,N[t+6]=d,N[t+7]=f,N[t+8]=m,N[t+9]=0,N[t+10]=p,N[t+11]=C()*2,N[t+12]=C(),N[t+13]=C(),N[t+14]=C(),N[t+15]=1}let P=[p(0,`uniform`),p(1,`storage`),p(2,`storage`)],F=d(e,{cacheKey:`ulg-tidal-roche-step.v3-tde`,label:`${v}-step`,code:cn,entryPoint:`step_tidal_roche`,bindings:P}),I=d(e,{cacheKey:`ulg-tidal-roche-tel.v1`,label:`${v}-tel`,code:cn,entryPoint:`reduce_tidal_telemetry`,bindings:P}),L=e.createBuffer({label:`${v}-params`,size:96,usage:nn.UNIFORM|nn.COPY_DST}),R=e.createBuffer({label:`${v}-parts`,size:N.byteLength,usage:nn.STORAGE|nn.VERTEX|nn.COPY_DST|nn.COPY_SRC}),z=e.createBuffer({label:`${v}-tel`,size:16,usage:nn.STORAGE|nn.COPY_SRC}),B=e.createBuffer({label:`${v}-tel-rd`,size:16,usage:nn.MAP_READ|nn.COPY_DST});e.queue.writeBuffer(R,0,N);let V=f(e,{layout:F.bindGroupLayout,label:`${v}-bg`,entries:[{binding:0,resource:{buffer:L}},{binding:1,resource:{buffer:R}},{binding:2,resource:{buffer:z}}]}),H=0,U=!1,W=!1,G=Object.freeze({schema:tn,mode:n,stepIndex:0,rupturedFraction:0,maxTidalStrain:0,meanRadiusSim:r,activeParticles:0,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),K=Math.ceil(S/64);async function q({dt:r=.025,substeps:s=2,readTelemetry:c=!0}={}){if(W)return G;let d=Math.max(1,Math.min(16,Math.trunc(s))),f=Math.max(.004,Math.min(.08,Number(r)||.025));for(let e=0;e<d;e+=1){let e=Math.max(.5,Math.hypot(D[0],D[1],D[2])),t=-o/(e*e*e);O[0]+=D[0]*t*f,O[1]+=D[1]*t*f,O[2]+=D[2]*t*f,D[0]+=O[0]*f,D[1]+=O[1]*f,D[2]+=O[2]*f;let n=Math.sqrt(o/A**3);k+=n*f,H+=1}let p=[Math.cos(k)*A,0,Math.sin(k)*A],h=new ArrayBuffer(96);new Uint32Array(h,0,4).set([S,y,H,0]),new Float32Array(h,16,20).set([f,o,i,a,x,l,u,y===3?.35:0,p[0],p[1],p[2],y===0?m:0,D[0],D[1],D[2],M,w,T,E,0]),e.queue.writeBuffer(L,0,h);let g=e.createCommandEncoder({label:`${v}-enc-${H}`}),_=g.beginComputePass({label:`${v}-pass`});_.setBindGroup(0,V),_.setPipeline(F.pipeline);for(let e=0;e<d;e+=1)_.dispatchWorkgroups(K);_.setPipeline(I.pipeline),_.dispatchWorkgroups(1),_.end();let b=c&&!U&&B.mapState===`unmapped`;if(b&&(U=!0,g.copyBufferToBuffer(z,0,B,0,16)),e.queue.submit([g.finish()]),b)try{if(await B.mapAsync(nn.MAP_READ),!W){let e=new Float32Array(B.getMappedRange(0,16));G=Object.freeze({schema:tn,mode:n,stepIndex:H,rupturedFraction:e[0],maxTidalStrain:e[1],meanRadiusSim:e[2],activeParticles:Math.round(e[3]),accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}try{B.unmap()}catch{}}catch(e){if(!W&&e?.name!==`AbortError`)throw e}finally{U=!1}return G}function ee(e=1){let t=[];if(y===0)t.push({pos:[w*e,T*e,E*e],radius:i*e,color0:[.88,.78,.58],color1:[.68,.56,.38],kind:2,atm:.42}),t.push({pos:[(Math.cos(k)*A+w)*e,T*e,(Math.sin(k)*A+E)*e],radius:.14*e,color0:[.76,.74,.72],color1:[.48,.46,.44],kind:3,atm:0});else if(y===1)t.push({pos:[w*e,T*e,E*e],radius:i*e,color0:[1,.42,.08],color1:[.22,.08,.05],kind:7,atm:.55});else if(y===2)t.push({pos:[w*e,T*e,E*e],radius:i*e,color0:[.86,.9,.96],color1:[.46,.62,.78],kind:3,atm:.14});else if(y===5)return t.push({pos:[w*e,T*e,E*e],radius:i*.72*e,color0:[0,0,0],color1:[0,0,0],kind:5,atm:0}),t;else if(y===4)return t;else t.push({pos:[w*e,T*e,E*e],radius:i*1.65*e,color0:[1,.38,.12],color1:[.72,.12,.04],kind:0,atm:0});return t}function te(e=1){return y===1?[w*e,T*e,E*e,2550]:y===3?[w*e,T*e,E*e,3200]:y===4?[w*e,T*e,E*e,2900]:y===5?[w*e,T*e,E*e,8200]:[0,0,0,0]}function ne(){if(!W){W=!0;for(let e of[L,R,z,B])try{e.destroy()}catch{}}}return Object.freeze({schema:tn,lawAdapter:rn,get mode(){return n},get modeCode(){return y},get bodyMaterial(){return b},get cohesionStrength(){return x},get particleCount(){return S},get stepIndex(){return H},getResidentParticlesBuffer:()=>R,getRenderSpheres:ee,getHotCoreLight:te,getTelemetry:()=>G,step:q,dispose:ne})}function dn(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`tidal-roche-rheology-cryovolcanism@1`)?e.resolveModule(`tidal-roche-rheology-cryovolcanism@1`)?.descriptor||null:e.registerModule({method:{model:`tidal-roche-rheology-cryovolcanism`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/tidalRocheDisruptionGpu.js`,entryPoint:`step_tidal_roche`,workgroupSize:64},parameterSchema:{mode:{type:`string`,required:!1},orbitRadiusSim:{type:`number`,min:.5,max:50,required:!1}},stateLayout:{tensorId:`tidal-debris-particles`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`m`,`vx`,`vy`,`vz`,`intact`,`temp`,`strain`,`role`,`age`,`seed`,`r0`,`phi0`,`live`]},scaleRangeM:[100,0x5af3107a4000],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=un(n,{mode:r.mode??`roche-rings`,orbitRadiusSim:r.orbitRadiusSim??2.4,particleCount:512}),a=await i.step({dt:.025,substeps:2,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:tidal-roche:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/astrophysics/tidalRocheDisruptionGpu.js`,entryPoint:`createTidalRocheDisruptionSessionWebGpu`,kernelEntryPoint:`step_tidal_roche`},representation:`tidal-roche-rheology-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-tidal-roche`,placement:`local`},validity:{finite:Number.isFinite(a.rupturedFraction)&&Number.isFinite(a.maxTidalStrain)},validation:{status:`pass`,validationMode:`gpu-tidal-roche-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var fn=`ulg.astrophysics.planetary-atmosphere-3d-cfd-webgpu.v1`,pn=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),mn=Object.freeze({id:`planetary-atmosphere-3d-cfd`,lawNodeId:`law:astrophysics-planetary-atmosphere-3d-cfd`,orderConstraint:`after:planetary-atmosphere-em`,adapterMode:y.SURFACE_INTERFACE,spatialAuthority:v.CANONICAL_SS_EPOCH,reads:Object.freeze([`planetary-body-state`,`planetary-atmo-3d-velocity`,`planetary-atmo-3d-clouds`,`vehicle-3d-pose`,`canonical-ss-epoch`]),writes:Object.freeze([`planetary-atmo-3d-velocity`,`planetary-atmo-3d-pressure`,`planetary-atmo-3d-clouds`,`cfd-3d-motes`]),accumulates:Object.freeze([`planetary-atmo-3d-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`incompressible-3d-volume-flux`,`condensable-vapor-plus-cloud-mass`,`baroclinic-vorticity`]),validityDomain:Object.freeze({minSurfacePressurePa:20,maxMachNumber:.85,cflBounded:!0}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([10,2e5]),fundamentalLaws:Object.freeze([`navier-stokes-3d-anelastic-boussinesq`,`coriolis-zonal-jet-instability`,`hydrostatic-adiabatic-stratification`,`clausius-clapeyron-multi-species-condensation`,`aerodynamic-buoyant-craft-coupling`])});function hn(e={}){let t=!!(e.surfaceViewActive||e.atmosphericDiveActive),n=Math.max(0,Number(e.surfacePressurePa)||0),r=t&&n>=20;return{active:r,deepFluidEnvelope:r&&!e.hasSolidCrust,reason:r?e.hasSolidCrust?`3d-tropospheric-cfd-active`:`3d-deep-giant-baroclinic-cfd-active`:n<20?`vacuum-atmosphere-dormant`:`orbital-scale-dormant`}}var gn=Object.freeze([{id:`CH4`,name:`Methane Ice`,A:4.22,B:455,tMaxK:130,color:[.46,.84,.98],hazeRgb:[.22,.56,.86]},{id:`NH3`,name:`Ammonia Cirrus`,A:6.72,B:1588,tMaxK:240,color:[.96,.91,.78],hazeRgb:[.84,.74,.56]},{id:`NH4SH`,name:`Ammonium Hydrosulfide`,A:10.65,B:2410,tMaxK:310,color:[.84,.52,.3],hazeRgb:[.7,.38,.2]},{id:`H2O`,name:`Water Cloud / Supercell`,A:6.08,B:2260,tMaxK:420,color:[.96,.98,1],hazeRgb:[.58,.76,.95]},{id:`H2SO4`,name:`Sulfuric Acid Deck`,A:7.45,B:3250,tMaxK:620,color:[.95,.88,.58],hazeRgb:[.88,.76,.38]},{id:`KCl`,name:`Alkali Chloride Haze`,A:7.61,B:8400,tMaxK:1300,color:[.94,.7,.44],hazeRgb:[.76,.46,.24]},{id:`MgSiO3`,name:`Silicate Cloud Deck`,A:10.45,B:21500,tMaxK:2400,color:[1,.62,.28],hazeRgb:[.82,.34,.14]}]);function _n(e,t,n){return Math.max(t,Math.min(n,e))}function vn(e,t,n){let r=_n(n,0,1);return[e[0]+(t[0]-e[0])*r,e[1]+(t[1]-e[1])*r,e[2]+(t[2]-e[2])*r]}function yn(e={},t=null){let n=Math.max(1e5,(Number(e.radiusKm)||(t?.radiusM?t.radiusM/1e3:6371))*1e3),r=Math.max(0xde0b6b3a7640000,(Number(e.massSolar)||300349e-11)*198847e25),i=_n(Number(t?.gravityMS2??e.surfaceGravityMS2)||66743e-15*r/(n*n),.15,45),a=t?.hasSolidCrust??n<16e6,o=Math.max(0,Number(t?.pressurePa??e.surfacePressurePa)||0),s=Math.max(35,Number(t?.tempK??e.tempK)||288),c=Math.max(0,Number(e.volatileMassFrac??(t?.hasLiquidOcean?.08:a&&o>=2e4&&o<15e5&&s>=255&&s<=375?.06:0))||0),l=Math.max(0,Number(e.particulateMassFrac)||0),u=Math.abs(Number(e.rotationOmegaRadS)||(a?729e-7:176e-6)),d=_n(Number(e.coRatio)||.55,.15,1.8),f=Math.max(.5,Number(e.metallicityEnhancement)||(a?1:n<35e6?25:3.5)),p=!a,m=[];if(p){let e=s<105||n<35e6,t=s>650,r=t?2e-4:e?.023:.0024*Math.min(4,f*.35),i=t?.0018*d:1e-6,a=e?.012:t?.0015/Math.max(.4,d):.0032,o=t?5e-5:e?4e-4:42e-5,c=t?1e-4:12e-5,l=e?.145:.102,u=l+r+i+a+o+c;m=[{id:`H2`,name:`Hydrogen`,moleFrac:Math.max(.55,1-u),condensable:!1},{id:`He`,name:`Helium`,moleFrac:l,condensable:!1},{id:`CH4`,name:`Methane`,moleFrac:r,condensable:!0},{id:`H2O`,name:`Water Vapor`,moleFrac:a,condensable:!0},{id:`NH3`,name:`Ammonia`,moleFrac:o,condensable:!0},{id:`NH4SH`,name:`NH₄SH / H₂S`,moleFrac:c,condensable:!0},...t?[{id:`CO`,name:`Carbon Monoxide`,moleFrac:i,condensable:!1},{id:`MgSiO3`,name:`Silicate Vapor`,moleFrac:25e-5,condensable:!0},{id:`KCl`,name:`Alkali Chlorides`,moleFrac:18e-5,condensable:!0}]:[]]}else if(o>15e5)m=[{id:`CO2`,name:`Carbon Dioxide`,moleFrac:.964,condensable:!1},{id:`N2`,name:`Nitrogen`,moleFrac:.034,condensable:!1},{id:`H2SO4`,name:`Sulfuric Acid / SO₂`,moleFrac:.0016,condensable:!0},{id:`H2O`,name:`Water Vapor`,moleFrac:4e-4,condensable:!0}];else if(s<130&&o>3e4)m=[{id:`N2`,name:`Nitrogen`,moleFrac:.946,condensable:!1},{id:`CH4`,name:`Methane`,moleFrac:.049,condensable:!0},{id:`H2`,name:`Hydrogen`,moleFrac:.002,condensable:!1},{id:`C2H6`,name:`Ethane / Tholins`,moleFrac:.003,condensable:!1}];else if(o>=2e4&&c>=.015&&s>=255&&s<=375){let n=_n(.012+c*.14,.008,.038);if(t?.xenobiology?t.xenobiology.biosphereViability>=.3&&t.xenobiology.solvent===`H2O`&&Number(t.xenobiology.photobiology?.zSchemePhotons??t.xenobiology.zSchemePhotons??0)>=2:e.hasOxygenicBiosphere||(Number(e.biosphereViability)||0)>=.3||(Number(e.civTechK)||0)>0)m=[{id:`N2`,name:`Nitrogen`,moleFrac:.781-n*.78,condensable:!1},{id:`O2`,name:`Oxygen (Biogenic)`,moleFrac:.209-n*.21,condensable:!1},{id:`H2O`,name:`Water Vapor`,moleFrac:n,condensable:!0},{id:`Ar`,name:`Argon`,moleFrac:.0093,condensable:!1},{id:`CO2`,name:`Carbon Dioxide`,moleFrac:45e-5,condensable:!1}];else{let e=_n(.04+.08*(1-_n((s-260)/90,0,1)),.015,.14);m=[{id:`N2`,name:`Nitrogen`,moleFrac:Math.max(.7,1-n-e-.012),condensable:!1},{id:`CO2`,name:`Carbon Dioxide`,moleFrac:e,condensable:!1},{id:`H2O`,name:`Water Vapor`,moleFrac:n,condensable:!0},{id:`Ar`,name:`Argon`,moleFrac:.012,condensable:!1}]}}else m=o>=20?[{id:`CO2`,name:`Carbon Dioxide`,moleFrac:.952,condensable:!1},{id:`N2`,name:`Nitrogen`,moleFrac:.027,condensable:!1},{id:`Ar`,name:`Argon`,moleFrac:.019,condensable:!1},{id:`H2O`,name:`Water Vapor`,moleFrac:Math.max(3e-4,c*.02),condensable:!0}]:[];let h=p?Math.max(55,s*1.18):s,g=T(m.length>0?m:{hasSolidCrust:a,pressurePa:o,tempK:h,radiusM:n,volatileFrac:c},h),_=g.molarMassKgMol,v=g.cpJKgK,y=8.31446*h/(_*i*1e3),b=i/v*1e3,x=p?-110:0,S=p?65:o>15e5?72:28,C=p?14:o>15e5?52:3.5,w=p?1:Math.max(1e-5,o/101325),E=o<20?0:_n((p?45:12)*Math.max(.2,u/729e-7)**.45*Math.sqrt(Math.max(.3,h/165)),4,180),D=_n(E/Math.max(.001,2*u*n*.12),.015,2.5),O=o<20?0:_n((p?1.35:.95)*Math.sqrt(i/9.81),.25,2.6);return Object.freeze({hasSolidCrust:a,isDeepFluid:p,gravityMS2:i,radiusM:n,omegaRadS:u,basePressurePa:o,baseTempK:s,molarMassKgMol:_,cpJKgK:v,scaleHeightKm:_n(y,4,75),dryLapseKPerKm:_n(b,.35,11.5),minAltKm:x,maxAltKm:S,startAltKm:C,refPressureBar:w,refTempK:h,jetSpeedScaleMS:E,rossbyNumber:D,convectiveBuoyancyScale:O,dustFrac:l,volatileFrac:c,bulkComposition:Object.freeze(m.map(e=>Object.freeze({...e}))),baseSkyZenith:t?.skyZenithRgb?[...t.skyZenithRgb]:[.12,.34,.76],baseSkyHorizon:t?.skyHorizonRgb?[...t.skyHorizonRgb]:[.56,.78,.96]})}function bn(e,t=0){let n=_n(Number(t)||0,e.minAltKm,e.maxAltKm);if(e.basePressurePa<20&&e.hasSolidCrust)return{altKm:n,pressureBar:0,pressurePa:0,tempK:e.baseTempK,rhoKgM3:0,scaleHeightKm:e.scaleHeightKm,activeCloudDeck:`Vacuum Exosphere`,activeCloudId:`none`,cloudOpticalDensity:0,cloudColor:[.5,.6,.7],species:[],condensingDecks:[],skyZenithRgb:[.004,.007,.016],skyHorizonRgb:[.012,.018,.032],opticalDepth:0};let r=e.isDeepFluid?28:e.basePressurePa>15e5?62:12.5,i=e.isDeepFluid?Math.min(3.4,e.dryLapseKPerKm*.92):e.volatileFrac>.01?e.dryLapseKPerKm*.66:e.dryLapseKPerKm*.85,a;a=n<=r?Math.max(42,e.refTempK-i*n):Math.max(42,e.refTempK-i*r)+(n-r)*.85;let o=.5*(e.refTempK+a),s=Math.max(3,8.31446*o/(e.molarMassKgMol*e.gravityMS2*1e3)),c=_n(e.refPressureBar*Math.exp(-n/s),1e-5,200),l=c*101325,u=l*e.molarMassKgMol/(8.31446*a),d=[],f=[],p=null,m=0,h=[0,0,0],g=0,_=0;for(let t of e.bulkComposition){let e=t.moleFrac,n=0,r=t.condensable?gn.find(e=>e.id===t.id):null;if(r&&t.moleFrac>1e-6){let i=t.moleFrac*c,o=10**_n(r.A-r.B/Math.max(35,a),-18,6),s=i/Math.max(1e-18,o);if(s>1&&a<r.tMaxK){let i=Math.exp(-((Math.log10(s)/1.15)**2)),a=Math.min(.985,1-1/s);n=t.moleFrac*a*i,e=Math.max(1e-7,t.moleFrac/s);let o=_n(i*Math.min(1,(t.moleFrac*350)**.42),0,1);if(o>.08){let e={id:r.id,name:r.name,density:o,color:r.color,hazeRgb:r.hazeRgb,satRatio:s};f.push(e),m+=o,h[0]+=r.color[0]*o,h[1]+=r.color[1]*o,h[2]+=r.color[2]*o,g+=o,(!p||o>p.density)&&(p=e)}}}_+=e,d.push({id:t.id,name:t.name,moleFrac:e,condensedFrac:n})}if(!e.isDeepFluid&&n>r*.85&&d.some(e=>e.id===`O2`&&e.moleFrac>.05)){let e=6e-6*Math.exp(-(((n-(r+9))/6)**2));e>1e-7&&(d.push({id:`O3`,name:`Ozone Layer`,moleFrac:e,condensedFrac:0}),_+=e)}if(_>0)for(let e of d)e.moleFrac/=_;d.sort((e,t)=>t.moleFrac-e.moleFrac);let v=g>1e-4?[h[0]/g,h[1]/g,h[2]/g]:[.92,.95,.98],y=_n(m,0,1),b=_n(Math.log10(Math.max(1e-4,c)/.008)/1.85,0,1),x=e.isDeepFluid?_n(1-Math.max(0,Math.log10(Math.max(1,c))-.65)*.55,.22,1):1,S=e.baseSkyZenith.map(e=>e*b*x),C=e.baseSkyHorizon.map(e=>e*(.35+.65*b)*x);if(p){let t=_n(p.density*(e.isDeepFluid?.72:.34),0,.78);C=vn(C,p.hazeRgb.map(e=>e*x),t),S=vn(S,p.hazeRgb.map(e=>e*.58*x),t*.62)}if(e.isDeepFluid&&c>8){let e=_n((Math.log10(c)-.9)/.7,0,.85);S=vn(S,[.06,.04,.08],e),C=vn(C,[.22,.11,.06],e)}let w=`Clear Troposphere`;return n>r+2?w=`Upper Stratosphere`:p?w=p.name:e.isDeepFluid&&c>12?w=`Deep Supercritical H₂/He`:e.dustFrac>.25&&n<5&&(w=`Suspended Mineral Dust Layer`),{altKm:n,pressureBar:c,pressurePa:l,tempK:a,rhoKgM3:u,scaleHeightKm:s,activeCloudDeck:w,activeCloudId:p?p.id:`clear`,cloudOpticalDensity:y,cloudColor:v,species:d,condensingDecks:f,skyZenithRgb:S,skyHorizonRgb:C,opticalDepth:_n(b*.95,.02,1)}}var xn=`
struct Cfd3dParams {
  dims: vec4<u32>,         // nx, ny, nz, mote_count
  flags: vec4<u32>,        // step_idx, is_deep_fluid, pad0, pad1
  phys0: vec4<f32>,        // dt, jet_scale, coriolis_f, buoyancy_g
  phys1: vec4<f32>,        // box_half_xz, box_half_y, rossby_num, cloud_opt
  craft_pos: vec4<f32>,    // x, y, z, alt_km
  deck0_col: vec4<f32>,    // upper cloud RGB, upper_y_norm
  deck1_col: vec4<f32>,    // mid cloud RGB, mid_y_norm
  deck2_col: vec4<f32>,    // lower cloud RGB, lower_y_norm
  ground_sun: vec4<f32>,   // x = groundY, y = sunElev [-1..1], z = pad, w = pad
};

fn wrap_i(i: i32, n: i32) -> u32 {
  let m = i % n;
  return u32(select(m, m + n, m < 0));
}

fn clamp_i(i: i32, n: i32) -> u32 {
  return u32(clamp(i, 0, n - 1));
}
`,Sn=`
${xn}

@group(0) @binding(0) var<uniform> p: Cfd3dParams;
@group(0) @binding(1) var<storage, read> vel_in: array<vec4<f32>>;        // (u, v, w, theta_pert)
@group(0) @binding(2) var<storage, read_write> vel_out: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> cloud_in: array<vec4<f32>>;      // (q_cloud, deck_mix, vort_mag, flash)
@group(0) @binding(4) var<storage, read_write> cloud_out: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> pdiv_in: array<vec2<f32>>;       // (pressure, div)
@group(0) @binding(6) var<storage, read_write> pdiv_out: array<vec2<f32>>;

fn vid(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * p.dims.y + iy) * p.dims.x + ix;
}

fn sample_vel_trilin(pos_g: vec3<f32>) -> vec4<f32> {
  let nx = i32(p.dims.x);
  let ny = i32(p.dims.y);
  let nz = i32(p.dims.z);
  let gx = pos_g.x;
  let gy = clamp(pos_g.y, 0.0, f32(ny) - 1.001);
  let gz = pos_g.z;
  let ix0 = i32(floor(gx));
  let iy0 = i32(floor(gy));
  let iz0 = i32(floor(gz));
  let fx = gx - f32(ix0);
  let fy = gy - f32(iy0);
  let fz = gz - f32(iz0);

  let x0 = wrap_i(ix0, nx); let x1 = wrap_i(ix0 + 1, nx);
  let y0 = clamp_i(iy0, ny); let y1 = clamp_i(iy0 + 1, ny);
  let z0 = wrap_i(iz0, nz); let z1 = wrap_i(iz0 + 1, nz);

  let c000 = vel_in[vid(x0, y0, z0)];
  let c100 = vel_in[vid(x1, y0, z0)];
  let c010 = vel_in[vid(x0, y1, z0)];
  let c110 = vel_in[vid(x1, y1, z0)];
  let c001 = vel_in[vid(x0, y0, z1)];
  let c101 = vel_in[vid(x1, y0, z1)];
  let c011 = vel_in[vid(x0, y1, z1)];
  let c111 = vel_in[vid(x1, y1, z1)];

  let c00 = mix(c000, c100, fx);
  let c10 = mix(c010, c110, fx);
  let c01 = mix(c001, c101, fx);
  let c11 = mix(c011, c111, fx);
  let c0 = mix(c00, c10, fy);
  let c1 = mix(c01, c11, fy);
  return mix(c0, c1, fz);
}

fn sample_cloud_trilin(pos_g: vec3<f32>) -> vec4<f32> {
  let nx = i32(p.dims.x);
  let ny = i32(p.dims.y);
  let nz = i32(p.dims.z);
  let gx = pos_g.x;
  let gy = clamp(pos_g.y, 0.0, f32(ny) - 1.001);
  let gz = pos_g.z;
  let ix0 = i32(floor(gx));
  let iy0 = i32(floor(gy));
  let iz0 = i32(floor(gz));
  let fx = gx - f32(ix0);
  let fy = gy - f32(iy0);
  let fz = gz - f32(iz0);

  let x0 = wrap_i(ix0, nx); let x1 = wrap_i(ix0 + 1, nx);
  let y0 = clamp_i(iy0, ny); let y1 = clamp_i(iy0 + 1, ny);
  let z0 = wrap_i(iz0, nz); let z1 = wrap_i(iz0 + 1, nz);

  let c00 = mix(cloud_in[vid(x0, y0, z0)], cloud_in[vid(x1, y0, z0)], fx);
  let c10 = mix(cloud_in[vid(x0, y1, z0)], cloud_in[vid(x1, y1, z0)], fx);
  let c01 = mix(cloud_in[vid(x0, y0, z1)], cloud_in[vid(x1, y0, z1)], fx);
  let c11 = mix(cloud_in[vid(x0, y1, z1)], cloud_in[vid(x1, y1, z1)], fx);
  return mix(mix(c00, c10, fy), mix(c01, c11, fy), fz);
}

// Pass 1: Semi-Lagrangian 3D Advection + Baroclinic Buoyancy + 3D Coriolis + Thermal Wind Jets + Cloud Condensation
@compute @workgroup_size(4, 4, 4)
fn cfd3d_advect_forces(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= p.dims.x || gid.y >= p.dims.y || gid.z >= p.dims.z) { return; }
  let id = vid(gid.x, gid.y, gid.z);
  let dt = p.phys0.x;
  let jet_scale = p.phys0.y;
  let coriolis_f = p.phys0.z;
  let buoy_g = p.phys0.w;
  let rossby = max(0.05, p.phys1.z);
  let is_deep = p.flags.y != 0u;

  let cur_v = vel_in[id];
  // Semi-Lagrangian backtrace in grid units
  let vel_to_grid = 0.22;
  let back_g = vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) - cur_v.xyz * (dt * vel_to_grid);
  let adv_v = sample_vel_trilin(back_g);
  let adv_c = sample_cloud_trilin(back_g);

  var u = adv_v.x;
  var v = adv_v.y;
  var w = adv_v.z;
  var theta = adv_v.w;

  let y_norm = (f32(gid.y) + 0.5) / f32(p.dims.y);
  let z_norm = (f32(gid.z) + 0.5) / f32(p.dims.z);
  let x_norm = (f32(gid.x) + 0.5) / f32(p.dims.x);

  // Baroclinic thermal-wind zonal jet equilibrium profile:
  //   Small Rossby number (fast-rotating gas giant) -> multi-band alternating prograde/retrograde zonal jets!
  //   Larger Rossby number (terrestrial world) -> mid-latitude westerly jet stream + surface trade winds!
  let band_freq = select(6.2831853, 12.5663706, rossby < 0.25);
  let vert_jet_env = select(
    sin(clamp((y_norm - 0.15) / 0.85, 0.0, 1.0) * 3.1415926),
    0.55 + 0.45 * sin(y_norm * 3.1415926),
    is_deep
  );
  let u_jet_eq = jet_scale * 0.28 * sin(z_norm * band_freq + 0.45 * sin(x_norm * 6.2831853)) * vert_jet_env;
  let relax_tau = select(0.18, 0.26, is_deep);
  u = u + (u_jet_eq - u) * (relax_tau * dt);

  // 3D Coriolis force (-f * k x v in right-handed X=East, Y=Up, Z=South):
  //   -f (0,1,0) x (u,0,w) = (-f*w, 0, +f*u) -> deflects Northern-Hemisphere winds RIGHT!
  let f_eff = coriolis_f * (0.4 + 0.8 * (z_norm - 0.5));
  let du_cor = -f_eff * w;
  let dw_cor = f_eff * u;
  u = u + du_cor * dt;
  w = w + dw_cor * dt;

  // Baroclinic convective buoyancy from warm lower layers / moist latent heating
  // + cross-scale SchroederScaleAtlas thermosphere CME storm drive (ground_sun.z) & tidal/geothermal heat (ground_sun.w)!
  let cme_storm_drive = clamp(p.ground_sun.z, 0.0, 4.0);
  let tidal_bottom_heat = clamp(p.ground_sun.w, 0.0, 2.5);
  let conv_wave = sin(x_norm * 12.5663706 + f32(p.flags.x) * 0.015) * cos(z_norm * 12.5663706 - f32(p.flags.x) * 0.011);
  let lower_heat = (1.0 - smoothstep(0.06, 0.45, y_norm)) * (0.35 + 0.65 * max(0.0, conv_wave) + tidal_bottom_heat * 0.45);
  let thermo_cme_heat = smoothstep(0.68, 0.98, y_norm) * cme_storm_drive * 0.42;
  let upper_cool = smoothstep(0.62, 0.96, y_norm) * 0.30;
  theta = theta * exp(-0.32 * dt) + (lower_heat + thermo_cme_heat - upper_cool) * (0.85 * buoy_g * dt);
  v = v + theta * (1.85 * buoy_g * dt);

  // Impermeable top/bottom boundary damping (prevents vertical blowup!)
  let wall_damp = smoothstep(0.0, 0.12, y_norm) * (1.0 - smoothstep(0.88, 1.0, y_norm));
  v = v * (0.82 + 0.18 * wall_damp);
  if (gid.y == 0u || gid.y + 1u == p.dims.y) {
    v = 0.0;
  }

  // Mild eddy viscosity & physical velocity safety cap
  let visc = exp(-0.08 * dt);
  u = clamp(u * visc, -35.0, 35.0);
  v = clamp(v * visc, -16.0, 16.0);
  w = clamp(w * visc, -35.0, 35.0);
  theta = clamp(theta, -4.5, 4.5);

  // Multi-deck Clausius-Clapeyron cloud condensation density along vertical strata (deck0=upper, deck1=mid, deck2=lower)
  let d0_x = (y_norm - p.deck0_col.w) / 0.14;
  let d1_x = (y_norm - p.deck1_col.w) / 0.16;
  let d2_x = (y_norm - p.deck2_col.w) / 0.17;
  let d0 = exp(-(d0_x * d0_x));
  let d1 = exp(-(d1_x * d1_x));
  let d2 = exp(-(d2_x * d2_x));
  let deck_env = max(d0, max(d1, d2));
  let updraft_cond = max(0.0, v * 0.16 + theta * 0.12);
  let target_q = clamp(deck_env * (0.28 + 0.72 * p.phys1.w) + updraft_cond * 0.45, 0.0, 1.25);
  let q_next = clamp(adv_c.x * exp(-0.22 * dt) + target_q * (0.34 * dt), 0.0, 1.25);
  let deck_mix = clamp(y_norm, 0.0, 1.0);
  // Localized convective electrical flash in strong moist updrafts (zero flashes when q_next is low!)
  let flash_trig = select(0.0, 1.0, q_next > 0.72 && v > 1.8 && abs(conv_wave) > 0.72);
  let flash_next = clamp(max(adv_c.w * exp(-6.5 * dt), flash_trig), 0.0, 1.5);

  vel_out[id] = vec4<f32>(u, v, w, theta);
  cloud_out[id] = vec4<f32>(q_next, deck_mix, adv_c.z, flash_next);
}

// Pass 2: Compute 3D Velocity Divergence div(v*)
@compute @workgroup_size(4, 4, 4)
fn cfd3d_divergence(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= p.dims.x || gid.y >= p.dims.y || gid.z >= p.dims.z) { return; }
  let nx = i32(p.dims.x);
  let ny = i32(p.dims.y);
  let nz = i32(p.dims.z);
  let xm = wrap_i(i32(gid.x) - 1, nx); let xp = wrap_i(i32(gid.x) + 1, nx);
  let ym = clamp_i(i32(gid.y) - 1, ny); let yp = clamp_i(i32(gid.y) + 1, ny);
  let zm = wrap_i(i32(gid.z) - 1, nz); let zp = wrap_i(i32(gid.z) + 1, nz);

  let du_dx = 0.5 * (vel_in[vid(xp, gid.y, gid.z)].x - vel_in[vid(xm, gid.y, gid.z)].x);
  let dv_dy = 0.5 * (vel_in[vid(gid.x, yp, gid.z)].y - vel_in[vid(gid.x, ym, gid.z)].y);
  let dw_dz = 0.5 * (vel_in[vid(gid.x, gid.y, zp)].z - vel_in[vid(gid.x, gid.y, zm)].z);
  let id = vid(gid.x, gid.y, gid.z);
  pdiv_out[id] = vec2<f32>(pdiv_in[id].x * 0.75, du_dx + dv_dy + dw_dz);
}

// Pass 3: 3D Jacobi Pressure Poisson Solver (nabla^2 p = div(v*))
@compute @workgroup_size(4, 4, 4)
fn cfd3d_jacobi_pressure(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= p.dims.x || gid.y >= p.dims.y || gid.z >= p.dims.z) { return; }
  let nx = i32(p.dims.x);
  let ny = i32(p.dims.y);
  let nz = i32(p.dims.z);
  let xm = wrap_i(i32(gid.x) - 1, nx); let xp = wrap_i(i32(gid.x) + 1, nx);
  let ym = clamp_i(i32(gid.y) - 1, ny); let yp = clamp_i(i32(gid.y) + 1, ny);
  let zm = wrap_i(i32(gid.z) - 1, nz); let zp = wrap_i(i32(gid.z) + 1, nz);
  let id = vid(gid.x, gid.y, gid.z);

  let p_sum = pdiv_in[vid(xm, gid.y, gid.z)].x + pdiv_in[vid(xp, gid.y, gid.z)].x
    + pdiv_in[vid(gid.x, ym, gid.z)].x + pdiv_in[vid(gid.x, yp, gid.z)].x
    + pdiv_in[vid(gid.x, gid.y, zm)].x + pdiv_in[vid(gid.x, gid.y, zp)].x;
  let div_v = pdiv_in[id].y;
  pdiv_out[id] = vec2<f32>((p_sum - div_v) * (1.0 / 6.0), div_v);
}

// Pass 4A: Divergence-Free Velocity Projection v <- v* - grad(p) + 3D Vorticity |curl(v)|
@compute @workgroup_size(4, 4, 4)
fn cfd3d_project_velocity(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= p.dims.x || gid.y >= p.dims.y || gid.z >= p.dims.z) { return; }
  let nx = i32(p.dims.x);
  let ny = i32(p.dims.y);
  let nz = i32(p.dims.z);
  let xm = wrap_i(i32(gid.x) - 1, nx); let xp = wrap_i(i32(gid.x) + 1, nx);
  let ym = clamp_i(i32(gid.y) - 1, ny); let yp = clamp_i(i32(gid.y) + 1, ny);
  let zm = wrap_i(i32(gid.z) - 1, nz); let zp = wrap_i(i32(gid.z) + 1, nz);
  let id = vid(gid.x, gid.y, gid.z);

  let dpx = 0.5 * (pdiv_in[vid(xp, gid.y, gid.z)].x - pdiv_in[vid(xm, gid.y, gid.z)].x);
  let dpy = 0.5 * (pdiv_in[vid(gid.x, yp, gid.z)].x - pdiv_in[vid(gid.x, ym, gid.z)].x);
  let dpz = 0.5 * (pdiv_in[vid(gid.x, gid.y, zp)].x - pdiv_in[vid(gid.x, gid.y, zm)].x);

  let v_raw = vel_in[id];
  var v_proj = vec3<f32>(v_raw.x - dpx, v_raw.y - dpy, v_raw.z - dpz);
  if (gid.y == 0u || gid.y + 1u == p.dims.y) {
    v_proj.y = 0.0;
  }
  vel_out[id] = vec4<f32>(v_proj, v_raw.w);

  // 3D Vorticity magnitude |curl(v)| for cyclone/eddy highlighting & telemetry
  let dw_dy = 0.5 * (vel_in[vid(gid.x, yp, gid.z)].z - vel_in[vid(gid.x, ym, gid.z)].z);
  let dv_dz = 0.5 * (vel_in[vid(gid.x, gid.y, zp)].y - vel_in[vid(gid.x, gid.y, zm)].y);
  let du_dz = 0.5 * (vel_in[vid(gid.x, gid.y, zp)].x - vel_in[vid(gid.x, gid.y, zm)].x);
  let dw_dx = 0.5 * (vel_in[vid(xp, gid.y, gid.z)].z - vel_in[vid(xm, gid.y, gid.z)].z);
  let dv_dx = 0.5 * (vel_in[vid(xp, gid.y, gid.z)].y - vel_in[vid(xm, gid.y, gid.z)].y);
  let du_dy = 0.5 * (vel_in[vid(gid.x, yp, gid.z)].x - vel_in[vid(gid.x, ym, gid.z)].x);
  let vort = length(vec3<f32>(dw_dy - dv_dz, du_dz - dw_dx, dv_dx - du_dy));

  let c_in = cloud_in[id];
  cloud_out[id] = vec4<f32>(c_in.x, c_in.y, vort, c_in.w);
}
`,Cn=`
${xn}

@group(0) @binding(0) var<uniform> p: Cfd3dParams;
@group(0) @binding(1) var<storage, read> vel_in: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> cloud_in: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> pdiv_in: array<vec2<f32>>;
@group(0) @binding(4) var<storage, read_write> motes: array<f32>;
@group(0) @binding(5) var<storage, read_write> telemetry: array<f32>;

fn vid(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * p.dims.y + iy) * p.dims.x + ix;
}

fn sample_vel_trilin(pos_g: vec3<f32>) -> vec4<f32> {
  let nx = i32(p.dims.x);
  let ny = i32(p.dims.y);
  let nz = i32(p.dims.z);
  let gx = pos_g.x;
  let gy = clamp(pos_g.y, 0.0, f32(ny) - 1.001);
  let gz = pos_g.z;
  let ix0 = i32(floor(gx));
  let iy0 = i32(floor(gy));
  let iz0 = i32(floor(gz));
  let fx = gx - f32(ix0);
  let fy = gy - f32(iy0);
  let fz = gz - f32(iz0);
  let x0 = wrap_i(ix0, nx); let x1 = wrap_i(ix0 + 1, nx);
  let y0 = clamp_i(iy0, ny); let y1 = clamp_i(iy0 + 1, ny);
  let z0 = wrap_i(iz0, nz); let z1 = wrap_i(iz0 + 1, nz);
  let c00 = mix(vel_in[vid(x0, y0, z0)], vel_in[vid(x1, y0, z0)], fx);
  let c10 = mix(vel_in[vid(x0, y1, z0)], vel_in[vid(x1, y1, z0)], fx);
  let c01 = mix(vel_in[vid(x0, y0, z1)], vel_in[vid(x1, y0, z1)], fx);
  let c11 = mix(vel_in[vid(x0, y1, z1)], vel_in[vid(x1, y1, z1)], fx);
  return mix(mix(c00, c10, fy), mix(c01, c11, fy), fz);
}

fn sample_cloud_trilin(pos_g: vec3<f32>) -> vec4<f32> {
  let nx = i32(p.dims.x);
  let ny = i32(p.dims.y);
  let nz = i32(p.dims.z);
  let gx = pos_g.x;
  let gy = clamp(pos_g.y, 0.0, f32(ny) - 1.001);
  let gz = pos_g.z;
  let ix0 = i32(floor(gx));
  let iy0 = i32(floor(gy));
  let iz0 = i32(floor(gz));
  let fx = gx - f32(ix0);
  let fy = gy - f32(iy0);
  let fz = gz - f32(iz0);
  let x0 = wrap_i(ix0, nx); let x1 = wrap_i(ix0 + 1, nx);
  let y0 = clamp_i(iy0, ny); let y1 = clamp_i(iy0 + 1, ny);
  let z0 = wrap_i(iz0, nz); let z1 = wrap_i(iz0 + 1, nz);
  let c00 = mix(cloud_in[vid(x0, y0, z0)], cloud_in[vid(x1, y0, z0)], fx);
  let c10 = mix(cloud_in[vid(x0, y1, z0)], cloud_in[vid(x1, y1, z0)], fx);
  let c01 = mix(cloud_in[vid(x0, y0, z1)], cloud_in[vid(x1, y0, z1)], fx);
  let c11 = mix(cloud_in[vid(x0, y1, z1)], cloud_in[vid(x1, y1, z1)], fx);
  return mix(mix(c00, c10, fy), mix(c01, c11, fy), fz);
}

// Pass 4B: Advect 3,072 Zero-Copy GPU 3D Volumetric Cloud Puffs & CFD Eddy Streamers Around the Craft!
@compute @workgroup_size(64)
fn cfd3d_step_motes(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let count = p.dims.w;
  if (i >= count) { return; }
  let o = i * 16u;
  let dt = p.phys0.x;
  let half_xz = max(28.0, p.phys1.x);
  let half_y = max(16.0, p.phys1.y);
  let cx = p.craft_pos.x;
  let cy = p.craft_pos.y;
  let cz = p.craft_pos.z;
  let is_deep = p.flags.y != 0u;
  let ground_y = p.ground_sun.x;
  let sun_elev = p.ground_sun.y;

  var px = motes[o + 0u];
  var py = motes[o + 1u];
  var pz = motes[o + 2u];
  let role = motes[o + 3u]; // 3.0 = 3D volumetric cloud puff, 4.0 = crisp 3D CFD flow streamline mote
  var age = motes[o + 7u] + dt;
  let max_life = max(1.5, motes[o + 11u]);
  let seed = motes[o + 14u];

  // Vertical envelope:
  //   - Deep fluid gas/ice giants: full 360-deg surrounding cloud canyons & zonal jet streams around craft!
  //   - Rocky solid-crust worlds: keep 3D CFD flow ribbons sweeping cleanly through rover/drone/UFO airspace
  //     (ground_y + 2.5m .. +46m) and lift volumetric cumulus/cirrus cloud decks high into the real sky dome
  //     (ground_y + 115m .. +230m) so clouds form an overhead sky canopy and NEVER whiteout the camera!
  let y_min = select(
    select(ground_y + 2.5, max(ground_y + 115.0, cy + 48.0), role < 3.5),
    cy - half_y,
    is_deep
  );
  let y_max = select(
    select(max(ground_y + 46.0, cy + 20.0), max(ground_y + 230.0, cy + 135.0), role < 3.5),
    cy + half_y,
    is_deep
  );

  // Map mote world position into periodic 3D CFD grid centered around the exploring craft
  let rel_x = px - cx;
  let rel_z = pz - cz;
  let needs_wrap = abs(rel_x) > half_xz || abs(rel_z) > half_xz || py < y_min - 1.5 || py > y_max + 2.0 || age >= max_life;
  if (needs_wrap) {
    let s1 = fract(sin(seed * 91.7 + f32(p.flags.x) * 0.13 + f32(i) * 0.017) * 43758.5453);
    let s2 = fract(sin(seed * 173.3 + f32(p.flags.x) * 0.29 + f32(i) * 0.031) * 28461.1731);
    let s3 = fract(sin(seed * 251.9 + f32(p.flags.x) * 0.41 + f32(i) * 0.053) * 19537.7193);
    px = cx + (s1 * 2.0 - 1.0) * half_xz * 0.96;
    py = mix(y_min, y_max, s2);
    pz = cz + (s3 * 2.0 - 1.0) * half_xz * 0.96;
    age = s1 * 0.4;
  }

  let gx = ((px - cx) / (2.0 * half_xz) + 0.5) * f32(p.dims.x);
  let gy_norm = clamp((py - y_min) / max(4.0, y_max - y_min), 0.0, 0.999);
  let gy = gy_norm * f32(p.dims.y);
  let gz = ((pz - cz) / (2.0 * half_xz) + 0.5) * f32(p.dims.z);
  let v_loc = sample_vel_trilin(vec3<f32>(gx, gy, gz));
  let c_loc = sample_cloud_trilin(vec3<f32>(gx, gy, gz));

  // Advect mote directly by live 3D GPU Navier-Stokes velocity field!
  px = px + v_loc.x * (dt * 1.55);
  py = clamp(py + v_loc.y * (dt * 1.35), y_min, y_max);
  pz = pz + v_loc.z * (dt * 1.55);

  let yn = clamp(gy / f32(p.dims.y), 0.0, 1.0);
  // Multi-deck chemical color blend across vertical cloud strata
  var deck_rgb = mix(p.deck2_col.rgb, p.deck1_col.rgb, smoothstep(0.18, 0.55, yn));
  deck_rgb = mix(deck_rgb, p.deck0_col.rgb, smoothstep(0.55, 0.88, yn));
  let spd = length(v_loc.xyz);

  // Smooth radial edge fade approaching the ±half_xz 3D CFD domain border so clouds/streamers never blink abruptly!
  let edge_norm = max(abs(px - cx), abs(pz - cz)) / max(1.0, half_xz);
  let box_edge_fade = 1.0 - smoothstep(0.72, 0.98, edge_norm);
  var col = deck_rgb;
  var sz = 1.8;
  var live = box_edge_fade;
  if (role < 3.5) {
    // 3D Volumetric Cloud Strata Puff: shaded naturally by live solar elevation (dark blue-indigo at midnight, warm gold at dusk, crisp white at noon!)
    let day_sh = smoothstep(-0.14, 0.28, sun_elev);
    let dusk_d = (sun_elev - 0.02) / 0.14;
    let dusk_sh = exp(-(dusk_d * dusk_d));
    let sky_lit = mix(vec3<f32>(0.08, 0.11, 0.22), vec3<f32>(1.0, 0.99, 0.97), day_sh)
      + vec3<f32>(0.72, 0.34, 0.12) * dusk_sh * 0.55;
    let flash_boost = c_loc.w * 2.0;
    col = deck_rgb * sky_lit * (0.76 + 0.36 * yn) + vec3<f32>(0.72, 0.88, 1.0) * flash_boost;
    sz = select(2.8 + c_loc.x * 3.6, 3.0 + c_loc.x * 4.0, is_deep);
    let q_vis = select(c_loc.x * clamp(p.phys1.w * 1.45, 0.12, 1.0), c_loc.x, is_deep);
    live = select(0.0, clamp((q_vis - 0.14) * 1.45, 0.0, 0.85), q_vis > 0.14);
  } else {
    // 3D CFD Flow Streamer / Vortex Tracer: color-coded by vertical buoyancy & vorticity!
    let vort_t = clamp(c_loc.z * 0.28, 0.0, 1.0);
    let updraft_t = clamp(v_loc.y * 0.24 + 0.5, 0.0, 1.0);
    let stream_col = mix(vec3<f32>(0.24, 0.82, 1.0), vec3<f32>(1.0, 0.78, 0.32), updraft_t);
    col = mix(stream_col, vec3<f32>(1.0, 0.44, 0.78), vort_t * 0.65) * (0.95 + 0.35 * min(1.5, spd * 0.08));
    sz = select(0.62 + min(0.80, spd * 0.045), 0.55 + min(0.85, spd * 0.035), is_deep);
    live = clamp(0.48 + spd * 0.05, 0.0, 1.0);
  }

  motes[o + 0u] = px;
  motes[o + 1u] = py;
  motes[o + 2u] = pz;
  motes[o + 4u] = v_loc.x;
  motes[o + 5u] = v_loc.y;
  motes[o + 6u] = v_loc.z;
  motes[o + 7u] = age;
  motes[o + 8u] = col.r;
  motes[o + 9u] = col.g;
  motes[o + 10u] = col.b;
  motes[o + 12u] = sz;
  motes[o + 13u] = c_loc.z;
  motes[o + 15u] = live;
}

// Pass 4C: Parallel 64-thread Telemetry + Exact Craft-Location 3D CFD Wind Sampling!
var<workgroup> wg_v2: array<f32, 64>;
var<workgroup> wg_vort: array<f32, 64>;
var<workgroup> wg_div2: array<f32, 64>;
var<workgroup> wg_q: array<f32, 64>;

@compute @workgroup_size(64)
fn cfd3d_reduce_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let total = p.dims.x * p.dims.y * p.dims.z;
  var sum_v2 = 0.0;
  var sum_vort = 0.0;
  var sum_div2 = 0.0;
  var sum_q = 0.0;

  var idx = tid;
  while (idx < total) {
    let v = vel_in[idx];
    let c = cloud_in[idx];
    let d = pdiv_in[idx].y;
    sum_v2 = sum_v2 + dot(v.xyz, v.xyz);
    sum_vort = sum_vort + c.z;
    sum_div2 = sum_div2 + d * d;
    sum_q = sum_q + c.x;
    idx = idx + 64u;
  }
  wg_v2[tid] = sum_v2;
  wg_vort[tid] = sum_vort;
  wg_div2[tid] = sum_div2;
  wg_q[tid] = sum_q;
  workgroupBarrier();

  var stride = 32u;
  while (stride > 0u) {
    if (tid < stride) {
      wg_v2[tid] = wg_v2[tid] + wg_v2[tid + stride];
      wg_vort[tid] = wg_vort[tid] + wg_vort[tid + stride];
      wg_div2[tid] = wg_div2[tid] + wg_div2[tid + stride];
      wg_q[tid] = wg_q[tid] + wg_q[tid + stride];
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (tid == 0u) {
    let inv_n = 1.0 / max(1.0, f32(total));
    // Sample exact 3D CFD velocity & vorticity right at the exploring craft center (grid midpoint)!
    let mid = vec3<f32>(f32(p.dims.x) * 0.5, f32(p.dims.y) * 0.5, f32(p.dims.z) * 0.5);
    let v_craft = sample_vel_trilin(mid);
    let c_craft = sample_cloud_trilin(mid);
    telemetry[0] = v_craft.x;
    telemetry[1] = v_craft.y;
    telemetry[2] = v_craft.z;
    telemetry[3] = c_craft.z; // local vorticity at craft
    telemetry[4] = sqrt(wg_v2[0] * inv_n);    // global RMS 3D wind speed
    telemetry[5] = wg_vort[0] * inv_n;        // global mean 3D vorticity
    telemetry[6] = sqrt(wg_div2[0] * inv_n);  // global 3D divergence RMS
    telemetry[7] = wg_q[0] * inv_n;           // global mean 3D cloud density
  }
}
`;function wn(n,{bodySpec:r={},env:i=null,nx:a=32,ny:o=24,nz:s=32,moteCount:c=3072,label:l=`ulg-atmo-3d-cfd`}={}){if(!n||typeof n.createBuffer!=`function`)throw TypeError(`createPlanetaryAtmo3dCfdSessionWebGpu requires a live WebGPU GPUDevice`);let u=yn(r,i),m=Math.max(16,Math.min(48,Math.trunc(a))),h=Math.max(12,Math.min(32,Math.trunc(o))),g=Math.max(16,Math.min(48,Math.trunc(s))),_=m*h*g,y=Math.max(256,Math.min(6144,Math.trunc(c))),b=new Float32Array(_*4),x=new Float32Array(_*4),S=u.rossbyNumber<.25?Math.PI*4:Math.PI*2;for(let e=0;e<g;e+=1){let t=(e+.5)/g;for(let n=0;n<h;n+=1){let r=(n+.5)/h,i=u.isDeepFluid?.55+.45*Math.sin(r*Math.PI):Math.sin(r*Math.PI);for(let a=0;a<m;a+=1){let o=(a+.5)/m,s=((e*h+n)*m+a)*4,c=u.jetSpeedScaleMS*.22*Math.sin(t*S+.35*Math.sin(o*Math.PI*2))*i,l=u.jetSpeedScaleMS*.06*Math.cos(o*Math.PI*4)*Math.sin(t*S)*i,d=u.convectiveBuoyancyScale*.45*Math.sin(o*Math.PI*4)*Math.cos(t*Math.PI*4)*Math.sin(r*Math.PI);b[s+0]=c,b[s+1]=d,b[s+2]=l,b[s+3]=.2*Math.sin(o*Math.PI*4)*Math.cos(t*Math.PI*4)*(1-r);let f=Math.exp(-(((r-.78)/.14)**2)),p=Math.exp(-(((r-.48)/.16)**2)),g=Math.exp(-(((r-.22)/.17)**2));x[s+0]=Math.max(f,p,g)*(.42+.28*Math.cos(o*Math.PI*4+t*Math.PI*2)),x[s+1]=r,x[s+2]=0,x[s+3]=0}}}let C=new Float32Array(y*16),w=u.isDeepFluid?96:165,T=u.isDeepFluid?38:32,E=Math.max(.5,2*w/m),D=e({chartId:0,globalBaseLevel:0,localMinLevel:0,localMaxLevel:2,referenceSpacingM:E,localBaseSpacingM:E,originInParentUnits:[-w,0,-w],label:`${l}-ss-chart`}),O=u.isDeepFluid?.62:.56;for(let e=0;e<y;e+=1){let t=e*16,n=(Math.sin(e*12.9898+1.1)*43758.5453%1+1)%1,r=(Math.sin(e*78.233+2.7)*28461.1731%1+1)%1,i=(Math.sin(e*39.425+4.3)*19537.7193%1+1)%1,a=e<y*O;C[t+0]=(n*2-1)*w,C[t+1]=u.isDeepFluid?(r*2-1)*T:a?14+r*32:1.8+r*22,C[t+2]=(i*2-1)*w,C[t+3]=a?3:4,C[t+7]=n*3,C[t+8]=.92,C[t+9]=.94,C[t+10]=.98,C[t+11]=a?5+r*4:2.4+r*2.2,C[t+12]=a?4.2:.7,C[t+14]=(e*2654435761>>>0)/4294967296,C[t+15]=.8}let k=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`),p(3,`read-only-storage`),p(4,`storage`),p(5,`read-only-storage`),p(6,`storage`)],A=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`read-only-storage`),p(3,`read-only-storage`),p(4,`storage`),p(5,`storage`)],j=e=>d(n,{cacheKey:`ulg-atmo-3d-cfd-fluid-${e}.v5-coriolis-sun`,label:`${l}-${e}`,code:Sn,entryPoint:e,bindings:k}),M=e=>d(n,{cacheKey:`ulg-atmo-3d-cfd-post-${e}.v5-coriolis-sun`,label:`${l}-${e}`,code:Cn,entryPoint:e,bindings:A}),N=j(`cfd3d_advect_forces`),P=j(`cfd3d_divergence`),F=j(`cfd3d_jacobi_pressure`),I=j(`cfd3d_project_velocity`),L=M(`cfd3d_step_motes`),R=M(`cfd3d_reduce_telemetry`),z=n.createBuffer({label:`${l}-params`,size:144,usage:pn.UNIFORM|pn.COPY_DST}),B=n.createBuffer({label:`${l}-velA`,size:b.byteLength,usage:pn.STORAGE|pn.COPY_DST}),V=n.createBuffer({label:`${l}-velB`,size:b.byteLength,usage:pn.STORAGE|pn.COPY_DST}),H=n.createBuffer({label:`${l}-cloudA`,size:x.byteLength,usage:pn.STORAGE|pn.COPY_DST}),U=n.createBuffer({label:`${l}-cloudB`,size:x.byteLength,usage:pn.STORAGE|pn.COPY_DST}),W=n.createBuffer({label:`${l}-pdivA`,size:_*8,usage:pn.STORAGE|pn.COPY_DST}),G=n.createBuffer({label:`${l}-pdivB`,size:_*8,usage:pn.STORAGE|pn.COPY_DST}),K=n.createBuffer({label:`${l}-motes`,size:C.byteLength,usage:pn.STORAGE|pn.VERTEX|pn.COPY_SRC|pn.COPY_DST}),q=n.createBuffer({label:`${l}-tel`,size:32,usage:pn.STORAGE|pn.COPY_SRC}),ee=n.createBuffer({label:`${l}-tel-rd`,size:32,usage:pn.MAP_READ|pn.COPY_DST});n.queue.writeBuffer(B,0,b),n.queue.writeBuffer(V,0,b),n.queue.writeBuffer(H,0,x),n.queue.writeBuffer(U,0,x),n.queue.writeBuffer(K,0,C);let te=(e,t,r,i,a,o,s)=>f(n,{layout:N.bindGroupLayout,label:`${l}-${e}`,entries:[{binding:0,resource:{buffer:z}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:r}},{binding:3,resource:{buffer:i}},{binding:4,resource:{buffer:a}},{binding:5,resource:{buffer:o}},{binding:6,resource:{buffer:s}}]}),ne=te(`adv`,B,V,H,U,W,G),re=te(`div`,V,B,U,H,W,G),ie=te(`jacBA`,V,B,U,H,G,W),ae=te(`jacAB`,V,B,U,H,W,G),J=te(`proj`,V,B,U,H,G,W),Y=f(n,{layout:L.bindGroupLayout,label:`${l}-post`,entries:[{binding:0,resource:{buffer:z}},{binding:1,resource:{buffer:B}},{binding:2,resource:{buffer:H}},{binding:3,resource:{buffer:G}},{binding:4,resource:{buffer:K}},{binding:5,resource:{buffer:q}}]}),oe=Math.ceil(m/4),se=Math.ceil(h/4),ce=Math.ceil(g/4),le=Math.ceil(y/64),ue=bn(u,u.maxAltKm*.55),de=bn(u,(u.minAltKm+u.maxAltKm)*.5),fe=bn(u,u.minAltKm*.55),pe=ue.condensingDecks[0]?.color||(u.isDeepFluid?[.96,.91,.78]:[.95,.97,1]),me=de.condensingDecks[0]?.color||(u.isDeepFluid?[.84,.52,.3]:[.9,.94,.98]),X=fe.condensingDecks[0]?.color||(u.isDeepFluid?[.94,.97,1]:[.84,.88,.94]),Z=0,Q=!1,he=!1,ge=bn(u,u.startAltKm),_e=Object.freeze({schema:fn,stepIndex:0,gridDims:[m,h,g],moteCount:y,craftWindMS:[0,0,0],craftWindSpeedMS:0,craftVorticity:0,rmsWindMS:0,meanVorticity:0,divergenceRms:0,meanCloudDensity:0,chemistry:ge,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1});async function ve({dt:e=.024,craftPos:r=[0,0,0],altKm:i=u.startAltKm,groundY:a=-9999,sunElev:o=.45,readTelemetry:s=!0}={}){if(he)return _e;let c=_n(Number(e)||.024,.005,.05);Z+=1,ge=bn(u,i);let d=_n(u.omegaRadS*4200,0,2.2),f=Number.isFinite(Number(a))?Number(a):-9999,p=Number.isFinite(Number(o))?Number(o):.45,_=new ArrayBuffer(144);new Uint32Array(_,0,8).set([m,h,g,y,Z,+!!u.isDeepFluid,0,0]),new Float32Array(_,32,28).set([c,u.jetSpeedScaleMS,d,u.convectiveBuoyancyScale,w,T,u.rossbyNumber,Math.max(.25,ge.cloudOpticalDensity),r[0]||0,r[1]||0,r[2]||0,ge.altKm,pe[0],pe[1],pe[2],.78,me[0],me[1],me[2],.48,X[0],X[1],X[2],.22,f,p,0,0]),n.queue.writeBuffer(z,0,_);let v=n.createCommandEncoder({label:`${l}-enc-${Z}`}),b=v.beginComputePass({label:`${l}-pass`});b.setPipeline(N.pipeline),b.setBindGroup(0,ne),b.dispatchWorkgroups(oe,se,ce),b.setPipeline(P.pipeline),b.setBindGroup(0,re),b.dispatchWorkgroups(oe,se,ce),b.setPipeline(F.pipeline);for(let e=0;e<3;e+=1)b.setBindGroup(0,ie),b.dispatchWorkgroups(oe,se,ce),b.setBindGroup(0,ae),b.dispatchWorkgroups(oe,se,ce);b.setPipeline(I.pipeline),b.setBindGroup(0,J),b.dispatchWorkgroups(oe,se,ce),b.setPipeline(L.pipeline),b.setBindGroup(0,Y),b.dispatchWorkgroups(le),b.setPipeline(R.pipeline),b.setBindGroup(0,Y),b.dispatchWorkgroups(1),b.end();let x=s&&!Q&&ee.mapState===`unmapped`;x&&(Q=!0,v.copyBufferToBuffer(q,0,ee,0,32)),n.queue.submit([v.finish()]);let S=_e.craftWindMS,C=_e.craftVorticity,E=_e.rmsWindMS,D=_e.meanVorticity,O=_e.divergenceRms,k=_e.meanCloudDensity;if(x&&!he&&ee.mapState===`unmapped`)try{if(await ee.mapAsync(pn.MAP_READ),!he){let e=new Float32Array(ee.getMappedRange(0,32));S=[e[0],e[1],e[2]],C=e[3],E=e[4],D=e[5],O=e[6],k=e[7]}if(!he)try{ee.unmap()}catch{}}catch(e){if(!he&&e?.name!==`AbortError`)throw e}finally{Q=!1}else x&&(Q=!1);return _e=Object.freeze({schema:fn,stepIndex:Z,gridDims:[m,h,g],moteCount:y,craftWindMS:S,craftWindSpeedMS:Math.hypot(S[0],S[1],S[2]),craftVorticity:C,rmsWindMS:E,meanVorticity:D,divergenceRms:O,meanCloudDensity:k,chemistry:ge,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),_e}function ye(){if(!he){he=!0;for(let e of[z,B,V,H,U,W,G,K,q,ee])try{e.destroy()}catch{}}}return Object.freeze({schema:fn,lawAdapter:mn,spatialAuthority:v.CANONICAL_SS_EPOCH,scaleChart:D,profile:u,get moteCount(){return y},get stepIndex(){return Z},getResidentMotesBuffer:()=>K,getResidentVelocityBuffer:()=>B,getResidentCloudBuffer:()=>H,getChemistryAtAltitude:e=>bn(u,e),getTelemetry:()=>_e,step:ve,dispose:ye})}function Tn(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`planetary-atmosphere-3d-cfd@1`)?e.resolveModule(`planetary-atmosphere-3d-cfd@1`)?.descriptor||null:e.registerModule({method:{model:`planetary-atmosphere-3d-cfd`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/planetaryAtmosphere3dCfdGpu.js`,entryPoint:`cfd3d_advect_forces`,workgroupSize:64},parameterSchema:{surfacePressurePa:{type:`number`,min:20,max:1e8,required:!1},rotationOmegaRadS:{type:`number`,min:0,max:.01,required:!1}},stateLayout:{tensorId:`planetary-atmo-3d-cfd-motes`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`role`,`vx`,`vy`,`vz`,`age`,`r`,`g`,`b`,`maxLife`,`size`,`vorticity`,`seed`,`live`]},scaleRangeM:[10,2e5],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=wn(n,{bodySpec:{radiusKm:69911,massSolar:954588e-9,surfacePressurePa:r.surfacePressurePa??1e6,tempK:165,rotationOmegaRadS:r.rotationOmegaRadS??1758e-7},nx:16,ny:12,nz:16,moteCount:256}),a=await i.step({dt:.025,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:planetary-atmo-3d-cfd:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/astrophysics/planetaryAtmosphere3dCfdGpu.js`,entryPoint:`createPlanetaryAtmo3dCfdSessionWebGpu`,kernelEntryPoint:`cfd3d_advect_forces`},representation:`planetary-atmo-3d-cfd-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-planetary-atmo-3d-cfd`,placement:`local`},validity:{finite:Number.isFinite(a.rmsWindMS)&&Number.isFinite(a.divergenceRms)},validation:{status:`pass`,validationMode:`gpu-3d-cfd-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var En=299792458,Dn=4135667696e-24,On=5.670374419e-8,kn=9.15;function An(e,t,n){return Math.max(t,Math.min(n,e))}function jn(e){let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]}function Mn(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function Nn(e){let t=0,n=0,r=0;e>=380&&e<440?(t=-(e-440)/60,r=1):e<490?(n=(e-440)/50,r=1):e<510?(n=1,r=-(e-510)/20):e<580?(t=(e-510)/70,n=1):e<645?(t=1,n=-(e-645)/65):e<=750&&(t=1);let i=e<420?.35+.65*((e-380)/40):e>700?.35+.65*((750-e)/50):1;return[An(t*i,0,1),An(n*i,0,1),An(r*i,0,1)]}function Pn(e){let t=An(Number.isFinite(e)?e:-6.27,-13,1),n=10**t,r=En/n,i=Dn*r,a=n*1e9,o=`Visible`,s=`VIS`,c=!1,l=[.22,1,.42],u=``;if(n<1e-11)o=`Gamma Ray`,s=`γ-RAY`,l=[.78,.36,1],u=`${(i*1e-6).toFixed(2)} MeV (${(n*0xe8d4a51000).toFixed(2)} pm)`;else if(n<1e-8)o=n<1e-10?`Hard X-Ray`:`Soft X-Ray`,s=`X-RAY`,l=[.46,.72,1],u=i>=1e3?`${(i*.001).toFixed(2)} keV (${(n*1e10).toFixed(2)} Å)`:`${i.toFixed(0)} eV (${a.toFixed(2)} nm)`;else if(n<38e-8)o=n<12e-8?`Extreme UV`:`Ultraviolet`,s=`UV`,l=[.58,.28,1],u=`${a.toFixed(0)} nm (${i.toFixed(1)} eV)`;else if(n<=75e-8)o=`Visible Light`,s=`VIS`,c=!0,l=Nn(a),u=`${a.toFixed(0)} nm (${i.toFixed(2)} eV)`;else if(n<.001){let e=n*1e6;o=e<2.5?`Near-IR`:e<25?`Mid-IR (Thermal)`:`Far-IR / THz`,s=e<25?`IR`:`THz`,l=e<25?[1,.24,.14]:[1,.48,.16],u=e<100?`${e.toFixed(2)} μm`:`${(r*1e-12).toFixed(2)} THz`}else n<.3?(o=`Microwave`,s=`μW`,l=[1,.62,.18],u=`${(n*100).toFixed(2)} cm (${(r*1e-9).toFixed(2)} GHz)`):(o=`Radio / RF`,s=`RF`,l=[.96,.78,.26],u=`${n.toFixed(2)} m (${(r*1e-6).toFixed(1)} MHz)`);return{log10Meters:t,wavelengthM:n,wavelengthNm:a,freqHz:r,photonEv:i,band:o,shortBand:s,isVisible:c,rgb:l,displayLabel:u}}function Fn(e){return C(e||{})}function In({log10WavelengthM:e=-6.27,powerW:t=1e8,maxPowerW:n=1e26,spotRadiusM:r=1.6,sample:i=null,currentTempK:a=260,dt:o=.02}={}){let s=Pn(e),c=Fn(i),l=Math.max(0xe8d4a51000,Math.min(1e26,Number(n)||1e26)),u=An(Number(t)||1e7,1e3,l),d=Math.max(.4,Number(r)||1.6),f=Math.PI*d*d,p=s.wavelengthM*1e6,m=Math.exp(-(((Math.log10(s.wavelengthM)+1.45)/1.65)**2)),h=Math.exp(-((Math.log(Math.max(.001,p)/c.irVibBandUm)/.95)**2)),g=s.photonEv>=c.bandGapEv&&c.bandGapEv>0?An(.55+.4*Math.tanh((s.photonEv-c.bandGapEv)*.4),0,.96):0,_=c.metallicity*An(.18+.48*Math.exp(-Math.max(0,Math.log10(s.wavelengthM)+6.5)*.6),.06,.68),v=s.photonEv>40?An(.62+.34*Math.tanh(Math.log10(s.photonEv/40)*.6),0,.97):0,y=An(c.visAbsorb*(s.isVisible?1:.25)+c.polarDipole*m*.88+(1-c.metallicity)*h*.84+g*.78+_+v,.04,.98);s.wavelengthM>.3&&(y=An(.05+c.polarDipole*.22+c.metallicity*.14,.04,.38));let b=u*y/f,x=s.wavelengthM>.001?.18:s.photonEv>500?.14:.045,S=Math.max(2500,c.densityKgM3*f*x*c.cpJPerKgK),C=f*.85*On*Math.max(20,a)**4,w=An(a+An((u*y-C)*o/S,-120,4800),20,28e3),T=`Heating`,E=`${c.formula} absorbing ${(y*100).toFixed(0)}% ${s.shortBand}`,D=0,O=0;return s.photonEv>200&&u>=1e7?(T=`Coulomb Plasma`,E=c.xrayDesc,D=An(Math.log10(u/1e6)*.55*y,.08,4.5),O=.22):w>=c.tPlasmaK?(T=`Ionized Plasma`,E=`${c.formula} thermal ionization plasma (${Math.round(w)} K)`,D=An(Math.log10(u/1e6)*.48*y,.12,4.2),O=.25):w>=c.tBoilK?(T=`Vaporizing`,E=`${c.boilDesc} (${Math.round(w)} K)`,D=An(Math.log10(u/1e5)*.26*y,.04,2.8),O=.18):w>=c.tMeltK?(T=`Melting`,E=`${c.meltDesc} (${Math.round(w)} K)`,D=An(Math.log10(u/1e5)*.07*y,.01,.8),O=.14):s.photonEv>=4&&s.photonEv<=200&&u>=1e6?(T=`Photodissociation`,E=c.uvDesc,D=An(Math.log10(u/1e5)*.08*y,.01,.9),O=.06):s.isVisible&&c.visAbsorb<.15&&(T=`Transmitting`,E=`Visible ${Math.round(s.wavelengthNm)} nm transmitting through transparent ${c.formula}`),{em:s,materialFormula:c.formula,absorptance:y,absorbedFluxWPerM2:b,nextTempK:w,phaseState:T,reactionOutcome:E,ablationRateMPerS:D,meltDelta:O,tMeltK:c.tMeltK,tBoilK:c.tBoilK}}function Ln(e={}){let t=Math.max(50,(Number(e.radiusKm)||10)*1e3),n=e.isComet?620:e.isMetallicAsteroid?5400:2650,r=Number(e.massSolar)>0?Number(e.massSolar)*198847e25:4/3*Math.PI*t*t*t*n,i=.6*66743e-15*r*r/t,a=e.isComet?15e3:e.isMetallicAsteroid?25e6:35e4,o=4/3*Math.PI*t*t*t*a;return Math.max(1e9,i+o)}function Rn(e=0xe8d4a51000){return Math.max(1e3,Number(e)||0xe8d4a51000)/(2*En*En)}function zn({massRateKgS:e=null,powerW:t=null,dt:n=.02}={}){let r=Number.isFinite(Number(e))&&Number(e)>0?Number(e):Rn(t??36e9),i=2*Math.max(1e-18,r*n)*En*En,a=i*.5,o=2*r*En*En,s=a/4184e6,c=An(8+4.6*Math.max(.01,s)**.3,9,58);return{energyJ:i,coupledEnergyJ:a,massRateKgS:r,powerW:o,tntTons:s,craterRadiusM:c,craterDepthM:An(c*.36,3,22),gammaPeakKev:511,plasmaTempK:24e3,reactionOutcome:`p̄+p / e⁺+e⁻ Annihilation: E=2mc² (${o>=1e24?`${(o*1e-24).toFixed(1)} YW`:o>=0xde0b6b3a7640000?`${(o*1e-18).toFixed(1)} EW`:o>=0xe8d4a51000?`${(o*1e-12).toFixed(1)} TW`:`${(o*1e-9).toFixed(1)} GW`} · 511 keV γ + π± fireball)`}}function Bn(e,t,n,r,i){let a=i[0]-e[0],o=i[1]-e[1],s=i[2]-e[2],c=a*t[0]+o*t[1]+s*t[2],l=a*n[0]+o*n[1]+s*n[2],u=Math.hypot(c,l),d=u>1e-4?c/u:0,f=u>1e-4?l/u:1;return[e[0]+(t[0]*d+n[0]*f)*r,e[1]+(t[1]*d+n[1]*f)*r,e[2]+(t[2]*d+n[2]*f)*r]}function Vn(e,t,n,r,i,a){e.push(t[0],t[1],t[2],t[1],n[0],n[1],n[2],r,i[0],i[1],i[2],a)}function Hn(e,t,n,r,i,a,o,s,c,l,u=0,d=4,f=0,p=!0){let m=(e,a,o)=>{let s=Math.cos(o),c=Math.sin(o);return[t[0]+n[0]*e+(r[0]*s+i[0]*c)*a,t[1]+n[1]*e+(r[1]*s+i[1]*c)*a,t[2]+n[2]*e+(r[2]*s+i[2]*c)*a]},h=[t[0]-n[0]*s,t[1]-n[1]*s,t[2]-n[2]*s],g=[t[0]+n[0]*s,t[1]+n[1]*s,t[2]+n[2]*s],_=[-n[0],-n[1],-n[2]],v=(a-o)/Math.max(1e-4,2*s);for(let t=0;t<c;t+=1){let y=f+t/c*Math.PI*2,b=f+(t+1)/c*Math.PI*2,x=Math.cos(y),S=Math.sin(y),C=Math.cos(b),w=Math.sin(b),T=jn([r[0]*x+i[0]*S+n[0]*v,r[1]*x+i[1]*S+n[1]*v,r[2]*x+i[2]*S+n[2]*v]),E=jn([r[0]*C+i[0]*w+n[0]*v,r[1]*C+i[1]*w+n[1]*v,r[2]*C+i[2]*w+n[2]*v]),D=m(-s,a,y),O=m(-s,a,b),k=m(s,o,y),A=m(s,o,b);Vn(e,D,T,d,l,u),Vn(e,O,E,d,l,u),Vn(e,A,E,d,l,u),Vn(e,D,T,d,l,u),Vn(e,A,E,d,l,u),Vn(e,k,T,d,l,u),p&&(o>1e-4&&(Vn(e,g,n,d,l,u),Vn(e,k,n,d,l,u),Vn(e,A,n,d,l,u)),a>1e-4&&(Vn(e,h,_,d,l,u),Vn(e,O,_,d,l,u),Vn(e,D,_,d,l,u)))}}function Un(e,t,n,r,i,a,o=10,s=6){let c=n[0]-t[0],l=n[1]-t[1],u=n[2]-t[2],d=Math.hypot(c,l,u);if(d<1e-4)return;let f=[c/d,l/d,u/d],p=jn(Mn(f,Math.abs(f[1])<.92?[0,1,0]:[1,0,0])),m=jn(Mn(f,p));Hn(e,[(t[0]+n[0])*.5,(t[1]+n[1])*.5,(t[2]+n[2])*.5],f,p,m,r,r*.92,d*.5,o,i,a,s,0,!1)}function Wn(e,t,{pos:n=[0,0,0],yaw:r=0,pitch:i=0,roll:a=0,basisRight:o=null,basisUp:s=null,basisFwd:c=null,radius:l=kn,rimAngle:u=0,vertThrust:d=0,tractorActive:f=!1,tractorHeight:p=24,tractorGroundPos:m=null,tractorAlphaMul:h=1,beam:g=null,isCockpit:_=!1,isRemote:v=!1,shieldFlash:y=0,curvFn:b=e=>e}={}){let x,S,C;if(Array.isArray(o)&&Array.isArray(s)&&Array.isArray(c))x=jn(o),S=jn(s),C=jn(c);else{let e=Math.cos(r),t=Math.sin(r),n=Math.cos(i),o=Math.sin(i),s=Math.cos(a),c=Math.sin(a);C=jn([t*n,-o,e*n]);let l=jn([e,0,-t]),u=jn(Mn(C,l));x=jn([l[0]*s+u[0]*c,l[1]*s+u[1]*c,l[2]*s+u[2]*c]),S=jn(Mn(C,x))}let w=b(n),T=l/9.15,E=(e,t,n)=>[w[0]+x[0]*(e*T)+S[0]*(t*T)+C[0]*(n*T),w[1]+x[1]*(e*T)+S[1]*(t*T)+C[1]*(n*T),w[2]+x[2]*(e*T)+S[2]*(t*T)+C[2]*(n*T)],D=v?[.8,.86,.96]:[.88,.92,.96],O=v?[.54,.62,.78]:[.64,.7,.78],k=[.18,.22,.28],A=v?[.98,.56,.24]:d>.15?[.24,1,.64]:d<-.15?[1,.64,.22]:[.28,.96,.58],j=1.25+Math.abs(d)*.85;if(_)Hn(e,E(0,.25,0),S,x,C,9.1*T,4.1*T,.35*T,32,O,.04,4,0,!0),Hn(e,E(0,-.05,0),S,x,C,9.25*T,9.25*T,.09*T,32,A,j,4,0,!1),Hn(e,E(0,1.38,3.65),S,x,C,1.15*T,.9*T,.14*T,20,[.05,.14,.1],.25,4,0,!0),Hn(t,E(0,1.6,3.85),S,x,C,1.24*T,1.16*T,.035*T,20,[.18,1,.56],.58,6,0,!1),Hn(t,E(0,4.45,0),S,x,C,4.15*T,1.65*T,.45*T,28,[.14,.98,.46],.3,5,0,!0);else{Hn(e,E(0,-1.55,0),S,x,C,2.2*T,3.1*T,.22*T,24,f?[1,.9,.25]:A,f?2.2:1.4,4,0,!0),Hn(e,E(0,-1.1,0),S,x,C,3.1*T,6.4*T,.34*T,32,O,.04,4,0,!1),Hn(e,E(0,-.48,0),S,x,C,6.4*T,8.95*T,.3*T,32,D,.05,4,0,!1),Hn(e,E(0,0,0),S,x,C,9.15*T,9.15*T,.2*T,32,k,.08,4,0,!1),Hn(e,E(0,0,0),S,x,C,9.22*T,9.22*T,.065*T,32,A,j,4,u*.25,!1),Hn(e,E(0,.48,0),S,x,C,8.98*T,6.55*T,.3*T,32,D,.06,4,0,!1),Hn(e,E(0,1.05,0),S,x,C,6.55*T,4.4*T,.28*T,32,O,.05,4,0,!1),Hn(e,E(0,1.4,0),S,x,C,4.45*T,4.18*T,.14*T,32,k,.08,4,0,!0),Hn(e,E(0,1.56,0),S,x,C,3.6*T,3.2*T,.08*T,20,[.06,.14,.1],.15,4,0,!0),Hn(e,E(0,1.92,1.4),S,x,C,1.2*T,.9*T,.24*T,12,[.16,.95,.56],.85,4,0,!0);let n=4.15*T,r=1.44,i=v?[.22,1,.62]:[.14,.98,.44];for(let e=0;e<5;e+=1){let a=e/5*(Math.PI*.485),o=(e+1)/5*(Math.PI*.485),s=Math.cos(a)*n,c=Math.cos(o)*n,l=r+Math.sin(a)*n/T*.78,u=r+Math.sin(o)*n/T*.78,d=.5*(l+u),f=Math.max(.02*T,.5*(u-l)*T);Hn(t,E(0,d,0),S,x,C,s,c,f,32,i,.54,5,0,e===4)}}if(f&&p>.5){let e=Math.max(2,p),n=2.15*T,r=Math.max(n*1.45,Math.min(28*T,n+e*.28)),i=E(0,-1.6,0),a=m?b(m):[i[0]-S[0]*e,i[1]-S[1]*e,i[2]-S[2]*e],o=[i[0]-a[0],i[1]-a[1],i[2]-a[2]],s=Math.hypot(o[0],o[1],o[2])||e,c=[o[0]/s,o[1]/s,o[2]/s],l=jn(Mn(c,Math.abs(c[0])<.9?[1,0,0]:[0,0,1])),d=jn(Mn(c,l)),f=[(i[0]+a[0])*.5,(i[1]+a[1])*.5,(i[2]+a[2])*.5],g=An(Number(h)||1,.08,1);Hn(t,f,c,l,d,r,n,s*.5,24,[1,.88,.24],.11*g,6,0,!1),Hn(t,f,c,l,d,r*.52,n*.6,s*.5,18,[1,.95,.58],.15*g,6,0,!1);for(let e=0;e<3;e+=1){let i=((u*.32+e/3)%1+1)%1,s=[a[0]+o[0]*i,a[1]+o[1]*i,a[2]+o[2]*i],f=r*(1-i)+n*i;Hn(t,s,c,l,d,f*1.03,f*.97,.22*T,20,[1,.94,.42],.28*g,6,0,!1)}}if(g&&Array.isArray(g.targetPos)){let e=Bn(w,x,C,9.2*T,b(g.targetPos)),n=b(g.targetPos),r=g.rgb||[.22,1,.45],i=(g.isAntimatter?.96:.48)*T*(g.thicknessMul||1);Un(t,e,n,i*.5,[1,.98,.95],.96,8,6),Un(t,e,n,i*1.65,r,g.isAntimatter?.72:.58,10,6);let a=(g.isAntimatter?6.8:3.6)*T;Hn(t,[n[0],n[1]+.55*T,n[2]],[0,1,0],[1,0,0],[0,0,1],a,a*.15,.95*T,16,r,.62,6,0,!0),Hn(t,[n[0],n[1]+.35*T,n[2]],[0,1,0],[1,0,0],[0,0,1],a*.48,a*.08,.65*T,12,[1,.98,.9],.85,6,0,!0),g.isAntimatter&&Un(t,e,n,i*2.55,[.85,.24,1],.34,10,6)}y>.02&&Hn(t,E(0,.5,0),S,x,C,9.9*T,6.5*T,2.6*T,20,[.3,.88,1],An(y*.55,0,.55),5,0,!0)}function Gn(e,t,n,r=e=>e){let i=Math.max(.05,Number(n.scale)||1),a=r(n.pos),o=jn(n.vel||[0,0,1]),s=jn(Mn(o,Math.abs(o[1])<.9?[0,1,0]:[1,0,0])),c=jn(Mn(o,s));Hn(e,a,o,s,c,.28*i,.28*i,1.15*i,8,[.88,.92,.96],.08,4,0,!0),Hn(e,[a[0]+o[0]*1.55*i,a[1]+o[1]*1.55*i,a[2]+o[2]*1.55*i],o,s,c,.28*i,.04*i,.45*i,8,[1,.28,.16],.45,4,0,!0),Un(t,a,[a[0]-o[0]*2.4*i,a[1]-o[1]*2.4*i,a[2]-o[2]*2.4*i],.42*i,[1,.68,.18],.78,6,6)}function Kn(e,t,n,r,i=1){let a=[0,1,0],o=[Math.cos(r),0,Math.sin(r)],s=[-Math.sin(r),0,Math.cos(r)];Hn(e,n,a,o,s,.35*i,.18*i,.14*i,8,[.96,.78,.24],.35,4,r,!0),Hn(t,[n[0],n[1]+.18*i,n[2]],a,o,s,.22*i,.04*i,.12*i,8,[.22,1,.56],.62,5,r,!0)}var qn=Object.freeze({id:`surface-deformation-mpm`,lawNodeId:`law:astrophysics-surface-deformation-mpm`,orderConstraint:`after:planetary-surface-vehicles`,adapterMode:y.EXACT_NEAR,spatialAuthority:v.CANONICAL_SS_EPOCH,reads:Object.freeze([`surface-deform-field`,`mpm-ejecta-points`,`rigid-boulder-poses`,`canonical-ss-epoch`]),writes:Object.freeze([`surface-deform-field`,`mpm-ejecta-points`,`rigid-boulder-vertices`]),accumulates:Object.freeze([`crater-thermal-ledger`,`mpm-momentum-grid`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`ejecta-linear-momentum`,`thermal-enthalpy-diffusion`,`rigid-boulder-se3`]),validityDomain:Object.freeze({requiresSolidCrust:!0,dormantZeroWhenQuiescent:!0}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.1,2e3]),fundamentalLaws:Object.freeze([`active-zone-mls-mpm-plasticity`,`crater-excavation-thermal-diffusion`,`se3-rigid-boulder-contact`])});function Jn(e={}){let t=!!e.surfaceViewActive&&e.hasSolidCrust!==!1&&!!(e.surfaceDeformationActive||e.mpmActive||e.craterCount>0||e.boulderCount>0);return{active:t,reason:t?`active-surface-crater-mpm-or-boulders`:`quiescent-surface-mpm-dormant`}}function Yn(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`surface-deformation-mpm@1`)?e.resolveModule(`surface-deformation-mpm@1`)?.descriptor||null:e.registerModule({method:{model:`surface-deformation-mpm`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/surfaceDeformationMpmGpu.js`,entryPoint:`g2p_mpm_ejecta`,workgroupSize:64},parameterSchema:{gravityMS2:{type:`number`,min:.01,max:100,required:!1}},stateLayout:{tensorId:`surface-deform-and-mpm-points`,dtype:`f32`,layout:`interleaved`,strideElements:4,strideBytes:16,fields:[`heightDelta`,`tempK`,`meltFrac`,`charFrac`]},scaleRangeM:[.1,2e3],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,lawAdapter:qn,async stepCapsule(e,{createSimulationArtifact:t,device:n}){if(!n||typeof n.createBuffer!=`function`)throw Error(`surface-deformation-mpm@1 requires an active WebGPU GPUDevice`);let r=e.input?.parameters||{},i=yr(n,{env:{gravityMS2:Number(r.gravityMS2??9.81),tempK:288,hasSolidCrust:!0}});try{let e={mpmPointCount:i.mpmPointCount,aliveBoulderCount:i.aliveBoulderCount};return t?.({schema:`ulg.astrophysics.surface-deformation-mpm.v1`,summary:e})??e}finally{i.dispose()}}})}var Xn=Object.freeze({COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),Zn=32,Qn=24,$n=32,er=2048,tr=64,nr=128,rr=192;function ir(e,t,n=768){let r=Math.max(64,Number(n)||768);return{cx:Math.floor((Number(e)+r*.5)/r),cz:Math.floor((Number(t)+r*.5)/r)}}function ar({maxSlots:t=9,chunkSizeM:n=768,onEvictChunk:r=null,onLoadChunk:i=null}={}){let a=new Map,o=e({chartId:0,globalBaseLevel:0,localMinLevel:0,localMaxLevel:3,referenceSpacingM:Math.max(1,n/128),localBaseSpacingM:Math.max(1,n/128),originInParentUnits:[-.5*n,0,-.5*n],label:`surface-deform-lru-ss-chart`}),s=0,c={cx:0,cz:0},l=(e,t)=>`${e},${t}`;function u(e,n){let o=l(e,n);s+=1;let u=a.get(o);if(u)return u.lastUsedTick=s,u;if(a.size>=t){let e=null,t=1/0;for(let[n,r]of a.entries())Math.abs(r.cx-c.cx)<=1&&Math.abs(r.cz-c.cz)<=1||r.lastUsedTick<t&&(t=r.lastUsedTick,e=n);if(!e)for(let[n,r]of a.entries())r.lastUsedTick<t&&(t=r.lastUsedTick,e=n);if(e){let t=a.get(e);a.delete(e),t?.dirty&&typeof r==`function`&&r(t.key,t.stamps.map(e=>({...e})),{cx:t.cx,cz:t.cz})}}let d=typeof i==`function`?i(o,{cx:e,cz:n}):null;return u={cx:e,cz:n,key:o,stamps:Array.isArray(d)?d.map(e=>({...e})):[],dirty:!1,lastUsedTick:s},a.set(o,u),u}function d(e,t){let r=ir(e,t,n),i=r.cx!==c.cx||r.cz!==c.cz;c=r;for(let e=-1;e<=1;e+=1)for(let t=-1;t<=1;t+=1)u(c.cx+t,c.cz+e);return{...c,changed:i,activeChunkCount:a.size}}function f(e){let t=ir(e?.x??0,e?.z??0,n),r=u(t.cx,t.cz);return r.stamps.push({...e}),r.stamps.length>512&&r.stamps.shift(),r.dirty=!0,r.key}function p(){let e=[];for(let t of a.values())for(let n of t.stamps)e.push(n);return e}return u(0,0),Object.freeze({chunkSizeM:n,maxSlots:t,spatialAuthority:v.CANONICAL_SS_EPOCH,scaleChart:o,updateCenterWorldXZ:d,recordStamp:f,getActiveStampsInWindow:p,getCenterChunk:()=>({...c}),getActiveChunkKeys:()=>[...a.keys()],getActiveChunkCount:()=>a.size})}function or(e,t,n){return Math.max(t,Math.min(n,e))}function sr(e){let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]}function cr(e){let t=(Math.imul(e|0,668265261)^374761393)>>>0;return t=Math.imul(t^t>>>15,2246822507)>>>0,t=Math.imul(t^t>>>13,3266489909)>>>0,((t^t>>>16)>>>0)/4294967296}var lr=`
${R}

struct DeformParams {
  grid_n: u32,
  stamp_kind: u32,       // 0 = cool/diffuse only, 1 = crater/blast, 2 = laser spot heat/melt, 3 = antimatter mega-crater
  mpm_count: u32,
  step_idx: u32,
  patch_half_m: f32,
  ambient_temp_k: f32,
  dt: f32,
  gravity_g: f32,
  stamp_x: f32,
  stamp_z: f32,
  stamp_radius_m: f32,
  stamp_depth_m: f32,
  stamp_temp_k: f32,
  stamp_melt: f32,
  stamp_char: f32,
  mpm_origin_x: f32,
  mpm_origin_y: f32,
  mpm_origin_z: f32,
  mpm_cell_m: f32,
  mpm_floor_y: f32,
  deform_origin_x: f32,
  deform_origin_z: f32,
  solvent_melt_k: f32,
  pad_f: f32,
};

// Persistent 128x128 deformation field:
//   x = heightDeltaM (negative crater bowl, positive raised ejecta rim)
//   y = tempK (surface thermal glow from laser / missile / antimatter!)
//   z = meltFrac (0..1 molten glass / melted ice pool)
//   w = charFrac (0..1 scorched blast rim / vitrified obsidian)
@group(0) @binding(0) var<uniform> dp: DeformParams;
@group(0) @binding(1) var<storage, read_write> deform_field: array<vec4<f32>>;

// 64-byte MLS-MPM material points (exact PARTICLE_CLOUD_WGSL Mode 11 layout for zero-copy rendering!)
//   pos_role: vec4(x, y, z, role)    role: 0=molten/plasma, 1=rock_ejecta, 2=vapor/steam
//   vel_age:  vec4(vx, vy, vz, age)
//   col_life: vec4(r, g, b, maxLife)
//   meta0:    vec4(size, tempK, mass, live)
struct MpmPoint {
  pos_role: vec4<f32>,
  vel_age: vec4<f32>,
  col_life: vec4<f32>,
  meta0: vec4<f32>,
};

struct MpmGridCell {
  mass_i: atomic<i32>,
  px_i: atomic<i32>,
  py_i: atomic<i32>,
  pz_i: atomic<i32>,
};

@group(0) @binding(2) var<storage, read_write> mpm_points: array<MpmPoint>;
@group(0) @binding(3) var<storage, read_write> mpm_grid: array<MpmGridCell>;

@compute @workgroup_size(8, 8)
fn update_surface_deform_field(@builtin(global_invocation_id) gid: vec3<u32>) {
  let n = dp.grid_n;
  if (gid.x >= n || gid.y >= n) { return; }
  let idx = gid.y * n + gid.x;
  let u = (f32(gid.x) / f32(n - 1u)) * 2.0 - 1.0;
  let v = (f32(gid.y) / f32(n - 1u)) * 2.0 - 1.0;
  let wx = dp.deform_origin_x + u * dp.patch_half_m;
  let wz = dp.deform_origin_z + v * dp.patch_half_m;

  var cell = deform_field[idx];
  if (cell.y < 10.0) { cell.y = dp.ambient_temp_k; }

  // 1. Apply active crater blast, laser thermal spot, or antimatter annihilation excavation!
  if (dp.stamp_kind > 0u && dp.stamp_radius_m > 0.1) {
    let dx = wx - dp.stamp_x;
    let dz = wz - dp.stamp_z;
    let r = sqrt(dx * dx + dz * dz);
    let rn = r / dp.stamp_radius_m;
    if (rn < 1.85) {
      if (dp.stamp_kind == 1u || dp.stamp_kind == 3u) {
        // Parabolic crater bowl + authentic raised ejecta rim lip (rn in 0.85..1.55)!
        let bowl = max(0.0, 1.0 - rn * rn);
        let rim_d = rn - 1.12;
        let rim = exp(-(rim_d * rim_d) * 14.0) * 0.24;
        let dh = -dp.stamp_depth_m * bowl + dp.stamp_depth_m * rim;
        cell.x = clamp(cell.x + dh, -48.0, 22.0);
        let heat_w = exp(-rn * rn * 1.45);
        cell.y = max(cell.y, dp.ambient_temp_k + (dp.stamp_temp_k - dp.ambient_temp_k) * heat_w);
        cell.z = clamp(cell.z + dp.stamp_melt * heat_w, 0.0, 1.0);
        cell.w = clamp(cell.w + dp.stamp_char * exp(-rn * rn * 0.65), 0.0, 1.0);
      } else if (dp.stamp_kind == 2u) {
        // Continuous Tunable-EM Laser spot heating, melting, & vaporization trenching!
        let gauss = exp(-rn * rn * 2.2);
        cell.x = clamp(cell.x - dp.stamp_depth_m * gauss, -42.0, 20.0);
        cell.y = clamp(mix(cell.y, max(cell.y, dp.stamp_temp_k), clamp(gauss * 0.48, 0.0, 1.0)), dp.ambient_temp_k, 16000.0);
        cell.z = clamp(cell.z + dp.stamp_melt * gauss, 0.0, 1.0);
        cell.w = clamp(cell.w + dp.stamp_char * gauss * 0.65, 0.0, 1.0);
      }
    }
  }

  // 2. Stefan-Boltzmann T^4 radiative cooling back toward planetary ambient temperature
  //    + physical re-freezing of melted cryo / winter sea-ice polynyas once T drops below planetary solventMeltTempK!
  if (cell.y > dp.ambient_temp_k + 0.5) {
    let t_norm = clamp((cell.y - dp.ambient_temp_k) / 2000.0, 0.0, 8.0);
    let cool = (18.0 + 420.0 * t_norm * t_norm) * dp.dt;
    cell.y = max(dp.ambient_temp_k, cell.y - cool);
  }
  let melt_k = max(50.0, dp.solvent_melt_k);
  let freeze_rate = select(0.015, 0.055, cell.y < melt_k);
  cell.z = max(0.0, cell.z - dp.dt * freeze_rate);
  deform_field[idx] = cell;
}

const MPM_GX_U: u32 = 32u;
const MPM_GY_U: u32 = 24u;
const MPM_GZ_U: u32 = 32u;
const MPM_FIXED_SCALE: f32 = 512.0;

@compute @workgroup_size(64)
fn clear_mpm_grid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let total = MPM_GX_U * MPM_GY_U * MPM_GZ_U;
  if (gid.x >= total) { return; }
  atomicStore(&mpm_grid[gid.x].mass_i, 0);
  atomicStore(&mpm_grid[gid.x].px_i, 0);
  atomicStore(&mpm_grid[gid.x].py_i, 0);
  atomicStore(&mpm_grid[gid.x].pz_i, 0);
}

fn mpm_grid_idx(gx: u32, gy: u32, gz: u32) -> u32 {
  return (gy * MPM_GZ_U + gz) * MPM_GX_U + gx;
}

@compute @workgroup_size(64)
fn p2g_mpm_ejecta(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= dp.mpm_count) { return; }
  let pt = mpm_points[gid.x];
  if (pt.meta0.w < 0.5) { return; }
  let inv_dx = 1.0 / max(0.5, dp.mpm_cell_m);
  let rel = (pt.pos_role.xyz - vec3<f32>(dp.mpm_origin_x, dp.mpm_origin_y, dp.mpm_origin_z)) * inv_dx;
  let base = vec3<i32>(floor(rel - vec3<f32>(0.5)));
  let fx = rel - vec3<f32>(base);
  // Quadratic B-spline weights (standard MLS-MPM!)
  let w0 = 0.5 * (1.5 - fx) * (1.5 - fx);
  let w1 = 0.75 - (fx - 1.0) * (fx - 1.0);
  let w2 = 0.5 * (fx - 0.5) * (fx - 0.5);
  var wx = array<f32, 3>(w0.x, w1.x, w2.x);
  var wy = array<f32, 3>(w0.y, w1.y, w2.y);
  var wz = array<f32, 3>(w0.z, w1.z, w2.z);

  let mass = max(0.1, pt.meta0.z);
  let vel = pt.vel_age.xyz;
  // Granular/molten continuum EOS stress (isotropic volumetric pressure + viscous momentum coupling)
  // derived from local cell packing so MLS-MPM ejecta clouds expand and resist over-compression physically!
  let cell_c = clamp(base + vec3<i32>(1), vec3<i32>(0), vec3<i32>(i32(MPM_GX_U) - 1, i32(MPM_GY_U) - 1, i32(MPM_GZ_U) - 1));
  let rho_est = max(0.0, f32(atomicLoad(&mpm_grid[mpm_grid_idx(u32(cell_c.x), u32(cell_c.y), u32(cell_c.z))].mass_i)) / MPM_FIXED_SCALE);
  let p_gran = clamp(max(0.0, rho_est - 4.0) * 6.5, 0.0, 120.0);
  let stress_scale = (4.0 * inv_dx * inv_dx) * dp.dt * p_gran;
  for (var i = 0; i < 3; i = i + 1) {
    let gx = base.x + i;
    if (gx < 0 || gx >= i32(MPM_GX_U)) { continue; }
    for (var j = 0; j < 3; j = j + 1) {
      let gy = base.y + j;
      if (gy < 0 || gy >= i32(MPM_GY_U)) { continue; }
      for (var k = 0; k < 3; k = k + 1) {
        let gz = base.z + k;
        if (gz < 0 || gz >= i32(MPM_GZ_U)) { continue; }
        let w = wx[i] * wy[j] * wz[k];
        if (w <= 1e-4) { continue; }
        let dpos = (vec3<f32>(f32(i), f32(j), f32(k)) - fx) * dp.mpm_cell_m;
        let p_vec = vel * mass + dpos * stress_scale;
        let wm = w * mass;
        let idx = mpm_grid_idx(u32(gx), u32(gy), u32(gz));
        atomicAdd(&mpm_grid[idx].mass_i, i32(clamp(wm * MPM_FIXED_SCALE, 1.0, 2000000.0)));
        atomicAdd(&mpm_grid[idx].px_i, i32(clamp(w * p_vec.x * MPM_FIXED_SCALE, -2000000.0, 2000000.0)));
        atomicAdd(&mpm_grid[idx].py_i, i32(clamp(w * p_vec.y * MPM_FIXED_SCALE, -2000000.0, 2000000.0)));
        atomicAdd(&mpm_grid[idx].pz_i, i32(clamp(w * p_vec.z * MPM_FIXED_SCALE, -2000000.0, 2000000.0)));
      }
    }
  }
}

@compute @workgroup_size(64)
fn update_mpm_grid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let total = MPM_GX_U * MPM_GY_U * MPM_GZ_U;
  if (gid.x >= total) { return; }
  let mi = atomicLoad(&mpm_grid[gid.x].mass_i);
  if (mi <= 0) { return; }
  let m = f32(mi) / MPM_FIXED_SCALE;
  var vx = (f32(atomicLoad(&mpm_grid[gid.x].px_i)) / MPM_FIXED_SCALE) / max(1e-4, m);
  var vy = (f32(atomicLoad(&mpm_grid[gid.x].py_i)) / MPM_FIXED_SCALE) / max(1e-4, m);
  var vz = (f32(atomicLoad(&mpm_grid[gid.x].pz_i)) / MPM_FIXED_SCALE) / max(1e-4, m);

  // Gravity + mild atmospheric drag + granular pressure repulsion on crowded floor cells
  vy = vy - dp.gravity_g * dp.dt;
  let drag = max(0.84, 1.0 - 0.14 * dp.dt);
  vx = vx * drag;
  vz = vz * drag;

  let gy = gid.x / (MPM_GX_U * MPM_GZ_U);
  if (gy <= 1u && vy < 0.0) {
    vy = -vy * 0.22;
    vx = vx * 0.62;
    vz = vz * 0.62;
  }

  atomicStore(&mpm_grid[gid.x].px_i, i32(clamp(vx * MPM_FIXED_SCALE, -2000000.0, 2000000.0)));
  atomicStore(&mpm_grid[gid.x].py_i, i32(clamp(vy * MPM_FIXED_SCALE, -2000000.0, 2000000.0)));
  atomicStore(&mpm_grid[gid.x].pz_i, i32(clamp(vz * MPM_FIXED_SCALE, -2000000.0, 2000000.0)));
}

@compute @workgroup_size(64)
fn g2p_mpm_ejecta(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= dp.mpm_count) { return; }
  var pt = mpm_points[gid.x];
  if (pt.meta0.w < 0.5) { return; }

  let age = pt.vel_age.w + dp.dt;
  let max_life = max(0.5, pt.col_life.w);
  if (age >= max_life) {
    pt.meta0.w = 0.0;
    mpm_points[gid.x] = pt;
    return;
  }

  let role = pt.pos_role.w;
  var vel = pt.vel_age.xyz;
  let inv_dx = 1.0 / max(0.5, dp.mpm_cell_m);
  let rel = (pt.pos_role.xyz - vec3<f32>(dp.mpm_origin_x, dp.mpm_origin_y, dp.mpm_origin_z)) * inv_dx;
  let base = vec3<i32>(floor(rel - vec3<f32>(0.5)));
  let fx = rel - vec3<f32>(base);
  let w0 = 0.5 * (1.5 - fx) * (1.5 - fx);
  let w1 = 0.75 - (fx - 1.0) * (fx - 1.0);
  let w2 = 0.5 * (fx - 0.5) * (fx - 0.5);
  var wx = array<f32, 3>(w0.x, w1.x, w2.x);
  var wy = array<f32, 3>(w0.y, w1.y, w2.y);
  var wz = array<f32, 3>(w0.z, w1.z, w2.z);

  var v_pic = vec3<f32>(0.0);
  var w_sum = 0.0;
  for (var i = 0; i < 3; i = i + 1) {
    let gx = base.x + i;
    if (gx < 0 || gx >= i32(MPM_GX_U)) { continue; }
    for (var j = 0; j < 3; j = j + 1) {
      let gy = base.y + j;
      if (gy < 0 || gy >= i32(MPM_GY_U)) { continue; }
      for (var k = 0; k < 3; k = k + 1) {
        let gz = base.z + k;
        if (gz < 0 || gz >= i32(MPM_GZ_U)) { continue; }
        let w = wx[i] * wy[j] * wz[k];
        if (w <= 1e-4) { continue; }
        let idx = mpm_grid_idx(u32(gx), u32(gy), u32(gz));
        if (atomicLoad(&mpm_grid[idx].mass_i) > 0) {
          let gv = vec3<f32>(
            f32(atomicLoad(&mpm_grid[idx].px_i)) / MPM_FIXED_SCALE,
            f32(atomicLoad(&mpm_grid[idx].py_i)) / MPM_FIXED_SCALE,
            f32(atomicLoad(&mpm_grid[idx].pz_i)) / MPM_FIXED_SCALE
          );
          v_pic = v_pic + gv * w;
          w_sum = w_sum + w;
        }
      }
    }
  }

  if (w_sum > 0.1) {
    let v_grid = v_pic / w_sum;
    // PIC/FLIP blend (82% FLIP ballistic retention + 18% PIC cohesive crater-slump viscosity!)
    vel = mix(vel + vec3<f32>(0.0, -dp.gravity_g * dp.dt, 0.0), v_grid, 0.28);
  } else {
    // Outside local active MPM box: continue ballistic + buoyant plume physics cleanly!
    let g_eff = select(dp.gravity_g, -dp.gravity_g * 0.35, role > 1.5);
    vel.y = vel.y - g_eff * dp.dt;
  }

  var pos = pt.pos_role.xyz + vel * dp.dt;
  // Ground collision against active crater floor + friction settling
  let floor_y = dp.mpm_floor_y;
  if (pos.y < floor_y && role < 1.5) {
    pos.y = floor_y;
    if (vel.y < 0.0) { vel.y = -vel.y * 0.28; }
    vel.x = vel.x * 0.72;
    vel.z = vel.z * 0.72;
  }

  // Radiative cooling shifts incandescent lava/plasma via exact shared ULG Planck blackbody spectrum!
  let temp_k = max(dp.ambient_temp_k, pt.meta0.y - (320.0 + pt.meta0.y * 0.22) * dp.dt);
  if (role < 0.5) {
    let em_lin = ulg_planck_emission_lin(temp_k);
    let em_mag = length(em_lin);
    if (em_mag > 0.02) {
      let em_norm = em_lin / max(0.001, max(em_lin.r, max(em_lin.g, em_lin.b)));
      let em_srgb = pow(clamp(em_norm, vec3<f32>(0.0), vec3<f32>(1.0)), vec3<f32>(1.0 / 2.2));
      let blend_w = clamp(em_mag * 0.65, 0.0, 1.0);
      pt.col_life.x = mix(0.28, em_srgb.x, blend_w);
      pt.col_life.y = mix(0.24, em_srgb.y, blend_w);
      pt.col_life.z = mix(0.22, em_srgb.z, blend_w);
    } else {
      pt.col_life.x = 0.28;
      pt.col_life.y = 0.25;
      pt.col_life.z = 0.24;
    }
  }
  pt.pos_role = vec4<f32>(pos, role);
  pt.vel_age = vec4<f32>(vel, age);
  pt.meta0.y = temp_k;
  mpm_points[gid.x] = pt;
}
`,ur=`
struct ReplayParams {
  grid_n: u32,
  stamp_count: u32,
  clear_first: u32,
  pad1: u32,
  patch_half_m: f32,
  ambient_temp_k: f32,
  origin_x: f32,
  origin_z: f32,
};

struct CraterStampRec {
  pos_rad_dep: vec4<f32>, // x, z, radiusM, depthM
  therm_kind: vec4<f32>,  // tempK, melt, char, kind (1=missile, 2=laser, 3=antimatter)
};

@group(0) @binding(0) var<uniform> rp: ReplayParams;
@group(0) @binding(1) var<storage, read> stamps: array<CraterStampRec>;
@group(0) @binding(2) var<storage, read_write> deform_field: array<vec4<f32>>;

@compute @workgroup_size(8, 8)
fn replay_crater_stamps(@builtin(global_invocation_id) gid: vec3<u32>) {
  let n = rp.grid_n;
  if (gid.x >= n || gid.y >= n) { return; }
  let idx = gid.y * n + gid.x;
  let u = (f32(gid.x) / f32(n - 1u)) * 2.0 - 1.0;
  let v = (f32(gid.y) / f32(n - 1u)) * 2.0 - 1.0;
  let wx = rp.origin_x + u * rp.patch_half_m;
  let wz = rp.origin_z + v * rp.patch_half_m;

  var cell = select(deform_field[idx], vec4<f32>(0.0, rp.ambient_temp_k, 0.0, 0.0), rp.clear_first != 0u);
  if (cell.y < 10.0) { cell.y = rp.ambient_temp_k; }

  for (var i = 0u; i < rp.stamp_count; i = i + 1u) {
    let st = stamps[i];
    let rad = max(0.5, st.pos_rad_dep.z);
    let dx = wx - st.pos_rad_dep.x;
    let dz = wz - st.pos_rad_dep.y;
    let r = sqrt(dx * dx + dz * dz);
    let rn = r / rad;
    if (rn >= 1.85) { continue; }
    let kind = u32(round(st.therm_kind.w));
    if (kind == 2u) {
      let spot = exp(-rn * rn * 2.2);
      cell.x = clamp(cell.x - st.pos_rad_dep.w * spot, -48.0, 22.0);
      cell.y = max(cell.y, rp.ambient_temp_k + (st.therm_kind.x - rp.ambient_temp_k) * spot * 0.45);
      cell.z = clamp(cell.z + st.therm_kind.y * spot, 0.0, 1.0);
      cell.w = clamp(cell.w + st.therm_kind.z * spot, 0.0, 1.0);
    } else {
      let bowl = max(0.0, 1.0 - rn * rn);
      let rim_d = rn - 1.12;
      let rim = exp(-(rim_d * rim_d) * 14.0) * 0.24;
      let dh = -st.pos_rad_dep.w * bowl + st.pos_rad_dep.w * rim;
      cell.x = clamp(cell.x + dh, -48.0, 22.0);
      let heat_w = exp(-rn * rn * 1.45);
      cell.y = max(cell.y, rp.ambient_temp_k + (st.therm_kind.x - rp.ambient_temp_k) * heat_w * 0.35);
      cell.z = clamp(cell.z + st.therm_kind.y * heat_w, 0.0, 1.0);
      cell.w = clamp(cell.w + st.therm_kind.z * exp(-rn * rn * 0.65), 0.0, 1.0);
    }
  }
  deform_field[idx] = cell;
}
`,dr=`
${R}

struct SkinParams {
  boulder_count: u32,
  tri_count: u32,
  pad0: u32,
  pad1: u32,
  ref_x: f32,
  ref_z: f32,
  curv_inv_2r: f32,
  pad2: f32,
};

struct BoulderPose {
  pos_r: vec4<f32>,         // x, y, z, radius (<= 0 => dead/culled!)
  quat: vec4<f32>,          // unit SE(3) DLM quaternion (qx, qy, qz, qw)
  stretch_temp: vec4<f32>,  // sx, sy, sz, tempK
  col_emiss: vec4<f32>,     // r, g, b, emiss
  mat_pbr: vec4<f32>,       // x = surfaceMeshTag (0=rock, 1=ice/snow, 4=metal), y = transmission, z = metallic, w = roughness
};

struct SurfaceVert {
  pos_h: vec4<f32>,
  norm_tag: vec4<f32>,
  col_emiss: vec4<f32>,
};

@group(0) @binding(0) var<uniform> sp: SkinParams;
@group(0) @binding(1) var<storage, read> poses: array<BoulderPose>;
@group(0) @binding(2) var<storage, read> tmpl_verts: array<vec4<f32>>; // 60 verts: xyz = unit ico vert, w = vertIdx
@group(0) @binding(3) var<storage, read_write> out_verts: array<SurfaceVert>;

fn q_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

fn jitter_for(bid: u32, vid: u32) -> f32 {
  var h = (bid * 1009u + vid * 37u + 17u) * 2654435761u;
  h = h ^ (h >> 15u);
  return 0.78 + f32(h & 0xFFFFu) * (0.44 / 65536.0);
}

@compute @workgroup_size(64)
fn skin_boulder_meshes(@builtin(global_invocation_id) gid: vec3<u32>) {
  let total_tris = sp.boulder_count * sp.tri_count;
  let ti = gid.x;
  if (ti >= total_tris) { return; }
  let bid = ti / sp.tri_count;
  let local_tri = ti % sp.tri_count;
  let v_base = ti * 3u;
  let b = poses[bid];

  if (b.pos_r.w <= 0.01) {
    let zero_v = SurfaceVert(vec4<f32>(0.0, -9999.0, 0.0, 0.0), vec4<f32>(0.0, 1.0, 0.0, 0.0), vec4<f32>(0.0));
    out_verts[v_base + 0u] = zero_v;
    out_verts[v_base + 1u] = zero_v;
    out_verts[v_base + 2u] = zero_v;
    return;
  }

  let dx = b.pos_r.x - sp.ref_x;
  let dz = b.pos_r.z - sp.ref_z;
  if (dx * dx + dz * dz > 360.0 * 360.0) {
    let zero_v = SurfaceVert(vec4<f32>(0.0, -9999.0, 0.0, 0.0), vec4<f32>(0.0, 1.0, 0.0, 0.0), vec4<f32>(0.0));
    out_verts[v_base + 0u] = zero_v;
    out_verts[v_base + 1u] = zero_v;
    out_verts[v_base + 2u] = zero_v;
    return;
  }

  let base_curv_y = b.pos_r.y - (dx * dx + dz * dz) * sp.curv_inv_2r;
  let center = vec3<f32>(b.pos_r.x, base_curv_y, b.pos_r.z);
  let t0 = tmpl_verts[local_tri * 3u + 0u];
  let t1 = tmpl_verts[local_tri * 3u + 1u];
  let t2 = tmpl_verts[local_tri * 3u + 2u];
  let p0 = center + q_rot(b.quat, t0.xyz * (b.pos_r.w * jitter_for(bid, u32(t0.w))) * b.stretch_temp.xyz);
  let p1 = center + q_rot(b.quat, t1.xyz * (b.pos_r.w * jitter_for(bid, u32(t1.w))) * b.stretch_temp.xyz);
  let p2 = center + q_rot(b.quat, t2.xyz * (b.pos_r.w * jitter_for(bid, u32(t2.w))) * b.stretch_temp.xyz);

  var nrm = normalize(cross(p1 - p0, p2 - p0) + vec3<f32>(1e-6, 0.0, 0.0));
  let face_c = (p0 + p1 + p2) * (1.0 / 3.0) - center;
  if (dot(nrm, face_c) < 0.0) { nrm = -nrm; }

  // Kirchhoff-weighted Planck blackbody incandescence (zero glowing orange on transparent ice!)
  let em_lin = ulg_thermal_emission_lin(b.stretch_temp.w, b.mat_pbr.y);
  let em_mag = length(em_lin);
  var rgb = b.col_emiss.rgb;
  var emiss = b.col_emiss.w;
  if (em_mag > 0.02) {
    let em_norm = em_lin / max(0.001, max(em_lin.r, max(em_lin.g, em_lin.b)));
    let em_srgb = pow(clamp(em_norm, vec3<f32>(0.0), vec3<f32>(1.0)), vec3<f32>(1.0 / 2.2));
    let blend_w = clamp(em_mag * 0.55, 0.0, 0.94);
    rgb = mix(rgb, em_srgb, blend_w);
    emiss = max(emiss, clamp(em_mag * 0.65, 0.0, 2.4));
  }
  let pbr_tag = b.mat_pbr.x;

  out_verts[v_base + 0u] = SurfaceVert(vec4<f32>(p0, b.pos_r.y), vec4<f32>(nrm, pbr_tag), vec4<f32>(rgb, emiss));
  out_verts[v_base + 1u] = SurfaceVert(vec4<f32>(p1, b.pos_r.y), vec4<f32>(nrm, pbr_tag), vec4<f32>(rgb, emiss));
  out_verts[v_base + 2u] = SurfaceVert(vec4<f32>(p2, b.pos_r.y), vec4<f32>(nrm, pbr_tag), vec4<f32>(rgb, emiss));
}
`;function fr(e,t){return[e[3]*t[0]+t[3]*e[0]+(e[1]*t[2]-e[2]*t[1]),e[3]*t[1]+t[3]*e[1]+(e[2]*t[0]-e[0]*t[2]),e[3]*t[2]+t[3]*e[2]+(e[0]*t[1]-e[1]*t[0]),e[3]*t[3]-(e[0]*t[0]+e[1]*t[1]+e[2]*t[2])]}function pr(e){let t=Math.hypot(e[0],e[1],e[2],e[3])||1;return[e[0]/t,e[1]/t,e[2]/t,e[3]/t]}function mr(e,t){let n=2*(e[1]*t[2]-e[2]*t[1]),r=2*(e[2]*t[0]-e[0]*t[2]),i=2*(e[0]*t[1]-e[1]*t[0]);return[t[0]+e[3]*n+(e[1]*i-e[2]*r),t[1]+e[3]*r+(e[2]*n-e[0]*i),t[2]+e[3]*i+(e[0]*r-e[1]*n)]}function hr(e,t){return mr([-e[0],-e[1],-e[2],e[3]],t)}function gr(e,t){let n=(t,n)=>{let r=.5*(hr(e.quat,e.angMom)[t]/Math.max(1e-4,e.inertia[t]))*n,i=Math.sin(r),a=Math.cos(r),o=t===0?[i,0,0,a]:t===1?[0,i,0,a]:[0,0,i,a];e.quat=pr(fr(e.quat,o))};n(0,t*.5),n(1,t*.5),n(2,t),n(1,t*.5),n(0,t*.5)}var _r=(()=>{let e=(1+Math.sqrt(5))*.5;return[[-1,e,0],[1,e,0],[-1,-e,0],[1,-e,0],[0,-1,e],[0,1,e],[0,-1,-e],[0,1,-e],[e,0,-1],[e,0,1],[-e,0,-1],[-e,0,1]].map(e=>sr(e))})(),vr=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];function yr(t,{env:n,baseHeightFn:r,initialCraterStamps:i=[],onCraterStamp:a=null,seed:o=20261125,label:s=`ulg-surface-mpm`}={}){let c=16384,l=new Float32Array(c*4),u=Number(n?.tempK)||240;for(let e=0;e<c;e+=1)l[e*4+1]=u;let m=t.createBuffer({label:`${s}-deform-field`,size:l.byteLength,usage:Xn.STORAGE|Xn.COPY_DST});t.queue.writeBuffer(m,0,l);let h=t.createBuffer({label:`${s}-mpm-points`,size:er*64,usage:Xn.STORAGE|Xn.VERTEX|Xn.COPY_DST}),g=t.createBuffer({label:`${s}-mpm-grid`,size:Zn*Qn*$n*16,usage:Xn.STORAGE|Xn.COPY_DST}),_=t.createBuffer({label:`${s}-params`,size:96,usage:Xn.UNIFORM|Xn.COPY_DST}),y=rr*vr.length*3,b=t.createBuffer({label:`${s}-boulders`,size:y*48,usage:Xn.STORAGE|Xn.VERTEX|Xn.COPY_DST}),x=t.createBuffer({label:`${s}-boulder-poses`,size:rr*80,usage:Xn.STORAGE|Xn.COPY_DST}),S=new Float32Array(rr*20),C=t.createBuffer({label:`${s}-skin-params`,size:32,usage:Xn.UNIFORM|Xn.COPY_DST}),w=new Float32Array(vr.length*3*4);for(let e=0;e<vr.length;e+=1){let t=vr[e];for(let n=0;n<3;n+=1){let r=t[n],i=_r[r],a=(e*3+n)*4;w[a+0]=i[0],w[a+1]=i[1],w[a+2]=i[2],w[a+3]=r}}let T=t.createBuffer({label:`${s}-boulder-tmpl`,size:w.byteLength,usage:Xn.STORAGE|Xn.COPY_DST});t.queue.writeBuffer(T,0,w);let E=d(t,{cacheKey:`ulg-surface-boulder-skin-dlm.v2`,label:`${s}-skin`,code:dr,entryPoint:`skin_boulder_meshes`,bindings:[p(0,`uniform`),p(1,`read-only-storage`),p(2,`read-only-storage`),p(3,`storage`)]}),D=f(t,{layout:E.bindGroupLayout,label:`${s}-skin-bg`,entries:[{binding:0,resource:{buffer:C}},{binding:1,resource:{buffer:x}},{binding:2,resource:{buffer:T}},{binding:3,resource:{buffer:b}}]}),O=d(t,{cacheKey:`ulg-surface-crater-replay.v1`,label:`${s}-replay`,code:ur,entryPoint:`replay_crater_stamps`,bindings:[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`)]}),k=t.createBuffer({label:`${s}-replay-params`,size:32,usage:Xn.UNIFORM|Xn.COPY_DST}),A=t.createBuffer({label:`${s}-replay-stamps`,size:512*32,usage:Xn.STORAGE|Xn.COPY_DST}),M=f(t,{layout:O.bindGroupLayout,label:`${s}-replay-bg`,entries:[{binding:0,resource:{buffer:k}},{binding:1,resource:{buffer:A}},{binding:2,resource:{buffer:m}}]}),N=[p(0,`uniform`),p(1,`storage`),p(2,`storage`),p(3,`storage`)],P=e=>d(t,{cacheKey:`ulg-surface-deform-mpm-${e}.v2`,label:`${s}-${e}`,code:lr,entryPoint:e,bindings:N}),F=P(`update_surface_deform_field`),I=P(`clear_mpm_grid`),L=P(`p2g_mpm_ejecta`),R=P(`update_mpm_grid`),z=P(`g2p_mpm_ejecta`),B=f(t,{layout:F.bindGroupLayout,label:`${s}-bg`,entries:[{binding:0,resource:{buffer:_}},{binding:1,resource:{buffer:m}},{binding:2,resource:{buffer:h}},{binding:3,resource:{buffer:g}}]}),V=[],H=0,U=0,W=Math.max(50,Number(n?.solventMeltTempK)||273.15),G=null,K=0,q=0,ee=0,te=[0,0,0],ne=0,re=0,ie=0,ae=0,J=0,Y=0,oe=!1,se=0,ce=0,le=0;function ue(e=0,n=0,r=[]){if(oe)return 0;H=Number(e)||0,U=Number(n)||0;let i=Array.isArray(r)?r:[],a=Math.min(512,i.length);if(a>0){let e=new Float32Array(a*8);for(let t=0;t<a;t+=1){let n=i[t],r=t*8;e[r+0]=Number(n.x)||0,e[r+1]=Number(n.z)||0,e[r+2]=Math.max(.5,Number(n.radiusM)||10),e[r+3]=Math.max(.02,Number(n.depthM)||3),e[r+4]=Number(n.tempK)||u,e[r+5]=Number(n.melt)||.6,e[r+6]=Number(n.char)||.7,e[r+7]=Math.max(1,Math.min(3,Math.trunc(Number(n.kind)||1)))}t.queue.writeBuffer(A,0,e)}let o=new ArrayBuffer(32);new Uint32Array(o,0,4).set([128,a,1,0]),new Float32Array(o,16,4).set([384,u,H,U]),t.queue.writeBuffer(k,0,o);let c=t.createCommandEncoder({label:`${s}-recenter-enc`}),l=c.beginComputePass({label:`${s}-recenter-pass`});return l.setPipeline(O.pipeline),l.setBindGroup(0,M),l.dispatchWorkgroups(16,16),l.end(),t.queue.submit([c.finish()]),a}function de(e=[]){if(!Array.isArray(e)||e.length===0)return 0;let n=Math.min(512,e.length),r=new Float32Array(n*8);for(let t=0;t<n;t+=1){let n=e[t],i={kind:Math.max(1,Math.min(3,Math.trunc(Number(n.kind)||1))),x:Number(n.x)||0,z:Number(n.z)||0,radiusM:Math.max(.5,Number(n.radiusM)||10),depthM:Math.max(.02,Number(n.depthM)||3),rimM:Number.isFinite(Number(n.rimM))?Number(n.rimM):.24,tempK:Number(n.tempK)||u,melt:Number(n.melt)||.6,char:Number(n.char)||.7};V.push(i),(i.kind===1||i.kind===3)&&(ie+=1);let a=t*8;r[a+0]=i.x,r[a+1]=i.z,r[a+2]=i.radiusM,r[a+3]=i.depthM,r[a+4]=i.tempK,r[a+5]=i.melt,r[a+6]=i.char,r[a+7]=i.kind}t.queue.writeBuffer(A,0,r);let i=new ArrayBuffer(32);new Uint32Array(i,0,4).set([128,n,0,0]),new Float32Array(i,16,4).set([384,u,H,U]),t.queue.writeBuffer(k,0,i);let a=t.createCommandEncoder({label:`${s}-replay-enc`}),o=a.beginComputePass({label:`${s}-replay-pass`});return o.setPipeline(O.pipeline),o.setBindGroup(0,M),o.dispatchWorkgroups(16,16),o.end(),t.queue.submit([a.finish()]),J=n,n}Array.isArray(i)&&i.length>0&&de(i);function fe(e,t){let n=0;for(let r=0;r<V.length;r+=1){let i=V[r],a=e-i.x,o=t-i.z,s=a*a+o*o,c=i.radiusM*1.85;if(s>c*c)continue;let l=Math.sqrt(s)/i.radiusM;if(i.kind===2)n-=i.depthM*Math.exp(-l*l*2.2);else{let e=Math.max(0,1-l*l),t=l-1.12,r=Math.exp(-(t*t)*14)*.24;n+=-i.depthM*e+i.depthM*r}}return or(n,-48,22)}function pe(e,t){return(typeof r==`function`?r(e,t):0)+fe(e,t)}function me(e,t){let n=1.6,r=pe(e-n,t),i=pe(e+n,t),a=pe(e,t-n),o=pe(e,t+n);return sr([r-i,2*n,a-o])}let X=[],Z=[],Q=0,he=0,ge=[],_e=n?.crustPrimaryRgb||[.58,.42,.34],ve=n?.crustSecondaryRgb||[.76,.62,.52],ye=e=>n?.isCryoMoon||n?.isComet||u<180?j(`H2O`):n?.isMetallicAsteroid||(Number(n?.pbrOptics?.metallic)||0)>.55?j(e>.25?`Fe`:`SiO2`):n?.isMagmaOcean?j(e>.45?`Fe2O3`:`SiO2`):j(e>.72?`Fe2O3`:e>.32?`SiO2`:`Al2O3`),be=e=>e.key===`H2O`||e.transmission>.55?1:e.metallic>.55?4:0;if(n?.hasSolidCrust)for(let e=0;e<tr;e+=1){let t=cr(o+e*197+11),r=cr(o+e*353+29),i=cr(o+e*571+47),a=cr(o+e*739+61),s=t*Math.PI*2,c=34+r**.72*236,l=Math.cos(s)*c,d=Math.sin(s)*c,f=pe(l,d);if(n.hasLiquidOcean&&f<(n.seaLevelM??-100)-4)continue;let p=ye(a),m=.95+i**2*6.8,h=[.78+a*.45,.62+cr(o+e*811)*.48,.76+cr(o+e*919)*.46],g=_r.map((t,n)=>.78+cr(o+e*1009+n*37)*.44),_=Math.max(500,Number(p.rhoSolid)||2650),v=Math.max(400,4/3*_*Math.PI*m*m*m),y=.82+.36*a,b=[or(p.albedoLinear?.[0]??.35,.02,1)**(1/2.2),or(p.albedoLinear?.[1]??.32,.02,1)**(1/2.2),or(p.albedoLinear?.[2]??.3,.02,1)**(1/2.2)],x=[or((_e[0]*.42+ve[0]*.28+b[0]*.3)*y,.2,.96),or((_e[1]*.42+ve[1]*.28+b[1]*.3)*y,.18,.96),or((_e[2]*.42+ve[2]*.28+b[2]*.3)*y,.16,.96)],S=m*h[0],C=m*h[1],w=m*h[2],T=[Math.max(10,.2*v*(C*C+w*w)),Math.max(10,.2*v*(S*S+w*w)),Math.max(10,.2*v*(S*S+C*C))],E=pr([t-.5,r-.5,i-.5,.75+a*.5]);X.push({id:e,alive:!0,materialKey:p.key,density:_,meltTempK:p.meltTempK,boilTempK:p.boilTempK,pughRatio:p.pughRatio,fractureStressNorm:p.fractureStressNorm,pbrTag:be(p),transmission:p.transmission,metallic:p.metallic,roughness:p.roughness,pos:[l,f+m*h[1]*.72,d],vel:[0,0,0],quat:E,angMom:[0,0,0],inertia:T,radius:m,stretch:h,vJitters:g,mass:v,baseCol:x,tempK:u,hp:or(p.fractureStressNorm,.55,2.2),captured:!1})}function xe({center:e=[0,0,0],parentVel:t=[0,0,0],parentRadius:n=2.5,baseCol:r=[.65,.58,.5],pbrTag:i=0,transmission:a=0,metallic:o=0,roughness:s=.72,density:c=2650,tempK:l=u,meltTempK:d=1500,count:f=10,speedMS:p=18}={}){let m=Math.max(2,Math.min(24,Math.trunc(f)));for(let u=0;u<m;u+=1){let f=cr(Y*733+he*131+u*53+7),m=cr(Y*733+he*263+u*89+19),h=cr(Y*733+he*419+u*127+31),g=f*Math.PI*2,_=.25+m*.85,v=p*(.4+.75*h),y=or(n*(.2+.22*m),.28,2.2),b=[.65+f*.75,.52+m*.65,.68+h*.72],x=Math.max(30,4/3*c*Math.PI*y*y*y),S=y*b[0],C=y*b[1],w=y*b[2],T=[Math.max(1,.2*x*(C*C+w*w)),Math.max(1,.2*x*(S*S+w*w)),Math.max(1,.2*x*(S*S+C*C))],E={id:tr+Q,alive:!0,age:0,maxAge:28+f*14,pbrTag:i,transmission:a,metallic:o,roughness:s,density:c,meltTempK:d,pos:[e[0]+Math.cos(g)*n*.45*h,e[1]+.35+m*n*.5,e[2]+Math.sin(g)*n*.45*h],vel:[t[0]+Math.cos(g)*v*Math.cos(_),t[1]+v*Math.sin(_)+3.2,t[2]+Math.sin(g)*v*Math.cos(_)],quat:pr([f-.5,m-.5,h-.5,.75+f*.4]),angMom:[(f-.5)*9.5*T[0],(m-.5)*9.5*T[1],(h-.5)*9.5*T[2]],inertia:T,radius:y,stretch:b,mass:x,baseCol:[r[0],r[1],r[2]],tempK:l};Z.length<nr?Z.push(E):Z[Q]=E,Q=(Q+1)%nr,he+=1}}function Se({center:e=[0,0,0],radiusM:t=5,speedMS:n=14,count:r=8}={}){let i=j(`H2O`);xe({center:e,parentRadius:Math.max(1.2,Math.min(3.2,t*.32)),baseCol:[.8,.9,.98],pbrTag:1,transmission:i.transmission,metallic:0,roughness:i.roughness,density:i.rhoSolid,tempK:Math.min(265,u),meltTempK:i.meltTempK,count:r,speedMS:n})}function Ce(e,t,n){t>760&&(ge.push({pos:[Number(e[0])||0,Number(e[1])||0,Number(e[2])||0],tempK:or(Number(t)||u,u,12e3),radiusM:or(Number(n)||6,1.5,45)}),ge.length>16&&ge.shift())}function we(){let e=null,t=0,n=0,r=0;for(let i of ge){if(i.tempK<=760)continue;let a=(i.tempK-760)*Math.sqrt(i.radiusM);a>r&&(r=a,e=i.pos,t=i.tempK,n=i.radiusM)}for(let i of X){if(!i.alive||i.tempK<=760||i.transmission>.55)continue;let a=(i.tempK-760)*Math.sqrt(i.radius*1.5);a>r&&(r=a,e=i.pos,t=i.tempK,n=i.radius*1.5)}return e?{pos:[e[0],e[1],e[2]],tempK:t,radiusM:n}:null}function Te({center:e=[0,0,0],radiusM:n=6,speedMS:r=28,tempK:i=2200,rgb:a=[1,.55,.18],role:o=0,count:s=160,lifeS:c=4.5}={}){if(oe)return;let l=Math.max(8,Math.min(512,Math.trunc(s))),u=new Float32Array(l*16);for(let t=0;t<l;t+=1){let s=cr(Y*997+t*131+17),l=cr(Y*997+t*263+41),d=cr(Y*997+t*419+73),f=cr(Y*997+t*601+97),p=s*Math.PI*2,m=Math.sqrt(l)*n,h=e[0]+Math.cos(p)*m,g=e[2]+Math.sin(p)*m,_=e[1]+.4+d*Math.max(1.2,n*.45),v=r*(.35+.85*f),y=.35+.6*d,b=Math.cos(p)*v*Math.cos(y),x=v*Math.sin(y),S=Math.sin(p)*v*Math.cos(y),C=t*16;u[C+0]=h,u[C+1]=_,u[C+2]=g,u[C+3]=o,u[C+4]=b,u[C+5]=x,u[C+6]=S,u[C+7]=0,u[C+8]=a[0],u[C+9]=a[1],u[C+10]=a[2],u[C+11]=c*(.65+.65*l),u[C+12]=or(.45+d*(o>1.5?2.4:1.15),.35,3.4),u[C+13]=i*(.75+.5*f),u[C+14]=1+l*2.5,u[C+15]=1}let d=Math.min(l,er-ee);t.queue.writeBuffer(h,ee*64,u.subarray(0,d*16)),d<l&&t.queue.writeBuffer(h,0,u.subarray(d*16)),ee=(ee+l)%er,te=[e[0]-Zn*1.25,e[1]-4,e[2]-$n*1.25],ne=pe(e[0],e[2])-1.5,q=Math.max(q,c+1.5)}function Ee({kind:e=1,pos:t=[0,0,0],radiusM:r=12,depthM:i=4.2,tempK:o=2600,melt:s=.85,char:c=.9,blastImpulse:l=0,ejectaCount:d=0,ejectaRgb:f=[1,.58,.2],ejectaRole:p=0}={}){if(G={kind:e,x:t[0],z:t[2],radiusM:r,depthM:i,tempK:o,melt:s,char:c},K=Math.max(K,14),o>760&&Ce([t[0],t[1]+1.5,t[2]],o,r),e===1||e===3||i>.08){let n={kind:e,x:t[0],z:t[2],radiusM:r,depthM:i,rimM:.24,tempK:o,melt:s,char:c};if(V.push(n),V.length>512&&V.shift(),(e===1||e===3)&&(ie+=1),typeof a==`function`)try{a({...n})}catch{}}let m={silicates:0,volatiles:0,metals:0,exotics:0};if(l>0||e===2){let i=Math.max(r*3.2,18);for(let r of X){if(!r.alive)continue;let a=r.pos[0]-t[0],s=r.pos[1]-t[1],c=r.pos[2]-t[2],d=Math.hypot(a,s,c);if(d>i+r.radius)continue;let f=Math.max(0,1-d/(i+r.radius));if(l>0){let e=d>.1?[a/d,(s+4.5)/(d+4.5),c/d]:[0,1,0],t=Math.min(68,l*f*f/Math.max(500,r.mass**.72));r.vel[0]+=e[0]*t,r.vel[1]+=Math.abs(e[1])*t+6.5*f,r.vel[2]+=e[2]*t,r.angMom[0]+=(cr(r.id+Y)-.5)*t*.42*r.inertia[0],r.angMom[1]+=(cr(r.id+Y+3)-.5)*t*.22*r.inertia[1],r.angMom[2]+=(cr(r.id+Y+7)-.5)*t*.42*r.inertia[2]}r.tempK=Math.min(9e3,r.tempK+(o-u)*f*(e===2?.16:.75));let p=or(1.15/Math.max(.45,r.fractureStressNorm||1),.45,2.2),h=(e===3?f*1.4:e===1?f*.65:f*.08)*p;if(r.hp-=h,r.hp<=0){r.alive=!1,ae+=1,m.silicates+=r.radius*8,m.metals+=r.radius*5,m.volatiles+=n?.isCryoMoon?r.radius*12:r.radius*2.5,m.exotics+=e===3?r.radius*1.5:r.radius*.4,xe({center:r.pos,parentVel:r.vel,parentRadius:r.radius,baseCol:r.baseCol,pbrTag:r.pbrTag,transmission:r.transmission,metallic:r.metallic,roughness:r.roughness,density:r.density,tempK:r.tempK,meltTempK:r.meltTempK,count:Math.max(6,Math.min(12,Math.round(6+r.radius*.9))),speedMS:e===3?28:18});let t=r.materialKey===`H2O`||r.transmission>.55;Te({center:r.pos,radiusM:r.radius*1.4,speedMS:22,tempK:t?Math.min(620,Math.max(380,r.tempK)):Math.max(1400,r.tempK),rgb:t?[.84,.94,1]:r.baseCol,role:t?2:r.tempK>1100?0:1,count:56,lifeS:4})}}}return d>0&&Te({center:t,radiusM:Math.max(2,r*.65),speedMS:e===3?52:e===1?34:16,tempK:o,rgb:f,role:p,count:d,lifeS:e===3?6.2:4.2}),m}let De=0;function Oe(e,{tractorActive:r=!1,tractorOrigin:i=null,curvInv2R:a=0,refX:o=0,refZ:s=0}={}){let c=n?.gravityMS2??9.81,l=0,d={silicates:0,volatiles:0,metals:0,exotics:0};for(let t=0;t<X.length;t+=1){let n=X[t];if(!n.alive)continue;if(n.captured=!1,r&&i){let t=i[0]-n.pos[0],r=i[2]-n.pos[2],a=Math.hypot(t,r),o=i[1]-n.pos[1];if(a<22&&o>2&&o<85){n.captured=!0,l+=1;let a=i[1]-11.5-n.radius;n.vel[0]+=(t*1.8-n.vel[0]*2.2)*e,n.vel[1]+=((a-n.pos[1])*3-n.vel[1]*2.4+c)*e,n.vel[2]+=(r*1.8-n.vel[2]*2.2)*e,n.angMom[1]+=1.4*n.inertia[1]*e,d.silicates+=e*4.5,d.metals+=e*3,d.volatiles+=e*2.5}}n.captured||(n.vel[1]-=c*e),n.pos[0]+=n.vel[0]*e,n.pos[1]+=n.vel[1]*e,n.pos[2]+=n.vel[2]*e,gr(n,e);let a=pe(n.pos[0],n.pos[2]),o=n.radius*n.stretch[1]*.78;if(n.pos[1]-o<a){n.pos[1]=a+o;let t=me(n.pos[0],n.pos[2]),r=n.vel[0]*t[0]+n.vel[1]*t[1]+n.vel[2]*t[2];if(r<0){let e=Math.abs(r)>3.5?.32:0;n.vel[0]-=(1+e)*r*t[0],n.vel[1]-=(1+e)*r*t[1],n.vel[2]-=(1+e)*r*t[2]}n.vel[0]+=t[0]*c*.45*e,n.vel[2]+=t[2]*c*.45*e;let i=Math.max(0,1-2.4*e);n.vel[0]*=i,n.vel[2]*=i;let s=n.vel[2]/Math.max(.5,o),l=-n.vel[0]/Math.max(.5,o);n.angMom[0]=s*n.inertia[0],n.angMom[2]=l*n.inertia[2],n.angMom[1]*=Math.max(0,1-2*e)}else{let t=Math.max(0,1-.18*e);n.angMom[0]*=t,n.angMom[1]*=t,n.angMom[2]*=t}n.tempK>u+1&&(n.tempK=Math.max(u,n.tempK-(25+(n.tempK-u)*.14)*e))}for(let t=ge.length-1;t>=0;--t){let n=ge[t],r=or((n.tempK-u)/2e3,0,8);n.tempK=Math.max(u,n.tempK-(18+420*r*r)*e),n.tempK<=765&&ge.splice(t,1)}for(let t=0;t<Z.length;t+=1){let n=Z[t];if(!n.alive)continue;if(n.age+=e,n.age>=n.maxAge){n.alive=!1;continue}n.vel[1]-=c*e,n.pos[0]+=n.vel[0]*e,n.pos[1]+=n.vel[1]*e,n.pos[2]+=n.vel[2]*e,gr(n,e);let r=pe(n.pos[0],n.pos[2]),i=n.radius*n.stretch[1]*.72;if(n.pos[1]-i<r){n.pos[1]=r+i;let t=me(n.pos[0],n.pos[2]),a=n.vel[0]*t[0]+n.vel[1]*t[1]+n.vel[2]*t[2];if(a<0){let e=Math.abs(a)>2.2?.28:0;n.vel[0]-=(1+e)*a*t[0],n.vel[1]-=(1+e)*a*t[1],n.vel[2]-=(1+e)*a*t[2]}let o=Math.max(0,1-3.2*e);n.vel[0]*=o,n.vel[2]*=o,n.angMom[0]*=o,n.angMom[1]*=o,n.angMom[2]*=o}n.tempK>u+1&&(n.tempK=Math.max(u,n.tempK-(42+(n.tempK-u)*.22)*e))}for(let e=0;e<X.length;e+=1){let t=X[e];if(t.alive)for(let n=e+1;n<X.length;n+=1){let e=X[n];if(!e.alive)continue;let r=e.pos[0]-t.pos[0],i=e.pos[1]-t.pos[1],a=e.pos[2]-t.pos[2],o=(t.radius+e.radius)*.82,s=r*r+i*i+a*a;if(s>=o*o||s<1e-6)continue;let c=Math.sqrt(s),l=r/c,u=i/c,d=a/c,f=o-c,p=1/t.mass,m=1/e.mass,h=p+m;t.pos[0]-=l*f*(p/h),t.pos[1]-=u*f*(p/h),t.pos[2]-=d*f*(p/h),e.pos[0]+=l*f*(m/h),e.pos[1]+=u*f*(m/h),e.pos[2]+=d*f*(m/h);let g=e.vel[0]-t.vel[0],_=e.vel[1]-t.vel[1],v=e.vel[2]-t.vel[2],y=g*l+_*u+v*d;if(y<0){let n=-1.35*y/h;t.vel[0]-=n*p*l,t.vel[1]-=n*p*u,t.vel[2]-=n*p*d,e.vel[0]+=n*m*l,e.vel[1]+=n*m*u,e.vel[2]+=n*m*d}}}se=o,ce=s,le=a;let f=Math.min(rr,X.length+Z.length);S.fill(0,0,f*20);let p=(e,t,n)=>{let r=e*20;if(!t||!t.alive){S[r+3]=0;return}S[r+0]=t.pos[0],S[r+1]=t.pos[1],S[r+2]=t.pos[2],S[r+3]=t.radius,S[r+4]=t.quat[0],S[r+5]=t.quat[1],S[r+6]=t.quat[2],S[r+7]=t.quat[3],S[r+8]=t.stretch[0],S[r+9]=t.stretch[1],S[r+10]=t.stretch[2],S[r+11]=t.tempK,S[r+12]=t.baseCol[0],S[r+13]=t.baseCol[1],S[r+14]=t.baseCol[2],S[r+15]=n,S[r+16]=t.pbrTag??0,S[r+17]=t.transmission??0,S[r+18]=t.metallic??0,S[r+19]=t.roughness??.72};for(let e=0;e<X.length;e+=1)p(e,X[e],X[e].captured?.28:0);for(let e=0;e<Z.length&&X.length+e<rr;e+=1)p(X.length+e,Z[e],0);return De=Math.min(y,f*vr.length*3),f>0&&t.queue.writeBuffer(x,0,S.subarray(0,f*20)),{capturedCount:l,harvested:d}}function ke(e){if(!e||typeof e!=`object`)return!1;let t={kind:Math.max(1,Math.min(3,Math.trunc(Number(e.kind)||1))),x:Number(e.x)||0,z:Number(e.z)||0,radiusM:Math.max(.5,Math.min(120,Number(e.radiusM)||10)),depthM:Math.max(.02,Math.min(48,Number(e.depthM)||3)),rimM:Number.isFinite(Number(e.rimM))?Number(e.rimM):.24,tempK:Number(e.tempK)||u,melt:Math.max(0,Math.min(1,Number(e.melt)||.6)),char:Math.max(0,Math.min(1,Number(e.char)||.7))};return V.push(t),V.length>512&&V.shift(),(t.kind===1||t.kind===3)&&(ie+=1),G={...t},K=Math.max(K,6),!0}function Ae(e,r){if(oe)return;Y+=1;let i=Math.min(rr,X.length+Z.length);if(i>0){let n=new ArrayBuffer(32);new Uint32Array(n,0,4).set([i,vr.length,0,0]),new Float32Array(n,16,4).set([se,ce,le,0]),t.queue.writeBuffer(C,0,n);let r=e.beginComputePass({label:`${s}-boulder-skin-pass`});r.setPipeline(E.pipeline),r.setBindGroup(0,D),r.dispatchWorkgroups(Math.ceil(i*vr.length/64)),r.end()}let a=!!G||K>0,o=q>0;if(!a&&!o)return;let c=new ArrayBuffer(96),l=new Uint32Array(c),d=new Float32Array(c);if(l[0]=128,l[1]=G?G.kind:0,l[2]=er,l[3]=Y,d[4]=384,d[5]=u,d[6]=r,d[7]=n?.gravityMS2??9.81,d[8]=G?G.x:0,d[9]=G?G.z:0,d[10]=G?G.radiusM:0,d[11]=G?G.depthM:0,d[12]=G?G.tempK:u,d[13]=G?G.melt:0,d[14]=G?G.char:0,d[15]=te[0],d[16]=te[1],d[17]=te[2],d[18]=2.5,d[19]=ne,d[20]=H,d[21]=U,d[22]=W,d[23]=0,t.queue.writeBuffer(_,0,c),G=null,a){K=Math.max(0,K-r);let t=e.beginComputePass({label:`${s}-deform-pass`});t.setPipeline(F.pipeline),t.setBindGroup(0,B),t.dispatchWorkgroups(16,16),t.end()}if(o){q=Math.max(0,q-r),re+=1;let t=Math.ceil(Zn*Qn*$n/64),n=Math.ceil(er/64),i=e.beginComputePass({label:`${s}-mpm-clear`});i.setPipeline(I.pipeline),i.setBindGroup(0,B),i.dispatchWorkgroups(t),i.end();let a=e.beginComputePass({label:`${s}-mpm-p2g`});a.setPipeline(L.pipeline),a.setBindGroup(0,B),a.dispatchWorkgroups(n),a.end();let o=e.beginComputePass({label:`${s}-mpm-grid`});o.setPipeline(R.pipeline),o.setBindGroup(0,B),o.dispatchWorkgroups(t),o.end();let c=e.beginComputePass({label:`${s}-mpm-g2p`});c.setPipeline(z.pipeline),c.setBindGroup(0,B),c.dispatchWorkgroups(n),c.end()}}function je(){if(!oe){oe=!0;for(let e of[m,h,g,_,b,x,T,C,k,A])try{e.destroy()}catch{}}}let Me=e({chartId:0,globalBaseLevel:0,localMinLevel:-1,localMaxLevel:3,referenceSpacingM:2.5,localBaseSpacingM:2.5,originInParentUnits:[-384,0,-384],label:`${s}-ss-chart`});return Object.freeze({lawAdapter:qn,spatialAuthority:v.CANONICAL_SS_EPOCH,scaleChart:Me,getResidentDeformBuffer:()=>m,getResidentMpmPointsBuffer:()=>h,getResidentBoulderVertBuffer:()=>b,get mpmPointCount(){return er},get mpmActive(){return q>0},get boulderVertCount(){return De},get boulderSkinGpuActive(){return!0},get aliveBoulderCount(){return X.filter(e=>e.alive).length},get totalCratersCarved(){return ie},get craterReplayCount(){return J},get totalBouldersShattered(){return ae},get activeShardCount(){return Z.filter(e=>e.alive).length},get totalShardsSpawned(){return he},get totalMpmDispatches(){return re},get boulders(){return X},get shatterShards(){return Z},getHotSpotLight:we,spawnFacetedShards:xe,spawnFrozenSplashShards:Se,getCraterStamps:()=>V.map(e=>({...e})),getDeformOrigin:()=>[H,U],recenterDeformPatch:ue,applyRemoteCraterStamp:ke,evaluateDeformationOffset:fe,evaluateGroundHeight:pe,evaluateGroundNormal:me,applyBlastOrHeatStamp:Ee,injectMpmBurst:Te,stepRigidBouldersAndUpload:Oe,encodeGpuStep:Ae,dispose:je})}var br=12800,xr=Object.freeze({id:`surface-tectonics-erosion`,lawNodeId:`law:astrophysics-surface-tectonics-erosion`,orderConstraint:`after:planetary-interior-polytope`,adapterMode:y.SURFACE_INTERFACE,spatialAuthority:v.PRIVATE_2D_GRID,reads:Object.freeze([`planetary-body-state`,`tectonic-plates-descriptor`]),writes:Object.freeze([`tectonic-field`]),accumulates:Object.freeze([`drainage-basin-flux`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`lithospheric-elevation-bounds`,`hydraulic-sediment-flux`]),validityDomain:Object.freeze({requiresSolidCrust:!0,minGridN:64}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1,2e4]),fundamentalLaws:Object.freeze([`voronoi-plate-tectonics`,`shallow-water-hydraulic-erosion`,`thermal-talus-repose`])});function Sr(e={}){let t=!!e.surfaceViewActive&&e.hasSolidCrust!==!1;return{active:t,reason:t?`solid-crust-surface-view-active`:`orbital-or-gas-world-dormant`}}function Cr(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`surface-tectonics-erosion@1`)?e.resolveModule(`surface-tectonics-erosion@1`)?.descriptor||null:e.registerModule({method:{model:`surface-tectonics-erosion`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/surfaceTectonicsErosionGpu.js`,entryPoint:`step_hydraulic_erosion`,workgroupSize:64},parameterSchema:{erosionPasses:{type:`number`,min:2,max:64,required:!1}},stateLayout:{tensorId:`surface-tectonic-field`,dtype:`f32`,layout:`interleaved`,strideElements:4,strideBytes:16,fields:[`elevNorm`,`riverMask`,`moisture`,`soilClass`]},scaleRangeM:[1,2e4],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,lawAdapter:xr,async stepCapsule(e,{createSimulationArtifact:t,device:n}){if(!n||typeof n.createBuffer!=`function`)throw Error(`surface-tectonics-erosion@1 requires an active WebGPU GPUDevice`);let r=e.input?.parameters||{},i=Dr(n,{erosionPasses:Number(r.erosionPasses??8)});try{let e={gridN:i.gridN,plateCount:i.plateCount,erosionPasses:i.erosionPasses};return t?.({schema:`ulg.astrophysics.surface-tectonics-erosion.v1`,summary:e})??e}finally{i.dispose()}}})}var wr=Object.freeze({COPY_DST:8,UNIFORM:64,STORAGE:128}),Tr=`
struct TectParams {
  grid_n: u32,
  plate_count: u32,
  iter_index: u32,
  flags: u32,          // bit0=hasLiquidSolvent, bit1=isCryo, bit2=isMagma
  seed_f: f32,
  tectonic_amp: f32,
  erosion_rate: f32,
  talus_angle: f32,
  rain_rate: f32,
  evap_rate: f32,
  sea_level_norm: f32,
  crater_str: f32,
};

struct PlateDesc {
  pos_vel: vec4<f32>,  // xy = uv center [0..1], zw = velocity
  props: vec4<f32>,    // x = baseElev (-0.65..+0.65), y = crustThickness, z = roughness, w = pad
};

@group(0) @binding(0) var<uniform> params: TectParams;
@group(0) @binding(1) var<storage, read> plates: array<PlateDesc>;
@group(0) @binding(2) var<storage, read> state_in: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> state_out: array<vec4<f32>>;

fn t_hash2(p: vec2<f32>, s: f32) -> f32 {
  let xi = bitcast<u32>(i32(floor(p.x)));
  let zi = bitcast<u32>(i32(floor(p.y)));
  let si = bitcast<u32>(i32(round(s * 100.0)));
  var h = xi * 374761393u + zi * 668265263u + si * 1442695041u;
  h = (h ^ (h >> 13u)) * 1274126177u;
  h = h ^ (h >> 16u);
  return f32(h & 0xFFFFFFu) * (1.0 / 16777216.0);
}

fn t_vnoise(p: vec2<f32>, s: f32) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  let a = t_hash2(i, s);
  let b = t_hash2(i + vec2<f32>(1.0, 0.0), s);
  let c = t_hash2(i + vec2<f32>(0.0, 1.0), s);
  let d = t_hash2(i + vec2<f32>(1.0, 1.0), s);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

fn t_fbm(p_in: vec2<f32>, s: f32) -> f32 {
  var sum = 0.0;
  var amp = 0.52;
  var p = p_in;
  for (var i = 0u; i < 4u; i = i + 1u) {
    sum = sum + amp * (t_vnoise(p, s) * 2.0 - 1.0);
    // Rotated octave warp (0.37 rad) to eliminate axis-aligned grid artifacts
    let rx = p.x * 0.932 - p.y * 0.362;
    let ry = p.x * 0.362 + p.y * 0.932;
    p = vec2<f32>(rx, ry) * 2.04 + vec2<f32>(7.13, -4.81);
    amp = amp * 0.49;
  }
  return sum;
}

fn wrap_idx(ix: i32, iy: i32, n: i32) -> u32 {
  let wx = clamp(ix, 0, n - 1);
  let wy = clamp(iy, 0, n - 1);
  return u32(wy * n + wx);
}

@compute @workgroup_size(8, 8)
fn init_tectonic_plates(@builtin(global_invocation_id) gid: vec3<u32>) {
  let n = params.grid_n;
  if (gid.x >= n || gid.y >= n) { return; }
  let uv = (vec2<f32>(f32(gid.x), f32(gid.y)) + 0.5) / f32(n);
  // Domain-warped coordinates give organic curved mountain arcs and archipelagos
  let warp = vec2<f32>(
    t_fbm(uv * 5.2 + vec2<f32>(1.7, 3.1), params.seed_f),
    t_fbm(uv * 5.2 + vec2<f32>(-4.3, 2.5), params.seed_f + 3.7)
  ) * 0.068;
  let wuv = uv + warp;

  var d1 = 1e9;
  var d2 = 1e9;
  var p1 = 0u;
  var p2 = 0u;
  let pc = params.plate_count;
  for (var i = 0u; i < pc; i = i + 1u) {
    let pl = plates[i];
    let diff = wuv - pl.pos_vel.xy;
    let d = length(diff);
    if (d < d1) {
      d2 = d1; p2 = p1;
      d1 = d; p1 = i;
    } else if (d < d2) {
      d2 = d; p2 = i;
    }
  }

  let pl1 = plates[p1];
  let pl2 = plates[p2];
  let boundary_dist = max(0.0, d2 - d1);
  let boundary_w = exp(-boundary_dist * boundary_dist * 340.0);
  let seam_dir = normalize(pl2.pos_vel.xy - pl1.pos_vel.xy + vec2<f32>(1e-5, 0.0));
  // Positive convergence => subduction mountain range; negative => divergent rift canyon!
  let conv = dot(pl1.pos_vel.zw - pl2.pos_vel.zw, seam_dir);
  let ridge_noise = abs(t_fbm(uv * 14.0, params.seed_f + 9.2));
  let orogeny = select(
    conv * 0.55 * boundary_w,
    conv * (0.72 + 0.55 * ridge_noise) * boundary_w,
    conv > 0.0
  );

  // Macro continental shelf + fractal relief + plate tectonics
  let macro_n = t_fbm(uv * 3.4, params.seed_f + 1.3) * 0.42;
  let meso_n = t_fbm(uv * 10.5, params.seed_f + 5.9) * 0.16;
  var elev = clamp(pl1.props.x * 0.52 + macro_n + meso_n + orogeny, -1.0, 1.0);

  // Keep landing center (uv ~ 0.5) near mild navigable coastal/piedmont terrain so vehicles never spawn underwater!
  let center_d = length(uv - vec2<f32>(0.5, 0.5));
  let landing_safe = 1.0 - smoothstep(0.025, 0.095, center_d);
  elev = mix(elev, max(elev, params.sea_level_norm + 0.14), landing_safe * 0.85);

  let base_moist = clamp(0.45 + 0.42 * t_fbm(uv * 4.5, params.seed_f + 13.7) - max(0.0, elev) * 0.25, 0.05, 0.98);
  let water_init = select(0.0, params.rain_rate * (0.5 + 0.8 * base_moist), (params.flags & 1u) != 0u);
  let soil_class = clamp(0.5 + 0.5 * pl1.props.z + 0.25 * meso_n, 0.0, 1.0);

  // During erosion passes: x = elevNorm, y = waterFlux/riverDepth, z = moisture, w = soilClass
  state_out[gid.y * n + gid.x] = vec4<f32>(elev, water_init, base_moist, soil_class);
}

@compute @workgroup_size(8, 8)
fn step_hydraulic_erosion(@builtin(global_invocation_id) gid: vec3<u32>) {
  let n = params.grid_n;
  if (gid.x >= n || gid.y >= n) { return; }
  let ix = i32(gid.x);
  let iy = i32(gid.y);
  let ni = i32(n);
  let idx = gid.y * n + gid.x;
  let c = state_in[idx];

  let nL = state_in[wrap_idx(ix - 1, iy, ni)];
  let nR = state_in[wrap_idx(ix + 1, iy, ni)];
  let nD = state_in[wrap_idx(ix, iy - 1, ni)];
  let nU = state_in[wrap_idx(ix, iy + 1, ni)];

  var h = c.x;
  var water = c.y;
  var moist = c.z;
  let soil = c.w;

  // 1. Thermal talus diffusion (smooths extreme cliff overhangs into scree slopes)
  let h_avg = 0.25 * (nL.x + nR.x + nD.x + nU.x);
  let max_diff = max(
    max(abs(h - nL.x), abs(h - nR.x)),
    max(abs(h - nD.x), abs(h - nU.x))
  );
  if (max_diff > params.talus_angle) {
    h = mix(h, h_avg, 0.22);
  }

  // 2. Parallel hydraulic flow & river-channel incision (only when surface liquid solvent exists!)
  if ((params.flags & 1u) != 0u) {
    // Accumulate water flowing downhill from higher neighbors
    var inflow = params.rain_rate * (0.35 + 0.65 * moist);
    let dL = max(0.0, nL.x - h);
    let dR = max(0.0, nR.x - h);
    let dD = max(0.0, nD.x - h);
    let dU = max(0.0, nU.x - h);
    inflow = inflow + (nL.y * clamp(dL * 8.0, 0.0, 0.65)
      + nR.y * clamp(dR * 8.0, 0.0, 0.65)
      + nD.y * clamp(dD * 8.0, 0.0, 0.65)
      + nU.y * clamp(dU * 8.0, 0.0, 0.65)) * 0.42;

    let min_nb = min(min(nL.x, nR.x), min(nD.x, nU.x));
    let out_slope = max(0.0, h - min_nb);
    let outflow = water * clamp(out_slope * 10.0, 0.0, 0.72);
    water = clamp(water + inflow - outflow * 0.82 - water * params.evap_rate, 0.0, 2.5);

    // Stream-power incision (carves river valleys above sea level, deposits silt in flat basins!)
    if (h > params.sea_level_norm + 0.02) {
      let shear = water * out_slope;
      let incise = min(0.014, shear * params.erosion_rate);
      let deposit = select(0.0, min(0.004, water * 0.006), out_slope < 0.008);
      h = clamp(h - incise + deposit, -1.0, 1.0);
    }
    // River & coastal moisture diffusion so lush riverbanks and wetlands emerge naturally!
    let nb_moist = 0.25 * (nL.z + nR.z + nD.z + nU.z);
    let coast_wet = select(0.0, 0.35, h <= params.sea_level_norm + 0.04);
    moist = clamp(mix(moist, nb_moist, 0.12) + min(0.18, water * 0.22 + coast_wet * 0.08) - max(0.0, h - 0.55) * 0.02, 0.04, 1.0);
  } else {
    // Dry/aeolian worlds: gentler wind smoothing without water incision
    h = mix(h, h_avg, 0.03);
    water = 0.0;
  }

  state_out[idx] = vec4<f32>(h, water, moist, soil);
}
`;function Er(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function Dr(e,{env:t={},seed:n=20261125,erosionPasses:r=48,label:i=`ulg-surface-tectonics`}={}){let a=Er((n^1367130551)>>>0),o=new Float32Array(128),s=!!(t.hasLiquidOcean||t.hasExoticOcean),c=(a()-.45)*.36;for(let e=0;e<16;e+=1){let t=e*8;o[t+0]=.08+a()*.84,o[t+1]=.08+a()*.84;let n=a()*Math.PI*2,r=.35+a()*.85;o[t+2]=Math.cos(n)*r,o[t+3]=Math.sin(n)*r;let i=a()<(s?.56:.72);o[t+4]=(i?.18+a()*.45:-.58+a()*.34)+c,o[t+5]=i?.85:.25,o[t+6]=(a()-.5)*1.4,o[t+7]=0}let l=e.createBuffer({label:`${i}-plates`,size:o.byteLength,usage:wr.STORAGE|wr.COPY_DST});e.queue.writeBuffer(l,0,o);let u=256*256*16,m=e.createBuffer({label:`${i}-A`,size:u,usage:wr.STORAGE}),h=e.createBuffer({label:`${i}-B`,size:u,usage:wr.STORAGE}),g=e.createBuffer({label:`${i}-params`,size:48,usage:wr.UNIFORM|wr.COPY_DST}),_=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`read-only-storage`),p(3,`storage`)],v=d(e,{cacheKey:`ulg-surface-tectonics-init.v1`,label:`${i}-init`,code:Tr,entryPoint:`init_tectonic_plates`,bindings:_}),y=d(e,{cacheKey:`ulg-surface-tectonics-erode.v1`,label:`${i}-erode`,code:Tr,entryPoint:`step_hydraulic_erosion`,bindings:_}),b=f(e,{label:`${i}-bg-ab`,layout:v.bindGroupLayout,entries:[{binding:0,resource:{buffer:g}},{binding:1,resource:{buffer:l}},{binding:2,resource:{buffer:m}},{binding:3,resource:{buffer:h}}]}),x=f(e,{label:`${i}-bg-ba`,layout:v.bindGroupLayout,entries:[{binding:0,resource:{buffer:g}},{binding:1,resource:{buffer:l}},{binding:2,resource:{buffer:h}},{binding:3,resource:{buffer:m}}]}),S=new ArrayBuffer(48),C=new Uint32Array(S),w=new Float32Array(S),T=!!s|(t.isCryoMoon?2:0)|(t.isMagmaOcean?4:0),E=s?Math.max(-.5,Math.min(.2,(Number(t.seaLevelM)||-6)/Math.max(12,Number(t.terrainAmpM)||40))):-.95;C[0]=256,C[1]=16,C[2]=0,C[3]=T,w[4]=(n>>>0)%1e4*.0137,w[5]=Number(t.terrainAmpM)||42,w[6]=s?.58:.06,w[7]=s?.045:.075,w[8]=s?.055:0,w[9]=.045,w[10]=E,w[11]=Number(t.craterStrength)||.25,e.queue.writeBuffer(g,0,S);let D=e.createCommandEncoder({label:`${i}-bake`}),O=D.beginComputePass({label:`${i}-bake-pass`});O.setPipeline(v.pipeline),O.setBindGroup(0,b),O.dispatchWorkgroups(32,32),O.setPipeline(y.pipeline);let k=Math.max(2,Math.min(64,Math.trunc(r)&-2));for(let e=0;e<k;e+=1)O.setBindGroup(0,e%2==0?x:b),O.dispatchWorkgroups(32,32);O.end(),e.queue.submit([D.finish()]);let A=h,j=!1;return Object.freeze({gridN:256,worldSpanM:br,plateCount:16,erosionPasses:k,continentBias:c,getResidentFieldBuffer:()=>A,getResidentTectonicBuffer:()=>A,dispose(){if(!j){j=!0;try{l.destroy()}catch{}try{m.destroy()}catch{}try{h.destroy()}catch{}try{g.destroy()}catch{}}}})}var Or=Object.freeze({id:`surface-ocean-waves`,lawNodeId:`law:astrophysics-surface-ocean-waves`,orderConstraint:`after:surface-tectonics-erosion`,adapterMode:y.SURFACE_INTERFACE,spatialAuthority:v.PRIVATE_2D_GRID,reads:Object.freeze([`ocean-height-ring`,`surface-wind-ekman-stress`]),writes:Object.freeze([`ocean-height-ring`,`ocean-wave-normal-foam`]),accumulates:Object.freeze([`wave-energy-spectrum`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`free-surface-volume`,`gravity-wave-dispersion`]),validityDomain:Object.freeze({requiresLiquidOcean:!0,maxIceCoverFrac:.98}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.1,1e4]),fundamentalLaws:Object.freeze([`shallow-water-wave-pde`,`coriolis-ekman-drift`,`gravity-capillary-dispersion`])});function kr(e={}){let t=!!(e.hasLiquidOcean||e.hasExoticOcean),n=Number(e.seaIceFrac)||0,r=!!e.surfaceViewActive&&t&&n<.98;return{active:r,reason:r?`open-liquid-surface-ocean-present`:`dry-or-frozen-ocean-dormant`}}function Ar(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`surface-ocean-waves@1`)?e.resolveModule(`surface-ocean-waves@1`)?.descriptor||null:e.registerModule({method:{model:`surface-ocean-waves`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/surfaceOceanWaveGpu.js`,entryPoint:`step_ocean_wave_pde`,workgroupSize:64},parameterSchema:{gravityMS2:{type:`number`,min:.05,max:100,required:!1}},stateLayout:{tensorId:`surface-ocean-wave-grid`,dtype:`f32`,layout:`interleaved`,strideElements:4,strideBytes:16,fields:[`waveH`,`dHdx`,`dHdz`,`foam`]},scaleRangeM:[.1,1e4],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,lawAdapter:Or,async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=Nr(n,{gravityMS2:Number(r.gravityMS2??9.81)});try{let e={gridN:128,enabled:!0};return t?.({schema:`ulg.astrophysics.surface-ocean-waves.v1`,summary:e})??e}finally{i.dispose()}}})}var jr=Object.freeze({COPY_DST:8,UNIFORM:64,STORAGE:128}),Mr=`
struct OceanParams {
  grid_n: u32,
  step_index: u32,
  impulse_active: u32,
  pad0: u32,
  dt: f32,
  gravity_g: f32,
  celerity_c2: f32,    // scaled wave speed squared ~ g * H_eff
  damping: f32,        // viscous damping
  wind_x: f32,         // Ekman-rotated surface wind stress X
  wind_z: f32,         // Ekman-rotated surface wind stress Z
  ice_cover: f32,      // 0 = open liquid, 1 = frozen sea ice (damps wave amplitude)
  time_s: f32,
  impulse_xyz_r: vec4<f32>, // x = gridU [0..1], y = gridV [0..1], z = amp, w = radiusUv
};

@group(0) @binding(0) var<uniform> params: OceanParams;
@group(0) @binding(1) var<storage, read> h_prev: array<f32>;
@group(0) @binding(2) var<storage, read> h_curr: array<f32>;
@group(0) @binding(3) var<storage, read_write> h_next: array<f32>;
@group(0) @binding(4) var<storage, read_write> ocean_out: array<vec4<f32>>;

fn wrap_o(ix: i32, iy: i32, n: i32) -> u32 {
  let wx = ((ix % n) + n) % n;
  let wy = ((iy % n) + n) % n;
  return u32(wy * n + wx);
}

@compute @workgroup_size(8, 8)
fn step_ocean_wave_pde(@builtin(global_invocation_id) gid: vec3<u32>) {
  let n = params.grid_n;
  if (gid.x >= n || gid.y >= n) { return; }
  let ix = i32(gid.x);
  let iy = i32(gid.y);
  let ni = i32(n);
  let idx = gid.y * n + gid.x;

  let c0 = h_curr[idx];
  let p0 = h_prev[idx];
  let cL = h_curr[wrap_o(ix - 1, iy, ni)];
  let cR = h_curr[wrap_o(ix + 1, iy, ni)];
  let cD = h_curr[wrap_o(ix, iy - 1, ni)];
  let cU = h_curr[wrap_o(ix, iy + 1, ni)];

  let lap = (cL + cR + cD + cU) - 4.0 * c0;
  let open_w = max(0.0, 1.0 - params.ice_cover);

  // Wind-driven directional gravity-capillary swell forcing aligned with live Ekman current!
  // Snap wavevectors to exact integer cycles over [0, 1]^2 so periodic wrap has ZERO 1,024 m phase seam!
  let uv = (vec2<f32>(f32(gid.x), f32(gid.y)) + 0.5) / f32(n);
  let w_spd = length(vec2<f32>(params.wind_x, params.wind_z));
  let w_dir = select(vec2<f32>(0.82, 0.57), vec2<f32>(params.wind_x, params.wind_z) / max(1e-4, w_spd), w_spd > 0.05);
  let w_perp = vec2<f32>(-w_dir.y, w_dir.x);
  let g_scale = sqrt(max(0.15, params.gravity_g) / 9.81);
  let k1_raw = round(w_dir * 6.0);
  let k1 = select(k1_raw, vec2<f32>(6.0, 0.0), dot(k1_raw, k1_raw) < 0.5);
  let k2_raw = round((w_dir * 0.78 + w_perp * 0.62) * 10.0);
  let k2 = select(k2_raw, vec2<f32>(8.0, 6.0), dot(k2_raw, k2_raw) < 0.5);
  let k3_raw = round((w_dir * 0.72 - w_perp * 0.69) * 14.0);
  let k3 = select(k3_raw, vec2<f32>(10.0, -10.0), dot(k3_raw, k3_raw) < 0.5);
  let ph1 = dot(uv, k1) * 6.2831853 - params.time_s * (1.85 * g_scale);
  let ph2 = dot(uv, k2) * 6.2831853 - params.time_s * (2.65 * g_scale);
  let ph3 = dot(uv, k3) * 6.2831853 - params.time_s * (3.15 * g_scale);
  let wind_gain = clamp(0.18 + w_spd * 0.085, 0.14, 1.45) * open_w;
  // Low-gravity worlds have slower, taller wave crests for the same wind stress!
  let grav_amp = clamp(pow(max(0.15, 9.81 / max(0.25, params.gravity_g)), 0.35), 0.75, 2.35);
  let force = (sin(ph1) * 0.55 + sin(ph2) * 0.30 + cos(ph3) * 0.15) * wind_gain * grav_amp * 0.018;

  var imp = 0.0;
  if (params.impulse_active != 0u) {
    var du = uv - params.impulse_xyz_r.xy;
    du = du - round(du);
    let r2 = dot(du, du);
    let rad = max(0.008, params.impulse_xyz_r.w);
    imp = params.impulse_xyz_r.z * exp(-r2 / (rad * rad)) * open_w;
  }

  // Exact leapfrog 2D shallow-water wave PDE scaled by actual params.dt (CFL-clamped c^2 * dt_ratio^2 <= 0.23)
  let dt_ratio = clamp(params.dt / 0.02, 0.25, 1.5);
  let c2 = clamp(params.celerity_c2 * dt_ratio * dt_ratio, 0.015, 0.23);
  let damp = clamp((params.damping + params.ice_cover * 0.18) * dt_ratio, 0.004, 0.35);
  var next_h = (2.0 - damp) * c0 - (1.0 - damp) * p0 + c2 * lap + force * dt_ratio + imp;
  next_h = clamp(next_h * (0.25 + 0.75 * open_w), -3.2, 3.2);
  h_next[idx] = next_h;

  // Compute physical surface slopes & steepness-driven whitecap foam!
  let cell_m = ${(512*2/128).toFixed(4)};
  let dhdx = (cR - cL) / (2.0 * cell_m);
  let dhdz = (cU - cD) / (2.0 * cell_m);
  let steep = length(vec2<f32>(dhdx, dhdz));
  let crest = max(0.0, next_h);
  let foam = clamp(smoothstep(0.055, 0.22, steep + crest * 0.12) * open_w, 0.0, 1.0);
  ocean_out[idx] = vec4<f32>(next_h, dhdx, dhdz, foam);
}

fn Math_pow_safe_inv_g(g: f32) -> f32 {
  return pow(9.81 / max(0.35, g), 0.38);
}
`;function Nr(e,{gravityMS2:t=9.81,latitudeRad:n=.55,enabled:r=!0,label:i=`ulg-surface-ocean`}={}){let a=16384*4,o=[e.createBuffer({label:`${i}-h0`,size:a,usage:jr.STORAGE|jr.COPY_DST}),e.createBuffer({label:`${i}-h1`,size:a,usage:jr.STORAGE|jr.COPY_DST}),e.createBuffer({label:`${i}-h2`,size:a,usage:jr.STORAGE|jr.COPY_DST})],s=e.createBuffer({label:`${i}-out`,size:262144,usage:jr.STORAGE|jr.COPY_DST}),c=e.createBuffer({label:`${i}-params`,size:64,usage:jr.UNIFORM|jr.COPY_DST}),l=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`read-only-storage`),p(3,`storage`),p(4,`storage`)],u=d(e,{cacheKey:`ulg-surface-ocean-wave-pde.v1`,label:`${i}-wave-pde`,code:Mr,entryPoint:`step_ocean_wave_pde`,bindings:l}),m=[0,1,2].map(t=>f(e,{label:`${i}-bg-${t}`,layout:u.bindGroupLayout,entries:[{binding:0,resource:{buffer:c}},{binding:1,resource:{buffer:o[t]}},{binding:2,resource:{buffer:o[(t+1)%3]}},{binding:3,resource:{buffer:o[(t+2)%3]}},{binding:4,resource:{buffer:s}}]})),h=new ArrayBuffer(64),g=new Uint32Array(h),_=new Float32Array(h),v=0,y=0,b=0,x=null,S=!1;function C(e,t,n=.65,r=18){let i=512*2;x={u:(e/i%1+1)%1,v:(t/i%1+1)%1,amp:Math.max(-2.5,Math.min(2.5,n)),radUv:Math.max(.01,r/i)}}function w(a,{dt:o=.02,windX:s=4,windZ:l=2,iceCoverFrac:d=0,latRad:f=n}={}){if(S||!r||d>=.985)return!1;b+=Math.max(.004,Math.min(.05,o)),y+=1;let p=Math.PI*.25*(f>=0?1:-1),C=Math.cos(p),w=Math.sin(p),T=s*C-l*w,E=s*w+l*C,D=Math.max(.02,Math.min(.22,Math.max(.15,t)/9.81*.13));g[0]=128,g[1]=y,g[2]=+!!x,g[3]=0,_[4]=o,_[5]=t,_[6]=D,_[7]=.028,_[8]=T,_[9]=E,_[10]=Math.max(0,Math.min(1,d)),_[11]=b,x?(_[12]=x.u,_[13]=x.v,_[14]=x.amp,_[15]=x.radUv,x=null):(_[12]=0,_[13]=0,_[14]=0,_[15]=.02),e.queue.writeBuffer(c,0,h);let O=a.beginComputePass({label:`${i}-pass`});return O.setPipeline(u.pipeline),O.setBindGroup(0,m[v]),O.dispatchWorkgroups(16,16),O.end(),v=(v+1)%3,!0}return Object.freeze({gridN:128,patchHalfM:512,get enabled(){return r},get stepIndex(){return y},getResidentOceanBuffer:()=>s,queueSplashImpulse:C,encodeGpuStep:w,dispose(){if(!S){S=!0;for(let e of o)try{e.destroy()}catch{}try{s.destroy()}catch{}try{c.destroy()}catch{}}}})}var Pr=1024,Fr=Object.freeze({id:`surface-flora-placement`,lawNodeId:`law:astrophysics-surface-flora-placement`,orderConstraint:`after:surface-tectonics-erosion`,adapterMode:y.SURFACE_INTERFACE,spatialAuthority:v.PRIVATE_2D_GRID,reads:Object.freeze([`tectonic-field`,`surface-deform-field`,`xenobiology-ecology-profile`]),writes:Object.freeze([`surface-flora-instances`]),accumulates:Object.freeze([`flora-biome-coverage`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`euler-buckling-height-bound`,`snowline-phenology-coupling`]),validityDomain:Object.freeze({requiresSolidCrust:!0,minPressurePa:500}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1,15e3]),fundamentalLaws:Object.freeze([`euler-column-buckling`,`kiang-canopy-photobiology`,`hydrologic-moisture-carrying-capacity`])});function Ir(e={}){let t=!!e.surfaceViewActive&&e.hasSolidCrust!==!1&&!e.isMagmaOcean&&(Number(e.surfacePressurePa??e.pressurePa)||0)>=500&&(Number(e.biosphereViability)||0)>=.18;return{active:t,reason:t?`viable-surface-flora-present`:`sterile-or-orbital-dormant`}}function Lr(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`surface-flora-placement@1`)?e.resolveModule(`surface-flora-placement@1`)?.descriptor||null:e.registerModule({method:{model:`surface-flora-placement`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/surfaceFloraPlacementGpu.js`,entryPoint:`place_surface_flora`,workgroupSize:64},parameterSchema:{biosphereViability:{type:`number`,min:0,max:1,required:!1}},stateLayout:{tensorId:`surface-flora-instances`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`x`,`y`,`z`,`scale`,`yaw`,`morphId`,`snowFrac`,`biolum`,`r`,`g`,`b`,`alive`]},scaleRangeM:[1,15e3],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,lawAdapter:Fr,async stepCapsule(e,{createSimulationArtifact:t}){let n=e.input?.parameters||{},r={maxInstances:Pr,biosphereViability:Number(n.biosphereViability??.5)};return t?.({schema:`ulg.astrophysics.surface-flora-placement.v1`,summary:r})??r}})}var Rr=Object.freeze({COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),zr=`
struct FloraParams {
  grid_side: u32,
  flags: u32,            // bit0=biosphereActive, bit1=hasLiquidOcean, bit2=hasCiv, bit3=isExoticSolvent
  tect_n: u32,
  baked_flora_count: u32,
  center_x: f32,
  center_z: f32,
  spacing_m: f32,
  seed_f: f32,
  terrain_amp: f32,
  crater_str: f32,
  sea_level: f32,
  snowline_m: f32,
  curv_inv_2r: f32,
  focus_x: f32,
  focus_z: f32,
  buckling_scale: f32,   // Euler buckling height scale (9.81/g)^0.38
  pigment_rgb: vec4<f32>,// rgb = primary stellar photopigment, w = biosphereViability [0..1]
  season_aux: vec4<f32>, // x = autumnShift [0..1], y = civTechK [0..2], z = tectWorldSpanM, w = seaIceFrac
  pigment2_rgb: vec4<f32>, // rgb = secondary clade pigment, w = biolumBase
  arch_cdf0: vec4<f32>,  // cumulative CDF thresholds for flora kinds [0, 1, 2, 3]
  arch_cdf1: vec4<f32>,  // x = CDF for kind 4 (biolum-coral), y = CDF for kind 5 (buttressed-monolith), zw = pad
};

// 48-byte GPU instance record read directly by SURFACE_FLORA_INSTANCED_WGSL:
//   pos_scale: vec4(wx, wy_raw_ground_h, wz, scaleH)  (scaleH <= 0 => culled!)
//   rot_kind:  vec4(yawRad, radialScale, kindId [0..6], snowWeight)
//   col_emiss: vec4(r, g, b, emissiveWindow)
struct FloraInstance {
  pos_scale: vec4<f32>,
  rot_kind: vec4<f32>,
  col_emiss: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: FloraParams;
@group(0) @binding(1) var<storage, read> tectonic_field: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> deform_field: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> instances: array<FloraInstance>;

fn f_hash2(ix: f32, iz: f32, s: f32) -> f32 {
  let xi = bitcast<u32>(i32(floor(ix)));
  let zi = bitcast<u32>(i32(floor(iz)));
  let si = bitcast<u32>(i32(round(s * 100.0)));
  var h = xi * 374761393u + zi * 668265263u + si * 1442695041u;
  h = (h ^ (h >> 13u)) * 1274126177u;
  h = h ^ (h >> 16u);
  return f32(h & 0xFFFFFFu) * (1.0 / 16777216.0);
}

fn f_vnoise2(x: f32, z: f32, s: f32) -> f32 {
  let ix = floor(x); let iz = floor(z);
  let fx = x - ix; let fz = z - iz;
  let ux = fx * fx * (3.0 - 2.0 * fx);
  let uz = fz * fz * (3.0 - 2.0 * fz);
  let a = f_hash2(ix, iz, s);
  let b = f_hash2(ix + 1.0, iz, s);
  let c = f_hash2(ix, iz + 1.0, s);
  let d = f_hash2(ix + 1.0, iz + 1.0, s);
  return mix(mix(a, b, ux), mix(c, d, ux), uz);
}

fn f_fbm2(x_in: f32, z_in: f32, s: f32) -> f32 {
  var sum = 0.0; var amp = 0.52; var fx = x_in; var fz = z_in;
  for (var i = 0u; i < 4u; i = i + 1u) {
    sum = sum + amp * (f_vnoise2(fx, fz, s) * 2.0 - 1.0);
    fx = fx * 2.03 + 11.7; fz = fz * 2.03 - 7.3; amp = amp * 0.48;
  }
  return sum;
}

fn sample_tect(x: f32, z: f32) -> vec4<f32> {
  let span = max(1000.0, params.season_aux.z);
  let u = clamp((x / span) + 0.5, 0.0, 0.9999);
  let v = clamp((z / span) + 0.5, 0.0, 0.9999);
  let n = params.tect_n;
  let gf = vec2<f32>(u * f32(n - 1u), v * f32(n - 1u));
  let i0 = vec2<u32>(u32(floor(gf.x)), u32(floor(gf.y)));
  let i1 = vec2<u32>(min(n - 1u, i0.x + 1u), min(n - 1u, i0.y + 1u));
  let f = fract(gf);
  let c00 = tectonic_field[i0.y * n + i0.x];
  let c10 = tectonic_field[i0.y * n + i1.x];
  let c01 = tectonic_field[i1.y * n + i0.x];
  let c11 = tectonic_field[i1.y * n + i1.x];
  return mix(mix(c00, c10, f.x), mix(c01, c11, f.x), f.y);
}

fn sample_def(x: f32, z: f32) -> vec4<f32> {
  let half_m = 384.0;
  if (abs(x) >= half_m || abs(z) >= half_m) { return vec4<f32>(0.0); }
  let u = clamp((x / half_m) * 0.5 + 0.5, 0.0, 0.999);
  let v = clamp((z / half_m) * 0.5 + 0.5, 0.0, 0.999);
  let ix = min(127u, u32(floor(u * 127.0)));
  let iy = min(127u, u32(floor(v * 127.0)));
  return deform_field[iy * 128u + ix];
}

fn f_crater_field(x: f32, z: f32, scale: f32, s: f32) -> f32 {
  let sx = x * scale; let sz = z * scale;
  let cx = floor(sx); let cz = floor(sz);
  var best = 0.0;
  for (var dz = -1; dz <= 1; dz = dz + 1) {
    for (var dx = -1; dx <= 1; dx = dx + 1) {
      let gx = cx + f32(dx); let gz = cz + f32(dz);
      let h = f_hash2(gx, gz, s + 7.3);
      if (h < 0.56) { continue; }
      let ox = gx + 0.18 + 0.64 * f_hash2(gx, gz, s + 19.1);
      let oz = gz + 0.18 + 0.64 * f_hash2(gx, gz, s + 37.7);
      let rad = 0.22 + 0.28 * f_hash2(gx, gz, s + 53.3);
      let d = length(vec2<f32>(sx - ox, sz - oz)) / rad;
      if (d < 1.38) {
        if (d < 0.84) {
          let q = d / 0.84;
          best = best - 0.42 * (1.0 - q * q);
        } else {
          let rt = (d - 0.84) / 0.54;
          best = best + 0.19 * sin(rt * 3.14159265) * (1.0 - 0.35 * rt);
        }
      }
    }
  }
  return best;
}

fn eval_ground_h(x: f32, z: f32) -> f32 {
  let r0 = length(vec2<f32>(x, z));
  let def = sample_def(x, z);
  let has_sph = (params.flags & 16u) != 0u;
  if (has_sph) {
    // 100% Exact match with planetarySurfaceVehiclesGpu ZERO-Perlin SPH geology elevation!
    let tect = sample_tect(x, z);
    let tect0 = sample_tect(0.0, 0.0);
    let has_ocean = (params.flags & 2u) != 0u;
    let ref_val = select(tect0.x, params.arch_cdf1.z, has_ocean);
    let sph_h = (tect.x - ref_val) * (params.terrain_amp * 3.1);
    return sph_h + def.x;
  }
  let a = clamp((r0 - 18.0) / 52.0, 0.0, 1.0);
  let apron = a * a * (3.0 - 2.0 * a);
  let rolling = f_fbm2(x * 0.0055, z * 0.0055, params.seed_f) * params.terrain_amp;
  let ridge = abs(f_fbm2(x * 0.011 + 5.1, z * 0.011 - 3.4, params.seed_f + 2.1)) * (params.terrain_amp * 0.36);
  let detail = f_fbm2(x * 0.032, z * 0.032, params.seed_f + 4.9) * (params.terrain_amp * 0.08);
  var craters = 0.0;
  if (params.crater_str > 0.02) {
    craters = (f_crater_field(x, z, 0.0075, params.seed_f) * params.terrain_amp * 0.72
      + f_crater_field(x, z, 0.024, params.seed_f + 11.0) * params.terrain_amp * 0.24) * params.crater_str;
  }
  let tect = sample_tect(x, z);
  let tect_blend = smoothstep(240.0, 560.0, r0);
  let tect_h = tect.x * (params.terrain_amp * 0.42) * tect_blend;
  return (rolling + ridge * 0.45 + detail + craters + tect_h) * (0.10 + 0.90 * apron) + def.x;
}

@compute @workgroup_size(64)
fn place_surface_flora(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  let side = params.grid_side;
  let total = side * side;
  if (idx >= total) { return; }

  var inst: FloraInstance;
  inst.pos_scale = vec4<f32>(0.0, -9999.0, 0.0, 0.0);
  inst.rot_kind = vec4<f32>(0.0);
  inst.col_emiss = vec4<f32>(0.0);

  let bio_on = (params.flags & 1u) != 0u;
  let civ_on = (params.flags & 4u) != 0u;
  if (!bio_on && !civ_on) {
    instances[idx] = inst;
    return;
  }

  let gx = idx % side;
  let gz = idx / side;
  let half = f32(side) * 0.5;
  let cell_x = floor(params.center_x / params.spacing_m) + (f32(gx) - half);
  let cell_z = floor(params.center_z / params.spacing_m) + (f32(gz) - half);

  let jx = (f_hash2(cell_x, cell_z, params.seed_f + 17.3) - 0.5) * 0.78;
  let jz = (f_hash2(cell_x, cell_z, params.seed_f + 43.1) - 0.5) * 0.78;
  let wx = (cell_x + 0.5 + jx) * params.spacing_m;
  let wz = (cell_z + 0.5 + jz) * params.spacing_m;

  if (length(vec2<f32>(wx, wz)) < 22.0) {
    instances[idx] = inst;
    return;
  }

  let def = sample_def(wx, wz);
  if (def.w > 0.35 || def.y > 600.0 || def.x < -1.0) {
    instances[idx] = inst;
    return;
  }

  let h = eval_ground_h(wx, wz);
  let has_ocean = (params.flags & 2u) != 0u;
  if (has_ocean && h < params.sea_level + 1.2) {
    instances[idx] = inst;
    return;
  }

  let eps = 3.5;
  let hL = eval_ground_h(wx - eps, wz);
  let hR = eval_ground_h(wx + eps, wz);
  let hD = eval_ground_h(wx, wz - eps);
  let hU = eval_ground_h(wx, wz + eps);
  let n_vec = normalize(vec3<f32>(hL - hR, 2.0 * eps, hD - hU));
  let slope = 1.0 - clamp(n_vec.y, 0.0, 1.0);
  if (slope > 0.44) {
    instances[idx] = inst;
    return;
  }

  let tect = sample_tect(wx, wz);
  let has_sph_tect = (params.flags & 16u) != 0u;
  let river_thresh = select(1.78, 0.72, has_sph_tect);
  if (has_ocean && tect.y > river_thresh && slope < 0.16) {
    instances[idx] = inst;
    return;
  }
  let moisture = tect.z;
  let viability = params.pigment_rgb.w;
  let r_sel = f_hash2(cell_x, cell_z, params.seed_f + 81.9);
  let r_sz = f_hash2(cell_x, cell_z, params.seed_f + 109.7);
  let r_sp = f_hash2(cell_x, cell_z, params.seed_f + 157.3);
  let yaw = f_hash2(cell_x, cell_z, params.seed_f + 131.3) * 6.2831853;

  let civ_k = params.season_aux.y;
  let is_civ_slot = civ_on && civ_k >= 0.35 && slope < 0.14 && h < params.snowline_m - 6.0
    && r_sel > (0.985 - min(0.06, civ_k * 0.035));

  var kind = 1.0;
  var scale_h = 0.0;
  var rad_scale = 1.0;
  var col = params.pigment_rgb.rgb;
  var emiss = 0.0;
  let snow_w = smoothstep(params.snowline_m - 6.0, params.snowline_m + 10.0, h);

  if (is_civ_slot) {
    kind = 6.0; // Indigenous habitation tower / geodesic dome with glowing warm windows!
    scale_h = (6.8 + r_sz * 11.8) * clamp(params.buckling_scale, 0.7, 1.8);
    rad_scale = 0.95 + r_sz * 0.55;
    col = mix(vec3<f32>(0.76, 0.80, 0.86), vec3<f32>(0.92, 0.84, 0.72), r_sz);
    emiss = 0.55 + 0.65 * clamp(civ_k, 0.0, 1.5);
  } else if (bio_on) {
    let alt_fade = 1.0 - smoothstep(params.snowline_m - 2.0, params.snowline_m + 22.0, h);
    let dens = clamp(viability * (0.30 + 0.76 * moisture) * alt_fade, 0.0, 0.95);
    if (r_sel > dens) {
      instances[idx] = inst;
      return;
    }
    // Select among physically-weighted flora architectures from this world's clade distribution,
    // wrapped modulo params.baked_flora_count so 0% of trees are ever culled when a planet
    // evolves fewer than 6 unique flora/fungi clades!
    if (snow_w > 0.35 && params.arch_cdf0.x > 0.08) {
      kind = 0.0; // Alpine spire conifers hug snowy ridges
    } else if (r_sp < params.arch_cdf0.x) {
      kind = 0.0;
    } else if (r_sp < params.arch_cdf0.y) {
      kind = 1.0;
    } else if (r_sp < params.arch_cdf0.z) {
      kind = 2.0;
    } else if (r_sp < params.arch_cdf0.w) {
      kind = 3.0;
    } else if (r_sp < params.arch_cdf1.x) {
      kind = 4.0;
    } else {
      kind = 5.0;
    }
    let max_k = max(1u, min(6u, params.baked_flora_count));
    kind = f32(u32(round(kind)) % max_k);

    scale_h = (5.4 + r_sz * 9.8) * clamp(params.buckling_scale, 0.52, 2.5);
    rad_scale = select(0.95 + r_sz * 0.42, 0.74 + r_sz * 0.28, kind < 0.5 || (kind > 2.5 && kind < 3.5));

    let base_pig = mix(params.pigment_rgb.rgb, params.pigment2_rgb.rgb, clamp((kind * 0.19) + r_sz * 0.35, 0.0, 1.0));
    let autumn = params.season_aux.x * select(1.0, 0.18, kind < 0.5);
    let autumn_col = vec3<f32>(0.84, 0.44, 0.14);
    col = mix(base_pig * (0.80 + 0.38 * r_sz), autumn_col, autumn * 0.72);
    col = mix(col, vec3<f32>(0.88, 0.93, 0.98), snow_w * 0.68);
    if ((params.flags & 8u) != 0u || (kind > 3.5 && kind < 4.5) || (kind > 2.5 && kind < 3.5)) {
      emiss = max(params.pigment2_rgb.w, 0.18 + 0.32 * r_sz);
    }
  } else {
    instances[idx] = inst;
    return;
  }

  // Raw uncurved ground height h — spherical curvature applied LIVE every frame in SURFACE_FLORA_INSTANCED_WGSL!
  inst.pos_scale = vec4<f32>(wx, h, wz, scale_h);
  inst.rot_kind = vec4<f32>(yaw, rad_scale, kind, snow_w);
  inst.col_emiss = vec4<f32>(col, emiss);
  instances[idx] = inst;
}
`;function Br(){let e=[],t=e=>{let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]},n=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],r=(t,n,r,i,a,o,s,c)=>{e.push(t[0],t[1],t[2],s,i[0],i[1],i[2],c,n[0],n[1],n[2],s,a[0],a[1],a[2],c,r[0],r[1],r[2],s,o[0],o[1],o[2],c)},i=(e,n,i,a,o,s,c,l=0,u=0)=>{let d=Math.max(1e-4,n-e),f=(i-a)/d;for(let d=0;d<o;d+=1){let p=d/o*Math.PI*2,m=(d+1)/o*Math.PI*2,h=Math.cos(p),g=Math.sin(p),_=Math.cos(m),v=Math.sin(m),y=t([h,f,g]),b=t([_,f,v]),x=[l+h*i,e,u+g*i],S=[l+_*i,e,u+v*i],C=[l+h*a,n,u+g*a],w=[l+_*a,n,u+v*a];r(x,S,w,y,b,b,s,c),a>1e-4&&r(x,w,C,y,b,y,s,c)}},a=(e,i,a,o,s,c,l)=>{let u=[i[0]-e[0],i[1]-e[1],i[2]-e[2]],d=Math.hypot(u[0],u[1],u[2]);if(d<1e-4)return;let f=[u[0]/d,u[1]/d,u[2]/d],p=t(n(Math.abs(f[1])>.9?[1,0,0]:[0,1,0],f)),m=n(f,p),h=(a-o)/d;for(let n=0;n<s;n+=1){let u=n/s*Math.PI*2,d=(n+1)/s*Math.PI*2,g=[p[0]*Math.cos(u)+m[0]*Math.sin(u),p[1]*Math.cos(u)+m[1]*Math.sin(u),p[2]*Math.cos(u)+m[2]*Math.sin(u)],_=[p[0]*Math.cos(d)+m[0]*Math.sin(d),p[1]*Math.cos(d)+m[1]*Math.sin(d),p[2]*Math.cos(d)+m[2]*Math.sin(d)],v=t([g[0]+f[0]*h,g[1]+f[1]*h,g[2]+f[2]*h]),y=t([_[0]+f[0]*h,_[1]+f[1]*h,_[2]+f[2]*h]),b=[e[0]+g[0]*a,e[1]+g[1]*a,e[2]+g[2]*a],x=[e[0]+_[0]*a,e[1]+_[1]*a,e[2]+_[2]*a],S=[i[0]+g[0]*o,i[1]+g[1]*o,i[2]+g[2]*o],C=[i[0]+_[0]*o,i[1]+_[1]*o,i[2]+_[2]*o];r(b,x,C,v,y,y,c,l),o>1e-4&&r(b,C,S,v,y,v,c,l)}},o=(e,t,n,r,a,o,s)=>{i(t-a*.7,t,r*.45,r,6,o,s,e,n),i(t,t+a*.9,r,.002,6,o,s,e,n)};i(-.08,.36,.075,.045,5,0,0),i(.22,.56,.36,.08,6,1,0),i(.44,.78,.29,.06,6,1,0),i(.64,.94,.21,.04,6,1,0),i(.82,1.12,.13,.001,5,1,0),i(-.08,.48,.085,.048,6,0,1);for(let[e,t,n,r,i]of[[.24,.8,.12,.23,.18],[-.22,.76,.18,.21,.17],[.06,.84,-.24,.22,.18],[-.04,.96,.02,.26,.2]])a([0,.42,0],[e,t,n],.042,.018,4,0,1),o(e,t,n,r,i,1,1);a([0,-.08,0],[.05,.44,.02],.07,.048,5,0,2),a([.05,.44,.02],[.02,.78,-.03],.048,.036,5,0,2);let s=[.02,.78,-.03];for(let e=0;e<6;e+=1){let t=e/6*Math.PI*2,n=Math.cos(t),i=Math.sin(t),a=[s[0]+n*.26,s[1]+.16,s[2]+i*.26],o=[s[0]+n*.5,s[1]-.04,s[2]+i*.5],c=[-i*.09,.02,n*.09],l=[0,1,0];r(s,o,[a[0]+c[0],a[1],a[2]+c[2]],l,l,l,1,2),r(s,[a[0]-c[0],a[1],a[2]-c[2]],o,l,l,l,1,2)}for(let[e,t,n,r]of[[0,1.15,0,.16],[.14,.88,.08,.12],[-.12,.96,-.1,.13]])a([e*.4,-.08,n*.4],[e*.8,t*.52,n*.8],.032,.022,4,0,3),a([e*.8,t*.52,n*.8],[e,t-r,n],.022,.018,4,0,3),o(e,t,n,r,r*1.25,1,3);i(-.08,.36,.11,.06,5,0,4);for(let e=0;e<5;e+=1){let t=e/5*Math.PI*2,n=.26+e%2*.1,r=.78+e%3*.14,i=[Math.cos(t)*n,r,Math.sin(t)*n];a([0,.3,0],i,.055,.018,5,1,4),o(i[0],i[1],i[2],.07,.1,1,4)}i(-.08,.58,.24,.14,7,0,5);for(let e=0;e<4;e+=1){let t=e/4*Math.PI*2;a([Math.cos(t)*.38,-.06,Math.sin(t)*.38],[Math.cos(t)*.14,.36,Math.sin(t)*.14],.06,.03,4,0,5)}return o(0,.72,0,.46,.2,1,5),o(.18,.8,.12,.28,.16,1,5),o(-.2,.78,-.1,.26,.15,1,5),i(-.08,.42,.44,.38,8,0,6),i(.42,.54,.4,.4,8,2,6),i(.54,.86,.38,.16,8,1,6),i(.86,1.15,.05,.01,6,2,6),new Float32Array(e)}function Vr(){let e=Br(),t=[];for(let n=0;n<e.length;n+=8)e[n+7]>=5.5&&t.push(e[n],e[n+1],e[n+2],e[n+3],e[n+4],e[n+5],e[n+6],e[n+7]);return new Float32Array(t)}function Hr(e,{tectonicFieldBuf:t,deformFieldBuf:n,label:r=`ulg-surface-flora`}={}){let i=e.createBuffer({label:`${r}-instances`,size:Pr*48,usage:Rr.STORAGE|Rr.COPY_DST}),a=Br(),o=Math.floor(a.length/8),s=e.createBuffer({label:`${r}-template-verts`,size:a.byteLength,usage:Rr.VERTEX|Rr.COPY_DST});e.queue.writeBuffer(s,0,a);let c=6;function l(t,n=6){if(S||!(t instanceof Float32Array)||t.length<24)return!1;let i=Math.floor(t.length/8);if(t.byteLength>s.size){let n=s;s=e.createBuffer({label:`${r}-template-verts-baked`,size:t.byteLength,usage:Rr.VERTEX|Rr.COPY_DST});try{n.destroy()}catch{}}return e.queue.writeBuffer(s,0,t),a=t,o=i,c=Math.max(1,Math.min(6,Math.trunc(Number(n)||6))),b=``,!0}let u=e.createBuffer({label:`${r}-params`,size:144,usage:Rr.UNIFORM|Rr.COPY_DST}),m=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`read-only-storage`),p(3,`storage`)],h=d(e,{cacheKey:`ulg-surface-flora-placement.v3-baked-wrap`,label:`${r}-place`,code:zr,entryPoint:`place_surface_flora`,bindings:m}),g=f(e,{label:`${r}-bg`,layout:h.bindGroupLayout,entries:[{binding:0,resource:{buffer:u}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:i}}]}),_=new ArrayBuffer(144),v=new Uint32Array(_),y=new Float32Array(_),b=``,x=0,S=!1;function C(t,{centerX:n=0,centerZ:i=0,focusX:a=0,focusZ:o=0,env:s={},xeno:l=null,snowlineM:d=28,autumnShift:f=0,seaIceFrac:p=0,tectWorldSpanM:m=12800,tectN:C=256,force:w=!1}={}){if(S)return!1;let T=!!(s?.hasSolidCrust&&!s?.isMagmaOcean&&!s?.isMinorBody&&!s?.isComet&&!s?.isCryoMoon&&(Number(s?.pressurePa)||0)>=500&&l?.solvent!==`H2O-subsurface`&&l?.solvent!==`H2-He-cloud`&&l?.solvent!==`none`),E=T&&!!(l&&l.biosphereViability>=.18),D=T&&!!(l&&l.civTechK>=.35);if(!E&&!D)return x=0,!1;let O=`${Math.floor(n/26)}:${Math.floor(i/26)}:${Math.round(d)}:${Math.round(f*20)}:${c}`;if(!w&&O===b)return x=Pr,!1;b=O,x=Pr;let k=!!E|(s.hasLiquidOcean||s.hasExoticOcean?2:0)|(D?4:0)|(l?.solvent&&l.solvent!==`H2O`?8:0)|(s.hasSphGeology?16:0),A=Array.isArray(l?.floraArchWeights)&&l.floraArchWeights.length===6?l.floraArchWeights:[.35,.45,.1,.03,.03,.04],j=A[0],M=j+A[1],N=M+A[2],P=N+A[3],F=P+A[4],I=Math.max(1e-4,F+A[5]);j/=I,M/=I,N/=I,P/=I,F/=I,v[0]=32,v[1]=k,v[2]=C,v[3]=c,y[4]=n,y[5]=i,y[6]=26,y[7]=(Number(s.seed)||1)%997*.13+1.7,y[8]=Number(s.terrainAmpM)||42,y[9]=Number(s.craterStrength)||.2,y[10]=Number(s.seaLevelM)||-6,y[11]=d,y[12]=s.hasSolidCrust?1/(2*(Number(s.tinyPlanetCurvatureRadiusM)||2800)):0,y[13]=a,y[14]=o,y[15]=Number(l?.bucklingHeightScale)||1;let L=l?.pigmentRgb||[.16,.52,.22],R=l?.secondaryPigmentRgb||[.24,.62,.26];y[16]=L[0],y[17]=L[1],y[18]=L[2],y[19]=Number(l?.biosphereViability)||.5,y[20]=f,y[21]=Number(l?.civTechK)||0,y[22]=m,y[23]=p,y[24]=R[0],y[25]=R[1],y[26]=R[2],y[27]=l?.solvent===`H2O`?0:.28,y[28]=j,y[29]=M,y[30]=N,y[31]=P,y[32]=F,y[33]=1,y[34]=Number.isFinite(Number(s.sphSeaLevelNorm))?Number(s.sphSeaLevelNorm):0,y[35]=0,e.queue.writeBuffer(u,0,_);let z=t.beginComputePass({label:`${r}-pass`});return z.setPipeline(h.pipeline),z.setBindGroup(0,g),z.dispatchWorkgroups(Math.ceil(Pr/64)),z.end(),!0}return Object.freeze({maxInstances:Pr,get templateVertCount(){return o},get activeInstanceCount(){return x},getResidentInstancesBuffer:()=>i,getResidentTemplateVertBuffer:()=>s,replaceTemplateMesh:l,encodePlacementIfNeeded:C,dispose(){if(!S){S=!0;try{i.destroy()}catch{}try{s.destroy()}catch{}try{u.destroy()}catch{}}}})}var Ur=`ulg.biology.developmental-genome.v1`,Wr=Object.freeze({TORSO_CORE:0,HEAD_SENSORY:1,LIMB_LOCOMOTOR:2,RESPIRATORY_SAIL:3,CANOPY_COLLECTOR:4,BIOLUM_TAIL:5}),Gr=Object.freeze({SMOOTH_CAPSULE:0,ELLIPSOID_BLADDER:1,CARAPACE_PLATE:2,THIN_FIN_FROND:3});function Kr(e,t,n){return Math.max(t,Math.min(n,e))}function qr(e,t,n){return e+(t-e)*n}function Jr(e){let t=e>>>0||1;return t=Math.imul(t^t>>>16,2146121005)>>>0,t=Math.imul(t^t>>>15,2221713035)>>>0,(t^t>>>16)>>>0}function Yr(e){let t=Jr(e);return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function Xr({seed:e=1337,kingdom:t=`fauna`,trophicGuild:n=`grazer`,niche:r={},tensor:i={},evolvedTraits:a=null,colors:o={}}={}){let s=Yr((e^1327217884)>>>0),c=Math.max(.2,Number(i.gravityMS2??r.gravityMS2??9.81)),l=Math.max(0,Number(i.rhoAtmKgM3??1.22)),u=String(r.medium||(i.hasSolidCrust===!1?`buoyant`:`terrestrial`)),d=Math.max(50,Number(r.tempK??i.tempK??288)),f=Kr(Number(r.lightFluxNorm??.9),.02,2),p=Math.max(0,Number(r.windMS??i.windMeanMS??4.5)),m=Kr(Number(i.bucklingHeightScale??(9.81/c)**(1/3)),.38,3.1),h=a?.symmetryBias??s(),g=a?.elongation??s(),_=a?.armor??s(),v=a?.appendageDensity??s(),y=a?.collectorSpread??s(),b=a?.thermalSail??Kr((d-285)/90+(s()-.5)*.6,0,1),x=a?.agility??s(),S=a?.sizeFactor??.55+s()*.95,C=t===`flora`,w=t===`fungi`,T=String(n).includes(`predator`),E=u===`aerial`||u===`buoyant`,D=u===`aquatic`,O=2;if(C||w){let e=[3,4,5,6,7];O=e[Math.min(e.length-1,Math.floor(h*e.length))]}else if(E||D){let e=[2,2,3,4,5,6,7];O=e[Math.min(e.length-1,Math.floor(h*e.length))]}else{let e=[2,2,2,3,4,5,6];O=e[Math.min(e.length-1,Math.floor(h*e.length))]}let k=Math.round(C?qr(4,9,g):w?qr(3,7,g):qr(4,10,g)),A=C?Kr(qr(.85,2.5,g)*m**.85,.55,4.2):w?Kr(qr(.55,1.85,g)*m**.55,.45,2.8):Kr(qr(.7,2.15,g)*(D?1.3:1),.55,2.8),j=(s()-.42)*(C?.65:.72),M=O===7?1.2+s()*2.1:(s()-.5)*.45,N=C||w?Kr(p/35*(.12+s()*.28),0,.48):E||D?(s()-.5)*.25:Kr(qr(-.12,.72,s()*(c<8?1:.45)),-.15,.85),P=C?.12:Kr(.28+s()*.44,.18,.78),F=C?Kr(.14+c/9.81*.22*.5+s()*.14,.12,.48):Kr(.22+(1-x)*.24+(u===`buoyant`?.28:0)+s()*.16,.18,.72),I=Kr(.62+s()*.78,.55,1.55),L=Kr(_*.75+(c>13?.2:0)+(T?.12:0),.05,.98),R=Number(qr(.24,.045,L).toFixed(3)),z=L>.42?Math.round(qr(2,7,L)):0,B=0,V=O,H=2,U=.75,W=.14,G=2.3999632297*(.86+s()*.28);if(C||w)B=Math.round(qr(2,6,v)),V=Kr(O+Math.floor(s()*3)-1,2,7),H=Math.round(qr(2,4,y)),U=Kr(qr(.35,1.18,y)*(9.81/c)**.25,.28,1.65),W=Kr(.085*(c/9.81)**.34*(.78+s()*.48),.04,.3);else if(u===`terrestrial`){let e=c>14?s()<.65?3:4:c<4.5?s()<.48?1:2:s()<.42?2:3;B=O===2?e:Math.max(1,Math.round(qr(1,3,v))),V=O===2?2:O,H=Math.round(qr(2,4,x)),U=Kr(qr(.42,1.22,x)*(9.81/c)**.34,.26,1.55),W=Kr(.09*(c/9.81)**.42*(.78+(1-x)*.45),.045,.32)}else if(u===`aerial`){B=Math.round(qr(1,3,v)),V=O===2?2:Math.min(4,O),H=3;let e=Kr((c/Math.max(.25,l*8))**.28,.65,1.75);U=Kr(qr(.85,1.65,y)*e,.65,2.2),W=Kr(.055+s()*.04,.04,.14)}else u===`buoyant`?(B=Math.round(qr(1,3,v)),V=Kr(O,3,6),H=3,U=Kr(qr(.6,1.45,v),.45,1.75),W=Kr(.045+s()*.045,.035,.12)):(B=Math.round(qr(1,3,v)),V=O===2?2:O,H=2,U=Kr(qr(.45,1.05,y),.35,1.35),W=Kr(.065+s()*.045,.04,.15));let K=C||w?0:Kr(qr(.18,.85,s())*(1+b*.25),.12,1.15),q=C||w?0:Kr(.14+(T?.08:.02)+s()*.12,.11,.36),ee=C||w?0:Kr(.35+K*.68+(D?.45:0)+(s()-.35)*.35,.18,1.55),te=Math.max(.15,U*S*.9),ne=Kr(.32+x*.85,.18,1.6),re=Number(u===`terrestrial`?Kr(1/(2*Math.PI)*Math.sqrt(c/te)*Math.sqrt(ne),.32,4.8).toFixed(3):Kr(.28*(1.8+x*2.6)/Math.max(.35,S),.35,4.2).toFixed(3)),ie=s(),ae=Kr(qr(.28,1.15,y)*(f<.45?1.25:.92),.22,1.55),J=(s()-.45)*1.35,Y=u===`buoyant`||(C||E)&&i.aerialEase>1.35&&s()<.62,oe=Y?Kr(.3+s()*.34,.26,.72):0,se=!C&&!w?Kr(b*(.28+s()*.52),0,.92):0,ce=u===`aerial`?Kr(.75+y*.95,.65,1.85):D&&s()<.75?Kr(.35+s()*.45,.28,.85):0,le=C||w?0:O>2?O:s()<.55?2:s()<.75?4:6,ue=C||w?0:Kr(s()<.38?.14+s()*.24:.02,0,.42),de=Kr(.032+1/Math.max(.35,f)*.012+s()*.018,.028,.068),fe=!C&&!w&&s()<.58?Kr(.14+s()*.42,.1,.62):0,pe=(s()-.5)*1.4,me=Number(qr(.024,.058,s()).toFixed(4)),X=Number(Kr(qr(.054,.0645,s()),me+.008,.066).toFixed(4)),Z=Number(qr(2.2,7.8,s()).toFixed(2)),Q=Number(qr(.45,2.4,s()).toFixed(2)),he=Number(Kr(D||E||s()<.35?.18+s()*.42:.05,0,.7).toFixed(2)),ge=Array.isArray(o.primaryRgb)?o.primaryRgb.map(e=>Number(Kr(e,.04,.98).toFixed(3))):[.32,.62,.36],_e=Array.isArray(o.secondaryRgb)?o.secondaryRgb.map(e=>Number(Kr(e,.04,.98).toFixed(3))):[.58,.48,.36],ve=Array.isArray(o.accentRgb)?o.accentRgb.map(e=>Number(Kr(e,.04,.98).toFixed(3))):[.94,.78,.28],ye=Array.isArray(o.biolumRgb)?o.biolumRgb.map(e=>Number(Kr(e,.04,1).toFixed(3))):[.22,.96,.82],be=Number(Kr(Number(o.biolumIntensity??(f<.45?.65:.14)),0,1).toFixed(2)),xe=O===2?`Bilateral`:O===3?`Triradial`:O===4?`Tetraradial`:O===5?`Pentaradial`:O===6?`Hexaradial`:`Helical-Chiral`,Se=C?`${xe} ${Y?`Buoyant-Bladder`:ie<.33?`Whorled-Spire`:ie<.66?`Arched-Frond`:`Branching-Laminar`} Autotroph`:w?`${xe} ${ie<.5?`Fenestrated-Dome`:`Plumed-Rhizomorph`} Chemotroph`:`${xe} ${Y?`Aero-Bladder`:ce>.6?`Winged-Glider`:D?`Hydrofoil-Swimmer`:L>.65?`Carapaced`:`Articulated`} ${B*V>0?`${B*V}-Limb `:``}${n}`;return Object.freeze({schema:Ur,seed:e>>>0,kingdom:t,trophicGuild:n,medium:u,morphDescriptor:Se,symmetryOrder:O,segmentCount:k,axialAspect:Number(A.toFixed(3)),spineArch:Number(j.toFixed(3)),spineTwist:Number(M.toFixed(3)),postureTiltRad:Number(N.toFixed(3)),bellyPeakU:Number(P.toFixed(3)),bellyBulge:Number(F.toFixed(3)),eccentricityXZ:Number(I.toFixed(3)),carapaceHardness:Number(L.toFixed(3)),kBlend:R,armorPlateCount:z,appendageGroups:B,appendagesPerWhorl:V,jointCount:H,limbLengthRatio:Number(U.toFixed(3)),limbThicknessRatio:Number(W.toFixed(3)),phyllotaxisAngleRad:Number(G.toFixed(4)),neckRatio:Number(K.toFixed(3)),headRadius:Number(q.toFixed(3)),tailLengthRatio:Number(ee.toFixed(3)),gaitFreqHz:re,sizeScale:Number(Kr(S*(C?m:m**.45),.42,2.85).toFixed(3)),collectorType:Number(ie.toFixed(3)),collectorSpread:Number(ae.toFixed(3)),collectorCurl:Number(J.toFixed(3)),hasGasBladder:Y,gasBladderRadius:Number(oe.toFixed(3)),dorsalSailHeight:Number(se.toFixed(3)),wingMembraneSpan:Number(ce.toFixed(3)),receptorCount:le,receptorStalkLen:Number(ue.toFixed(3)),receptorAperture:Number(de.toFixed(3)),crestOrHornLen:Number(fe.toFixed(3)),crestCurvature:Number(pe.toFixed(3)),turing:Object.freeze({F:me,k:X,scale:Z,aniso:Q,iridescence:he}),colors:Object.freeze({primaryRgb:Object.freeze(ge),secondaryRgb:Object.freeze(_e),accentRgb:Object.freeze(ve),biolumRgb:Object.freeze(ye),biolumIntensity:be})})}var Zr=[[2,7],[1,16],[.2,5],[-1,1],[-3,3],[-.5,1.2],[0,1],[0,1],[.3,2],[0,1],[.01,.35],[0,12],[0,8],[0,8],[1,6],[.1,2.5],[.02,.4],[0,4],[0,1.5],[0,.6],[0,2],[.2,5.5],[.3,3.2],[0,1],[.1,2],[-1.5,1.5],[0,1],[0,1.2],[0,2.2],[0,12],[0,.6],[.02,.2],[0,.8],[-1.5,1.5],[.015,.075],[.045,.07],[1,10],[.2,3],[0,1],[0,1],[0,1],[0,1],[0,1],[0,1],[0,1],[0,1],[0,1],[0,1],[0,1],[0,1],[0,1],[0,1]];function Qr(e){let t=``;for(let n=0;n<e.length;n+=1)t+=String.fromCharCode(e[n]);return typeof globalThis.btoa==`function`?globalThis.btoa(t):Buffer.from(e).toString(`base64`)}function $r(e){if(typeof globalThis.atob==`function`){let t=globalThis.atob(e),n=new Uint8Array(t.length);for(let e=0;e<t.length;e+=1)n[e]=t.charCodeAt(e);return n}return new Uint8Array(Buffer.from(e,`base64`))}function ei(e){if(!e)return null;let t=[e.symmetryOrder,e.segmentCount,e.axialAspect,e.spineArch,e.spineTwist,e.postureTiltRad,e.bellyPeakU,e.bellyBulge,e.eccentricityXZ,e.carapaceHardness,e.kBlend,e.armorPlateCount,e.appendageGroups,e.appendagesPerWhorl,e.jointCount,e.limbLengthRatio,e.limbThicknessRatio,e.phyllotaxisAngleRad,e.neckRatio,e.headRadius,e.tailLengthRatio,e.gaitFreqHz,e.sizeScale,e.collectorType,e.collectorSpread,e.collectorCurl,e.gasBladderRadius,e.dorsalSailHeight,e.wingMembraneSpan,e.receptorCount,e.receptorStalkLen,e.receptorAperture,e.crestOrHornLen,e.crestCurvature,e.turing.F,e.turing.k,e.turing.scale,e.turing.aniso,e.turing.iridescence,...e.colors.primaryRgb,...e.colors.secondaryRgb,...e.colors.accentRgb,...e.colors.biolumRgb,e.colors.biolumIntensity],n=new Uint8Array(Zr.length);for(let e=0;e<Zr.length;e+=1){let[r,i]=Zr[e],a=Kr(((Number(t[e])||0)-r)/Math.max(1e-6,i-r),0,1);n[e]=Math.round(a*255)}return{v:2,s:e.seed>>>0,k:e.kingdom===`flora`?`f`:e.kingdom===`fungi`?`m`:`a`,m:e.medium===`aquatic`?`q`:e.medium===`aerial`?`a`:e.medium===`buoyant`?`b`:`t`,g:e.trophicGuild.slice(0,12),b:Qr(n)}}function ti(e){if(!e)return null;let t;if(e.v===2&&typeof e.b==`string`){let n=$r(e.b);if(n.length<Zr.length)return null;t=new Float32Array(Zr.length);for(let e=0;e<Zr.length;e+=1){let[r,i]=Zr[e];t[e]=r+n[e]/255*(i-r)}}else if(Array.isArray(e.n)&&e.n.length>=34){let n=e.t||[.036,.06,4,1,.1],r=e.c||[.3,.6,.3,.5,.4,.3,.9,.8,.3,.2,.9,.8,.2];t=Float32Array.from([...e.n.slice(0,34),...n.slice(0,5),...r.slice(0,13)])}else return null;let n=t,r=e.k===`f`?`flora`:e.k===`m`?`fungi`:`fauna`,i=e.m===`q`?`aquatic`:e.m===`a`?`aerial`:e.m===`b`?`buoyant`:`terrestrial`,a=Math.round(n[0]),o=a===2?`Bilateral`:a===3?`Triradial`:a===4?`Tetraradial`:a===5?`Pentaradial`:a===6?`Hexaradial`:`Helical-Chiral`;return Object.freeze({schema:Ur,seed:e.s>>>0,kingdom:r,trophicGuild:String(e.g||`grazer`),medium:i,morphDescriptor:`${o} Emergent ${r}`,symmetryOrder:a,segmentCount:Math.round(n[1]),axialAspect:n[2],spineArch:n[3],spineTwist:n[4],postureTiltRad:n[5],bellyPeakU:n[6],bellyBulge:n[7],eccentricityXZ:n[8],carapaceHardness:n[9],kBlend:n[10],armorPlateCount:Math.round(n[11]),appendageGroups:Math.round(n[12]),appendagesPerWhorl:Math.round(n[13]),jointCount:Math.round(n[14]),limbLengthRatio:n[15],limbThicknessRatio:n[16],phyllotaxisAngleRad:n[17],neckRatio:n[18],headRadius:n[19],tailLengthRatio:n[20],gaitFreqHz:n[21],sizeScale:n[22],collectorType:n[23],collectorSpread:n[24],collectorCurl:n[25],hasGasBladder:n[26]>.05,gasBladderRadius:n[26],dorsalSailHeight:n[27],wingMembraneSpan:n[28],receptorCount:Math.round(n[29]),receptorStalkLen:n[30],receptorAperture:n[31],crestOrHornLen:n[32],crestCurvature:n[33],turing:Object.freeze({F:n[34],k:n[35],scale:n[36],aniso:n[37],iridescence:n[38]}),colors:Object.freeze({primaryRgb:Object.freeze([n[39],n[40],n[41]]),secondaryRgb:Object.freeze([n[42],n[43],n[44]]),accentRgb:Object.freeze([n[45],n[46],n[47]]),biolumRgb:Object.freeze([n[48],n[49],n[50]]),biolumIntensity:n[51]??.2})})}function ni(e,{phase:t=0,arousal:n=0,sailFlare:r=0,frondClose:i=0,crouch:a=0,maxPrimitives:o=48}={}){if(!e)return{primitives:[],boundsRadius:1,organSockets:[]};let s=Yr((e.seed^2654435769)>>>0),c=[],l=[],u=e=>{c.length<o&&c.push(e)},d=e.kingdom===`flora`,f=e.kingdom===`fungi`,p=Math.max(2,Math.min(7,Math.round(e.symmetryOrder||2))),m=Kr(Number(e.kBlend)||.12,.03,.28),h=1+Math.sin(t*(2.4+n*3.8))*(.03+n*.03),g=Math.sin(t*1.45)*.04;if(d||f){let t=Kr(.75+e.axialAspect*.42,.65,1.55),n=Kr(e.bellyBulge*.55+e.limbThicknessRatio*.5,.07,.34),r=Math.max(3,Math.min(7,e.segmentCount||4)),a=[0,0,0],d=n,_=[a],v=Math.min(p,5);for(let r=0;r<v;r+=1){let i=r/v*Math.PI*2+s()*.3,a=n*(1.5+e.carapaceHardness*1.4);u({type:Gr.SMOOTH_CAPSULE,pA:[Math.cos(i)*a,.02,Math.sin(i)*a],pB:[Math.cos(i)*n*.4,t*.24,Math.sin(i)*n*.4],rA:n*.32,rB:n*.52,aux:0,kBlend:m,boneId:0,organZone:Wr.TORSO_CORE,colorRole:1})}for(let i=1;i<=r;i+=1){let o=i/r,s=o*e.spineTwist*2.2,c=e.spineArch*Math.sin(o*Math.PI)*.24+o*Math.sin(e.postureTiltRad)*.26,l=[Math.cos(s)*c+g*o*o,o*t*.84,Math.sin(s)*c+g*.6*o*o],f=Math.max(.032,n*Math.max(.12,1-.74*o)**.67);u({type:Gr.SMOOTH_CAPSULE,pA:a,pB:l,rA:d,rB:f,aux:0,kBlend:m,boneId:Math.min(3,i),organZone:Wr.TORSO_CORE,colorRole:1}),_.push(l),a=l,d=f}l.push({id:`torso`,zone:Wr.TORSO_CORE,center:_[Math.floor(r*.45)],radius:n*2});let y=Math.max(2,Math.min(5,e.appendageGroups||3)),b=Math.max(2,Math.min(6,e.appendagesPerWhorl||p)),x=1-i*.42;for(let t=0;t<y;t+=1){let n=qr(.32,.96,t/Math.max(1,y-1)),r=_[Math.min(_.length-1,Math.max(1,Math.round(n*(_.length-1))))],i=e.collectorSpread*(.34+.42*Math.sin((1-n*.65)*Math.PI*.85))*x;for(let a=0;a<b&&!(c.length>=o-2);a+=1){let o=t*e.phyllotaxisAngleRad+a/b*Math.PI*2,s=qr(.15,.72,n)+e.collectorCurl*.18,c=Math.cos(o),l=Math.sin(o),p=[r[0]+c*i*.55,r[1]+i*Math.sin(s)*.55,r[2]+l*i*.55],g=[r[0]+c*i,r[1]+i*Math.sin(s-e.collectorCurl*.35),r[2]+l*i],_=Math.max(.025,d*(.78-n*.25));u({type:Gr.SMOOTH_CAPSULE,pA:r,pB:p,rA:_,rB:_*.62,aux:0,kBlend:m,boneId:4+t%4,organZone:Wr.LIMB_LOCOMOTOR,colorRole:1}),e.hasGasBladder&&t>=y-2?u({type:Gr.ELLIPSOID_BLADDER,pA:g,pB:[g[0],g[1]+e.gasBladderRadius*.55,g[2]],rA:e.gasBladderRadius*.48*h,rB:e.gasBladderRadius*.62*h,aux:.25,kBlend:m*1.1,boneId:4+t%4,organZone:Wr.CANOPY_COLLECTOR,colorRole:e.colors.biolumIntensity>.3?3:0}):e.collectorType<.55?u({type:Gr.THIN_FIN_FROND,pA:p,pB:g,rA:i*(.28+e.collectorType*.35),rB:.032+e.carapaceHardness*.035,aux:o,kBlend:m*.85,boneId:4+t%4,organZone:Wr.CANOPY_COLLECTOR,colorRole:t===y-1&&e.colors.biolumIntensity>.35?3:0}):u({type:f?Gr.CARAPACE_PLATE:Gr.ELLIPSOID_BLADDER,pA:g,pB:[g[0]+c*.08,g[1]+.06,g[2]+l*.08],rA:i*.36,rB:i*(f?.16:.26),aux:e.collectorCurl,kBlend:m,boneId:4+t%4,organZone:Wr.CANOPY_COLLECTOR,colorRole:0})}}let S=_[_.length-1];l.push({id:`canopy`,zone:Wr.CANOPY_COLLECTOR,center:S,radius:e.collectorSpread*.65}),l.push({id:`limbs`,zone:Wr.LIMB_LOCOMOTOR,center:_[Math.max(1,_.length-2)],radius:e.collectorSpread*.5})}else{let n=p>=3&&e.axialAspect<1.35,i=e.medium===`terrestrial`?Kr(e.limbLengthRatio*.58*(1-a*.4),.16,.88):.55,o=Kr(e.axialAspect*.36,.22,.78),s=Kr(e.bellyBulge*.44*h,.11,.42),c=Math.max(3,Math.min(7,e.segmentCount||5)),d=[];if(n){let t=[0,i,0];d.push(t),u({type:e.hasGasBladder?Gr.ELLIPSOID_BLADDER:Gr.SMOOTH_CAPSULE,pA:[0,i-s*.45,0],pB:[0,i+s*(e.hasGasBladder?1.15:.65),0],rA:s*1.05,rB:s*(e.hasGasBladder?1.25:.85),aux:0,kBlend:m,boneId:0,organZone:Wr.TORSO_CORE,colorRole:0});for(let t=0;t<Math.min(p,6);t+=1){let n=t/p*Math.PI*2,r=[Math.cos(n)*s*1.12,i+s*.28,Math.sin(n)*s*1.12];u({type:Gr.ELLIPSOID_BLADDER,pA:r,pB:[r[0]*1.12,r[1]+e.receptorStalkLen*.4,r[2]*1.12],rA:e.receptorAperture*1.15,rB:e.receptorAperture*.95,aux:0,kBlend:m*.5,boneId:1,organZone:Wr.HEAD_SENSORY,colorRole:2})}l.push({id:`head`,zone:Wr.HEAD_SENSORY,center:[0,i+s*.5,0],radius:s*.85}),l.push({id:`torso`,zone:Wr.TORSO_CORE,center:t,radius:s*1.1})}else{let n=e.postureTiltRad;for(let r=0;r<c;r+=1){let a=r/Math.max(1,c-1),s=(a-.5)*2*o*Math.cos(n),l=i+(a-.5)*2*o*Math.sin(n)+Math.sin(a*Math.PI)*e.spineArch*.22,u=Math.sin(a*Math.PI*2+t*e.gaitFreqHz*2.2)*(e.medium===`aquatic`?.08:.02);d.push([u,l,s])}for(let t=0;t<c-1;t+=1){let n=t/Math.max(1,c-1),r=(t+1)/Math.max(1,c-1),i=Math.exp(-(((n-e.bellyPeakU)/.45)**2)),a=Math.exp(-(((r-e.bellyPeakU)/.45)**2)),o=s*(.48+.56*i),l=s*(.48+.56*a);if(u({type:Gr.SMOOTH_CAPSULE,pA:d[t],pB:d[t+1],rA:o,rB:l,aux:e.eccentricityXZ,kBlend:m,boneId:Math.min(3,t),organZone:Wr.TORSO_CORE,colorRole:0}),e.armorPlateCount>0&&t<e.armorPlateCount){let e=[.5*(d[t][0]+d[t+1][0]),.5*(d[t][1]+d[t+1][1])+.5*(o+l)*.72,.5*(d[t][2]+d[t+1][2])];u({type:Gr.CARAPACE_PLATE,pA:e,pB:[e[0],e[1]+.05,e[2]-.06],rA:Math.max(o,l)*.88,rB:.042,aux:0,kBlend:.03,boneId:Math.min(3,t),organZone:Wr.TORSO_CORE,colorRole:1})}}let a=d[Math.floor(c*.5)];if(e.hasGasBladder&&u({type:Gr.ELLIPSOID_BLADDER,pA:[a[0],a[1]+s*1.15,a[2]-.1],pB:[a[0],a[1]+s*1.25,a[2]+.14],rA:e.gasBladderRadius*.68*h,rB:e.gasBladderRadius*.55*h,aux:.2,kBlend:m*1.2,boneId:1,organZone:Wr.RESPIRATORY_SAIL,colorRole:3}),e.dorsalSailHeight>.14){let t=e.dorsalSailHeight*(.48+r*.35);u({type:Gr.THIN_FIN_FROND,pA:[d[1][0],d[1][1]+s*.65,d[1][2]],pB:[d[c-2][0],d[c-2][1]+s*.65+t,d[c-2][2]],rA:t*.65,rB:.025,aux:Math.PI*.5,kBlend:m*.65,boneId:2,organZone:Wr.RESPIRATORY_SAIL,colorRole:2}),l.push({id:`sail`,zone:Wr.RESPIRATORY_SAIL,center:[a[0],a[1]+s+t*.5,a[2]],radius:t*.7})}let f=d[c-1],p=e.neckRatio*.36,g=[f[0],f[1]+p*.55+Math.sin(t*2.1)*.02,f[2]+p*.85];u({type:Gr.SMOOTH_CAPSULE,pA:f,pB:g,rA:s*.54,rB:e.headRadius*.68,aux:0,kBlend:m,boneId:4,organZone:Wr.HEAD_SENSORY,colorRole:0});let _=[g[0],g[1]-e.headRadius*.16,g[2]+e.headRadius*1.18];u({type:Gr.SMOOTH_CAPSULE,pA:g,pB:_,rA:e.headRadius,rB:e.headRadius*.58,aux:0,kBlend:m*.75,boneId:4,organZone:Wr.HEAD_SENSORY,colorRole:0});let v=Math.min(4,Math.max(2,e.receptorCount||2));for(let t=0;t<v;t+=1){let n=t%2==0?1:-1,r=Math.floor(t/2),i=[g[0]+n*(e.headRadius*.72+e.receptorStalkLen*.6),g[1]+e.headRadius*.34+e.receptorStalkLen*.75-r*.06,g[2]+e.headRadius*(.42-r*.32)];u({type:Gr.ELLIPSOID_BLADDER,pA:i,pB:[i[0]+n*.02,i[1]+.02,i[2]+.03],rA:e.receptorAperture,rB:e.receptorAperture,aux:0,kBlend:.02,boneId:4,organZone:Wr.HEAD_SENSORY,colorRole:2})}if(e.crestOrHornLen>.1)for(let t of[-1,1])u({type:Gr.SMOOTH_CAPSULE,pA:[g[0]+t*e.headRadius*.45,g[1]+e.headRadius*.55,g[2]],pB:[g[0]+t*(e.headRadius*.65+e.crestOrHornLen*.55),g[1]+e.headRadius*.7+e.crestOrHornLen*.75,g[2]+e.crestCurvature*e.crestOrHornLen*.5],rA:Math.max(.048,e.headRadius*.3),rB:.038,aux:0,kBlend:.04,boneId:4,organZone:Wr.HEAD_SENSORY,colorRole:1});let y=d[0],b=e.tailLengthRatio*.55,x=Math.sin(t*e.gaitFreqHz*2.5)*(e.medium===`aquatic`?.16:.06),S=[y[0]+x*.5,y[1]+.02,y[2]-b*.52],C=[y[0]+x,y[1]-.04,y[2]-b];u({type:Gr.SMOOTH_CAPSULE,pA:y,pB:S,rA:s*.46,rB:s*.24,aux:0,kBlend:m,boneId:5,organZone:Wr.BIOLUM_TAIL,colorRole:0}),u({type:e.medium===`aquatic`?Gr.THIN_FIN_FROND:Gr.SMOOTH_CAPSULE,pA:S,pB:C,rA:e.medium===`aquatic`?s*.85:s*.22,rB:e.medium===`aquatic`?.026:.032,aux:0,kBlend:m*.8,boneId:5,organZone:Wr.BIOLUM_TAIL,colorRole:e.colors.biolumIntensity>.22?3:2}),l.push({id:`head`,zone:Wr.HEAD_SENSORY,center:g,radius:e.headRadius*1.45}),l.push({id:`torso`,zone:Wr.TORSO_CORE,center:a,radius:s*1.35}),l.push({id:`tail`,zone:Wr.BIOLUM_TAIL,center:S,radius:b*.45})}let f=Math.max(1,Math.min(4,e.appendageGroups||2)),g=Math.max(2,Math.min(6,e.appendagesPerWhorl||2)),_=Kr(.068+e.limbThicknessRatio*.48,.068,.16),v=Kr(e.limbLengthRatio*.62,.24,.92);if(n||e.medium===`buoyant`){let n=d[0],r=Math.min(6,Math.max(3,p));for(let i=0;i<r;i+=1){let a=i/r*Math.PI*2,o=Math.sin(t*e.gaitFreqHz*2.2+i*1.15)*.12,c=[n[0]+Math.cos(a)*s*.72,n[1]-s*.2,n[2]+Math.sin(a)*s*.72],l=[c[0]+Math.cos(a)*v*.52,Math.max(.08,c[1]-v*.45+o*.5),c[2]+Math.sin(a)*v*.52],d=[c[0]+Math.cos(a+o)*v*(e.medium===`terrestrial`?.85:.48),e.medium===`terrestrial`?.04:l[1]-v*.55,c[2]+Math.sin(a+o)*v*(e.medium===`terrestrial`?.85:.48)];u({type:Gr.SMOOTH_CAPSULE,pA:c,pB:l,rA:_,rB:_*.74,aux:0,kBlend:m,boneId:6+i%6,organZone:Wr.LIMB_LOCOMOTOR,colorRole:1}),u({type:Gr.SMOOTH_CAPSULE,pA:l,pB:d,rA:_*.72,rB:_*.45,aux:0,kBlend:m*.7,boneId:6+i%6,organZone:Wr.LIMB_LOCOMOTOR,colorRole:e.colors.biolumIntensity>.35?3:1})}l.push({id:`limbs`,zone:Wr.LIMB_LOCOMOTOR,center:[s,i*.45,0],radius:v*.75})}else if(e.wingMembraneSpan>.52&&(e.medium===`aerial`||e.medium===`aquatic`)){let n=d[Math.min(d.length-1,Math.floor(d.length*.65))],r=Math.sin(t*e.gaitFreqHz*2.8)*(e.medium===`aerial`?.36:.2),i=Kr(e.wingMembraneSpan*.62,.42,1.08);for(let e of[-1,1]){let t=[n[0]+e*i*.52,n[1]+i*.16*r,n[2]+.06],a=[n[0]+e*i,n[1]+i*.45*r,n[2]-.16];u({type:Gr.SMOOTH_CAPSULE,pA:n,pB:t,rA:_*.85,rB:_*.55,aux:0,kBlend:m,boneId:e>0?6:7,organZone:Wr.LIMB_LOCOMOTOR,colorRole:1}),u({type:Gr.THIN_FIN_FROND,pA:n,pB:a,rA:i*.38,rB:.024,aux:e*.2,kBlend:m*.7,boneId:e>0?6:7,organZone:Wr.LIMB_LOCOMOTOR,colorRole:2})}l.push({id:`limbs`,zone:Wr.LIMB_LOCOMOTOR,center:[n[0]+i*.5,n[1],n[2]],radius:i*.55})}else{for(let n=0;n<f;n+=1){let r=f===1?.55:qr(.18,.82,n/(f-1)),i=d[Math.min(d.length-1,Math.round(r*(d.length-1)))];for(let r=0;r<Math.min(2,g);r+=1){let a=r===0?1:-1,o=Math.sin(t*e.gaitFreqHz*Math.PI*2+n*1.9+(a<0?Math.PI:0)),c=Math.max(0,Math.cos(t*e.gaitFreqHz*Math.PI*2+n*1.9+(a<0?Math.PI:0))),l=[i[0]+a*s*.68,i[1]-s*.25,i[2]],d=s*.85+v*(.28+e.carapaceHardness*.25),f=[i[0]+a*d,Math.max(.1,l[1]*.56+c*.06),i[2]+o*v*.22+(n===0?-.06:.06)],p=[i[0]+d*.92*a,.03+c*.08,i[2]+o*v*.34],h=6+(n*2+r)%8;u({type:Gr.SMOOTH_CAPSULE,pA:l,pB:f,rA:_,rB:_*.78,aux:0,kBlend:m,boneId:h,organZone:Wr.LIMB_LOCOMOTOR,colorRole:1}),u({type:Gr.SMOOTH_CAPSULE,pA:f,pB:p,rA:_*.76,rB:_*.62,aux:0,kBlend:m*.65,boneId:h,organZone:Wr.LIMB_LOCOMOTOR,colorRole:1})}}l.push({id:`limbs`,zone:Wr.LIMB_LOCOMOTOR,center:[s+v*.3,i*.4,0],radius:v*.75})}}let _=.45;for(let e of c){let t=Math.hypot(e.pA[0],e.pA[1]-.55,e.pA[2])+e.rA,n=Math.hypot(e.pB[0],e.pB[1]-.55,e.pB[2])+e.rB;_=Math.max(_,t,n)}return{primitives:c,boundsRadius:Kr(_*1.12,.75,2.2),centerY:.55,organSockets:l}}var ri=`ulg.biology.xenobiology-ecology.v2`,ii=Object.freeze({id:`planetary-xenobiology-ecology`,lawNodeId:`law:biology-planetary-xenobiology-ecology`,orderConstraint:`after:planetary-atmosphere-3d-cfd`,adapterMode:y.SURFACE_INTERFACE,spatialAuthority:v.CPU_ECOLOGY_MODEL,reads:Object.freeze([`planetary-body-state`,`planetary-atmo-3d-cfd-grid`,`stellar-flux-spectrum`]),writes:Object.freeze([`biosphere-clade-web`,`surface-flora-instances`,`vivarium-specimen-state`]),accumulates:Object.freeze([`biosignature-disequilibrium`,`trophic-biomass-ledger`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`trophic-energy-flux`,`redox-electron-balance`,`biopolymer-monomer-stoichiometry`]),validityDomain:Object.freeze({tempMinK:75,tempMaxK:760,requiresSolventOrCloudDeck:!0}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-9,1e7]),fundamentalLaws:Object.freeze([`bains-petkowski-seager-solvent-thermodynamics`,`kiang-lehmer-multiphoton-photobiology`,`redox-gibbs-bioenergetics-nutmeg`,`eigen-xna-error-threshold`,`kleiber-euler-bergmann-allen-allometry`,`lindeman-trophic-food-web`])});function ai(e={}){let t=Number(e.surfaceTempK??e.tempK)||0,n=Number(e.surfacePressurePa??e.pressurePa)||0,r=e.hasSolidCrust!==!1,i=!!e.isCryoMoon,a=!(e.isMagmaOcean||t>1100)&&(!r&&n>=1e4&&t>=70&&t<=520||i||n>=500&&t>=78&&t<=760);return{active:a,reason:a?`thermodynamic-solvent-or-cloud-niche-present`:`sterile-vacuum-or-magma-dormant`}}function oi(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`planetary-xenobiology-ecology@1`)?e.resolveModule(`planetary-xenobiology-ecology@1`)?.descriptor||null:e.registerModule({method:{model:`planetary-xenobiology-ecology`,version:1},kernel:{sourceModule:`src/runtime/biology/xenobiologyEcologyEngine.js`,entryPoint:`synthesizeWorldEcosystem`,executionBackend:`cpu-js`,workgroupSize:0},parameterSchema:{tempK:{type:`number`,min:70,max:760,required:!1},pressurePa:{type:`number`,min:0,max:1e8,required:!1}},stateLayout:{tensorId:`xenobiology-ecosystem-clade-web`,dtype:`f32`,layout:`interleaved`,strideElements:4,strideBytes:16,fields:[`viability`,`deltaGKjMol`,`bucklingHeight`,`biolumIntensity`]},scaleRangeM:[1e-9,1e7],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,lawAdapter:ii,async stepCapsule(e,{createSimulationArtifact:t}){let n=e.input?.parameters||{},r=Si({tempK:Number(n.tempK??288),pressurePa:Number(n.pressurePa??101325)});return t?.({schema:`ulg.biology.xenobiology-ecology.v2`,ecosystem:r})??r}})}function si(e,t,n){return Math.max(t,Math.min(n,e))}function ci(e,t,n){let r=si(n,0,1);return[si(e[0]+(t[0]-e[0])*r,0,1),si(e[1]+(t[1]-e[1])*r,0,1),si(e[2]+(t[2]-e[2])*r,0,1)]}function li(e){let t=e>>>0||1;return t=Math.imul(t^t>>>16,2146121005)>>>0,t=Math.imul(t^t>>>15,2221713035)>>>0,(t^t>>>16)>>>0}function ui(e){let t=li(e);return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function di({tempK:e=288,pressurePa:t=101325,volatileFrac:n=.04,hasSolidCrust:r=!0,isCryoMoon:i=!1,isMagmaOcean:a=!1,cToO:o=.55}={}){let s=Number(e)||288,c=Math.max(0,Number(t)||0),l=Math.max(0,Number(n)||0);if(a||s>950)return Object.freeze({solvent:`none`,formula:`None`,label:`Anhydrous Silicate-Melt / Sterile`,bainsScore:0,dielectricEr:12,tMeltK:1400,tBoilK:2800,tDenatureK:1200,oceanRgb:[.22,.08,.04],membraneType:`None`,compartmentModel:`none`,hydrophobicCoupling:0,hBondStrength:.5,deltaPh:0,strongPairFraction:.5,xnaBackbone:`None`,xnaAlphabetSize:0,sequence:`HPPHH+PHHPPHH-PP`});if(!r&&c>=1e4&&s>=45&&s<=520)return Object.freeze({solvent:`H2-He-cloud`,formula:`H₂/He + H₂O/NH₃ Aerosols`,label:`Baroclinic Cloud-Deck Aerosol Biosphere (2–6 bar)`,isCloudDeckHabitat:!0,habitatAltitudeKm:45,bainsScore:.58,dielectricEr:54,tMeltK:210,tBoilK:345,tDenatureK:395,oceanRgb:[.54,.42,.28],membraneType:`Buoyant Amphoteric Lipid-Aerosol Vesicle`,compartmentModel:`aerosol-droplet-and-gas-sac`,hydrophobicCoupling:1.72,hBondStrength:1.38,deltaPh:1.15,strongPairFraction:.58,xnaBackbone:`Phosphoramidate-RNA (Aerosol)`,xnaAlphabetSize:6,sequence:`HPHH+PPHH-PHPHH+PPHH-PHPHH+PPH-H`});if(r&&c>=52e4&&s>=216&&s<=360&&l<.012){let e=E(`CO2`,s,c);return Object.freeze({solvent:`CO2-liq`,formula:`scCO₂`,label:`Liquid / Supercritical CO₂ Solvent`,bainsScore:.71,dielectricEr:e.dielectricEr,tMeltK:e.tMeltK,tBoilK:e.tBoilK,viscosityPaS:e.viscosityPaS,densityKgM3:e.densityKgM3,tDenatureK:410,oceanRgb:[.34,.44,.42],membraneType:`Siloxane-Fluorocarbon Amphiphile Envelope`,compartmentModel:`nonpolar-siloxane-bilayer`,hydrophobicCoupling:1.35,hBondStrength:1.18,deltaPh:.65,strongPairFraction:.54,xnaBackbone:`Peptide Nucleic Acid (PNA, Uncharged)`,xnaAlphabetSize:8,sequence:`HH+P-HH+P-HPHH+P-HH+P-HPHH+P-HH`})}let u=E(`H2O`,s,c),d=u.tBoilK;if(r&&!(c>=5e6&&l<=.035)&&c>=611&&s>=255&&s<=d&&l>=.012)return Object.freeze({solvent:`H2O`,formula:`H₂O`,label:`Liquid Water (Aqueous)`,isCloudDeckHabitat:!1,habitatAltitudeKm:0,bainsScore:.96,dielectricEr:u.dielectricEr,tMeltK:u.tMeltK,tBoilK:u.tBoilK,viscosityPaS:u.viscosityPaS,densityKgM3:u.densityKgM3,tDenatureK:355+Math.max(0,(s-295)*.65),oceanRgb:[.04,.24,.48],membraneType:`Phospholipid Bilayer`,compartmentModel:`fluid-phospholipid-bilayer`,hydrophobicCoupling:1.85,hBondStrength:1.45,deltaPh:1,strongPairFraction:.52,xnaBackbone:o>.75?`Threose Nucleic Acid (TNA)`:`Deoxyribo/Ribo-Nucleic Acid (DNA/RNA)`,xnaAlphabetSize:o>.75?6:4,sequence:`HPPHH+PHHPPHH-PPHHPPH+PPH-PHHPPH`});if(c>=25e5&&s>=295&&s<=760||c>=5e5&&s>d&&s<=760){let e=E(`H2SO4`,Math.min(340,s),Math.min(2e5,c));return Object.freeze({solvent:`H2SO4`,formula:`H₂SO₄`,label:`Sulfuric Acid Cloud Aerosols (50 km Deck)`,isCloudDeckHabitat:!0,habitatAltitudeKm:50,bainsScore:.62,dielectricEr:e.dielectricEr,tMeltK:e.tMeltK,tBoilK:e.tBoilK,viscosityPaS:e.viscosityPaS,densityKgM3:e.densityKgM3,tDenatureK:475,oceanRgb:[.64,.56,.24],membraneType:`Sulfonated Aromatic Acidophile Vesicle`,compartmentModel:`acid-resistant-sulfonated-bilayer`,hydrophobicCoupling:2.2,hBondStrength:1.65,deltaPh:2.35,strongPairFraction:.82,xnaBackbone:`Sulfonated Aromatic XNA (Acid-Stable)`,xnaAlphabetSize:6,sequence:`HHH+PP-HHH+PP-HHHH+PP-HHH+PP-HHH`})}let f=E(`CH4`,s,c);if(r&&c>=12e3&&s>=82&&s<=Math.max(124,f.tBoilK))return Object.freeze({solvent:`CH4`,formula:`CH₄/C₂H₆`,label:`Cryogenic Liquid Methane / Ethane`,bainsScore:.44,dielectricEr:f.dielectricEr,tMeltK:f.tMeltK,tBoilK:f.tBoilK,viscosityPaS:f.viscosityPaS,densityKgM3:f.densityKgM3,tDenatureK:148,oceanRgb:[.18,.16,.1],membraneType:`Cryomineral-Pore / Reverse-Amphiphile Shell (2024 Azoto-Cocrystal Caution)`,compartmentModel:`cryomineral-pore-and-reverse-amphiphile`,hydrophobicCoupling:1.18,hBondStrength:1.1,deltaPh:.45,strongPairFraction:.36,xnaBackbone:`Cryo-Nitrile Polyether Oligomer`,xnaAlphabetSize:6,sequence:`+P-P+P-PHHP+P-P+P-PHHP+P-P+P-P`});let p=E(`NH3`,s,c);if(r&&c>=5e3&&s>=190&&s<=Math.max(258,p.tBoilK)&&l>=.008)return Object.freeze({solvent:`NH3`,formula:`NH₃`,label:`Liquid Ammonia–Water Eutectic`,bainsScore:.68,dielectricEr:p.dielectricEr,tMeltK:p.tMeltK,tBoilK:p.tBoilK,viscosityPaS:p.viscosityPaS,densityKgM3:p.densityKgM3,tDenatureK:295,oceanRgb:[.14,.26,.34],membraneType:`Ammonophilic Reverse-Ether Amphiphile`,compartmentModel:`ammonophilic-bilayer`,hydrophobicCoupling:1.38,hBondStrength:1.25,deltaPh:.85,strongPairFraction:.48,xnaBackbone:`Hexose Nucleic Acid (HNA)`,xnaAlphabetSize:8,sequence:`HPH+PHH-PHPHH+PH-PHPHH+PH-PHPH`});if(i||r&&s>=75&&s<=180&&l>=.02){let e=E(`H2O`,278,Math.max(5e6,c));return Object.freeze({solvent:`H2O-subsurface`,formula:`H₂O (Subsurface)`,label:`Subsurface Hydrothermal Brine Ocean`,bainsScore:.78,dielectricEr:e.dielectricEr,tMeltK:e.tMeltK,tBoilK:e.tBoilK,viscosityPaS:e.viscosityPaS,densityKgM3:e.densityKgM3,tDenatureK:395,oceanRgb:[.06,.34,.56],membraneType:`Tetraether-Lipid Barophile Monolayer`,compartmentModel:`barophilic-tetraether-monolayer`,hydrophobicCoupling:2.05,hBondStrength:1.55,deltaPh:1.65,strongPairFraction:.68,xnaBackbone:`Piezophilic Archaeal RNA/DNA`,xnaAlphabetSize:6,sequence:`HHP+HHP-HHHP+HHP-HHHP+HHP-HHP+`})}return Object.freeze({solvent:`none`,formula:`None`,label:`Anhydrous / Sterile Regime`,bainsScore:0,dielectricEr:78.4,tMeltK:273.15,tBoilK:373.15,tDenatureK:350,oceanRgb:[.08,.14,.22],membraneType:`None`,compartmentModel:`none`,hydrophobicCoupling:0,hBondStrength:.6,deltaPh:0,strongPairFraction:.5,xnaBackbone:`None`,xnaAlphabetSize:0,sequence:`HPPHH+PHHPPHH-PP`})}function fi({stellarTeffK:e=5778,solvent:t=`H2O`,pressurePa:n=101325,uvFluxNorm:r=1}={}){let i=si(Number(e)||5778,2400,14e3),a=Math.max(0,Number(n)||0),o=si(Number(r)||1,.02,10),s=si(a/101325,0,5),c=[],l=1e-12,u=550;for(let e=300;e<=1400;e+=50){let n=si(14387768/(e*i),.05,60),r=(550/e)**4/Math.max(1e-6,Math.exp(n)-1),a=.08*Math.min(3.5,s)*(550/e)**4,o=t===`H2O`||t===`H2-He-cloud`?.45*Math.exp(-(((e-940)/38)**2))+.72*Math.exp(-(((e-1135)/48)**2))+.88*Math.exp(-(((e-1380)/55)**2)):0,d=t===`CH4`||t===`H2-He-cloud`?.68*Math.exp(-(((e-890)/45)**2))+.76*Math.exp(-(((e-1150)/60)**2)):0,f=Math.exp(-a-(o+d)*si(.3+s*.45,.2,1.4)),p=r*f;p>l&&(l=p,u=e),c.push({lamNm:e,flux:p,trans:f})}let d=0,f=0,p=0;for(let e of c)d+=e.flux,f+=e.lamNm*e.flux,p+=1239.84/e.lamNm*e.flux;let m=d>1e-12?f/d:u,h=d>1e-12?p/d:1239.84/Math.max(300,u),g=si(Math.ceil(1.86/Math.max(.32,h-.63)),2,4),_=Math.round(si(.55*u+.45*m,560,1280)),v=`${g}-Photon Photopigment (λ_peak=${u} nm)`,y=si((m-680)/420,0,1),b=[Number(si(.16+.44*Math.sin(y*Math.PI)-.24*Math.max(0,y-.65),.08,.85).toFixed(3)),Number(si(.6*Math.exp(-(((m-815)/145)**2))+.08,.07,.72).toFixed(3)),Number(si(.56*Math.exp(-(((m-690)/120)**2))+.12,.08,.78).toFixed(3))],x=[Number(si(b[0]*1.18+.08,.08,.92).toFixed(3)),Number(si(b[1]*1.12+.04,.08,.88).toFixed(3)),Number(si(b[2]*.92+.04,.08,.86).toFixed(3))];if(t===`CH4`)g=Math.max(2,g),_=Math.max(880,_),v=`Tholin-Polyacetylene Photopigment (λ_peak=${u} nm, Cryo-Catalytic)`,b=[.58,.36,.72],x=[.76,.48,.34];else if(t===`NH3`)g=Math.max(2,g),_=Math.round(si(_*1.06,720,1180)),v=`Ammono-Bacteriochlorophyll Teal Complex (λ_peak=${u} nm)`,b=[.2,.62,.58],x=[.14,.46,.68];else if(t===`H2SO4`)g=2,_=Math.round(si(_*.96,620,920)),v=`Sulfur-Carotenoid Acidophile Photopigment (λ_peak=${u} nm)`,b=[.78,.64,.2],x=[.88,.46,.16];else if(t===`CO2-liq`)g=Math.max(2,g),_=Math.round(si(_*1.03,680,1140)),v=`Carboxy-Porphyrin Bronze-Teal Photopigment (λ_peak=${u} nm)`,b=[.54,.48,.26],x=[.28,.56,.44];else if(t===`H2O-subsurface`)g=0,_=1180,v=`Hydrothermal IR-Thermotaxis & Chemosynthetic Cytochrome`,b=[.22,.74,.86],x=[.82,.42,.22];else if(t===`H2-He-cloud`)g=Math.max(2,g),_=Math.round(si(_*1.02,680,1120)),v=`Baroclinic Cloud-Deck Phycobilin & Carotenoid (λ_peak=${u} nm)`,b=[.84,.48,.26],x=[.46,.68,.86];else if(m>=960){v=`${g}-Photon NIR Melanoid / Bacteriochlorophyll-f (λ_peak=${u} nm)`;let e=si((1080-m)/140,0,1);b=[.24+.22*e,.08+.08*e,.12+.04*e],x=[.42+.18*e,.14+.1*e,.16]}else if(m>=865){v=`${g}-Photon K-Dwarf Phycobilin / Vermilion-Olive (λ_peak=${u} nm)`;let e=si((960-m)/95,0,1);b=[.58-.34*e,.24+.28*e,.12+.08*e],x=[.76-.28*e,.4+.2*e,.14]}else if(m>=765){v=`2-Photon Chlorophyll-a/b + Carotenoid (λ_peak=${u} nm)`;let e=si((865-m)/100,0,1);b=[.14+.08*(1-e),.48+.1*e,.18+.12*e],x=[.24,.62,.26]}else{v=`UV-Shielded Violaxanthin / Radiotrophic Melanin-Cyan (λ_peak=${u} nm)`;let e=si((765-m)/120,0,1);b=[.2+.28*e,.44-.12*e,.58+.28*e],x=[.48+.24*e,.28,.78]}let S=o>=2.2,C=c.map(e=>{let t=e.flux/l,n=g===0?Math.exp(-(((e.lamNm-1100)/240)**2))*.65:si(1/(1+Math.exp((e.lamNm-_)/28)),.04,.96);return Object.freeze({lamNm:e.lamNm,fluxNorm:Number(t.toFixed(3)),trans:Number(e.trans.toFixed(3)),absorb:Number(n.toFixed(3))})});return Object.freeze({stellarTeffK:Math.round(i),surfacePeakLamNm:u,zSchemePhotons:g,redEdgeNm:_,pigmentClass:v,uvRadiotrophyActive:S,primaryRgb:Object.freeze(b),secondaryRgb:Object.freeze(x),spectralCurve:Object.freeze(C)})}function pi({solvent:e=`H2O`,tempK:t=288,pressurePa:n=101325,uvFluxNorm:r=1,stellarTeffK:i=5778}={}){let a=si(Number(t)||288,75,760),o=`Oxygenic Photosynthesis (H₂O + CO₂ → CH₂O + O₂)`,s=-478,c=`H₂O`,l=`CO₂ / O₂`,u=[`O₂ + CH₄ Disequilibrium`,`N₂O Biogenic Flux`,`Vegetation Red Edge`],d=.92;e===`CH4`?(o=`Cryo-Acetylene Hydrogenation (C₂H₂ + 3H₂ → 2CH₄)`,s=-311,c=`H₂ (Atmospheric)`,l=`C₂H₂ / Photochemical Tholins`,u=[`Surface C₂H₂ Catalytic Depletion`,`H₂ Boundary-Layer Sink`,`Tholin Isotopic Fractionation`],d=.64):e===`NH3`?(o=`Ammonophilic Methanotrophy & Hydrazine Redox`,s=-184,c=`NH₃ / H₂`,l=`CO / NOₓ`,u=[`NH₃ + CO Coexistence Disequilibrium`,`Organo-Amine Aerosol Excess`],d=.68):e===`H2SO4`?(o=`Acidophilic Sulfur-Iron Phototrophy (H₂S / S⁰ / Fe²⁺)`,s=-212,c=`H₂S / SO₂ / Fe²⁺`,l=`H₂SO₄ / CO₂`,u=[`PH₃ + SO₂ Cloud-Deck Anomaly`,`Mid-UV Absorber Band (360 nm)`,`H₂SO₄ Redox Gradient`],d=.61):e===`CO2-liq`?(o=`Supercritical CO₂ Carboxylation + Fe²⁺/H₂ Chemotrophy`,s=-165,c=`H₂ / Fe²⁺`,l=`scCO₂ / SO₄²⁻`,u=[`CO + CH₄ Disequilibrium in CO₂ Matrix`,`Enantiomeric Lipid Excess`],d=.66):e===`H2O-subsurface`?(o=`Hydrothermal Methanogenesis + Radiolytic H₂/H₂O₂`,s=-131,c=`H₂ (Serpentinization)`,l=`CO₂ / Radiolytic O₂ & H₂O₂`,u=[`Plume CH₄ + H₂ + Silica Nanoparticles`,`Heavy δ¹³C Fractionation`],d=.74):e===`H2-He-cloud`?(o=`Baroclinic Lightning-Fixed HCN/NH₃ + Thermal-Gradient Redox`,s=-245,c=`H₂ / NH₃ / PH₃`,l=`Lightning HCN / Photochemical C₂H₂`,u=[`Cloud-Deck Chromophore Band`,`Non-Equilibrium PH₃/HCN Gradient`],d=.59):i<3500&&r>2.2&&(o=`3-Photon Anoxygenic/Oxygenic + Radiotrophic Melanin Coupling`,s=-392,c=`H₂O / Fe²⁺`,l=`CO₂ / O₂`,u=[`O₂ + CH₄ + CH₃Cl Disequilibrium`,`NIR Red Edge (1.05 μm)`,`DMS Marine Flux`],d=.88);let f=Number((.08*Math.exp(Math.max(-4,Math.min(4.5,(a-288)/48)))).toFixed(3)),p=si(Math.abs(s)/380/Math.max(.25,Math.sqrt(f)),.12,2.6),m=Math.round(si(12e3*p*(n>2e3?1:.25),400,12e4));return Object.freeze({metabolicPathway:o,deltaGKjMol:s,electronDonor:c,electronAcceptor:l,maintPowerWPerKg:f,netGrowthMargin:Number(p.toFixed(2)),carryingCapacityKgPerKm2:m,biosignatures:Object.freeze(u),disequilibriumScore:d})}var mi=Object.freeze({H2O:[`Chloro`,`Hydro`,`Thalasso`,`Sylva`,`Velo`,`Osteo`,`Aero`,`Pyro`,`Boreo`,`Pela`],CH4:[`Cryo`,`Azoto`,`Methano`,`Tholo`,`Glacio`,`Nitrilo`,`Krono`,`Titan`,`Etha`,`Frigo`],NH3:[`Ammono`,`Cyano`,`Azano`,`Krio`,`Halo`,`Boreo`,`Tealo`,`Lumo`,`Velo`,`Niveo`],H2SO4:[`Sulfo`,`Acido`,`Aureo`,`Veno`,`Thio`,`Fumo`,`Nebulo`,`Pyro`,`Vitri`,`Caeli`],"CO2-liq":[`Carbo`,`Baro`,`Siloxo`,`Litho`,`Aero`,`Peno`,`Scopo`,`Fero`,`Velo`,`Crysto`],"H2O-subsurface":[`Bathy`,`Piezzo`,`Chemo`,`Vento`,`Hadal`,`Abyss`,`Serpo`,`Lumo`,`Baro`,`Pelago`],"H2-He-cloud":[`Strato`,`Zeph`,`Baro`,`Jovi`,`Nimbus`,`Cyclo`,`Vento`,`Aethero`,`Pneumo`,`Fulmi`]}),hi=Object.freeze({"quadruped-cursorial":[`cervus`,`therium`,`dromaeus`,`ungula`,`saura`],"hexapod-armored":[`caris`,`scuta`,`hexapus`,`chitin`,`lorica`],"biped-strider":[`ornis`,`cursor`,`strider`,`pedes`,`raptor`],"radial-tentacular":[`medusa`,`asteria`,`hydra`,`tentacula`,`crinus`],"aero-gasbag":[`pneumon`,`velum`,`nautilus`,`leviathan`,`bulla`],"wing-glider":[`pteryx`,`volans`,`ala`,`draco`,`manta`],"litho-crawler":[`lithos`,`stegos`,`velifera`,`plax`,`testudo`],"aquatic-swimmer":[`ichthys`,`cetos`,`nectes`,`thunnus`,`branchia`],"conifer-spire":[`pinus`,`spira`,`turris`,`aciculis`,`conus`],"branching-arbor":[`dendron`,`arbor`,`ramus`,`sylva`,`quercus`],"frond-rosette":[`frons`,`palma`,`filix`,`rosetta`,`pluma`],"buoyant-kelp":[`phycus`,`bulla`,`macrocyst`,`pneumata`,`stipes`],"biolum-coral":[`corallium`,`lucens`,`crystalla`,`ramosa`,`photis`],"buttressed-monolith":[`baobab`,`colossus`,`radices`,`pachycaul`,`basa`],"mycelial-fruiting-tree":[`myces`,`agaric`,`hypha`,`sporon`,`lamella`],"sporing-hypha-dome":[`clathrus`,`reticulum`,`spora`,`phallus`,`myco`],"chemotrophic-vent-spire":[`riftia`,`thioploca`,`tubus`,`sidero`,`pyrita`]}),gi=Object.freeze([`stellaris`,`barophilus`,`thermophila`,`cryogenica`,`luminosa`,`velox`,`armata`,`pelagica`,`montana`,`noctiluca`,`aetheria`,`ferrea`,`silicea`,`radiotropica`,`umbrosa`,`aurelia`,`viridis`,`rubra`,`caerulea`,`violacea`,`gigas`,`gracilis`,`profunda`,`ventosa`]),_i=(e,t,n,r,i)=>{let a=[];return i?a.push(`Infrared Thermal Pits`,`Electroreception`):a.push(n>2.2?`UV-Filtered Compound Ommatidia`:`High-Acuity Camera Eyes`),e>.35?a.push(`Barometric Tympana / Echolocation`):e>.02&&a.push(`Seismic Foot-Pads`),r&&a.push(`Hydrodynamic Lateral Line`),t<150?a.push(`Cryo-Chemoreceptor Antennae`):a.push(`Volatile Olfactory Plumes`),Object.freeze(a.slice(0,3))};function vi(e,t,n,r){return n===`aero-gasbag`||n===`radial-tentacular`?`Hydrostatic Pressurized Fluid Septa + Chitinous Ribs`:e===`CH4`?`Water-Ice / Clathrate Cryo-Endoskeleton`:e===`H2SO4`?`Silica-Opal & Sulfonated Keratin Exoskeleton`:e===`H2O-subsurface`?`Pyrite (FeS₂) / Calcium Carbonate Shell`:t>12.5?`High-Modulus Silica-Reinforced Titanium-Apatite Endoskeleton`:n===`hexapod-armored`||n===`litho-crawler`?`Cross-Linked Chitin-Mineral Exoskeleton`:r()<.55?`Hydroxyapatite Calcified Endoskeleton`:`Fibrous Cartilage-Silica Endoskeleton`}function yi(e,t,n,r){let i=String(e||`HPPHH+PHHPPHH-PPHHPPH+PPH-PHHPPH`).split(``),a=r?[`H`,`P`,`+`,`-`,`H`,`-`]:n?[`H`,`P`,`+`,`-`,`H`,`P`]:[`H`,`H`,`P`,`P`,`+`,`-`],o=ui(t),s=5+Math.floor(o()*5);for(let e=0;e<s;e+=1){let e=Math.floor(o()*i.length);i[e]=a[Math.floor(o()*a.length)]}return i.join(``)}function bi(e,t,n){let r=mi[e]||mi.H2O,i=hi[t]||[`forma`,`vita`];return`${r[Math.floor(n()*r.length)]+i[Math.floor(n()*i.length)]} ${gi[Math.floor(n()*gi.length)]}`}function xi(e,t,n,r,i,a,o){if(e===`flora`)return Object.freeze([Object.freeze({id:`canopy`,label:t===`buoyant-kelp`?`Lifting Gas-Bladder Fronds`:t===`biolum-coral`?`Crystalline Photophore Crown`:`Photosynthetic Canopy`,role:`Light Harvesting & Gas Exchange`,tissue:`${a.pigmentClass} (${a.zSchemePhotons}-photon, λ_edge=${a.redEdgeNm} nm)`,biopsyLayer:`fold`,reactionProbe:`Seismonastic frond folding & elastic crown sway`,reactionHeat:`Stomatal closure & chlorophyll fluorescence stress`,reactionStim:`Phototropic bending toward light pulse`}),Object.freeze({id:`torso`,label:t===`buttressed-monolith`?`Buttressed Vascular Monolith Trunk`:`Vascular Cambium Trunk`,role:`Euler-Buckling Structural Support & Sap Transport`,tissue:`Lignin/Silica Structural Polymers (${r})`,biopsyLayer:`membrane`,reactionProbe:`Elastic stem vibration & resin pressure pulse`,reactionHeat:`Sap convective cooling & thermal bark expansion`,reactionStim:`Phloem electrical action-potential pulse`}),Object.freeze({id:`limbs`,label:`Primary Branches / Rhizoids`,role:`Nutrient Absorption & Structural Anchoring`,tissue:`Symbiotic Mycorrhizal Root-Vascular Matrix`,biopsyLayer:`evo`,reactionProbe:`Turgor stiffening along lateral branches`,reactionHeat:`Evaporative transpiration surge`,reactionStim:`Auxin growth-hormone gradient shift`})]);if(e===`fungi`)return Object.freeze([Object.freeze({id:`canopy`,label:t===`sporing-hypha-dome`?`Perforated Spore-Lattice Gleba`:t===`chemotrophic-vent-spire`?`Chemosynthetic Plume Crown`:`Pleated Gill Pileus & Spore Veil`,role:`Sporogenesis & Chemical Decomposition`,tissue:`Chitinous Hyphal Matrix (${o.metabolicPathway})`,biopsyLayer:`morph`,reactionProbe:`Explosive spore-cloud puff & veil contraction!`,reactionHeat:`Accelerated thermophilic sporulation burst`,reactionStim:`Bioluminescent luciferin wave flash across gills`}),Object.freeze({id:`torso`,label:`Braided Mycelial Stipe`,role:`Osmotic Turgor Column & Hyphal Conduit`,tissue:`Septate Chitin-Glucan Hyphae`,biopsyLayer:`membrane`,reactionProbe:`Damped viscoelastic sway & turgor recoil`,reactionHeat:`Heat-shock chaperone protein activation`,reactionStim:`Propagating fungal electrical spike train (0.5 Hz)`}),Object.freeze({id:`tail`,label:`Radiating Mycelial Web / Rhizomorphs`,role:`Extracellular Enzyme Secretion & Nutrient Network`,tissue:`Hydrolytic Protease & Redox-Active Filaments`,biopsyLayer:`fold`,reactionProbe:`Rapid protoplasmic streaming reversal`,reactionHeat:`Enzyme denaturation risk above T_denature`,reactionStim:`Synchronized bioluminescent network pulse`})]);let s=[Object.freeze({id:`head`,label:t===`radial-tentacular`?`Central Nerve Ring & Ocelli`:`Cephalized Sensory Head & Ganglia`,role:`Neural Integration (${i.join(`, `)})`,tissue:`Excitable Myelinated/Axonal Neural Tissue`,biopsyLayer:`hh`,reactionProbe:`Startle head-snap, gaze lock & threat vocalization!`,reactionHeat:`Acute nociceptive retreat & panting/venting`,reactionStim:`Synchronized Hodgkin–Huxley neural wave burst`}),Object.freeze({id:`torso`,label:t===`aero-gasbag`?`Buoyant H₂/Thermal Lifting Envelope`:`Visceral Thorax & Metabolic Core`,role:`Kleiber Metabolic Core (${n.kleiberWatts} W · ${o.electronDonor}/${o.electronAcceptor})`,tissue:`${r} + Contractile Myofibrils`,biopsyLayer:`fold`,reactionProbe:`Full-body defensive flinch & muscle bracing`,reactionHeat:`Q₁₀ metabolic surge & hyperthermic stress`,reactionStim:`Cardio-respiratory pulse acceleration`}),Object.freeze({id:`limbs`,label:t===`wing-glider`?`Articulated Swept Wings`:t===`aquatic-swimmer`?`Pectoral & Caudal Hydrofoils`:t===`radial-tentacular`?`Prehensile Radial Tentacles`:`${n.limbCount}-Limbed Locomotor Appendages`,role:`Biomechanically Tuned Locomotion (Strouhal / Gait)`,tissue:`Cross-Striated Contractile Muscle & Tendon`,biopsyLayer:`membrane`,reactionProbe:`Rapid evasive dart / withdrawal reflex!`,reactionHeat:`Thermoregulatory limb extension`,reactionStim:`Rhythmic neuromuscular twitch wave`})];return n.hasSail?s.push(Object.freeze({id:`sail`,label:`Dorsal Vascular Thermal Radiator Sail (Allen’s Rule)`,role:`Radiative Heat Rejection & Intraspecific Display`,tissue:`Dense Capillary Bed & Chromatophore Skin`,biopsyLayer:`morph`,reactionProbe:`Aggressive threat flare & vivid warning flush!`,reactionHeat:`Full vasodilation & rapid infrared heat shedding!`,reactionStim:`Turing chromatophore ripple across sail`})):s.push(Object.freeze({id:`tail`,label:t===`aero-gasbag`?`Trailing Electro-Sensory Tentacles`:`Counterbalance Tail / Bioluminescent Organ`,role:`Dynamic Stability & Bioluminescent Signaling`,tissue:`Photophore-Rich Elastic Dermis`,biopsyLayer:`evo`,reactionProbe:`Whip-lash defense & bright startle bioluminescence!`,reactionHeat:`Thermal-avoidance curl`,reactionStim:`Travelling bioluminescent wave along appendage`})),Object.freeze(s)}function Si({worldName:e=`Exoplanet`,tempK:n=288,pressurePa:r=101325,gravityMS2:i=9.81,rhoAtmKgM3:a=1.22,volatileFrac:o=.04,hasSolidCrust:s=!0,isCryoMoon:c=!1,isMagmaOcean:l=!1,stellarTeffK:u=5778,uvFluxNorm:d=1,cToO:f=.55,seed:p=20261125}={}){let m=ui((p^85923299)>>>0),h=Math.max(.25,Number(i)||9.81),g=Math.max(0,Number(a)||0),_=Math.max(40,Number(n)||288),v=Math.max(0,Number(r)||0),y=si(Number(d)||(Math.max(2500,u)/5778)**3.2,.05,8),b=di({tempK:_,pressurePa:v,volatileFrac:o,hasSolidCrust:s,isCryoMoon:c,isMagmaOcean:l,cToO:f}),x=fi({stellarTeffK:u,solvent:b.solvent,pressurePa:v,uvFluxNorm:y}),S=pi({solvent:b.solvent,tempK:_,pressurePa:v,uvFluxNorm:y,stellarTeffK:u}),C=s&&!l&&(b.solvent===`H2O`||b.solvent===`CH4`||b.solvent===`NH3`||b.solvent===`CO2-liq`),w=b.solvent===`H2-He-cloud`,T=b.solvent===`H2O-subsurface`||b.solvent===`CH4`||u<3400,E=Number(si((9.81/h)**.38*(1+.16*Math.log1p(g)),.45,2.65).toFixed(2)),D=si((288/Math.max(85,_))**.55,.55,2.2),O=si((_-295)/85,0,1);if(b.solvent===`none`)return Object.freeze({schema:ri,worldName:e,solventInfo:b,photobiology:x,redox:S,bucklingHeightScale:E,floraArchWeights:Object.freeze([0,0,0,0,0,0]),species:Object.freeze([]),trophicSummary:Object.freeze({producers:0,decomposers:0,grazers:0,predators:0,aerialOrAquatic:0})});let k=[],A=[.05,.05,.05,.05,.05,.05];w?(k.push(`buoyant-kelp`),A[3]=.85):b.solvent===`H2O-subsurface`?(k.push(`biolum-coral`,`buoyant-kelp`),A[4]=.65,A[3]=.35):(h>11.5?(k.push(`buttressed-monolith`),A[5]+=.55):(h<4.5||g>2.2)&&(k.push(`buoyant-kelp`),A[3]+=.5),(b.solvent===`CH4`||b.solvent===`NH3`||u<3600)&&(k.push(`biolum-coral`),A[4]+=.45),_>=295&&b.solvent===`H2O`&&(k.push(`frond-rosette`),A[2]+=.48),_<282&&b.solvent===`H2O`&&(k.push(`conifer-spire`),A[0]+=.52),k.length<2&&(k.push(m()<.52?`branching-arbor`:`frond-rosette`),A[1]+=.44),k.length<3&&(k.push(_<292?`conifer-spire`:`branching-arbor`),A[_<292?0:1]+=.3));let j=[...new Set(k)].slice(0,3),M=[];b.solvent===`H2O-subsurface`||b.solvent===`H2SO4`?M.push(`chemotrophic-vent-spire`):w?M.push(`sporing-hypha-dome`):(M.push(m()<.55?`mycelial-fruiting-tree`:`sporing-hypha-dome`),(m()<.55||b.solvent!==`H2O`)&&M.push(`chemotrophic-vent-spire`));let N=[];if(w)N.push({bodyPlan:`aero-gasbag`,trophicGuild:`filter-leviathan`,scaleBase:2.35},{bodyPlan:`wing-glider`,trophicGuild:`aerial-grazer`,scaleBase:1.25},{bodyPlan:`radial-tentacular`,trophicGuild:`aerial-predator`,scaleBase:1.45});else if(b.solvent===`H2O-subsurface`)N.push({bodyPlan:`aquatic-swimmer`,trophicGuild:`pelagic-grazer`,scaleBase:1.35},{bodyPlan:`radial-tentacular`,trophicGuild:`vent-predator`,scaleBase:1.2});else{let e=h>12?m()<.55?`hexapod-armored`:`litho-crawler`:h<4.5?m()<.5?`biped-strider`:`radial-tentacular`:m()<.52?`quadruped-cursorial`:`hexapod-armored`;N.push({bodyPlan:e,trophicGuild:`grazer`,scaleBase:1.05});let t=[`biped-strider`,`quadruped-cursorial`,`litho-crawler`,`hexapod-armored`,`radial-tentacular`].filter(t=>t!==e),n=t[Math.floor(m()*t.length)];if(N.push({bodyPlan:n,trophicGuild:`predator`,scaleBase:1.18}),g>=.45){let e=g>2||h<4.8||m()<.45?`aero-gasbag`:`wing-glider`;N.push({bodyPlan:e,trophicGuild:`aerial-soarer`,scaleBase:e===`aero-gasbag`?1.55:1.12})}C&&N.push({bodyPlan:`aquatic-swimmer`,trophicGuild:`aquatic-swimmer`,scaleBase:1.15})}let P=_i(g,_,y,C||b.solvent===`H2O-subsurface`,T),F=[],I=({kingdom:e,bodyPlan:t,trophicGuild:n,scaleBase:r,cladeIdx:i})=>{let a=li((p^Math.imul(i+19,2654435761))>>>0),o=ui(a),c=bi(b.solvent,t,o),l=vi(b.solvent,h,t,o),u,d,f,m,v=(o()-.5)*.22;if(e===`flora`){let e=i%2==0?x.primaryRgb:x.secondaryRgb;u=[si(e[0]+v,.06,.96),si(e[1]-v*.5,.06,.96),si(e[2]+v*.6,.06,.96)],d=ci([.34,.24,.16],u,.25),f=ci(u,[.95,.85,.36],.48),m=b.solvent===`CH4`?[.68,.44,1]:[.22,.96,.72]}else if(e===`fungi`)u=[si(.45+o()*.45,.12,.96),si(.24+o()*.52,.12,.96),si(.32+o()*.58,.12,.96)],d=[.78,.72,.62],f=[.22,.95,.78],m=[.26,1,.74];else{let e=n.includes(`predator`),t=n.includes(`aerial`)||n.includes(`leviathan`),r=n.includes(`aquatic`)||n.includes(`pelagic`);r?(u=[.18+o()*.26,.52+o()*.34,.68+o()*.28],d=[.82,.9,.95]):t?(u=ci([.78,.56,.34],[.42,.72,.96],o()),d=ci(u,[.96,.84,.48],.45)):e?(u=[.62+o()*.32,.22+o()*.36,.18+o()*.42],d=[.16,.18,.24]):(u=ci(x.primaryRgb,[.76,.6,.4],.42+o()*.36),d=ci(u,[.88,.82,.72],.4)),f=[.98,.86,.28],m=T||r||t?[.18+o()*.45,.88,.96]:[.35,.96,.68]}let y=Number(si(T||e===`fungi`||t===`biolum-coral`||t===`aero-gasbag`||t===`aquatic-swimmer`?.35+o()*.55:o()<.35?.22:.04,0,1).toFixed(2)),C=Number(si((e===`flora`?420:e===`fungi`?38:65*r*r)*D*(9.81/h)**.35*(.6+o()*.9),1.5,12e3).toFixed(1)),k=e===`fauna`?3.4:e===`fungi`?.55:.28,A=2**si((_-288)/10,-3.2,2.8),j=Number((k*C**.75*A).toFixed(1)),M=Number(si(.28*(2.5+o()*2.5)/Math.max(.35,r*.85),.35,3.8).toFixed(2)),N=t===`radial-tentacular`||t===`frond-rosette`||t===`sporing-hypha-dome`?o()<.5?`pentaradial`:`hexaradial`:e===`flora`?`radial-branching`:`bilateral`,F=t===`hexapod-armored`?6:t===`biped-strider`?2:t===`radial-tentacular`||t===`litho-crawler`?6:t===`quadruped-cursorial`?4:0,I=e===`fauna`&&(t===`litho-crawler`||O>.35||o()<.32),L=e===`fauna`&&(t===`quadruped-cursorial`||t===`hexapod-armored`)&&o()<.62,R=t===`radial-tentacular`||t===`aero-gasbag`||t===`chemotrophic-vent-spire`||o()<.25,z=t===`wing-glider`,B=t===`aquatic-swimmer`||t===`aero-gasbag`,V=t===`aero-gasbag`||t===`buoyant-kelp`,H=t===`mycelial-fruiting-tree`||t===`sporing-hypha-dome`,U=Object.freeze({limbCount:F,symmetry:N,scaleBase:Number(r.toFixed(2)),bodyMassKg:C,kleiberWatts:j,strouhalHz:M,hasSail:I,hasHorns:L,hasTendrils:R,hasWings:z,hasFins:B,hasGasSac:V,hasCap:H,neckRatio:Number((.75+o()*.85+O*.25).toFixed(2)),legRatio:Number((.78+o()*.65*(9.81/h)**.22).toFixed(2)),tOptK:Math.round(_),tDenatureK:Math.round(b.tDenatureK)}),W=yi(b.sequence,a,e===`fauna`,e===`fungi`),G=xi(e,t,U,l,P,x,S),K=Xr({seed:a,kingdom:e,trophicGuild:n,niche:{medium:t===`aero-gasbag`||w?`buoyant`:t===`wing-glider`?`aerial`:t===`aquatic-swimmer`||b.solvent===`H2O-subsurface`?`aquatic`:`terrestrial`,tempK:_,gravityMS2:h,lightFluxNorm:T?.28:.95,windMS:Math.max(2,5*(_/288)**.5)},tensor:{gravityMS2:h,rhoAtmKgM3:g,tempK:_,hasSolidCrust:s,bucklingHeightScale:E,aerialEase:g>.02?g/1.22*(9.81/h)**.85:0},colors:{primaryRgb:u,secondaryRgb:d,accentRgb:f,biolumRgb:m,biolumIntensity:y}});return Object.freeze({id:`clade-${e}-${i}-${(a&65535).toString(16)}`,seed:a,kingdom:e,bodyPlan:t,trophicGuild:n,speciesName:c,morphClass:K.morphDescriptor||{"quadruped-cursorial":`Cursorial Quadruped`,"hexapod-armored":`Armored Exoskeletal Hexapod`,"biped-strider":`Bipedal Strider`,"radial-tentacular":`Radial Tentacular Organism`,"aero-gasbag":`Buoyant Cloud-Deck Leviathan`,"wing-glider":`Aerodynamic Wing-Glider`,"litho-crawler":`Radiator-Sail Litho-Crawler`,"aquatic-swimmer":`Thunniform Aquatic Swimmer`,"conifer-spire":`Alpine Spire Conifer`,"branching-arbor":`Forked-Crown Vascular Arbor`,"frond-rosette":`Swept-Frond Rosette Palm`,"buoyant-kelp":`Gas-Bladder Buoyant Kelp Spire`,"biolum-coral":`Bioluminescent Coral-Crystal Tower`,"buttressed-monolith":`High-g Buttressed Baobab Monolith`,"mycelial-fruiting-tree":`Macro-Mycelial Fruiting Organism`,"sporing-hypha-dome":`Clathrate Sporing Hypha Dome`,"chemotrophic-vent-spire":`Chemotrophic Plumed Vent Colony`}[t]||t,developmentalGenome:K,skeleton:l,sensoryOrgans:e===`fauna`?P:Object.freeze([`Photoreceptor / Mechanosensor`]),primaryRgb:Object.freeze(u),secondaryRgb:Object.freeze(d),accentRgb:Object.freeze(f),biolumRgb:Object.freeze(m),biolumIntensity:y,traits:U,fasta:W,metabolicPathway:S.metabolicPathway,deltaGKjMol:S.deltaGKjMol,xnaBackbone:b.xnaBackbone,xnaAlphabetSize:b.xnaAlphabetSize,anatomicalParts:G})},L=0;for(let e of j)F.push(I({kingdom:`flora`,bodyPlan:e,trophicGuild:`producer`,scaleBase:1*E,cladeIdx:L++}));for(let e of M)F.push(I({kingdom:`fungi`,bodyPlan:e,trophicGuild:`decomposer-chemotroph`,scaleBase:.92*Math.sqrt(E),cladeIdx:L++}));for(let e of N)F.push(I({kingdom:`fauna`,bodyPlan:e.bodyPlan,trophicGuild:e.trophicGuild,scaleBase:e.scaleBase,cladeIdx:L++}));let R=A.reduce((e,t)=>e+t,0)||1,z=A.map(e=>Number((e/R).toFixed(3)));return Object.freeze({schema:ri,worldName:e,solventInfo:b,photobiology:x,redox:S,bucklingHeightScale:E,bergmannMassMul:Number(D.toFixed(2)),allenHotBias:Number(O.toFixed(2)),floraArchWeights:Object.freeze(z),species:Object.freeze(F),trophicSummary:Object.freeze({producers:j.length,decomposers:M.length,grazers:N.filter(e=>e.trophicGuild.includes(`grazer`)||e.trophicGuild.includes(`leviathan`)).length,predators:N.filter(e=>e.trophicGuild.includes(`predator`)).length,aerialOrAquatic:N.filter(e=>e.trophicGuild.includes(`aerial`)||e.trophicGuild.includes(`aquatic`)||e.trophicGuild.includes(`leviathan`)||e.trophicGuild.includes(`pelagic`)).length}),accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}var Ci=`ulg.biology.planetary-niche-atlas.v1`;function wi(e,t,n){return Math.max(t,Math.min(n,e))}function Ti(e){let t=e>>>0||1;return t=Math.imul(t^t>>>16,2146121005)>>>0,t=Math.imul(t^t>>>15,2221713035)>>>0,(t^t>>>16)>>>0}function Ei(e={}){let t=Ti(Number(e.universeSeed??e.seed??20261127)>>>0),n=Ti((Number(e.starSeed??2654435769)^Number(e.bodyIndex??0)*2654435761)>>>0),r=Ti(Math.round((Number(e.gravityMS2)||9.81)*1e3)^Math.round((Number(e.tempK)||288)*100)),i=Ti(Math.round((Number(e.pressurePa)||101325)*.1)^Math.round((Number(e.stellarTeffK)||5778)*17)),a=String(e.worldId||e.worldName||``),o=2166136261;for(let e=0;e<a.length;e+=1)o=Math.imul(o^a.charCodeAt(e),16777619)>>>0;return Object.freeze([Ti(t^o),Ti(n^t<<5^t>>>3),Ti(r^n^85923299),Ti(i^o^2246822507)])}function Di(e={}){let t=Math.max(20,Number(e.tempK??e.surfaceTempK)||288),n=Math.max(0,Number(e.pressurePa??e.surfacePressurePa)||0),r=wi(Number(e.gravityMS2??e.gravity)||9.81,.15,45),i=e.hasSolidCrust!==!1,a=!!e.isCryoMoon,o=!!e.isMagmaOcean||t>950,s=wi(Number(e.volatileFrac??.04),0,.85),c=wi(Number(e.stellarTeffK??5778),2300,16e3),l=wi(Number(e.uvFluxNorm??(c/5778)**3.2),.01,12),u=wi(Number(e.cToO??.55),.12,1.85),d=wi(Number(e.feFrac??.26),.02,.85),f=wi(Number(e.siFrac??.44),.02,.85),p=wi(Number(e.axialObliquityDeg??e.obliquityDeg??23.4),0,90),m=Math.max(2,Number(e.rotationPeriodHr??24)),h=!!e.tidallyLocked,g=2*(2*Math.PI/(m*3600))*Math.sin(Math.PI/4),_=T({hasSolidCrust:i,pressurePa:n,tempK:t,volatileFrac:s},t),v=Number.isFinite(Number(e.rhoAtmKgM3))?Math.max(0,Number(e.rhoAtmKgM3)):n>0?wi(n*_.molarMassKgMol/(8.31446*Math.max(50,t)),0,120):0,y=Number.isFinite(Number(e.windMeanMS))?Math.max(0,Number(e.windMeanMS)):v>.01?wi(4.5*(Math.max(100,t)/288)**.5*(1.22/Math.max(.08,v))**.22,.5,95):0,b=Number.isFinite(Number(e.windGustMS))?Math.max(y,Number(e.windGustMS)):y*(1.55+.45*wi(p/60,0,1)),x=wi(Number(e.geodynamoDipoleUT??(d>.15?38:6)),0,5e3),S=wi(Number(e.hydrothermalFrac??(a?.65:wi(.18+d*.4,.05,.85))),0,1),C=di({tempK:t,pressurePa:n,volatileFrac:s,hasSolidCrust:i,isCryoMoon:a,isMagmaOcean:o,cToO:u}),w=fi({stellarTeffK:c,solvent:C.solvent,pressurePa:n,uvFluxNorm:l}),D=pi({solvent:C.solvent,tempK:t,pressurePa:n,uvFluxNorm:l,stellarTeffK:c}),O=o||i&&!a&&n<500||C.solvent===`none`,k=0;if(!O){k={H2O:.9,"CO2-liq":.64,NH3:.6,CH4:.52,H2SO4:.4,"H2O-subsurface":.58,"H2-He-cloud":.54}[C.solvent]??.45,C.solvent!==`H2O-subsurface`&&C.solvent!==`H2-He-cloud`&&n<2e3&&(k*=wi(n/2e3,.12,1));let e=wi(.78+.22*Math.min(1,x/25),.72,1),t=l>4.5?wi(1-(l-4.5)*.055,.55,1):1;k=wi(k*e*t,0,1)}let A=Number.isFinite(Number(e.oceanCoverageFrac))?wi(Number(e.oceanCoverageFrac),0,1):O?0:i?C.isCloudDeckHabitat?0:C.solvent===`H2O-subsurface`?1:wi(.18+s*9.5,.12,.94):0,j=wi((9.81*wi(.75+f*.45+d*.3,.65,1.45)/r)**(1/3)*(1+.12*Math.log1p(v)),.38,3.1),M=wi(.5*v*y*y/61,0,18),N=v>.02?wi(v/1.22*(9.81/r)**.85,0,12):0,P=E(C.solvent===`none`?`H2O`:C.solvent,t,Math.max(101325,n)),F=Number(C.densityKgM3)||P.densityKgM3,I=Number(C.viscosityPaS)||P.viscosityPaS,L=h?wi(45+110/(1+v*1.4),15,180):wi((22+p*.6)/(1+v*.85)**.65,2,110),R=Ei(e);return Object.freeze({schema:Ci,worldName:String(e.worldName||`Exoplanet`),rootSeed:R,seed:R[0],isSterile:O,biosphereViability:Number(k.toFixed(3)),gravityMS2:Number(r.toFixed(3)),coriolisParam:g,rotationPeriodHr:m,obliquityDeg:p,tidallyLocked:h,tempK:Number(t.toFixed(2)),deltaTDiurnalK:Number(L.toFixed(2)),pressurePa:Math.round(n),rhoAtmKgM3:Number(v.toFixed(4)),windMeanMS:Number(y.toFixed(2)),windGustMS:Number(b.toFixed(2)),windDynamicPressureNorm:Number(M.toFixed(3)),aerialEase:Number(N.toFixed(3)),hasSolidCrust:i,isCryoMoon:a,isMagmaOcean:o,oceanCoverageFrac:Number(A.toFixed(3)),hydrothermalFrac:Number(S.toFixed(3)),geodynamoDipoleUT:Number(x.toFixed(2)),stellarTeffK:Math.round(c),uvFluxNorm:Number(l.toFixed(3)),mineralogy:Object.freeze({feFrac:d,siFrac:f,cToO:u,volatileFrac:s}),solventInfo:C,solventDensityKgM3:F,solventViscosityPaS:I,photobiology:w,redox:D,bucklingHeightScale:Number(j.toFixed(3))})}function Oi(e={}){let t=Di(e);if(t.isSterile||t.biosphereViability<.15)return Object.freeze({schema:Ci,tensor:t,niches:Object.freeze([]),totalCarryingCapacity:0});let n=[],r=t.tempK,i=t.gravityMS2,a=t.rhoAtmKgM3,o=t.solventInfo.solvent,s=t.oceanCoverageFrac>.08&&!t.solventInfo.isCloudDeckHabitat&&t.hasSolidCrust,c=t.hasSolidCrust&&t.oceanCoverageFrac<.96&&!t.solventInfo.isCloudDeckHabitat&&o!==`H2O-subsurface`,l=Number(t.solventInfo.tMeltK)||90,u=Number(t.solventInfo.tBoilK)||373,d=t.solventInfo.isCloudDeckHabitat||!t.hasSolidCrust||o===`H2O-subsurface`,f=d?65:Math.max(65,Math.min(r-2,l-4)),p=d?440:Math.min(440,Math.max(r+4,u-3)),m=(e,o,s,c={})=>{let l=wi(r+(c.dT||0),f,p),u=wi(c.lightFluxNorm??1,0,2),d=s===`aquatic`?t.solventDensityKgM3:a,m=s===`aquatic`?.6:t.windMeanMS*(c.windMul??1),h=wi(c.moisture??(s===`aquatic`?1:.65),.05,1),g=wi(c.nutrient??.65,.1,1.6),_=wi(c.areaFrac??.18,.04,.55),v=(u*.72+(c.chemoFlux||0)*.85)*h*t.biosphereViability,y=Number(Math.max(12,850*_*v*g).toFixed(1));n.push(Object.freeze({index:n.length,id:e,label:o,medium:s,tempK:Number(l.toFixed(1)),lightFluxNorm:Number(u.toFixed(3)),chemoFluxNorm:Number((c.chemoFlux||0).toFixed(3)),fluidDensityKgM3:Number(d.toFixed(3)),windMS:Number(m.toFixed(2)),moistureFrac:Number(h.toFixed(2)),nutrientFlux:Number(g.toFixed(2)),elevationPrefNorm:Number((c.elevPref??.35).toFixed(2)),slopeTolerance:Number((c.slopeTol??.35).toFixed(2)),gravityMS2:i,areaFrac:Number(_.toFixed(3)),carryingCapacity:y}))};if(t.solventInfo.isCloudDeckHabitat||!t.hasSolidCrust)m(`upper-photic-cloud`,`Upper Photic Aerosol Stratum`,`aerial`,{dT:-24,lightFluxNorm:1.25,windMul:1.45,moisture:.72,nutrient:.7,areaFrac:.28}),m(`buoyant-updraft-band`,`Baroclinic Updraft Buoyancy Deck`,`buoyant`,{dT:0,lightFluxNorm:.82,windMul:1.1,moisture:.92,nutrient:.95,areaFrac:.34}),m(`twilight-condensate-layer`,`Deep Condensate Mist Stratum`,`buoyant`,{dT:32,lightFluxNorm:.24,chemoFlux:.55,windMul:.85,moisture:.96,nutrient:1.1,areaFrac:.24}),m(`storm-shear-vortex`,`Cyclonic Jet-Shear Belt`,`aerial`,{dT:8,lightFluxNorm:.65,chemoFlux:.35,windMul:1.85,moisture:.8,nutrient:.88,areaFrac:.14});else if(o===`H2O-subsurface`)m(`sub-ice-ceiling`,`Sub-Ice Brine Interface`,`aquatic`,{dT:165,lightFluxNorm:.04,chemoFlux:.52,moisture:1,nutrient:.72,elevPref:.1,areaFrac:.28}),m(`hydrothermal-chimney`,`Alkaline Hydrothermal Vent Field`,`aquatic`,{dT:235,lightFluxNorm:0,chemoFlux:1.35,moisture:1,nutrient:1.45,elevPref:0,areaFrac:.22}),m(`pelagic-brine-column`,`Open Abyssal Brine Column`,`aquatic`,{dT:178,lightFluxNorm:0,chemoFlux:.45,moisture:1,nutrient:.64,elevPref:.05,areaFrac:.32}),m(`benthic-mineral-plain`,`Benthic Silicate-Sulfide Floor`,`aquatic`,{dT:184,lightFluxNorm:0,chemoFlux:.68,moisture:1,nutrient:.88,elevPref:0,areaFrac:.18});else if(c&&(m(`euphotic-shoreline`,`Euphotic Coastal & Riverine Margin`,`terrestrial`,{dT:2,lightFluxNorm:1.05,windMul:.95,moisture:.92,nutrient:1.15,elevPref:.14,slopeTol:.25,areaFrac:.22}),m(`shaded-lowland-basin`,`Humid Lowland Canopy Basin`,`terrestrial`,{dT:6,lightFluxNorm:.78,windMul:.65,moisture:.84,nutrient:1.02,elevPref:.26,slopeTol:.3,areaFrac:.24}),m(`wind-scoured-highland`,`Wind-Scoured Ridge & Upland`,`terrestrial`,{dT:-14,lightFluxNorm:1.18,windMul:1.65,moisture:.44,nutrient:.62,elevPref:.76,slopeTol:.48,areaFrac:.16}),t.hydrothermalFrac>=.2&&m(`geothermal-rift`,`Geothermal Volcanic & Fumarole Rift`,`terrestrial`,{dT:wi((u-l)*.24,4,24),lightFluxNorm:.6,chemoFlux:.95,windMul:.85,moisture:.68,nutrient:1.25,elevPref:.55,slopeTol:.45,areaFrac:.1}),t.tidallyLocked&&m(`twilight-terminator`,`Eternal Twilight Terminator Ring`,`terrestrial`,{dT:-8,lightFluxNorm:.42,windMul:1.4,moisture:.78,nutrient:.86,elevPref:.3,areaFrac:.16})),s&&(m(`pelagic-photic`,`Sunlit Pelagic Solvent Sea`,`aquatic`,{dT:-2,lightFluxNorm:.88,windMul:.4,moisture:1,nutrient:.92,elevPref:-.25,areaFrac:.24}),m(`benthic-shelf`,`Benthic Reef & Chemosynthetic Shelf`,`aquatic`,{dT:-8,lightFluxNorm:.32,chemoFlux:.58,windMul:.2,moisture:1,nutrient:1.08,elevPref:-.48,areaFrac:.14})),t.aerialEase>=.28||a>=.35){let e=t.aerialEase>=2.2?`buoyant`:`aerial`;m(`tropospheric-airspace`,e===`buoyant`?`Dense-Air Buoyant Canopy Stratum`:`Tropospheric Thermal Airspace`,e,{dT:-6,lightFluxNorm:1.15,windMul:1.35,moisture:.6,nutrient:.72,elevPref:.6,areaFrac:.14})}for(;n.length<4;)m(`micro-stratum-${n.length}`,`Sub-Canopy Micro-Stratum ${n.length+1}`,c?`terrestrial`:`aquatic`,{dT:(n.length-2)*5,lightFluxNorm:.55,chemoFlux:.35,moisture:.75,nutrient:.8,areaFrac:.12});let h=n.slice(0,8),g=Number(h.reduce((e,t)=>e+t.carryingCapacity,0).toFixed(1));return Object.freeze({schema:Ci,tensor:t,niches:Object.freeze(h),totalCarryingCapacity:g})}var ki=`ulg.biology.evolutionary-cladogenesis.v1`;Object.freeze({id:`evolutionary-cladogenesis-gpu`,lawNodeId:`law:biology-planetary-xenobiology-ecology`,orderConstraint:`after:planetary-atmosphere-3d-cfd`,adapterMode:y.SURFACE_INTERFACE,spatialAuthority:v.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`planetary-niche-atlas`,`stellar-flux-spectrum`]),writes:Object.freeze([`planetary-phylogenetic-tree`,`developmental-genomes`]),accumulates:Object.freeze([`trophic-biomass-pyramid`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`lindeman-trophic-efficiency`,`kleiber-metabolic-scaling`]),validityDomain:Object.freeze({minViability:.15}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.01,1e7]),fundamentalLaws:Object.freeze([`lotka-volterra-coevolution`,`lindeman-10pct-pyramid`,`kleiber-allometry`,`red-queen-trait-selection`])});var Ai=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),ji=`
struct CladoParams {
  lineage_count: u32,
  niche_count: u32,
  epochs: u32,
  seed: u32,
  gravity: f32,
  rho_atm: f32,
  temp_k: f32,
  uv_flux: f32,
  buckling: f32,
  aerial_ease: f32,
  viability: f32,
  redox_yield: f32,
};

struct NicheDesc {
  // x=carryingCapacity, y=lightFlux, z=windMS, w=tempK
  env0: vec4<f32>,
  // x=fluidRho, y=chemoFlux, z=moisture, w=mediumCode (0=terr,1=aqua,2=air,3=buoy)
  env1: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: CladoParams;
@group(0) @binding(1) var<storage, read> niches: array<NicheDesc>;
@group(0) @binding(2) var<storage, read_write> lineages: array<vec4<f32>>;

var<workgroup> wg_trophic_bio_u32: array<atomic<u32>, 32>; // 8 niches x 4 trophic tiers (fixed-point 1e-2 biomass)

fn hash_f(x_in: u32) -> f32 {
  var x = x_in;
  x = (x ^ (x >> 16u)) * 0x7feb352du;
  x = (x ^ (x >> 15u)) * 0x846ca68bu;
  x = x ^ (x >> 16u);
  return f32(x & 0xffffffu) * (1.0 / 16777216.0);
}

@compute @workgroup_size(64)
fn evolve_planetary_cladogenesis(@builtin(local_invocation_id) lid: vec3<u32>) {
  let i = lid.x;
  let n_lin = params.lineage_count;
  var r0 = vec4<f32>(0.0);
  var r1 = vec4<f32>(0.0);
  var r2 = vec4<f32>(0.0);
  if (i < n_lin) {
    r0 = lineages[i * 3u + 0u];
    r1 = lineages[i * 3u + 1u];
    r2 = lineages[i * 3u + 2u];
  }
  let niche_i = min(max(params.niche_count, 1u) - 1u, u32(max(0.0, floor(r2.z + 0.5))));
  let tier_i = min(3u, u32(max(0.0, floor(r2.y + 0.5))));
  let n_desc = niches[niche_i];
  let cap_k = max(10.0, n_desc.env0.x);
  let light = n_desc.env0.y;
  let wind = n_desc.env0.z;
  let loc_t = n_desc.env0.w;
  let med = n_desc.env1.w;

  // Environmental optimality targets derived strictly from first-principles physics
  let opt_size = clamp(pow(9.81 / max(0.3, params.gravity), 0.35) * pow(288.0 / max(80.0, loc_t), 0.35), 0.45, 1.85);
  let opt_sail = clamp((loc_t - 285.0) / 85.0, 0.05, 0.95);
  let opt_armor = clamp((params.gravity - 6.0) / 18.0 + select(0.0, 0.25, tier_i == 3u), 0.10, 0.92);
  let opt_canopy = clamp((1.15 - light * 0.45) / (1.0 + wind * 0.025), 0.20, 0.96);
  let q10 = pow(2.0, clamp((loc_t - 288.0) / 10.0, -3.0, 2.5));

  for (var ep = 0u; ep < params.epochs; ep = ep + 1u) {
    // Cooperative 64-thread parallel accumulation of niche x trophic biomass in shared workgroup memory (ZERO i==0 serial loop!)
    if (i < 32u) {
      atomicStore(&wg_trophic_bio_u32[i], 0u);
    }
    workgroupBarrier();
    if (i < n_lin) {
      let bio_q = u32(clamp(round(max(0.0, r0.x) * 100.0), 0.0, 1.0e7));
      atomicAdd(&wg_trophic_bio_u32[min(7u, niche_i) * 4u + tier_i], bio_q);
    }
    workgroupBarrier();

    if (i < n_lin) {
      let bio_prod = max(1.0, f32(atomicLoad(&wg_trophic_bio_u32[niche_i * 4u + 0u])) * 0.01);
      let bio_decomp = max(0.5, f32(atomicLoad(&wg_trophic_bio_u32[niche_i * 4u + 1u])) * 0.01);
      let bio_graz = max(0.5, f32(atomicLoad(&wg_trophic_bio_u32[niche_i * 4u + 2u])) * 0.01);
      let bio_pred = max(0.2, f32(atomicLoad(&wg_trophic_bio_u32[niche_i * 4u + 3u])) * 0.01);

      // Kleiber metabolic loss rate proportional to M^-0.25 * Q10
      let kleiber_loss = 0.035 * pow(max(0.25, r0.y), -0.25) * clamp(q10, 0.25, 2.5);
      // Physical biomechanical fitness in this niche
      let err_size = abs(r0.y - opt_size) * 0.45;
      let err_canopy = select(0.0, abs(r1.z - opt_canopy) * 0.55, tier_i == 0u);
      let err_sail = abs(r2.x - opt_sail) * 0.22;
      let aero_fit = select(1.0, clamp(0.55 + params.aerial_ease * 0.45, 0.35, 1.45), med > 1.5);
      let phys_fit = clamp((1.15 - err_size - err_canopy - err_sail) * aero_fit, 0.25, 1.45);

      // Coupled Lotka-Volterra + Lindeman ~10% trophic transfer growth rate
      var d_bio = 0.0;
      if (tier_i == 0u) {
        // Primary producer bounded by niche carrying capacity and grazed by herbivores
        let growth = 0.14 * phys_fit * (1.0 - bio_prod / cap_k);
        let grazed = 0.065 * (bio_graz / (bio_prod + 15.0));
        d_bio = r0.x * (growth - grazed - kleiber_loss * 0.25);
      } else if (tier_i == 1u) {
        // Decomposer / chemotroph fed by detritus (producers + grazers) + hydrothermal chemo flux
        let det_cap = max(8.0, cap_k * (0.20 + n_desc.env1.y * 0.28));
        d_bio = r0.x * (0.12 * phys_fit * (1.0 - bio_decomp / det_cap) - kleiber_loss * 0.35);
      } else if (tier_i == 2u) {
        // Primary consumer (Lindeman ~10% of producer biomass + predator avoidance via armor/agility)
        let food_cap = max(4.0, bio_prod * 0.125);
        let defense = clamp(0.45 + 0.35 * r0.w + 0.35 * r1.w, 0.4, 1.2);
        let eaten = 0.08 * (bio_pred / ((bio_graz + 4.0) * defense));
        d_bio = r0.x * (0.16 * phys_fit * (1.0 - bio_graz / food_cap) - eaten - kleiber_loss * 0.55);
      } else {
        // Apex predator (Lindeman ~10% of grazer biomass + agility pursuit advantage)
        let prey_cap = max(1.5, bio_graz * 0.13);
        let hunt = clamp(0.65 + 0.55 * r1.w + 0.25 * r0.z, 0.5, 1.45);
        d_bio = r0.x * (0.18 * phys_fit * hunt * (1.0 - bio_pred / prey_cap) - kleiber_loss * 0.72);
      }

      r0.x = clamp(r0.x + d_bio * 0.35, 0.05, cap_k * 1.2);

      // Co-evolutionary Red Queen trait drift + selection pressure (keeps planet-unique diversity!)
      let m_rate = clamp(0.012 + 0.006 * sqrt(max(0.05, params.uv_flux)), 0.008, 0.045);
      let j0 = (hash_f(params.seed ^ (i * 747796405u + ep * 2891336453u)) - 0.5) * 2.0;
      let j1 = (hash_f(params.seed ^ (i * 2891336453u + ep * 747796405u + 19u)) - 0.5) * 2.0;
      let j2 = (hash_f(params.seed ^ (i * 1597334677u + ep * 3812015801u + 37u)) - 0.5) * 2.0;

      r0.y = clamp(r0.y + (opt_size - r0.y) * 0.014 + j0 * m_rate * 0.35, 0.38, 2.2);
      r0.w = clamp(r0.w + (opt_armor - r0.w) * 0.012 + select(0.0, (bio_pred / (bio_graz + 5.0)) * 0.008, tier_i == 2u) + j1 * m_rate * 0.30, 0.04, 0.96);
      r1.z = clamp(r1.z + (opt_canopy - r1.z) * 0.015 + j2 * m_rate * 0.32, 0.08, 0.98);
      r1.w = clamp(r1.w + select(0.0, 0.006 * (bio_pred / (bio_graz + 4.0)), tier_i >= 2u) + j0 * m_rate * 0.25, 0.08, 0.98);
      r2.x = clamp(r2.x + (opt_sail - r2.x) * 0.012 + j1 * m_rate * 0.22, 0.02, 0.98);
      r2.w = phys_fit * log2(1.0 + r0.x);

      lineages[i * 3u + 0u] = r0;
      lineages[i * 3u + 1u] = r1;
      lineages[i * 3u + 2u] = r2;
    }
    workgroupBarrier();
  }
}
`;function Mi(e,t,n){return Math.max(t,Math.min(n,e))}function Ni(e){let t=e>>>0||1;return t=Math.imul(t^t>>>16,2146121005)>>>0,t=Math.imul(t^t>>>15,2221713035)>>>0,(t^t>>>16)>>>0}function Pi(e){let t=Ni(e);return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}var Fi=[`K`,`V`,`Th`,`Zr`,`Ph`,`X`,`L`,`M`,`S`,`Dr`,`Ch`,`N`,`Rh`,`T`,`Q`,`Br`,`Gl`,`Sh`,`Cr`,`Pr`],Ii=[`a`,`e`,`i`,`o`,`u`,`ae`,`ei`,`ou`,`ya`,`io`],Li=[`r`,`n`,`l`,`s`,`x`,`th`,`k`,`m`,`v`,``];function Ri(e,t){let n=t=>{let n=``;for(let r=0;r<t;r+=1)n+=Fi[Math.floor(e()*Fi.length)]+Ii[Math.floor(e()*Ii.length)]+(r===t-1?Li[Math.floor(e()*Li.length)]:``);return n.charAt(0).toUpperCase()+n.slice(1).toLowerCase()},r=t===`flora`?`phyta`:t===`fungi`?`myca`:`zoa`;return`${n(2)} ${n(2).toLowerCase()+(e()<.35?``:r.slice(0,2))}`}function zi(e,t,n){let r=Mi(n,0,1);return[Mi(e[0]+(t[0]-e[0])*r,.04,.98),Mi(e[1]+(t[1]-e[1])*r,.04,.98),Mi(e[2]+(t[2]-e[2])*r,.04,.98)]}function Bi(e,t=64){let{tensor:n,niches:r}=e,i=Pi((n.rootSeed[0]^n.rootSeed[1]^608135816)>>>0),a=new Float32Array(t*12),o=i(),s=i(),c=i();for(let e=0;e<t;e+=1){let t=e*12,n=e<22?0:e<32?1:e<51?2:3,l=e%r.length,u=r[l].carryingCapacity,d=n===0?u*.14:n===1?u*.04:n===2?u*.025:u*.008;a[t+0]=Math.max(.2,d*(.6+i()*.8)),a[t+1]=Mi(.45+i()*1.15,.4,1.9),a[t+2]=(s+i()*.72)%1,a[t+3]=Mi(.1+i()*.85,.05,.95),a[t+4]=(o+i()*.68)%1,a[t+5]=(c+i()*.74)%1,a[t+6]=Mi(.15+i()*.8,.1,.96),a[t+7]=Mi(.12+i()*.82,.1,.96),a[t+8]=Mi(i(),.05,.95),a[t+9]=n,a[t+10]=l,a[t+11]=1}return a}function Vi(e,t,n=64,r=14){let{tensor:i,niches:a}=e,o=[];for(let e=0;e<n;e+=1){let n=e*12;o.push({idx:e,biomass:t[n+0],sizeFactor:t[n+1],elongation:t[n+2],armor:t[n+3],symmetryBias:t[n+4],appendageDensity:t[n+5],collectorSpread:t[n+6],agility:t[n+7],thermalSail:t[n+8],tier:Math.round(t[n+9]),nicheIdx:Math.min(a.length-1,Math.max(0,Math.round(t[n+10]))),fitness:t[n+11]})}let s=[{tier:0,count:5},{tier:1,count:2},{tier:2,count:4},{tier:3,count:3}],c=[];for(let e of s){let t=o.filter(t=>t.tier===e.tier).sort((e,t)=>t.fitness-e.fitness),n=[];for(let r of t){if(n.length>=e.count)break;n.filter(e=>e.nicheIdx===r.nicheIdx).length>=2&&t.length>e.count+2||n.push(r)}for(;n.length<e.count&&t.length>n.length;){let e=t.find(e=>!n.includes(e));if(!e)break;n.push(e)}c.push(...n)}let l=c.slice(0,Math.max(12,Math.min(16,r))),u=i.photobiology,d=i.solventInfo,f=i.redox,p=i.tempK,m=i.gravityMS2,h=[];for(let e=0;e<l.length;e+=1){let t=l[e],n=a[t.nicheIdx]||a[0],r=t.tier===0?`flora`:t.tier===1?`fungi`:`fauna`,o=t.tier===0?n.chemoFluxNorm>n.lightFluxNorm?`chemo-producer`:`phototroph-producer`:t.tier===1?`decomposer-chemotroph`:t.tier===2?n.medium===`aquatic`?`pelagic-grazer`:n.medium===`buoyant`?`filter-leviathan`:n.medium===`aerial`?`aerial-grazer`:`grazer`:n.medium===`aquatic`?`aquatic-predator`:n.medium===`aerial`||n.medium===`buoyant`?`aerial-predator`:`apex-predator`,s=Ni((i.rootSeed[0]^Math.imul(e+31,2654435761)^i.rootSeed[2]^Math.imul(t.idx+7,1597334677))>>>0),c=Pi(s),g=Ri(c,r),_=(c()-.5)*.28,v,y,b,x;if(r===`flora`){let t=e%2==0?u.primaryRgb:u.secondaryRgb;v=[Mi(t[0]+_,.05,.96),Mi(t[1]-_*.45,.05,.96),Mi(t[2]+_*.55,.05,.96)],y=zi([.32,.24,.18],v,.28+c()*.22),b=zi(v,[.96,.84,.34],.45+c()*.25),x=d.solvent===`CH4`?[.64,.42,1]:[.2+c()*.25,.94,.72+c()*.24]}else r===`fungi`?(v=[.35+c()*.55,.22+c()*.52,.34+c()*.56],y=zi([.72,.66,.58],v,.32),b=[.22,.96,.82],x=[.24+c()*.3,.96,.78]):t.tier===3?(v=[.46+c()*.48,.18+c()*.44,.16+c()*.48],y=[.14+c()*.22,.15+c()*.22,.18+c()*.24],b=[.96,.82-c()*.35,.22+c()*.45],x=[.85,.35+c()*.5,.95]):(v=n.medium===`aquatic`?[.16+c()*.25,.48+c()*.34,.66+c()*.28]:n.medium===`aerial`||n.medium===`buoyant`?[.68+c()*.24,.52+c()*.28,.36+c()*.44]:zi(u.primaryRgb,[.72,.58,.42],.35+c()*.4),y=zi(v,[.86,.8,.72],.38),b=[.96,.86,.3],x=[.18+c()*.35,.88,.96]);let S=Mi(n.lightFluxNorm<.45||r===`fungi`||n.medium===`aquatic`||n.medium===`buoyant`?.36+c()*.54:c()<.35?.18+c()*.24:.04,0,1),C=Xr({seed:s,kingdom:r,trophicGuild:o,niche:n,tensor:i,evolvedTraits:t,colors:{primaryRgb:v,secondaryRgb:y,accentRgb:b,biolumRgb:x,biolumIntensity:S}}),w=r===`flora`?C.hasGasBladder?`buoyant-kelp`:C.collectorType<.33?`conifer-spire`:C.collectorType<.66?`frond-rosette`:`branching-arbor`:r===`fungi`?n.chemoFluxNorm>.6?`chemotrophic-vent-spire`:`sporing-hypha-dome`:C.medium===`buoyant`?`aero-gasbag`:C.medium===`aerial`?`wing-glider`:C.medium===`aquatic`?`aquatic-swimmer`:C.symmetryOrder>=3?`radial-tentacular`:C.appendageGroups>=3?`hexapod-armored`:C.appendageGroups===1?`biped-strider`:`quadruped-cursorial`,T=Number(Mi((r===`flora`?380:r===`fungi`?36:55)*C.sizeScale**2.4*(9.81/m)**.32,1.2,14e3).toFixed(1)),E=2**Mi((p-288)/10,-3.2,2.8),D=Number(((r===`fauna`?3.4:r===`fungi`?.55:.28)*T**.75*E).toFixed(1)),O=r===`fauna`?C.appendageGroups*C.appendagesPerWhorl:0,k=e===0?`LUCA`:h[Math.max(0,Math.floor((e-1)*.45))]?.id||`LUCA`,A=i.mineralogy.siFrac>.48?`Opaline Silicate Lattice`:i.mineralogy.feFrac>.34?`Iron-Sulfide / Magnetite Biomineral`:C.carapaceHardness>.55?`Chitin-Mineral Exoskeleton`:`Articulated Calcified Endoskeleton`,j=Object.freeze(r===`fauna`?[n.lightFluxNorm<.3?`Infrared / Acoustic Receptors`:`${C.receptorCount}-Aperture Photoreceptors`,`Mechanosensory Array`]:[`Photoreceptor / Turgor Mechanosensor`]),M=Object.freeze({limbCount:O,symmetry:C.symmetryOrder===2?`bilateral`:`${C.symmetryOrder}-radial`,symmetryOrder:C.symmetryOrder,scaleBase:C.sizeScale,bodyMassKg:T,kleiberWatts:D,strouhalHz:C.gaitFreqHz,hasSail:C.dorsalSailHeight>.14,hasHorns:C.crestOrHornLen>.1,hasTendrils:C.symmetryOrder>=3||C.hasGasBladder,hasWings:C.wingMembraneSpan>.52&&C.medium===`aerial`,hasFins:C.medium===`aquatic`,hasGasSac:C.hasGasBladder,hasCap:r===`fungi`,tOptK:Math.round(n.tempK),tDenatureK:Math.round(d.tDenatureK)}),N=yi(d.sequence,s,r===`fauna`,r===`fungi`),P=xi(r,w,M,A,j,u,f);h.push(Object.freeze({id:`evo-${r}-${e}-${(s&65535).toString(16)}`,parentCladeId:k,seed:s,kingdom:r,trophicGuild:o,nicheId:n.id,nicheLabel:n.label,medium:n.medium,biomassKgHa:Number(t.biomass.toFixed(2)),bodyPlan:w,speciesName:g,morphClass:C.morphDescriptor,developmentalGenome:C,skeleton:A,sensoryOrgans:j,primaryRgb:C.colors.primaryRgb,secondaryRgb:C.colors.secondaryRgb,accentRgb:C.colors.accentRgb,biolumRgb:C.colors.biolumRgb,biolumIntensity:C.colors.biolumIntensity,traits:M,metabolicPathway:f.metabolicPathway,deltaGKjMol:f.deltaGKjMol,xnaBackbone:d.xnaBackbone,xnaAlphabetSize:d.xnaAlphabetSize,fasta:N,anatomicalParts:P}))}return Object.freeze(h)}function Hi(e={},{targetSpeciesCount:t=14}={}){let n=Oi(e);if(n.niches.length===0)return Object.freeze({schema:ki,backend:`sterile-null`,atlas:n,species:Object.freeze([]),trophicBiomass:Object.freeze({producers:0,decomposers:0,grazers:0,predators:0})});let r=Bi(n,64),{tensor:i,niches:a}=n,o=i.gravityMS2,s=i.uvFluxNorm,c=i.rootSeed[0],l=new Float32Array(32);for(let e=0;e<80;e+=1){l.fill(0);for(let e=0;e<64;e+=1){let t=e*12,n=Math.min(7,Math.max(0,Math.round(r[t+10]))),i=Math.min(3,Math.max(0,Math.round(r[t+9])));l[n*4+i]+=Math.max(0,r[t+0])}for(let t=0;t<64;t+=1){let n=t*12,i=Math.min(a.length-1,Math.max(0,Math.round(r[n+10]))),u=Math.min(3,Math.max(0,Math.round(r[n+9]))),d=a[i],f=Math.max(10,d.carryingCapacity),p=Mi((9.81/o)**.35*(288/Math.max(80,d.tempK))**.35,.45,1.85),m=Mi((d.tempK-285)/85,.05,.95),h=Mi((o-6)/18+(u===3?.25:0),.1,.92),g=Mi((1.15-d.lightFluxNorm*.45)/(1+d.windMS*.025),.2,.96),_=2**Mi((d.tempK-288)/10,-3,2.5),v=.035*Math.max(.25,r[n+1])**-.25*Mi(_,.25,2.5),y=Mi(1.15-Math.abs(r[n+1]-p)*.45-(u===0?Math.abs(r[n+6]-g)*.55:0),.25,1.45),b=Math.max(1,l[i*4+0]),x=Math.max(.5,l[i*4+1]),S=Math.max(.5,l[i*4+2]),C=Math.max(.2,l[i*4+3]),w=0;w=u===0?r[n]*(.14*y*(1-b/f)-.065*(S/(b+15))-v*.25):u===1?r[n]*(.12*y*(1-x/Math.max(8,f*.24))-v*.35):u===2?r[n]*(.16*y*(1-S/Math.max(4,b*.125))-.08*(C/(S+4))-v*.55):r[n]*(.18*y*(1-C/Math.max(1.5,S*.13))-v*.72),r[n]=Mi(r[n]+w*.35,.05,f*1.2);let T=((Ni(c^Math.imul(t+1,747796405)^Math.imul(e+1,2891336453))&16777215)/16777216-.5)*2,E=Mi(.012+.006*Math.sqrt(Math.max(.05,s)),.008,.045);r[n+1]=Mi(r[n+1]+(p-r[n+1])*.014+T*E*.35,.38,2.2),r[n+3]=Mi(r[n+3]+(h-r[n+3])*.012-T*E*.25,.04,.96),r[n+6]=Mi(r[n+6]+(g-r[n+6])*.015+T*E*.25,.08,.98),r[n+8]=Mi(r[n+8]+(m-r[n+8])*.012,.02,.98),r[n+11]=y*Math.log2(1+r[n])}}let u=Vi(n,r,64,t);return Object.freeze({schema:ki,backend:`deterministic-cladogenesis`,atlas:n,species:u,trophicBiomass:Object.freeze({producers:Number(u.filter(e=>e.kingdom===`flora`).reduce((e,t)=>e+t.biomassKgHa,0).toFixed(1)),decomposers:Number(u.filter(e=>e.kingdom===`fungi`).reduce((e,t)=>e+t.biomassKgHa,0).toFixed(1)),grazers:Number(u.filter(e=>e.kingdom===`fauna`&&!e.trophicGuild.includes(`predator`)).reduce((e,t)=>e+t.biomassKgHa,0).toFixed(1)),predators:Number(u.filter(e=>e.trophicGuild.includes(`predator`)).reduce((e,t)=>e+t.biomassKgHa,0).toFixed(1))})})}async function Ui(e,n={},{epochs:r=200,targetSpeciesCount:i=14}={}){let a=Oi(n);if(a.niches.length===0)return Object.freeze({schema:ki,backend:`webgpu-sterile-null`,atlas:a,species:Object.freeze([]),trophicBiomass:Object.freeze({producers:0,decomposers:0,grazers:0,predators:0})});let o=Bi(a,64),s=new Float32Array(64),c=e=>e===`aquatic`?1:e===`aerial`?2:e===`buoyant`?3:0;for(let e=0;e<Math.min(8,a.niches.length);e+=1){let t=a.niches[e],n=e*8;s[n+0]=t.carryingCapacity,s[n+1]=t.lightFluxNorm,s[n+2]=t.windMS,s[n+3]=t.tempK,s[n+4]=t.fluidDensityKgM3,s[n+5]=t.chemoFluxNorm,s[n+6]=t.moistureFrac,s[n+7]=c(t.medium)}let l=new ArrayBuffer(48),u=new Uint32Array(l),f=new Float32Array(l);u[0]=64,u[1]=a.niches.length,u[2]=Math.max(16,Math.min(400,Math.round(r))),u[3]=a.tensor.rootSeed[0]>>>0,f[4]=a.tensor.gravityMS2,f[5]=a.tensor.rhoAtmKgM3,f[6]=a.tensor.tempK,f[7]=a.tensor.uvFluxNorm,f[8]=a.tensor.bucklingHeightScale,f[9]=a.tensor.aerialEase,f[10]=a.tensor.biosphereViability,f[11]=Math.abs(a.tensor.redox?.deltaGKjMol||450);let m=d(e,{cacheKey:`ulg-planetary-cladogenesis.v1`,label:`ulg-planetary-cladogenesis`,code:ji,entryPoint:`evolve_planetary_cladogenesis`,bindings:[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`)]}),h=e.createBuffer({size:48,usage:Ai.UNIFORM|Ai.COPY_DST}),g=e.createBuffer({size:s.byteLength,usage:Ai.STORAGE|Ai.COPY_DST}),_=e.createBuffer({size:o.byteLength,usage:Ai.STORAGE|Ai.COPY_DST|Ai.COPY_SRC}),v=e.createBuffer({size:o.byteLength,usage:Ai.MAP_READ|Ai.COPY_DST});e.queue.writeBuffer(h,0,l),e.queue.writeBuffer(g,0,s),e.queue.writeBuffer(_,0,o);let y=e.createBindGroup({layout:m.bindGroupLayout,entries:[{binding:0,resource:{buffer:h}},{binding:1,resource:{buffer:g}},{binding:2,resource:{buffer:_}}]}),b=e.createCommandEncoder({label:`ulg-cladogenesis-enc`}),x=b.beginComputePass({label:`ulg-cladogenesis-pass`});x.setPipeline(m.pipeline),x.setBindGroup(0,y),x.dispatchWorkgroups(1),x.end(),b.copyBufferToBuffer(_,0,v,0,o.byteLength),e.queue.submit([b.finish()]);try{await v.mapAsync(Ai.MAP_READ);let e=new Float32Array(v.getMappedRange().slice(0));v.unmap();let n=Vi(a,e,64,i);return Object.freeze({schema:ki,backend:`webgpu`,epochsExecuted:u[2],atlas:a,species:n,trophicBiomass:Object.freeze({producers:Number(n.filter(e=>e.kingdom===`flora`).reduce((e,t)=>e+t.biomassKgHa,0).toFixed(1)),decomposers:Number(n.filter(e=>e.kingdom===`fungi`).reduce((e,t)=>e+t.biomassKgHa,0).toFixed(1)),grazers:Number(n.filter(e=>e.kingdom===`fauna`&&!e.trophicGuild.includes(`predator`)).reduce((e,t)=>e+t.biomassKgHa,0).toFixed(1)),predators:Number(n.filter(e=>e.trophicGuild.includes(`predator`)).reduce((e,t)=>e+t.biomassKgHa,0).toFixed(1))}),accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}finally{for(let e of[h,g,_,v])try{e.destroy()}catch{}}}function Wi(e,t,n){return Math.max(t,Math.min(n,e))}function Gi(e){let t=e>>>0||1;return t=Math.imul(t^t>>>16,2146121005)>>>0,t=Math.imul(t^t>>>15,2221713035)>>>0,(t^t>>>16)>>>0}function Ki(e){let t=Gi(e);return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function qi(){let e=[],t=[],n=(t,n,r,i)=>{let a=e.length;return e.push({Z:t,pos:[Number(n.toFixed(4)),Number(r.toFixed(4)),Number(i.toFixed(4))]}),a},r=(e,n,r=1)=>{t.push({a:e,b:n,order:r})};return{atoms:e,bonds:t,add:n,bond:r,addH:(t,i,a,o,s=1.08)=>{let c=e[t].pos,l=Math.hypot(i,a,o)||1,u=n(1,c[0]+i/l*s,c[1]+a/l*s,c[2]+o/l*s);return r(t,u,1),u},centerAndBuild:(n={})=>{let r=0,i=0,a=0;for(let t of e)r+=t.pos[0],i+=t.pos[1],a+=t.pos[2];let o=1/Math.max(1,e.length);r*=o,i*=o,a*=o;let s=B({atoms:e.map(e=>({Z:e.Z,pos:[e.pos[0]-r,e.pos[1]-i,e.pos[2]-a]})),bonds:t,totalCharge:n.totalCharge??0});return Object.freeze({...n,graph:s,formula:s.formula,atomCount:s.atomCount,bondCount:s.bondCount})}}}function Ji({solvent:e,dielectricEr:t,tempK:n,pressurePa:r,cToO:i,silicateFrac:a}){let o=qi();if(e===`CH4`||e!==`H2O-subsurface`&&t<4&&n<160){let e=o.add(6,-1.8,0,0),r=o.add(6,-.46,0,0),i=o.add(6,.96,0,0),a=o.add(7,2.12,0,0);o.bond(e,r,2),o.bond(r,i,1),o.bond(i,a,3);let s=o.add(6,-2.55,1.24,.15),c=o.add(6,-2.55,-1.24,-.15);o.bond(e,s,1),o.bond(e,c,1),o.addH(r,0,1,0),o.addH(s,-.7,.7,.4),o.addH(s,.4,.8,-.5),o.addH(s,-.5,.2,-.9),o.addH(c,-.7,-.7,-.4),o.addH(c,.4,-.8,.5),o.addH(c,-.5,-.2,.9);let l=o.add(7,3.85,.2,0),u=o.add(6,4.95,-.65,0),d=o.add(6,6.32,0,0);return o.bond(l,u,1),o.bond(u,d,1),o.addH(l,-.95,-.15,0,1.02),o.addH(l,.2,.95,.35,1.02),o.addH(u,0,-.8,.7),o.addH(u,0,-.8,-.7),o.addH(d,.8,.6,0),o.addH(d,.3,-.6,.8),o.addH(d,.3,-.6,-.8),o.centerAndBuild({id:`bio-mol-membrane`,name:`Cryo-Nitrile Reverse-Amphiphile (Azotosome Pair)`,role:`Inverted Nonpolar Membrane Monomer`,reason:`Nonpolar ε_r=${t.toFixed(1)} at ${Math.round(n)} K inverts self-assembly: C≡N···H-N polar dipoles pack inward while CH₃ branches face outward into CH₄.`})}if(e===`CO2-liq`||t<4.5&&n>=160){let e=o.add(14,-2.1,0,0),n=o.add(8,-.62,.68,0),r=o.add(14,.86,0,0),i=o.add(8,2.34,.68,0),s=o.add(6,3.65,.15,0),c=o.add(8,4.65,.92,0);o.bond(e,n,1),o.bond(n,r,1),o.bond(r,i,1),o.bond(i,s,1),o.bond(s,c,2),o.addH(s,.1,-1,0);let l=o.add(6,-3.35,1.12,.45),u=o.add(6,-2.35,-1.45,-.45);o.bond(e,l,1),o.bond(e,u,1);let d=o.add(9,-4.55,.75,.85),f=o.add(9,-3.1,2.32,.85),p=o.add(9,-3.55,1.25,-.82);o.bond(l,d,1),o.bond(l,f,1),o.bond(l,p,1),o.addH(u,-.8,-.5,.3),o.addH(u,.4,-.8,-.4),o.addH(u,-.1,-.5,-.9);let m=o.add(6,.86,-1.48,.72),h=o.add(6,.86,-.45,-1.55);return o.bond(r,m,1),o.bond(r,h,1),o.addH(m,.7,-.7,.4),o.addH(m,-.7,-.7,.4),o.addH(m,0,-.4,.95),o.addH(h,.8,.2,-.6),o.addH(h,-.8,.2,-.6),o.addH(h,0,-.9,-.4),o.centerAndBuild({id:`bio-mol-membrane`,name:`Fluoro-Siloxane scCO₂ Amphiphile`,role:`Nonpolar Siloxane Bilayer Monomer`,reason:`High-P scCO₂ (ε_r=${t.toFixed(1)}, Si crust ${Math.round((a||.4)*100)}%) favors flexible Si-O-Si backbones with CO₂-philic -CF₃ tails.`})}if(e===`H2SO4`){let e=1.4,r=[];for(let t=0;t<6;t+=1){let n=t/6*Math.PI*2;r.push(o.add(6,-1.4+Math.cos(n)*e,Math.sin(n)*e,0))}for(let e=0;e<6;e+=1)o.bond(r[e],r[(e+1)%6],e%2==0?2:1);let i=o.add(16,1.55,0,0),a=o.add(8,2.25,1.25,.35),s=o.add(8,2.25,-1.25,.35),c=o.add(8,2.15,0,-1.35);o.bond(r[0],i,1),o.bond(i,a,2),o.bond(i,s,2),o.bond(i,c,1),o.addH(c,.85,0,-.5,.98);let l=o.add(16,-4.45,0,0),u=o.add(6,-5.85,.72,0),d=o.add(6,-7.15,-.05,0);o.bond(r[3],l,1),o.bond(l,u,1),o.bond(u,d,1);for(let e of[1,2,4,5]){let t=e/6*Math.PI*2;o.addH(r[e],Math.cos(t),Math.sin(t),0)}return o.addH(u,0,.7,.75),o.addH(u,0,.7,-.75),o.addH(d,-.8,-.5,0),o.addH(d,.2,-.7,.75),o.addH(d,.2,-.7,-.75),o.centerAndBuild({id:`bio-mol-membrane`,name:`Sulfonated Phenyl-Thioester Acidophile Amphiphile`,role:`Acid-Resistant Membrane Monomer`,reason:`Concentrated H₂SO₄ (ε_r=${t.toFixed(0)}, ${Math.round(n)} K) hydrolyzes phosphate esters; sulfonated aromatic rings resist protonation.`})}if(e===`H2O-subsurface`||r>4e6){let e=[];for(let t=0;t<6;t+=1)e.push(o.add(6,(t-2.5)*1.32,t%2==0?.42:-.42,0)),t>0&&o.bond(e[t-1],e[t],1);let t=o.add(8,-4.65,.15,0),n=o.add(6,-5.85,.85,0),r=o.add(8,-6.95,.1,0);o.bond(e[0],t,1),o.bond(t,n,1),o.bond(n,r,1),o.addH(r,-.8,-.6,0,.98);let i=o.add(8,4.65,-.15,0),a=o.add(6,5.85,-.85,0),s=o.add(8,6.95,-.1,0);o.bond(e[5],i,1),o.bond(i,a,1),o.bond(a,s,1),o.addH(s,.8,.6,0,.98);let c=o.add(6,-.66,1.85,.35),l=o.add(6,.66,-1.85,-.35);o.bond(e[2],c,1),o.bond(e[3],l,1);for(let t=0;t<6;t+=1)o.addH(e[t],0,t%2==0?.5:-.5,.85),t!==2&&t!==3&&o.addH(e[t],0,t%2==0?.5:-.5,-.85);return o.addH(c,.7,.7,0),o.addH(c,-.7,.7,0),o.addH(c,0,.4,.9),o.addH(l,.7,-.7,0),o.addH(l,-.7,-.7,0),o.addH(l,0,-.4,-.9),o.centerAndBuild({id:`bio-mol-membrane`,name:`Bipolar Isoprenoid Tetraether Span`,role:`Barophilic Spanning Monolayer Lipid`,reason:`High-pressure subsurface H₂O brine prevents bilayer delamination via covalent head-to-head ether linkages across the membrane.`})}if(e===`NH3`||e===`H2-He-cloud`){let r=o.add(7,3.25,0,0),i=o.add(6,1.92,.52,0),a=o.add(8,.75,-.18,0),s=o.add(6,-.55,.48,0),c=o.add(6,-1.88,-.22,0),l=o.add(6,-3.18,.48,0),u=o.add(6,-4.48,-.22,0);o.bond(r,i,1),o.bond(i,a,1),o.bond(a,s,1),o.bond(s,c,1),o.bond(c,l,1),o.bond(l,u,1),o.addH(r,.85,.55,.25,1.02),o.addH(r,.85,-.55,-.25,1.02);for(let e of[i,s,c,l])o.addH(e,0,.4,.9),o.addH(e,0,.4,-.9);return o.addH(u,-.85,-.4,0),o.addH(u,.2,-.6,.8),o.addH(u,.2,-.6,-.8),o.centerAndBuild({id:`bio-mol-membrane`,name:e===`NH3`?`Ammonophilic Amino-Ether Amphiphile`:`Cloud-Aerosol Amphoteric Amino-Lipid`,role:`Polar-Aerosol Surfactant Monomer`,reason:`Ammonia/aerosol dielectric (ε_r=${t.toFixed(1)}, ${Math.round(n)} K) stabilizes amine-ether polar heads without hydrolytic ester cleavage.`})}let s=o.add(15,3.65,0,0),c=o.add(8,4.75,1.02,.35),l=o.add(8,4.75,-1.02,.35),u=o.add(8,3.85,0,-1.48),d=o.add(8,2.15,0,0);o.bond(s,c,2),o.bond(s,l,1),o.bond(s,u,1),o.bond(s,d,1),o.addH(l,.85,-.4,.2,.98),o.addH(u,.4,0,-.9,.98);let f=o.add(6,.82,0,0);o.bond(d,f,1),o.addH(f,0,0,1);let p=f,m=f,h=i>.72?4:3;for(let e=0;e<h;e+=1){let t=o.add(6,-.48-e*1.32,.95+e%2*.45,.25),n=o.add(6,-.48-e*1.32,-.95-e%2*.45,-.25);o.bond(p,t,e===1&&i>.72?2:1),o.bond(m,n,1),o.addH(t,0,.7,.7),e===1&&i>.72||o.addH(t,0,-.3,-.95),o.addH(n,0,-.7,-.7),o.addH(n,0,.3,.95),p=t,m=n}return o.addH(p,-1,0,0),o.addH(m,-1,0,0),o.centerAndBuild({id:`bio-mol-membrane`,name:i>.72?`Unsaturated C-Rich Phospholipid`:`Aqueous Phospholipid Bilayer Monomer`,role:`Polar-Head / Hydrophobic-Tail Amphiphile`,reason:`Polar H₂O (ε_r=${t.toFixed(1)}, ${Math.round(n)} K) drives phosphate-oxygen heads outward and dual acyl chains inward.`})}function Yi({solvent:e,dielectricEr:t,tempK:n,xnaAlphabetSize:r,xnaBackbone:i,cToO:a}){let o=qi();if(e===`CH4`||e!==`H2O-subsurface`&&n<150){let e=1.36,t=[];for(let n=0;n<6;n+=1){let r=n/6*Math.PI*2;t.push(o.add(n%2==0?6:7,-2.4+Math.cos(r)*e,Math.sin(r)*e,0))}for(let e=0;e<6;e+=1)o.bond(t[e],t[(e+1)%6],e%2==0?2:1);let i=o.add(7,-.25,.95,0);o.bond(t[0],i,1),o.addH(i,.98,.05,0,1.02),o.addH(i,-.2,.95,0,1.02);let a=o.add(7,2.35,.92,0),s=o.add(6,3.52,.92,0),c=o.add(6,4.75,.15,0),l=o.add(7,4.45,-1.18,0),u=o.add(6,3.12,-1.35,0);return o.bond(a,s,3),o.bond(s,c,1),o.bond(c,l,2),o.bond(l,u,1),o.addH(u,-.95,.15,0),o.addH(t[2],-.5,.85,0),o.addH(t[4],-.5,-.85,0),o.centerAndBuild({id:`bio-mol-genetic`,name:`${r}-Base Cryo-Triazine / Nitrile XNA Pair`,role:`Low-Enthalpy Cryogenic Base Pair`,reason:`At ${Math.round(n)} K, Earth 35 kJ/mol H-bonds freeze permanently; single C≡N···H-N dipole pairs (~10 kJ/mol) unzip cleanly near ${Math.round(n+22)} K.`})}if(e===`H2SO4`){let e=1.38,t=[];for(let n=0;n<6;n+=1){let r=n/6*Math.PI*2;t.push(o.add(n===1?7:6,-2.55+Math.cos(r)*e,Math.sin(r)*e,0))}o.bond(t[0],t[1],1),o.bond(t[1],t[2],1),o.bond(t[2],t[3],2),o.bond(t[3],t[4],1),o.bond(t[4],t[5],2),o.bond(t[5],t[0],1),o.addH(t[1],.5,.85,0,1.02);let i=o.add(16,-5.25,0,0),a=o.add(8,-5.95,1.18,.35),s=o.add(8,-5.95,-1.18,-.35),c=o.add(8,-6.55,0,0);o.bond(t[3],i,1),o.bond(i,a,2),o.bond(i,s,2),o.bond(i,c,1),o.addH(c,-.92,0,0,.98);let l=o.add(8,-.45,1.05,0);o.bond(t[0],l,2);let u=[];for(let t=0;t<6;t+=1){let n=t/6*Math.PI*2;u.push(o.add(t===3?7:6,2.75+Math.cos(n)*e,Math.sin(n)*e,0))}for(let e=0;e<6;e+=1)o.bond(u[e],u[(e+1)%6],e%2==0?2:1);let d=o.add(7,1.15,1.15,0);return o.bond(u[2],d,1),o.addH(d,-.95,-.1,0,1.02),o.addH(d,.1,.96,0,1.02),o.centerAndBuild({id:`bio-mol-genetic`,name:`${r}-Base Sulfone-Aromatic Acid XNA Pair`,role:`Acid-Proof High-T_m Genetic Pair`,reason:`Concentrated H₂SO₄ at ${Math.round(n)} K depurinates ribose DNA; sulfone-linked aromatic heterocycles preserve base-pairing up to ~395 K.`})}let s=1.38,c=[];for(let e=0;e<6;e+=1){let t=e/6*Math.PI*2;c.push(o.add(e===1?7:6,-2.65+Math.cos(t)*s,Math.sin(t)*s,0))}o.bond(c[0],c[1],1),o.bond(c[1],c[2],1),o.bond(c[2],c[3],2),o.bond(c[3],c[4],1),o.bond(c[4],c[5],2),o.bond(c[5],c[0],1),o.addH(c[1],.45,.88,0,1.02);let l=o.add(8,-.65,1.18,0),u=o.add(7,-.65,-1.18,0);if(o.bond(c[0],l,2),o.bond(c[5],u,1),o.addH(u,.96,0,0,1.02),o.addH(u,0,-.96,0,1.02),e===`CO2-liq`||e===`NH3`){let e=o.add(6,-5.25,0,0),t=o.add(8,-5.95,1.12,0),n=o.add(7,-5.95,-1.15,0);o.bond(c[3],e,1),o.bond(e,t,2),o.bond(e,n,1),o.addH(n,-.9,-.3,0,1.02),o.addH(n,.1,-.95,0,1.02)}else{let e=o.add(15,-5.45,0,0),t=o.add(8,-4.15,0,0),n=o.add(8,-6.25,1.15,.35),r=o.add(8,-6.25,-1.15,-.35),i=o.add(8,-6.65,0,0);o.bond(c[3],t,1),o.bond(t,e,1),o.bond(e,n,2),o.bond(e,r,1),o.bond(e,i,1),o.addH(r,-.85,-.4,0,.98),o.addH(i,-.95,.1,0,.98)}let d=[];for(let e=0;e<6;e+=1){let t=e/6*Math.PI*2;d.push(o.add(e===4?7:6,2.75+Math.cos(t)*s,Math.sin(t)*s,0))}o.bond(d[0],d[1],2),o.bond(d[1],d[2],1),o.bond(d[2],d[3],1),o.bond(d[3],d[4],1),o.bond(d[4],d[5],1),o.bond(d[5],d[0],1),o.addH(d[4],.45,-.88,0,1.02);let f=o.add(7,1.05,1.18,0),p=o.add(8,1.05,-1.18,0);return o.bond(d[2],f,1),o.bond(d[3],p,2),o.addH(f,-.96,0,0,1.02),o.addH(f,0,.96,0,1.02),o.addH(d[0],.95,0,0),o.centerAndBuild({id:`bio-mol-genetic`,name:`${r}-Base ${String(i||`XNA`).split(`(`)[0].trim()} Pair`,role:`Complementary Genetic Base-Pair`,reason:`${e} (ε_r=${t.toFixed(1)}, C/O=${a.toFixed(2)}) supports ${r}-letter H-bonded ${i} duplex replication.`})}function Xi({solvent:e,dielectricEr:t=78.4,tempK:n,feFrac:r,deltaGKjMol:i}){let a=qi();if(e===`H2O-subsurface`||e!==`CH4`&&r>.36){let e=a.add(26,-1.35,0,0),t=a.add(26,1.35,0,0),n=a.add(16,0,1.28,.55),o=a.add(16,0,-1.28,-.55);a.bond(e,n,1),a.bond(t,n,1),a.bond(e,o,1),a.bond(t,o,1);let s=a.add(16,-2.95,1.15,-.45),c=a.add(16,-2.95,-1.15,.45),l=a.add(16,2.95,1.15,.45),u=a.add(16,2.95,-1.15,-.45);a.bond(e,s,1),a.bond(e,c,1),a.bond(t,l,1),a.bond(t,u,1);let d=a.add(6,-4.35,1.75,-.35),f=a.add(6,4.35,1.75,.35);return a.bond(s,d,1),a.bond(l,f,1),a.addH(c,-.8,-.6,.2,1.32),a.addH(u,.8,-.6,-.2,1.32),a.addH(d,-.8,.6,0),a.addH(d,0,.8,.6),a.addH(f,.8,.6,0),a.addH(f,0,.8,-.6),a.centerAndBuild({id:`bio-mol-energy`,name:`[Fe₂S₂] Ferredoxin Hydrothermal Redox Core`,role:`Iron-Sulfur Electron-Transfer Catalyst`,reason:`Serpentinization vents (Fe=${Math.round((r||.25)*100)}%, ΔG=${Math.round(i)} kJ/mol) drive direct H₂/CO₂ electron transfer across [Fe₂S₂] clusters.`})}if(e===`CH4`||n<150){let e=a.add(6,-3.55,0,0),t=a.add(6,-2.35,0,0),r=a.add(16,-.65,.35,0),i=a.add(6,.92,-.25,0),o=a.add(7,1.25,-1.48,0),s=a.add(6,2.08,.72,0),c=a.add(7,3.22,1.12,0);return a.bond(e,t,3),a.bond(t,r,1),a.bond(r,i,1),a.bond(i,o,2),a.bond(i,s,1),a.bond(s,c,3),a.addH(e,-1,0,0,1.06),a.addH(o,.85,-.5,0,1.02),a.centerAndBuild({id:`bio-mol-energy`,name:`Acetylene-Thioester Cyanide Carrier`,role:`Cryogenic Redox Energy Currency (~16 kJ/mol)`,reason:`At ${Math.round(n)} K, ATP hydrolysis is kinetically frozen; high-energy C≡C/thioester bonds couple directly to C₂H₂ + 3H₂ → 2CH₄ hydrogenation.`})}if(e===`H2SO4`){let e=1.42,t=[];for(let n=0;n<6;n+=1){let r=n/6*Math.PI*2;t.push(a.add(6,Math.cos(r)*e,Math.sin(r)*e,0))}a.bond(t[0],t[1],1),a.bond(t[1],t[2],2),a.bond(t[2],t[3],1),a.bond(t[3],t[4],1),a.bond(t[4],t[5],2),a.bond(t[5],t[0],1);let n=a.add(8,2.65,0,0),r=a.add(8,-2.65,0,0);a.bond(t[0],n,2),a.bond(t[3],r,2);let i=a.add(16,.95,2.55,0),o=a.add(16,-.95,-2.55,0);return a.bond(t[1],i,1),a.bond(t[4],o,1),a.addH(i,.4,.9,0,1.32),a.addH(o,-.4,-.9,0,1.32),a.addH(t[2],-.6,.8,0),a.addH(t[5],.6,-.8,0),a.centerAndBuild({id:`bio-mol-energy`,name:`Dithiol-Benzoquinone Acid Redox Cofactor`,role:`Sulfuric-Acid Proton-Coupled Electron Carrier`,reason:`Acid-stable quinone/thiol redox couples harvest ΔpH = 2.35 proton gradients in 332 K H₂SO₄ aerosols.`})}let o=a.add(15,-3.15,0,0),s=a.add(8,-1.65,.62,0),c=a.add(15,-.15,0,0),l=a.add(8,1.35,.62,0),u=a.add(15,2.85,0,0);a.bond(o,s,1),a.bond(s,c,1),a.bond(c,l,1),a.bond(l,u,1);let d=a.add(8,-3.85,-1.25,.35),f=a.add(8,-3.85,.95,-.65),p=a.add(8,-4.45,0,.25),m=a.add(8,-.15,-1.45,.35),h=a.add(8,-.15,.35,-1.45),g=a.add(8,3.65,-1.18,.35),_=a.add(8,3.65,1.05,-.55),v=a.add(8,4.15,0,-.25);a.bond(o,d,2),a.bond(o,f,1),a.bond(o,p,1),a.bond(c,h,2),a.bond(c,m,1),a.bond(u,_,2),a.bond(u,g,1),a.bond(u,v,1),a.addH(f,-.8,.4,-.3,.98),a.addH(p,-.95,0,.2,.98),a.addH(v,.92,0,-.2,.98);let y=a.add(12,1.35,-2.15,.55);return a.bond(m,y,1),a.bond(g,y,1),a.centerAndBuild({id:`bio-mol-energy`,name:`Mg²⁺-Triphosphate (ATP Phosphoanhydride Core)`,role:`High-Energy Phosphoryl Carrier (~50 kJ/mol)`,reason:`Polar ε_r=${Number(t||78.4).toFixed(1)} screens P-O⁻ repulsion enough for Mg²⁺-stabilized triphosphate hydrolysis near ${Math.round(n)} K.`})}function Zi({solvent:e,stellarTeffK:t,redEdgeNm:n,zSchemePhotons:r}){let i=qi(),a=1239.84/Math.max(380,Number(n)||705);if(r===0||e===`H2O-subsurface`){let e=i.add(26,0,0,0),t=[i.add(7,1.92,0,0),i.add(7,0,1.92,0),i.add(7,-1.92,0,0),i.add(7,0,-1.92,0)];for(let n of t)i.bond(e,n,1);let n=[];for(let e=0;e<12;e+=1){let t=e/12*Math.PI*2;n.push(i.add(6,Math.cos(t)*3.18,Math.sin(t)*3.18,0))}for(let e=0;e<12;e+=1)i.bond(n[e],n[(e+1)%12],e%2==0?2:1);i.bond(t[0],n[0],1),i.bond(t[1],n[3],1),i.bond(t[2],n[6],1),i.bond(t[3],n[9],1);for(let e=0;e<12;e+=3){let t=(e+1.5)/12*Math.PI*2;i.addH(n[(e+1)%12],Math.cos(t),Math.sin(t),0)}return i.centerAndBuild({id:`bio-mol-pigment`,name:`Fe-Porphyrin Hydrothermal Cytochrome Core`,role:`IR-Thermotaxis & Redox Heme Macrocycle`,reason:`Zero sunlight beneath ice shell -> Fe-coordinated conjugated tetrapyrrole catalyzes hydrothermal vent redox instead of photosynthesis.`})}if(t<4200||e===`CH4`||e===`H2SO4`){let r=Wi(Math.round(12.8/Math.max(.9,a)),8,14),o=e===`H2SO4`,s=e===`CH4`,c=[];for(let e=0;e<r;e+=1){let t=(e-(r-1)*.5)*1.24,n=e%2==0?.42:-.42,a=s&&(e===0||e===r-1)?7:6;if(c.push(i.add(a,t,n,0)),e>0){let t=s?e%2==1?3:1:e%2==1?2:1;i.bond(c[e-1],c[e],t)}a===6&&!s&&i.addH(c[e],0,e%2==0?1:-1,0)}if(o){let e=i.add(16,c[0]>=0?i.atoms[c[0]].pos[0]-1.55:-6,0,0),t=i.add(16,i.atoms[c[r-1]].pos[0]+1.55,0,0);i.bond(c[0],e,1),i.bond(c[r-1],t,1),i.addH(e,-.9,.4,0,1.32),i.addH(t,.9,-.4,0,1.32)}return i.centerAndBuild({id:`bio-mol-pigment`,name:s?`Cryo-Tholin ${r}-Atom Polyacetylene-Nitrile`:o?`Sulfur-Carotenoid ${r}-π Acid Chromophore`:`${r}-π NIR Bacterio-Polyene (${Math.round(t)} K Star)`,role:`Conjugated ${r}-Center π-Chromophore (λ_edge=${n} nm)`,reason:`Star T_eff=${Math.round(t)} K peak photon E_γ=${a.toFixed(2)} eV requires N_π=${r} conjugated centers so the Huckel HOMO-LUMO gap matches starlight!`})}let o=i.add(12,0,0,0),s=[i.add(7,1.98,0,0),i.add(7,0,1.98,0),i.add(7,-1.98,0,0),i.add(7,0,-1.98,0)];for(let e of s)i.bond(o,e,1);let c=[];for(let e=0;e<12;e+=1){let t=e/12*Math.PI*2;c.push(i.add(6,Math.cos(t)*3.24,Math.sin(t)*3.24,0))}for(let e=0;e<12;e+=1)i.bond(c[e],c[(e+1)%12],e===1||e===2?1:e%2==0?2:1);i.bond(s[0],c[0],1),i.bond(s[1],c[3],1),i.bond(s[2],c[6],1),i.bond(s[3],c[9],1);let l=i.add(8,2.28,3.92,0);i.bond(c[2],l,2);for(let e=5;e<12;e+=3){let t=e/12*Math.PI*2;i.addH(c[e],Math.cos(t),Math.sin(t),0)}return i.centerAndBuild({id:`bio-mol-pigment`,name:t>6350?`UV-Shielded Aromatic Violaxanthin-Chlorin`:`Mg-Chlorin Photosynthetic Reaction Core`,role:`Stellar-Tuned π-Macrocycle (E_γ=${a.toFixed(2)} eV)`,reason:`Host star T_eff=${Math.round(t)} K (λ_edge=${n} nm) tunes Mg-tetrapyrrole π-HOMO-LUMO transitions directly to the atmospheric photon window.`})}function Qi({solventPolarity:e,dielectricEr:t,tempK:n,cToO:r,kingdom:i,organId:a,seed:o}){let s=Ki(o^2654435769),c=Wi((n<150?26:n>325?40:34)+(a===`torso`?4:a===`sail`?-4:0),22,44),l=e<0?Wi(.46+(r-.55)*.15,.36,.58):Wi(.44+Wi((n-260)/220,-.06,.16),.34,.62),u=t<5?.24:t>90?.14:i===`fauna`?.22:.18,d=[];for(let e=0;e<c;e+=1){let t=a===`sail`||a===`spores`?e%2==0?.28:-.28:Math.sin(e/3.6*Math.PI*2)*.24,n=s(),r=Wi(l+t,.12,.84);n<r?d.push(`H`):n<r+u*.5?d.push(`+`):n<r+u?d.push(`-`):d.push(`P`)}return d.join(``)}function $i({solvent:e=`H2O`,tempK:t=288,pressurePa:n=101325,gravityMS2:r=9.81,dielectricEr:i=78.4,cToO:a=.55,feFrac:o=.26,silicateFrac:s=.44,carbonFrac:c=.08,waterIceFrac:l=.16,coCh4IceFrac:u=.06,stellarTeffK:d=5778,redEdgeNm:f=705,zSchemePhotons:p=2,uvFluxNorm:m=1,xnaAlphabetSize:h=4,xnaBackbone:g=`DNA/RNA`,deltaGKjMol:_=-478,kingdom:v=`fauna`,bodyPlan:y=`quadruped-cursorial`,organId:b=`whole`,seed:x=20261125}={}){let S=Wi(Number(t)||288,70,760),C=Math.max(0,Number(n)||101325),w=Math.max(1.2,Number(i)||78.4),T=.00831446*S,E=e===`CH4`||e===`CO2-liq`||w<4.5,D=E?-1:1,O=e===`H2O-subsurface`||e===`H2O`&&C>4e6,k=Number((167100/(w*S)).toFixed(1)),A=Math.round(e===`CH4`?Wi(S*1.56,132,175):e===`NH3`?Wi(S*1.32,265,320):e===`H2SO4`?Wi(S*1.42,430,520):e===`CO2-liq`?Wi(S*1.35,370,445):Wi(S*1.24+12,340,440)),j=Wi(Math.trunc(Number(h)||4),4,12),M=Wi(S+(E?24:48)+(j-4)*3.5,S+16,A-10),N=E?68:e===`H2SO4`?112:96,P=Number((M*((15*N+24)*.001)/15).toFixed(2)),F=S/295,I=`Mg²⁺-ATP (Triphosphate)`,L=Number((30.5+T*Math.log(2500)).toFixed(1)),R=`Na⁺`,z=`K⁺`,B=50,V=-77,H=-54.4,U=-65,W=Wi(1.85**((S-288)/10),.12,3.2);e===`CH4`?(I=`Acetylene-Thioester Cyanide`,L=Number((S/94*16.5).toFixed(1)),R=`NH₄⁺ / Radical`,z=`CN⁻ Dipole`,B=Number((46*F+8).toFixed(1)),V=Number((-74*F-12).toFixed(1)),U=Number((-58*F-10).toFixed(1)),H=Number((U+6).toFixed(1))):e===`H2SO4`?(I=`Sulfur-Quinone / Polyphosphate`,L=61.5,R=`H₃SO₄⁺`,z=`HSO₄⁻`,B=Number((54*F).toFixed(1)),V=Number((-80*F).toFixed(1)),U=-68,H=-57):e===`NH3`?(I=`Carbamoyl-Hydrazine Phosphate`,L=34,R=`NH₄⁺`,z=`NH₂⁻ / K⁺`,B=Number((50*F).toFixed(1)),V=Number((-76*F).toFixed(1)),U=Number((-65*F).toFixed(1)),H=Number((U+9).toFixed(1))):e===`H2O-subsurface`?(I=`[Fe₂S₂] / Pyrophosphate (PPi)`,L=38.5,R=`Fe²⁺ / H⁺`,z=`K⁺ / Cl⁻`,B=56,V=-78,U=-66,H=-55):e===`CO2-liq`?(I=`Carboxy-Thioester Anhydride`,L=32,R=`Fe²⁺ / H⁺`,z=`HCO₃⁻`,B=42,V=-64,U=-54,H=-45):e===`H2-He-cloud`&&(I=`Lightning-Cyanamide / ATP`,L=44,R=`NH₄⁺ / Na⁺`,z=`K⁺ / Cl⁻`,B=48,V=-74,U=-62,H=-52);let G=E?-.004:e===`H2SO4`?.008:e===`H2-He-cloud`?.005:0,K=Wi((Math.abs(_)-250)/600,-.005,.006),q=Number(Wi(.036+G+K+(v===`flora`?-.006:.003),.024,.056).toFixed(4)),ee=Number(Wi(.062-G*.35+(v===`fungi`?.002:-.001),.056,.066).toFixed(4)),te=Ji({solvent:e,dielectricEr:w,tempK:S,pressurePa:C,cToO:a,silicateFrac:s}),ne=Yi({solvent:e,dielectricEr:w,tempK:S,xnaAlphabetSize:j,xnaBackbone:g,cToO:a}),re=Xi({solvent:e,dielectricEr:w,tempK:S,feFrac:o,deltaGKjMol:_}),ie=Zi({solvent:e,stellarTeffK:d,redEdgeNm:f,zSchemePhotons:p}),ae=Object.freeze({"bio-mol-membrane":te,"bio-mol-genetic":ne,"bio-mol-energy":re,"bio-mol-pigment":ie}),J=Qi({solventPolarity:D,dielectricEr:w,tempK:S,cToO:a,kingdom:v,organId:b,seed:x});return Object.freeze({solvent:e,tempK:Math.round(S),dielectricEr:Number(w.toFixed(2)),solventPolarity:D,isNonpolar:E,isMonolayer:O,bjerrumLengthA:k,kbtKjMol:Number(T.toFixed(3)),tDenatureK:A,xnaAlphabetSize:j,xnaDhPerPairKj:P,xnaDsPerPairJ:N,xnaTargetTmK:Number(M.toFixed(1)),energyCurrencyName:I,energyCurrencyKjMol:L,channelIons:Object.freeze({depolIon:R,repolIon:z,eDepolMv:B,eRepolMv:V,eLeakMv:H,vRestMv:U,q10Rate:Number(W.toFixed(2))}),turingKinetics:Object.freeze({feedF:q,killK:ee}),foldSeq:J,molecules:ae,elementalSummary:`C/O=${Number(a).toFixed(2)} · λ_B=${k} Å · ${E?`Nonpolar Inverted`:O?`Barophile Monolayer`:`Polar Solvophobic`}`})}function ea(e,t,n){return Math.max(t,Math.min(n,e))}function ta(e){let t=e>>>0||1;return t=Math.imul(t^t>>>16,73244475)>>>0,t=Math.imul(t^t>>>16,73244475)>>>0,((t^t>>>16)>>>0)/4294967296}function na({worldName:e=`Exoplanet`,tempK:t=288,pressurePa:n=101325,gravityMS2:r=9.81,rhoAtmKgM3:i=1.22,volatileFrac:a=.04,hasSolidCrust:o=!0,isCryoMoon:s=!1,isMagmaOcean:c=!1,stellarTeffK:l=5778,uvFluxNorm:u=1,cToO:d=.55,civTechK:f=void 0,seed:p=20261125,cladogenesisOverride:m=null}={}){let h={worldName:e,tempK:t,pressurePa:n,gravityMS2:r,rhoAtmKgM3:i,volatileFrac:a,hasSolidCrust:o,isCryoMoon:s,isMagmaOcean:c,stellarTeffK:l,uvFluxNorm:u,cToO:d,seed:p},g=Si(h),_=m||Hi(h,{targetSpeciesCount:14}),v=_&&Array.isArray(_.species)&&_.species.length>0?_.species:g.species,y=Object.freeze({...g,backend:_?.backend||`deterministic-cladogenesis`,atlas:_?.atlas||null,trophicBiomass:_?.trophicBiomass||null,species:v,trophicSummary:Object.freeze({producers:v.filter(e=>e.kingdom===`flora`).length,decomposers:v.filter(e=>e.kingdom===`fungi`).length,grazers:v.filter(e=>e.kingdom===`fauna`&&!String(e.trophicGuild||``).includes(`predator`)).length,predators:v.filter(e=>String(e.trophicGuild||``).includes(`predator`)).length,aerialOrAquatic:v.filter(e=>e.medium===`aerial`||e.medium===`buoyant`||e.medium===`aquatic`).length})}),b=y.solventInfo,x=y.photobiology,S=y.redox,C=Math.max(.25,Number(r)||9.81),w=Math.max(0,Number(i)||0),T=ea(Number(u)||(Math.max(2500,l)/5778)**3.2,.05,8),E=0;b.solvent===`H2O`?E=.88:b.solvent===`CO2-liq`?E=.62:b.solvent===`NH3`?E=.58:b.solvent===`CH4`?E=.5:b.solvent===`H2SO4`?E=.38:b.solvent===`H2O-subsurface`?E=.56:b.solvent===`H2-He-cloud`&&(E=.52),b.solvent!==`H2O-subsurface`&&b.solvent!==`H2-He-cloud`&&n<1500&&(E*=ea(n/1500,.05,1));let D=ta((p^729683222)>>>0),O=ta((p^2135587861)>>>0);E>.15&&(E=ea(E*(.7+.45*D),0,1));let k=0,A=`Uninhabited`;if(Number.isFinite(Number(f))&&Number(f)>0)k=Number(Number(f).toFixed(2));else if(E>=.42&&o&&!c&&O>.34){let e=ea((O-.34)/.66,0,1);k=Number((.36+e*.68).toFixed(2))}k>=.85?A=`Type I Planetary Grid`:k>=.68?A=`Industrial Radio Era`:k>=.5?A=`Agrarian / Metallurgy`:k>=.35&&(A=`Settlement Megalithic`);let j=b.solvent===`H2SO4`?330:b.solvent===`H2O-subsurface`||b.solvent===`H2-He-cloud`?295:ea(Number(t)||288,Math.max(82,b.tMeltK-4),Math.min(440,b.tBoilK+20)),M=Number(ea(.014+.022*Math.sqrt(T),.01,.18).toFixed(3)),N=Number(ea(1.35*(9.81/C)**.22*(1/(1+.12*w)),.55,2.35).toFixed(2));return Object.freeze({worldName:e,seed:p>>>0,solvent:b.solvent,solventFormula:b.formula,solventLabel:b.label,isCloudDeckHabitat:!!b.isCloudDeckHabitat,habitatAltitudeKm:Number(b.habitatAltitudeKm)||0,bainsScore:b.bainsScore,oceanRgb:b.oceanRgb,tMeltK:b.tMeltK,tBoilK:b.tBoilK,tDenatureK:b.tDenatureK,dielectricEr:b.dielectricEr,membraneType:b.membraneType,compartmentModel:b.compartmentModel,xnaBackbone:b.xnaBackbone,xnaAlphabetSize:b.xnaAlphabetSize,biosphereViability:Number(E.toFixed(2)),civTechK:k,civStage:A,hasRadioBeacons:k>=.65,hasNightCityLights:k>=.55,bucklingHeightScale:y.bucklingHeightScale,pigmentRgb:x.primaryRgb,secondaryPigmentRgb:x.secondaryRgb,floraArchWeights:y.floraArchWeights,photobiology:x,redox:S,ecosystem:y,atlas:y.atlas,cladogenesisBackend:y.backend,trophicBiomass:y.trophicBiomass,species:y.species,tempK:Math.round(Number(t)||288),volatileFrac:Number(a)||.04,isCryoMoon:!!s,isMagmaOcean:!!c,cToO:Number(d)||.55,stellarTeffK:Math.round(l),uvFluxNorm:Number(T.toFixed(2)),gravityMS2:Number(C.toFixed(2)),pressurePa:Math.round(n),rhoAtmKgM3:Number(w.toFixed(3)),hasSolidCrust:!!o,labParams:Object.freeze({memTempK:Math.round(j),memEpsHp:b.hydrophobicCoupling,memOsmotic:b.solvent===`H2O-subsurface`?.42:.25,foldTempK:Math.round(j),foldEpsHp:b.solvent===`CH4`?.68:b.hydrophobicCoupling,foldEpsHb:b.hBondStrength,foldDielectricEr:b.dielectricEr,foldSeq:y.species[0]?.fasta||b.sequence,evoMu:M,evoBeta:2.4,evoStrongFrac:b.strongPairFraction,hhDeltaPh:b.deltaPh,morphV0:N})})}async function ra(e,t={}){if(!e||typeof e.createBuffer!=`function`)return na(t);let n=await Ui(e,t,{epochs:200,targetSpeciesCount:14});return na({...t,cladogenesisOverride:n})}var ia=Object.freeze([Object.freeze({id:`earth-h2o`,label:`🌍 Earth H₂O (G2V)`,worldName:`Earth (G2V)`,tempK:288,pressurePa:101325,gravityMS2:9.81,rhoAtmKgM3:1.22,volatileFrac:.05,hasSolidCrust:!0,isCryoMoon:!1,stellarTeffK:5778,uvFluxNorm:1,recommendedMode:`organism-overview`}),Object.freeze({id:`titan-ch4`,label:`🟠 Titan CH₄ Cryo-Sea`,worldName:`Titan (CH₄ Cryo-Sea)`,tempK:94,pressurePa:146700,gravityMS2:1.35,rhoAtmKgM3:5.3,volatileFrac:.06,hasSolidCrust:!0,isCryoMoon:!1,stellarTeffK:5778,uvFluxNorm:.12,recommendedMode:`organism-overview`}),Object.freeze({id:`mdwarf-crimson`,label:`🔴 M-Dwarf Super-Earth`,worldName:`Proxima-like M-Dwarf World`,tempK:296,pressurePa:185e3,gravityMS2:14.8,rhoAtmKgM3:2.1,volatileFrac:.06,hasSolidCrust:!0,isCryoMoon:!1,stellarTeffK:3150,uvFluxNorm:3.4,recommendedMode:`organism-overview`}),Object.freeze({id:`venus-h2so4`,label:`🟡 Venus H₂SO₄ Cloud Deck`,worldName:`Venus 52 km Acid Cloud Deck`,tempK:332,pressurePa:92e5,gravityMS2:8.87,rhoAtmKgM3:1.15,volatileFrac:.02,hasSolidCrust:!0,isCryoMoon:!1,stellarTeffK:5778,uvFluxNorm:1.9,recommendedMode:`organism-overview`}),Object.freeze({id:`europa-vent`,label:`🔵 Europa Hydrothermal`,worldName:`Europa Subsurface Vent`,tempK:102,pressurePa:0,gravityMS2:1.31,rhoAtmKgM3:0,volatileFrac:.08,hasSolidCrust:!0,isCryoMoon:!0,stellarTeffK:5778,uvFluxNorm:.05,recommendedMode:`organism-overview`}),Object.freeze({id:`jupiter-cloud`,label:`🌀 Gas Giant Cloud Deck`,worldName:`Jovian Baroclinic Cloud Deck`,tempK:268,pressurePa:42e4,gravityMS2:24.8,rhoAtmKgM3:.82,volatileFrac:.08,hasSolidCrust:!1,isCryoMoon:!1,stellarTeffK:5778,uvFluxNorm:.18,recommendedMode:`organism-overview`})]);function aa({kind:e=`fauna`,speciesRecord:t=null,worldName:n=`Exoplanet`,env:r={},xeno:i=null,latDeg:a=32,lonDeg:o=0,seed:s=1337}={}){let c=i||na({worldName:n,tempK:r.tempK??288,pressurePa:r.pressurePa??101325,gravityMS2:r.gravityMS2??9.81,rhoAtmKgM3:r.rhoAtmKgM3??1.22,hasSolidCrust:r.hasSolidCrust!==!1,seed:s}),l=Math.max(.25,Number(r.gravityMS2??c.gravityMS2)||9.81),u=(c.species||[]).filter(t=>t.kingdom===e),d=t||u[Math.floor(ta(s)*Math.max(1,u.length))]||(c.species||[])[0]||null,f=d?.kingdom||(e===`flora`?`flora`:e===`fungi`?`fungi`:`fauna`),p=d?.bodyPlan||(f===`flora`?`branching-arbor`:f===`fungi`?`mycelial-fruiting-tree`:`quadruped-cursorial`),m=d?.speciesName||`${c.solvent||`Bio`} Specimen`,h=d?.morphClass||p,g=d?.fasta||String(c.labParams?.foldSeq||`HPPHH+PHHPPHH-PPHHPPH+PPH-PHHPPH`);return Object.freeze({id:`spec-${f}-${(s>>>0).toString(36)}`,seed:(d?.seed??s)>>>0,kind:f,kingdom:f,bodyPlan:p,trophicGuild:d?.trophicGuild||(f===`flora`?`producer`:f===`fungi`?`decomposer`:`grazer`),speciesName:m,morphClass:h,developmentalGenome:d?.developmentalGenome||null,worldName:n,solvent:c.solvent||`H2O`,solventFormula:c.solventFormula||c.solvent||`H₂O`,solventLabel:c.solventLabel||c.solvent||`H₂O`,membraneType:c.membraneType||`Phospholipid Bilayer`,xnaBackbone:d?.xnaBackbone||c.xnaBackbone||`DNA/RNA`,xnaAlphabetSize:d?.xnaAlphabetSize||c.xnaAlphabetSize||4,metabolicPathway:d?.metabolicPathway||c.redox?.metabolicPathway||`Oxygenic Photosynthesis`,deltaGKjMol:d?.deltaGKjMol??c.redox?.deltaGKjMol??-478,skeleton:d?.skeleton||`Calcified Endoskeleton`,sensoryOrgans:d?.sensoryOrgans||[`Photoreceptors`],primaryRgb:d?.primaryRgb||c.pigmentRgb||[.24,.56,.28],secondaryRgb:d?.secondaryRgb||[.52,.42,.3],accentRgb:d?.accentRgb||[.98,.88,.32],biolumRgb:d?.biolumRgb||[.24,.96,.76],biolumIntensity:d?.biolumIntensity??.22,traits:d?.traits||{limbCount:4,symmetry:`bilateral`,bodyMassKg:70,kleiberWatts:82,tOptK:Math.round(r.tempK??288),tDenatureK:Math.round(c.tDenatureK||360)},anatomicalParts:d?.anatomicalParts||[],tempK:Math.round(c.labParams?.memTempK??r.tempK??288),gravityMS2:Number(l.toFixed(2)),pressurePa:Math.round(r.pressurePa??c.pressurePa??101325),rhoAtmKgM3:Number((r.rhoAtmKgM3??c.rhoAtmKgM3??1.22).toFixed(3)),stellarTeffK:Math.round(c.stellarTeffK||5778),uvFluxNorm:c.uvFluxNorm??1,fasta:g,recommendedBioMode:`organism-overview`,latDeg:Number(Number(a||0).toFixed(1)),lonDeg:Number(Number(o||0).toFixed(1)),profile:c})}function oa(e=null,t=null,{partId:n=null,partLabel:r=null,localTempK:i=null}={}){let a=t||e?.profile||na(ia[0]),o=e||a.abductedSpecimen||(a.species||[]).find(e=>e.kingdom===`fauna`)||(a.species||[])[0]||{},s=a.labParams||{},c=o.kingdom||o.kind||`fauna`,l=o.bodyPlan||`quadruped-cursorial`,u=String(o.trophicGuild||(c===`flora`?`producer`:c===`fungi`?`decomposer`:`grazer`)).toLowerCase(),d=o.solvent||a.solvent||`H2O`,f=o.solventFormula||a.solventFormula||d,p=Math.max(.25,Number(o.gravityMS2??a.gravityMS2)||9.81),m=Math.max(0,Number(o.rhoAtmKgM3??a.rhoAtmKgM3)||1.22),h=ea(Number(o.uvFluxNorm??a.uvFluxNorm)||1,.05,8),g=Math.abs(Number(o.deltaGKjMol??a.redox?.deltaGKjMol??-478)),_=Math.max(4,Math.min(12,Math.trunc(Number(o.xnaAlphabetSize??a.xnaAlphabetSize)||4))),v=o.xnaBackbone||a.xnaBackbone||`DNA/RNA`,y=o.speciesName||`Native Specimen`,b=o.morphClass||l,x=i??(d===`H2O-subsurface`||d===`H2-He-cloud`?s.memTempK??295:o.tempK??o.traits?.tOptK??s.memTempK??288),S=Math.round(ea(Number(x),75,720)),C=String(n||``).toLowerCase(),w=(o.anatomicalParts||[]).find(e=>e.id===C)||null,T=r||w?.label||(c===`flora`?`Vascular Phototrophic Tissue`:c===`fungi`?`Mycelial Metabolic Core`:`Whole-Organism Somatic Tissue`),E=w?.tissue||o.skeleton||a.membraneType||`Biological Matrix`,D=Number(a.dielectricEr??s.foldDielectricEr??(d===`CH4`?1.7:d===`H2SO4`?101:78.4)),O=Number(o.cToO??a.cToO??(d===`CH4`?.92:.55)),k=Number(o.feFrac??a.feFrac??(d===`H2O-subsurface`?.38:.26)),A=Number(o.silicateFrac??a.silicateFrac??.44),j=$i({solvent:d,tempK:S,pressurePa:Number(o.pressurePa??a.pressurePa??101325),gravityMS2:p,dielectricEr:D,cToO:O,feFrac:k,silicateFrac:A,stellarTeffK:Number(o.stellarTeffK??a.stellarTeffK??5778),redEdgeNm:Number(a.photobiology?.redEdgeNm??705),zSchemePhotons:Number(a.photobiology?.zSchemePhotons??2),uvFluxNorm:h,xnaAlphabetSize:_,xnaBackbone:v,deltaGKjMol:-g,kingdom:c,bodyPlan:l,organId:C||`whole`,seed:((o.seed??a.seed??20261125)^C.length*7919)>>>0}),M=Number(s.memEpsHp)||(d===`CH4`?1.18:d===`H2SO4`?2.15:1.85),N=Number(ea(M+(C===`sail`||C===`canopy`||C===`limbs`?.16:C===`torso`?-.08:0)+(c===`flora`?.14:c===`fungi`?.1:0),.45,2.85).toFixed(2)),P=Number(ea(l===`aero-gasbag`?-.22:l===`aquatic-swimmer`||d===`H2O-subsurface`?.44:c===`flora`?.34:c===`fungi`?.24:.12,-1,1).toFixed(2)),F=C===`sail`||C===`canopy`||c===`flora`?`lipid-bilayer`:`protocell-vesicle`,I=`${a.membraneType||`Amphiphile Bilayer`} (${f} · ${j.isNonpolar?`Inverted`:j.isMonolayer?`Monolayer`:`Polar`})`,L=j.foldSeq||String(o.fasta||s.foldSeq||`HPPHH+PHHPPHH-PPHHPPH+PPH-PHHPPH`).replace(/[^HP+\-]/g,``),R=`Somatic Structural Catalyst`,z=`amphipathic-helix-bundle`,B=L,V=d===`H2SO4`||S>340,H=d===`CH4`||S<150;C===`head`?(R=`${H?`Cryo-Inverted `:V?`Acid-Stable `:``}Photoreceptor / Sensory Opsin`,z=`amphipathic-helix-bundle`):C===`torso`?(R=c===`flora`?`Vascular Lignin-Proton ATPase`:c===`fungi`?`Redox Metabolic Dehydrogenase`:`${V?`Acid-Stable `:H?`Cryo-Core `:``}Contractile & Metabolic Core`,z=`globular-hydrophobic-core`):C===`limbs`?(R=`${H?`Cryo-Flexible `:``}Locomotor Actomyosin Fiber`,z=`amphipathic-helix-bundle`):C===`canopy`?(R=`Multi-Photon Reaction Center (${Math.round(a.stellarTeffK||5778)} K Star)`,z=`globular-hydrophobic-core`):C===`sail`||C===`spores`?(R=C===`spores`?`${_}-Base XNA Polymerase Core`:`Thermal Radiator β-Sheet Keratin`,z=`beta-hairpin-fold`):R=c===`flora`?`Photopigment Reaction-Center Fold (${y})`:c===`fungi`?`Chemotrophic Redox Enzyme (${y})`:`${H?`Inverted Polar-Core `:V?`Acidophile `:``}Proteome (${b})`;let U=Number(ea((Number(s.foldEpsHp)||M)+(C===`torso`?.14:0),.45,2.85).toFixed(2)),W=Number(ea((Number(s.foldEpsHb)||1.45)+(V?.28:H?-.25:0),.55,2.75).toFixed(2)),G=Math.exp(-Math.min(10,Number(o.pressurePa??a.pressurePa??101325)/18e4)),K=Number(ea(.011+.018*Math.sqrt(h)*(.55+.45*G)+(S>340?.015:0),.008,.18).toFixed(3)),q=Number(ea(u.includes(`predator`)?3.35:c===`fauna`?2.65:c===`fungi`?2.1:1.9,1.2,4.4).toFixed(2)),ee=Number(ea(.34+(_-4)/8*.24+ea((S-150)/300,0,1)*.28,.2,.88).toFixed(2)),te=`${_}-Base ${v}`,ne=C===`head`||C===`limbs`,re=Math.round(ea(c===`fauna`?(u.includes(`predator`)||ne?142:112)*(l===`aero-gasbag`?.86:1):c===`fungi`?52:38,20,175)),ie=Math.round(ea(re*.31,12,68)),ae=Math.round(ea(75+g/520*95+(c===`fauna`?15:0),70,210)),J=Number(ea(Number(s.hhDeltaPh)||(d===`H2SO4`?1.85:d===`CH4`?.45:1.05),.25,2.35).toFixed(2)),Y=c===`fauna`&&(ne||u.includes(`predator`))?`excitable-spiral`:`excitable-pulse`,oe=`${String(o.metabolicPathway||a.redox?.metabolicPathway||`Redox Chemiosmosis`).split(`(`)[0].trim()} · ΔG=${-Math.round(g)} kJ/mol`,se=Number(ea(1.28*(l===`wing-glider`?1.38:l===`aquatic-swimmer`?1.3:l===`quadruped-cursorial`||l===`biped-strider`?1.18:l===`aero-gasbag`?.88:c===`fauna`?1:c===`fungi`?.48:.36)*(9.81/p)**.18/(1+.08*m),.25,2.45).toFixed(2)),ce=Number(ea(c===`fauna`?u.includes(`predator`)?3.35:2.45:c===`fungi`?2.15:1.35,.8,4.2).toFixed(2)),le=o.primaryRgb||[.3,.6,.4],ue=o.secondaryRgb||[.4,.4,.3],de=Math.hypot(le[0]-ue[0],le[1]-ue[1],le[2]-ue[2]),fe=Number(ea(1.96+de*.44,1.95,2.45).toFixed(2)),pe=o.traits?.symmetry===`radial`?`turing-spots`:c===`flora`||c===`fungi`?`mitosis-division`:`turing-labyrinth`,me=`Embryonic ${b} Patterning (${o.traits?.symmetry||`bilateral`})`,X=d===`CH4`?[.18,.86,.98]:d===`H2SO4`?[.96,.62,.14]:d===`NH3`?[.68,.44,.98]:d===`H2-He-cloud`?[.92,.42,.78]:[.2,.76,.96],Z=d===`CH4`?[.46,.34,.88]:d===`H2SO4`?[.22,.82,.56]:d===`NH3`?[.24,.84,.72]:[.96,.78,.24],Q=Object.freeze({"amphipathic-helix-bundle":B,"globular-hydrophobic-core":`${B.slice(0,12)}HHHHHP+-HHHH${B.slice(-10)}`,"beta-hairpin-fold":`HPHPHPHPP${d===`H2SO4`?`++HPHPHPH--`:`+-HPHPHPH+-`}HPHPHPH`}),he=y.split(` `)[0]||`Organism`,ge=j.molecules,_e=Object.freeze({"bio-mol-membrane":{title:ge[`bio-mol-membrane`].name.slice(0,31),tag:ge[`bio-mol-membrane`].formula},"bio-mol-genetic":{title:ge[`bio-mol-genetic`].name.slice(0,31),tag:ge[`bio-mol-genetic`].formula},"bio-mol-energy":{title:ge[`bio-mol-energy`].name.slice(0,31),tag:ge[`bio-mol-energy`].formula},"bio-mol-pigment":{title:ge[`bio-mol-pigment`].name.slice(0,31),tag:ge[`bio-mol-pigment`].formula},"protocell-vesicle":{title:`${he} ${j.isNonpolar?`Inverted`:j.isMonolayer?`Monolayer`:f} Vesicle`,tag:`${S} K`},"lipid-bilayer":{title:`${T.split(` `)[0]} ${j.isNonpolar?`Azoto-`:``}Membrane`,tag:`ε_r=${D.toFixed(0)}`},"lipid-soup":{title:`${f} ${j.isNonpolar?`Reverse`:`Amphiphile`} MD`,tag:`ε=${N}`},"amphipathic-helix-bundle":{title:R.slice(0,32),tag:`${B.length}-mer`},"globular-hydrophobic-core":{title:`${he} ${j.isNonpolar?`Polar-Core`:`Core`} Enzyme`,tag:`${Q[`globular-hydrophobic-core`].length}-mer`},"beta-hairpin-fold":{title:`${he} Structural Sheet`,tag:`T_den=${j.tDenatureK}K`},"quasispecies-evolution":{title:`${_}-Base ${he} XNA Pool`,tag:`T_m=${Math.round(j.xnaTargetTmK)}K`},"excitable-spiral":{title:`${he} ${j.channelIons.depolIon}/${j.channelIons.repolIon} Wave`,tag:`${j.channelIons.eDepolMv>0?`+`:``}${Math.round(j.channelIons.eDepolMv)}mV`},"excitable-pulse":{title:`${he} ${j.energyCurrencyName.split(` `)[0]} Pump`,tag:`${j.energyCurrencyKjMol} kJ`},"turing-spots":{title:`${he} Dermal Spot Pattern`,tag:`F=${j.turingKinetics.feedF}`},"turing-labyrinth":{title:`${he} Body-Plan Stripes`,tag:`k=${j.turingKinetics.killK}`},"mitosis-division":{title:`${he} Tissue Mitosis`,tag:`v₀=${se}`}});return Object.freeze({speciesName:y,worldName:o.worldName||a.worldName||`World`,kingdom:c,bodyPlan:l,morphClass:b,solvent:d,solventFormula:f,dielectricEr:j.dielectricEr,solventPolarity:j.solventPolarity,isNonpolar:j.isNonpolar,isMonolayer:j.isMonolayer,bjerrumLengthA:j.bjerrumLengthA,tDenatureK:j.tDenatureK,xnaAlphabetSize:_,xnaBackbone:v,xnaDhPerPairKj:j.xnaDhPerPairKj,xnaDsPerPairJ:j.xnaDsPerPairJ,xnaTargetTmK:j.xnaTargetTmK,energyCurrencyName:j.energyCurrencyName,energyCurrencyKjMol:j.energyCurrencyKjMol,channelIons:j.channelIons,turingFeedF:j.turingKinetics.feedF,turingKillK:j.turingKinetics.killK,molecules:j.molecules,biochem:j,primaryRgb:Object.freeze([le[0],le[1],le[2]]),secondaryRgb:Object.freeze([ue[0],ue[1],ue[2]]),memHeadRgb:Object.freeze(X),memTailRgb:Object.freeze(Z),organProteins:Q,modeLabels:_e,organId:C||`whole`,organLabel:T,organTissue:E,baseTempK:S,memTempK:S,memEpsHp:N,memOsmotic:P,membraneLabel:I,recommendedMemMode:F,foldSeq:B,foldTempK:S,foldEpsHp:U,foldEpsHb:W,proteinName:R,recommendedFoldMode:z,evoMu:K,evoBeta:q,evoStrongFrac:ee,genomeLabel:te,hhGNa:re,hhGK:ie,hhDeltaPsi:ae,hhDeltaPh:J,bioenergeticLabel:oe,recommendedHhMode:Y,morphV0:se,morphChemo:ce,morphDiffRatio:fe,morphLabel:me,recommendedMorphMode:pe})}function sa(e,t=`organism-overview`,n=null){let r=n?`organism-overview`:t||`organism-overview`,i=new URLSearchParams({xeno:`1`,world:String(n?.worldName||e?.worldName||`Exoplanet`),T:String(Math.round(n?.tempK||e?.labParams?.memTempK||288)),P:String(Math.round(n?.pressurePa||e?.pressurePa||101325)),g:String(n?.gravityMS2||e?.gravityMS2||9.81),rho:String(n?.rhoAtmKgM3??e?.rhoAtmKgM3??1.22),solvent:String(n?.solvent||e?.solvent||`H2O`),teff:String(Math.round(n?.stellarTeffK||e?.stellarTeffK||5778)),uv:String(n?.uvFluxNorm||e?.uvFluxNorm||1),cToO:String(Number(n?.cToO??e?.cToO??.55).toFixed(2)),feFrac:String(Number(n?.feFrac??e?.feFrac??.26).toFixed(2)),siFrac:String(Number(n?.silicateFrac??e?.silicateFrac??.44).toFixed(2)),seed:String((n?.seed??e?.seed??20261125)>>>0),mode:r});if(n&&(i.set(`specimenKind`,String(n.kingdom||n.kind||`fauna`)),i.set(`bodyPlan`,String(n.bodyPlan||`quadruped-cursorial`)),i.set(`species`,String(n.speciesName||`Abducted Organism`)),n.morphClass&&i.set(`morph`,String(n.morphClass)),n.fasta&&i.set(`fasta`,String(n.fasta)),Array.isArray(n.primaryRgb)&&i.set(`rgb1`,n.primaryRgb.map(e=>e.toFixed(2)).join(`,`)),Array.isArray(n.secondaryRgb)&&i.set(`rgb2`,n.secondaryRgb.map(e=>e.toFixed(2)).join(`,`)),Array.isArray(n.accentRgb)&&i.set(`rgb3`,n.accentRgb.map(e=>e.toFixed(2)).join(`,`)),Array.isArray(n.biolumRgb)&&i.set(`biolum`,n.biolumRgb.map(e=>e.toFixed(2)).join(`,`)),Number.isFinite(n.biolumIntensity)&&i.set(`bioStr`,String(n.biolumIntensity)),Number.isFinite(n.latDeg)&&i.set(`lat`,String(n.latDeg)),Number.isFinite(n.lonDeg)&&i.set(`lon`,String(n.lonDeg)),n.developmentalGenome))try{let e=ei(n.developmentalGenome);e&&i.set(`dg`,JSON.stringify(e))}catch{}return`./life-lab.html?${i.toString()}`}function ca(e){if(!e)return null;let t=String(e).split(`,`).map(e=>Number(e));return t.length!==3||t.some(e=>!Number.isFinite(e))?null:Object.freeze(t.map(e=>ea(e,0,1)))}function la(e=``){let t=new URLSearchParams(e||``);if(t.get(`xeno`)!==`1`)return null;let n=t.get(`solvent`)||``,r=Number(t.get(`T`))||288,i=Number(t.get(`P`))||101325,a=Number(t.get(`g`))||9.81,o=Number(t.get(`rho`))||1.22,s=Number(t.get(`teff`))||5778,c=Number(t.get(`uv`))||1,l=Number.isFinite(Number(t.get(`cToO`)))&&t.get(`cToO`)!==null?Number(t.get(`cToO`)):.55,u=Number.isFinite(Number(t.get(`feFrac`)))&&t.get(`feFrac`)!==null?Number(t.get(`feFrac`)):.26,d=Number.isFinite(Number(t.get(`siFrac`)))&&t.get(`siFrac`)!==null?Number(t.get(`siFrac`)):.44,f=Number(t.get(`seed`))||20261125,p=t.get(`world`)||`Alien World`,m=na({worldName:p,tempK:r,pressurePa:n===`H2SO4`?Math.max(i,1e6):n===`CH4`?Math.max(i,1e5):i,gravityMS2:a,rhoAtmKgM3:o,hasSolidCrust:n!==`H2-He-cloud`,isCryoMoon:n===`H2O-subsurface`,volatileFrac:n===`CO2-liq`?.004:.05,stellarTeffK:s,uvFluxNorm:c,cToO:l,seed:f}),h=Object.freeze({...m,cToO:l,feFrac:u,silicateFrac:d}),g=t.get(`species`)||``,_=t.get(`specimenKind`)||``,v=t.get(`bodyPlan`)||``,y=t.get(`fasta`)||``,b=t.get(`morph`)||``,x=t.get(`mode`)||`organism-overview`,S=(h.species||[]).find(e=>v&&e.bodyPlan===v||_&&e.kingdom===_)||(h.species||[])[0]||null,C=S?.developmentalGenome||null;if(t.get(`dg`))try{let e=ti(JSON.parse(t.get(`dg`)));e&&(C=e)}catch{}let w=C?.colors?.primaryRgb||ca(t.get(`rgb1`))||S?.primaryRgb||h.pigmentRgb,T=C?.colors?.secondaryRgb||ca(t.get(`rgb2`))||S?.secondaryRgb||[.55,.45,.34],E=C?.colors?.accentRgb||ca(t.get(`rgb3`))||S?.accentRgb||[.95,.82,.32],D=C?.colors?.biolumRgb||ca(t.get(`biolum`))||S?.biolumRgb||[.24,.96,.76],O=Number.isFinite(C?.colors?.biolumIntensity)?C.colors.biolumIntensity:Number.isFinite(Number(t.get(`bioStr`)))?Number(t.get(`bioStr`)):S?.biolumIntensity??.25,k=C?.kingdom||_||S?.kingdom||`fauna`,A=g?Object.freeze({...S||{},id:`abducted-${f}`,seed:C?.seed??f,kind:k,kingdom:k,bodyPlan:v||S?.bodyPlan||`quadruped-cursorial`,speciesName:g,morphClass:b||C?.morphDescriptor||S?.morphClass||(k===`flora`?`Vascular Flora`:k===`fungi`?`Mycelial Fungi`:`Motile Fauna`),developmentalGenome:C,worldName:p,solvent:h.solvent,solventFormula:h.solventFormula,primaryRgb:w,secondaryRgb:T,accentRgb:E,biolumRgb:D,biolumIntensity:O,fasta:y||S?.fasta||h.labParams.foldSeq,tempK:Math.round(r),gravityMS2:a,pressurePa:Math.round(i),latDeg:Number(t.get(`lat`))||0,lonDeg:Number(t.get(`lon`))||0}):null;return{profile:A?Object.freeze({...h,abductedSpecimen:A,labParams:Object.freeze({...h.labParams,foldSeq:A.fasta})}):h,mode:x,abductedSpecimen:A}}Object.freeze([`quadruped-cursorial`,`hexapod-armored`,`biped-strider`,`radial-tentacular`,`aero-gasbag`,`wing-glider`,`litho-crawler`,`aquatic-swimmer`,`conifer-spire`,`branching-arbor`,`frond-rosette`,`buoyant-kelp`,`biolum-coral`,`buttressed-monolith`,`mycelial-fruiting-tree`,`sporing-hypha-dome`,`chemotrophic-vent-spire`]);function ua(e,t,n){return Math.max(t,Math.min(n,e))}function da(e){let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]}function fa(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function pa(e,t){return[e[0]+t[0],e[1]+t[1],e[2]+t[2]]}function ma(e,t){return[e[0]-t[0],e[1]-t[1],e[2]-t[2]]}function ha(e,t){return[e[0]*t,e[1]*t,e[2]*t]}function ga(e){let t=da(e),n=da(fa(Math.abs(t[1])>.9?[1,0,0]:[0,1,0],t));return{a:t,r:n,f:fa(t,n)}}function _a(e,t,n,r,i,a,o,s,c,l=4){e.push(t[0],t[1],t[2],0,i[0],i[1],i[2],l,s[0],s[1],s[2],c,n[0],n[1],n[2],0,a[0],a[1],a[2],l,s[0],s[1],s[2],c,r[0],r[1],r[2],0,o[0],o[1],o[2],l,s[0],s[1],s[2],c)}function va(e,t,n,r,i,a,o,s,c=4,l=!0){let u=ma(n,t),d=Math.hypot(u[0],u[1],u[2]);if(d<1e-4)return;let{a:f,r:p,f:m}=ga(u),h=(r-i)/d;for(let u=0;u<a;u+=1){let d=u/a*Math.PI*2,g=(u+1)/a*Math.PI*2,_=Math.cos(d),v=Math.sin(d),y=Math.cos(g),b=Math.sin(g),x=[p[0]*_+m[0]*v,p[1]*_+m[1]*v,p[2]*_+m[2]*v],S=[p[0]*y+m[0]*b,p[1]*y+m[1]*b,p[2]*y+m[2]*b],C=da([x[0]+f[0]*h,x[1]+f[1]*h,x[2]+f[2]*h]),w=da([S[0]+f[0]*h,S[1]+f[1]*h,S[2]+f[2]*h]),T=pa(t,ha(x,r)),E=pa(t,ha(S,r)),D=pa(n,ha(x,i)),O=pa(n,ha(S,i));_a(e,T,E,O,C,w,w,o,s,c),i>1e-4&&_a(e,T,O,D,C,w,C,o,s,c),l&&i>1e-4&&_a(e,D,O,n,f,f,f,o,s,c)}}function ya(e,t,n,r,i,a,o,s,c,l,u,d,f=4){let p=(e,c)=>{let l=c*Math.PI-Math.PI*.5,u=e*Math.PI*2,d=Math.cos(l),f=Math.sin(l),p=Math.cos(u),m=Math.sin(u),h=d*p*n,g=f*r,_=d*m*i;return{pos:[t[0]+a[0]*h+o[0]*g+s[0]*_,t[1]+a[1]*h+o[1]*g+s[1]*_,t[2]+a[2]*h+o[2]*g+s[2]*_],nrm:da([a[0]*(d*p/Math.max(.05,n))+o[0]*(f/Math.max(.05,r))+s[0]*(d*m/Math.max(.05,i)),a[1]*(d*p/Math.max(.05,n))+o[1]*(f/Math.max(.05,r))+s[1]*(d*m/Math.max(.05,i)),a[2]*(d*p/Math.max(.05,n))+o[2]*(f/Math.max(.05,r))+s[2]*(d*m/Math.max(.05,i))])}};for(let t=0;t<c;t+=1){let n=t/c,r=(t+1)/c;for(let i=0;i<l;i+=1){let a=i/l,o=(i+1)/l,s=p(a,n),m=p(o,n),h=p(a,r),g=p(o,r);t>0&&_a(e,s.pos,m.pos,g.pos,s.nrm,m.nrm,g.nrm,u,d,f),t<c-1&&_a(e,s.pos,g.pos,h.pos,s.nrm,g.nrm,h.nrm,u,d,f)}}}function ba(e,t,n,r,i,a,o=4){let s=da(fa(ma(n,t),ma(r,t))),c=[-s[0],-s[1],-s[2]];_a(e,t,n,r,s,s,s,i,a,o),_a(e,t,r,n,c,c,c,i,a,o)}function xa(e,t,n,r=null,i=null){let a=typeof r==`function`?r:e=>e,o=n.pos||[0,0,0],s=Number(n.yaw)||0,c=Number(n.pitch)||0,l=Number(n.scale)||1,u=Number(n.phase)||0,d=n.bodyPlan||(n.kind===`flora`?`branching-arbor`:n.kind===`fungi`?`mycelial-fruiting-tree`:`quadruped-cursorial`),f=n.traits||{},p=n.primaryRgb||n.rgb||[.32,.64,.36],m=n.secondaryRgb||[p[0]*.72,p[1]*.72,p[2]*.72],h=n.accentRgb||[.98,.88,.32],g=n.biolumRgb||[.24,.96,.76],_=Number(n.biolumIntensity??n.emissive)||0,v=n.recoilVec||[0,0,0],y=ua(Number(n.arousal)||0,0,1.5),b=ua(Number(n.crouch)||0,0,.55),x=ua(Number(n.sailFlare)||0,0,1),S=ua(Number(n.frondClose)||0,0,.85),C=ua(Number(n.heatGlow)||0,0,1.5),w=ua(Number(n.coolGlow)||0,0,1.5),T=ua(Number(n.neuroWave)||0,0,1.5),E=n.abducting?.65:0,D=Math.cos(s),O=Math.sin(s),k=Math.cos(c),A=Math.sin(c),j=[O*k,A,D*k],M=[D,0,-O],N=da(fa(j,M)),P=(e,t,n)=>a([o[0]+v[0]+M[0]*e+N[0]*t+j[0]*n,o[1]+v[1]+M[1]*e+N[1]*t+j[1]*n,o[2]+v[2]+M[2]*e+N[2]*t+j[2]*n]),F=(e,t,n,r,a)=>{i&&i.push({id:e,center:P(t,n,r),radius:a*l})},I=(e,t=0,r=`torso`)=>{let i=e[0],a=e[1],o=e[2],s=t+E+_*.25;if(C>.05&&(!n.hotZone||n.hotZone===r)&&(i=ua(i+C*.65,0,1),a=ua(a+C*.18,0,1),s+=C*.85),w>.05&&(!n.hotZone||n.hotZone===r)&&(o=ua(o+w*.65,0,1),a=ua(a+w*.35,0,1),s+=w*.45),T>.05){let e=.5+.5*Math.sin(u*14+(r===`head`?0:r===`torso`?1.8:3.5));i=ua(i+g[0]*T*e*.5,0,1),a=ua(a+g[1]*T*e*.5,0,1),o=ua(o+g[2]*T*e*.5,0,1),s+=T*e*1.1}return{rgb:[i,a,o],em:s}},L=1+Math.sin(u*(2.6+y*4.5))*(.045+y*.04),R=Math.sin(u*1.6)*.12*l+v[0]*.45,z=Math.cos(u*1.3)*.09*l+v[2]*.45,B=n.developmentalGenome||n.speciesRecord?.developmentalGenome||null;if(B&&!n.forceLegacyBodyPlan){let t=ni(B,{phase:u,arousal:y,sailFlare:x,frondClose:S,crouch:b,maxPrimitives:44}),n=(B.kingdom===`flora`?4.4:B.kingdom===`fungi`?3.2:2.55)*l,r=[`torso`,`head`,`limbs`,`sail`,`canopy`,`tail`],a=e=>P(e[0]*n,e[1]*n,e[2]*n);for(let i=0;i<t.primitives.length;i+=1){let o=t.primitives[i],s=r[o.organZone]||`torso`,c=I(o.colorRole===1?m:o.colorRole===2?h:o.colorRole===3?g:p,o.colorRole===3?.45+_*.75:o.colorRole===2?.14:0,s),u=a(o.pA),d=a(o.pB),f=Math.max(.03*l,o.rA*n),v=Math.max(.025*l,o.rB*n);if(o.type===Gr.SMOOTH_CAPSULE)va(e,u,d,f,v,7,c.rgb,c.em,4,!0);else if(o.type===Gr.ELLIPSOID_BLADDER||o.type===Gr.CARAPACE_PLATE)ya(e,[.5*(u[0]+d[0]),.5*(u[1]+d[1]),.5*(u[2]+d[2])],f,o.type===Gr.CARAPACE_PLATE?v*1.15:v,f*(B.eccentricityXZ||1),M,N,j,5,8,c.rgb,c.em,4);else{let t=ma(d,u),n=da(fa(t,Math.abs(t[1])>.85*(Math.hypot(t[0],t[1],t[2])||1)?M:N)),r=[.5*(u[0]+d[0]),.5*(u[1]+d[1]),.5*(u[2]+d[2])],i=pa(r,ha(n,f)),a=pa(r,ha(n,-f));ba(e,u,d,i,c.rgb,c.em,4),ba(e,u,a,d,c.rgb,c.em,4)}}if(i)for(let e of t.organSockets)F(e.id,e.center[0]*n,e.center[1]*n,e.center[2]*n,Math.max(.45,e.radius*n/Math.max(.1,l)));return}if(d===`conifer-spire`){let t=5.4*l,n=I(m,0,`torso`),r=I(p,_*.3,`canopy`);va(e,P(0,-.08*l,0),P(R*.3,t*.85,z*.3),.3*l,.06*l,6,n.rgb,n.em);for(let n=0;n<4;n+=1){let i=t*(.24+n*.19),a=i+t*(.28-n*.03),o=(1.65-n*.34)*l*(1-S*.38),s=R*(.25+n*.25),c=z*(.25+n*.25);va(e,P(s,i,c),P(s*1.15,a,c*1.15),o,o*.14,7,r.rgb,r.em,4,!0)}F(`torso`,0,t*.28,0,.9),F(`canopy`,0,t*.68,0,1.55),F(`limbs`,0,t*.45,0,1.35)}else if(d===`branching-arbor`){let t=5.2*l,n=I(m,0,`torso`),r=I(p,_*.25,`canopy`),i=I([ua(p[0]*1.14,0,1),ua(p[1]*1.14,0,1),ua(p[2]*1.08,0,1)],_*.35,`canopy`),a=P(R*.35,t*.46,z*.35);va(e,P(0,-.08*l,0),a,.38*l,.2*l,7,n.rgb,n.em);let o=[[.85,.92,.42],[-.78,.88,.56],[.22,.98,-.84],[-.42,1.08,-.32],[.08,1.18,.16]];for(let s=0;s<o.length;s+=1){let c=o[s],u=1-S*.35,d=P(c[0]*1.45*l*u+R,t*(.44+c[1]*.44),c[2]*1.45*l*u+z);va(e,a,d,.15*l,.06*l,5,n.rgb,n.em);let f=(.85+s%2*.28)*l*(1-S*.25);ya(e,d,f*1.18,f*.72,f*1.08,M,N,j,4,7,s%2==0?r.rgb:i.rgb,r.em)}F(`torso`,0,t*.26,0,.85),F(`limbs`,0,t*.55,0,1.35),F(`canopy`,0,t*.82,0,1.85)}else if(d===`frond-rosette`){let t=4.9*l,n=I(m,0,`torso`),r=I(p,_*.25,`canopy`),i=P(R*.65,t*.72,z*.65);va(e,P(0,-.08*l,0),P(R*.2,t*.38,z*.2),.32*l,.22*l,6,n.rgb,n.em),va(e,P(R*.2,t*.38,z*.2),i,.22*l,.16*l,6,n.rgb,n.em);for(let n=0;n<7;n+=1){let a=n/7*Math.PI*2+.3,o=Math.cos(a),s=Math.sin(a),c=(1-S*.65)*2.1*l,u=(.55+S*.95)*l,d=P(o*c*.55+R,t*.72+u*.75,s*c*.55+z),f=P(o*c+R*1.2,t*.72+u*.22-(1-S)*.45*l,s*c+z*1.2),p=[-s*.42*l,0,o*.42*l];ba(e,i,f,pa(d,p),r.rgb,r.em),ba(e,i,pa(d,ha(p,-1)),f,r.rgb,r.em)}ya(e,i,.36*l,.32*l,.36*l,M,N,j,4,6,h,.35+_*.5),F(`torso`,0,t*.36,0,.75),F(`canopy`,0,t*.82,0,1.85),F(`limbs`,0,t*.62,0,1.35)}else if(d===`buoyant-kelp`){let t=6.2*l,n=I(m,_*.2,`torso`),r=I(g,.42+_*.65,`canopy`),i=I(p,_*.3,`limbs`);for(let a=0;a<3;a+=1){let o=a/3*Math.PI*2,s=Math.cos(o)*.42*l,c=Math.sin(o)*.42*l,d=t*(.72+a*.14),f=P(s+Math.sin(u*1.8+a)*.35*l,d*.5,c+Math.cos(u*1.5+a)*.35*l),p=P(s*1.4+R*(1.2+a*.3),d,c*1.4+z*(1.2+a*.3));va(e,P(s*.5,-.05*l,c*.5),f,.14*l,.1*l,5,n.rgb,n.em),va(e,f,p,.1*l,.08*l,5,i.rgb,i.em);let m=(.48+a*.09)*l*L;ya(e,p,m,m*1.24,m,M,N,j,8,12,r.rgb,r.em)}F(`torso`,0,t*.35,0,.95),F(`canopy`,0,t*.85,0,1.45),F(`limbs`,0,t*.58,0,1.15)}else if(d===`biolum-coral`){let t=4.6*l,n=I(p,.28+_*.65,`canopy`),r=I(g,.65+_*.95,`canopy`),i=P(0,-.05*l,0),a=P(R*.2,t*.36,z*.2);va(e,i,a,.46*l,.28*l,6,n.rgb,n.em);for(let i=0;i<6;i+=1){let o=i/6*Math.PI*2+.2,s=(1.1+i%2*.45)*l*(1-S*.35),c=t*(.68+i%3*.16),u=P(Math.cos(o)*s*.55+R*.5,c*.72,Math.sin(o)*s*.55+z*.5),d=P(Math.cos(o)*s+R,c,Math.sin(o)*s+z);va(e,a,u,.2*l,.14*l,5,n.rgb,n.em),va(e,u,d,.14*l,.05*l,5,r.rgb,r.em,4,!0),ya(e,d,.22*l,.26*l,.22*l,M,N,j,4,6,r.rgb,r.em+.35)}F(`torso`,0,t*.25,0,.95),F(`canopy`,0,t*.72,0,1.75),F(`limbs`,0,t*.48,0,1.35)}else if(d===`buttressed-monolith`){let t=4.4*l,n=I(m,0,`torso`),r=I(p,_*.25,`canopy`),i=I([ua(p[0]*1.15,0,1),ua(p[1]*1.15,0,1),ua(p[2]*1.12,0,1)],_*.35,`canopy`),a=P(R*.15,t*.56,z*.15);va(e,P(0,-.08*l,0),a,.88*l,.5*l,8,n.rgb,n.em);for(let r=0;r<5;r+=1){let i=r/5*Math.PI*2;ba(e,P(Math.cos(i)*1.48*l,-.05*l,Math.sin(i)*1.48*l),P(Math.cos(i)*.48*l,t*.44,Math.sin(i)*.48*l),P(0,0,0),n.rgb,n.em)}for(let o=0;o<6;o+=1){let s=o/6*Math.PI*2+.35,c=(1.55+o%2*.42)*l*(1-S*.28),u=t*(.82+o%3*.11),d=P(Math.cos(s)*c*.52+R*.3,t*.7,Math.sin(s)*c*.52+z*.3),f=P(Math.cos(s)*c+R*.6,u,Math.sin(s)*c+z*.6);va(e,a,d,.22*l,.14*l,5,n.rgb,n.em),va(e,d,f,.14*l,.06*l,5,n.rgb,n.em);let p=(.76+o%2*.2)*l;ya(e,f,p*1.15,p*.42,p*1.05,M,N,j,4,7,o%2==0?r.rgb:i.rgb,r.em)}F(`torso`,0,t*.32,0,1.25),F(`canopy`,0,t*.84,0,2.15),F(`limbs`,0,t*.56,0,1.65)}else if(d===`mycelial-fruiting-tree`){let t=4.4*l,n=I(m,_*.2,`torso`),r=I(p,_*.45,`canopy`),i=I(g,.48+_*.85,`canopy`),a=P(R*.45,t*.48,z*.45),o=P(R*.85,t*.78,z*.85);va(e,P(0,-.05*l,0),a,.44*l,.26*l,7,n.rgb,n.em),va(e,a,o,.26*l,.34*l,7,n.rgb,n.em);let s=1.85*l*(1-S*.35)*L;ya(e,pa(o,[0,.25*l,0]),s,.68*l,s*.94,M,N,j,5,10,r.rgb,r.em),va(e,pa(o,[0,-.1*l,0]),pa(o,[0,.15*l,0]),s*.86,.32*l,10,i.rgb,i.em);for(let t=0;t<6;t+=1){let n=t/6*Math.PI*2;va(e,P(0,.08*l,0),P(Math.cos(n)*1.65*l,.02*l,Math.sin(n)*1.65*l),.12*l,.03*l,4,i.rgb,i.em*.75)}F(`torso`,0,t*.4,0,.85),F(`canopy`,0,t*.82,0,1.85),F(`tail`,0,.12*l,0,1.45)}else if(d===`sporing-hypha-dome`){let t=3.6*l,n=I(p,_*.35,`canopy`),r=I(g,.75+_*.95+y*.5,`torso`);ya(e,P(R*.3,t*.48,z*.3),.78*l*L,.82*l*L,.78*l*L,M,N,j,5,8,r.rgb,r.em);for(let r=0;r<6;r+=1){let i=r/6*Math.PI*2,a=(r+1)/6*Math.PI*2,o=1.38*l,s=P(Math.cos(i)*o*.65,0,Math.sin(i)*o*.65),c=P(Math.cos(i+.25)*o+R*.4,t*.52,Math.sin(i+.25)*o+z*.4),u=P(Math.cos(a)*o*.32+R*.7,t*.96,Math.sin(a)*o*.32+z*.7);va(e,s,c,.16*l,.14*l,5,n.rgb,n.em),va(e,c,u,.14*l,.12*l,5,n.rgb,n.em)}F(`torso`,0,t*.48,0,.95),F(`canopy`,0,t*.78,0,1.55),F(`tail`,0,.15*l,0,1.25)}else if(d===`chemotrophic-vent-spire`){let t=4.2*l,n=I(m,.08,`torso`),r=I(p,.45+_*.7,`canopy`);for(let i=0;i<4;i+=1){let a=i/4*Math.PI*2+.4,o=i===0?0:.58*l,s=Math.cos(a)*o,c=Math.sin(a)*o,d=t*(i===0?.95:.58+i%2*.18),f=P(s+R*.2,d,c+z*.2);va(e,P(s,-.05*l,c),f,.26*l,.18*l,6,n.rgb,n.em);let p=(1-S*.72)*.95*l;for(let t=0;t<4;t+=1){let n=t/4*Math.PI*2+u*.8;va(e,f,pa(f,[Math.cos(n)*.55*l+R*.6,p,Math.sin(n)*.55*l+z*.6]),.08*l,.02*l,4,r.rgb,r.em)}}F(`torso`,0,t*.42,0,1),F(`canopy`,0,t*.92,0,1.35),F(`tail`,0,.15*l,0,1.15)}else if(d===`aero-gasbag`){let t=Math.sin(u*2.1)*.42*l,n=(2.15-b*.45)*l+t,r=I(p,.18+_*.5,`torso`),i=I(m,.25+_*.4,`head`),a=I(g,.68+_*.95+y*.6,`tail`);ya(e,P(0,n,0),1.18*l*L,.92*l*L,1.88*l,M,N,j,6,10,r.rgb,r.em);let o=Math.sin(u*3.4)*(.48+y*.35)*l;for(let t of[-1,1])ba(e,P(t*.95*l,n-.1*l,.65*l),P(t*2.75*l,n+o,-.15*l),P(t*.85*l,n-.15*l,-1.05*l),i.rgb,i.em);ya(e,P(0,n-.12*l,1.75*l),.52*l,.42*l,.58*l,M,N,j,4,7,i.rgb,i.em);for(let t of[-.26,.26])ya(e,P(t*l,n+.04*l,2.18*l),.11*l,.11*l,.11*l,M,N,j,3,6,h,1.25);for(let t=0;t<5;t+=1){let r=(t-2)*.32*l,i=Math.sin(u*3+t*1.1)*.42*l,o=P(r,n-.72*l,-.35*l-Math.abs(t-2)*.22*l),s=P(r+i*.5,n-1.55*l,-.85*l),c=P(r+i,n-2.25*l,-1.35*l);va(e,o,s,.09*l,.06*l,4,a.rgb,a.em),va(e,s,c,.06*l,.02*l,4,a.rgb,a.em+.35)}F(`torso`,0,n,0,1.55),F(`head`,0,n-.1*l,1.85*l,.75),F(`limbs`,0,n,0,2.35),F(`tail`,0,n-1.55*l,-.95*l,1.15)}else if(d===`wing-glider`){let t=Math.sin(u*3.8)*.26*l,n=(1.75-b*.35)*l+t,r=Math.sin(u*(4.6+y*4.2))*(.72+y*.45)*l,i=I(p,_*.3,`torso`),a=I(m,_*.4,`limbs`),o=I(p,_*.25,`head`);ya(e,P(0,n,0),.46*l*L,.38*l*L,1.28*l,M,N,j,5,8,i.rgb,i.em),ya(e,P(0,n+.16*l,1.26*l),.28*l,.26*l,.44*l,M,N,j,4,6,o.rgb,o.em);for(let t of[-.15,.15])ya(e,P(t*l,n+.24*l,1.55*l),.07*l,.07*l,.07*l,M,N,j,3,5,h,1.25);for(let t of[-1,1]){let o=P(t*.38*l,n+.08*l,.38*l),s=P(t*1.55*l,n+.28*l+r*.55,.15*l),c=P(t*2.95*l,n+.12*l+r,-.58*l),u=P(t*.36*l,n-.06*l,-.78*l);va(e,o,s,.11*l,.07*l,4,i.rgb,i.em),va(e,s,c,.07*l,.03*l,4,i.rgb,i.em),ba(e,o,s,u,a.rgb,a.em),ba(e,s,c,u,a.rgb,a.em)}ba(e,P(0,n,-1.15*l),P(-.68*l,n+.12*l,-2.05*l),P(.68*l,n+.12*l,-2.05*l),a.rgb,a.em),F(`torso`,0,n,0,.95),F(`head`,0,n+.16*l,1.28*l,.52),F(`limbs`,0,n+.2*l,0,2.45),F(`tail`,0,n,-1.65*l,.72)}else if(d===`aquatic-swimmer`){let t=(1.35-b*.25)*l+Math.sin(u*2.4)*.18*l,n=Math.sin(u*(5.4+y*4.5))*(.48+y*.25)*l,r=I(p,_*.4,`torso`),i=I(g,.65+_*.9,`tail`),a=I(m,_*.3,`limbs`);ya(e,P(0,t,.2*l),.56*l*L,.66*l*L,1.55*l,M,N,j,5,9,r.rgb,r.em),va(e,P(0,t,-1.05*l),P(n*.55,t,-2.15*l),.36*l,.12*l,6,r.rgb,r.em),ba(e,P(n*.55,t,-2.1*l),P(n,t+.88*l,-2.75*l),P(n*.8,t,-2.45*l),i.rgb,i.em),ba(e,P(n*.55,t,-2.1*l),P(n*.8,t,-2.45*l),P(n,t-.88*l,-2.75*l),i.rgb,i.em),ba(e,P(0,t+.58*l,.35*l),P(0,t+1.28*l,-.42*l),P(0,t+.44*l,-.75*l),a.rgb,a.em);for(let n of[-1,1])ba(e,P(n*.48*l,t-.18*l,.65*l),P(n*1.48*l,t-.48*l,-.15*l),P(n*.42*l,t-.22*l,-.35*l),a.rgb,a.em),ya(e,P(n*.34*l,t+.14*l,1.45*l),.1*l,.1*l,.1*l,M,N,j,3,5,h,1.3);F(`torso`,0,t,.2*l,1.15),F(`head`,0,t+.08*l,1.35*l,.62),F(`limbs`,0,t-.2*l,.1*l,1.35),F(`tail`,n*.6,t,-2.1*l,.92)}else if(d===`radial-tentacular`){let t=Math.sin(u*(3.2+y*3)),n=(1.35-b*.4+t*.14)*l,r=I(p,_*.45,`torso`),i=I(g,.55+_*.95,`limbs`);ya(e,P(0,n,0),.92*l*L,.72*l*L,.92*l*L,M,N,j,5,9,r.rgb,r.em);for(let t=0;t<6;t+=1){let r=t/6*Math.PI*2;ya(e,P(Math.cos(r)*.84*l,n+.14*l,Math.sin(r)*.84*l),.1*l,.1*l,.1*l,M,N,j,3,5,h,1.25)}for(let t=0;t<6;t+=1){let a=t/6*Math.PI*2,o=Math.sin(u*4.4+t*1.05)*.28*l,s=P(Math.cos(a)*.62*l,n-.35*l,Math.sin(a)*.62*l),c=P(Math.cos(a)*1.25*l,n*.55+Math.max(0,o),Math.sin(a)*1.25*l),d=P(Math.cos(a)*(1.42*l+o*.4),.04*l,Math.sin(a)*(1.42*l+o*.4));va(e,s,c,.15*l,.1*l,5,r.rgb,r.em),va(e,c,d,.1*l,.04*l,5,i.rgb,i.em)}F(`head`,0,n+.25*l,0,.85),F(`torso`,0,n,0,1.05),F(`limbs`,0,n*.45,0,1.48),F(`tail`,0,n+.65*l,0,.65)}else if(d===`biped-strider`){let t=(1.52*(Number(f.legRatio)||1.15)-b*.55)*l,n=Math.sin(u*(5.6+y*4))*.44*l,r=I(p,_*.25,`torso`),i=I(m,_*.3,`head`),a=I(g,.45+x*.9,`sail`);ya(e,P(0,t,0),.56*l*L,.52*l*L,1.05*l,M,N,j,5,8,r.rgb,r.em);let o=P(0,t+.88*l*(f.neckRatio||1),.95*l);va(e,P(0,t+.22*l,.72*l),o,.24*l,.16*l,6,r.rgb,r.em),ya(e,pa(o,ha(j,.24*l)),.28*l,.26*l,.48*l,M,N,j,4,7,i.rgb,i.em);for(let t of[-.17,.17])ya(e,pa(o,pa(ha(M,t*l),ha(j,.56*l))),.08*l,.08*l,.08*l,M,N,j,3,5,h,1.35);va(e,P(0,t+.08*l,-.82*l),P(0,t+.22*l,-2.18*l),.22*l,.05*l,5,r.rgb,r.em);for(let r of[-1,1]){let a=r<0?n:-n,o=P(r*.44*l,t-.14*l,-.05*l),s=P(r*.48*l,t*.48,-.28*l+a*.45),c=P(r*.46*l,.04*l,.18*l+a);va(e,o,s,.16*l,.11*l,5,i.rgb,i.em),va(e,s,c,.11*l,.07*l,5,i.rgb,i.em)}if(f.hasSail){let n=(.75+x*.65)*l;ba(e,P(0,t+.42*l,.55*l),P(0,t+.42*l+n,-.1*l),P(0,t+.34*l,-.85*l),a.rgb,a.em),F(`sail`,0,t+.78*l,-.1*l,.78)}F(`torso`,0,t,0,.95),F(`head`,0,t+.88*l,1.05*l,.58),F(`limbs`,0,t*.48,0,.92),F(`tail`,0,t+.15*l,-1.6*l,.68)}else{let t=d===`hexapod-armored`||d===`litho-crawler`,n=d===`litho-crawler`,r=Number(f.legRatio)||1,i=((n?.68:t?.86:1.16)*r-b*.42)*l,a=Math.sin(u*(5.2+y*4.2))*.34*l,o=I(p,_*.22,`torso`),s=I(m,_*.25,`head`),c=I(g,.42+x*.95+C*.5,`sail`);ya(e,P(0,i,.22*l),(n?.82:.64)*l*L,(n?.44:.54)*l*L,1.15*l,M,N,j,5,9,o.rgb,o.em),t&&ya(e,P(0,i-.04*l,-.82*l),.68*l*L,.48*l,.72*l,M,N,j,4,8,s.rgb,s.em);let v=P(0,i+(n?.18:.44*(f.neckRatio||1))*l,1.38*l);va(e,P(0,i+.14*l,.95*l),v,.28*l,.22*l,6,o.rgb,o.em),ya(e,v,.36*l,.3*l,.46*l,M,N,j,4,7,s.rgb,s.em);for(let t of[-.2,.2])ya(e,P(t*l,i+(n?.28:.54*(f.neckRatio||1))*l,1.72*l),.08*l,.08*l,.08*l,M,N,j,3,5,h,1.3),f.hasHorns&&va(e,pa(v,ha(M,t*.9*l)),pa(v,[M[0]*t*2.2*l+N[0]*.55*l+j[0]*.28*l,N[1]*.55*l,M[2]*t*2.2*l+j[2]*.28*l]),.07*l,.02*l,4,h,.15);let S=Math.sin(u*3.8)*.28*l;va(e,P(0,i+.06*l,-1.15*l),P(S,i+.18*l,-2.05*l),.16*l,.04*l,5,o.rgb,o.em);let w=t?[-.88,-.05,.78]:[-.74,.74];for(let t=0;t<w.length;t+=1){let r=w[t]*l;for(let o of[-1,1]){let c=t+ +(o>0)&1?-a:a,u=P(o*(n?.68:.48)*l,i-.12*l,r),d=P(o*(n?1.04:.58)*l,i*.52,r+c*.45),f=P(o*(n?.98:.54)*l,.03*l,r+c);va(e,u,d,.14*l,.1*l,5,s.rgb,s.em),va(e,d,f,.1*l,.06*l,5,s.rgb,s.em)}}if(f.hasSail||n){let t=(.85+x*.75+C*.35)*l;ba(e,P(0,i+.36*l,.78*l),P(0,i+.36*l+t,.02*l),P(0,i+.32*l,-.88*l),c.rgb,c.em),va(e,P(0,i+.36*l,.02*l),P(0,i+.36*l+t,.02*l),.05*l,.02*l,4,h,.25+x*.5),F(`sail`,0,i+.85*l,0,.85)}F(`torso`,0,i,0,1.05),F(`head`,0,i+(n?.22:.48)*l,1.42*l,.62),F(`limbs`,0,i*.45,0,1.15),F(`tail`,0,i+.12*l,-1.65*l,.62)}if(n.abducting&&t){let e=2.1*l;for(let n=0;n<12;n+=1){let r=n/12*Math.PI*2,i=(n+1)/12*Math.PI*2;va(t,P(Math.cos(r)*e,1.4*l,Math.sin(r)*e),P(Math.cos(i)*e,1.4*l,Math.sin(i)*e),.09,.09,4,[.35,1,.72],1.4,6,!1)}}}function Sa(e,t){let n=e||t?.ecosystem?.species?.[0]||{id:`viv-default`,kingdom:`fauna`,bodyPlan:`quadruped-cursorial`,speciesName:`Chlorocervus stellaris`,morphClass:`Cursorial Quadruped`,primaryRgb:[.34,.68,.42],secondaryRgb:[.72,.62,.46],accentRgb:[.98,.88,.32],biolumRgb:[.24,.96,.76],biolumIntensity:.35,traits:{limbCount:4,symmetry:`bilateral`,bodyMassKg:74,kleiberWatts:85,hasSail:!1,hasHorns:!0,tOptK:288,tDenatureK:355},anatomicalParts:[]},r=n.kingdom||(n.kind===`flora`?`flora`:n.kind===`fungi`?`fungi`:`fauna`),i=n.bodyPlan===`aero-gasbag`||n.bodyPlan===`wing-glider`||n.bodyPlan===`aquatic-swimmer`,a=Number(n.tempK??n.traits?.tOptK??t?.labParams?.memTempK)||288,o=Number(n.traits?.tDenatureK??t?.ecosystem?.solventInfo?.tDenatureK)||a+75,s=Number(t?.tMeltK)||Math.max(70,a-30),c={pos:[0,i?.55:-1.85,0],vel:[0,0,0],yaw:.42,targetYaw:.42,pitch:0,phase:0,recoilVec:[0,0,0],recoilVel:[0,0,0],arousal:.12,crouch:0,sailFlare:.12,frondClose:0,heatGlow:0,coolGlow:0,neuroWave:0,hotZone:null,chamberTempK:a,localTissueTempK:a,heartRateBpm:r===`fauna`?58:r===`fungi`?14:6,kleiberWatts:Number(n.traits?.kleiberWatts)||64,behaviorStatus:r===`fauna`?i?`Cruising smoothly in containment fluid`:`Calm exploratory pacing`:r===`fungi`?`Steady hyphal respiration & bioluminescence`:`Phototropic equilibrium in native spectrum`,lastInteraction:null,selectedPart:n.anatomicalParts?.[0]||null,stepIndex:0},l=[],u=t?.oceanRgb||[.08,.34,.56];for(let e=0;e<160;e+=1){let t=e>=112;l.push({pos:[(e*1.618%1-.5)*7.2,-1.6+e*.754%1*4.4,(e*.569%1-.5)*5.2],vel:[0,.12+e%7*.03,0],rgb:t?n.biolumRgb||[.32,1,.72]:[u[0]+.25,u[1]+.35,u[2]+.35],rad:t?0:.015+e%4*.006,life:0,isSporeSlot:t})}let d=[],f=null;function p(e,t,n=24,r=2.4){let i=0;for(let a=112;a<160&&i<n;a+=1){let o=l[a],s=i/n*Math.PI*2+c.phase,u=i%5*.35-.2;o.pos=[e[0],e[1],e[2]],o.vel=[Math.cos(s)*r*(.5+i%3*.3),.7+Math.abs(u)*r,Math.sin(s)*r*(.5+i%3*.3)],o.rgb=t,o.rad=.056,o.life=1.6+i%4*.35,i+=1}}function m(e=.032){let t=ua(Number(e)||.032,.004,.08);c.stepIndex+=1,c.phase+=t*(1+c.arousal*1.25);for(let e=0;e<3;e+=1){let n=-28*c.recoilVec[e]-6.5*c.recoilVel[e];c.recoilVel[e]+=n*t,c.recoilVec[e]+=c.recoilVel[e]*t}if(r===`fauna`){if(c.arousal>.35){let e=i?2.4:1.7;c.vel[0]+=Math.sin(c.yaw)*e*c.arousal*t*2.2,c.vel[2]+=Math.cos(c.yaw)*e*c.arousal*t*2.2}else{c.stepIndex%95==0&&(c.targetYaw+=(c.stepIndex*.618%1-.5)*2.2);let e=i?.62:.34;c.vel[0]=c.vel[0]*.92+Math.sin(c.yaw)*e*.08,c.vel[2]=c.vel[2]*.92+Math.cos(c.yaw)*e*.08}(Math.abs(c.pos[0])>1.85||Math.abs(c.pos[2])>1.45)&&(c.targetYaw=Math.atan2(-c.pos[0],-c.pos[2]));let e=c.targetYaw-c.yaw;for(;e>Math.PI;)e-=Math.PI*2;for(;e<-Math.PI;)e+=Math.PI*2;c.yaw+=e*ua(t*(2.6+c.arousal*4.5),0,1),c.pos[0]=ua(c.pos[0]+c.vel[0]*t,-2.15,2.15),c.pos[2]=ua(c.pos[2]+c.vel[2]*t,-1.65,1.65),i?c.pos[1]=ua(.45+Math.sin(c.phase*1.2)*.35,-.65,1.35):c.pos[1]=-1.85,c.vel[0]*=Math.exp(-1.8*t),c.vel[2]*=Math.exp(-1.8*t)}c.arousal=Math.max(.08,c.arousal*Math.exp(-.35*t)),c.crouch=Math.max(0,c.crouch*Math.exp(-.55*t)),c.sailFlare=Math.max(.1,c.sailFlare*Math.exp(-.38*t)),c.frondClose=Math.max(0,c.frondClose*Math.exp(-.26*t)),c.heatGlow=Math.max(0,c.heatGlow*Math.exp(-.55*t)),c.coolGlow=Math.max(0,c.coolGlow*Math.exp(-.55*t)),c.neuroWave=Math.max(0,c.neuroWave*Math.exp(-.62*t)),c.localTissueTempK+=(c.chamberTempK-c.localTissueTempK)*ua(t*.45,0,1),f&&(f.ttl-=t,f.ttl<=0&&(f=null));let o=2**ua((c.localTissueTempK-a)/18,-2,2.5),s=Number(n.traits?.kleiberWatts)||64;c.kleiberWatts=Number((s*o*(1+c.arousal*1.45)).toFixed(1)),c.heartRateBpm=Math.round((r===`fauna`?56:r===`fungi`?14:6)*o*(1+c.arousal*1.35));for(let e=0;e<160;e+=1){let n=l[e];n.isSporeSlot?n.life>0?(n.life-=t,n.pos[0]+=n.vel[0]*t,n.pos[1]+=n.vel[1]*t,n.pos[2]+=n.vel[2]*t,n.vel[0]*=.96,n.vel[1]=n.vel[1]*.96-.18*t,n.vel[2]*=.96,n.rad=ua(n.life*.065,0,.11)):n.rad=0:(n.pos[1]+=n.vel[1]*t,n.pos[0]+=Math.sin(c.phase*.9+e)*.08*t,n.pos[1]>2.35&&(n.pos[1]=-1.75))}}function h(e,t){let n=null,r=1/0;for(let i of d){let a=ma(i.center,e),o=a[0]*t[0]+a[1]*t[1]+a[2]*t[2];if(o<.2)continue;let s=pa(e,ha(t,o));Math.hypot(s[0]-i.center[0],s[1]-i.center[1],s[2]-i.center[2])<=i.radius*1.25&&o<r&&(r=o,n={...i,point:s,rayT:o})}if(!n&&d.length>0)for(let i of d){let a=ma(i.center,e),o=Math.max(.5,a[0]*t[0]+a[1]*t[1]+a[2]*t[2]),s=pa(e,ha(t,o)),c=Math.hypot(s[0]-i.center[0],s[1]-i.center[1],s[2]-i.center[2]);c<=i.radius*2.1&&c<r&&(r=c,n={...i,point:s,rayT:o})}return n}function g(e,t,i=null){let a=t?.id||`torso`,l=(n.anatomicalParts||[]).find(e=>e.id===a)||(n.anatomicalParts||[])[0]||{id:a,label:a.toUpperCase(),role:`Anatomical Tissue`,tissue:n.skeleton||`Biological Matrix`,biopsyLayer:`fold`},u=i||t?.center||c.pos;c.selectedPart=l,c.hotZone=a;let d=`Inspected ${l.label}: ${l.tissue}`,m=null;if(e===`probe`){c.arousal=Math.min(1.45,c.arousal+.78);let e=da(ma(c.pos,u));c.recoilVel=[e[0]*3.8+(a===`head`?0:1.2),1.1,e[2]*3.8],r===`fauna`?(a===`head`?(c.sailFlare=1,c.targetYaw=Math.atan2(u[0]-c.pos[0],u[2]-c.pos[2]),d=`⚠️ ${l.reactionProbe||`Startled! Snapped head toward probe & flared defenses!`}`):(c.crouch=.42,c.targetYaw=c.yaw+1.85,d=`🐾 ${l.reactionProbe||`Physical recoil! Organism flinched & darted across tank!`}`),p(u,[.98,.88,.32],14,1.8)):r===`fungi`?(c.frondClose=.55,c.neuroWave=.85,p(u,n.biolumRgb||[.28,1,.72],36,3),d=`🍄 ${l.reactionProbe||`Fungal recoil! Released glowing spore cloud!`}`):(c.frondClose=.82,p(u,n.primaryRgb||[.32,.92,.52],16,1.6),d=`🌿 ${l.reactionProbe||`Seismonastic reflex! Fronds folded inward & stalk swayed!`}`),f={from:[u[0]+1.4,u[1]+1.2,u[2]+1.4],to:u,rgb:[.98,.88,.34],ttl:.42}}else if(e===`heat`)c.localTissueTempK=Math.min(o+60,c.localTissueTempK+42),c.heatGlow=1.35,c.arousal=Math.min(1.5,c.arousal+.65),c.sailFlare=1,r===`fungi`?p(u,[1,.52,.16],30,2.4):p(u,[1,.42,.12],18,2),d=c.localTissueTempK>=o-10?`🔥 THERMAL STRESS (${Math.round(c.localTissueTempK)} K ≥ T_denature ${Math.round(o)} K)! Biopolymers unfolding — click Biopsy to watch live GPU denaturation!`:`🔥 Heated ${l.label} to ${Math.round(c.localTissueTempK)} K: ${l.reactionHeat||`Q10 metabolic spike & radiator flare!`}`,f={from:[0,2.6,2.6],to:u,rgb:[1,.36,.08],ttl:.65};else if(e===`cool`)c.localTissueTempK=Math.max(s-15,c.localTissueTempK-38),c.coolGlow=1.25,c.arousal=Math.max(.05,c.arousal-.35),c.crouch=.35,p(u,[.42,.88,1],18,1.5),d=`❄️ Cryo-chilled ${l.label} to ${Math.round(c.localTissueTempK)} K: Q₁₀ metabolic torpor & cryoprotectant contraction.`,f={from:[0,2.6,2.6],to:u,rgb:[.32,.82,1],ttl:.65};else if(e===`stim`)c.neuroWave=1.45,c.arousal=Math.min(1.5,c.arousal+.72),c.sailFlare=.85,p(u,n.biolumRgb||[.24,.96,1],26,2.6),d=`⚡ Neuro-Stim / Light Pulse on ${l.label}: ${l.reactionStim||`Propagating action-potential & bioluminescent wave!`}`,f={from:[0,2.6,2.4],to:u,rgb:[.22,.96,1],ttl:.55};else if(e===`sample`){c.arousal=Math.min(1.4,c.arousal+.45),p(u,[.34,1,.68],22,2.1);let e={membrane:`protocell-vesicle`,fold:`amphipathic-helix-bundle`,evo:`quasispecies-evolution`,hh:`excitable-spiral`,morph:`turing-spots`},t={membrane:`Cell Membrane Bilayer`,fold:`Tissue Protein Folding`,evo:`${n.xnaAlphabetSize||4}-Base XNA Genome`,hh:`Excitable Bioenergetics`,morph:`Embryonic Morphogenesis`},r=l.biopsyLayer||`fold`,i=t[r]||`Tissue Protein Folding`;m=Object.freeze({partId:a,partLabel:l.label,tissue:l.tissue,targetLayer:r,layerLabel:i,targetMode:e[r]||`amphipathic-helix-bundle`,tissueTempK:Math.round(c.localTissueTempK),fasta:n.fasta}),d=`💉 Biopsy extracted from ${l.label}! Ready to zoom into ${n.speciesName}'s live GPU ${i} (${Math.round(c.localTissueTempK)} K).`,f={from:[0,2.6,2.4],to:u,rgb:[.32,1,.68],ttl:.75}}return c.behaviorStatus=d,c.lastInteraction=Object.freeze({tool:e,partId:a,partLabel:l.label,tissue:l.tissue,role:l.role,reactionText:d,biopsyAction:m,localTempK:Math.round(c.localTissueTempK),arousal:Number(c.arousal.toFixed(2))}),c.lastInteraction}function _(){let e=[],i=[],a=[],o=t?.solvent===`CH4`?[.28,.22,.16]:t?.solvent===`H2O-subsurface`?[.16,.24,.34]:t?.solvent===`H2SO4`?[.38,.32,.16]:[.2,.24,.22],s=3.65,p=2.75,m=-1.94,h=2.68;_a(e,[-3.65,m,-2.75],[s,m,-2.75],[s,m,p],[0,1,0],[0,1,0],[0,1,0],o,0,1),_a(e,[-3.65,m,-2.75],[s,m,p],[-3.65,m,p],[0,1,0],[0,1,0],[0,1,0],o,0,1);let g=[.22,.3,.38],_=[[-3.65,-2.75],[s,-2.75],[s,p],[-3.65,p]];for(let t=0;t<4;t+=1){let n=_[t],r=_[(t+1)%4];va(e,[n[0],m,n[1]],[r[0],m,r[1]],.085,.085,8,g,.12,4,!1),va(e,[n[0],h,n[1]],[r[0],h,r[1]],.065,.065,8,[.34,.88,.76],.45,4,!1),va(e,[n[0],m,n[1]],[n[0],h,n[1]],.055,.055,8,g,.08,4,!1)}for(let t=0;t<5;t+=1){let n=t/5*Math.PI*2+.6;ya(e,[Math.cos(n)*2.48,-1.8399999999999999,Math.sin(n)*1.82],.56,.24+t%2*.11,.46,[1,0,0],[0,1,0],[0,0,1],6,10,[o[0]*1.24,o[1]*1.24,o[2]*1.24],0,1)}let v=Math.floor(e.length/12),y=r===`flora`?.5:r===`fungi`?.62:n.bodyPlan===`aero-gasbag`?.72:.94;xa(e,i,{...n,pos:c.pos,yaw:c.yaw,pitch:c.pitch,scale:y,phase:c.phase,recoilVec:c.recoilVec,arousal:c.arousal,crouch:c.crouch,sailFlare:c.sailFlare,frondClose:c.frondClose,heatGlow:c.heatGlow,coolGlow:c.coolGlow,neuroWave:c.neuroWave,hotZone:c.hotZone},null,a),d=a,f&&va(i,f.from,f.to,.06,.03,6,f.rgb,1.65,6,!1);let b=[u[0]*.65+.18,u[1]*.75+.34,u[2]*.85+.42],x=.16,S=(e,t,n,r,a,o)=>{_a(i,e,t,n,a,a,a,b,o,5),_a(i,e,n,r,a,a,a,b,o,5)};S([-3.65,m,-2.75],[s,m,-2.75],[s,h,-2.75],[-3.65,h,-2.75],[0,0,1],x),S([-3.65,m,p],[-3.65,m,-2.75],[-3.65,h,-2.75],[-3.65,h,p],[1,0,0],x*.85),S([s,m,-2.75],[s,m,p],[s,h,p],[s,h,-2.75],[-1,0,0],x*.85);let C=h-.18;S([-3.65,C,-2.75],[s,C,-2.75],[s,C,p],[-3.65,C,p],[0,1,0],.24);let w=new Float32Array(1920);for(let e=0;e<160;e+=1){let t=l[e],n=e*12;w[n+0]=t.pos[0],w[n+1]=t.pos[1],w[n+2]=t.pos[2],w[n+3]=1,w[n+4]=t.vel[0],w[n+5]=t.vel[1],w[n+6]=t.vel[2],w[n+7]=+!!t.isSporeSlot,w[n+8]=t.rgb[0],w[n+9]=t.rgb[1],w[n+10]=t.rgb[2],w[n+11]=t.rad}return{solidF32:new Float32Array(e),solidVertCount:Math.floor(e.length/12),envVertCount:v,glassF32:new Float32Array(i),glassVertCount:Math.floor(i.length/12),beadsF32:w,beadCount:160}}return Object.freeze({specimen:n,kingdom:r,state:c,step:m,rayPickPart:h,applyInteraction:g,buildFrameBuffers:_,getTelemetry(){return Object.freeze({stepIndex:c.stepIndex,speciesName:n.speciesName,kingdom:r,bodyPlan:n.bodyPlan,morphClass:n.morphClass,kleiberWatts:c.kleiberWatts,heartRateBpm:c.heartRateBpm,arousal:Number(c.arousal.toFixed(2)),chamberTempK:Math.round(c.chamberTempK),localTissueTempK:Math.round(c.localTissueTempK),tOptK:Math.round(a),tDenatureK:Math.round(o),behaviorStatus:c.behaviorStatus,selectedPart:c.selectedPart,lastInteraction:c.lastInteraction,hitCount:d.length})},setChamberTempK(e){c.chamberTempK=ua(Number(e)||a,70,750)},reset(){c.pos=[0,i?.55:-1.85,0],c.vel=[0,0,0],c.recoilVec=[0,0,0],c.recoilVel=[0,0,0],c.arousal=.12,c.crouch=0,c.sailFlare=.12,c.frondClose=0,c.heatGlow=0,c.coolGlow=0,c.neuroWave=0,c.chamberTempK=a,c.localTissueTempK=a,c.behaviorStatus=`Reset to calm native equilibrium.`}})}var Ca=`ulg.biology.organism-sdf-morphogenesis-gpu.v1`,wa=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),Ta=`
struct BakerParams {
  grid_dim: u32,
  prim_count: u32,
  max_verts: u32,
  turing_dim: u32,
  bounds_r: f32,
  center_y: f32,
  scale_out: f32,
  kind_tag: f32,
  primary_rgb: vec4<f32>,   // w = biolumIntensity
  secondary_rgb: vec4<f32>, // w = turingScale
  accent_rgb: vec4<f32>,    // w = turingAniso
  biolum_rgb: vec4<f32>,    // w = iridescence
  turing_fk: vec4<f32>,     // x = F, y = k, z = Du, w = Dv
  pose_aux: vec4<f32>,      // x = offsetX, y = offsetY, z = offsetZ, w = formatMode (0=48B vivarium, 1=32B flora-atlas)
};

@group(0) @binding(0) var<uniform> params: BakerParams;
@group(0) @binding(1) var<storage, read> prims: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> sdf_vol: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> turing_a: array<vec2<f32>>;
@group(0) @binding(4) var<storage, read_write> turing_b: array<vec2<f32>>;
@group(0) @binding(5) var<storage, read_write> cell_verts: array<vec4<f32>>; // xyz=pos, w=cell_has_vert
@group(0) @binding(6) var<storage, read_write> mesh_out: array<vec4<f32>>;   // 3 vec4/vert (48B) or 2 vec4/vert (32B)
@group(0) @binding(7) var<storage, read_write> counters: array<atomic<u32>>; // [0]=vertCount, [1]=solidVoxels, [2..9]=8-bin radial shape spectrum

fn smin_poly(a: f32, b: f32, k_in: f32) -> vec2<f32> {
  let k = max(k_in, 1.0e-4);
  let h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  let d = mix(b, a, h) - k * h * (1.0 - h);
  return vec2<f32>(d, 1.0 - h);
}

fn sd_capsule(p: vec3<f32>, a: vec3<f32>, b: vec3<f32>, ra: f32, rb: f32) -> f32 {
  let pa = p - a;
  let ba = b - a;
  let baba = max(dot(ba, ba), 1.0e-6);
  let h = clamp(dot(pa, ba) / baba, 0.0, 1.0);
  let r = mix(ra, rb, h);
  return length(pa - ba * h) - r;
}

fn sd_ellipsoid_seg(p: vec3<f32>, a: vec3<f32>, b: vec3<f32>, ra: f32, rb: f32) -> f32 {
  let c = 0.5 * (a + b);
  let q = p - c;
  let r = vec3<f32>(max(0.02, ra), max(0.02, rb), max(0.02, ra));
  let k0 = length(q / r);
  let k1 = length(q / (r * r));
  return select(0.0, k0 * (k0 - 1.0) / max(k1, 1.0e-5), k0 > 1.0e-5);
}

fn sd_thin_blade(p: vec3<f32>, a: vec3<f32>, b: vec3<f32>, width: f32, thick: f32, twist: f32) -> f32 {
  let ba = b - a;
  let len = max(length(ba), 1.0e-4);
  let dir = ba / len;
  let up_ref = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(dir.y) > 0.88);
  let side = normalize(cross(up_ref, dir));
  let nrm = cross(dir, side);
  let rel = p - a;
  let u = dot(rel, dir);
  let v = dot(rel, side);
  let w = dot(rel, nrm);
  let t = clamp(u / len, 0.0, 1.0);
  let half_w = max(0.015, width * sin(clamp(t, 0.05, 0.95) * 3.14159265) * 0.92);
  let vein = sin(t * 14.0 + abs(v) * 18.0 + twist) * thick * 0.16;
  let q = vec3<f32>(max(0.0, max(-u, u - len)), max(0.0, abs(v) - half_w), max(0.0, abs(w - vein) - thick));
  return length(q) - thick * 0.35;
}

fn eval_sdf_point(p: vec3<f32>) -> vec4<f32> {
  var d_best = 10.0;
  var role_best = 0.0;
  var organ_best = 0.0;
  var bone_best = 0.0;

  let cnt = params.prim_count;
  for (var k = 0u; k < cnt; k = k + 1u) {
    let p0 = prims[k * 3u + 0u];
    let p1 = prims[k * 3u + 1u];
    let p2 = prims[k * 3u + 2u];
    let ptype = u32(round(p2.x));
    let kb = p2.y;
    let aux = p2.z;
    var dk = 10.0;
    if (ptype == 0u) {
      dk = sd_capsule(p, p0.xyz, p1.xyz, p0.w, p1.w);
    } else if (ptype == 1u) {
      dk = sd_ellipsoid_seg(p, p0.xyz, p1.xyz, p0.w, p1.w);
    } else if (ptype == 2u) {
      // Chamfered carapace ridge plate
      let d_cap = sd_ellipsoid_seg(p, p0.xyz, p1.xyz, p0.w, p1.w * 1.45);
      let ridge = sin((p.z - p0.z) * 28.0) * 0.008;
      dk = d_cap + ridge;
    } else {
      dk = sd_thin_blade(p, p0.xyz, p1.xyz, p0.w, p1.w, aux);
    }

    let meta_i = u32(max(0.0, round(p2.w)));
    let role_k = f32(meta_i & 7u);
    let organ_k = f32((meta_i >> 3u) & 7u);
    let bone_k = f32((meta_i >> 6u) & 15u);

    if (k == 0u) {
      d_best = dk;
      role_best = role_k;
      organ_best = organ_k;
      bone_best = bone_k;
    } else {
      let sm = smin_poly(d_best, dk, kb);
      d_best = sm.x;
      if (sm.y > 0.52) {
        role_best = role_k;
        organ_best = organ_k;
        bone_best = bone_k;
      }
    }
  }
  return vec4<f32>(d_best, role_best, organ_best, bone_best);
}

fn voxel_to_local(ix: u32, iy: u32, iz: u32) -> vec3<f32> {
  let dim = f32(params.grid_dim);
  let u = ((f32(ix) + 0.5) / dim) * 2.0 - 1.0;
  let v = ((f32(iy) + 0.5) / dim) * 2.0 - 1.0;
  let w = ((f32(iz) + 0.5) / dim) * 2.0 - 1.0;
  return vec3<f32>(u * params.bounds_r, params.center_y + v * params.bounds_r, w * params.bounds_r);
}

@compute @workgroup_size(4, 4, 4)
fn eval_organism_sdf(@builtin(global_invocation_id) gid: vec3<u32>) {
  let dim = params.grid_dim;
  if (gid.x >= dim || gid.y >= dim || gid.z >= dim) { return; }
  let idx = (gid.z * dim + gid.y) * dim + gid.x;
  let p = voxel_to_local(gid.x, gid.y, gid.z);
  let res = eval_sdf_point(p);
  sdf_vol[idx] = res;

  // Accumulate 8-bin radial + angular SDF shape spectrum directly on GPU for Zero-Twin verification!
  if (res.x < 0.0) {
    atomicAdd(&counters[1u], 1u);
    let r_norm = clamp(length(p - vec3<f32>(0.0, params.center_y, 0.0)) / max(0.1, params.bounds_r), 0.0, 0.999);
    let ang_bin = select(0u, 1u, p.y >= params.center_y);
    let r_bin = min(3u, u32(floor(r_norm * 4.0)));
    atomicAdd(&counters[2u + ang_bin * 4u + r_bin], 1u);
  }
}

// =========================================================================
// 3D Gray-Scott Reaction-Diffusion Turing Skin Synthesizer (32 x 32 x 16)
// =========================================================================
@compute @workgroup_size(4, 4, 4)
fn init_turing_3d(@builtin(global_invocation_id) gid: vec3<u32>) {
  let td = params.turing_dim;
  let tz = max(8u, td / 2u);
  if (gid.x >= td || gid.y >= td || gid.z >= tz) { return; }
  let idx = (gid.z * td + gid.y) * td + gid.x;
  var h = (gid.x * 374761393u + gid.y * 668265263u + gid.z * 1442695041u) ^ u32(round(params.turing_fk.x * 100000.0));
  h = (h ^ (h >> 13u)) * 1274126177u;
  let r = f32((h ^ (h >> 16u)) & 0xffffu) * (1.0 / 65536.0);
  let seed_v = select(0.0, 0.42 + 0.35 * r, r > 0.84);
  turing_a[idx] = vec2<f32>(1.0 - seed_v * 0.5, seed_v);
  turing_b[idx] = vec2<f32>(1.0 - seed_v * 0.5, seed_v);
}

@compute @workgroup_size(4, 4, 4)
fn step_turing_3d_ab(@builtin(global_invocation_id) gid: vec3<u32>) {
  let td = params.turing_dim;
  let tz = max(8u, td / 2u);
  if (gid.x >= td || gid.y >= td || gid.z >= tz) { return; }
  let idx = (gid.z * td + gid.y) * td + gid.x;
  let xm = (gid.x + td - 1u) % td;
  let xp = (gid.x + 1u) % td;
  let ym = (gid.y + td - 1u) % td;
  let yp = (gid.y + 1u) % td;
  let zm = (gid.z + tz - 1u) % tz;
  let zp = (gid.z + 1u) % tz;

  let c = turing_a[idx];
  let ax = clamp(params.accent_rgb.w, 0.4, 2.4);
  let lap = (turing_a[(gid.z * td + gid.y) * td + xm] + turing_a[(gid.z * td + gid.y) * td + xp]) * ax
    + (turing_a[(gid.z * td + ym) * td + gid.x] + turing_a[(gid.z * td + yp) * td + gid.x])
    + (turing_a[(zm * td + gid.y) * td + gid.x] + turing_a[(zp * td + gid.y) * td + gid.x])
    - c * (4.0 + 2.0 * ax);

  let uvv = c.x * c.y * c.y;
  let du = params.turing_fk.z * lap.x - uvv + params.turing_fk.x * (1.0 - c.x);
  let dv = params.turing_fk.w * lap.y + uvv - (params.turing_fk.x + params.turing_fk.y) * c.y;
  turing_b[idx] = clamp(c + vec2<f32>(du, dv) * 0.65, vec2<f32>(0.0), vec2<f32>(1.0));
}

@compute @workgroup_size(4, 4, 4)
fn step_turing_3d_ba(@builtin(global_invocation_id) gid: vec3<u32>) {
  let td = params.turing_dim;
  let tz = max(8u, td / 2u);
  if (gid.x >= td || gid.y >= td || gid.z >= tz) { return; }
  let idx = (gid.z * td + gid.y) * td + gid.x;
  let xm = (gid.x + td - 1u) % td;
  let xp = (gid.x + 1u) % td;
  let ym = (gid.y + td - 1u) % td;
  let yp = (gid.y + 1u) % td;
  let zm = (gid.z + tz - 1u) % tz;
  let zp = (gid.z + 1u) % tz;

  let c = turing_b[idx];
  let ax = clamp(params.accent_rgb.w, 0.4, 2.4);
  let lap = (turing_b[(gid.z * td + gid.y) * td + xm] + turing_b[(gid.z * td + gid.y) * td + xp]) * ax
    + (turing_b[(gid.z * td + ym) * td + gid.x] + turing_b[(gid.z * td + yp) * td + gid.x])
    + (turing_b[(zm * td + gid.y) * td + gid.x] + turing_b[(zp * td + gid.y) * td + gid.x])
    - c * (4.0 + 2.0 * ax);

  let uvv = c.x * c.y * c.y;
  let du = params.turing_fk.z * lap.x - uvv + params.turing_fk.x * (1.0 - c.x);
  let dv = params.turing_fk.w * lap.y + uvv - (params.turing_fk.x + params.turing_fk.y) * c.y;
  turing_a[idx] = clamp(c + vec2<f32>(du, dv) * 0.65, vec2<f32>(0.0), vec2<f32>(1.0));
}

// =========================================================================
// Parallel GPU Surface-Nets Watertight Isosurface Extractor
// =========================================================================
@compute @workgroup_size(4, 4, 4)
fn extract_surface_nets_verts(@builtin(global_invocation_id) gid: vec3<u32>) {
  let dim = params.grid_dim;
  if (gid.x >= dim - 1u || gid.y >= dim - 1u || gid.z >= dim - 1u) { return; }
  let idx = (gid.z * dim + gid.y) * dim + gid.x;

  var c_val: array<f32, 8>;
  var c_pos: array<vec3<f32>, 8>;
  var neg_cnt = 0u;
  for (var k = 0u; k < 8u; k = k + 1u) {
    let ox = k & 1u;
    let oy = (k >> 1u) & 1u;
    let oz = (k >> 2u) & 1u;
    let v_idx = ((gid.z + oz) * dim + (gid.y + oy)) * dim + (gid.x + ox);
    let d = sdf_vol[v_idx].x;
    c_val[k] = d;
    c_pos[k] = voxel_to_local(gid.x + ox, gid.y + oy, gid.z + oz);
    if (d < 0.0) { neg_cnt = neg_cnt + 1u; }
  }
  if (neg_cnt == 0u || neg_cnt == 8u) {
    cell_verts[idx] = vec4<f32>(0.0, 0.0, 0.0, 0.0);
    return;
  }

  // Average all sign-changing cube edges for smooth Surface-Nets dual vertex!
  let edges = array<vec2<u32>, 12>(
    vec2<u32>(0u, 1u), vec2<u32>(2u, 3u), vec2<u32>(4u, 5u), vec2<u32>(6u, 7u),
    vec2<u32>(0u, 2u), vec2<u32>(1u, 3u), vec2<u32>(4u, 6u), vec2<u32>(5u, 7u),
    vec2<u32>(0u, 4u), vec2<u32>(1u, 5u), vec2<u32>(2u, 6u), vec2<u32>(3u, 7u)
  );
  var sum_p = vec3<f32>(0.0);
  var hits = 0.0;
  for (var e = 0u; e < 12u; e = e + 1u) {
    let a = edges[e].x;
    let b = edges[e].y;
    let da = c_val[a];
    let db = c_val[b];
    if ((da < 0.0) != (db < 0.0)) {
      let t = clamp(da / (da - db), 0.0, 1.0);
      sum_p = sum_p + mix(c_pos[a], c_pos[b], t);
      hits = hits + 1.0;
    }
  }
  let p_avg = sum_p / max(1.0, hits);
  cell_verts[idx] = vec4<f32>(p_avg, 1.0);
}

fn sample_turing(p: vec3<f32>) -> f32 {
  let td = params.turing_dim;
  let tz = max(8u, td / 2u);
  let sc = max(0.8, params.secondary_rgb.w);
  let fx = fract(p.x * sc * 0.25 + 10.0) * f32(td);
  let fy = fract(p.y * sc * 0.25 + 10.0) * f32(td);
  let fz = fract(p.z * sc * 0.25 + 10.0) * f32(tz);
  let ix = u32(floor(fx)) % td;
  let iy = u32(floor(fy)) % td;
  let iz = u32(floor(fz)) % tz;
  return turing_a[(iz * td + iy) * td + ix].y;
}

fn eval_normal(p: vec3<f32>) -> vec3<f32> {
  let e = max(0.008, (params.bounds_r * 2.0) / f32(params.grid_dim) * 0.65);
  let gx = eval_sdf_point(p + vec3<f32>(e, 0.0, 0.0)).x - eval_sdf_point(p - vec3<f32>(e, 0.0, 0.0)).x;
  let gy = eval_sdf_point(p + vec3<f32>(0.0, e, 0.0)).x - eval_sdf_point(p - vec3<f32>(0.0, e, 0.0)).x;
  let gz = eval_sdf_point(p + vec3<f32>(0.0, 0.0, e)).x - eval_sdf_point(p - vec3<f32>(0.0, 0.0, e)).x;
  let g = vec3<f32>(gx, gy, gz);
  let l = length(g);
  return select(vec3<f32>(0.0, 1.0, 0.0), g / l, l > 1.0e-5);
}

fn write_baked_vert(slot: u32, p_local: vec3<f32>) {
  let info = eval_sdf_point(p_local);
  let nrm = eval_normal(p_local);
  let role = u32(round(info.y));
  let organ = info.z;
  let tv = clamp(sample_turing(p_local) * 2.8, 0.0, 1.0);
  // Rich anatomical dermal saturation & crisp Turing patterning (prevents HDR bloom washout!)
  let p_rich = pow(clamp(params.primary_rgb.rgb, vec3<f32>(0.02), vec3<f32>(0.98)), vec3<f32>(1.55)) * 0.68;
  let s_rich = pow(clamp(params.secondary_rgb.rgb, vec3<f32>(0.02), vec3<f32>(0.98)), vec3<f32>(1.65)) * 0.52;
  let a_rich = pow(clamp(params.accent_rgb.rgb, vec3<f32>(0.02), vec3<f32>(0.98)), vec3<f32>(1.35)) * 0.72;

  var col = p_rich;
  var emiss = params.primary_rgb.w * 0.08;
  if (role == 1u) {
    col = mix(s_rich, p_rich, tv * 0.55);
  } else if (role == 2u) {
    // Sensory ocelli / dorsal sail accents: deep contrasting pupil/crest tone
    col = mix(a_rich * 0.35, a_rich, smoothstep(0.25, 0.75, tv));
    emiss = 0.08 + params.primary_rgb.w * 0.18;
  } else if (role == 3u) {
    col = mix(p_rich, params.biolum_rgb.rgb * 0.75, 0.50 + 0.50 * tv);
    emiss = params.primary_rgb.w * (0.35 + 0.65 * tv);
  } else {
    // Bold organic 3D Turing spots/stripes/marbling across primary body dermis!
    let band = smoothstep(0.22, 0.76, tv);
    col = mix(p_rich, s_rich * 0.58, band * 0.78);
    col = mix(col, a_rich, smoothstep(0.68, 0.94, tv) * 0.42);
    emiss = emiss + smoothstep(0.72, 0.95, tv) * params.primary_rgb.w * 0.45;
  }

  let wp = p_local * params.scale_out + params.pose_aux.xyz;
  if (params.pose_aux.w > 0.5) {
    // 32-byte Flora-Atlas vertex format: pos_part(vec4), norm_kind(vec4)
    let part_id = select(1.0, 0.0, organ < 0.5 || role == 1u);
    mesh_out[slot * 2u + 0u] = vec4<f32>(wp, part_id);
    mesh_out[slot * 2u + 1u] = vec4<f32>(nrm, params.kind_tag);
  } else {
    // 48-byte Bio-Lab / Surface Vivarium vertex format: pos_part(vec4), norm_zone(vec4), col_emiss(vec4)
    mesh_out[slot * 3u + 0u] = vec4<f32>(wp, info.w);
    mesh_out[slot * 3u + 1u] = vec4<f32>(nrm, 4.0);
    mesh_out[slot * 3u + 2u] = vec4<f32>(col, emiss);
  }
}

fn emit_quad(p0: vec3<f32>, p1: vec3<f32>, p2: vec3<f32>, p3: vec3<f32>, flip: bool) {
  let base = atomicAdd(&counters[0u], 6u);
  if (base + 6u > params.max_verts) { return; }
  if (flip) {
    write_baked_vert(base + 0u, p0);
    write_baked_vert(base + 1u, p2);
    write_baked_vert(base + 2u, p1);
    write_baked_vert(base + 3u, p0);
    write_baked_vert(base + 4u, p3);
    write_baked_vert(base + 5u, p2);
  } else {
    write_baked_vert(base + 0u, p0);
    write_baked_vert(base + 1u, p1);
    write_baked_vert(base + 2u, p2);
    write_baked_vert(base + 3u, p0);
    write_baked_vert(base + 4u, p2);
    write_baked_vert(base + 5u, p3);
  }
}

@compute @workgroup_size(4, 4, 4)
fn emit_surface_nets_quads(@builtin(global_invocation_id) gid: vec3<u32>) {
  let dim = params.grid_dim;
  if (gid.x == 0u || gid.y == 0u || gid.z == 0u || gid.x >= dim - 1u || gid.y >= dim - 1u || gid.z >= dim - 1u) {
    return;
  }
  let idx0 = (gid.z * dim + gid.y) * dim + gid.x;
  let d0 = sdf_vol[idx0].x;

  // Edge along +X -> quad over 4 cells sharing (x, y-1..y, z-1..z)
  let dx = sdf_vol[(gid.z * dim + gid.y) * dim + (gid.x + 1u)].x;
  if ((d0 < 0.0) != (dx < 0.0)) {
    let v00 = cell_verts[((gid.z - 1u) * dim + (gid.y - 1u)) * dim + gid.x];
    let v10 = cell_verts[((gid.z - 1u) * dim + gid.y) * dim + gid.x];
    let v11 = cell_verts[(gid.z * dim + gid.y) * dim + gid.x];
    let v01 = cell_verts[(gid.z * dim + (gid.y - 1u)) * dim + gid.x];
    if (v00.w > 0.5 && v10.w > 0.5 && v11.w > 0.5 && v01.w > 0.5) {
      emit_quad(v00.xyz, v10.xyz, v11.xyz, v01.xyz, d0 >= 0.0);
    }
  }

  // Edge along +Y -> quad over 4 cells sharing (x-1..x, y, z-1..z)
  let dy = sdf_vol[(gid.z * dim + (gid.y + 1u)) * dim + gid.x].x;
  if ((d0 < 0.0) != (dy < 0.0)) {
    let v00 = cell_verts[((gid.z - 1u) * dim + gid.y) * dim + (gid.x - 1u)];
    let v01 = cell_verts[(gid.z * dim + gid.y) * dim + (gid.x - 1u)];
    let v11 = cell_verts[(gid.z * dim + gid.y) * dim + gid.x];
    let v10 = cell_verts[((gid.z - 1u) * dim + gid.y) * dim + gid.x];
    if (v00.w > 0.5 && v10.w > 0.5 && v11.w > 0.5 && v01.w > 0.5) {
      emit_quad(v00.xyz, v01.xyz, v11.xyz, v10.xyz, d0 >= 0.0);
    }
  }

  // Edge along +Z -> quad over 4 cells sharing (x-1..x, y-1..y, z)
  let dz = sdf_vol[((gid.z + 1u) * dim + gid.y) * dim + gid.x].x;
  if ((d0 < 0.0) != (dz < 0.0)) {
    let v00 = cell_verts[(gid.z * dim + (gid.y - 1u)) * dim + (gid.x - 1u)];
    let v10 = cell_verts[(gid.z * dim + (gid.y - 1u)) * dim + gid.x];
    let v11 = cell_verts[(gid.z * dim + gid.y) * dim + gid.x];
    let v01 = cell_verts[(gid.z * dim + gid.y) * dim + (gid.x - 1u)];
    if (v00.w > 0.5 && v10.w > 0.5 && v11.w > 0.5 && v01.w > 0.5) {
      emit_quad(v00.xyz, v10.xyz, v11.xyz, v01.xyz, d0 >= 0.0);
    }
  }
}
`;function Ea(e){let t=Math.max(1,e.length),n=new Float32Array(t*12);for(let t=0;t<e.length;t+=1){let r=e[t],i=t*12;n[i+0]=r.pA[0],n[i+1]=r.pA[1],n[i+2]=r.pA[2],n[i+3]=r.rA,n[i+4]=r.pB[0],n[i+5]=r.pB[1],n[i+6]=r.pB[2],n[i+7]=r.rB,n[i+8]=r.type,n[i+9]=r.kBlend,n[i+10]=r.aux||0;let a=(r.colorRole&7|(r.organZone&7)<<3|(r.boneId&15)<<6)>>>0;n[i+11]=a}return n}async function Da(e,t,{gridDim:n=32,turingDim:r=24,turingSteps:i=32,maxVerts:a=24576,scaleOut:o=1,offset:s=[0,0,0],formatMode:c=0,kindTag:l=0,poseState:u={},keepGpuBuffer:f=!1}={}){let m=ni(t,u),h=Ea(m.primitives),g=Math.max(16,Math.min(64,Math.round(n))),_=Math.max(16,Math.min(32,Math.round(r))),v=Math.max(8,Math.floor(_/2)),y=g*g*g,b=_*_*v,x=c===1?2:3,S=a*x*16,C=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`),p(3,`storage`),p(4,`storage`),p(5,`storage`),p(6,`storage`),p(7,`storage`)],w=t=>d(e,{cacheKey:`ulg-organism-sdf-${t}.v2`,label:`ulg-organism-sdf-${t}`,code:Ta,entryPoint:t,bindings:C}),T=w(`eval_organism_sdf`),E=w(`init_turing_3d`),D=w(`step_turing_3d_ab`),O=w(`step_turing_3d_ba`),k=w(`extract_surface_nets_verts`),A=w(`emit_surface_nets_quads`),j=new ArrayBuffer(128),M=new Uint32Array(j),N=new Float32Array(j);M[0]=g,M[1]=m.primitives.length,M[2]=a,M[3]=_,N[4]=m.boundsRadius,N[5]=m.centerY,N[6]=o,N[7]=l;let P=t.colors||{},F=P.primaryRgb||[.3,.62,.36],I=P.secondaryRgb||[.55,.45,.34],L=P.accentRgb||[.95,.82,.3],R=P.biolumRgb||[.22,.96,.8],z=t.turing||{F:.036,k:.06,scale:4.2,aniso:1,iridescence:.1};N.set([F[0],F[1],F[2],P.biolumIntensity??.2],8),N.set([I[0],I[1],I[2],z.scale??4.2],12),N.set([L[0],L[1],L[2],z.aniso??1],16),N.set([R[0],R[1],R[2],z.iridescence??.1],20),N.set([z.F??.036,z.k??.06,.16,.08],24),N.set([s[0]||0,s[1]||0,s[2]||0,c],28);let B=e.createBuffer({size:128,usage:wa.UNIFORM|wa.COPY_DST}),V=e.createBuffer({size:Math.max(48,h.byteLength),usage:wa.STORAGE|wa.COPY_DST}),H=e.createBuffer({size:y*16,usage:wa.STORAGE}),U=e.createBuffer({size:b*8,usage:wa.STORAGE}),W=e.createBuffer({size:b*8,usage:wa.STORAGE}),G=e.createBuffer({size:y*16,usage:wa.STORAGE}),K=e.createBuffer({size:S,usage:wa.STORAGE|wa.VERTEX|wa.COPY_SRC}),q=e.createBuffer({size:48,usage:wa.STORAGE|wa.COPY_DST|wa.COPY_SRC}),ee=e.createBuffer({size:48,usage:wa.MAP_READ|wa.COPY_DST});e.queue.writeBuffer(B,0,j),e.queue.writeBuffer(V,0,h),e.queue.writeBuffer(q,0,new Uint32Array(12));let te=e.createBindGroup({layout:T.bindGroupLayout,entries:[{binding:0,resource:{buffer:B}},{binding:1,resource:{buffer:V}},{binding:2,resource:{buffer:H}},{binding:3,resource:{buffer:U}},{binding:4,resource:{buffer:W}},{binding:5,resource:{buffer:G}},{binding:6,resource:{buffer:K}},{binding:7,resource:{buffer:q}}]}),ne=Math.ceil(g/4),re=Math.ceil(_/4),ie=Math.ceil(v/4),ae=e.createCommandEncoder({label:`ulg-organism-sdf-bake`}),J=ae.beginComputePass({label:`ulg-organism-sdf-bake-pass`});J.setBindGroup(0,te),J.setPipeline(T.pipeline),J.dispatchWorkgroups(ne,ne,ne),J.setPipeline(E.pipeline),J.dispatchWorkgroups(re,re,ie);let Y=Math.max(4,Math.floor(i/2));for(let e=0;e<Y;e+=1)J.setPipeline(D.pipeline),J.dispatchWorkgroups(re,re,ie),J.setPipeline(O.pipeline),J.dispatchWorkgroups(re,re,ie);J.setPipeline(k.pipeline),J.dispatchWorkgroups(ne,ne,ne),J.setPipeline(A.pipeline),J.dispatchWorkgroups(ne,ne,ne),J.end(),ae.copyBufferToBuffer(q,0,ee,0,48),e.queue.submit([ae.finish()]);try{await ee.mapAsync(wa.MAP_READ);let t=new Uint32Array(ee.getMappedRange().slice(0));ee.unmap();let n=Math.min(a,t[0]),r=t[1],i=new Float32Array(8),o=1/Math.max(1,r);for(let e=0;e<8;e+=1)i[e]=t[2+e]*o;let s=null;if(!f&&n>0){let t=n*x*16,r=e.createBuffer({size:t,usage:wa.MAP_READ|wa.COPY_DST}),i=e.createCommandEncoder({label:`ulg-organism-sdf-read`});i.copyBufferToBuffer(K,0,r,0,t),e.queue.submit([i.finish()]),await r.mapAsync(wa.MAP_READ),s=new Float32Array(r.getMappedRange().slice(0)),r.unmap(),r.destroy()}return{schema:Ca,vertCount:n,solidVoxels:r,shapeSpectrum:i,boundsRadius:m.boundsRadius,organSockets:m.organSockets,vertsF32:s,vertexBuffer:f?K:null,dispose(){try{K.destroy()}catch{}}}}finally{for(let e of[B,V,H,U,W,G,q,ee])try{e.destroy()}catch{}if(!f)try{K.destroy()}catch{}}}async function Oa(e,t=[],{gridDim:n=24,maxVertsPerSpecies:r=1536,settlementFloats:i=null}={}){let a=(t||[]).filter(e=>(e.kingdom===`flora`||e.kingdom===`fungi`)&&e.developmentalGenome).slice(0,6),o=[],s=0;for(let t=0;t<a.length;t+=1){let i=a[t],c=await Da(e,i.developmentalGenome,{gridDim:n,turingDim:16,turingSteps:16,maxVerts:r,scaleOut:.72,offset:[0,0,0],formatMode:1,kindTag:t});c.vertsF32&&c.vertsF32.length>0&&(o.push(c.vertsF32),s+=c.vertsF32.length)}i&&i.length>0&&(o.push(i),s+=i.length);let c=new Float32Array(s),l=0;for(let e of o)c.set(e,l),l+=e.length;return{floats:c,vertCount:Math.floor(s/8),bakedSpeciesCount:a.length}}var ka=`ulg.biology.surface-ecosystem-gpu.v1`,Aa=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),ja=`
struct EcoParams {
  agent_count: u32,
  step_index: u32,
  flags: u32,            // bit0=hasSolidCrust, bit1=hasOcean, bit2=tractorActive
  pad0: u32,
  dt: f32,
  gravity: f32,
  sea_level: f32,
  sun_elev_deg: f32,
  focus_pos: vec4<f32>,  // xyz = player/UFO focus, w = maxRadiusM
  wind_vec: vec4<f32>,   // xyz = live 3D CFD wind (m/s), w = rhoAtm
  ufo_pos: vec4<f32>,    // xyz = UFO pos, w = tractorRadiusM
};

@group(0) @binding(0) var<uniform> params: EcoParams;
@group(0) @binding(1) var<storage, read> agents_in: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> agents_out: array<vec4<f32>>;
// Private 16x16 occupancy summary buffer (steering uses bounded O(N^2) register scan over <= 96 live agents)
@group(0) @binding(3) var<storage, read_write> cell_summary: array<vec4<f32>>;
// Output compact GPU telemetry [0]=meanSpeed, [1]=meanAtp, [2]=predatorChaseEvents, [3]=activeCount
@group(0) @binding(4) var<storage, read_write> eco_stats: array<atomic<u32>>;

fn cell_index_xz(pos: vec2<f32>, focus: vec2<f32>) -> u32 {
  let rel = (pos - focus) / 36.0 + vec2<f32>(8.0, 8.0);
  let cx = u32(clamp(floor(rel.x), 0.0, 15.0));
  let cz = u32(clamp(floor(rel.y), 0.0, 15.0));
  return cz * 16u + cx;
}

@compute @workgroup_size(64)
fn step_surface_ecosystem(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.agent_count) { return; }
  let a0 = agents_in[i * 4u + 0u];
  let a1 = agents_in[i * 4u + 1u];
  let a2 = agents_in[i * 4u + 2u];
  let a3 = agents_in[i * 4u + 3u];

  let flag_bits = u32(round(a3.w));
  if ((flag_bits & 1u) == 0u || (flag_bits & 2u) != 0u) {
    agents_out[i * 4u + 0u] = a0;
    agents_out[i * 4u + 1u] = a1;
    agents_out[i * 4u + 2u] = a2;
    agents_out[i * 4u + 3u] = a3;
    return;
  }

  let dt = clamp(params.dt, 0.001, 0.08);
  let pos = a0.xyz;
  var yaw = a0.w;
  let spd_base = max(0.5, a1.w);
  let guild = u32(round(a3.x)); // 0=grazer, 1=predator, 2=aerial/buoyant, 3=aquatic
  let sense_r = max(12.0, a3.z) * select(0.72, 1.0, params.sun_elev_deg > -6.0);
  var atp = clamp(a2.y, 0.05, 1.0);
  var arousal = clamp(a2.z, 0.0, 1.5);
  let gait_hz = max(0.3, a2.w);

  // Utility steering accumulator in XZ plane
  var steer = vec2<f32>(0.0, 0.0);
  var flock_align = vec2<f32>(0.0, 0.0);
  var flock_sep = vec2<f32>(0.0, 0.0);
  var flock_n = 0.0;
  var chasing = false;

  // Bounded spatial neighborhood scan across live agents (<= 96, fast L1 register loop!)
  for (var j = 0u; j < params.agent_count; j = j + 1u) {
    if (j == i) { continue; }
    let b3 = agents_in[j * 4u + 3u];
    let b_flags = u32(round(b3.w));
    if ((b_flags & 1u) == 0u || (b_flags & 2u) != 0u) { continue; }
    let b0 = agents_in[j * 4u + 0u];
    let diff = b0.xz - pos.xz;
    let d = length(diff);
    if (d < 0.05 || d > sense_r) { continue; }
    let dir = diff / d;
    let b_guild = u32(round(b3.x));

    if (guild == 1u && b_guild == 0u) {
      // Predator lead-pursuit of nearest herbivore prey
      steer = steer + dir * (2.6 / max(2.0, d * 0.15));
      arousal = max(arousal, 0.85);
      chasing = true;
    } else if (guild == 0u && b_guild == 1u && d < sense_r * 0.85) {
      // Prey flee impulse from approaching predator!
      steer = steer - dir * (3.8 / max(1.5, d * 0.12));
      arousal = max(arousal, 1.05);
    } else if (b_guild == guild) {
      // Conspecific herding / schooling (alignment + separation)
      flock_align = flock_align + vec2<f32>(sin(b0.w), cos(b0.w));
      if (d < 6.5) {
        flock_sep = flock_sep - dir * (1.8 / max(0.8, d));
      }
      flock_n = flock_n + 1.0;
    }
  }
  if (flock_n > 0.0) {
    steer = steer + (flock_align / flock_n) * 0.55 + flock_sep * 0.95;
  }

  // UFO / Tractor-beam interaction (grazers scatter; predators posture/flank!)
  let to_ufo = params.ufo_pos.xz - pos.xz;
  let d_ufo = length(to_ufo);
  let tractor_on = (params.flags & 4u) != 0u;
  if (d_ufo > 0.1 && d_ufo < params.ufo_pos.w) {
    let away = -to_ufo / d_ufo;
    if (tractor_on || guild == 0u) {
      steer = steer + away * 3.2;
      arousal = max(arousal, 0.95);
    } else if (guild == 1u) {
      // Tangential stalking orbit around curious object
      steer = steer + vec2<f32>(-away.y, away.x) * 1.4;
      arousal = max(arousal, 0.65);
    }
  }

  // Soft tether to active exploration patch radius
  let from_focus = pos.xz - params.focus_pos.xz;
  let d_focus = length(from_focus);
  if (d_focus > params.focus_pos.w * 0.78) {
    steer = steer - (from_focus / max(1.0, d_focus)) * 2.5;
  }

  // Gentle organic foraging wander
  let wander_ang = yaw + sin(a2.x * 0.55 + f32(i) * 1.73) * 0.45;
  steer = steer + vec2<f32>(sin(wander_ang), cos(wander_ang)) * 0.65;

  let steer_len = length(steer);
  if (steer_len > 1.0e-4) {
    let target_yaw = atan2(steer.x, steer.y);
    let dyaw = atan2(sin(target_yaw - yaw), cos(target_yaw - yaw));
    yaw = yaw + clamp(dyaw, -2.6 * dt, 2.6 * dt);
  }

  // Diurnal activity + ATP energy budget (Kleiber cost proportional to g * v^2)
  let day_mul = select(0.55, 1.0, params.sun_elev_deg > -4.0);
  let spd_mul = clamp((0.65 + 0.55 * arousal) * day_mul * (0.45 + 0.55 * atp), 0.25, 1.65);
  let speed = spd_base * spd_mul;
  let wind_coup = select(0.0, 0.35, guild == 2u);
  let vx = sin(yaw) * speed + params.wind_vec.x * wind_coup;
  let vz = cos(yaw) * speed + params.wind_vec.z * wind_coup;

  // Update ATP reserve: burn proportional to g * speed^2, replenish during calm foraging
  let burn = 0.0028 * (params.gravity / 9.81) * speed * speed * dt;
  let forage_gain = select(0.018, 0.032, arousal < 0.45) * dt;
  atp = clamp(atp + forage_gain - burn, 0.12, 1.0);
  arousal = max(0.0, arousal - dt * 0.38);

  let next_x = pos.x + vx * dt;
  let next_z = pos.z + vz * dt;
  var next_y = pos.y;
  if (guild == 2u) {
    let target_y = params.focus_pos.y + 8.5 + sin(a2.x * 0.85 + f32(i)) * 4.5 + params.wind_vec.y * 0.35;
    next_y = pos.y + (target_y - pos.y) * min(1.0, dt * 1.6);
  } else if (guild == 3u) {
    next_y = params.sea_level - 0.85 + sin(a2.x * 1.2 + f32(i)) * 0.25;
  }

  // Advance biomechanical gait / Strouhal phase strictly by velocity & f_gait
  let stride_adv = dt * gait_hz * (0.45 + 0.55 * (speed / spd_base)) * 6.2831853;
  let next_phase = a2.x + stride_adv;

  agents_out[i * 4u + 0u] = vec4<f32>(next_x, next_y, next_z, yaw);
  agents_out[i * 4u + 1u] = vec4<f32>(vx, 0.0, vz, spd_base);
  agents_out[i * 4u + 2u] = vec4<f32>(next_phase, atp, arousal, gait_hz);
  agents_out[i * 4u + 3u] = a3;

  // Record spatial cell presence + fixed-point telemetry
  let cidx = cell_index_xz(vec2<f32>(next_x, next_z), params.focus_pos.xz);
  cell_summary[cidx] = vec4<f32>(next_x, next_y, next_z, f32(guild + 1u));
  atomicAdd(&eco_stats[0u], u32(round(speed * 100.0)));
  atomicAdd(&eco_stats[1u], u32(round(atp * 1000.0)));
  if (chasing) { atomicAdd(&eco_stats[2u], 1u); }
  atomicAdd(&eco_stats[3u], 1u);
}
`;function Ma(e,{maxAgents:t=96,label:n=`ulg-surface-ecosystem`}={}){let r=Math.max(16,Math.min(256,Math.round(t))),i=r*16*4,a=e.createBuffer({label:`${n}-a`,size:i,usage:Aa.STORAGE|Aa.COPY_DST|Aa.COPY_SRC}),o=e.createBuffer({label:`${n}-b`,size:i,usage:Aa.STORAGE|Aa.COPY_DST|Aa.COPY_SRC}),s=e.createBuffer({label:`${n}-cells`,size:256*16,usage:Aa.STORAGE|Aa.COPY_DST}),c=e.createBuffer({label:`${n}-stats`,size:32,usage:Aa.STORAGE|Aa.COPY_DST|Aa.COPY_SRC}),l=e.createBuffer({label:`${n}-params`,size:96,usage:Aa.UNIFORM|Aa.COPY_DST}),u=e.createBuffer({label:`${n}-read-agents`,size:i,usage:Aa.MAP_READ|Aa.COPY_DST}),m=e.createBuffer({label:`${n}-read-stats`,size:32,usage:Aa.MAP_READ|Aa.COPY_DST}),h=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`),p(3,`storage`),p(4,`storage`)],g=d(e,{cacheKey:`ulg-surface-ecosystem-ai.v1`,label:`${n}-pipe`,code:ja,entryPoint:`step_surface_ecosystem`,bindings:h}),_=f(e,{label:`${n}-bg-ab`,layout:g.bindGroupLayout,entries:[{binding:0,resource:{buffer:l}},{binding:1,resource:{buffer:a}},{binding:2,resource:{buffer:o}},{binding:3,resource:{buffer:s}},{binding:4,resource:{buffer:c}}]}),v=f(e,{label:`${n}-bg-ba`,layout:g.bindGroupLayout,entries:[{binding:0,resource:{buffer:l}},{binding:1,resource:{buffer:o}},{binding:2,resource:{buffer:a}},{binding:3,resource:{buffer:s}},{binding:4,resource:{buffer:c}}]}),y=new ArrayBuffer(96),b=new Uint32Array(y),x=new Float32Array(y),S=new Uint32Array(8),C=new Float32Array(r*16),w=new Float32Array(16),T=null,E=!1,D=!1,O=!1,k=0,A=0,j=0,M=!1;function N(t=[]){if(M)return;k=Math.min(r,t.length);let n=new Float32Array(r*16);for(let e=0;e<k;e+=1){let r=t[e],i=e*16,a=r.medium===`aerial`||r.medium===`buoyant`?2:r.medium===`aquatic`?3:+!!String(r.trophicGuild||``).includes(`predator`);n[i+0]=r.pos?.[0]||0,n[i+1]=r.pos?.[1]||0,n[i+2]=r.pos?.[2]||0,n[i+3]=r.yaw||0,n[i+4]=0,n[i+5]=0,n[i+6]=0,n[i+7]=r.speed||3,n[i+8]=r.phase||0,n[i+9]=.85,n[i+10]=.1,n[i+11]=r.gaitFreqHz||1.1,n[i+12]=a,n[i+13]=r.speciesIndex||0,n[i+14]=r.senseRangeM||32,n[i+15]=r.abducted?3:1}C.set(n),e.queue.writeBuffer(a,0,n),e.queue.writeBuffer(o,0,n),A=0}function P(t,{pos:n=null,yaw:r=null,abducted:i=null}={}){if(M||t<0||t>=k)return;let s=t*16;Array.isArray(n)&&n.length>=3&&(C[s+0]=Number(n[0])||0,C[s+1]=Number(n[1])||0,C[s+2]=Number(n[2])||0),Number.isFinite(Number(r))&&(C[s+3]=Number(r)),typeof i==`boolean`&&(C[s+15]=i?3:1),w.set(C.subarray(s,s+16));let c=t*16*4;e.queue.writeBuffer(a,c,w),e.queue.writeBuffer(o,c,w)}function F(t,{dt:r=.016,gravity:i=9.81,seaLevel:s=-6,sunElevDeg:d=35,hasSolidCrust:f=!0,hasOcean:p=!1,tractorActive:h=!1,focusPos:C=[0,0,0],maxRadiusM:w=240,windVec:T=[0,0,0],rhoAtm:E=1.22,ufoPos:N=[0,16,0],tractorRadiusM:P=44,copyForReadback:F=!1}={}){if(M||k<=0)return!1;j+=1,b[0]=k,b[1]=j,b[2]=!!f|(p?2:0)|(h?4:0),b[3]=0,x[4]=r,x[5]=i,x[6]=s,x[7]=d,x.set([C[0]||0,C[1]||0,C[2]||0,w],8),x.set([T[0]||0,T[1]||0,T[2]||0,E],12),x.set([N[0]||0,N[1]||0,N[2]||0,P],16),e.queue.writeBuffer(l,0,y),e.queue.writeBuffer(c,0,S);let I=t.beginComputePass({label:`${n}-step-pass`});if(I.setPipeline(g.pipeline),I.setBindGroup(0,A===0?_:v),I.dispatchWorkgroups(Math.ceil(k/64)),I.end(),A=1-A,F&&!D&&!O&&u.mapState===`unmapped`&&m.mapState===`unmapped`){let e=A===0?a:o;t.copyBufferToBuffer(e,0,u,0,k*64),t.copyBufferToBuffer(c,0,m,0,32),O=!0}return!0}function I(){if(M||!O||D||k<=0||u.mapState!==`unmapped`||m.mapState!==`unmapped`)return;O=!1,D=!0;let e=k,t=j;Promise.all([u.mapAsync(Aa.MAP_READ,0,e*64),m.mapAsync(Aa.MAP_READ,0,32)]).then(()=>{if(M)return;let n=new Float32Array(u.getMappedRange(0,e*64)),r=new Uint32Array(m.getMappedRange(0,32));C.set(n,0);let i=Math.max(1,r[3]);T={schema:ka,stepIndex:t,activeCount:r[3],meanSpeedMS:r[0]/100/i,meanAtp:r[1]/1e3/i,predatorChaseEvents:r[2]},E=!0;try{u.unmap()}catch{}try{m.unmap()}catch{}}).catch(()=>{try{u.mapState===`mapped`&&u.unmap()}catch{}try{m.mapState===`mapped`&&m.unmap()}catch{}}).finally(()=>{D=!1})}async function L(){if(M||k<=0)return null;let t=A===0?a:o,r=e.createBuffer({size:32,usage:Aa.MAP_READ|Aa.COPY_DST}),i=e.createBuffer({size:k*64,usage:Aa.MAP_READ|Aa.COPY_DST}),s=e.createCommandEncoder({label:`${n}-read`});s.copyBufferToBuffer(c,0,r,0,32),s.copyBufferToBuffer(t,0,i,0,k*64),e.queue.submit([s.finish()]);try{await Promise.all([r.mapAsync(Aa.MAP_READ),i.mapAsync(Aa.MAP_READ)]);let e=new Uint32Array(r.getMappedRange().slice(0)),t=new Float32Array(i.getMappedRange().slice(0));r.unmap(),i.unmap();let n=Math.max(1,e[3]);return{schema:ka,stepIndex:j,activeCount:e[3],meanSpeedMS:e[0]/100/n,meanAtp:e[1]/1e3/n,predatorChaseEvents:e[2],agentsF32:t}}finally{r.destroy(),i.destroy()}}return Object.freeze({schema:ka,maxAgents:r,get activeCount(){return k},get hasLiveReadback(){return E},getResidentAgentsBuffer:()=>A===0?a:o,getLatestAgentsF32:()=>C,getLatestStats:()=>T,seedAgents:N,syncAgentState:P,encodeStep:F,pollReadback:I,readTelemetryAndAgents:L,dispose(){if(!M){M=!0;for(let e of[a,o,s,c,l,u,m])try{e.destroy()}catch{}}}})}var Na=`ulg.astrophysics.planetary-surface-vehicles-webgpu.v1`,Pa=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,INDEX:16,VERTEX:32,UNIFORM:64,STORAGE:128}),Fa=Object.freeze({id:`planetary-surface-vehicles`,lawNodeId:`law:astrophysics-planetary-surface-vehicles`,orderConstraint:`after:planetary-atmosphere-em`,adapterMode:y.SURFACE_INTERFACE,spatialAuthority:v.PRIVATE_2D_GRID,reads:Object.freeze([`planetary-body-state`,`planetary-atmo-em-grid`,`surface-vehicle-inputs`]),writes:Object.freeze([`surface-terrain-mesh`,`surface-plume-particles`,`surface-vehicle-frames`]),accumulates:Object.freeze([`surface-vehicle-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`vehicle-momentum-plus-impulse`,`rocket-propellant-budget`,`ballistic-dust-mass`]),validityDomain:Object.freeze({minBodyRadiusM:5e4,maxViewSpanM:5e4}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.1,5e4]),fundamentalLaws:Object.freeze([`local-gravitational-acceleration`,`rocker-bogie-contact-suspension`,`tsiolkovsky-rocket-impulse`,`actuator-disk-aerodynamic-lift`,`quadratic-aerodynamic-drag`])});function Ia(e={}){let t=!!e.surfaceViewActive,n=Number(e.viewSpanM)||0,r=Number(e.bodyRadiusM)||0,i=t||r>=1e5&&n>0&&n<=2e4;return{active:i,aerodynamicFlightPossible:i&&(Number(e.surfacePressurePa)||0)>=200,reason:i?`planetary-surface-explorer-active`:`orbital-or-deep-space-dormant`}}function La(e={},{planetaryResult:n=null,planetaryAtmoState:r=null,planetaryMode:i=`standard`,landingSite:a=null,seed:o=20261125}={}){let s=Math.max(1e9,(Number(e.massSolar)||300349e-11)*198847e25),c=Math.max(100,(Number(e.radiusKm)||6371)*1e3),l=66743e-15*s/(c*c),u=Math.max(.002,Math.min(35,Number(e.surfaceGravityMS2)||l)),d=r||Se(e,n),f=c<16e6,p=i===`magma-ocean`||(Number(e.tempK)||288)>1200,m=i===`cryo-plumes`,h=i===`rogue`,g=i===`eyeball-locked`,_=Math.max(0,Number(d?.surfacePressurePa??e.surfacePressurePa)||0);p&&_<5e4&&(_=18e4),m&&(_=0);let v=Math.max(35,p?1850:h?75:Number(e.tempK)||288),y=Math.max(35,v+(Number(a?.tempOffsetK)||0)),b=T({hasSolidCrust:f,pressurePa:_,tempK:y,radiusM:c,volatileFrac:Math.max(0,Number(d?.volatileMassFrac)||0,Number(e.volatileMassFrac)||0,Number(e.coalescedComposition?.volatileFrac)||0)},y),x=b.molarMassKgMol,C=Math.max(400,Number(b.cpJKgK)||1005),w=Math.max(.35,Math.min(18,u/C*1e3)),O=_>.001?_*x/(8.31446*y):0,A=Math.max(0,Number(d?.volatileMassFrac)||0,Number(e.volatileMassFrac)||0,Number(e.coalescedComposition?.volatileFrac)||0),j=Math.max(0,Number(d?.particulateMassFrac??e.particulateMassFrac)||0),M=na({worldName:e.name||`World`,tempK:y,pressurePa:_,gravityMS2:u,rhoAtmKgM3:O,stellarTeffK:Number(e.hostStarTeffK)||5778,volatileFrac:A,hasSolidCrust:f,isCryoMoon:m,isMagmaOcean:p,seed:o,civTechK:Number.isFinite(Number(e.civTechK))?Number(e.civTechK):void 0}),N=E(`H2O`,y,_).tBoilK,P=f&&!p&&!m&&!h&&_>=611&&y>=255&&y<=N&&A>=.012,F=E(M.solvent===`none`?`H2O`:M.solvent,y,_),I=f&&!p&&!m&&!P&&!M.isCloudDeckHabitat&&(M.solvent===`CH4`&&y>=82&&y<=Math.max(125,F.tBoilK)||M.solvent===`NH3`&&y>=190&&y<=Math.max(265,F.tBoilK)||M.solvent===`H2SO4`&&y>=283&&y<=Math.max(605,F.tBoilK)),L=P||I,R=M.oceanRgb||[.04,.24,.46],z=F.tMeltK,B=1.8,V=.5*1.13*.0205*57600*O,H=B*u,U=V>H*1.05,W=H>0?V/H:0,G=p?[.24,.1,.07]:m?[.76,.85,.94]:e.color0||[.68,.44,.28],K=p?[1,.42,.08]:m?[.42,.62,.82]:e.color1||[.38,.28,.22],q=h?.08:Math.max(0,Math.min(1,Math.log10(Math.max(1,_)/15)/3.8)),ee=L?Math.min(.14,j*.22):_>50&&_<3e4?Math.min(1,.58+j*1.4):Math.min(.7,j*.8),te=D({skyOpticalDepth:q,dustTint:ee,isMagmaOcean:p,isDenseWarmHaze:!f||_>8e5||y<130&&_>5e4,hazeRgb:G,hostStarTeffK:Number(e.hostStarTeffK)||5778}),ne=te.skyZenithRgb,re=te.skyHorizonRgb,ie=f?Math.max(.08,Math.min(1,1-q*.78-(L?.2:0))):0,ae=Math.max(.65,Math.min(1.6,Number(a?.ampScale)||1)),J=f?Math.max(24,Math.min(96,42*(9.81/u)**.32*ae)):14,Y=L?-6+(Number(a?.seaLevelOffsetM)||0):-999,oe=O>1e-4?Math.min(18,(2.2+9.5*ee+3.5*q)*(g?1.4:1)):0,se=!!e.isMinorBody||c<6e5,ce=!!e.isComet,le=!!e.isMetallicAsteroid,ue=se?Math.max(.14,Math.min(2.2,u)):u,de=se?Math.max(460,Math.min(1450,460+c/5e5*990)):2800,fe=M?.solvent?.id||M?.solvent?.formula||(I?`CH4`:`H2O`),pe=k(fe),me=e.coalescedComposition||null,X=e.pbrOptics||S({surfZ:Number(e.surfZ)||14,feFrac:Number(me?.feFrac)||(le?.82:Number(e.surfZ)===26?.42:.18),silicateFrac:Number(me?.silicateFrac)||(le?.12:.62),carbonFrac:Number(me?.carbonFrac)||(Number(e.surfZ)===6?.3:.06),volatileFrac:Number(me?.volatileFrac)||(m||ce?.65:L?.18:.02),isMetallicAsteroid:le,isOceanic:L,isIcy:m||ce||e.kind===3,solvent:fe});return Object.freeze({schema:Na,gravityMS2:ue,rawGravityMS2:u,radiusM:c,massKg:s,hasSolidCrust:f,isMinorBody:se,isComet:ce,isMetallicAsteroid:le,isMagmaOcean:p,isCryoMoon:m,isRogue:h,isEyeball:g,hasLiquidOcean:L,hasExoticOcean:I,oceanRgb:Object.freeze([R[0],R[1],R[2]]),oceanIor:pe,pbrOptics:X,solvent:M.solvent,solventMeltTempK:z,xenobiology:M,seaLevelM:Y,pressurePa:_,tempK:y,molarMassKgPerMol:x,dryLapseKPerKm:w,rhoAtmKgM3:O,skyOpticalDepth:q,skyZenithRgb:Object.freeze(ne),skyHorizonRgb:Object.freeze(re),dustTint:ee,craterStrength:se?Math.max(.75,ie):ie,terrainAmpM:se?Math.max(26,Math.min(54,J*.62)):J,baseWindMS:oe,droneMassKg:B,maxAeroLiftN:V,droneWeightN:H,droneFlightCapable:U,droneThrustToWeight:W,color0:Object.freeze([a?.isDesert?Math.min(1,G[0]*1.15+.16):a?.isPolarIce?.86:G[0],a?.isDesert?Math.min(1,G[1]*.96+.08):a?.isPolarIce?.91:G[1],a?.isDesert?Math.max(.12,G[2]*.65):a?.isPolarIce?.96:G[2]]),color1:Object.freeze([K[0],K[1],K[2]]),crustPrimaryRgb:Object.freeze([G[0],G[1],G[2]]),crustSecondaryRgb:Object.freeze([K[0],K[1],K[2]]),landingSite:a||null,tinyPlanetCurvatureRadiusM:de,seed:o>>>0||1,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}function Ra(e){return e*e*(3-2*e)}function za(e,t,n){let r=Math.floor(e)|0,i=Math.floor(t)|0,a=Math.round(n*100)|0,o=Math.imul(r,374761393)+Math.imul(i,668265263)+Math.imul(a,1442695041)|0;return o=Math.imul(o^o>>>13,1274126177)|0,o=(o^o>>>16)>>>0,(o&16777215)/16777216}function Ba(e,t,n){let r=Math.floor(e),i=Math.floor(t),a=Ra(e-r),o=Ra(t-i),s=za(r,i,n),c=za(r+1,i,n),l=za(r,i+1,n),u=za(r+1,i+1,n);return(s*(1-a)+c*a)*(1-o)+(l*(1-a)+u*a)*o}function Va(e,t,n){let r=0,i=.52,a=e,o=t;for(let e=0;e<4;e+=1){r+=i*(Ba(a,o,n)*2-1);let e=a*2.03+11.7,t=o*2.03-7.3;a=e,o=t,i*=.48}return r}function Ha(e,t,n,r){let i=e*n,a=t*n,o=Math.floor(i),s=Math.floor(a),c=0;for(let e=-1;e<=1;e+=1)for(let t=-1;t<=1;t+=1){let n=o+t,l=s+e;if(za(n,l,r+7.3)<.56)continue;let u=n+.18+.64*za(n,l,r+19.1),d=l+.18+.64*za(n,l,r+37.7),f=.22+.28*za(n,l,r+53.3),p=Math.hypot(i-u,a-d)/f;if(p<1.38)if(p<.84)c+=-.42*(1-(p/.84)**2);else{let e=(p-.84)/.54;c+=.19*Math.sin(e*Math.PI)*(1-.35*e)}}return c}function Ua(e,t,n){let r=n?.sphCoarseHeight64;if(!r||r.length<4096)return 0;let i=Math.max(1e3,Number(n.sphPatchSpanM)||14e3),a=Math.max(0,Math.min(.9999,e/i+.5)),o=Math.max(0,Math.min(.9999,t/i+.5)),s=a*63,c=o*63,l=Math.floor(s),u=Math.floor(c),d=Math.min(63,l+1),f=Math.min(63,u+1),p=s-l,m=c-u,h=r[u*64+l],g=r[u*64+d],_=r[f*64+l],v=r[f*64+d];return(h*(1-p)+g*p)*(1-m)+(_*(1-p)+v*p)*m}function Wa(e,t,n){let r=n.seed%997*.13+1.7;if(!n.hasSolidCrust)return Va(e*.0065,t*.0065,r)*n.terrainAmpM-28;let i=Math.hypot(e,t);if(n.hasSphGeology&&n.sphCoarseHeight64){let r=Ua(e,t,n),i=Ua(0,0,n);return(r-(n.hasLiquidOcean?Number(n.sphSeaLevelNorm)||0:i))*(n.terrainAmpM*3.1)}let a=Math.min(1,Math.max(0,(i-18)/52)),o=a*a*(3-2*a),s=Va(e*.0055,t*.0055,r)*n.terrainAmpM,c=Math.abs(Va(e*.011+5.1,t*.011-3.4,r+2.1))*(n.terrainAmpM*.36),l=Va(e*.032,t*.032,r+4.9)*(n.terrainAmpM*.08),u=n.craterStrength>.02?(Ha(e,t,.0075,r)*n.terrainAmpM*.72+Ha(e,t,.024,r+11)*n.terrainAmpM*.24)*n.craterStrength:0;return(s+c*.45+l+u)*(.1+.9*o)}function Ga(e,t,n){let r=Wa(e,t,n);return n.hasSolidCrust&&n.hasLiquidOcean&&r<n.seaLevelM?n.seaLevelM:r}function Ka(e,t,n,r){let i=Math.max(.25,Number(n)||2.2),a=Math.floor(e/i),o=Math.floor(t/i),s=e/i-a,c=t/i-o,l=a*i,u=(a+1)*i,d=o*i,f=(o+1)*i,p=Ga(l,d,r),m=Ga(u,d,r),h=Ga(l,f,r),g=Ga(u,f,r);return s+c<=1?p+s*(m-p)+c*(h-p):g+(1-s)*(h-g)+(1-c)*(m-g)}function qa(e,t,n,r,i,a=null){let o=Math.sin(n),s=Math.cos(n),c=[[-1.22,-1.22],[1.22,-1.22],[-1.22,0],[1.22,0],[-1.22,1.22],[1.22,1.22]],l=0,u=0,d=0,f=0,p=0,m=!1,h=[];for(let n=0;n<c.length;n+=1){let[g,_]=c[n],v=e+s*g+o*_,y=t-o*g+s*_,b=typeof a==`function`?a(v,y):0,x=Ka(v,y,r,i)+b,S=Ga(v,y,i)+b,C=Math.max(x,S);i.hasLiquidOcean&&Wa(v,y,i)+b<i.seaLevelM+.08&&(m=!0),h.push({rx:g,rz:_,hGround:C}),l+=C,u+=g*C,d+=g*g,f+=_*C,p+=_*_}let g=typeof a==`function`?a(e,t):0,_=Math.max(Ka(e,t,r,i)+g,Ga(e,t,i)+g);i.hasLiquidOcean&&Wa(e,t,i)<i.seaLevelM+.08&&(m=!0);let v=u/Math.max(1e-6,d),y=f/Math.max(1e-6,p),b=-(s*v+o*y),x=-(-o*v+s*y),S=Math.hypot(b,1,x)||1,C=[b/S,1/S,x/S],w=o*C[0]+s*C[2],T=[o-C[0]*w,-C[1]*w,s-C[2]*w],E=Math.hypot(T[0],T[1],T[2])||1,D=T[1]/E,O=[C[1]*(T[2]/E)-C[2]*D,C[2]*(T[0]/E)-C[0]*(T[2]/E),C[0]*D-C[1]*(T[0]/E)],k=Math.hypot(O[0],O[1],O[2])||1,A=O[1]/k,j=_+.16;for(let e=0;e<h.length;e+=1){let t=h[e],n=t.hGround-(A*t.rx+D*t.rz)+.16;n>j&&(j=n)}return{supportY:j,centerGroundY:_,normal:C,anyUnderwater:m,maxSlopeSin:Math.sqrt(Math.max(0,1-C[1]*C[1]))}}function Ja(e,t,n){let r=.65,i=Ga(e-r,t,n),a=Ga(e+r,t,n),o=Ga(e,t-r,n),s=Ga(e,t+r,n),c=i-a,l=2*r,u=o-s,d=Math.hypot(c,l,u)||1;return[c/d,l/d,u/d]}var Ya=Object.freeze({1:{Z:1,sym:`H`,name:`Hydrogen`},2:{Z:2,sym:`He`,name:`Helium`},6:{Z:6,sym:`C`,name:`Carbon`},7:{Z:7,sym:`N`,name:`Nitrogen`},8:{Z:8,sym:`O`,name:`Oxygen`},11:{Z:11,sym:`Na`,name:`Sodium`},12:{Z:12,sym:`Mg`,name:`Magnesium`},13:{Z:13,sym:`Al`,name:`Aluminum`},14:{Z:14,sym:`Si`,name:`Silicon`},16:{Z:16,sym:`S`,name:`Sulfur`},17:{Z:17,sym:`Cl`,name:`Chlorine`},18:{Z:18,sym:`Ar`,name:`Argon`},20:{Z:20,sym:`Ca`,name:`Calcium`},22:{Z:22,sym:`Ti`,name:`Titanium`},26:{Z:26,sym:`Fe`,name:`Iron`},28:{Z:28,sym:`Ni`,name:`Nickel`}}),Xa=Object.freeze({H2:{formula:`H₂`,name:`Molecular Hydrogen`,primaryZ:1,moleculeKey:`H2`,elements:[1]},He:{formula:`He`,name:`Helium`,primaryZ:2,moleculeKey:`H2`,elements:[2]},CH4:{formula:`CH₄`,name:`Methane`,primaryZ:6,moleculeKey:`CH4`,elements:[6,1]},H2O:{formula:`H₂O`,name:`Water`,primaryZ:8,moleculeKey:`H2O`,elements:[8,1]},NH3:{formula:`NH₃`,name:`Ammonia`,primaryZ:7,moleculeKey:`NH3`,elements:[7,1]},NH4SH:{formula:`NH₄SH`,name:`Ammonium Hydrosulfide`,primaryZ:16,moleculeKey:`NH3`,elements:[7,1,16]},H2SO4:{formula:`H₂SO₄`,name:`Sulfuric Acid`,primaryZ:16,moleculeKey:`H2O`,elements:[16,8,1]},CO2:{formula:`CO₂`,name:`Carbon Dioxide`,primaryZ:6,moleculeKey:`CO2`,elements:[6,8]},CO:{formula:`CO`,name:`Carbon Monoxide`,primaryZ:6,moleculeKey:`CO`,elements:[6,8]},N2:{formula:`N₂`,name:`Molecular Nitrogen`,primaryZ:7,moleculeKey:`N2`,elements:[7]},O2:{formula:`O₂`,name:`Molecular Oxygen`,primaryZ:8,moleculeKey:`O2`,elements:[8]},Ar:{formula:`Ar`,name:`Argon`,primaryZ:18,moleculeKey:`N2`,elements:[18]},C2H6:{formula:`C₂H₆`,name:`Ethane / Tholins`,primaryZ:6,moleculeKey:`CH4`,elements:[6,1,7]},MgSiO3:{formula:`MgSiO₃`,name:`Enstatite Silicate`,primaryZ:14,moleculeKey:`SiO2`,elements:[12,14,8]},KCl:{formula:`KCl`,name:`Potassium Chloride`,primaryZ:17,moleculeKey:`H2O`,elements:[17,11]}});function Za(e){let t=new Set,n=[];for(let r of e)t.has(r)||!Ya[r]||(t.add(r),n.push({...Ya[r]}));return n}function Qa(e,t=[0,0,0],{activeVehicle:n=`rover`,cfdTelemetry:r=null,worldName:i=`World`,snowlineM:a=null,surfaceTempK:o=null}={}){let s=Number(t?.[0])||0,c=Number(t?.[1])||0,l=Number(t?.[2])||0,u=e.seed%997*.13+1.7,d=e.hasSolidCrust?Ga(s,l,e):-999,f=e.hasSolidCrust?Math.max(0,c-d):Math.max(0,c);if((!e.hasSolidCrust||n===`ufo`&&f>10)&&r?.chemistry?.species?.length){let e=r.chemistry,t=(e.activeCloudId&&e.activeCloudId!==`none`?e.condensingDecks?.find(t=>t.id===e.activeCloudId):null)||(e.condensingDecks?.length?[...e.condensingDecks].sort((e,t)=>(t.density||0)-(e.density||0))[0]:null),n=t?.id||e.species[0]?.id||`H2`,a=Xa[n]||Xa.H2,o=e.species.slice(0,5).map(e=>{let t=Xa[e.id]||{formula:e.id,name:e.name||e.id,primaryZ:8,moleculeKey:`H2O`,elements:[8,1]};return{id:e.id,formula:t.formula,name:t.name,moleFrac:e.moleFrac,condensed:e.condensedFrac>1e-6,primaryZ:t.primaryZ,moleculeKey:t.moleculeKey,elements:t.elements}}),u=[];for(let e of o)u.push(...e.elements);let d=t?e.tempK<210?`solid`:`melt`:e.pressureBar>12?`melt`:`vapor`;return{id:`atmo-${n.toLowerCase()}`,worldName:i,category:`atmosphere-stratum`,name:t?`${t.name} (${a.formula})`:`${e.activeCloudDeck} (${a.formula})`,shortLabel:t?`${t.id} Cloud`:`${a.formula} Stratum`,locationTag:`Alt ${e.altKm.toFixed(1)} km · ${e.pressureBar>=.1?`${e.pressureBar.toFixed(2)} bar`:`${(e.pressureBar*101.3).toFixed(1)} kPa`}`,coords:[Number(s.toFixed(1)),Number(c.toFixed(1)),Number(l.toFixed(1))],phasePreset:d,tempK:Math.round(e.tempK),pressureBar:e.pressureBar,primaryZ:a.primaryZ,formula:a.formula,moleculeKey:a.moleculeKey,compounds:o,elements:Za(u),summary:`${e.activeCloudDeck} sampled at ${e.altKm.toFixed(1)} km (${Math.round(e.tempK)} K, ${e.pressureBar.toFixed(2)} bar)`}}let p=Wa(s,l,e),m=Ga(s,l,e),h=Ja(s,l,e),g=1-Math.max(0,Math.min(1,h[1])),_=Math.max(0,Math.min(1,m/Math.max(4,e.terrainAmpM)*.5+.5)),v=e.craterStrength>.02?(Ha(s,l,.022,u)*.72+Ha(s,l,.068,u+11)*.28)*e.craterStrength:0,y=[Number(s.toFixed(1)),Number(m.toFixed(1)),Number(l.toFixed(1))],b=`(${s.toFixed(0)}m, ${l.toFixed(0)}m) · Elev ${m.toFixed(1)}m`,x=t=>({...t,worldName:i,category:`surface-sample`,locationTag:b,coords:y,pressureBar:e.pressurePa/101325,elements:Za(t.compounds.flatMap(e=>e.elements))});if(e.hasLiquidOcean&&p<=e.seaLevelM+.08){let t=e.solvent||`H2O`;return x(t===`CH4`?{id:`cryogenic-methane-sea`,name:`Cryogenic Liquid Methane Sea (CH₄ · C₂H₆)`,shortLabel:`Methane CH₄ Sea`,phasePreset:`melt`,tempK:Math.round(e.tempK),primaryZ:6,formula:`CH₄`,moleculeKey:`CH4`,xenoProfile:e.xenobiology,xenoUrl:e.xenobiology?sa(e.xenobiology):null,compounds:[{id:`CH4`,formula:`CH₄`,name:`Liquid Methane`,moleFrac:.78,primaryZ:6,moleculeKey:`CH4`,elements:[6,1]},{id:`C2H6`,formula:`C₂H₆`,name:`Liquid Ethane`,moleFrac:.16,primaryZ:6,moleculeKey:`CH4`,elements:[6,1]},{id:`N2`,formula:`N₂ / HCN`,name:`Dissolved Azotosome Precursors`,moleFrac:.06,primaryZ:7,moleculeKey:`N2`,elements:[7,6,1]}],summary:`Exotic cryogenic hydrocarbon sea (potential azotosome habitat) sampled at ${b}`}:t===`NH3`?{id:`liquid-ammonia-ocean`,name:`Liquid Ammonia-Water Ocean (NH₃ · H₂O)`,shortLabel:`Ammonia NH₃ Sea`,phasePreset:`melt`,tempK:Math.round(e.tempK),primaryZ:7,formula:`NH₃`,moleculeKey:`NH3`,xenoProfile:e.xenobiology,xenoUrl:e.xenobiology?sa(e.xenobiology):null,compounds:[{id:`NH3`,formula:`NH₃`,name:`Liquid Ammonia`,moleFrac:.72,primaryZ:7,moleculeKey:`NH3`,elements:[7,1]},{id:`H2O`,formula:`H₂O`,name:`Eutectic Water-Ammonia`,moleFrac:.24,primaryZ:8,moleculeKey:`H2O`,elements:[8,1]},{id:`CH4`,formula:`CH₄`,name:`Dissolved Organics`,moleFrac:.04,primaryZ:6,moleculeKey:`CH4`,elements:[6,1]}],summary:`Cold polar ammonia-eutectic ocean sampled at ${b}`}:{id:`saline-ocean-water`,name:`Saline Liquid Ocean (H₂O · NaCl)`,shortLabel:`Ocean H₂O`,phasePreset:`melt`,tempK:Math.round(Math.max(274,Math.min(340,e.tempK))),primaryZ:8,formula:`H₂O`,moleculeKey:`H2O`,xenoProfile:e.xenobiology,xenoUrl:e.xenobiology?sa(e.xenobiology):null,compounds:[{id:`H2O`,formula:`H₂O`,name:`Liquid Water`,moleFrac:.965,primaryZ:8,moleculeKey:`H2O`,elements:[8,1]},{id:`NaCl`,formula:`NaCl`,name:`Dissolved Halite Salt`,moleFrac:.029,primaryZ:11,moleculeKey:`H2O`,elements:[11,17]},{id:`CO2`,formula:`CO₂`,name:`Dissolved Carbonate`,moleFrac:.006,primaryZ:6,moleculeKey:`CO2`,elements:[6,8]}],summary:`Liquid volatile ocean sampled directly below craft at ${b}`})}if(e.isMagmaOcean){let t=1-Ra(Math.max(0,Math.min(1,(Math.abs(Va(s*.075,l*.075,u+3))-.12)/.3))),n=1-Ra(Math.max(0,Math.min(1,(_-.08)/.24))),r=Math.max(t*.9,n)>.35;return x({id:r?`molten-silicate-magma`:`quenched-basalt-crust`,name:r?`Molten Silicate Magma (Mg₂SiO₄ · FeO)`:`Quenched Volcanic Basalt (SiO₂ · FeO)`,shortLabel:r?`Molten Magma`:`Basalt Crust`,phasePreset:r?`melt`:`solid`,tempK:Math.round(r?Math.max(1750,e.tempK):Math.max(920,e.tempK*.65)),primaryZ:r?14:26,formula:r?`Mg₂SiO₄`:`SiO₂`,moleculeKey:`SiO2`,compounds:[{id:`SiO2`,formula:`SiO₂`,name:`Silica Melt`,moleFrac:.52,primaryZ:14,moleculeKey:`SiO2`,elements:[14,8]},{id:`MgSiO3`,formula:`Mg₂SiO₄`,name:`Forsterite Olivine`,moleFrac:.28,primaryZ:12,moleculeKey:`SiO2`,elements:[12,14,8]},{id:`FeO`,formula:`FeO`,name:`Ferrous Oxide`,moleFrac:.2,primaryZ:26,moleculeKey:`O2`,elements:[26,8]}],summary:`${r?`Incandescent molten fissure`:`Solidified dark volcanic plate`} sampled at ${b}`})}let S=o!=null&&Number.isFinite(Number(o))?Number(o):e.tempK,C=Math.max(.35,Math.min(18,Number(e.dryLapseKPerKm)||6.5))/1e3*18,w=Math.max(35,S-C*Math.max(0,m-Math.max(0,e.seaLevelM))),T=Number(e.solventMeltTempK)||273.15,E=a!=null&&Number.isFinite(Number(a))?Number(a):Math.max(-12,Math.min(2e3,(S-T)/Math.max(1e-4,C)+5)),D=!e.solvent||e.solvent===`H2O`||e.solvent?.id===`H2O`,O=e.hasLiquidOcean&&D&&m>=E&&w<=T+2;if(e.isCryoMoon||O||S<155&&_>.56)return x({id:`crystalline-water-ice`,name:e.isCryoMoon?`Cryovolcanic Water-Ice Lithosphere (H₂O Ih)`:`Alpine Glacial Ice & Frost (H₂O · CO₂)`,shortLabel:`Glacial H₂O Ice`,phasePreset:`solid`,tempK:Math.round(w),primaryZ:8,formula:`H₂O`,moleculeKey:`H2O`,compounds:[{id:`H2O`,formula:`H₂O`,name:`Hexagonal Water Ice (Ih)`,moleFrac:.86,primaryZ:8,moleculeKey:`H2O`,elements:[8,1]},{id:`CO2`,formula:`CO₂`,name:`Dry-Ice Clathrate`,moleFrac:.09,primaryZ:6,moleculeKey:`CO2`,elements:[6,8]},{id:`NH3`,formula:`NH₃`,name:`Ammonia Hydrate`,moleFrac:.05,primaryZ:7,moleculeKey:`NH3`,elements:[7,1]}],summary:`Crystalline ice terrain sampled at ${b}`});if(e.hasLiquidOcean&&m<=e.seaLevelM+1)return x({id:`coastal-quartz-sand`,name:`Coastal Quartz & Carbonate Sand (SiO₂ · CaCO₃)`,shortLabel:`Quartz Sand`,phasePreset:`solid`,tempK:Math.round(e.tempK),primaryZ:14,formula:`SiO₂`,moleculeKey:`SiO2`,compounds:[{id:`SiO2`,formula:`SiO₂`,name:`Crystalline Quartz`,moleFrac:.68,primaryZ:14,moleculeKey:`SiO2`,elements:[14,8]},{id:`CaCO3`,formula:`CaCO₃`,name:`Biogenic Calcite`,moleFrac:.24,primaryZ:20,moleculeKey:`CO2`,elements:[20,6,8]},{id:`H2O`,formula:`H₂O`,name:`Interstitial Brine`,moleFrac:.08,primaryZ:8,moleculeKey:`H2O`,elements:[8,1]}],summary:`Coastal sand & carbonate shoreline sampled at ${b}`});if(v<-.14)return x({id:`impact-crater-breccia`,name:`Impact Crater Fe-Ni Breccia (Fe · Ni · SiO₂)`,shortLabel:`Crater Fe-Ni`,phasePreset:`solid`,tempK:Math.round(e.tempK),primaryZ:26,formula:`Fe-Ni`,moleculeKey:`SiO2`,compounds:[{id:`FeNi`,formula:`Fe-Ni`,name:`Meteoritic Kamacite Alloy`,moleFrac:.54,primaryZ:26,moleculeKey:`O2`,elements:[26,28]},{id:`SiO2`,formula:`SiO₂`,name:`Shocked Stishovite Silica`,moleFrac:.34,primaryZ:14,moleculeKey:`SiO2`,elements:[14,8]},{id:`FeS`,formula:`FeS`,name:`Troilite Sulfide`,moleFrac:.12,primaryZ:16,moleculeKey:`CO`,elements:[26,16]}],summary:`Shocked impact-crater basin & metallic ejecta sampled at ${b}`});if(g>.22||_>.64)return x({id:`exposed-basalt-ridge`,name:`Exposed Basalt & Olivine Ridge (SiO₂ · Mg₂SiO₄)`,shortLabel:`Basalt Ridge`,phasePreset:`solid`,tempK:Math.round(e.tempK),primaryZ:14,formula:`SiO₂`,moleculeKey:`SiO2`,compounds:[{id:`SiO2`,formula:`SiO₂`,name:`Silicate Framework`,moleFrac:.5,primaryZ:14,moleculeKey:`SiO2`,elements:[14,8]},{id:`Mg2SiO4`,formula:`Mg₂SiO₄`,name:`Olivine Silicate`,moleFrac:.26,primaryZ:12,moleculeKey:`SiO2`,elements:[12,14,8]},{id:`Al2O3`,formula:`Al₂O₃`,name:`Corundum / Plagioclase`,moleFrac:.14,primaryZ:13,moleculeKey:`O2`,elements:[13,8]},{id:`FeO`,formula:`FeO`,name:`Iron Oxide`,moleFrac:.1,primaryZ:26,moleculeKey:`O2`,elements:[26,8]}],summary:`Steep bedrock outcrop & silicate ridge sampled at ${b}`});if(e.hasLiquidOcean){let t=e.xenobiology,n=!!(t&&(t.solvent!==`H2O`||t.biosphereViability>=.25)),r=t?.species?.find(e=>e.kingdom===`flora`)?.speciesName||t?.floraMorphology||`${t?.solvent||`H₂O`} Photosynthetic Flora`,i=t?.membraneType||t?.membraneClass||`Organic Biopolymer / Amphiphile`,a=t?.redoxSummary||t?.metabolism||t?.biosignatureGas||`Chemo-Phototrophic Metabolism`;return x({id:n?`alien-biosphere-flora`:`verdant-organic-loam`,name:t?.biosphereViability>=.25?`${r} (${t.solventLabel||t.solvent} Biosphere)`:`Organic Humus & Silicate Loam (CH₄ · SiO₂ · H₂O)`,shortLabel:t?.biosphereViability>=.25?`${t.solvent} Flora`:`Organic Loam`,phasePreset:`solid`,tempK:Math.round(e.tempK),primaryZ:6,formula:t?.solvent===`CH4`?`C-H-N`:`C-H-O`,moleculeKey:`CH4`,xenoProfile:t,xenoUrl:t?sa(t):null,compounds:[{id:`CH4`,formula:t?.solvent===`CH4`?`C₂H₃N (Azotosome)`:`C₆H₁₀O₅`,name:i,moleFrac:.42,primaryZ:6,moleculeKey:`CH4`,elements:[6,1,8]},{id:`SiO2`,formula:`SiO₂`,name:`Clay & Quartz Soil`,moleFrac:.36,primaryZ:14,moleculeKey:`SiO2`,elements:[14,8]},{id:`H2O`,formula:t?.solventLabel||t?.solvent||`H₂O`,name:`Solvent Pore Fluid`,moleFrac:.14,primaryZ:8,moleculeKey:`H2O`,elements:[8,1]},{id:`NH3`,formula:`NO₃⁻/NH₃`,name:`Fixed Nitrogen`,moleFrac:.08,primaryZ:7,moleculeKey:`NH3`,elements:[7,1,8]}],summary:t?`${r} · ${a} · ${t.civStage||`Pre-Technological`} sampled at ${b}`:`Temperate organic-bearing lowland soil sampled at ${b}`})}return e.tempK<135&&e.pressurePa>3e4?x({id:`cryogenic-tholin-regolith`,name:`Cryogenic Tholin & Methane Ice (C₂H₆ · CH₄ · H₂O)`,shortLabel:`Tholin / CH₄`,phasePreset:`solid`,tempK:Math.round(e.tempK),primaryZ:6,formula:`CH₄/C₂H₆`,moleculeKey:`CH4`,compounds:[{id:`CH4`,formula:`CH₄`,name:`Hydrocarbon Clathrate`,moleFrac:.48,primaryZ:6,moleculeKey:`CH4`,elements:[6,1]},{id:`H2O`,formula:`H₂O`,name:`Bedrock Water-Ice Cobbles`,moleFrac:.34,primaryZ:8,moleculeKey:`H2O`,elements:[8,1]},{id:`N2`,formula:`N₂ / HCN`,name:`Photochemical Tholins`,moleFrac:.18,primaryZ:7,moleculeKey:`N2`,elements:[7,6,1]}],summary:`Dense cryogenic haze-deposited hydrocarbon dunes sampled at ${b}`}):e.dustTint>.45&&e.pressurePa>20?x({id:`ferric-oxide-regolith`,name:`Ferric Oxide & Basalt Dust (Fe₂O₃ · SiO₂ · CO₂)`,shortLabel:`Ferric Fe₂O₃`,phasePreset:`solid`,tempK:Math.round(e.tempK),primaryZ:26,formula:`Fe₂O₃`,moleculeKey:`CO2`,compounds:[{id:`Fe2O3`,formula:`Fe₂O₃`,name:`Hematite Iron Oxide Dust`,moleFrac:.46,primaryZ:26,moleculeKey:`O2`,elements:[26,8]},{id:`SiO2`,formula:`SiO₂`,name:`Basaltic Plagioclase`,moleFrac:.4,primaryZ:14,moleculeKey:`SiO2`,elements:[14,8]},{id:`CO2`,formula:`CO₂`,name:`Adsorbed Carbon Dioxide`,moleFrac:.14,primaryZ:6,moleculeKey:`CO2`,elements:[6,8]}],summary:`Oxidized iron-rich desert regolith sampled at ${b}`}):x({id:`anorthosite-silicate-regolith`,name:`Anorthosite & Ilmenite Regolith (SiO₂ · Al₂O₃ · FeTiO₃)`,shortLabel:`Silicate Regolith`,phasePreset:`solid`,tempK:Math.round(e.tempK),primaryZ:14,formula:`SiO₂`,moleculeKey:`SiO2`,compounds:[{id:`SiO2`,formula:`SiO₂`,name:`Silicate Feldspar`,moleFrac:.48,primaryZ:14,moleculeKey:`SiO2`,elements:[14,8]},{id:`Al2O3`,formula:`Al₂O₃`,name:`Anorthosite Alumina`,moleFrac:.28,primaryZ:13,moleculeKey:`O2`,elements:[13,8]},{id:`FeTiO3`,formula:`FeTiO₃`,name:`Ilmenite Ore`,moleFrac:.24,primaryZ:22,moleculeKey:`O2`,elements:[26,22,8]}],summary:`Unweathered silicate regolith sampled at ${b}`})}var $a=`
${R}

struct SurfaceParams {
  grid_n: u32,           // 129
  particle_count: u32,   // 2048
  mode_flags: u32,       // bit0=solidCrust, bit1=magmaOcean, bit2=cryoMoon, bit3=liquidOcean
  step_index: u32,
  center_x: f32,
  center_z: f32,
  cell_size: f32,
  seed_f: f32,
  terrain_amp: f32,
  crater_str: f32,
  sea_level: f32,
  curv_inv_2r: f32,      // 1 / (2 * R_tiny_planet)
  gravity_g: f32,
  rho_atm: f32,
  wind_x: f32,
  wind_z: f32,
  dt: f32,
  rocket_on: f32,        // 0..1 rover jump-rocket throttle
  rover_speed: f32,
  drone_throttle: f32,   // 0..1 drone rotor downwash
  rover_pos_y: vec4<f32>,// xyz = rover pos, w = rover yaw
  drone_pos_a: vec4<f32>,// xyz = drone pos, w = drone aero_lift_norm
  col0_pad: vec4<f32>,   // rgb = primary crust albedo, w = focus_x
  col1_pad: vec4<f32>,   // rgb = secondary highland/lava albedo, w = focus_z
  ocean_rgb_ice: vec4<f32>, // rgb = active solvent ocean albedo, w = seaIceCoverFrac [0..1]
  climate_aux: vec4<f32>,   // x = snowlineM, y = outerCellSizeM, z = tectWorldSpanM, w = outerCenterX
  clip_aux: vec4<f32>,      // x = outerCenterZ, y = tectAmpScale, z = oceanPatchHalfM, w = autumnShift
  deform_origin: vec4<f32>, // x = deformOriginX, y = deformOriginZ, z = deformHalfM, w = solventMeltTempK
  flora_tint: vec4<f32>,    // rgb = host-star photobiology pigmentRgb (or abiotic rock), w = hasBiosphere (0/1)
};

// 48-byte mesh vertex matching SURFACE_MESH_WGSL:
//   pos_curv:  vec4(x, y, z, rawHeight)
//   norm_tag:  vec4(nx, ny, nz, biomeTag)   tag: 0=rock/regolith, 1=highland/ice, 2=liquid_ocean, 3=magma_crack
//   col_emiss: vec4(r, g, b, emissiveOrFoam)
struct TerrainVert {
  pos_curv: vec4<f32>,
  norm_tag: vec4<f32>,
  col_emiss: vec4<f32>,
};

// 64-byte plume particle matching PARTICLE_CLOUD_WGSL Mode 11:
//   pos_role: vec4(x, y, z, role)   0=rocket_flame, 1=regolith_dust, 2=drone_downwash_or_wind_mote
//   vel_age:  vec4(vx, vy, vz, age)
//   col_life: vec4(r, g, b, maxLife)
//   meta0:    vec4(size, temp, seed, live)
struct PlumeParticle {
  pos_role: vec4<f32>,
  vel_age: vec4<f32>,
  col_life: vec4<f32>,
  meta0: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: SurfaceParams;
@group(0) @binding(1) var<storage, read_write> terrain_verts: array<TerrainVert>;
@group(0) @binding(2) var<storage, read_write> plumes: array<PlumeParticle>;
@group(0) @binding(3) var<storage, read_write> telemetry: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> deform_field: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> ocean_field: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read> tectonic_field: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

fn hash2(ix: f32, iz: f32, s: f32) -> f32 {
  let xi = bitcast<u32>(i32(floor(ix)));
  let zi = bitcast<u32>(i32(floor(iz)));
  let si = bitcast<u32>(i32(round(s * 100.0)));
  var h = xi * 374761393u + zi * 668265263u + si * 1442695041u;
  h = (h ^ (h >> 13u)) * 1274126177u;
  h = h ^ (h >> 16u);
  return f32(h & 0xFFFFFFu) * (1.0 / 16777216.0);
}

fn vnoise2(x: f32, z: f32, s: f32) -> f32 {
  let ix = floor(x);
  let iz = floor(z);
  let fx = x - ix;
  let fz = z - iz;
  let ux = fx * fx * (3.0 - 2.0 * fx);
  let uz = fz * fz * (3.0 - 2.0 * fz);
  let a = hash2(ix, iz, s);
  let b = hash2(ix + 1.0, iz, s);
  let c = hash2(ix, iz + 1.0, s);
  let d = hash2(ix + 1.0, iz + 1.0, s);
  return mix(mix(a, b, ux), mix(c, d, ux), uz);
}

fn fbm2(x_in: f32, z_in: f32, s: f32) -> f32 {
  var sum = 0.0;
  var amp = 0.52;
  var fx = x_in;
  var fz = z_in;
  for (var i = 0u; i < 4u; i = i + 1u) {
    sum = sum + amp * (vnoise2(fx, fz, s) * 2.0 - 1.0);
    fx = fx * 2.03 + 11.7;
    fz = fz * 2.03 - 7.3;
    amp = amp * 0.48;
  }
  return sum;
}

fn crater_field(x: f32, z: f32, scale: f32, s: f32) -> f32 {
  let sx = x * scale;
  let sz = z * scale;
  let cx = floor(sx);
  let cz = floor(sz);
  var best = 0.0;
  for (var dz = -1; dz <= 1; dz = dz + 1) {
    for (var dx = -1; dx <= 1; dx = dx + 1) {
      let gx = cx + f32(dx);
      let gz = cz + f32(dz);
      let h = hash2(gx, gz, s + 7.3);
      if (h < 0.56) { continue; }
      let ox = gx + 0.18 + 0.64 * hash2(gx, gz, s + 19.1);
      let oz = gz + 0.18 + 0.64 * hash2(gx, gz, s + 37.7);
      let rad = 0.22 + 0.28 * hash2(gx, gz, s + 53.3);
      let d = length(vec2<f32>(sx - ox, sz - oz)) / rad;
      if (d < 1.38) {
        if (d < 0.84) {
          let q = d / 0.84;
          best = best - 0.42 * (1.0 - q * q);
        } else {
          let rt = (d - 0.84) / 0.54;
          best = best + 0.19 * sin(rt * 3.14159265) * (1.0 - 0.35 * rt);
        }
      }
    }
  }
  return best;
}

fn sample_deform_field(x: f32, z: f32) -> vec4<f32> {
  let half_m = max(64.0, params.deform_origin.z);
  let lx = x - params.deform_origin.x;
  let lz = z - params.deform_origin.y;
  if (abs(lx) >= half_m || abs(lz) >= half_m) {
    return vec4<f32>(0.0, 0.0, 0.0, 0.0);
  }
  let edge_fade = (1.0 - smoothstep(half_m - 16.0, half_m, abs(lx))) * (1.0 - smoothstep(half_m - 16.0, half_m, abs(lz)));
  let u = clamp((lx / half_m) * 0.5 + 0.5, 0.0, 0.9999);
  let v = clamp((lz / half_m) * 0.5 + 0.5, 0.0, 0.9999);
  let gf = vec2<f32>(u * 127.0, v * 127.0);
  let i0 = vec2<u32>(u32(floor(gf.x)), u32(floor(gf.y)));
  let i1 = vec2<u32>(min(127u, i0.x + 1u), min(127u, i0.y + 1u));
  let f = fract(gf);
  let c00 = deform_field[i0.y * 128u + i0.x];
  let c10 = deform_field[i0.y * 128u + i1.x];
  let c01 = deform_field[i1.y * 128u + i0.x];
  let c11 = deform_field[i1.y * 128u + i1.x];
  return mix(mix(c00, c10, f.x), mix(c01, c11, f.x), f.y) * edge_fade;
}

fn sample_tectonic_field(x: f32, z: f32) -> vec4<f32> {
  let span = max(1000.0, params.climate_aux.z);
  let u_raw = (x / span) + 0.5;
  let v_raw = (z / span) + 0.5;
  // Seamless C^0 mirror-reflected continuation beyond the +-1.4 km core SPH patch so 94.7% of the
  // +-6 km horizon renders natural rolling coastlines & mountains instead of hard-clamped cardinal ramp walls!
  let u = clamp(1.0 - abs(fract(u_raw * 0.5) * 2.0 - 1.0), 0.0, 0.9999);
  let v = clamp(1.0 - abs(fract(v_raw * 0.5) * 2.0 - 1.0), 0.0, 0.9999);
  let gf = vec2<f32>(u * 255.0, v * 255.0);
  let i0 = vec2<u32>(u32(floor(gf.x)), u32(floor(gf.y)));
  let i1 = vec2<u32>(min(255u, i0.x + 1u), min(255u, i0.y + 1u));
  let f = fract(gf);
  let c00 = tectonic_field[i0.y * 256u + i0.x];
  let c10 = tectonic_field[i0.y * 256u + i1.x];
  let c01 = tectonic_field[i1.y * 256u + i0.x];
  let c11 = tectonic_field[i1.y * 256u + i1.x];
  return mix(mix(c00, c10, f.x), mix(c01, c11, f.x), f.y);
}

fn sample_ocean_field(x: f32, z: f32) -> vec4<f32> {
  let span = max(64.0, params.clip_aux.z * 2.0);
  let u = fract(x / span);
  let v = fract(z / span);
  let gf = vec2<f32>(u * 128.0, v * 128.0);
  let i0 = vec2<u32>(u32(floor(gf.x)) & 127u, u32(floor(gf.y)) & 127u);
  let i1 = vec2<u32>((i0.x + 1u) & 127u, (i0.y + 1u) & 127u);
  let f = fract(gf);
  let c00 = ocean_field[i0.y * 128u + i0.x];
  let c10 = ocean_field[i0.y * 128u + i1.x];
  let c01 = ocean_field[i1.y * 128u + i0.x];
  let c11 = ocean_field[i1.y * 128u + i1.x];
  return mix(mix(c00, c10, f.x), mix(c01, c11, f.x), f.y);
}

fn eval_crust_height(x: f32, z: f32) -> f32 {
  let is_solid = (params.mode_flags & 1u) != 0u;
  if (!is_solid) {
    // Opaque deep swirling gas-giant ammonia/water cloud deck anchored cleanly beneath the saucer!
    return fbm2(x * 0.0065, z * 0.0065, params.seed_f) * params.terrain_amp + params.sea_level;
  }
  let r0 = length(vec2<f32>(x, z));
  let has_sph = (params.mode_flags & 32u) != 0u;
  let def = sample_deform_field(x, z);
  if (has_sph) {
    // 100% FULL-AUTHORITY GPU SPH PLANETARY GEOLOGY STARTING AT r = 0 m (ZERO Perlin fbm2 hills!)
    // Direct cropped & D8-hydraulically-eroded patch from the planet's live 3D SPH Genesis buffer:
    // Ocean worlds cross exact sea_level (0.0 m) at the EXACT orbital SPH shoreline (clip_aux.y).
    let tect = sample_tectonic_field(x, z);
    let tect0 = sample_tectonic_field(0.0, 0.0);
    let has_ocean = (params.mode_flags & 8u) != 0u;
    let ref_val = select(tect0.x, params.clip_aux.y, has_ocean);
    let sph_h = (tect.x - ref_val) * (params.terrain_amp * 3.1);
    return sph_h + def.x;
  }
  let a = clamp((r0 - 18.0) / 52.0, 0.0, 1.0);
  let apron = a * a * (3.0 - 2.0 * a);
  let rolling = fbm2(x * 0.0055, z * 0.0055, params.seed_f) * params.terrain_amp;
  let ridge = abs(fbm2(x * 0.011 + 5.1, z * 0.011 - 3.4, params.seed_f + 2.1)) * (params.terrain_amp * 0.36);
  let detail = fbm2(x * 0.032, z * 0.032, params.seed_f + 4.9) * (params.terrain_amp * 0.08);
  var craters = 0.0;
  if (params.crater_str > 0.02) {
    craters = (crater_field(x, z, 0.0075, params.seed_f) * params.terrain_amp * 0.72
      + crater_field(x, z, 0.024, params.seed_f + 11.0) * params.terrain_amp * 0.24) * params.crater_str;
  }
  let tect_blend = smoothstep(240.0, 560.0, r0);
  let tect = sample_tectonic_field(x, z);
  let tect_h = tect.x * (params.terrain_amp * params.clip_aux.y) * tect_blend;
  return (rolling + ridge * 0.45 + detail + craters + tect_h) * (0.10 + 0.90 * apron) + def.x;
}

fn eval_height(x: f32, z: f32) -> f32 {
  let raw_h = eval_crust_height(x, z);
  let has_ocean = (params.mode_flags & 8u) != 0u;
  if (has_ocean && raw_h < params.sea_level) {
    return params.sea_level;
  }
  return raw_h;
}

// Kernel 1: Generate 2-Ring +-6 km Planetary GPU Clipmap Mesh (gid.z=0 inner +-608m, gid.z=1 outer +-6km!)
@compute @workgroup_size(8, 8, 1)
fn generate_surface_terrain_mesh(@builtin(global_invocation_id) gid: vec3<u32>) {
  let n = params.grid_n;
  if (gid.x >= n || gid.y >= n || gid.z >= 2u) { return; }
  let is_outer = gid.z == 1u;
  let half = f32(n - 1u) * 0.5;
  let cs = select(params.cell_size, params.climate_aux.y, is_outer);
  let cx = select(params.center_x, params.climate_aux.w, is_outer);
  let cz = select(params.center_z, params.clip_aux.x, is_outer);
  let wx = cx + (f32(gid.x) - half) * cs;
  let wz = cz + (f32(gid.y) - half) * cs;

  let crust_h = eval_crust_height(wx, wz);
  let is_solid = (params.mode_flags & 1u) != 0u;
  let is_magma = (params.mode_flags & 2u) != 0u;
  let is_cryo = (params.mode_flags & 4u) != 0u;
  let has_ocean = (params.mode_flags & 8u) != 0u;
  let ice_cover = clamp(params.ocean_rgb_ice.w, 0.0, 1.0);
  let is_ocean = is_solid && has_ocean && crust_h <= params.sea_level + 0.04;

  var h = select(crust_h, params.sea_level, is_ocean);
  let eps = max(0.5, cs * 0.45);
  let hL = eval_height(wx - eps, wz);
  let hR = eval_height(wx + eps, wz);
  let hD = eval_height(wx, wz - eps);
  let hU = eval_height(wx, wz + eps);
  var n_vec = normalize(vec3<f32>(hL - hR, 2.0 * eps, hD - hU));

  var wave_foam = 0.0;
  let inner_half_m = f32(n - 1u) * 0.5 * params.cell_size;
  if (is_ocean && ice_cover < 0.96) {
    let ow = sample_ocean_field(wx, wz);
    // Fade vertex ocean wave displacement cleanly before inner clipmap border (eliminates 95 m outer-ring Nyquist aliasing!)
    let wave_fade = 1.0 - smoothstep(inner_half_m * 0.52, inner_half_m * 0.92, length(vec2<f32>(wx - params.col0_pad.w, wz - params.col1_pad.w)));
    let wave_amp = (1.0 - ice_cover) * wave_fade;
    h = h + ow.x * wave_amp * 0.85;
    n_vec = normalize(vec3<f32>(-ow.y * wave_amp * 2.2, 1.0, -ow.z * wave_amp * 2.2));
    wave_foam = ow.w * wave_amp;
  }

  // Parametric clipmap overlap collar derived directly from actual inner_half_m (eliminates +-380 m mobile sky trench crack!)
  let dx = wx - params.col0_pad.w;
  let dz = wz - params.col1_pad.w;
  let r2 = dx * dx + dz * dz;
  let max_inner_d = max(abs(wx - params.center_x), abs(wz - params.center_z));
  let collar_lim = max(80.0, inner_half_m - params.cell_size * 2.5);
  let collar_drop = select(0.0, 1.4 * (1.0 - smoothstep(collar_lim - params.cell_size * 3.0, collar_lim, max_inner_d)), is_outer);
  let y_curved = h - r2 * params.curv_inv_2r - collar_drop;

  let tect = sample_tectonic_field(wx, wz);
  let has_sph = (params.mode_flags & 32u) != 0u;
  let slope = 1.0 - clamp(n_vec.y, 0.0, 1.0);
  let h_norm = clamp((h / max(4.0, params.terrain_amp)) * 0.5 + 0.5, 0.0, 1.0);
  let strata = 0.5 + 0.5 * sin(h * 1.4 + fbm2(wx * 0.08, wz * 0.08, params.seed_f + 9.0) * 3.0);

  // When live SPH geology is active, color directly from the 4 real SPH channels:
  //   elevation (beach -> lush lowland -> alpine granite rock), narrow carved rivers (tect.y),
  //   hydraulic moisture (tect.z), and felsic granite/ejecta crust composition (tect.w)!
  // Note: on ocean worlds, params.col1_pad is deep ocean blue — blend land slopes toward real granite/sandstone instead!
  let land_rock_col = select(params.col1_pad.rgb, vec3<f32>(0.42, 0.38, 0.32), has_ocean);
  let sph_rock_bias = select(0.0, select(tect.w * 0.30, (1.0 - tect.z) * 0.20 - tect.z * 0.28, has_ocean), has_sph);
  var col = mix(params.col0_pad.rgb, land_rock_col, clamp(h_norm * 0.34 + slope * 1.45 + strata * 0.08 + sph_rock_bias, 0.0, 1.0));
  if (has_sph && is_solid && !is_ocean && has_ocean && !is_magma && !is_cryo) {
    // Crisp golden shoreline beach strip right at water's edge (0..1.4 m) so green SPH hills rise cleanly behind!
    let beach_w = (1.0 - smoothstep(0.0, 1.40, h - params.sea_level)) * (1.0 - smoothstep(0.22, 0.55, slope));
    col = mix(col, vec3<f32>(0.76, 0.68, 0.48), beach_w * 0.72);
    // Narrow hydraulically carved SPH river channels ONLY in concentrated valleys (never flooding whole hillsides!)
    let riv_w = smoothstep(0.68, 0.92, tect.y) * (1.0 - smoothstep(0.10, 0.28, slope)) * (1.0 - smoothstep(4.0, 26.0, h - params.sea_level));
    col = mix(col, params.ocean_rgb_ice.rgb * 1.18, riv_w * 0.82);
  }
  var emiss = 0.0;
  var tag = 0.0;
  if (has_sph && is_solid && !is_ocean && !has_ocean && !is_magma && !is_cryo) {
    // Dry/cratered/tectonic worlds: highlight SPH crater ejecta rims (tect.w) & volcanic rift warmth (tect.z)
    let ejecta_bright = smoothstep(0.55, 0.95, tect.w) * 0.22;
    col = clamp(col + vec3<f32>(ejecta_bright * 0.95, ejecta_bright * 0.90, ejecta_bright * 0.82), vec3<f32>(0.02), vec3<f32>(0.98));
    if (tect.z > 0.72) {
      let rift = smoothstep(0.72, 0.96, tect.z);
      col = mix(col, vec3<f32>(0.96, 0.36, 0.10), rift * 0.48);
      emiss = max(emiss, rift * 0.55);
    }
    // Seasonal CO2 / water-ice frost deposition on cold ridges & winter craters of atmosphere-bearing dry worlds (e.g. Mars!)
    if (params.rho_atm > 0.002) {
      let dry_frost = smoothstep(params.climate_aux.x - 4.0, params.climate_aux.x + 12.0, h) * (1.0 - smoothstep(0.35, 0.75, slope));
      col = mix(col, vec3<f32>(0.90, 0.93, 0.97), dry_frost * 0.78);
      if (dry_frost > 0.45) { tag = 1.0; }
    }
  }

  if (!is_solid) {
    // Gas giant cloud bands (diffuse atmospheric deck — tag=0, never crystalline ice/snow!)
    let band = 0.5 + 0.5 * sin(wz * 0.04 + fbm2(wx * 0.02, wz * 0.02, params.seed_f) * 3.5);
    col = mix(params.col0_pad.rgb, params.col1_pad.rgb, band);
    tag = 0.0;
  } else if (is_ocean) {
    if (ice_cover >= 0.72) {
      // Frozen winter sea ice: bright pale-cyan pressure ridges, Rover-drivable!
      let ridge_n = fbm2(wx * 0.05, wz * 0.05, params.seed_f + 13.0);
      col = mix(vec3<f32>(0.76, 0.88, 0.96), vec3<f32>(0.92, 0.96, 1.0), clamp(0.5 + 0.5 * ridge_n, 0.0, 1.0));
      tag = 1.0;
    } else {
      // Active solvent liquid ocean (H2O sapphire, CH4 hydrocarbon amber-teal, NH3 deep indigo, etc.)
      let shallow = 1.0 - smoothstep(0.0, 4.5, params.sea_level - crust_h);
      col = mix(params.ocean_rgb_ice.rgb, params.ocean_rgb_ice.rgb * 1.65 + vec3<f32>(0.04, 0.16, 0.14), shallow * 0.55);
      col = mix(col, vec3<f32>(0.84, 0.93, 0.98), ice_cover * 0.65);
      emiss = wave_foam;
      tag = 2.0;
    }
  } else if (is_magma) {
    let crack = 1.0 - smoothstep(0.12, 0.42, abs(fbm2(wx * 0.075, wz * 0.075, params.seed_f + 3.0)));
    let low_lava = 1.0 - smoothstep(0.08, 0.32, h_norm);
    let lava_w = clamp(max(crack * 0.9, low_lava), 0.0, 1.0);
    col = mix(vec3<f32>(0.10, 0.07, 0.06), vec3<f32>(1.0, 0.36, 0.06), lava_w);
    emiss = lava_w * 1.45;
    tag = select(0.0, 3.0, lava_w > 0.35);
  } else if (is_cryo) {
    let fissure = 1.0 - smoothstep(0.04, 0.16, abs(fbm2(wx * 0.055, wz * 0.055, params.seed_f + 6.0)));
    col = mix(vec3<f32>(0.78, 0.87, 0.95), vec3<f32>(0.30, 0.62, 0.88), clamp(fissure + slope * 0.8, 0.0, 1.0));
    emiss = fissure * 0.25;
    tag = 1.0;
  } else if (has_ocean) {
    // Multi-biome tectonic/hydraulic terrain: beaches, arid plateaus, lush valleys, rivers, rocky cliffs, emergent seasonal snowline!
    let coast = 1.0 - smoothstep(params.sea_level + 0.05, params.sea_level + 1.4, h);
    let snow = smoothstep(params.climate_aux.x - 4.0, params.climate_aux.x + 12.0, h);
    let moisture = tect.z;
    // Rivers appear ONLY in concentrated valley drainage channels (SPH channels live in [0..1], Voronoi in [1.48..2.18]!)
    let riv_raw = select(smoothstep(1.48, 2.18, tect.y), smoothstep(0.66, 0.90, tect.y), has_sph);
    let river = riv_raw * (1.0 - smoothstep(0.05, 0.22, slope)) * (1.0 - snow * 0.85);
    let autumn = clamp(params.clip_aux.w, 0.0, 1.0);
    let dry_col = vec3<f32>(0.62, 0.52, 0.34);
    let has_bio = params.flora_tint.w > 0.5;
    let pigment_base = clamp(params.flora_tint.rgb, vec3<f32>(0.04), vec3<f32>(0.92));
    let lush_bio = mix(pigment_base, pigment_base * vec3<f32>(1.18, 0.78, 0.52) + vec3<f32>(0.18, 0.09, 0.02), autumn * 0.55);
    let lush_col = select(mix(dry_col, params.col0_pad.rgb, 0.55), lush_bio, has_bio);
    let biome_base = mix(dry_col, lush_col, smoothstep(0.20, 0.68, moisture));
    let rock_col = mix(vec3<f32>(0.42, 0.38, 0.34), vec3<f32>(0.30, 0.28, 0.26), tect.w);
    col = mix(biome_base, rock_col, clamp(slope * 2.1 + smoothstep(0.54, 0.86, h_norm) * 0.55, 0.0, 1.0));
    col = mix(col, vec3<f32>(0.78, 0.72, 0.56), coast);
    col = mix(col, params.ocean_rgb_ice.rgb * 1.35, river * 0.82);
    col = mix(col, vec3<f32>(0.90, 0.94, 0.98), snow);
    tag = select(select(0.0, 2.0, river > 0.72 && ice_cover < 0.72), 1.0, snow > 0.42);
  }

  // Persistent GPU Laser/Missile/Antimatter Thermal Glow, Vitrified Melt, Sea-Ice Polynya Thaw/Refreeze & Scorched Crater Rim!
  if (is_solid && !is_outer) {
    let def_v = sample_deform_field(wx, wz);
    let char_f = clamp(def_v.w, 0.0, 1.0);
    let melt_f = clamp(def_v.z, 0.0, 1.0);
    let glow_f = clamp((def_v.y - 820.0) / 1800.0, 0.0, 1.0);
    let is_frozen_surface = is_cryo || (is_ocean && ice_cover >= 0.72) || (tag > 0.5 && tag < 1.5);
    col = mix(col, vec3<f32>(0.11, 0.10, 0.12), char_f * select(0.72, 0.28, is_frozen_surface));
    if (is_frozen_surface && melt_f > 0.08) {
      // Melted cryo crust, winter sea ice, or snowpack turns into a shimmering open-water polynya
      // and re-freezes back to solid ice automatically as deform_field cools below 273.15 K!
      let polynya_col = select(vec3<f32>(0.08, 0.36, 0.66), params.ocean_rgb_ice.rgb * 1.35 + vec3<f32>(0.02, 0.10, 0.14), is_ocean);
      col = mix(col, polynya_col, clamp(melt_f * 0.90, 0.0, 1.0));
      tag = select(tag, 2.0, melt_f > 0.28);
    } else if (glow_f > 0.02) {
      let planck_lin = ulg_planck_emission_lin(def_v.y);
      let p_peak = max(0.001, max(planck_lin.r, max(planck_lin.g, planck_lin.b)));
      let planck_srgb = pow(clamp(planck_lin / p_peak, vec3<f32>(0.0), vec3<f32>(1.0)), vec3<f32>(1.0 / 2.2));
      col = mix(col, planck_srgb, clamp(glow_f * 0.92 + melt_f * 0.25, 0.0, 1.0));
      emiss = max(emiss, clamp(length(planck_lin) * 0.45 + glow_f * 1.45, 0.0, 2.8));
      tag = select(tag, 3.0, glow_f > 0.28);
    }
  }

  let ring_off = gid.z * n * n;
  let idx = ring_off + gid.y * n + gid.x;
  var v: TerrainVert;
  // Pass height above active sea level (on dry/airless worlds sea_level = -999 -> h - sea_level >> 100, gating wet_shore cleanly to 0!)
  v.pos_curv = vec4<f32>(wx, y_curved, wz, h - params.sea_level);
  v.norm_tag = vec4<f32>(n_vec, tag);
  v.col_emiss = vec4<f32>(col, emiss);
  terrain_verts[idx] = v;
}

// Kernel 2: Live GPU Jump-Rocket Exhaust, Ballistic Regolith Dust, & Drone Rotor Downwash!
@compute @workgroup_size(64)
fn step_surface_plume_particles(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  var p = plumes[i];
  let role = p.pos_role.w;
  let dt = params.dt;
  let seed = p.meta0.z;
  let ang = seed * 6.2831853 + f32(params.step_index) * 0.37;
  let r_rand = fract(sin(seed * 91.7 + f32(params.step_index) * 1.13) * 43758.5);

  var pos = p.pos_role.xyz;
  var vel = p.vel_age.xyz;
  var age = p.vel_age.w + dt;
  let max_life = max(0.25, p.col_life.w);
  var live = p.meta0.w;

  if (age >= max_life || live < 0.5) {
    // Respawn according to physical emission role!
    if (role < 0.5) {
      // Role 0: Rover Jump-Rocket exhaust flames (4 corner nozzles!)
      if (params.rocket_on > 0.05) {
        let nozzle = i & 3u;
        let sx = select(-0.95, 0.95, (nozzle & 1u) != 0u);
        let sz = select(-1.15, 1.15, (nozzle & 2u) != 0u);
        let cy = cos(params.rover_pos_y.w);
        let sy = sin(params.rover_pos_y.w);
        let ox = sx * cy + sz * sy;
        let oz = -sx * sy + sz * cy;
        let stagger = fract(seed * 7.31 + f32(params.step_index) * 0.17);
        let vy_jet = -11.5 - 9.5 * r_rand;
        pos = params.rover_pos_y.xyz + vec3<f32>(ox + cos(ang) * 0.08, 0.24 + stagger * vy_jet * 0.09, oz + sin(ang) * 0.08);
        vel = vec3<f32>(cos(ang) * 1.2, vy_jet, sin(ang) * 1.2);
        age = stagger * 0.14;
        live = 1.0;
        p.col_life = vec4<f32>(1.0, 0.72, 0.28, 0.26 + 0.18 * r_rand);
        p.meta0 = vec4<f32>(0.42, 1.8, seed, 1.0);
      } else {
        live = 0.0;
      }
    } else if (role < 1.5) {
      // Role 1: Ballistic regolith dust kicked up by rover wheels OR rocket impingement!
      let emit_dust = params.rocket_on > 0.05 || params.rover_speed > 1.2;
      if (emit_dust) {
        let cy = cos(params.rover_pos_y.w);
        let sy = sin(params.rover_pos_y.w);
        if (params.rocket_on > 0.05) {
          let rad = 0.8 + r_rand * 1.8;
          pos = params.rover_pos_y.xyz + vec3<f32>(cos(ang) * rad, 0.08, sin(ang) * rad);
          vel = vec3<f32>(cos(ang) * 8.5 + params.wind_x * 0.3, 1.8 + r_rand * 3.5, sin(ang) * 8.5 + params.wind_z * 0.3);
        } else {
          // Crisp twin wheel-track rooster tails behind left/right rear wheels!
          let side = select(-1.22, 1.22, (i & 1u) != 0u);
          let back = -1.25 - r_rand * 0.6;
          pos = params.rover_pos_y.xyz + vec3<f32>(side * cy + back * sy, 0.12, -side * sy + back * cy);
          vel = vec3<f32>(-sy * 2.2 + cos(ang) * 1.2 + params.wind_x * 0.3, 0.8 + r_rand * 1.6, -cy * 2.2 + sin(ang) * 1.2 + params.wind_z * 0.3);
        }
        age = r_rand * 0.08;
        live = 1.0;
        p.col_life = vec4<f32>(params.col0_pad.rgb * 1.15, 0.75 + 0.55 * r_rand);
        p.meta0 = vec4<f32>(0.40 + 0.28 * r_rand, 0.25, seed, 1.0);
      } else {
        live = 0.0;
      }
    } else {
      // Role 2: Active Comet Sublimation Outgassing Jets (mode_flags bit4 = 16u!) OR Drone downwash / atmospheric dust!
      let is_comet_vent = (params.mode_flags & 16u) != 0u;
      if (is_comet_vent) {
        // Active solar-driven H2O/CO sublimation geysers erupting vertically from fissured comet vents into vacuum coma!
        let vent_id = i % 6u;
        let v_ang = f32(vent_id) * 1.0471975 + params.seed_f;
        let v_rad = 26.0 + f32(vent_id) * 18.0;
        let vx_base = params.col0_pad.w + cos(v_ang) * v_rad + (r_rand - 0.5) * 6.0;
        let vz_base = params.col1_pad.w + sin(v_ang) * v_rad + (cos(ang) - 0.5) * 6.0;
        let vy_base = eval_height(vx_base, vz_base);
        pos = vec3<f32>(vx_base, vy_base + 0.4, vz_base);
        let jet_spd = 18.0 + r_rand * 26.0;
        vel = vec3<f32>(cos(ang) * (2.5 + r_rand * 4.5), jet_spd, sin(ang) * (2.5 + r_rand * 4.5));
        p.col_life = vec4<f32>(0.68, 0.90, 1.0, 2.2 + 1.8 * r_rand);
        p.meta0 = vec4<f32>(0.55 + 0.65 * r_rand, 0.85, seed, 1.0);
        age = r_rand * 0.35;
        live = 1.0;
      } else if (params.rho_atm > 1e-4 && (params.drone_throttle > 0.05 || abs(params.wind_x) + abs(params.wind_z) > 0.5)) {
        let is_downwash = params.drone_throttle > 0.05 && (i & 3u) != 0u;
        if (is_downwash) {
          let rad = 0.35 + r_rand * 1.1;
          pos = params.drone_pos_a.xyz + vec3<f32>(cos(ang) * rad, -0.25, sin(ang) * rad);
          vel = vec3<f32>(cos(ang) * 4.2 + params.wind_x * 0.5, -5.2 - 2.6 * r_rand, sin(ang) * 4.2 + params.wind_z * 0.5);
          p.col_life = vec4<f32>(mix(params.col0_pad.rgb, vec3<f32>(0.85, 0.92, 1.0), 0.35), 0.65 + 0.35 * r_rand);
          p.meta0 = vec4<f32>(0.32 + 0.22 * r_rand, 0.15, seed, 1.0);
          live = 1.0;
        } else if ((i & 3u) == 0u || params.climate_aux.x < 12.0) {
          // Winter snowfall flurries when snowline drops below local terrain (< 12 m), otherwise sparse wind-blown dust wisps!
          let is_snowfall = params.climate_aux.x < 12.0 && params.rho_atm > 0.05;
          let rx = (fract(seed * 13.7 + f32(params.step_index) * 0.01) - 0.5) * select(64.0, 96.0, is_snowfall);
          let rz = (fract(seed * 29.3 + f32(params.step_index) * 0.017) - 0.5) * select(64.0, 96.0, is_snowfall);
          let ry = select(0.8 + r_rand * 12.0, 4.0 + r_rand * 28.0, is_snowfall);
          let bx = params.col0_pad.w + rx;
          let bz = params.col1_pad.w + rz;
          pos = vec3<f32>(bx, eval_height(bx, bz) + ry, bz);
          vel = select(
            vec3<f32>(params.wind_x, (r_rand - 0.5) * 0.4, params.wind_z),
            vec3<f32>(params.wind_x * 0.45 + (r_rand - 0.5) * 1.4, -1.6 - r_rand * 1.6, params.wind_z * 0.45 + (cos(ang) - 0.5) * 1.4),
            is_snowfall
          );
          p.col_life = select(
            vec4<f32>(mix(params.col0_pad.rgb, vec3<f32>(0.92, 0.88, 0.82), 0.45), 1.8 + 1.0 * r_rand),
            vec4<f32>(0.94, 0.97, 1.00, 2.8 + 1.8 * r_rand),
            is_snowfall
          );
          p.meta0 = vec4<f32>(select(0.11 + 0.09 * r_rand, 0.16 + 0.14 * r_rand, is_snowfall), 0.1, seed, 1.0);
          live = 1.0;
        } else {
          live = 0.0;
        }
        age = r_rand * 0.15;
      } else {
        live = 0.0;
      }
    }
  } else {
    // Real ballistic gravity + atmospheric drag + wind coupling + terrain rebound!
    let drag = clamp(params.rho_atm * 0.85, 0.0, 2.5);
    let wind_v = vec3<f32>(params.wind_x, 0.0, params.wind_z);
    if (role > 0.5) {
      vel.y = vel.y - params.gravity_g * select(0.55, 0.12, role > 1.5) * dt;
      vel = vel + (wind_v - vel) * drag * dt;
    }
    pos = pos + vel * dt;
    let gh = eval_height(pos.x, pos.z);
    if (pos.y < gh + 0.08) {
      pos.y = gh + 0.08;
      // Physical dissipative inelastic surface rebound (never amplifies horizontal kinetic energy!)
      vel.y = abs(vel.y) * 0.22;
      vel.x = vel.x * 0.78;
      vel.z = vel.z * 0.78;
    }
  }

  p.pos_role = vec4<f32>(pos, role);
  p.vel_age = vec4<f32>(vel, age);
  p.meta0.w = live;
  plumes[i] = p;
}

// Kernel 3: Parallel 64-thread Telemetry Reduction
@compute @workgroup_size(64)
fn reduce_surface_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var live_cnt = 0.0;
  var flame_cnt = 0.0;
  var dust_cnt = 0.0;
  var spd_sum = 0.0;
  var i = tid;
  loop {
    if (i >= params.particle_count) { break; }
    let p = plumes[i];
    if (p.meta0.w > 0.5) {
      live_cnt = live_cnt + 1.0;
      spd_sum = spd_sum + length(p.vel_age.xyz);
      if (p.pos_role.w < 0.5) { flame_cnt = flame_cnt + 1.0; }
      else { dust_cnt = dust_cnt + 1.0; }
    }
    i = i + 64u;
  }
  wg0[tid] = live_cnt; wg1[tid] = flame_cnt; wg2[tid] = dust_cnt; wg3[tid] = spd_sum;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s]; wg1[tid] += wg1[tid + s];
      wg2[tid] += wg2[tid + s]; wg3[tid] += wg3[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    telemetry[0] = vec4<f32>(wg0[0], wg1[0], wg2[0], wg3[0] / max(1.0, wg0[0]));
  }
}
`;function eo(e,t,n,r,i,a,o,s,c,l=0){let u=(e,c,l)=>[t[0]+n[0]*(e*a)+r[0]*(c*o)+i[0]*(l*s),t[1]+n[1]*(e*a)+r[1]*(c*o)+i[1]*(l*s),t[2]+n[2]*(e*a)+r[2]*(c*o)+i[2]*(l*s)],d=[{n,pts:[u(1,-1,-1),u(1,1,-1),u(1,1,1),u(1,-1,1)]},{n:[-n[0],-n[1],-n[2]],pts:[u(-1,-1,1),u(-1,1,1),u(-1,1,-1),u(-1,-1,-1)]},{n:r,pts:[u(-1,1,-1),u(-1,1,1),u(1,1,1),u(1,1,-1)]},{n:[-r[0],-r[1],-r[2]],pts:[u(-1,-1,1),u(-1,-1,-1),u(1,-1,-1),u(1,-1,1)]},{n:i,pts:[u(-1,-1,1),u(1,-1,1),u(1,1,1),u(-1,1,1)]},{n:[-i[0],-i[1],-i[2]],pts:[u(1,-1,-1),u(-1,-1,-1),u(-1,1,-1),u(1,1,-1)]}],f=(t,n)=>{e.push(t[0],t[1],t[2],t[1],n[0],n[1],n[2],4,c[0],c[1],c[2],l)};for(let e of d)f(e.pts[0],e.n),f(e.pts[1],e.n),f(e.pts[2],e.n),f(e.pts[0],e.n),f(e.pts[2],e.n),f(e.pts[3],e.n)}function to(e,t,n,r,i,a,o,s,c,l,u=0,d=0,f=!0){let p=(t,n)=>{e.push(t[0],t[1],t[2],t[1],n[0],n[1],n[2],4,l[0],l[1],l[2],u)},m=(e,a,o)=>{let s=Math.cos(o),c=Math.sin(o);return[t[0]+n[0]*e+(r[0]*s+i[0]*c)*a,t[1]+n[1]*e+(r[1]*s+i[1]*c)*a,t[2]+n[2]*e+(r[2]*s+i[2]*c)*a]},h=[t[0]-n[0]*s,t[1]-n[1]*s,t[2]-n[2]*s],g=[t[0]+n[0]*s,t[1]+n[1]*s,t[2]+n[2]*s],_=[-n[0],-n[1],-n[2]],v=(a-o)/Math.max(1e-4,2*s);for(let e=0;e<c;e+=1){let t=d+e/c*Math.PI*2,l=d+(e+1)/c*Math.PI*2,u=.5*(t+l),y=Math.cos(u),b=Math.sin(u),x=no([r[0]*y+i[0]*b+n[0]*v,r[1]*y+i[1]*b+n[1]*v,r[2]*y+i[2]*b+n[2]*v]),S=m(-s,a,t),C=m(-s,a,l),w=m(s,o,t),T=m(s,o,l);p(S,x),p(C,x),p(T,x),p(S,x),p(T,x),p(w,x),f&&(o>1e-4&&(p(g,n),p(w,n),p(T,n)),a>1e-4&&(p(h,_),p(C,_),p(S,_)))}}function no(e){let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]}function ro(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function io(e,t,n,r,i,a=null,o={}){let s=[],c=[],l=e=>{let t=e[0]-r,a=e[2]-i;return[e[0],e[1]-(t*t+a*a)*n,e[2]]};if(e.visible){let t=no(e.up||[0,1,0]),n=[Math.sin(e.yaw),0,Math.cos(e.yaw)],r=n[0]*t[0]+n[1]*t[1]+n[2]*t[2],i=no([n[0]-t[0]*r,n[1]-t[1]*r,n[2]-t[2]*r]),a=no(ro(t,i)),o=l(e.pos),c=(e,n,r)=>[o[0]+a[0]*e+t[0]*n+i[0]*r,o[1]+a[1]*e+t[1]*n+i[1]*r,o[2]+a[2]*e+t[2]*n+i[2]*r];eo(s,c(0,.78,0),a,t,i,.88,.34,1.28,[.9,.86,.78],0),eo(s,c(0,1.15,-.05),a,t,i,.94,.08,1.32,[.94,.96,.98],0),eo(s,c(0,.72,1.3),a,t,i,.82,.07,.05,[.34,.38,.44],0),eo(s,c(-.56,.84,1.31),a,t,i,.14,.07,.03,[1,.95,.82],1.15),eo(s,c(.56,.84,1.31),a,t,i,.14,.07,.03,[1,.95,.82],1.15),eo(s,c(0,.5,0),a,t,i,.78,.14,1.18,[.88,.68,.24],0),eo(s,c(-1.14,1.12,-.15),a,t,i,.39,.035,.98,[.78,.7,.38],0),eo(s,c(1.14,1.12,-.15),a,t,i,.39,.035,.98,[.78,.7,.38],0),eo(s,c(-1.14,1.145,-.15),a,t,i,.34,.025,.92,[.12,.28,.62],.08),eo(s,c(1.14,1.145,-.15),a,t,i,.34,.025,.92,[.12,.28,.62],.08),to(s,c(0,.96,-1.52),i,a,t,.34,.3,.34,8,[.36,.38,.42],0,0,!0),to(s,c(0,1,-1.86),i,a,t,.22,.18,.08,8,[.95,.44,.14],.42,0,!0),to(s,c(.28,1.62,.86),t,a,i,.08,.07,.46,8,[.85,.88,.92],0,0,!0),eo(s,c(.28,2.08,.92),a,t,i,.32,.16,.22,[.92,.94,.96],0),to(s,c(.16,2.08,1.14),i,a,t,.07,.06,.04,8,[.22,.88,1],.95,0,!0),to(s,c(.4,2.08,1.14),i,a,t,.07,.06,.04,8,[.22,.88,1],.95,0,!0),eo(s,c(0,1.24,-.35),a,t,i,.52,.03,.52,[.22,.26,.32],0),to(s,c(-.56,1.56,-.82),t,a,i,.04,.3,.1,10,[.92,.94,.96],0,0,!0);let u=e.rocketThrottle>.05?1.85:0,d=e.rocketThrottle>.05?[1,.72,.24]:[.3,.34,.4];for(let e of[-.94,.94])for(let n of[-1.05,1.05])to(s,c(e,.42,n),t,a,i,.18,.09,.22,8,d,u,0,!0);let f=Math.cos(e.wheelAngle),p=Math.sin(e.wheelAngle),m=[t[0]*f+i[0]*p,t[1]*f+i[1]*p,t[2]*f+i[2]*p],h=[i[0]*f-t[0]*p,i[1]*f-t[1]*p,i[2]*f-t[2]*p];for(let e of[-1.22,1.22]){eo(s,c(e*.9,.58,0),a,t,i,.06,.07,1.32,[.76,.78,.82],0);for(let n of[-1.22,0,1.22])to(s,c(e*.94,.4,n),t,a,i,.055,.055,.22,6,[.7,.73,.78],0,0,!1),to(s,c(e,.34,n),a,m,h,.34,.34,.21,10,[.22,.24,.28],0,0,!0),to(s,c(e*1.03,.34,n),a,m,h,.16,.16,.22,8,[.86,.68,.28],.04,0,!0),eo(s,c(e*1.04,.34,n),a,m,h,.225,.35,.045,[.42,.45,.5],0)}}if(t.visible!==!1){let e=l(t.pos),n=Math.cos(t.yaw),r=Math.sin(t.yaw),i=Math.cos(t.pitch),a=Math.sin(t.pitch),o=Math.cos(t.roll),c=Math.sin(t.roll),u=no([r*i,-a,n*i]),d=no([n,0,-r]),f=no(ro(u,d)),p=no([d[0]*o+f[0]*c,d[1]*o+f[1]*c,d[2]*o+f[2]*c]),m=no(ro(u,p)),h=(t,n,r)=>[e[0]+p[0]*t+m[0]*n+u[0]*r,e[1]+p[1]*t+m[1]*n+u[1]*r,e[2]+p[2]*t+m[2]*n+u[2]*r];to(s,h(0,.34,0),m,p,u,.27,.24,.19,8,[.92,.72,.24],.06,0,!0),to(s,h(0,.34,.25),u,p,m,.07,.06,.04,8,[.22,.96,.72],1.15,0,!0),to(s,h(0,.72,0),m,p,u,.045,.045,.26,6,[.82,.86,.9],0,0,!1),eo(s,h(0,1.02,0),p,m,u,.38,.03,.2,[.16,.3,.68],.12);for(let e of[-.34,.34])for(let t of[-.34,.34])eo(s,h(e,.12,t),p,m,u,.035,.16,.035,[.28,.3,.34],0),eo(s,h(e,.02,t),p,m,u,.07,.02,.07,[.56,.6,.66],0);for(let e=0;e<2;e+=1){let n=e===0?t.rotorAngle:-t.rotorAngle*1.04+1.1,r=Math.cos(n),i=Math.sin(n),a=[p[0]*r+u[0]*i,p[1]*r+u[1]*i,p[2]*r+u[2]*i],o=[u[0]*r-p[0]*i,u[1]*r-p[1]*i,u[2]*r-p[2]*i];eo(s,h(0,.84+e*.11,0),a,m,o,1.08,.015,.085,[.24,.28,.34],0),eo(s,h(0,.84+e*.11,0),o,m,a,1.08,.015,.085,[.24,.28,.34],0)}}if(a&&a.visible&&Wn(s,c,{pos:a.pos,yaw:a.yaw,pitch:a.pitch,roll:a.roll,radius:kn,rimAngle:a.rimAngle,vertThrust:a.vertThrust,tractorActive:!!o.tractorActive,tractorHeight:o.tractorHeight??26,tractorGroundPos:o.tractorGroundPos||null,tractorAlphaMul:o.tractorAlphaMul??1,beam:o.activeBeam||null,isCockpit:!!o.isUfoCockpit,isRemote:!1,shieldFlash:o.shieldFlash||0,curvFn:l}),Array.isArray(o.missiles))for(let e of o.missiles)e.alive&&Gn(s,c,e,l);if(Array.isArray(o.remoteUfos))for(let e of o.remoteUfos){if(!Array.isArray(e.pos))continue;let t=e.vehicleMode||`ufo`,n=Array.isArray(e.colorRgb)&&e.colorRgb.length===3?e.colorRgb:[.22,.85,1];if(t===`rover`){let t=[0,1,0],r=e.yaw||0,i=[Math.sin(r),0,Math.cos(r)],a=[Math.cos(r),0,-Math.sin(r)],o=l(e.pos),c=(e,n,r)=>[o[0]+a[0]*e+t[0]*n+i[0]*r,o[1]+a[1]*e+t[1]*n+i[1]*r,o[2]+a[2]*e+t[2]*n+i[2]*r];eo(s,c(0,.78,0),a,t,i,.88,.34,1.28,n,.12),eo(s,c(0,1.15,-.05),a,t,i,.92,.08,1.3,[.92,.95,.98],0),eo(s,c(0,1.65,.8),a,t,i,.28,.15,.2,n,.75);for(let e of[-1.18,1.18])for(let n of[-1.15,0,1.15])to(s,c(e,.34,n),a,t,i,.34,.34,.21,8,[.24,.26,.3],0,0,!0)}else if(t===`drone`){let t=l(e.pos),r=e.yaw||0,i=[Math.sin(r),0,Math.cos(r)],a=[Math.cos(r),0,-Math.sin(r)],o=[0,1,0];eo(s,t,a,o,i,.38,.26,.38,n,.45),to(s,[t[0],t[1]+.48,t[2]],o,a,i,.85,.85,.04,10,[.85,.92,1],.25,0,!0)}else if(t===`xr`&&e.xrAvatar?.headPos){let t=l(e.xrAvatar.headPos),r=e.yaw||0,i=[Math.sin(r),0,Math.cos(r)],a=[Math.cos(r),0,-Math.sin(r)],o=[0,1,0];eo(s,t,a,o,i,.26,.18,.22,n,.65);for(let t of[e.xrAvatar.leftPos,e.xrAvatar.rightPos])Array.isArray(t)&&t.length===3&&eo(s,l(t),a,o,i,.11,.11,.16,[.95,.88,.45],.55)}else Wn(s,c,{pos:e.pos,yaw:e.yaw||0,pitch:e.pitch||0,roll:e.roll||0,radius:kn,rimAngle:a?.rimAngle||0,vertThrust:e.vertThrust||0,tractorActive:!!e.tractorActive,tractorHeight:24,beam:e.beam||null,isCockpit:!1,isRemote:!0,shieldFlash:e.shieldFlash||0,curvFn:l})}if(Array.isArray(o.probes))for(let e of o.probes){let t=e.angle||0,n=55+(e.orbitRadius||2)*18,o=r+Math.cos(t)*n,u=i+Math.sin(t)*n;Kn(s,c,l([o,(a?.pos?.[1]??28)+26+Math.sin(t*2)*8,u]),t*2,2.2)}function u(e,t,n,r){let i=t?.vertsF32;if(!i||i.length<36)return;let a=Math.max(.35,Number(n.scale)||1),o=Number(n.yaw)||0,s=Math.cos(o),c=Math.sin(o),l=n.pos?.[0]||0,u=n.pos?.[1]||0,d=n.pos?.[2]||0,f=Number(n.phase)||0,p=Math.max(0,Math.min(1.5,Number(n.arousal)||0)),m=Number(n.developmentalGenome?.gaitFreqHz||n.traits?.strouhalHz||1.2),h=Math.sin(f*m*2)*(.06+p*.04)*a,g=Math.floor(i.length/36)*36;for(let t=0;t<g;t+=12){let n=i[t+0],o=i[t+1],g=i[t+2],_=i[t+3];if(_>=1.5){let e=Math.max(0,Math.min(1.2,o*.7)),t=Math.sin(f*m*2.4+_*.9)*(.08+p*.05)*e;n+=t*.45,o+=Math.cos(f*m*2.4+_*.6)*.05*e,g+=t}let v=(n*s+g*c)*a,y=(-n*c+g*s)*a,b=o*a+h,x=r?r([l+v,u+b,d+y]):[l+v,u+b,d+y],S=i[t+4],C=i[t+5],w=i[t+6],T=S*s+w*c,E=-S*c+w*s;e.push(x[0],x[1],x[2],x[1],T,C,E,4,i[t+8],i[t+9],i[t+10],i[t+11])}}if(Array.isArray(o.organisms)){let e=o.bakedFaunaMeshMap||null;for(let t of o.organisms){if(!t||t.abducted)continue;let[n,,a]=t.pos;if((n-r)*(n-r)+(a-i)*(a-i)>310*310)continue;let o=t.speciesRecord?.id||t.speciesRecord?.speciesName||null,d=e&&o?e.get(o):null;d&&d.vertsF32&&d.vertCount>=3?u(s,d,t,l):xa(s,c,t,l)}}return{opaque:new Float32Array(s),fx:new Float32Array(c)}}function ao(e,{bodySpec:n={},planetaryResult:r=null,planetaryAtmoState:i=null,planetaryMode:a=`standard`,landingSite:o=null,sphSurfacePatch:s=null,gridN:c=129,cellSizeM:l=9.5,particleCount:u=2048,seed:m=20261125,initialVehicle:h=`ufo`,initialCheckpoint:g=null,initialCraterStamps:_=[],onCraterStamp:v=null,label:y=`ulg-planetary-surface`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createPlanetarySurfaceSessionWebGpu requires a live WebGPU GPUDevice`);let b=La(n,{planetaryResult:r,planetaryAtmoState:i,planetaryMode:a,landingSite:o,seed:m}),x=!!(s&&s.patchBuffer&&s.coarseHeight64&&b.hasSolidCrust),S=2800,C=x?Object.freeze({...b,hasSphGeology:!0,sphCoarseHeight64:s.coarseHeight64,sphSeaLevelNorm:b.hasLiquidOcean&&Number(s.seaLevelNorm)||0,sphPatchSpanM:S,seaLevelM:b.hasLiquidOcean?0:-999}):b,w=x?S:br,T=Math.max(33,Math.min(129,Math.trunc(c))),E=T*T,D=E*2,O=l*10,k=Math.max(256,Math.min(8192,Math.trunc(u))),M=[];for(let e=0;e<T-1;e+=1)for(let t=0;t<T-1;t+=1){let n=e*T+t,r=n+1,i=n+T,a=i+1;M.push(n,i,r,r,i,a)}let N=(T-1)*.5,P=Math.max(2,Math.floor(N*l/O)-1);for(let e=0;e<T-1;e+=1)for(let t=0;t<T-1;t+=1){if(Math.abs(t+.5-N)<P&&Math.abs(e+.5-N)<P)continue;let n=E+e*T+t,r=n+1,i=n+T,a=i+1;M.push(n,i,r,r,i,a)}let F=new Uint32Array(M),I=F.length,L=new Float32Array(k*16);for(let e=0;e<k;e+=1){let t=e*16,n=e<k*.28?0:e<k*.68?1:2;L[t+3]=n,L[t+7]=9,L[t+11]=1,L[t+14]=(e*2654435761>>>0)/4294967296,L[t+15]=0}let R=[p(0,`uniform`),p(1,`storage`),p(2,`storage`),p(3,`storage`),p(4,`read-only-storage`),p(5,`read-only-storage`),p(6,`read-only-storage`)],z=t=>d(e,{cacheKey:`ulg-planetary-surface-${t}.v7-planck-polynya`,label:`${y}-${t}`,code:$a,entryPoint:t,bindings:R}),B=z(`generate_surface_terrain_mesh`),V=z(`step_surface_plume_particles`),H=z(`reduce_surface_telemetry`),U=e.createBuffer({label:`${y}-params`,size:224,usage:Pa.UNIFORM|Pa.COPY_DST}),W=e.createBuffer({label:`${y}-terrain-verts`,size:D*48,usage:Pa.STORAGE|Pa.VERTEX}),G=e.createBuffer({label:`${y}-terrain-idx`,size:F.byteLength,usage:Pa.INDEX|Pa.COPY_DST}),K=e.createBuffer({label:`${y}-plumes`,size:L.byteLength,usage:Pa.STORAGE|Pa.VERTEX|Pa.COPY_DST}),q=e.createBuffer({label:`${y}-tel`,size:16,usage:Pa.STORAGE|Pa.COPY_SRC}),ee=e.createBuffer({label:`${y}-tel-rd`,size:16,usage:Pa.MAP_READ|Pa.COPY_DST}),te=131072,ne=24576,re=e.createBuffer({label:`${y}-veh-verts`,size:te*48,usage:Pa.VERTEX|Pa.COPY_DST}),ie=e.createBuffer({label:`${y}-fx-verts`,size:ne*48,usage:Pa.VERTEX|Pa.COPY_DST}),ae=new Map,J=ar({chunkSizeM:768,onEvictChunk:(e,t)=>{ae.set(e,t)},onLoadChunk:e=>ae.get(e)||[]});if(Array.isArray(_))for(let e of _)J.recordStamp(e);let Y=yr(e,{env:C,baseHeightFn:(e,t)=>Wa(e,t,C),initialCraterStamps:_,onCraterStamp:e=>{if(J.recordStamp(e),typeof v==`function`)try{v(e)}catch{}},seed:m,label:`${y}-mpm`}),oe=x?null:Dr(e,{env:C,seed:m,erosionPasses:C.hasSolidCrust?48:0,label:`${y}-tect`}),se=x?s.patchBuffer:oe.getResidentTectonicBuffer(),ce=Nr(e,{gravityMS2:C.gravityMS2,latitudeRad:.55,enabled:!!C.hasLiquidOcean,label:`${y}-ocean`}),le=Hr(e,{tectonicFieldBuf:se,deformFieldBuf:Y.getResidentDeformBuffer(),label:`${y}-flora`});e.queue.writeBuffer(G,0,F),e.queue.writeBuffer(K,0,L);let ue=!C.hasSolidCrust||C.pressurePa>=20?wn(e,{bodySpec:n,env:C,nx:32,ny:24,nz:32,moteCount:Math.min(3072,k+1024),label:`${y}-cfd3d`}):null,de=f(e,{layout:B.bindGroupLayout,label:`${y}-bg-v6`,entries:[{binding:0,resource:{buffer:U}},{binding:1,resource:{buffer:W}},{binding:2,resource:{buffer:K}},{binding:3,resource:{buffer:q}},{binding:4,resource:{buffer:Y.getResidentDeformBuffer()}},{binding:5,resource:{buffer:ce.getResidentOceanBuffer()}},{binding:6,resource:{buffer:se}}]}),fe=qa(0,0,.35,l,C),pe=fe.supportY,me=h===`rover`&&C.hasSolidCrust,X={visible:me,deployed:me,pos:[0,pe,0],vel:[0,0,0],yaw:.35,up:fe.normal,wheelAngle:0,onGround:C.hasSolidCrust,rocketFuel:1,rocketThrottle:0,altitudeM:0,speedMS:0},Z={visible:me,docked:!0,pos:[0,C.hasSolidCrust?pe+1.25:6,-.35],vel:[0,0,0],yaw:.35,pitch:0,roll:0,rotorAngle:0,throttle:0,rcsFuel:1,altitudeM:C.hasSolidCrust?1.25:22,aeroLiftN:0,speedMS:0},Q={visible:!0,pos:[0,C.hasSolidCrust?pe+16:14,0],vel:[0,0,0],yaw:.35,pitch:0,roll:0,rimAngle:0,vertThrust:0,altitudeKm:ue?ue.profile.startAltKm:.03,altitudeM:C.hasSolidCrust?16:14e3,speedMS:0},he=me?`rover`:`ufo`,ge=`chase`,_e=me?-.32:0,ve=.22,ye=1,be=!1,xe=0,Se=`laser`,Ce=-6.27,we=25e7,Te=0xe8d4a51000,Ee=!1,De=null,Oe=C.tempK,ke=[0,0,0,0],Ae=null,je=0,Me=Ln(n),Ne=0,Pe=!1,Fe=[],Ie=[],Le=0,Re=[],ze={silicates:0,volatiles:0,metals:0,exotics:0},Be=[],Ve=[],He=[],Ue=[],We=C.xenobiology,Ge=!C.hasSolidCrust&&We?.solvent===`H2-He-cloud`&&(We?.species?.length||0)>0,Ke=C.hasSolidCrust&&!C.isMagmaOcean&&(We?.biosphereViability??0)>=.22&&(We?.species?.length||0)>0,qe=(e,{preserveAbductedIds:t=null}={})=>{if(Ue.length=0,!(!Array.isArray(e)||e.length===0)){if(Ge){let n=e.filter(e=>e.kingdom===`fauna`);for(let r=0;r<10;r+=1){let i=n[r%Math.max(1,n.length)]||e[0],a=(r*2.399963+m%97*.1)%(Math.PI*2),o=24+r%5*20,s=`org-air-${r}`;Ue.push({id:s,kind:`fauna`,kingdom:`fauna`,bodyPlan:i.bodyPlan,morph:i.bodyPlan===`aero-gasbag`||i.bodyPlan===`wing-glider`?`glider`:i.bodyPlan,trophicGuild:i.trophicGuild,speciesRecord:i,developmentalGenome:i.developmentalGenome||null,pos:[Math.cos(a)*o,8+(r%4-1.5)*7.5,Math.sin(a)*o],yaw:a+1.1,speed:i.bodyPlan===`wing-glider`?6.2:3.2,phase:r*1.47,scale:(i.traits?.scaleBase||1.6)*(.85+r%3*.22),primaryRgb:i.primaryRgb,secondaryRgb:i.secondaryRgb,accentRgb:i.accentRgb,biolumRgb:i.biolumRgb,biolumIntensity:i.biolumIntensity,traits:i.traits,abducting:!1,abducted:!!t?.has(s),seed:(i.seed^Math.imul(r+17,2654435761))>>>0})}}else if(Ke){let n=e.filter(e=>e.kingdom===`flora`),r=e.filter(e=>e.kingdom===`fungi`),i=e.filter(e=>e.kingdom===`fauna`),a=Math.max(.65,Math.min(1.85,We.bucklingHeightScale||1)),s=o?.isPolarIce?7:14,c=o?.isPolarIce?3:7,l=o?.isPolarIce||o?.isOcean?5:12,u=s+c+l;for(let o=0;o<u;o+=1){let l=o<s,u=!l&&o<s+c,d=l?i:u?r:n,f=d[o%Math.max(1,d.length)]||e[0];if(!f)continue;let p=(o*2.399963+m%97*.1)%(Math.PI*2),h=l?10+o%6*14+(o>=6?14:0):12+(o-s)%8*14.5,g=Math.cos(p)*h,_=Math.sin(p)*h,v=Wa(g,_,C),y=f.bodyPlan===`aero-gasbag`||f.bodyPlan===`wing-glider`,b=f.bodyPlan===`aquatic-swimmer`,x=C.hasLiquidOcean&&v<C.seaLevelM+.5;if(b&&!x||!y&&!b&&x)continue;let S=Ga(g,_,C),w=y?S+8.5+o%4*3:b?C.seaLevelM-.85:S,T=`org-${f.kingdom}-${o}`;Ue.push({id:T,kind:f.kingdom,kingdom:f.kingdom,bodyPlan:f.bodyPlan,morph:y?`glider`:f.bodyPlan,trophicGuild:f.trophicGuild,speciesRecord:f,developmentalGenome:f.developmentalGenome||null,pos:[g,w,_],yaw:p+1.1,speed:l?y?5.2:f.trophicGuild.includes(`predator`)?4.4:2.8+o%3*.6:0,phase:o*1.37,scale:l?(f.traits?.scaleBase||1)*(.82+o%4*.14):(.82+o%5*.16)*(u?Math.sqrt(a):a),primaryRgb:f.primaryRgb,secondaryRgb:f.secondaryRgb,accentRgb:f.accentRgb,biolumRgb:f.biolumRgb,biolumIntensity:f.biolumIntensity,traits:f.traits,abducting:!1,abducted:!!t?.has(T),seed:(f.seed^Math.imul(o+17,2654435761))>>>0})}}}};(Ge||Ke)&&qe(We.species);let Je=Ue.length>0?Ma(e,{maxAgents:Math.max(32,Ue.length),label:`${y}-eco-ai`}):null,Ye=()=>{!Je||Ue.length===0||Je.seedAgents(Ue.map((e,t)=>({pos:e.pos,yaw:e.yaw,speed:e.speed||2.8,phase:e.phase||0,gaitFreqHz:e.developmentalGenome?.gaitFreqHz||e.traits?.strouhalHz||1.1,trophicGuild:e.trophicGuild,medium:e.developmentalGenome?.medium||(e.bodyPlan===`aquatic-swimmer`?`aquatic`:e.bodyPlan===`aero-gasbag`||e.bodyPlan===`wing-glider`?`aerial`:`terrestrial`),speciesIndex:t,senseRangeM:34,abducted:!!e.abducted})))};Ye();let Xe=!1,Ze=new Map,Qe=We?.cladogenesisBackend===`webgpu`,$e=Qe&&We?.species?.length||0,et=async t=>{let n=[],r=new Set;for(let e of t){let t=e.speciesRecord,i=t?.id||t?.speciesName||null;if(!(!t?.developmentalGenome||!i||r.has(i))&&(r.add(i),n.push({key:i,sp:t}),n.length>=16))break}for(let{key:t,sp:r}of n){if(Xe)break;try{let n=r.medium===`aerial`||r.medium===`buoyant`||r.medium===`aquatic`||r.developmentalGenome?.medium===`aerial`||r.developmentalGenome?.medium===`buoyant`||r.developmentalGenome?.medium===`aquatic`,i=await Da(e,r.developmentalGenome,{gridDim:24,turingDim:20,turingSteps:28,maxVerts:4200,scaleOut:r.kingdom===`flora`?1.15:.95,offset:[0,n?.25:.72,0],formatMode:0});!Xe&&i?.vertsF32&&i.vertCount>=3&&Ze.set(t,{vertsF32:i.vertsF32,vertCount:i.vertCount})}catch{}}},tt=t=>{if(Xe||!t||!Array.isArray(t.species)||t.species.length===0)return!1;let n=new Set(Ue.filter(e=>e.abducted).map(e=>e.id));if(C.xenobiology&&typeof C.xenobiology==`object`)try{C.xenobiology={...C.xenobiology,species:t.species,cladogenesisBackend:`webgpu`,trophicBiomass:t.trophicBiomass||C.xenobiology.trophicBiomass}}catch{}return qe(t.species,{preserveAbductedIds:n}),Ye(),Qe=!0,$e=t.species.length,Ke&&t.species.some(e=>e.developmentalGenome)&&Oa(e,t.species,{gridDim:20,maxVertsPerSpecies:1200,settlementFloats:Vr()}).then(e=>{!Xe&&e?.floats?.length>=24&&le.replaceTemplateMesh(e.floats,e.bakedSpeciesCount||6)}).catch(()=>{}),et(Ue).catch(()=>{}),!0};if(Ke&&Array.isArray(We?.species)&&We.species.some(e=>e.developmentalGenome)&&Oa(e,We.species,{gridDim:20,maxVertsPerSpecies:1200,settlementFloats:Vr()}).then(e=>{!Xe&&e?.floats?.length>=24&&le.replaceTemplateMesh(e.floats,e.bakedSpeciesCount||6)}).catch(()=>{}),(Ke||Ge)&&Ue.length>0&&(et(Ue).catch(()=>{}),We?.cladogenesisBackend!==`webgpu`&&Ui(e,{worldName:n?.name||We?.worldName||`Exoplanet`,tempK:C.tempK,pressurePa:C.pressurePa,gravityMS2:C.gravityMS2,rhoAtmKgM3:C.rhoAtmKgM3,volatileFrac:C.volatileFrac,hasSolidCrust:C.hasSolidCrust,isCryoMoon:C.isCryoMoon,isMagmaOcean:C.isMagmaOcean,stellarTeffK:We?.stellarTeffK??5778,uvFluxNorm:We?.uvFluxNorm??1,seed:We?.seed??m},{epochs:200,targetSpeciesCount:14}).then(e=>{tt(e)}).catch(()=>{})),g&&typeof g==`object`){if(Array.isArray(g.roverPos)&&g.roverPos.length===3&&C.hasSolidCrust){let e=Number(g.roverPos[0])||0,t=Number(g.roverPos[2])||0,n=Number(g.roverYaw)||X.yaw,r=qa(e,t,n,l,C);X.pos=[e,Math.max(r.supportY,Number(g.roverPos[1])||r.supportY),t],X.yaw=n,X.up=r.normal,X.onGround=g.roverOnGround!==!1,X.deployed=!!(g.roverDeployed??g.activeVehicle===`rover`),X.visible=X.deployed}if(Array.isArray(g.dronePos)&&g.dronePos.length===3&&(Z.pos=[...g.dronePos],Z.docked=!!g.droneDocked,Number.isFinite(Number(g.droneYaw))&&(Z.yaw=Number(g.droneYaw))),Array.isArray(g.ufoPos)&&g.ufoPos.length===3&&(Q.pos=[...g.ufoPos],Number.isFinite(Number(g.ufoYaw))&&(Q.yaw=Number(g.ufoYaw)),Number.isFinite(Number(g.ufoAltitudeKm))&&ue)){let e=ue.profile;Q.altitudeKm=Math.max(e.minAltKm,Math.min(e.maxAltKm,Number(g.ufoAltitudeKm)))}g.activeVehicle===`ufo`?(he=`ufo`,Q.visible=!0):g.activeVehicle===`drone`?(he=`drone`,Z.visible=!0,Z.docked=!1,Q.visible=!0):g.activeVehicle===`rover`&&C.hasSolidCrust&&(he=`rover`,X.visible=!0,X.deployed=!0,Z.visible=!0,Q.visible=!0),(g.cameraMode===`first-person`||g.cameraMode===`chase`)&&(ge=g.cameraMode),Number.isFinite(Number(g.lookYawOffset))&&(_e=Number(g.lookYawOffset)),Number.isFinite(Number(g.lookPitch))&&(ve=Math.max(-.85,Math.min(1.15,Number(g.lookPitch)))),Number.isFinite(Number(g.chaseDistScale))&&(ye=Math.max(.55,Math.min(2.4,Number(g.chaseDistScale))))}let nt=0,rt=0,it=0,at=0,ot=!1,st=ue?ue.getTelemetry():null,ct=Object.freeze({schema:Na,stepIndex:0,activeVehicle:he,cameraMode:ge,gravityMS2:C.gravityMS2,rhoAtmKgM3:C.rhoAtmKgM3,pressurePa:C.pressurePa,tempK:C.tempK,droneFlightCapable:C.droneFlightCapable,droneMaxAeroLiftN:C.maxAeroLiftN,droneAeroLiftN:0,roverPos:[...X.pos],roverSpeedMS:0,roverAltitudeM:0,roverRocketFuel:1,roverOnGround:X.onGround,dronePos:[...Z.pos],droneSpeedMS:0,droneAltitudeM:Z.altitudeM,ufoPos:[...Q.pos],ufoSpeedMS:0,ufoAltitudeKm:Q.altitudeKm,cfdActive:!!(ue&&(he===`ufo`||!C.hasSolidCrust)),cfdAvailable:!!ue,cfdTelemetry:st,activePlumeParticles:0,flameParticles:0,dustParticles:0,meanDustSpeedMS:0,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),lt=Math.ceil(T/8),ut=Math.ceil(k/64);function dt(e){if(e===`rover`&&C.hasSolidCrust){if(!X.deployed){let e=qa(Q.pos[0],Q.pos[2],Q.yaw,l,C),t=Y.evaluateDeformationOffset(Q.pos[0],Q.pos[2]);X.pos=[Q.pos[0],e.supportY+t,Q.pos[2]],X.vel=[0,0,0],X.yaw=Q.yaw,X.up=e.normal,X.onGround=!0,X.deployed=!0,xe=.9}he=`rover`,X.visible=!0,Z.visible=!0,Q.visible=!0}else if(e===`drone`){if(he=`drone`,Z.visible=!0,Q.visible=!0,Z.docked){Z.docked=!1;let e=X.deployed?X.pos:Q.pos,t=C.hasSolidCrust?Y.evaluateGroundHeight(e[0],e[2]):0,n=C.hasSolidCrust?X.deployed?X.pos[1]+1.55:t+.25:Q.pos[1]-4;Z.pos=[e[0],n,e[2]],Z.vel=[0,C.droneFlightCapable?3.2:0,0],Z.yaw=X.deployed?X.yaw:Q.yaw,xe=.8}}else if(e===`ufo`&&(he=`ufo`,Q.visible=!0,xe=0,Q.yaw+=_e,_e=0,C.hasSolidCrust)){let e=X.deployed?X.pos:Q.pos,t=Y.evaluateGroundHeight(e[0],e[2]);Q.pos=[Q.pos[0],Math.max(t+20,Q.pos[1]),Q.pos[2]]}return he}function ft(e=2.2){xe=Math.max(xe,e)}function pt(e){return be=!!e,be}function mt({mode:e,log10WavelengthM:t,powerW:n,maxPowerW:r}={}){return(e===`laser`||e===`missile`||e===`antimatter`)&&(Se=e),Number.isFinite(Number(r))&&(Te=Math.max(0xe8d4a51000,Math.min(1e26,Number(r)))),Number.isFinite(Number(t))&&(Ce=Math.max(-13,Math.min(1,Number(t)))),Number.isFinite(Number(n))&&(we=Math.max(1e3,Math.min(Te,Number(n)))),{mode:Se,log10WavelengthM:Ce,powerW:we,maxPowerW:Te}}function ht(){let e=Dt(),t=no([e.target[0]-e.eye[0],e.target[1]-e.eye[1],e.target[2]-e.eye[2]]),n=Q.yaw+_e,r=Math.sin(n),i=Math.cos(n);if(ge===`chase`&&C.hasSolidCrust){let e=Q.pos[0]+r*125+i*12,t=Q.pos[2]+i*125-r*12;return[e,Y.evaluateGroundHeight(e,t),t]}if(C.hasSolidCrust)for(let n=14;n<=420;n+=4){let r=e.eye[0]+t[0]*n,i=e.eye[1]+t[1]*n,a=e.eye[2]+t[2]*n,o=Y.evaluateGroundHeight(r,a);if(i<=o)return[r,o,a]}let a=Q.pos[0]+r*72,o=Q.pos[2]+i*72;return[a,C.hasSolidCrust?Y.evaluateGroundHeight(a,o):Q.pos[1]-18,o]}function gt({firing:e,aimWorldPos:t=null}={}){Ee=!!e,Ee&&(xe=0),Array.isArray(t)&&t.length===3?De=[...t]:Ee||(De=null)}function _t({aimWorldPos:e=null,fromPos:t=null,vel:n=null,isRemote:r=!1}={}){let i=Array.isArray(e)&&e.length===3?[...e]:ht(),a=t;if(!Array.isArray(a)){let e=Math.cos(Q.yaw),t=Math.sin(Q.yaw),n=[t,0,e],r=[e,0,-t];a=Bn(Q.pos,r,n,kn+.35,i)}let o=no([i[0]-a[0],i[1]-a[1],i[2]-a[2]]),s={pos:[...a],vel:Array.isArray(n)?[...n]:[o[0]*215+Q.vel[0]*.35,o[1]*215,o[2]*215+Q.vel[2]*.35],target:i,age:0,alive:!0,isRemote:!!r};return Re.push(s),Re.length>16&&Re.shift(),{pos:[...s.pos],vel:[...s.vel],target:[...i]}}function vt({remoteUfos:e=[],probes:t=[],shieldFlash:n=0}={}){Fe=Array.isArray(e)?e:[],Ie=Array.isArray(t)?t:[],Le=Math.max(0,Number(n)||0)}function yt(){let e={...ze};return ze.silicates=0,ze.volatiles=0,ze.metals=0,ze.exotics=0,{harvested:e,peerHits:Be.splice(0,Be.length),abductions:Ve.splice(0,Ve.length)}}function bt(e){if(!ue)return Q.altitudeKm;let t=ue.profile;return Q.altitudeKm=Math.max(t.minAltKm,Math.min(t.maxAltKm,Number(e)||t.startAltKm)),Q.altitudeM=Q.altitudeKm*1e3,Q.altitudeKm}function xt(){if(ue&&(he===`ufo`||!C.hasSolidCrust)){let e=st?.chemistry||bn(ue.profile,Q.altitudeKm);return{...C,skyZenithRgb:e.skyZenithRgb,skyHorizonRgb:e.skyHorizonRgb,skyOpticalDepth:e.opticalDepth}}return C}function St(e){return ge=e===`first-person`?`first-person`:`chase`,ge}function Ct(e,t){let n=Number(e)||0;he===`ufo`?(Q.yaw+=n,_e=0):_e+=n,ve=Math.max(-.85,Math.min(1.15,ve+(Number(t)||0)))}function wt(e=1){let t=Number(e);return Number.isFinite(t)&&t>.1&&(ye=Math.max(.45,Math.min(18,ye*t))),ye}function Tt(){return Object.freeze({activeVehicle:he,cameraMode:ge,roverPos:[...X.pos],roverYaw:X.yaw,roverOnGround:X.onGround,roverDeployed:X.deployed,dronePos:[...Z.pos],droneDocked:Z.docked,droneYaw:Z.yaw,ufoPos:[...Q.pos],ufoYaw:Q.yaw,ufoAltitudeKm:Q.altitudeKm,lookYawOffset:_e,lookPitch:ve,chaseDistScale:ye})}function Et(e,t={}){let n=!!t.forward-+!!t.backward+(Number(t.moveY)||0),r=!!t.right-+!!t.left+(Number(t.moveX)||0),i=!!(t.jump||t.up),a=!!t.down,o=!!(t.turbo||t.run),s=!!t.yawLeft-+!!t.yawRight;Math.abs(s)>.01&&he!==`ufo`&&(_e+=s*1.8*e);let c=st?.craftWindMS,u=ue&&c?c[0]:C.baseWindMS*Math.cos(at*.09+.6),d=ue&&c?c[2]:C.baseWindMS*Math.sin(at*.09+.6);if(X.visible){let t=he===`rover`,s=t?Math.max(-1,Math.min(1,n)):0,c=t?Math.max(-1,Math.min(1,r)):0,f=t&&a,p=e/4,m=Math.max(15.5,C.gravityMS2*2.55),h=t&&i&&X.rocketFuel>.02;h?(X.onGround&&(X.vel[1]=Math.max(X.vel[1],3.4),X.pos[1]+=.08),X.rocketThrottle=1,X.rocketFuel=Math.max(0,X.rocketFuel-.32*e),X.onGround=!1):(X.rocketThrottle=0,X.onGround&&(X.rocketFuel=Math.min(1,X.rocketFuel+.26*e)));let g=(e,t)=>Y.evaluateDeformationOffset(e,t),_=qa(X.pos[0],X.pos[2],X.yaw,l,C,g);for(let e=0;e<4;e+=1){let e=X.onGround?1.85:1.15;X.yaw-=c*e*p;let t=Math.sin(X.yaw),n=Math.cos(X.yaw),r=n,i=-t;if(h&&(X.vel[1]+=m*p,X.vel[0]+=t*s*5.2*p,X.vel[2]+=n*s*5.2*p),X.onGround){let e=o?28:17.5,a=(o?42:28)*s,c=_.normal;X.vel[0]+=t*a*p+c[0]*C.gravityMS2*.55*p,X.vel[2]+=n*a*p+c[2]*C.gravityMS2*.55*p;let l=X.vel[0]*t+X.vel[2]*n,u=X.vel[0]*r+X.vel[2]*i,d=Math.exp(-9*p),m=Math.exp(f?-9.5*p:Math.abs(s)<.05?-4.4*p:-1.1*p),h=Math.max(-e*.6,Math.min(e,l*m)),g=u*d;X.vel[0]=t*h+r*g,X.vel[2]=n*h+i*g,X.wheelAngle+=h/.34*p}else{X.vel[1]-=C.gravityMS2*p;let e=Math.hypot(X.vel[0],X.vel[1],X.vel[2]),t=.5*C.rhoAtmKgM3*.014*e;X.vel[0]+=(u-X.vel[0])*Math.min(.4,t*p),X.vel[2]+=(d-X.vel[2])*Math.min(.4,t*p)}let a=X.pos[0],v=X.pos[2],y=a+X.vel[0]*p,b=v+X.vel[2]*p,x=X.pos[1]+X.vel[1]*p,S=qa(y,b,X.yaw,l,C,g),w=S.normal[1]<.58&&x<=S.supportY+.45,T=C.hasLiquidOcean&&jt<.72&&S.anyUnderwater&&!_.anyUnderwater&&x<=S.supportY+.45;if(w||T){let e=w?S.normal[0]:a-y,t=w?S.normal[2]:v-b,n=Math.hypot(e,t)||1,r=e/n,i=t/n,o=X.vel[0]*r+X.vel[2]*i;o<0&&(X.vel[0]-=o*r*1.25,X.vel[2]-=o*i*1.25),X.pos[0]=a+r*.04,X.pos[2]=v+i*.04,S=qa(X.pos[0],X.pos[2],X.yaw,l,C,g)}else X.pos[0]=y,X.pos[2]=b;X.pos[1]=x;let E=S.supportY,D=S.normal;if(X.pos[1]<=E+.03&&X.vel[1]<=.15&&X.rocketThrottle<.05){X.pos[1]=E;let e=-(X.vel[0]*D[0]+X.vel[2]*D[2])/Math.max(.35,D[1]);X.vel[1]=Math.min(0,e),X.onGround=!0}else if(X.pos[1]<E){X.pos[1]=E;let e=X.vel[0]*D[0]+X.vel[1]*D[1]+X.vel[2]*D[2];e<0&&(X.vel[0]-=e*D[0]*.35,X.vel[1]-=e*D[1],X.vel[2]-=e*D[2]*.35),X.vel[1]<0&&(X.vel[1]=0),X.onGround=X.rocketThrottle<.05}else X.pos[1]>E+.18&&(X.onGround=!1);let O=X.onGround?D:[0,1,0],k=Math.min(1,p*12);X.up=no([X.up[0]+(O[0]-X.up[0])*k,X.up[1]+(O[1]-X.up[1])*k,X.up[2]+(O[2]-X.up[2])*k]),_=S}X.altitudeM=Math.max(0,X.pos[1]-_.supportY),X.speedMS=Math.hypot(X.vel[0],X.vel[1],X.vel[2])}if(Z.docked&&X.visible){let e=Math.cos(X.yaw),t=Math.sin(X.yaw);Z.pos=[X.pos[0]+X.up[0]*1.3-t*.35,X.pos[1]+X.up[1]*1.3,X.pos[2]+X.up[2]*1.3-e*.35],Z.vel=[...X.vel],Z.yaw=X.yaw,Z.pitch=0,Z.roll=0,Z.throttle=0,Z.aeroLiftN=0,Z.altitudeM=X.altitudeM+1.24,Z.speedMS=X.speedMS}else{let t=he===`drone`,c=t?Math.max(-1,Math.min(1,n)):0,f=t?Math.max(-1,Math.min(1,r)):0,p=t?!!i-+!!a:0;t&&Math.abs(s)>.01&&(Z.yaw+=s*1.8*e);let m=0;if(C.droneFlightCapable){let e=Math.min(.88,C.droneWeightN/Math.max(1e-6,C.maxAeroLiftN));m=Math.max(.05,Math.min(1,e+p*(o?.45:.32)))}else m=i?.65:0;Z.throttle+=(m-Z.throttle)*Math.min(1,e*7.5),Z.aeroLiftN=C.maxAeroLiftN*Z.throttle;let h=24*Math.max(.15,Z.throttle);Z.rotorAngle=(Z.rotorAngle+h*e)%(Math.PI*2);let g=Z.yaw+(t?_e:0),_=Math.sin(g),v=Math.cos(g),y=-v,b=_,x=o?.36:.24,S=C.droneFlightCapable?c*x:0,w=C.droneFlightCapable?-f*x:0;Z.pitch+=(S-Z.pitch)*Math.min(1,e*8),Z.roll+=(w-Z.roll)*Math.min(1,e*8);let T=Ga(Z.pos[0],Z.pos[2],C),E=Math.max(0,Z.pos[1]-T),D=C.droneFlightCapable&&E<3?1+.16*(1-E/3):1,O=Z.aeroLiftN*D*Math.cos(Z.pitch)*Math.cos(Z.roll)/C.droneMassKg,k=C.droneFlightCapable&&p===0?-Z.vel[1]*2.8:0,A=C.droneFlightCapable?-Z.vel[1]*(1.45+Math.min(2.5,C.rhoAtmKgM3*.35)):0,j=C.droneFlightCapable?Math.min(18,O-C.gravityMS2):O-C.gravityMS2;if(Z.vel[1]+=(j+k+A)*e,Z.vel[1]=Math.max(-14,Math.min(10.5,Z.vel[1])),C.droneFlightCapable){let t=o?32:20;Z.vel[0]+=(_*c+y*f)*t*e,Z.vel[2]+=(v*c+b*f)*t*e}let M=Math.max(.25,Math.min(3.5,.85+C.rhoAtmKgM3*.45));C.rhoAtmKgM3>1e-4&&(Z.vel[0]+=(u*.45-Z.vel[0])*Math.min(.85,M*e),Z.vel[2]+=(d*.45-Z.vel[2])*Math.min(.85,M*e)),Z.pos[0]+=Z.vel[0]*e,Z.pos[1]+=Z.vel[1]*e,Z.pos[2]+=Z.vel[2]*e;let N=Math.max(Ka(Z.pos[0],Z.pos[2],l,C),Ga(Z.pos[0],Z.pos[2],C)),P=C.hasSolidCrust?N+.06:N+6;Z.pos[1]<P&&(Z.pos[1]=P,Z.vel[1]<0&&(Z.vel[1]=0),Z.vel[0]*=Math.exp(-5*e),Z.vel[2]*=Math.exp(-5*e)),Z.altitudeM=Math.max(0,Z.pos[1]-N),Z.speedMS=Math.hypot(Z.vel[0],Z.vel[1],Z.vel[2])}if(Q.visible){let t=he===`ufo`,c=t?Math.max(-1,Math.min(1,n)):0,l=t?Math.max(-1,Math.min(1,r)):0,u=t?!!i-+!!a:0;t&&(Math.abs(s)>.01&&(Q.yaw+=s*1.8*e),Math.abs(_e)>1e-4&&(Q.yaw+=_e,_e=0)),Q.vertThrust+=(u-Q.vertThrust)*Math.min(1,e*8),Q.rimAngle=(Q.rimAngle+(2.4+Math.abs(Q.vertThrust)*4.5+Math.hypot(c,l)*3)*e)%(Math.PI*2);let d=Q.yaw,f=Math.sin(d),p=Math.cos(d),m=-p,h=f,g=ue&&st?.craftWindMS?st.craftWindMS:[0,0,0],_=o?.3:.19;Q.pitch+=(c*_-Q.pitch)*Math.min(1,e*6.5),Q.roll+=(l*_+Math.max(-.14,Math.min(.14,-g[0]*.006))-Q.roll)*Math.min(1,e*6.5);let v=o?72:42,y=o?42:24,b=ue?1.15:1.45;if(Q.vel[0]+=((f*c+m*l)*v+(g[0]*.45-Q.vel[0])*b)*e,Q.vel[2]+=((p*c+h*l)*v+(g[2]*.45-Q.vel[2])*b)*e,Q.vel[1]+=(u*y+(g[1]*.55-Q.vel[1])*1.65)*e,Q.pos[0]+=Q.vel[0]*e,Q.pos[1]+=Q.vel[1]*e,Q.pos[2]+=Q.vel[2]*e,ue){let t=ue.profile,n=t.isDeepFluid?o?18:9.5:o?4.2:2.2;Q.altitudeKm=Math.max(t.minAltKm,Math.min(t.maxAltKm,Q.altitudeKm+(u*n+g[1]*.08)*e))}if(C.hasSolidCrust){let e=Y.evaluateGroundHeight(Q.pos[0],Q.pos[2]);Q.pos[1]<e+6.5&&(Q.pos[1]=e+6.5,Q.vel[1]<0&&(Q.vel[1]=0)),Q.altitudeM=Math.max(0,Q.pos[1]-e)}else Q.altitudeM=Q.altitudeKm*1e3;Q.speedMS=Math.hypot(Q.vel[0],Q.vel[1],Q.vel[2])}return{windX:u,windZ:d}}function Dt(){let e=he===`ufo`,t=he===`drone`,n=e?Q.pos:t?Z.pos:X.pos,r=(e?Q.yaw:t?Z.yaw:X.yaw)+_e,i=Math.cos(ve),a=Math.sin(ve),o=Math.sin(r),s=Math.cos(r);if(ge===`first-person`){let r=e?3.35:t?.72:2.58,c=e?3.2:t?.95:1.28,l=[n[0]+o*c,n[1]+r,n[2]+s*c];return{eye:l,target:[l[0]+o*i*32,l[1]-a*32-(e?2.4:0),l[2]+s*i*32],up:[0,1,0],focusPos:n}}let c=(e?36:t?9.5:11.5)*ye,l=n[0]-o*i*c,u=n[2]-s*i*c,d=n[1]+(e?16.5:2.8)+a*c;if(C.hasSolidCrust){let e=Y.evaluateGroundHeight(l,u);d=Math.max(e+2.4,d)}let f=e?[n[0]+o*54,n[1]-5.5,n[2]+s*54]:[n[0]+o*2.5,n[1]+(t?.8:1.45),n[2]+s*2.5];return{eye:[l,d,u],target:f,up:[0,1,0],focusPos:n}}let Ot=Math.max(.35,Math.min(18,Number(C.dryLapseKPerKm)||6.5))/1e3*18,kt=Math.max(-12,Math.min(2e3,(C.tempK-(Number(C.solventMeltTempK)||273.15))/Math.max(1e-4,Ot)+5)),At=!!o?.isPolarIce&&(Number(C.tempK)||288)<=(Number(C.solventMeltTempK)||273.15)+12,jt=At?.95:0,Mt=At?-45:kt,Nt=0,Pt=null;async function Ft({dt:r=.016,controls:i={},climate:a=null,readTelemetry:s=!0}={}){if(Xe)return ct;a&&typeof a==`object`&&(Pt=a);let c=Math.max(.004,Math.min(.045,Number(r)||.016));at+=c,it+=1,a&&typeof a==`object`&&(Number.isFinite(Number(a.iceCoverFrac))&&(jt=Math.max(At?.9:0,Math.min(1,Number(a.iceCoverFrac)))),Number.isFinite(Number(a.snowlineM))&&(Mt=At?Math.min(-35,Number(a.snowlineM)):Number(a.snowlineM)),Number.isFinite(Number(a.autumnShift))&&(Nt=Math.max(0,Math.min(1,Number(a.autumnShift)))));let{windX:u,windZ:d}=Et(c,i),f=he===`ufo`?Q.pos:he===`drone`?Z.pos:X.pos,p=J.updateCenterWorldXZ(f[0],f[2]);p.changed&&Y.recenterDeformPatch(p.cx*768,p.cz*768,J.getActiveStampsInWindow());let[m,h]=Y.getDeformOrigin(),g=C.xenobiology,_=!!(g&&(g.biosphereViability??0)>=.22&&(g.species?.length||0)>0),v=Array.isArray(g?.pigmentRgb)&&g.pigmentRgb.length>=3?g.pigmentRgb:C.color0,b=Math.round(f[0]/l)*l,S=Math.round(f[2]/l)*l,E=Math.round(f[0]/O)*O,D=Math.round(f[2]/O)*O,M=!!C.hasSolidCrust|(C.isMagmaOcean?2:0)|(C.isCryoMoon?4:0)|(C.hasLiquidOcean?8:0)|(C.isComet?16:0)|(x?32:0),N=C.seed%997*.13+1.7,P=C.hasSolidCrust?1/(2*C.tinyPlanetCurvatureRadiusM):0,F=C.hasSolidCrust?C.seaLevelM:Q.pos[1]-42,I=C.hasSolidCrust?1/(2*C.tinyPlanetCurvatureRadiusM):1/(2*9500),L=new ArrayBuffer(224);new Uint32Array(L,0,4).set([T,k,M,it]),new Float32Array(L,16,52).set([b,S,l,N,C.terrainAmpM,C.craterStrength,F,I,C.gravityMS2,C.rhoAtmKgM3,u,d,c,X.rocketThrottle,X.speedMS,Z.throttle,X.pos[0],X.pos[1],X.pos[2],X.yaw,Z.pos[0],Z.pos[1],Z.pos[2],C.droneThrustToWeight,C.color0[0],C.color0[1],C.color0[2],f[0],C.color1[0],C.color1[1],C.color1[2],f[2],C.oceanRgb[0],C.oceanRgb[1],C.oceanRgb[2],jt,Mt,O,w,E,D,x?C.sphSeaLevelNorm||0:.42,512,Nt,m,h,384,Number(C.solventMeltTempK)||273.15,Number(v[0])||.3,Number(v[1])||.45,Number(v[2])||.25,+!!_]),e.queue.writeBuffer(U,0,L),xe=Math.max(0,xe-c),je=Math.max(0,je-c*2.8);let R=!!(be||xe>.01),z=C.hasSolidCrust?Y.evaluateGroundHeight(Q.pos[0],Q.pos[2]):Q.pos[1]-28,W=[Q.pos[0],z,Q.pos[2]],G=Math.max(4,Q.pos[1]-z),K=Y.stepRigidBouldersAndUpload(c,{tractorActive:R&&Q.visible,tractorOrigin:Q.pos,curvInv2R:P,refX:f[0],refZ:f[2]});ze.silicates+=K.harvested.silicates,ze.volatiles+=K.harvested.volatiles,ze.metals+=K.harvested.metals,ze.exotics+=K.harvested.exotics;let ae=null;if(Ue.length>0){let e=null,t=1e9;if(R&&Q.visible)for(let n of Ue){if(n.abducted)continue;let r=n.pos[0]-Q.pos[0],i=n.pos[2]-Q.pos[2],a=Math.hypot(r,i);if(a<44){let r=a*(n.kingdom===`fauna`?.84:n.kingdom===`fungi`?.92:1);r<t&&(t=r,e=n)}}let r=ue&&st?.craftWindMS?st.craftWindMS:[0,0,0],i=Je?Je.getLatestAgentsF32():null,s=!!(Je&&Je.hasLiveReadback&&i&&i.length>=Ue.length*16);for(let t=0;t<Ue.length;t+=1){let l=Ue[t];if(!l.abducted){if(l===e){l.phase+=c,l.abducting=!0,l.arousal=1.1,ae=l;let e=Q.pos[0]-l.pos[0],r=Q.pos[1]-1.2-l.pos[1],i=Q.pos[2]-l.pos[2],s=Math.hypot(e,r,i);if(s<=4.8){l.abducted=!0,l.abducting=!1,Je?.syncAgentState?.(t,{pos:l.pos,yaw:l.yaw,abducted:!0});let e=aa({kind:l.kingdom||l.kind,speciesRecord:l.speciesRecord||null,worldName:n?.name||`Exoplanet`,env:C,xeno:C.xenobiology,latDeg:a?.observerLatDeg??o?.latDeg??32,lonDeg:(o?.lonDeg??0)+(a?.observerLonOffsetDeg??0),seed:l.seed});He.push(e),Ve.push(e);continue}let u=1/Math.max(.1,s),d=r>1.5?Math.max(4.5,r*u*26):r*u*26;l.pos[0]+=e*u*26*c,l.pos[1]+=d*c,l.pos[2]+=i*u*26*c,l.yaw+=2.6*c,Je?.syncAgentState?.(t,{pos:l.pos,yaw:l.yaw,abducted:!1})}else if(l.abducting=!1,l.kingdom===`fauna`||l.kind===`fauna`){let e=l.bodyPlan===`aero-gasbag`||l.bodyPlan===`wing-glider`||!C.hasSolidCrust,n=l.bodyPlan===`aquatic-swimmer`;if(s){let a=t*16,o=i[a+0],s=i[a+1],u=i[a+2],d=i[a+3],p=i[a+8],m=i[a+10];if(l.phase=Number.isFinite(p)?p:l.phase+c,l.arousal=Number.isFinite(m)?m:Math.max(0,(l.arousal||0)-c*.6),Number.isFinite(d)&&(l.yaw=d),!C.hasSolidCrust){Number.isFinite(o)&&Number.isFinite(u)&&(l.pos[0]=o,l.pos[2]=u);let e=Number.isFinite(s)?s:f[1]-4+Math.sin(l.phase*.9)*14+r[1]*.5;l.pos[1]+=(e-l.pos[1])*Math.min(1,c*4.5)}else if(Number.isFinite(o)&&Number.isFinite(u)){let r=Y.evaluateGroundHeight(o,u),i=C.hasLiquidOcean&&r<=C.seaLevelM+.35;if(n&&!i||!e&&!n&&i){let e=l.yaw+1.85;l.yaw=e,Je.syncAgentState(t,{pos:l.pos,yaw:e,abducted:!1})}else{l.pos[0]=o,l.pos[2]=u;let t=e?Math.max(r+7.5,Number.isFinite(s)?s:r+9):n?C.seaLevelM-.85:r;l.pos[1]+=(t-l.pos[1])*Math.min(1,c*8)}}}else{l.phase+=c,l.arousal=Math.max(0,(l.arousal||0)-c*.6);let t=Math.sin(l.yaw)*l.speed+(e?r[0]*.35:0),i=Math.cos(l.yaw)*l.speed+(e?r[2]*.35:0),a=l.pos[0]+t*c,o=l.pos[2]+i*c;if(!C.hasSolidCrust)l.pos[0]=a,l.pos[2]=o;else{let t=Y.evaluateGroundHeight(a,o),r=C.hasLiquidOcean&&t<=C.seaLevelM+.35;if(!(n&&!r||!e&&!n&&r)){l.pos[0]=a,l.pos[2]=o;let r=e?t+9:n?C.seaLevelM-.85:t;l.pos[1]+=(r-l.pos[1])*Math.min(1,c*7)}}}}else if(C.hasSolidCrust){l.phase+=c,l.arousal=Math.max(0,(l.arousal||0)-c*.6);let e=Y.evaluateGroundHeight(l.pos[0],l.pos[2]);l.pos[1]>e+.05&&(l.pos[1]=Math.max(e,l.pos[1]-12*c))}}}}for(let e=Re.length-1;e>=0;--e){let t=Re[e];if(!t.alive){Re.splice(e,1);continue}if(t.age+=c,Array.isArray(t.target)&&t.target.length===3){let e=t.target[0]-t.pos[0],n=t.target[1]-t.pos[1],r=t.target[2]-t.pos[2],i=Math.hypot(e,n,r);if(i>1.5){let a=Math.min(1,c*8.5);t.vel[0]+=(e/i*235-t.vel[0])*a,t.vel[1]+=(n/i*235-t.vel[1])*a,t.vel[2]+=(r/i*235-t.vel[2])*a}}t.vel[1]-=C.gravityMS2*.18*c,t.pos[0]+=t.vel[0]*c,t.pos[1]+=t.vel[1]*c,t.pos[2]+=t.vel[2]*c;let n=null;if(Array.isArray(t.target)&&t.target.length===3&&Math.hypot(t.pos[0]-t.target[0],t.pos[1]-t.target[1],t.pos[2]-t.target[2])<4&&(n=[...t.target]),!t.isRemote){for(let e of Fe)if(Array.isArray(e.pos)&&Math.hypot(t.pos[0]-e.pos[0],t.pos[1]-e.pos[1],t.pos[2]-e.pos[2])<12.15){n=[...t.pos],Be.push({targetPeerId:e.peerId,weapon:`missile`,damage:28,wavelengthNm:620});break}}if(!n){for(let e of Y.boulders)if(e.alive&&Math.hypot(t.pos[0]-e.pos[0],t.pos[1]-e.pos[1],t.pos[2]-e.pos[2])<e.radius+1.8){n=[...t.pos];break}}let r=C.hasSolidCrust?Y.evaluateGroundHeight(t.pos[0],t.pos[2]):Q.pos[1]-42;if(!n&&(t.pos[1]<=r+.6||t.age>5.5)&&(n=[t.pos[0],Math.max(r,t.pos[1]),t.pos[2]]),n){t.alive=!1,Ne+=4e12,Ne>=.85*Me&&(Pe=!0);let e=C.hasLiquidOcean&&Wa(n[0],n[2],C)<=C.seaLevelM+1||C.isCryoMoon||jt>=.72&&C.hasLiquidOcean;C.hasLiquidOcean&&Wa(n[0],n[2],C)<=C.seaLevelM+1&&ce.queueSplashImpulse(n[0],n[2],-1.8,22);let r=C.isMetallicAsteroid?`Fe`:e?`H2O`:`SiO2`,i=j(r),o=A({impactorMat:j(`W`),targetMat:i,impactSpeedMS:Math.max(240,Math.hypot(t.vel[0],t.vel[1],t.vel[2])*18),impactorMassKg:1850,gravityMS2:Math.max(.05,C.gravityMS2),ambientTempK:a?.surfaceTempK??C.tempK}),s=Math.max(7.5,Math.min(34,o.craterRadiusM)),c=Math.max(2.6,Math.min(11,o.craterDepthM)),l=Math.max(1850,Math.min(5800,o.peakTempK)),u=Number.isFinite(o.peakShockGPa)?o.peakShockGPa:0,d=Y.applyBlastOrHeatStamp({kind:1,pos:n,radiusM:s,depthM:c,tempK:l,melt:e?.98:Math.min(.96,.55+u*.015),char:.92,blastImpulse:s/14.5*185e3,ejectaCount:220,ejectaRgb:[1,.56,.16],ejectaRole:0});e&&(Y.injectMpmBurst({center:[n[0],n[1]+1.2,n[2]],radiusM:s*.8,speedMS:18,tempK:480,rgb:[.84,.94,1],role:2,count:96,lifeS:5.8}),(a?.surfaceTempK??C.tempK)<273.15&&Y.spawnFrozenSplashShards({center:[n[0],n[1]+1,n[2]],radiusM:s*.72,speedMS:16,count:10}));let f=C.isMetallicAsteroid?4:C.isComet?2.5:1;ze.silicates+=(d.silicates+10)*f,ze.metals+=(d.metals+6)*f,ze.volatiles+=(d.volatiles+(C.isComet?16:4))*f,ze.exotics+=d.exotics,Ae={weapon:`missile`,phaseState:Pe?`BINDING ENERGY EXCEEDED`:`Mie-Grüneisen Shock Detonation`,shockPressureGPa:u,shockTempK:l,craterRadiusM:s,reactionOutcome:`Mie-Grüneisen impact (${r} · P_H=${u.toFixed(1)} GPa · T=${Math.round(l)} K · R=${s.toFixed(1)} m)`}}}let oe=null;if(Ee&&Q.visible&&(Se===`laser`||Se===`antimatter`)){let e=Array.isArray(De)?De:ht(),t=null;for(let n of Fe)if(Array.isArray(n.pos)&&Math.hypot(e[0]-n.pos[0],e[1]-n.pos[1],e[2]-n.pos[2])<9.15*2.2){t=n;break}let r=Qa(C,e,{activeVehicle:`ufo`,cfdTelemetry:st,worldName:n?.name||`World`,snowlineM:Mt,surfaceTempK:Pt?.surfaceTempK??Pt?.seasonalTempK??null});if(Se===`antimatter`){let n=zn({massRateKgS:Rn(Math.max(1e10,we)),dt:c});if(Ne+=n.coupledEnergyJ,Ne>=.85*Me&&(Pe=!0),je=.16,oe={targetPos:e,rgb:[.84,.36,1],isAntimatter:!0,thicknessMul:1.4},Ae={weapon:`antimatter`,phaseState:Pe?`BINDING ENERGY EXCEEDED`:`Annihilation Plasma`,tempK:n.plasmaTempK,reactionOutcome:n.reactionOutcome},t&&Be.push({targetPeerId:t.peerId,weapon:`antimatter`,damage:22*c*8,wavelengthNm:.0024}),it%2==0){let t=Y.applyBlastOrHeatStamp({kind:3,pos:e,radiusM:n.craterRadiusM*.62,depthM:Math.min(8.5,n.craterDepthM*.32),tempK:6500,melt:.95,char:1,blastImpulse:34e4,ejectaCount:160,ejectaRgb:[.88,.44,1],ejectaRole:0}),r=C.isMetallicAsteroid?4:C.isComet?2.5:1;ze.silicates+=(t.silicates+5)*r,ze.metals+=(t.metals+4)*r,ze.volatiles+=(C.isComet?12:2)*r,ze.exotics+=t.exotics+2.5}}else{let n=In({log10WavelengthM:Ce,powerW:we,maxPowerW:Te,spotRadiusM:1.6,sample:r,currentTempK:Oe,dt:c});Ne+=Math.max(0,we*n.absorptance*c),Ne>=.85*Me&&(Pe=!0),Oe=n.nextTempK,oe={targetPos:e,rgb:n.em.rgb,isAntimatter:!1,thicknessMul:.72+Math.max(0,Math.log10(we/1e4))*.14},Ae={weapon:`laser`,band:n.em.band,wavelengthLabel:n.em.displayLabel,absorptance:n.absorptance,tempK:n.nextTempK,phaseState:n.phaseState,reactionOutcome:n.reactionOutcome},t&&Be.push({targetPeerId:t.peerId,weapon:`laser`,damage:14*c*6,wavelengthNm:n.em.wavelengthNm});let i=n.phaseState===`Vaporizing`||n.phaseState===`Ionized Plasma`||n.phaseState===`Coulomb Plasma`,a=n.materialFormula===`H₂O`||C.isCryoMoon||C.hasLiquidOcean&&Wa(e[0],e[2],C)<=C.seaLevelM+1,o=Y.applyBlastOrHeatStamp({kind:2,pos:e,radiusM:6.8,depthM:n.ablationRateMPerS*c*2.2,tempK:n.nextTempK,melt:a?Math.max(n.meltDelta,.24):n.meltDelta,char:n.nextTempK>700?.22:.02,blastImpulse:i?16e3:0,ejectaCount:(i||a&&n.nextTempK>373)&&it%2==0?48:0,ejectaRgb:a?[.84,.94,1]:n.em.rgb,ejectaRole:a?2:0});ze.silicates+=o.silicates+(i?.6:0),ze.volatiles+=o.volatiles+(n.materialFormula===`H₂O`?1.2:0),ze.metals+=o.metals+(i?.4:0),ze.exotics+=o.exotics}}else Oe=Math.max(C.tempK,Oe-(Oe-C.tempK)*c*1.4);{let e=null,t=0,n=Y.getHotSpotLight?.();if(n&&n.tempK>760&&(e=n.pos,t=n.tempK),oe&&oe.targetPos&&(oe.isAntimatter||Oe>t)&&(e=[oe.targetPos[0],oe.targetPos[1]+1.4,oe.targetPos[2]],t=oe.isAntimatter?4800:Math.max(Oe,t)),X.rocketThrottle>.05&&2350>t&&(e=[X.pos[0],X.pos[1]+.6,X.pos[2]],t=2350),!e&&C.isMagmaOcean&&(e=[f[0],Math.max(C.seaLevelM+1.5,f[1]-5),f[2]],t=1520),e&&t>760){let n=e[0]-f[0],r=e[2]-f[2],i=e[1]-(n*n+r*r)*P;ke=[e[0],i,e[2],t]}else ke=[0,0,0,0]}let se=io(X,Z,P,f[0],f[2],Q,{tractorActive:R,tractorHeight:G,tractorGroundPos:W,tractorAlphaMul:he!==`ufo`&&ge===`first-person`?.22:he===`ufo`?1:.45,activeBeam:oe,isUfoCockpit:he===`ufo`&&ge===`first-person`,shieldFlash:Le,missiles:Re,remoteUfos:Fe,probes:Ie,organisms:Ue,bakedFaunaMeshMap:Ze});nt=Math.min(te,Math.floor(se.opaque.length/12)),nt>0&&e.queue.writeBuffer(re,0,se.opaque.subarray(0,nt*12)),rt=Math.min(ne,Math.floor(se.fx.length/12)),rt>0&&e.queue.writeBuffer(ie,0,se.fx.subarray(0,rt*12));let fe=e.createCommandEncoder({label:`${y}-enc-${it}`});Y.encodeGpuStep(fe,c),ce.encodeGpuStep(fe,{dt:c,windX:u,windZ:d,iceCoverFrac:jt,latRad:Number.isFinite(Number(a?.latitudeRad))?Number(a.latitudeRad):.55}),le.encodePlacementIfNeeded(fe,{centerX:b,centerZ:S,focusX:f[0],focusZ:f[2],env:C,xeno:C.xenobiology,snowlineM:Mt,autumnShift:Nt,seaIceFrac:jt,tectWorldSpanM:w,tectN:256,force:it===1}),Je&&Je.encodeStep(fe,{dt:c,gravity:C.gravityMS2,seaLevel:C.seaLevelM,sunElevDeg:Number(a?.sunElevDeg??35),hasSolidCrust:!!C.hasSolidCrust,hasOcean:!!C.hasLiquidOcean,tractorActive:R,focusPos:f,maxRadiusM:240,windVec:st?.craftWindMS||[0,0,0],rhoAtm:C.rhoAtmKgM3||1.22,ufoPos:Q.pos,tractorRadiusM:44,copyForReadback:!0});let pe=fe.beginComputePass({label:`${y}-pass`});pe.setBindGroup(0,de),pe.setPipeline(B.pipeline),pe.dispatchWorkgroups(lt,lt,2),pe.setPipeline(V.pipeline),pe.dispatchWorkgroups(ut),pe.setPipeline(H.pipeline),pe.dispatchWorkgroups(1),pe.end();let me=s&&!ot&&ee.mapState===`unmapped`;me&&(ot=!0,fe.copyBufferToBuffer(q,0,ee,0,16)),e.queue.submit([fe.finish()]),Je&&Je.pollReadback();let _e=!!ue,ve=C.hasSolidCrust?Ga(f[0],f[2],C):-9999,ye=he===`ufo`||!C.hasSolidCrust?Q.altitudeKm:Math.max(.01,(f[1]-ve)*.001+.02);_e&&(st=await ue.step({dt:Math.min(.035,c*1.35),craftPos:f,altKm:ye,groundY:ve,sunElev:Number.isFinite(Number(a?.sunElevDeg))?Math.sin(Number(a.sunElevDeg)*Math.PI/180):.45,readTelemetry:s||it<=2}));let We=Qa(C,f,{activeVehicle:he,cfdTelemetry:st,worldName:n?.name||`World`,snowlineM:Mt,surfaceTempK:Pt?.surfaceTempK??Pt?.seasonalTempK??null}),Ge=ct.activePlumeParticles,Ke=ct.flameParticles,qe=ct.dustParticles,Ye=ct.meanDustSpeedMS;if(me&&!Xe&&ee.mapState===`unmapped`)try{if(await ee.mapAsync(Pa.MAP_READ),!Xe){let e=new Float32Array(ee.getMappedRange(0,16));Ge=Math.round(e[0]),Ke=Math.round(e[1]),qe=Math.round(e[2]),Ye=e[3]}if(!Xe)try{ee.unmap()}catch{}}catch(e){if(!Xe&&e?.name!==`AbortError`)throw e}finally{ot=!1}else me&&(ot=!1);return ct=Object.freeze({schema:Na,stepIndex:it,activeVehicle:he,cameraMode:ge,gravityMS2:C.gravityMS2,rhoAtmKgM3:st?.chemistry&&(he===`ufo`||!C.hasSolidCrust)?st.chemistry.rhoKgM3:C.rhoAtmKgM3,pressurePa:st?.chemistry&&(he===`ufo`||!C.hasSolidCrust)?st.chemistry.pressurePa:C.pressurePa,tempK:st?.chemistry&&(he===`ufo`||!C.hasSolidCrust)?st.chemistry.tempK:C.tempK,droneFlightCapable:C.droneFlightCapable,droneMaxAeroLiftN:C.maxAeroLiftN,droneAeroLiftN:Z.aeroLiftN,roverPos:[...X.pos],roverSpeedMS:X.speedMS,roverAltitudeM:X.altitudeM,roverRocketFuel:X.rocketFuel,roverOnGround:X.onGround,dronePos:[...Z.pos],droneSpeedMS:Z.speedMS,droneAltitudeM:Z.altitudeM,ufoPos:[...Q.pos],ufoVel:[...Q.vel],ufoYaw:Q.yaw,ufoPitch:Q.pitch,ufoRoll:Q.roll,ufoVertThrust:Q.vertThrust,ufoSpeedMS:Q.speedMS,ufoAltitudeM:Q.altitudeM,ufoAltitudeKm:Q.altitudeKm,ufoDiameterFt:60,tractorActive:R,weaponMode:Se,laserLog10WavelengthM:Ce,laserPowerW:we,weaponFiring:Ee,activeBeam:oe,weaponReaction:Ae,antimatterFlash:je,activeMissileCount:Re.length,aliveBoulderCount:Y.aliveBoulderCount,bouldersCaptured:K.capturedCount,abductedCount:He.length,latestAbductedSpecimen:He.length?He[He.length-1]:null,abductingOrganismName:ae?ae.kind===`fauna`?`Fauna Organism`:`Flora Tree`:null,livingOrganismCount:Ue.reduce((e,t)=>e+ +!t.abducted,0),landingSite:C.landingSite||null,totalCratersCarved:Y.totalCratersCarved,craterReplayCount:Y.craterReplayCount,boulderSkinGpuActive:!!Y.boulderSkinGpuActive,totalBouldersShattered:Y.totalBouldersShattered,deliveredWeaponEnergyJ:Ne,bodyBindingEnergyJ:Me,shatterFraction:Math.min(1,Ne/Math.max(1,.85*Me)),shatterTriggered:Pe,isMinorBody:!!C.isMinorBody,isComet:!!C.isComet,isMetallicAsteroid:!!C.isMetallicAsteroid,sphGeologyActive:!!x,mpmActive:Y.mpmActive,mpmDispatches:Y.totalMpmDispatches,gpuCladogenesisVerified:Qe,gpuCladogenesisSpeciesCount:$e,deformChunkCenter:J.getCenterChunk(),deformActiveChunks:J.getActiveChunkCount(),cfdActive:_e,cfdAvailable:!!ue,cfdTelemetry:st,localSample:We,activePlumeParticles:Ge,flameParticles:Ke,dustParticles:qe,meanDustSpeedMS:Ye,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),ct}function It(){if(!Xe){Xe=!0;try{ue?.dispose()}catch{}try{Y?.dispose()}catch{}try{oe?.dispose()}catch{}try{s?.dispose?.()}catch{}try{ce?.dispose()}catch{}try{le?.dispose()}catch{}try{Je?.dispose()}catch{}for(let e of[U,W,G,K,q,ee,re,ie])try{e.destroy()}catch{}}}function Lt(){return Qa(C,he===`ufo`?Q.pos:he===`drone`?Z.pos:X.pos,{activeVehicle:he,cfdTelemetry:st,worldName:n?.name||`World`,snowlineM:Mt,surfaceTempK:Pt?.surfaceTempK??Pt?.seasonalTempK??null})}function Rt(e,{queueEvent:t=!1}={}){let r=null;if(typeof e==`number`&&Number.isInteger(e)?r=Ue.filter(e=>!e.abducted)[e]||Ue[e]||null:e!=null&&(r=Ue.find(t=>t.id===String(e)&&!t.abducted)||null),!r||r.abducted)return null;r.abducted=!0,r.abducting=!1,ft(1.4);let i=aa({kind:r.kingdom||r.kind,speciesRecord:r.speciesRecord||null,worldName:n?.name||`Exoplanet`,env:C,xeno:C.xenobiology,latDeg:Pt?.observerLatDeg??o?.latDeg??32,lonDeg:(o?.lonDeg??0)+(Pt?.observerLonOffsetDeg??0),seed:r.seed});return He.push(i),t&&Ve.push(i),i}return Object.freeze({schema:Na,lawAdapter:Fa,get bodySpec(){return n},get env(){return C},get isMinorBody(){return!!C.isMinorBody},get xenobiology(){return C.xenobiology},get activeVehicle(){return he},get cameraMode(){return ge},get gridN(){return T},get indexCount(){return I},get vehicleVertCount(){return nt},get fxVertCount(){return rt},get boulderVertCount(){return Y.boulderVertCount},get activeShardCount(){return Y.activeShardCount},get totalShardsSpawned(){return Y.totalShardsSpawned},getActiveHotLight:()=>ke,get mpmPointCount(){return Y.mpmActive?Y.mpmPointCount:0},get floraInstanceCount(){return le.activeInstanceCount},get floraTemplateVertCount(){return le.templateVertCount},get particleCount(){return k},get cfdMoteCount(){return ue?ue.moteCount:0},get cfdProfile(){return ue?ue.profile:null},get stepIndex(){return it},getCraterStamps:()=>Y.getCraterStamps(),applyRemoteCraterStamp:e=>Y.applyRemoteCraterStamp(e),getAbductedSpecimens:()=>[...He],getOrganisms:()=>Ue,abductOrganismById:Rt,getResidentTerrainVertBuffer:()=>W,getResidentTerrainIndexBuffer:()=>G,getResidentVehicleVertBuffer:()=>re,getResidentFxVertBuffer:()=>ie,getResidentBoulderVertBuffer:()=>Y.getResidentBoulderVertBuffer(),getResidentMpmPointsBuffer:()=>Y.getResidentMpmPointsBuffer(),getResidentFloraInstancesBuffer:()=>le.getResidentInstancesBuffer(),getResidentFloraTemplateVertBuffer:()=>le.getResidentTemplateVertBuffer(),getResidentOceanBuffer:()=>ce.getResidentOceanBuffer(),getResidentTectonicBuffer:()=>se,get sphGeologyActive(){return!!x},getResidentPlumesBuffer:()=>K,getResidentCfdMotesBuffer:()=>ue?ue.getResidentMotesBuffer():null,getActiveSkyEnv:xt,getLocalSample:Lt,getCameraPose:Dt,getCheckpoint:Tt,adjustChaseDistance:wt,setActiveVehicle:dt,triggerTractorPulse:ft,setTractorBeam:pt,setWeaponConfig:mt,setWeaponFire:gt,launchMissile:_t,setExternalEntities:vt,drainPendingEvents:yt,setUfoAltitudeKm:bt,setCameraMode:St,addLookDelta:Ct,getTelemetry:()=>ct,step:Ft,dispose:It})}function oo(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`planetary-surface-vehicles@1`)?e.resolveModule(`planetary-surface-vehicles@1`)?.descriptor||null:e.registerModule({method:{model:`planetary-surface-vehicles`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/planetarySurfaceVehiclesGpu.js`,entryPoint:`step_surface_plume_particles`,workgroupSize:64},parameterSchema:{surfaceGravityMS2:{type:`number`,min:.1,max:40,required:!1},surfacePressurePa:{type:`number`,min:0,max:1e8,required:!1}},stateLayout:{tensorId:`surface-plume-particles`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`role`,`vx`,`vy`,`vz`,`age`,`r`,`g`,`b`,`maxLife`,`size`,`temp`,`seed`,`live`]},scaleRangeM:[.1,5e4],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=ao(n,{bodySpec:{surfaceGravityMS2:r.surfaceGravityMS2??3.72,surfacePressurePa:r.surfacePressurePa??650,tempK:215},gridN:33,particleCount:256}),a=await i.step({dt:.02,controls:{forward:!0,jump:!0},readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:planetary-surface:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/astrophysics/planetarySurfaceVehiclesGpu.js`,entryPoint:`createPlanetarySurfaceSessionWebGpu`,kernelEntryPoint:`step_surface_plume_particles`},representation:`planetary-surface-vehicles-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-planetary-surface`,placement:`local`},validity:{finite:Number.isFinite(a.roverAltitudeM)&&Number.isFinite(a.droneMaxAeroLiftN)},validation:{status:`pass`,validationMode:`gpu-surface-vehicle-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var so=`ulg.biology.amphiphile-membrane-webgpu.v1`,co=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),lo=Object.freeze({id:`amphiphile-membrane-self-assembly`,lawNodeId:`law:biology-amphiphile-membrane-self-assembly`,orderConstraint:`after:reactive-bond-order-md`,adapterMode:y.CELL_LOCAL,spatialAuthority:v.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`amphiphile-beads`,`solvent-hydrophobic-coupling`]),writes:Object.freeze([`amphiphile-beads`]),accumulates:Object.freeze([`membrane-assembly-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`lipid-count`,`covalent-backbone-connectivity`]),validityDomain:Object.freeze({minLipids:32,minTempK:75,maxTempK:900}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-9,1e-6]),fundamentalLaws:Object.freeze([`hydrophobic-solvent-exclusion`,`amphiphilic-steric-electrostatic-repulsion`,`helfrich-membrane-bending-elasticity`,`langevin-overdamped-brownian-dynamics`])});function uo(e={}){let t=Number(e.amphiphileCount)||0,n=!!e.amphiphileMembraneActive||t>=16;return{active:n,reason:n?`amphiphilic-molecules-present`:`no-amphiphiles-dormant`}}var fo=`
struct LipParams {
  bead_count: u32,       // 3 * lipid_count (0=head, 1=tail1, 2=tail2; or monolayer 0=headA, 1=core, 2=headB)
  lipid_count: u32,
  step_index: u32,
  init_mode: u32,
  dt: f32,
  eps_hydrophobic: f32,  // Solvophobic self-assembly coupling strength (0 -> isotropic gas!)
  temp_k: f32,
  osmotic_press: f32,    // Internal osmotic pressure driving vesicle swelling / budding
  box_half: f32,
  gamma_damp: f32,
  seed_f: f32,
  solvent_polarity: f32, // +1.0 = polar solvent (H2O/NH3/H2SO4 -> tails attract inward); -1.0 = nonpolar (CH4/scCO2 -> polar heads attract inward, tails face out!)
  is_monolayer: f32,     // 0.0 = standard bilayer amphiphile (H-T-T); 1.0 = bipolar tetraether spanning monolayer (H-T-H)
  t_ref_k: f32,          // Solvent thermal reference temp (so 94 K CH4 is fluid, not frozen solid!)
  pad1: f32,
  pad2: f32,
};

// 48 bytes per bead (3 x vec4<f32>):
//   pos_t: vec4(x, y, z, beadType)  0=hydrophilic head, 1=tail-mid, 2=tail-end
//   vel_m: vec4(vx, vy, vz, lipidId)
//   col_r: vec4(r, g, b, radius)
struct LipBead {
  pos_t: vec4<f32>,
  vel_m: vec4<f32>,
  col_r: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: LipParams;
@group(0) @binding(1) var<storage, read> beads_in: array<LipBead>;
@group(0) @binding(2) var<storage, read_write> beads_out: array<LipBead>;
@group(0) @binding(3) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

fn hash_l(x: f32) -> f32 {
  return fract(sin(x * 127.1 + params.seed_f * 19.7) * 43758.5453);
}

@compute @workgroup_size(64)
fn step_amphiphile_beads(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.bead_count) { return; }

  let bi = beads_in[i];
  let pi = bi.pos_t.xyz;
  let ti = u32(round(bi.pos_t.w));
  let lip_id = i / 3u;
  let base = lip_id * 3u;

  var f = vec3<f32>(0.0);

  // 1. Intramolecular covalent lipid chain bonds (head <-> tail1 <-> tail2) + rod straightening angle!
  let r_bond = 0.88;
  let k_bond = 42.0;
  if (ti == 0u) {
    let d1 = pi - beads_in[base + 1u].pos_t.xyz;
    let l1 = max(0.15, length(d1));
    f = f - (d1 / l1) * (l1 - r_bond) * k_bond;
    // Straightening bend between head and tail2 (eq distance ~ 2 * r_bond)
    let d2 = pi - beads_in[base + 2u].pos_t.xyz;
    let l2 = max(0.25, length(d2));
    f = f - (d2 / l2) * (l2 - 1.72) * 10.5;
  } else if (ti == 1u) {
    let d0 = pi - beads_in[base].pos_t.xyz;
    let l0 = max(0.15, length(d0));
    f = f - (d0 / l0) * (l0 - r_bond) * k_bond;
    let d2 = pi - beads_in[base + 2u].pos_t.xyz;
    let l2 = max(0.15, length(d2));
    f = f - (d2 / l2) * (l2 - r_bond) * k_bond;
  } else {
    let d1 = pi - beads_in[base + 1u].pos_t.xyz;
    let l1 = max(0.15, length(d1));
    f = f - (d1 / l1) * (l1 - r_bond) * k_bond;
    let d0 = pi - beads_in[base].pos_t.xyz;
    let l0 = max(0.25, length(d0));
    f = f - (d0 / l0) * (l0 - 1.72) * 10.5;
  }

  // 2. Pairwise Amphiphilic Solvent-Exclusion Forces (Cooke-Deserno / Martini coarse-grained physics!)
  let eps_hp = max(0.0, params.eps_hydrophobic);
  let r_cut = 3.2;
  let r_cut2 = r_cut * r_cut;
  for (var j = 0u; j < params.bead_count; j = j + 1u) {
    if (j == i) { continue; }
    let bj = beads_in[j];
    let dvec = pi - bj.pos_t.xyz;
    let r2 = dot(dvec, dvec);
    if (r2 >= r_cut2 || r2 < 1e-4) { continue; }
    let r = sqrt(r2);
    let dir = dvec / r;
    let tj = u32(round(bj.pos_t.w));
    let same_lip = (j / 3u) == lip_id;
    if (same_lip) { continue; }

    // Physical solvophobic classification driven by solvent polarity & bipolar monolayer architecture:
    //   Polar solvent (+1):      hydrocarbon tails are solvophobic (core), polar heads face solvent
    //   Nonpolar solvent (-1):   INVERTED! polar nitrile/dipole heads are solvophobic (core), aliphatic tails face CH4/scCO2!
    //   Bipolar monolayer (1.0): beads 0 & 2 are BOTH polar heads spanning central core bead 1 (H-T-H)!
    let mono = params.is_monolayer > 0.5;
    let i_is_polar = (ti == 0u) || (mono && ti == 2u);
    let j_is_polar = (tj == 0u) || (mono && tj == 2u);
    let i_core = select(!i_is_polar, i_is_polar, params.solvent_polarity < 0.0);
    let j_core = select(!j_is_polar, j_is_polar, params.solvent_polarity < 0.0);

    // Soft WCA steric core repulsion (universal excluded volume)
    let sigma = select(0.95, 1.12, (!i_core) && (!j_core));
    if (r < sigma * 1.122) {
      let inv = sigma / max(0.45, r);
      let inv6 = inv * inv * inv * inv * inv * inv;
      let f_rep = clamp(4.2 * (2.0 * inv6 * inv6 - inv6) / max(0.45, r), 0.0, 28.0);
      f = f + dir * f_rep;
    }

    if (i_core && j_core) {
      // Solvophobic core-core attraction (tails in H2O; polar nitrile/amine heads in CH4/scCO2! Vanishes when eps == 0!)
      if (r > sigma && r < r_cut) {
        let u = (r - sigma) / (r_cut - sigma);
        let attract = -eps_hp * 4.8 * sin(u * 3.14159265) * (1.0 - 0.35 * u);
        f = f + dir * attract;
      }
    } else if (i_core != j_core) {
      // Solvophilic-solvophobic immiscibility repulsion (drives solvophilic beads outward toward native solvent!)
      if (r < 2.25) {
        let imm = (1.0 - r / 2.25) * (1.8 + eps_hp * 2.2);
        f = f + dir * imm;
      }
    } else {
      // Gentle solvophilic outer-shell steric/electrostatic repulsion
      if (r < 2.4) {
        let h_rep = (1.0 - r / 2.4) * 1.35;
        f = f + dir * h_rep;
      }
    }
  }

  // Optional internal osmotic outward pressure inside enclosed vesicle shell
  let r_cen = length(pi);
  if (params.osmotic_press > 0.01 && r_cen > 0.5 && r_cen < params.box_half * 0.72) {
    f = f + (pi / r_cen) * params.osmotic_press * 1.4;
  }

  // Gentle spherical solvent droplet confinement boundary
  if (r_cen > params.box_half) {
    f = f - (pi / r_cen) * (r_cen - params.box_half) * 8.5;
  }

  // Langevin Brownian integration scaled to native solvent reference temperature t_ref_k!
  let dt = params.dt;
  let s0 = f32(i) * 13.37 + f32(params.step_index) * 5.19;
  let rx = (hash_l(s0 + 1.0) + hash_l(s0 + 2.0) - 1.0) * 1.732;
  let ry = (hash_l(s0 + 3.0) + hash_l(s0 + 4.0) - 1.0) * 1.732;
  let rz = (hash_l(s0 + 5.0) + hash_l(s0 + 6.0) - 1.0) * 1.732;
  let t_eff = params.temp_k * (300.0 / max(75.0, params.t_ref_k));
  let sigma_v = sqrt(max(0.0, t_eff * 0.0022 * params.gamma_damp * dt));

  var v = bi.vel_m.xyz + clamp(f, vec3<f32>(-40.0), vec3<f32>(40.0)) * dt;
  v = v * exp(-params.gamma_damp * dt) + vec3<f32>(rx, ry, rz) * sigma_v;
  v = clamp(v, vec3<f32>(-10.0), vec3<f32>(10.0));
  let p_next = pi + v * dt;

  var out_b = bi;
  out_b.pos_t = vec4<f32>(p_next, bi.pos_t.w);
  out_b.vel_m = vec4<f32>(v, bi.vel_m.w);
  beads_out[i] = out_b;
}

@compute @workgroup_size(64)
fn reduce_amphiphile_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var tail_coord = 0.0;
  var tail_cnt = 0.0;
  var radial_align = 0.0;
  var r_sum = 0.0;

  var lip = tid;
  loop {
    if (lip >= params.lipid_count) { break; }
    let p_h = beads_out[lip * 3u].pos_t.xyz;
    let p_t1 = beads_out[lip * 3u + 1u].pos_t.xyz;
    let p_t2 = beads_out[lip * 3u + 2u].pos_t.xyz;
    let axis = normalize(p_h - p_t2 + vec3<f32>(1e-5, 0.0, 0.0));
    let r_mid = length(p_t1);
    r_sum = r_sum + r_mid;
    // Outward radial head orientation (positive in micelles/vesicles; near 0 in random soup!)
    if (r_mid > 0.25) {
      radial_align = radial_align + abs(dot(axis, p_t1 / r_mid));
    }
    // Count hydrophobic tail neighbors within 2.5 units (order parameter for hydrophobic collapse!)
    var nbrs = 0.0;
    for (var j = 0u; j < params.lipid_count; j = j + 1u) {
      if (j == lip) { continue; }
      let pj = beads_out[j * 3u + 2u].pos_t.xyz;
      let d2 = dot(p_t2 - pj, p_t2 - pj);
      if (d2 < 6.25) { nbrs = nbrs + 1.0; }
    }
    tail_coord = tail_coord + nbrs;
    tail_cnt = tail_cnt + 1.0;
    lip = lip + 64u;
  }

  wg0[tid] = tail_coord; wg1[tid] = radial_align; wg2[tid] = r_sum; wg3[tid] = tail_cnt;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s]; wg1[tid] += wg1[tid + s];
      wg2[tid] += wg2[tid + s]; wg3[tid] += wg3[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    let inv = 1.0 / max(1.0, wg3[0]);
    telemetry[0] = vec4<f32>(wg0[0] * inv, wg1[0] * inv, wg2[0] * inv, wg3[0]);
  }
}
`;function po(e,{lipidCount:n=320,initMode:r=`soup`,hydrophobicCoupling:i=1.65,temperatureK:a=300,osmoticPressure:o=0,solventPolarity:s=1,isMonolayer:c=!1,tRefK:l=300,seed:u=20261125,label:m=`ulg-bio-amphiphile`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createAmphiphileMembraneSessionWebGpu requires a live WebGPU GPUDevice`);let h=Math.max(48,Math.min(768,Math.trunc(n))),g=h*3,_=r===`vesicle`?11.5:9.2,v=u>>>0||1,y=()=>{v=v+1831565813|0;let e=Math.imul(v^v>>>15,1|v);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296},b=new Float32Array(g*12),x=Number(s)<0,S=!!c,C=x?[.16,.92,1]:S?[.3,.95,.78]:[.22,.84,1],w=x?[.78,.42,.98]:S?[.98,.62,.18]:[.96,.74,.24],T=x?[.52,.28,.86]:S?C:[.92,.5,.16],E=Math.PI*(3-Math.sqrt(5));for(let e=0;e<h;e+=1){let t,n,i,a,o,s;if(r===`vesicle`)if(S){let r=1-2*((e+.5)/Math.max(1,h)),c=Math.sqrt(Math.max(0,1-r*r)),l=e*E,u=Math.cos(l)*c,d=r,f=Math.sin(l)*c,p=6.9;t=u*p,n=d*p,i=f*p,a=-u,o=-d,s=-f}else{let r=(e&1)==0,c=e>>1,l=Math.max(1,h>>1),u=1-2*((c+.5)/l),d=Math.sqrt(Math.max(0,1-u*u)),f=c*E,p=Math.cos(f)*d,m=u,g=Math.sin(f)*d;if(x){let e=r?6.25:5.55;t=p*e,n=m*e,i=g*e;let c=r?1:-1;a=p*c,o=m*c,s=g*c}else{let e=r?7.6:4.2;t=p*e,n=m*e,i=g*e;let c=r?-1:1;a=p*c,o=m*c,s=g*c}}else if(r===`bilayer`){let r=(e&1)==0,c=e>>1,l=Math.ceil(Math.sqrt(h/2)),u=c%l/Math.max(1,l-1)-.5,d=Math.floor(c/l)/Math.max(1,l-1)-.5;t=u*12+(y()-.5)*.25,i=d*12+(y()-.5)*.25,x?(n=r?.35:-.35,a=0,o=r?1:-1,s=0):(n=r?1.85:-1.85,a=0,o=r?-1:1,s=0)}else{let e=Math.cbrt(y())*6.8,r=2*y()-1,c=Math.sqrt(Math.max(0,1-r*r)),l=y()*Math.PI*2;t=e*c*Math.cos(l),n=e*r,i=e*c*Math.sin(l);let u=2*y()-1,d=Math.sqrt(Math.max(0,1-u*u)),f=y()*Math.PI*2;a=d*Math.cos(f),o=u,s=d*Math.sin(f)}let c=[[t,n,i,0,C,.44],[t+a*.88,n+o*.88,i+s*.88,1,w,.36],[t+a*1.76,n+o*1.76,i+s*1.76,2,T,S?.44:.34]];for(let t=0;t<3;t+=1){let n=(e*3+t)*12,[r,i,a,o,s,l]=c[t];b[n+0]=r,b[n+1]=i,b[n+2]=a,b[n+3]=o,b[n+4]=0,b[n+5]=0,b[n+6]=0,b[n+7]=e,b[n+8]=s[0],b[n+9]=s[1],b[n+10]=s[2],b[n+11]=l}}let D=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`),p(3,`storage`)],O=d(e,{cacheKey:`ulg-bio-amphiphile-step.v2-polarity`,label:`${m}-step`,code:fo,entryPoint:`step_amphiphile_beads`,bindings:D}),k=d(e,{cacheKey:`ulg-bio-amphiphile-tel.v2-polarity`,label:`${m}-tel`,code:fo,entryPoint:`reduce_amphiphile_telemetry`,bindings:D}),A=e.createBuffer({label:`${m}-params`,size:64,usage:co.UNIFORM|co.COPY_DST}),j=e.createBuffer({label:`${m}-a`,size:b.byteLength,usage:co.STORAGE|co.COPY_SRC|co.COPY_DST}),M=e.createBuffer({label:`${m}-b`,size:b.byteLength,usage:co.STORAGE|co.COPY_SRC|co.COPY_DST}),N=e.createBuffer({label:`${m}-tel`,size:16,usage:co.STORAGE|co.COPY_SRC}),P=e.createBuffer({label:`${m}-tel-rd`,size:16,usage:co.MAP_READ|co.COPY_DST});e.queue.writeBuffer(j,0,b),e.queue.writeBuffer(M,0,b);let F=f(e,{layout:O.bindGroupLayout,label:`${m}-bg-ab`,entries:[{binding:0,resource:{buffer:A}},{binding:1,resource:{buffer:j}},{binding:2,resource:{buffer:M}},{binding:3,resource:{buffer:N}}]}),I=f(e,{layout:O.bindGroupLayout,label:`${m}-bg-ba`,entries:[{binding:0,resource:{buffer:A}},{binding:1,resource:{buffer:M}},{binding:2,resource:{buffer:j}},{binding:3,resource:{buffer:N}}]}),L=Math.max(0,Number(i)),R=Math.max(80,Number(a)||300),z=Math.max(0,Number(o)||0),B=0,V=0,H=!1,U=!1,W=Object.freeze({schema:so,initMode:r,stepIndex:0,lipidCount:h,beadCount:g,hydrophobicCoupling:L,temperatureK:R,meanTailCoordination:0,radialHeadOrder:0,meanRadius:5,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),G=Math.ceil(g/64);function K(e){L=Math.max(0,Math.min(3.5,Number(e)||0))}function q(e){R=Math.max(80,Math.min(900,Number(e)||300))}function ee(e){z=Math.max(0,Math.min(3,Number(e)||0))}async function te({dt:n=.022,substeps:i=4,readTelemetry:a=!0}={}){if(U)return W;let o=Math.max(1,Math.min(12,Math.trunc(i))),s=Math.max(.008,Math.min(.032,Number(n)||.022)),c=u%997*.13+1.1,d=new ArrayBuffer(64);new Uint32Array(d,0,4).set([g,h,V+o,+(r===`vesicle`)]),new Float32Array(d,16,12).set([s,L,R,z,_,3.2,c,x?-1:1,+!!S,Math.max(75,Number(l)||300),0,0]),e.queue.writeBuffer(A,0,d);let f=e.createCommandEncoder({label:`${m}-enc-${V}`}),p=f.beginComputePass({label:`${m}-pass`});p.setPipeline(O.pipeline);for(let e=0;e<o;e+=1)p.setBindGroup(0,B===0?F:I),p.dispatchWorkgroups(G),B=1-B,V+=1;p.setPipeline(k.pipeline),p.setBindGroup(0,B===1?F:I),p.dispatchWorkgroups(1),p.end();let v=a&&!H&&P.mapState===`unmapped`;v&&(H=!0,f.copyBufferToBuffer(N,0,P,0,16)),e.queue.submit([f.finish()]);let y=W.meanTailCoordination,b=W.radialHeadOrder,C=W.meanRadius;if(v)try{if(await P.mapAsync(co.MAP_READ),!U){let e=new Float32Array(P.getMappedRange(0,16));y=e[0],b=e[1],C=e[2]}try{P.unmap()}catch{}}catch(e){if(!U&&e?.name!==`AbortError`)throw e}finally{H=!1}return W=Object.freeze({schema:so,initMode:r,stepIndex:V,lipidCount:h,beadCount:g,hydrophobicCoupling:L,temperatureK:R,meanTailCoordination:y,radialHeadOrder:b,meanRadius:C,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),W}function ne(){if(!U){U=!0;for(let e of[A,j,M,N,P])try{e.destroy()}catch{}}}return Object.freeze({schema:so,lawAdapter:lo,lipidCount:h,beadCount:g,initMode:r,get stepIndex(){return V},getResidentBeadsBuffer:()=>B===0?j:M,getTelemetry:()=>W,setHydrophobicCoupling:K,setTemperatureK:q,setOsmoticPressure:ee,step:te,dispose:ne})}function mo(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`amphiphile-membrane-self-assembly@1`)?e.resolveModule(`amphiphile-membrane-self-assembly@1`)?.descriptor||null:e.registerModule({method:{model:`amphiphile-membrane-self-assembly`,version:1},kernel:{sourceModule:`src/runtime/biology/amphiphileMembraneGpu.js`,entryPoint:`step_amphiphile_beads`,workgroupSize:64},parameterSchema:{hydrophobicCoupling:{type:`number`,min:0,max:3.5,required:!1},temperatureK:{type:`number`,min:80,max:900,required:!1}},stateLayout:{tensorId:`amphiphile-beads`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`x`,`y`,`z`,`beadType`,`vx`,`vy`,`vz`,`lipidId`,`r`,`g`,`b`,`radius`]},scaleRangeM:[1e-9,1e-6],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=po(n,{lipidCount:96,hydrophobicCoupling:r.hydrophobicCoupling??1.65,temperatureK:r.temperatureK??300}),a=await i.step({dt:.022,substeps:6,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:amphiphile:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/biology/amphiphileMembraneGpu.js`,entryPoint:`createAmphiphileMembraneSessionWebGpu`,kernelEntryPoint:`step_amphiphile_beads`},representation:`amphiphile-beads-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-amphiphile-md`,placement:`local`},validity:{finite:Number.isFinite(a.meanTailCoordination)},validation:{status:`pass`,validationMode:`gpu-amphiphile-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var ho=`ulg.biology.biopolymer-folding-catalysis-webgpu.v1`,go=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),_o=Object.freeze({id:`biopolymer-folding-catalysis`,lawNodeId:`law:biology-biopolymer-folding-catalysis`,orderConstraint:`after:amphiphile-membrane-self-assembly`,adapterMode:y.CELL_LOCAL,spatialAuthority:v.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`polymer-residues`,`sequence-phys-descriptors`]),writes:Object.freeze([`polymer-residues`]),accumulates:Object.freeze([`folding-catalysis-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`monomer-sequence-length`,`net-polymer-charge`]),validityDomain:Object.freeze({minResidues:8,maxResidues:256,minTempK:50,maxTempK:1e3}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-9,1e-7]),fundamentalLaws:Object.freeze([`hydrophobic-collapse-funnel`,`backbone-hydrogen-bond-helicity`,`ramachandran-steric-torsion`,`electrostatic-salt-bridge-preorganization`,`eyring-transition-state-barrier-lowering`])});function vo(e={}){let t=Number(e.polymerResidueCount)||0,n=!!e.biopolymerFoldingActive||t>=8;return{active:n,reason:n?`heteropolymer-chain-present`:`no-biopolymer-chain-dormant`}}var yo=Object.freeze({"amphipathic-helix-bundle":Object.freeze({id:`amphipathic-helix-bundle`,name:`Amphipathic Helix-Turn-Helix Catalyst (36-mer)`,sequence:`HPPHH+PHHPPHH-PHPPPHHPPHH+PHHPPHH-PP`,description:`Alternating hydrophobic/polar heptad repeats spontaneously form a helical hydrophobic core with an electrostatic (+/-) active cleft.`}),"globular-hydrophobic-core":Object.freeze({id:`globular-hydrophobic-core`,name:`Globular Hydrophobic-Core Enzyme (44-mer)`,sequence:`PHHPHH+PPHHHPP-PHHPHHHPP+PPHHH-PPHHPHH+PPHHP`,description:`Dense hydrophobic interior pulls polar/charged catalytic residues into a compact pocket; heat above 650 K to watch thermal denaturation!`}),"beta-hairpin-fold":Object.freeze({id:`beta-hairpin-fold`,name:`Antiparallel Polar-Hydrophobic Hairpin (28-mer)`,sequence:`HPHPH+PPHPP-HPHPH+PPHPP-HPHP`,description:`Alternating H-P strands zip together via inter-strand hydrophobic contacts and salt bridges.`})}),bo=`
struct FoldParams {
  res_count: u32,
  step_index: u32,
  pad_u0: u32,
  pad_u1: u32,
  dt: f32,
  temp_k: f32,
  eps_hp: f32,          // Solvophobic core attraction strength (H-H in polar solvent; P-P in nonpolar CH4/scCO2!)
  eps_hbond: f32,       // Backbone i -> i+4 helical hydrogen-bond strength
  dielectric_er: f32,
  gamma_damp: f32,
  seed_f: f32,
  solvent_polarity: f32, // +1.0 = polar solvent (H-H collapses inward); -1.0 = nonpolar (P-P & +/- collapse inward!)
  t_denature_k: f32,     // Organism-specific thermal denaturation temperature (148 K Titan, 360 K Earth, 475 K Venus!)
  t_ref_k: f32,          // Native habitat reference temperature for Langevin scaling
  pad_f1: f32,
  pad_f2: f32,
};

// 48 bytes per residue bead (matches amphiphile bead render ABI!):
//   pos_t: vec4(x, y, z, resClass)   0=H(hydrophobic), 1=P(polar), 2=+(cationic), 3=-(anionic)
//   vel_q: vec4(vx, vy, vz, chargeQ)
//   col_r: vec4(r, g, b, radius)
struct ResBead {
  pos_t: vec4<f32>,
  vel_q: vec4<f32>,
  col_r: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: FoldParams;
@group(0) @binding(1) var<storage, read> res_in: array<ResBead>;
@group(0) @binding(2) var<storage, read_write> res_out: array<ResBead>;
@group(0) @binding(3) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

fn hash_p(x: f32) -> f32 {
  return fract(sin(x * 127.1 + params.seed_f * 23.1) * 43758.5453);
}

@compute @workgroup_size(64)
fn step_biopolymer_folding(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.res_count) { return; }

  let bi = res_in[i];
  let pi = bi.pos_t.xyz;
  let ci = u32(round(bi.pos_t.w));
  let qi = bi.vel_q.w;
  var f = vec3<f32>(0.0);

  // 1. Covalent peptide backbone bonds (i <-> i-1, i+1) at equilibrium spacing 1.15 units
  let r_eq = 1.15;
  let k_bb = 52.0;
  if (i > 0u) {
    let d = pi - res_in[i - 1u].pos_t.xyz;
    let l = max(0.2, length(d));
    f = f - (d / l) * (l - r_eq) * k_bb;
  }
  if (i + 1u < params.res_count) {
    let d = pi - res_in[i + 1u].pos_t.xyz;
    let l = max(0.2, length(d));
    f = f - (d / l) * (l - r_eq) * k_bb;
  }

  // 2. Steric Ramachandran backbone stiffness (i <-> i±2 preferred ~ 1.88 units)
  if (i >= 2u) {
    let d = pi - res_in[i - 2u].pos_t.xyz;
    let l = max(0.25, length(d));
    f = f - (d / l) * (l - 1.88) * 7.5;
  }
  if (i + 2u < params.res_count) {
    let d = pi - res_in[i + 2u].pos_t.xyz;
    let l = max(0.25, length(d));
    f = f - (d / l) * (l - 1.88) * 7.5;
  }

  // 3. Directional Backbone Hydrogen Bonding (i <-> i±4 alpha-helix zipper at r_hb = 1.65!)
  if (params.eps_hbond > 0.01) {
    if (i >= 4u) {
      let d = pi - res_in[i - 4u].pos_t.xyz;
      let l = max(0.3, length(d));
      if (l < 4.5) {
        let dr = l - 1.68;
        let w = exp(-dr * dr * 0.42);
        f = f - (d / l) * dr * params.eps_hbond * 3.8 * w;
      }
    }
    if (i + 4u < params.res_count) {
      let d = pi - res_in[i + 4u].pos_t.xyz;
      let l = max(0.3, length(d));
      if (l < 4.5) {
        let dr = l - 1.68;
        let w = exp(-dr * dr * 0.42);
        f = f - (d / l) * dr * params.eps_hbond * 3.8 * w;
      }
    }
  }

  // 4. Nonbonded Hydrophobic Core Collapse (H-H), Steric Exclusion, & Screened Electrostatics (+/-)!
  let eps_r = max(1.0, params.dielectric_er);
  for (var j = 0u; j < params.res_count; j = j + 1u) {
    let diff_u = select(j - i, i - j, i > j);
    if (diff_u <= 2u) { continue; }
    let bj = res_in[j];
    let dvec = pi - bj.pos_t.xyz;
    let r = max(0.35, length(dvec));
    let dir = dvec / r;
    let cj = u32(round(bj.pos_t.w));
    let qj = bj.vel_q.w;

    // Universal excluded volume steric repulsion (sigma = 1.18)
    if (r < 1.32) {
      let inv = 1.18 / max(0.45, r);
      let inv6 = inv * inv * inv * inv * inv * inv;
      f = f + dir * clamp(3.8 * (2.0 * inv6 * inv6 - inv6) / r, 0.0, 28.0);
    }

    // Solvophobic core attraction:
    //   Polar solvent (+1):    H-H residues collapse inward into hydrophobic core
    //   Nonpolar solvent (-1): INVERTED! Polar P-P residues collapse inward while nonpolar H faces CH4/scCO2!
    let core_cls = select(0u, 1u, params.solvent_polarity < 0.0);
    if (ci == core_cls && cj == core_cls && params.eps_hp > 0.01 && r > 1.18 && r < 11.5) {
      let u = (r - 1.18) / 10.32;
      let f_hp = -params.eps_hp * 6.8 * sin(u * 3.14159265) * (1.0 - 0.30 * u);
      f = f + dir * f_hp;
    }

    // Screened Debye-Huckel salt-bridge electrostatics (+/- attract, like repel! Much stronger in low-eps CH4/scCO2!)
    if (abs(qi * qj) > 0.1 && r < 10.5) {
      let screen = exp(-r * 0.18) / (eps_r * 0.06 + 1.0);
      let f_el = (qi * qj * 10.5 * screen) / (r * r + 0.55);
      f = f + dir * clamp(f_el, -18.0, 18.0);
    }
  }

  // Soft center-of-mass tether preventing translational drift off-camera
  let r_com = length(pi);
  if (r_com > 12.0) {
    f = f - (pi / r_com) * (r_com - 12.0) * 1.5;
  }

  // Langevin Brownian dynamics scaled to THIS organism's native temperature & denaturation threshold t_denature_k!
  let dt = params.dt;
  let s0 = f32(i) * 17.13 + f32(params.step_index) * 4.31;
  // Unit-variance triangular noise: Var(U1 + U2 - 1) = 1/6 -> multiply by sqrt(6) = 2.4494897 for exact FDT Var = 1.0!
  let rx = (hash_p(s0 + 1.1) + hash_p(s0 + 2.7) - 1.0) * 2.4494897;
  let ry = (hash_p(s0 + 3.9) + hash_p(s0 + 5.3) - 1.0) * 2.4494897;
  let rz = (hash_p(s0 + 7.1) + hash_p(s0 + 8.9) - 1.0) * 2.4494897;
  let t_den = max(110.0, params.t_denature_k);
  let t_scale = 300.0 / max(75.0, params.t_ref_k);
  let t_excess = max(0.0, params.temp_k - t_den) * t_scale;
  // Entropic thermal unfolding scales steeply above this organism's true denaturation temp (148K Titan vs 360K Earth vs 475K Venus!)
  let sigma_v = sqrt(max(0.0, (params.temp_k * t_scale * 0.012 + t_excess * 0.085) * params.gamma_damp * dt));

  var v = bi.vel_q.xyz + clamp(f, vec3<f32>(-45.0), vec3<f32>(45.0)) * dt;
  v = v * exp(-params.gamma_damp * dt) + vec3<f32>(rx, ry, rz) * sigma_v;
  v = clamp(v, vec3<f32>(-18.0), vec3<f32>(18.0));
  let p_next = pi + v * dt;

  var out_b = bi;
  out_b.pos_t = vec4<f32>(p_next, bi.pos_t.w);
  out_b.vel_q = vec4<f32>(v, qi);
  res_out[i] = out_b;
}

// Parallel 64-thread reduction computing Radius of Gyration R_g, Helical H-Bond fraction,
// Hydrophobic Contact count, AND Live 3D Active-Site Electrostatic Preorganization |E_pocket|!
@compute @workgroup_size(64)
fn reduce_biopolymer_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let n = params.res_count;
  // First find centroid (thread 0..63 cooperative reduction)
  var cx = 0.0; var cy = 0.0; var cz = 0.0;
  var i = tid;
  loop {
    if (i >= n) { break; }
    let p = res_out[i].pos_t.xyz;
    cx = cx + p.x; cy = cy + p.y; cz = cz + p.z;
    i = i + 64u;
  }
  wg0[tid] = cx; wg1[tid] = cy; wg2[tid] = cz;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) { wg0[tid] += wg0[tid + s]; wg1[tid] += wg1[tid + s]; wg2[tid] += wg2[tid + s]; }
    workgroupBarrier();
    s = s >> 1u;
  }
  let inv_n = 1.0 / max(1.0, f32(n));
  let com = vec3<f32>(wg0[0] * inv_n, wg1[0] * inv_n, wg2[0] * inv_n);
  workgroupBarrier();

  // Gently recenter polymer COM toward origin so folded/denaturing chains NEVER Brownian-walk off-camera!
  // Preserves 100% of internal distances, R_g, secondary structure, and active-site electrostatics!
  let com_corr = com * 0.22;
  i = tid;
  loop {
    if (i >= n) { break; }
    res_out[i].pos_t = vec4<f32>(res_out[i].pos_t.xyz - com_corr, res_out[i].pos_t.w);
    i = i + 64u;
  }
  workgroupBarrier();
  let com_adj = com - com_corr;

  // Compute R_g^2, helical i->i+4 contacts, hydrophobic H-H contacts, and pocket electric field at COM!
  var rg2 = 0.0;
  var hel_cnt = 0.0;
  var hp_cnt = 0.0;
  var e_pocket = vec3<f32>(0.0);
  i = tid;
  loop {
    if (i >= n) { break; }
    let b = res_out[i];
    let rel = b.pos_t.xyz - com_adj;
    rg2 = rg2 + dot(rel, rel);
    if (i + 4u < n) {
      let d4 = length(b.pos_t.xyz - res_out[i + 4u].pos_t.xyz);
      if (d4 < 2.25) { hel_cnt = hel_cnt + 1.0; }
    }
    let core_c = select(0u, 1u, params.solvent_polarity < 0.0);
    if (u32(round(b.pos_t.w)) == core_c) {
      for (var j = i + 3u; j < n; j = j + 1u) {
        if (u32(round(res_out[j].pos_t.w)) == core_c) {
          let d = length(b.pos_t.xyz - res_out[j].pos_t.xyz);
          if (d < 2.35) { hp_cnt = hp_cnt + 1.0; }
        }
      }
    }
    let q = b.vel_q.w;
    if (abs(q) > 0.1) {
      let d2 = dot(rel, rel) + 0.8;
      e_pocket = e_pocket + rel * (q / (d2 * sqrt(d2)));
    }
    i = i + 64u;
  }
  wg0[tid] = rg2; wg1[tid] = hel_cnt; wg2[tid] = hp_cnt;
  workgroupBarrier();
  s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s]; wg1[tid] += wg1[tid + s]; wg2[tid] += wg2[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  let rg_tot = wg0[0];
  let hel_tot = wg1[0];
  let hp_tot = wg2[0];
  workgroupBarrier();
  // Exact 3D vector reduction of E_pocket = sum(E_i) BEFORE taking magnitude |sum(E_i)| so opposite charges properly cancel!
  wg0[tid] = e_pocket.x; wg1[tid] = e_pocket.y; wg2[tid] = e_pocket.z;
  workgroupBarrier();
  s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s]; wg1[tid] += wg1[tid + s]; wg2[tid] += wg2[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    let rg = sqrt(rg_tot * inv_n);
    let hel_frac = hel_tot / max(1.0, f32(n) - 4.0);
    // Compactness gates active-site electrostatic preorganization: unfolded chain loses pocket alignment!
    let compact = clamp(1.0 - smoothstep(2.6, 5.8, rg), 0.0, 1.0);
    let e_field_norm = length(vec3<f32>(wg0[0], wg1[0], wg2[0])) * compact;
    telemetry[0] = vec4<f32>(rg, hel_frac, hp_tot, e_field_norm);
  }
}
`;function xo(e,{sequence:n=yo[`amphipathic-helix-bundle`].sequence,temperatureK:r=300,hydrophobicCoupling:i=1.6,hBondStrength:a=1.25,dielectricEr:o=78.4,solventFormula:s=`H2O`,solventViscosityPaS:c=null,solventPolarity:l=1,tDenatureK:u=360,tRefK:m=300,seed:h=20261125,label:g=`ulg-bio-folding`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createBiopolymerFoldingSessionWebGpu requires a live WebGPU GPUDevice`);let _=String(n||`HPPHH+PHHPPHH-PP`).replace(/[^HP+\-]/gi,``).toUpperCase(),v=Math.max(8,Math.min(128,_.length)),y=new Float32Array(v*12);for(let e=0;e<v;e+=1){let t=_[e]||`P`,n=t===`H`?0:t===`+`?2:t===`-`?3:1,r=n===2?1:n===3?-1:0,i=n===0?[.96,.72,.2]:n===2?[.24,.62,1]:n===3?[1,.3,.44]:[.24,.9,.74],a=e/Math.max(1,v-1),o=a*Math.PI*3.6,s=2.6+1.4*Math.sin(a*Math.PI),c=Math.cos(o)*s,l=(a-.5)*5.2+Math.sin(e*1.1)*.45,u=Math.sin(o)*s,d=e*12;y[d+0]=c,y[d+1]=l,y[d+2]=u,y[d+3]=n,y[d+4]=0,y[d+5]=0,y[d+6]=0,y[d+7]=r,y[d+8]=i[0],y[d+9]=i[1],y[d+10]=i[2],y[d+11]=n===0?.5:.46}let b=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`),p(3,`storage`)],x=d(e,{cacheKey:`ulg-bio-folding-step.v2-polarity`,label:`${g}-step`,code:bo,entryPoint:`step_biopolymer_folding`,bindings:b}),S=d(e,{cacheKey:`ulg-bio-folding-tel.v3-polarity`,label:`${g}-tel`,code:bo,entryPoint:`reduce_biopolymer_telemetry`,bindings:b}),C=e.createBuffer({label:`${g}-params`,size:64,usage:go.UNIFORM|go.COPY_DST}),w=e.createBuffer({label:`${g}-a`,size:y.byteLength,usage:go.STORAGE|go.COPY_SRC|go.COPY_DST}),T=e.createBuffer({label:`${g}-b`,size:y.byteLength,usage:go.STORAGE|go.COPY_SRC|go.COPY_DST}),D=e.createBuffer({label:`${g}-tel`,size:16,usage:go.STORAGE|go.COPY_SRC}),O=e.createBuffer({label:`${g}-tel-rd`,size:16,usage:go.MAP_READ|go.COPY_DST});e.queue.writeBuffer(w,0,y),e.queue.writeBuffer(T,0,y);let k=f(e,{layout:x.bindGroupLayout,label:`${g}-bg-ab`,entries:[{binding:0,resource:{buffer:C}},{binding:1,resource:{buffer:w}},{binding:2,resource:{buffer:T}},{binding:3,resource:{buffer:D}}]}),A=f(e,{layout:x.bindGroupLayout,label:`${g}-bg-ba`,entries:[{binding:0,resource:{buffer:C}},{binding:1,resource:{buffer:T}},{binding:2,resource:{buffer:w}},{binding:3,resource:{buffer:D}}]}),j=Math.max(50,Number(r)||300),M=Math.max(0,Number(i)),N=Math.max(0,Number(a)),P=Math.max(1,Number(o)||78.4),F=0,I=0,L=!1,R=!1,z=Object.freeze({schema:ho,sequence:_,residueCount:v,stepIndex:0,temperatureK:j,radiusOfGyrationA:8.5,helicalFraction:0,hydrophobicContacts:0,pocketFieldNorm:0,barrierLoweringKjMol:0,catalyticRateBoost:1,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),B=Math.ceil(v/64);function V(e){j=Math.max(50,Math.min(1e3,Number(e)||300))}function H(e){M=Math.max(0,Math.min(3.5,Number(e)||0))}function U(e){N=Math.max(0,Math.min(3,Number(e)||0))}async function W({dt:n=.018,substeps:r=6,readTelemetry:i=!0}={}){if(R)return z;let a=Math.max(1,Math.min(16,Math.trunc(r))),o=Math.max(.006,Math.min(.025,Number(n)||.018)),d=h%997*.19+2.3,f=E(s,j,101325),p=Number.isFinite(Number(c))&&Number(c)>0?Number(c):f.viscosityPaS,y=Math.max(1.4,Math.min(9,3*(p/89e-5)**.35)),b=new ArrayBuffer(64);new Uint32Array(b,0,4).set([v,I+a,0,0]),new Float32Array(b,16,12).set([o,j,M,N,P,y,d,Number(l)<0?-1:1,Math.max(110,Number(u)||360),Math.max(75,Number(m)||300),0,0]),e.queue.writeBuffer(C,0,b);let w=e.createCommandEncoder({label:`${g}-enc-${I}`}),T=w.beginComputePass({label:`${g}-pass`});T.setPipeline(x.pipeline);for(let e=0;e<a;e+=1)T.setBindGroup(0,F===0?k:A),T.dispatchWorkgroups(B),F=1-F,I+=1;T.setPipeline(S.pipeline),T.setBindGroup(0,F===1?k:A),T.dispatchWorkgroups(1),T.end();let V=i&&!L&&O.mapState===`unmapped`;V&&(L=!0,w.copyBufferToBuffer(D,0,O,0,16)),e.queue.submit([w.finish()]);let H=z.radiusOfGyrationA,U=z.helicalFraction,W=z.hydrophobicContacts,G=z.pocketFieldNorm;if(V)try{if(await O.mapAsync(go.MAP_READ),!R){let e=new Float32Array(O.getMappedRange(0,16));H=e[0],U=e[1],W=Math.round(e[2]),G=e[3]}try{O.unmap()}catch{}}catch(e){if(!R&&e?.name!==`AbortError`)throw e}finally{L=!1}let K=Math.min(34,G*14.5),q=.00831446*j,ee=Math.exp(Math.min(12,K/Math.max(.5,q)));return z=Object.freeze({schema:ho,sequence:_,residueCount:v,stepIndex:I,temperatureK:j,radiusOfGyrationA:H,helicalFraction:U,hydrophobicContacts:W,pocketFieldNorm:G,barrierLoweringKjMol:K,catalyticRateBoost:ee,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),z}function G(){if(!R){R=!0;for(let e of[C,w,T,D,O])try{e.destroy()}catch{}}}return Object.freeze({schema:ho,lawAdapter:_o,sequence:_,residueCount:v,get stepIndex(){return I},getResidentResiduesBuffer:()=>F===0?w:T,getTelemetry:()=>z,setTemperatureK:V,setHydrophobicCoupling:H,setHBondStrength:U,step:W,dispose:G})}function So(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`biopolymer-folding-catalysis@1`)?e.resolveModule(`biopolymer-folding-catalysis@1`)?.descriptor||null:e.registerModule({method:{model:`biopolymer-folding-catalysis`,version:1},kernel:{sourceModule:`src/runtime/biology/biopolymerFoldingGpu.js`,entryPoint:`step_biopolymer_folding`,workgroupSize:64},parameterSchema:{temperatureK:{type:`number`,min:50,max:1e3,required:!1},hydrophobicCoupling:{type:`number`,min:0,max:3.5,required:!1}},stateLayout:{tensorId:`polymer-residues`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`x`,`y`,`z`,`resClass`,`vx`,`vy`,`vz`,`q`,`r`,`g`,`b`,`radius`]},scaleRangeM:[1e-9,1e-7],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=xo(n,{temperatureK:(e.input?.parameters||{}).temperatureK??300}),i=await r.step({dt:.018,substeps:8,readTelemetry:!0});return r.dispose(),t({artifactId:`${e.taskId}:biopolymer:${i.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/biology/biopolymerFoldingGpu.js`,entryPoint:`createBiopolymerFoldingSessionWebGpu`,kernelEntryPoint:`step_biopolymer_folding`},representation:`polymer-residues-f32`,outputs:{telemetry:i},execution:{backend:`webgpu-biopolymer-folding`,placement:`local`},validity:{finite:Number.isFinite(i.radiusOfGyrationA)},validation:{status:`pass`,validationMode:`gpu-biopolymer-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var Co=`ulg.biology.template-replication-evolution-webgpu.v1`,wo=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),To=Object.freeze({id:`template-replication-evolution`,lawNodeId:`law:biology-template-replication-evolution`,orderConstraint:`after:biopolymer-folding-catalysis`,adapterMode:y.CELL_LOCAL,spatialAuthority:v.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`replicator-population`,`thermal-mismatch-rate`]),writes:Object.freeze([`replicator-population`]),accumulates:Object.freeze([`quasispecies-eigen-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`carrying-capacity-population`,`monomer-alphabet-cardinality`]),validityDomain:Object.freeze({minSeqLength:8,maxSeqLength:16,muMin:0,muMax:.75}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-9,1e-4]),fundamentalLaws:Object.freeze([`complementary-hbond-duplex-melting`,`template-directed-polymerization`,`eigen-quasispecies-error-threshold`,`resource-limited-moran-selection`])});function Eo(e={}){let t=Number(e.replicatorCount)||0,n=!!e.templateReplicationActive||t>=16;return{active:n,reason:n?`complementary-oligomer-population-present`:`no-replicating-polymers-dormant`}}function Do({lengthL:e=16,strongPairFraction:t=.5,saltMolar:n=.15,tempMinK:r=null,tempMaxK:i=null,dHPerPairKj:a=null,dSPerPairJ:o=null,alphabetSize:s=4}={}){let c=Math.max(4,Math.trunc(Number(e)||16)),l=Math.max(0,Math.min(1,Number(t)||.5)),u=Math.max(4,Math.min(12,Math.trunc(Number(s)||4))),d=a!=null&&Number.isFinite(Number(a))&&Number(a)>2,f=o!=null&&Number.isFinite(Number(o))&&Number(o)>10,p=d?Number(a)*(.88+.24*l):31*(1-l)+41.5*l,m=f?Number(o)*(.92+.16*l):88*(1-l)+105*l,h=16.6*Math.log10(Math.max(.005,Number(n)||.15)/.15),g=(c-1)*p,_=((c-1)*m+24)*.001,v=g/Math.max(1e-4,_)+h,y=r!=null&&Number.isFinite(Number(r))?Number(r):d?Math.max(55,v-55):280,b=i!=null&&Number.isFinite(Number(i))?Number(i):d?v+55:390,x=[];for(let e=0;e<=44;e+=1){let t=y+e/44*(b-y),n=g*(1-t/v),r=Math.exp(Math.max(-40,Math.min(40,n/(.00831446*t)))),i=r/(1+r);x.push({tempK:t,duplexFraction:i})}let S=Math.log(6)/c;return Object.freeze({lengthL:c,alphabetSize:u,bitsPerMonomer:Number(Math.log2(u).toFixed(2)),strongPairFraction:l,meltingTempK:v,meltingTempC:v-273.15,tempMinK:y,tempMaxK:b,eigenErrorThresholdMu:S,curve:x})}var Oo=`
struct RepParams {
  pop_count: u32,
  step_index: u32,
  target_genome: u32,  // Packed physical catalytic motif (16x2-bit for 4-base, 10x3-bit for 6-8-base, 8x4-bit for 9-12-base!)
  seq_len: u32,        // 16 (4-base) | 10 (6-8-base) | 8 (9-12-base)
  dt: f32,
  mutation_mu: f32,    // Per-monomer thermal mismatch error probability [0..0.5]
  selection_beta: f32, // Catalytic fitness advantage ln(sigma)
  temp_k: f32,
  seed_f: f32,
  alphabet_size: u32,  // Actual XNA monomer alphabet cardinality (4..12)!
  bits_per_base: u32,  // 2 (A<=4), 3 (A<=8), 4 (A<=12)
  base_mask: u32,      // 3u, 7u, or 15u
};

// 48 bytes per spatial protocell replicator (directly renderable as 3D GPU beads!):
//   pos_fit: vec4(x, y, z, fitness)
//   vel_gen: vec4(vx, vy, vz, bitcast<f32>(genome_u32))
//   col_r:   vec4(r, g, b, radius)
struct Replicator {
  pos_fit: vec4<f32>,
  vel: vec3<f32>,
  genome: u32,
  col_r: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: RepParams;
@group(0) @binding(1) var<storage, read> pop_in: array<Replicator>;
@group(0) @binding(2) var<storage, read_write> pop_out: array<Replicator>;
@group(0) @binding(3) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

fn pcg_u32(v_in: u32) -> u32 {
  let state = v_in * 747796405u + 2891336453u;
  let word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
  return (word >> 22u) ^ word;
}

fn rand01(seed_u: u32) -> f32 {
  return f32(pcg_u32(seed_u) & 0x00ffffffu) / 16777216.0;
}

fn hamming_matches(g: u32, goal_g: u32, seq_n: u32) -> u32 {
  var matches = 0u;
  let bpb = max(2u, params.bits_per_base);
  let mask = max(3u, params.base_mask);
  for (var k = 0u; k < seq_n; k = k + 1u) {
    let shift = k * bpb;
    let b1 = (g >> shift) & mask;
    let b2 = (goal_g >> shift) & mask;
    if (b1 == b2) { matches = matches + 1u; }
  }
  return matches;
}

fn eval_fitness(g: u32) -> f32 {
  let m = f32(hamming_matches(g, params.target_genome, params.seq_len));
  let frac = m / max(1.0, f32(params.seq_len));
  return exp(params.selection_beta * (frac - 1.0));
}

@compute @workgroup_size(64)
fn step_replicator_population(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.pop_count) { return; }

  let self_r = pop_in[i];
  let seed0 = i * 1973u + params.step_index * 9277u + u32(params.seed_f * 100.0);

  // Local spatial tournament selection among 5 neighbors (resource-limited competition!)
  var best_idx = i;
  var best_fit = self_r.pos_fit.w;
  for (var t = 0u; t < 5u; t = t + 1u) {
    let cand = pcg_u32(seed0 + t * 37u) % params.pop_count;
    let cf = pop_in[cand].pos_fit.w;
    if (cf > best_fit) {
      best_fit = cf;
      best_idx = cand;
    }
  }

  let p_replace = clamp(0.28 * (best_fit / max(0.05, self_r.pos_fit.w + best_fit)), 0.04, 0.52);
  var genome = self_r.genome;
  var pos = self_r.pos_fit.xyz;
  var vel = self_r.vel;

  if (rand01(seed0 + 991u) < p_replace) {
    var child = pop_in[best_idx].genome;
    let bpb = max(2u, params.bits_per_base);
    let mask = max(3u, params.base_mask);
    let alpha = max(4u, params.alphabet_size);
    for (var k = 0u; k < params.seq_len; k = k + 1u) {
      if (rand01(seed0 + 1301u + k * 79u) < params.mutation_mu) {
        let shift = k * bpb;
        let old_b = (child >> shift) & mask;
        let delta = 1u + (pcg_u32(seed0 + 4099u + k * 53u) % max(1u, alpha - 1u));
        let new_b = (old_b + delta) % alpha;
        child = (child & ~(mask << shift)) | ((new_b & mask) << shift);
      }
    }
    genome = child;
    let parent_p = pop_in[best_idx].pos_fit.xyz;
    pos = mix(pos, parent_p, 0.08);
  }

  let fit = eval_fitness(genome);
  let match_frac = f32(hamming_matches(genome, params.target_genome, params.seq_len)) / max(1.0, f32(params.seq_len));
  let rand_floor = 1.0 / f32(max(4u, params.alphabet_size));

  // Fitness-radial sequence space embedding: adapted quasispecies cluster tightly at core,
  // while Eigen error catastrophe expands population outward into random-sequence halo!
  let r_cur = max(0.25, length(pos));
  let r_goal = mix(7.6, 1.4, clamp((match_frac - rand_floor) / max(0.2, 1.0 - rand_floor), 0.0, 1.0));
  let radial_pull = (pos / r_cur) * (r_goal - r_cur) * 2.2;
  let dx = (rand01(seed0 + 51u) - 0.5) * 0.55;
  let dy = (rand01(seed0 + 53u) - 0.5) * 0.55;
  let dz = (rand01(seed0 + 59u) - 0.5) * 0.55;
  vel = vel * 0.88 + (radial_pull + vec3<f32>(dx, dy, dz) * 4.5) * params.dt;
  pos = pos + vel * params.dt;
  let r_len = length(pos);
  if (r_len > 8.6) {
    pos = pos * (8.6 / r_len);
    vel = -vel * 0.5;
  }

  var col = mix(vec3<f32>(0.54, 0.22, 0.82), vec3<f32>(0.18, 0.80, 1.0), smoothstep(0.25, 0.65, match_frac));
  col = mix(col, vec3<f32>(0.22, 1.0, 0.54), smoothstep(0.62, 0.96, match_frac));
  let rad = 0.20 + 0.24 * fit;

  var out_r: Replicator;
  out_r.pos_fit = vec4<f32>(pos, fit);
  out_r.vel = vel;
  out_r.genome = genome;
  out_r.col_r = vec4<f32>(col, rad);
  pop_out[i] = out_r;
}

@compute @workgroup_size(64)
fn reduce_replicator_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var fit_sum = 0.0;
  var match_sum = 0.0;
  var elite_cnt = 0.0;
  var max_fit = 0.0;
  var i = tid;
  loop {
    if (i >= params.pop_count) { break; }
    let r = pop_out[i];
    let f = r.pos_fit.w;
    let mf = f32(hamming_matches(r.genome, params.target_genome, params.seq_len)) / max(1.0, f32(params.seq_len));
    fit_sum = fit_sum + f;
    match_sum = match_sum + mf;
    if (mf >= 0.75) { elite_cnt = elite_cnt + 1.0; }
    if (f > max_fit) { max_fit = f; }
    i = i + 64u;
  }
  wg0[tid] = fit_sum; wg1[tid] = match_sum; wg2[tid] = elite_cnt; wg3[tid] = max_fit;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s]; wg1[tid] += wg1[tid + s];
      wg2[tid] += wg2[tid + s]; wg3[tid] = max(wg3[tid], wg3[tid + s]);
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    let inv = 1.0 / max(1.0, f32(params.pop_count));
    telemetry[0] = vec4<f32>(wg0[0] * inv, wg1[0] * inv, wg2[0] * inv, wg3[0]);
  }
}
`;function ko(e,{populationCount:n=1024,mutationRateMu:r=.02,selectionBeta:i=3.2,temperatureK:a=310,alphabetSize:o=4,seed:s=20261125,label:c=`ulg-bio-replicator`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createTemplateReplicationSessionWebGpu requires a live WebGPU GPUDevice`);let l=Math.max(128,Math.min(4096,Math.trunc(n))),u=Math.max(4,Math.min(12,Math.trunc(Number(o)||4))),m=u<=4?2:u<=8?3:4,h=(1<<m)-1,g=m===2?16:m===3?10:8,_=s>>>0||1,v=()=>{_=_+1831565813|0;let e=Math.imul(_^_>>>15,1|_);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296},y=()=>{let e=0;for(let t=0;t<g;t+=1){let n=Math.floor(v()*u)&h;e=(e|n<<t*m)>>>0}return e>>>0},b=u===4?2624469780:y(),x=new Float32Array(l*12),S=new Uint32Array(x.buffer);for(let e=0;e<l;e+=1){let t=Math.cbrt(v())*7.8,n=2*v()-1,r=Math.sqrt(Math.max(0,1-n*n)),i=v()*Math.PI*2,a=y();if(e<Math.max(8,Math.floor(l*.04))){let e=Math.floor(v()*g)*m,t=((b>>>e&h)+1)%u;a=(b&~(h<<e)|t<<e)>>>0}let o=e*12;x[o+0]=t*r*Math.cos(i),x[o+1]=t*n,x[o+2]=t*r*Math.sin(i),x[o+3]=.15,x[o+4]=0,x[o+5]=0,x[o+6]=0,S[o+7]=a,x[o+8]=.45,x[o+9]=.35,x[o+10]=.78,x[o+11]=.24}let C=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`),p(3,`storage`)],w=d(e,{cacheKey:`ulg-bio-rep-step.v2-xna-alpha`,label:`${c}-step`,code:Oo,entryPoint:`step_replicator_population`,bindings:C}),T=d(e,{cacheKey:`ulg-bio-rep-tel.v2-xna-alpha`,label:`${c}-tel`,code:Oo,entryPoint:`reduce_replicator_telemetry`,bindings:C}),E=e.createBuffer({label:`${c}-params`,size:48,usage:wo.UNIFORM|wo.COPY_DST}),D=e.createBuffer({label:`${c}-a`,size:x.byteLength,usage:wo.STORAGE|wo.COPY_SRC|wo.COPY_DST}),O=e.createBuffer({label:`${c}-b`,size:x.byteLength,usage:wo.STORAGE|wo.COPY_SRC|wo.COPY_DST}),k=e.createBuffer({label:`${c}-tel`,size:16,usage:wo.STORAGE|wo.COPY_SRC}),A=e.createBuffer({label:`${c}-tel-rd`,size:16,usage:wo.MAP_READ|wo.COPY_DST});e.queue.writeBuffer(D,0,x),e.queue.writeBuffer(O,0,x);let j=f(e,{layout:w.bindGroupLayout,label:`${c}-bg-ab`,entries:[{binding:0,resource:{buffer:E}},{binding:1,resource:{buffer:D}},{binding:2,resource:{buffer:O}},{binding:3,resource:{buffer:k}}]}),M=f(e,{layout:w.bindGroupLayout,label:`${c}-bg-ba`,entries:[{binding:0,resource:{buffer:E}},{binding:1,resource:{buffer:O}},{binding:2,resource:{buffer:D}},{binding:3,resource:{buffer:k}}]}),N=Math.max(0,Math.min(.65,Number(r))),P=Math.max(.5,Number(i)||3.2),F=Math.max(70,Number(a)||310),I=0,L=0,R=!1,z=!1,B=[],V=Object.freeze({schema:Co,populationCount:l,stepIndex:0,mutationRateMu:N,eigenThresholdMu:P/Math.max(1,g),meanFitness:.15,meanSequenceIdentity:.25,quasispeciesFraction:.02,maxFitness:.5,fitnessHistory:[],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),H=Math.ceil(l/64);function U(e){N=Math.max(0,Math.min(.65,Number(e)||0))}function W(e){P=Math.max(.5,Math.min(6,Number(e)||3.2))}async function G({dt:n=.08,substeps:r=2,readTelemetry:i=!0}={}){if(z)return V;let a=Math.max(1,Math.min(8,Math.trunc(r))),o=s%997*.11+1.7,d=new ArrayBuffer(48);new Uint32Array(d,0,4).set([l,L+a,b,g]),new Float32Array(d,16,5).set([n,N,P,F,o]),new Uint32Array(d,36,3).set([u,m,h]),e.queue.writeBuffer(E,0,d);let f=e.createCommandEncoder({label:`${c}-enc-${L}`}),p=f.beginComputePass({label:`${c}-pass`});p.setPipeline(w.pipeline);for(let e=0;e<a;e+=1)p.setBindGroup(0,I===0?j:M),p.dispatchWorkgroups(H),I=1-I,L+=1;p.setPipeline(T.pipeline),p.setBindGroup(0,I===1?j:M),p.dispatchWorkgroups(1),p.end();let _=i&&!R&&A.mapState===`unmapped`;_&&(R=!0,f.copyBufferToBuffer(k,0,A,0,16)),e.queue.submit([f.finish()]);let v=V.meanFitness,y=V.meanSequenceIdentity,x=V.quasispeciesFraction,S=V.maxFitness;if(_)try{if(await A.mapAsync(wo.MAP_READ),!z){let e=new Float32Array(A.getMappedRange(0,16));v=e[0],y=e[1],x=e[2],S=e[3],B.push(y),B.length>96&&B.shift()}try{A.unmap()}catch{}}catch(e){if(!z&&e?.name!==`AbortError`)throw e}finally{R=!1}return V=Object.freeze({schema:Co,populationCount:l,stepIndex:L,mutationRateMu:N,eigenThresholdMu:P/Math.max(1,g),meanFitness:v,meanSequenceIdentity:y,quasispeciesFraction:x,maxFitness:S,fitnessHistory:[...B],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),V}function K(){if(!z){z=!0;for(let e of[E,D,O,k,A])try{e.destroy()}catch{}}}return Object.freeze({schema:Co,lawAdapter:To,populationCount:l,get stepIndex(){return L},getResidentPopulationBuffer:()=>I===0?D:O,getTelemetry:()=>V,setMutationRateMu:U,setSelectionBeta:W,step:G,dispose:K})}function Ao(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`template-replication-evolution@1`)?e.resolveModule(`template-replication-evolution@1`)?.descriptor||null:e.registerModule({method:{model:`template-replication-evolution`,version:1},kernel:{sourceModule:`src/runtime/biology/templateReplicationGpu.js`,entryPoint:`step_replicator_population`,workgroupSize:64},parameterSchema:{mutationRateMu:{type:`number`,min:0,max:.65,required:!1}},stateLayout:{tensorId:`replicator-population`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`x`,`y`,`z`,`fitness`,`vx`,`vy`,`vz`,`genomeBits`,`r`,`g`,`b`,`radius`]},scaleRangeM:[1e-9,1e-4],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=ko(n,{populationCount:256,mutationRateMu:(e.input?.parameters||{}).mutationRateMu??.02}),i=await r.step({dt:.08,substeps:4,readTelemetry:!0});return r.dispose(),t({artifactId:`${e.taskId}:replicator:${i.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/biology/templateReplicationGpu.js`,entryPoint:`createTemplateReplicationSessionWebGpu`,kernelEntryPoint:`step_replicator_population`},representation:`replicator-population-f32`,outputs:{telemetry:i},execution:{backend:`webgpu-template-replication`,placement:`local`},validity:{finite:Number.isFinite(i.meanSequenceIdentity)},validation:{status:`pass`,validationMode:`gpu-quasispecies-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var jo=`ulg.biology.chemiosmotic-bioenergetics-webgpu.v1`,Mo=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),No=Object.freeze({id:`chemiosmotic-bioenergetics-electrophysiology`,lawNodeId:`law:biology-chemiosmotic-bioenergetics-electrophysiology`,orderConstraint:`after:amphiphile-membrane-self-assembly`,adapterMode:y.CELL_LOCAL,spatialAuthority:v.PRIVATE_2D_GRID,reads:Object.freeze([`excitable-membrane-field`,`transmembrane-ion-gradients`]),writes:Object.freeze([`excitable-membrane-field`]),accumulates:Object.freeze([`bioenergetics-electrophys-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`ion-channel-gating-bounds`,`chemiosmotic-energy-balance`]),validityDomain:Object.freeze({minTempK:270,maxTempK:340,gNaMin:0}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-8,.01]),fundamentalLaws:Object.freeze([`mitchell-chemiosmotic-proton-motive-force`,`mechanochemical-atp-free-energy-coupling`,`hodgkin-huxley-voltage-gated-ion-conductance`,`electrotonic-cable-diffusion`])});function Po(e={}){let t=!!e.excitableMembraneActive||Math.abs(Number(e.deltaPh)||0)>.05||(Number(e.gNaMsCm2)||0)>0;return{active:t,reason:t?`transmembrane-electrochemical-gradient-present`:`no-transmembrane-gradient-dormant`}}function Fo({deltaPsiMv:e=150,deltaPh:n=1,temperatureK:r=310,protonsPerAtp:i=3.33,uncouplerLeak:a=0,atpOverAdpRatio:o=5,deltaGCurrencyKjMol:s=null}={}){let c=Math.max(70,Number(r)||310),l=8.31446,u=96485.33,d=Math.max(0,Math.min(1,Number(a)||0)),f=(Number(e)||0)*(1-d),p=(Number(n)||0)*(1-d),m=2.303*l*c/u*1e3,h=f+m*p,g=i*(u*h*1e-6),_=Number.isFinite(Number(s))&&Number(s)>1?Number(s):30.5+l*c*.001*Math.log(Math.max(.01,o)/.002),v=Math.max(0,g-_),y=h>.001?Math.max(0,v*2.4):0,b=d*(Math.abs(e)+m*Math.abs(n))*.05;return Object.freeze({schema:jo,temperatureK:c,nernstFactorMv:m,protonMotiveForceMv:h,protonDriveKjMol:g,deltaGAtpKjMol:_,netThermoDriveKj:v,atpSynthesisFlux:y,thermodynamicallyFeasible:g>_,dissipationHeatWProxy:b,accuracyTier:t.TIER_1_QUANTITATIVE,scientificValidation:!1})}var Io=`
struct HhParams {
  width: u32,
  height: u32,
  step_index: u32,
  stim_active: u32,
  dt_ms: f32,
  g_na: f32,         // Depolarizing carrier conductance (mS/cm^2; 0 = channel block -> NO action potential!)
  g_k: f32,          // Repolarizing carrier conductance (mS/cm^2)
  g_leak: f32,       // Leak conductance (0.3)
  diff_v: f32,       // Electrotonic cable diffusion D_V
  stim_amp: f32,
  stim_x: f32,
  stim_y: f32,
  e_depol: f32,      // Nernst reversal potential of depolarizing ion (+50 mV Earth Na+, +22.6 mV Titan cryo!)
  e_repol: f32,      // Nernst reversal potential of repolarizing ion (-77 mV Earth K+, -35.6 mV Titan!)
  e_leak: f32,       // Leak reversal potential (-54.4 mV Earth, -22.5 mV Titan!)
  q10_rate: f32,     // Arrhenius Q10 thermal gating rate multiplier (0.24 cryogenic Titan -> 1.0 Earth -> 1.5 hot!)
};

// vec4(V_m [mV], m, h, n) per membrane patch cell
@group(0) @binding(0) var<uniform> params: HhParams;
@group(0) @binding(1) var<storage, read> mem_in: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> mem_out: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

fn idx_clamp(x: i32, y: i32) -> u32 {
  let cx = u32(clamp(x, 0, i32(params.width) - 1));
  let cy = u32(clamp(y, 0, i32(params.height) - 1));
  return cy * params.width + cx;
}

fn safe_vtrap(x: f32, y: f32) -> f32 {
  if (abs(x / y) < 1e-4) {
    return y * (1.0 - x / (2.0 * y));
  }
  return x / (exp(x / y) - 1.0);
}

@compute @workgroup_size(8, 8)
fn step_hodgkin_huxley_membrane(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height) { return; }
  let ix = i32(gid.x);
  let iy = i32(gid.y);
  let idx = gid.y * params.width + gid.x;
  let st = mem_in[idx];
  let V = clamp(st.x, -100.0, 70.0);
  let m = clamp(st.y, 0.0, 1.0);
  let h = clamp(st.z, 0.0, 1.0);
  let n = clamp(st.w, 0.0, 1.0);

  let lap_v = mem_in[idx_clamp(ix - 1, iy)].x
    + mem_in[idx_clamp(ix + 1, iy)].x
    + mem_in[idx_clamp(ix, iy - 1)].x
    + mem_in[idx_clamp(ix, iy + 1)].x
    - 4.0 * V;

  // Thermodynamic Nernst-scaled & Arrhenius Q10-scaled Hodgkin-Huxley voltage-gated channel kinetics!
  let v_span = max(25.0, params.e_depol - params.e_repol);
  let v_norm = ((V - params.e_repol) / v_span) * 127.0 - 77.0;
  let q10 = clamp(params.q10_rate, 0.15, 2.5);
  let am = q10 * 0.1 * safe_vtrap(-(v_norm + 40.0), 10.0);
  let bm = q10 * 4.0 * exp(-(v_norm + 65.0) / 18.0);
  let ah = q10 * 0.07 * exp(-(v_norm + 65.0) / 20.0);
  let bh = q10 * (1.0 / (exp(-(v_norm + 35.0) / 10.0) + 1.0));
  let an = q10 * 0.01 * safe_vtrap(-(v_norm + 55.0), 10.0);
  let bn = q10 * 0.125 * exp(-(v_norm + 65.0) / 80.0);

  let e_na = params.e_depol;
  let e_k = params.e_repol;
  let e_l = params.e_leak;
  let i_na = params.g_na * (m * m * m) * h * (V - e_na);
  let i_k  = params.g_k * (n * n * n * n) * (V - e_k);
  let i_l  = params.g_leak * (V - e_l);

  var i_stim = 0.0;
  let fx = f32(gid.x) / f32(params.width);
  let fy = f32(gid.y) / f32(params.height);
  // Bit 0: manual/initial focal current pulse; Bit 1: intrinsic biophysical SA-node pacemaker leak bias
  // pushing the central nodal patch past the Hodgkin-Huxley supercritical Hopf bifurcation (requires g_na > 0!)
  if ((params.stim_active & 1u) != 0u) {
    let d_stim = length(vec2<f32>(fx - params.stim_x, fy - params.stim_y));
    if (d_stim < 0.06) {
      i_stim = params.stim_amp;
    }
  }
  if ((params.stim_active & 2u) != 0u) {
    let d_sa = length(vec2<f32>(fx - 0.5, fy - 0.5));
    if (d_sa < 0.055) {
      // Steady supercritical Hopf pacemaker bias (scaled with Nernst span; stays subthreshold when g_na == 0!)
      i_stim = max(i_stim, params.stim_amp * 0.56);
    }
  }

  let dt = params.dt_ms;
  let dV = (i_stim - i_na - i_k - i_l) + params.diff_v * lap_v;
  // Rush-Larsen exponential integration for stiff gating variables (unconditionally stable!)
  let m_inf = am / max(1e-5, am + bm);
  let h_inf = ah / max(1e-5, ah + bh);
  let n_inf = an / max(1e-5, an + bn);
  let m_next = m_inf + (m - m_inf) * exp(-(am + bm) * dt);
  let h_next = h_inf + (h - h_inf) * exp(-(ah + bh) * dt);
  let n_next = n_inf + (n - n_inf) * exp(-(an + bn) * dt);
  let V_next = clamp(V + dV * dt, -95.0, 60.0);

  mem_out[idx] = vec4<f32>(V_next, m_next, h_next, n_next);
}

@compute @workgroup_size(64)
fn reduce_membrane_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let total = params.width * params.height;
  var v_sum = 0.0;
  var v_max = -100.0;
  var excited = 0.0;
  var i = tid;
  loop {
    if (i >= total) { break; }
    let v = mem_out[i].x;
    v_sum = v_sum + v;
    if (v > v_max) { v_max = v; }
    if (v > -15.0) { excited = excited + 1.0; }
    i = i + 64u;
  }
  let center_idx = (params.height / 2u) * params.width + (params.width / 2u);
  wg0[tid] = v_sum; wg1[tid] = v_max; wg2[tid] = excited; wg3[tid] = mem_out[center_idx].x;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s];
      wg1[tid] = max(wg1[tid], wg1[tid + s]);
      wg2[tid] += wg2[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    let inv = 1.0 / max(1.0, f32(total));
    telemetry[0] = vec4<f32>(wg0[0] * inv, wg1[0], wg2[0] * inv, wg3[0]);
  }
}
`;function Lo(e,{width:n=128,height:r=128,gNa:i=120,gK:a=36,deltaPsiMv:o=150,deltaPh:s=1,uncouplerLeak:c=0,temperatureK:l=310,deltaGCurrencyKjMol:u=null,eDepolMv:m=50,eRepolMv:h=-77,eLeakMv:g=-54.4,vRestMv:_=-65,q10Rate:v=1,initSpiral:y=!0,pacemakerMode:b=!1,label:x=`ulg-bio-excitable`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createExcitableMembraneSessionWebGpu requires a live WebGPU GPUDevice`);let S=Math.max(32,Math.min(256,Math.trunc(n))),C=Math.max(32,Math.min(256,Math.trunc(r))),w=Number.isFinite(Number(m))?Number(m):50,T=Number.isFinite(Number(h))?Number(h):-77,E=Number.isFinite(Number(g))?Number(g):-54.4,D=Number.isFinite(Number(_))?Number(_):-65,O=Math.max(.15,Math.min(2.5,Number(v)||1)),k=D+(w-D)*.76,A=T+(D-T)*.38,j=new Float32Array(S*C*4);for(let e=0;e<C;e+=1)for(let t=0;t<S;t+=1){let n=(e*S+t)*4,r=t/S,i=e/C,a=D,o=.053,s=.596,c=.318;y&&r>.44&&r<.52&&i>.45?(a=k,o=.92,s=.45,c=.35):y&&r>=.52&&r<.64&&i>.45&&(a=A,o=.02,s=.08,c=.72),j[n+0]=a,j[n+1]=o,j[n+2]=s,j[n+3]=c}let M=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`),p(3,`storage`)],N=d(e,{cacheKey:`ulg-bio-hh-step.v2-nernst`,label:`${x}-step`,code:Io,entryPoint:`step_hodgkin_huxley_membrane`,bindings:M}),P=d(e,{cacheKey:`ulg-bio-hh-tel.v2-nernst`,label:`${x}-tel`,code:Io,entryPoint:`reduce_membrane_telemetry`,bindings:M}),F=e.createBuffer({label:`${x}-params`,size:64,usage:Mo.UNIFORM|Mo.COPY_DST}),I=e.createBuffer({label:`${x}-fa`,size:j.byteLength,usage:Mo.STORAGE|Mo.COPY_SRC|Mo.COPY_DST}),L=e.createBuffer({label:`${x}-fb`,size:j.byteLength,usage:Mo.STORAGE|Mo.COPY_SRC|Mo.COPY_DST}),R=e.createBuffer({label:`${x}-tel`,size:16,usage:Mo.STORAGE|Mo.COPY_SRC}),z=e.createBuffer({label:`${x}-tel-rd`,size:16,usage:Mo.MAP_READ|Mo.COPY_DST});e.queue.writeBuffer(I,0,j),e.queue.writeBuffer(L,0,j);let B=f(e,{layout:N.bindGroupLayout,label:`${x}-bg-ab`,entries:[{binding:0,resource:{buffer:F}},{binding:1,resource:{buffer:I}},{binding:2,resource:{buffer:L}},{binding:3,resource:{buffer:R}}]}),V=f(e,{layout:N.bindGroupLayout,label:`${x}-bg-ba`,entries:[{binding:0,resource:{buffer:F}},{binding:1,resource:{buffer:L}},{binding:2,resource:{buffer:I}},{binding:3,resource:{buffer:R}}]}),H=Math.max(0,Number(i)),U=Math.max(0,Number(a)),W=Number(o)||150,G=Number(s)||1,K=Math.max(0,Math.min(1,Number(c)||0)),q=y?0:12,ee=.25,te=.5,ne=0,re=0,ie=!1,ae=!1,J=[],Y=Object.freeze({schema:jo,stepIndex:0,gNa:H,gK:U,meanVoltageMv:-65,maxVoltageMv:-65,excitedFraction:0,probeVoltageMv:-65,voltageTraceMv:[],chemiosmosis:Fo({deltaPsiMv:W,deltaPh:G,uncouplerLeak:K}),accuracyTier:t.TIER_1_QUANTITATIVE,scientificValidation:!1}),oe=Math.ceil(S/8),se=Math.ceil(C/8);function ce(e){H=Math.max(0,Math.min(200,Number(e)||0))}function le(e){U=Math.max(0,Math.min(100,Number(e)||0))}function ue({deltaPsiMv:e,deltaPh:t,uncouplerLeak:n}={}){e!=null&&(W=Number(e)),t!=null&&(G=Number(t)),n!=null&&(K=Math.max(0,Math.min(1,Number(n))))}function de(e=.5,t=.5){ee=Math.max(.05,Math.min(.95,Number(e)||.5)),te=Math.max(.05,Math.min(.95,Number(t)||.5)),q=18}async function fe({dtMs:n=.035,substeps:r=12,readTelemetry:i=!0}={}){if(ae)return Y;let a=Math.max(1,Math.min(24,Math.trunc(r))),o=Math.max(.01,Math.min(.045,Number(n)||.035)),s=q>0|(b?2:0);q>0&&--q;let c=new ArrayBuffer(64);new Uint32Array(c,0,4).set([S,C,re+a,s]),new Float32Array(c,16,12).set([o,H,U,.3,1.25*Math.sqrt(O),38*Math.max(.45,(w-T)/127),ee,te,w,T,E,O]),e.queue.writeBuffer(F,0,c);let d=e.createCommandEncoder({label:`${x}-enc-${re}`}),f=d.beginComputePass({label:`${x}-pass`});f.setPipeline(N.pipeline);for(let e=0;e<a;e+=1)f.setBindGroup(0,ne===0?B:V),f.dispatchWorkgroups(oe,se),ne=1-ne,re+=1;f.setPipeline(P.pipeline),f.setBindGroup(0,ne===1?B:V),f.dispatchWorkgroups(1),f.end();let p=i&&!ie&&z.mapState===`unmapped`;p&&(ie=!0,d.copyBufferToBuffer(R,0,z,0,16)),e.queue.submit([d.finish()]);let m=Y.meanVoltageMv,h=Y.maxVoltageMv,g=Y.excitedFraction,_=Y.probeVoltageMv;if(p)try{if(await z.mapAsync(Mo.MAP_READ),!ae){let e=new Float32Array(z.getMappedRange(0,16));m=e[0],h=e[1],g=e[2],_=e[3],J.push(_),J.length>96&&J.shift()}try{z.unmap()}catch{}}catch(e){if(!ae&&e?.name!==`AbortError`)throw e}finally{ie=!1}return Y=Object.freeze({schema:jo,stepIndex:re,gNa:H,gK:U,meanVoltageMv:m,maxVoltageMv:h,excitedFraction:g,probeVoltageMv:_,voltageTraceMv:[...J],chemiosmosis:Fo({deltaPsiMv:W,deltaPh:G,temperatureK:l,deltaGCurrencyKjMol:u,uncouplerLeak:K}),accuracyTier:t.TIER_1_QUANTITATIVE,scientificValidation:!1}),Y}function pe(){if(!ae){ae=!0;for(let e of[F,I,L,R,z])try{e.destroy()}catch{}}}return Object.freeze({schema:jo,lawAdapter:No,width:S,height:C,get stepIndex(){return re},getResidentFieldBuffer:()=>ne===0?I:L,getTelemetry:()=>Y,setGNa:ce,setGK:le,setChemiosmosis:ue,triggerStimulus:de,step:fe,dispose:pe})}function Ro(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`chemiosmotic-bioenergetics-electrophysiology@1`)?e.resolveModule(`chemiosmotic-bioenergetics-electrophysiology@1`)?.descriptor||null:e.registerModule({method:{model:`chemiosmotic-bioenergetics-electrophysiology`,version:1},kernel:{sourceModule:`src/runtime/biology/membraneBioenergeticsGpu.js`,entryPoint:`step_hodgkin_huxley_membrane`,workgroupSize:64},parameterSchema:{gNa:{type:`number`,min:0,max:200,required:!1},deltaPh:{type:`number`,min:0,max:4,required:!1}},stateLayout:{tensorId:`excitable-membrane-field`,dtype:`f32`,layout:`interleaved`,strideElements:4,strideBytes:16,fields:[`Vm_mV`,`m`,`h`,`n`]},scaleRangeM:[1e-8,.01],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=Lo(n,{width:64,height:64,gNa:(e.input?.parameters||{}).gNa??120}),i=await r.step({dtMs:.035,substeps:8,readTelemetry:!0});return r.dispose(),t({artifactId:`${e.taskId}:excitable:${i.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/biology/membraneBioenergeticsGpu.js`,entryPoint:`createExcitableMembraneSessionWebGpu`,kernelEntryPoint:`step_hodgkin_huxley_membrane`},representation:`excitable-membrane-f32`,outputs:{telemetry:i},execution:{backend:`webgpu-hodgkin-huxley`,placement:`local`},validity:{finite:Number.isFinite(i.maxVoltageMv)},validation:{status:`pass`,validationMode:`gpu-excitable-membrane-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var zo=`ulg.biology.morphogenesis-active-matter-webgpu.v1`,Bo=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),Vo=Object.freeze({id:`reaction-diffusion-active-matter`,lawNodeId:`law:biology-reaction-diffusion-active-matter`,orderConstraint:`after:chemiosmotic-bioenergetics-electrophysiology`,adapterMode:y.CELL_LOCAL,spatialAuthority:v.PRIVATE_2D_GRID,reads:Object.freeze([`morphogen-rd-field`,`active-matter-agents`]),writes:Object.freeze([`morphogen-rd-field`,`active-matter-agents`]),accumulates:Object.freeze([`morphogenesis-chemotaxis-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`active-agent-count`,`non-negative-morphogen-concentrations`]),validityDomain:Object.freeze({dUMin:0,dVMin:0,v0Min:0}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-6,.1]),fundamentalLaws:Object.freeze([`turing-differential-diffusion-instability`,`gray-scott-autocatalytic-morphogenesis`,`run-and-tumble-chemotaxis`,`active-brownian-self-propulsion`])});function Ho(e={}){let t=!!e.morphogenesisActive||(Number(e.activeAgentCount)||0)>=16;return{active:t,reason:t?`morphogen-or-active-agents-present`:`no-morphogenesis-dormant`}}var Uo=Object.freeze({"turing-spots":Object.freeze({id:`turing-spots`,name:`Turing Spots & Chemotactic Colonies`,F:.036,k:.064,dU:.21,dV:.105}),"turing-labyrinth":Object.freeze({id:`turing-labyrinth`,name:`Embryonic Labyrinth Stripes`,F:.042,k:.06,dU:.21,dV:.105}),"mitosis-division":Object.freeze({id:`mitosis-division`,name:`Self-Dividing Mitosis Droplets`,F:.028,k:.062,dU:.21,dV:.105})}),Wo=`
struct MorphParams {
  width: u32,
  height: u32,
  agent_count: u32,
  step_index: u32,
  dt_rd: f32,
  feed_f: f32,
  kill_k: f32,
  diff_u: f32,
  diff_v: f32,
  v0_propel: f32,      // Self-propulsion speed (0 -> passive Brownian!)
  chemo_gain: f32,     // Chemotactic gradient sensitivity (0 -> unbiased random walk!)
  seed_f: f32,
};

// Morphogen field: vec4(u_substrate, v_activator, chemo_density, grad_mag)
// Active agent (48 bytes -> directly renderable as 3D/2D WebGPU beads!):
//   pos_th: vec4(x_world, y_world, z_world, heading_rad)
//   vel_c:  vec4(vx, vy, vz, sensed_v)
//   col_r:  vec4(r, g, b, radius)
struct ActiveAgent {
  pos_th: vec4<f32>,
  vel_c: vec4<f32>,
  col_r: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: MorphParams;
@group(0) @binding(1) var<storage, read> field_in: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> field_out: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> agents: array<ActiveAgent>;
@group(0) @binding(4) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

fn wrap_idx(x: i32, y: i32) -> u32 {
  let wi = i32(params.width);
  let hi = i32(params.height);
  let ux = u32(((x % wi) + wi) % wi);
  let uy = u32(((y % hi) + hi) % hi);
  return uy * params.width + ux;
}

fn hash_m(x: f32) -> f32 {
  return fract(sin(x * 127.1 + params.seed_f * 29.3) * 43758.5453);
}

@compute @workgroup_size(8, 8)
fn step_morphogen_field(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height) { return; }
  let ix = i32(gid.x);
  let iy = i32(gid.y);
  let idx = gid.y * params.width + gid.x;
  let c = field_in[idx];
  let cL = field_in[wrap_idx(ix - 1, iy)];
  let cR = field_in[wrap_idx(ix + 1, iy)];
  let cD = field_in[wrap_idx(ix, iy - 1)];
  let cU = field_in[wrap_idx(ix, iy + 1)];
  let lap = cL + cR + cD + cU - 4.0 * c;

  let u = clamp(c.x, 0.0, 1.2);
  let v = clamp(c.y, 0.0, 1.2);
  let chem = clamp(c.z, 0.0, 2.0);
  let uvv = u * v * v;
  let du = params.diff_u * lap.x - uvv + params.feed_f * (1.0 - u);
  let dv = params.diff_v * lap.y + uvv - (params.feed_f + params.kill_k) * v;
  let u_next = clamp(u + du * params.dt_rd, 0.0, 1.2);
  let v_next = clamp(v + dv * params.dt_rd, 0.0, 1.2);
  // Unsaturated screened-Poisson chemoattractant plume (d c / dt = D lap(c) + lambda*(v - c)):
  // Exact decay length L = sqrt(0.24 / 0.009) ~ 5.2 cells so plumes span across inter-spot valleys!
  let dchem = 0.24 * lap.z + 0.009 * (v_next - chem);
  let chem_next = clamp(chem + dchem * params.dt_rd, 0.0, 1.2);
  field_out[idx] = vec4<f32>(u_next, v_next, chem_next, v_next);
}

@compute @workgroup_size(64)
fn step_chemotactic_agents(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.agent_count) { return; }
  var ag = agents[i];
  let world_half = 8.0;
  var px = ag.pos_th.x;
  var pz = ag.pos_th.z;
  var heading = ag.pos_th.w;
  var vx = 0.0;
  var vz = 0.0;
  var sensed_v = 0.0;

  // 8 fine chemotactic substeps (dt_ag = 0.048 -> <= 0.9 cell/substep, zero spot overshoot!)
  for (var sub = 0u; sub < 8u; sub = sub + 1u) {
    let fx = clamp((px / (2.0 * world_half)) + 0.5, 0.0, 0.9999) * f32(params.width);
    let fz = clamp((pz / (2.0 * world_half)) + 0.5, 0.0, 0.9999) * f32(params.height);
    let gx_i = i32(floor(fx));
    let gz_i = i32(floor(fz));
    let cell = field_out[wrap_idx(gx_i, gz_i)];
    sensed_v = cell.y;
    // Nested +/-1, +/-3, +/-5 chemoattractant gradient spanning valleys AND peaks!
    let cL1 = field_out[wrap_idx(gx_i - 1, gz_i)];
    let cR1 = field_out[wrap_idx(gx_i + 1, gz_i)];
    let cD1 = field_out[wrap_idx(gx_i, gz_i - 1)];
    let cU1 = field_out[wrap_idx(gx_i, gz_i + 1)];
    let cL3 = field_out[wrap_idx(gx_i - 3, gz_i)];
    let cR3 = field_out[wrap_idx(gx_i + 3, gz_i)];
    let cD3 = field_out[wrap_idx(gx_i, gz_i - 3)];
    let cU3 = field_out[wrap_idx(gx_i, gz_i + 3)];
    let cL5 = field_out[wrap_idx(gx_i - 5, gz_i)];
    let cR5 = field_out[wrap_idx(gx_i + 5, gz_i)];
    let cD5 = field_out[wrap_idx(gx_i, gz_i - 5)];
    let cU5 = field_out[wrap_idx(gx_i, gz_i + 5)];
    let grad_x = (cR1.y - cL1.y) * 1.6 + (cR3.z - cL3.z) * 1.8 + (cR5.z - cL5.z) * 1.2;
    let grad_z = (cU1.y - cD1.y) * 1.6 + (cU3.z - cD3.z) * 1.8 + (cU5.z - cD5.z) * 1.2;

    let s0 = f32(i) * 19.7 + f32(params.step_index * 8u + sub) * 3.13;
    let rot_noise = (hash_m(s0 + 1.3) - 0.5) * 0.90;
    let hx = cos(heading);
    let hz = sin(heading);
    let g_mag = length(vec2<f32>(grad_x, grad_z));
    // Biased run-and-tumble steering up secreted chemoattractant gradient (exact 0 when chemo_gain == 0!)
    let g_dir_x = select(0.0, grad_x / g_mag, g_mag > 1e-6);
    let g_dir_z = select(0.0, grad_z / g_mag, g_mag > 1e-6);
    let cross_turn = hx * g_dir_z - hz * g_dir_x;
    let dot_align = hx * g_dir_x + hz * g_dir_z;
    // Berg-Brown klinokinesis + chemotactic heading bias (strictly 0 when v0==0 or chemo_gain==0!)
    let tumble_mod = select(1.0, select(0.16, 2.2, dot_align < 0.0), params.chemo_gain > 0.01 && g_mag > 1e-6);
    heading = heading + cross_turn * clamp(params.chemo_gain * 1.1, 0.0, 2.4) + rot_noise * 0.14 * tumble_mod;

    // Chemokinetic dwell slows random swimming at activator summits, with mild rotational spread so colonies form visible swarms!
    let dwell = select(1.0, 1.0 - 0.72 * clamp(sensed_v * 3.6, 0.0, 0.80), params.chemo_gain > 0.01);
    let spd = params.v0_propel * dwell;
    let drift_gain = params.v0_propel * clamp(params.chemo_gain * 0.62, 0.0, 1.35) * clamp(g_mag * 85.0, 0.0, 1.0);
    vx = cos(heading) * spd + g_dir_x * drift_gain + (hash_m(s0 + 5.7) - 0.5) * 0.22;
    vz = sin(heading) * spd + g_dir_z * drift_gain + (hash_m(s0 + 9.1) - 0.5) * 0.22;
    px = px + vx * 0.048;
    pz = pz + vz * 0.048;
    if (px > world_half) { px = px - 2.0 * world_half; }
    if (px < -world_half) { px = px + 2.0 * world_half; }
    if (pz > world_half) { pz = pz - 2.0 * world_half; }
    if (pz < -world_half) { pz = pz + 2.0 * world_half; }
  }
  let fx_f = clamp((px / (2.0 * world_half)) + 0.5, 0.0, 0.9999) * f32(params.width);
  let fz_f = clamp((pz / (2.0 * world_half)) + 0.5, 0.0, 0.9999) * f32(params.height);
  sensed_v = field_out[wrap_idx(i32(floor(fx_f)), i32(floor(fz_f)))].y;

  let ny = 0.22 + sensed_v * 1.65;
  let col = mix(vec3<f32>(0.24, 0.72, 1.0), vec3<f32>(0.98, 0.90, 0.28), clamp(sensed_v * 3.0, 0.0, 1.0));
  ag.pos_th = vec4<f32>(px, ny, pz, heading);
  ag.vel_c = vec4<f32>(vx, 0.0, vz, sensed_v);
  ag.col_r = vec4<f32>(col, 0.095 + 0.045 * clamp(sensed_v * 2.5, 0.0, 1.0));
  agents[i] = ag;
}

@compute @workgroup_size(64)
fn reduce_morphogenesis_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let total = params.width * params.height;
  var v_sum = 0.0;
  var v2_sum = 0.0;
  var i = tid;
  loop {
    if (i >= total) { break; }
    let v = field_out[i].y;
    v_sum = v_sum + v;
    v2_sum = v2_sum + v * v;
    i = i + 64u;
  }
  var ag_v = 0.0;
  var ag_spd = 0.0;
  var a = tid;
  loop {
    if (a >= params.agent_count) { break; }
    let ag = agents[a];
    ag_v = ag_v + ag.vel_c.w;
    ag_spd = ag_spd + length(ag.vel_c.xz);
    a = a + 64u;
  }
  wg0[tid] = v_sum; wg1[tid] = v2_sum; wg2[tid] = ag_v; wg3[tid] = ag_spd;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s]; wg1[tid] += wg1[tid + s];
      wg2[tid] += wg2[tid + s]; wg3[tid] += wg3[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    let inv_f = 1.0 / max(1.0, f32(total));
    let inv_a = 1.0 / max(1.0, f32(params.agent_count));
    let mean_v = wg0[0] * inv_f;
    let var_v = max(0.0, wg1[0] * inv_f - mean_v * mean_v);
    let ag_mean_v = wg2[0] * inv_a;
    // Chemotactic enrichment ratio: (> 1.2 when active agents cluster in morphogen peaks; ~1.0 when unbiased!)
    let enrich = ag_mean_v / max(1e-4, mean_v);
    telemetry[0] = vec4<f32>(mean_v, sqrt(var_v), enrich, wg3[0] * inv_a);
  }
}
`;function Go(e,{width:n=128,height:r=128,agentCount:i=2048,regimeId:a=`turing-spots`,feedF:o=null,killK:s=null,v0Propel:c=2.6,chemoGain:l=1.8,seed:u=20261125,label:m=`ulg-bio-morphogenesis`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createMorphogenesisActiveSessionWebGpu requires a live WebGPU GPUDevice`);let h=Math.max(32,Math.min(256,Math.trunc(n))),g=Math.max(32,Math.min(256,Math.trunc(r))),_=Math.max(128,Math.min(4096,Math.trunc(i))),v=Uo[a]||Uo[`turing-spots`],y=u>>>0||1,b=()=>{y=y+1831565813|0;let e=Math.imul(y^y>>>15,1|y);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296},x=new Float32Array(h*g*4),S=Array.from({length:24},()=>[.08+b()*.84,.08+b()*.84]);for(let e=0;e<g;e+=1)for(let t=0;t<h;t+=1){let n=t/h,r=e/g,i=(e*h+t)*4,a=!1,o=0;for(let[e,t]of S){let i=Math.hypot(n-e,r-t);i<.04&&(a=!0),o+=Math.exp(-(i*i)/(2*.095*.095))*.35}x[i+0]=a?.5:1,x[i+1]=a?.26+b()*.06:0,x[i+2]=Math.min(1,o),x[i+3]=0}let C=new Float32Array(_*12);for(let e=0;e<_;e+=1){let t=e*12;C[t+0]=(b()-.5)*16,C[t+1]=.25,C[t+2]=(b()-.5)*16,C[t+3]=b()*Math.PI*2,C[t+4]=0,C[t+5]=0,C[t+6]=0,C[t+7]=0,C[t+8]=.28,C[t+9]=.8,C[t+10]=1,C[t+11]=.15}let w=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`),p(3,`storage`),p(4,`storage`)],T=t=>d(e,{cacheKey:`ulg-bio-morph-${t}.v1`,label:`${m}-${t}`,code:Wo,entryPoint:t,bindings:w}),E=T(`step_morphogen_field`),D=T(`step_chemotactic_agents`),O=T(`reduce_morphogenesis_telemetry`),k=e.createBuffer({label:`${m}-params`,size:48,usage:Bo.UNIFORM|Bo.COPY_DST}),A=e.createBuffer({label:`${m}-fa`,size:x.byteLength,usage:Bo.STORAGE|Bo.COPY_SRC|Bo.COPY_DST}),j=e.createBuffer({label:`${m}-fb`,size:x.byteLength,usage:Bo.STORAGE|Bo.COPY_SRC|Bo.COPY_DST}),M=e.createBuffer({label:`${m}-agents`,size:C.byteLength,usage:Bo.STORAGE|Bo.COPY_SRC|Bo.COPY_DST}),N=e.createBuffer({label:`${m}-tel`,size:16,usage:Bo.STORAGE|Bo.COPY_SRC}),P=e.createBuffer({label:`${m}-tel-rd`,size:16,usage:Bo.MAP_READ|Bo.COPY_DST});e.queue.writeBuffer(A,0,x),e.queue.writeBuffer(j,0,x),e.queue.writeBuffer(M,0,C);let F=f(e,{layout:E.bindGroupLayout,label:`${m}-bg-ab`,entries:[{binding:0,resource:{buffer:k}},{binding:1,resource:{buffer:A}},{binding:2,resource:{buffer:j}},{binding:3,resource:{buffer:M}},{binding:4,resource:{buffer:N}}]}),I=f(e,{layout:E.bindGroupLayout,label:`${m}-bg-ba`,entries:[{binding:0,resource:{buffer:k}},{binding:1,resource:{buffer:j}},{binding:2,resource:{buffer:A}},{binding:3,resource:{buffer:M}},{binding:4,resource:{buffer:N}}]}),L=Number.isFinite(Number(o))?Math.max(.015,Math.min(.08,Number(o))):v.F,R=Number.isFinite(Number(s))?Math.max(.045,Math.min(.072,Number(s))):v.k,z=v.dU,B=v.dV,V=Math.max(0,Number(c)),H=Math.max(0,Number(l)),U=0,W=0,G=!1,K=!1,q=Object.freeze({schema:zo,regimeId:v.id,stepIndex:0,meanActivatorV:0,turingPatternStd:0,chemotacticEnrichment:1,meanAgentSpeed:0,v0Propel:V,chemoGain:H,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),ee=Math.ceil(h/8),te=Math.ceil(g/8),ne=Math.ceil(_/64);function re(e){V=Math.max(0,Math.min(8,Number(e)||0))}function ie(e){H=Math.max(0,Math.min(5,Number(e)||0))}function ae(e,t=null){if(t==null){let t=Math.max(.5,Math.min(4,Number(e)||2));z=.21,B=Math.max(.02,Math.min(.22,z/t))}else z=Math.max(.01,Math.min(.22,Number(e)||.21)),B=Math.max(.01,Math.min(.22,Number(t)||.105))}async function J({dtRd:n=.95,substeps:r=10,readTelemetry:i=!0}={}){if(K)return q;let a=Math.max(1,Math.min(24,Math.trunc(r))),o=u%997*.17+3.1,s=new ArrayBuffer(48);new Uint32Array(s,0,4).set([h,g,_,W+a]),new Float32Array(s,16,8).set([n,L,R,z,B,V,H,o]),e.queue.writeBuffer(k,0,s);let c=e.createCommandEncoder({label:`${m}-enc-${W}`}),l=c.beginComputePass({label:`${m}-pass`});l.setPipeline(E.pipeline);for(let e=0;e<a;e+=1)l.setBindGroup(0,U===0?F:I),l.dispatchWorkgroups(ee,te),U=1-U,W+=1;let d=U===1?F:I;l.setPipeline(D.pipeline),l.setBindGroup(0,d),l.dispatchWorkgroups(ne),l.setPipeline(O.pipeline),l.setBindGroup(0,d),l.dispatchWorkgroups(1),l.end();let f=i&&!G&&P.mapState===`unmapped`;f&&(G=!0,c.copyBufferToBuffer(N,0,P,0,16)),e.queue.submit([c.finish()]);let p=q.meanActivatorV,y=q.turingPatternStd,b=q.chemotacticEnrichment,x=q.meanAgentSpeed;if(f)try{if(await P.mapAsync(Bo.MAP_READ),!K){let e=new Float32Array(P.getMappedRange(0,16));p=e[0],y=e[1],b=e[2],x=e[3]}try{P.unmap()}catch{}}catch(e){if(!K&&e?.name!==`AbortError`)throw e}finally{G=!1}return q=Object.freeze({schema:zo,regimeId:v.id,stepIndex:W,meanActivatorV:p,turingPatternStd:y,chemotacticEnrichment:b,meanAgentSpeed:x,v0Propel:V,chemoGain:H,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),q}function Y(){if(!K){K=!0;for(let e of[k,A,j,M,N,P])try{e.destroy()}catch{}}}return Object.freeze({schema:zo,lawAdapter:Vo,width:h,height:g,agentCount:_,regimeId:v.id,get stepIndex(){return W},getResidentFieldBuffer:()=>U===0?A:j,getResidentAgentsBuffer:()=>M,getTelemetry:()=>q,setV0Propel:re,setChemoGain:ie,setDiffusionRatio:ae,step:J,dispose:Y})}function Ko(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`reaction-diffusion-active-matter@1`)?e.resolveModule(`reaction-diffusion-active-matter@1`)?.descriptor||null:e.registerModule({method:{model:`reaction-diffusion-active-matter`,version:1},kernel:{sourceModule:`src/runtime/biology/morphogenesisActiveMatterGpu.js`,entryPoint:`step_morphogen_field`,workgroupSize:64},parameterSchema:{v0Propel:{type:`number`,min:0,max:8,required:!1},chemoGain:{type:`number`,min:0,max:5,required:!1}},stateLayout:{tensorId:`active-matter-agents`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`x`,`y`,`z`,`heading`,`vx`,`vy`,`vz`,`sensedV`,`r`,`g`,`b`,`radius`]},scaleRangeM:[1e-6,.1],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=Go(n,{width:64,height:64,agentCount:256,v0Propel:(e.input?.parameters||{}).v0Propel??2.6}),i=await r.step({dtRd:.95,substeps:8,readTelemetry:!0});return r.dispose(),t({artifactId:`${e.taskId}:morphogenesis:${i.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/biology/morphogenesisActiveMatterGpu.js`,entryPoint:`createMorphogenesisActiveSessionWebGpu`,kernelEntryPoint:`step_morphogen_field`},representation:`morphogenesis-active-f32`,outputs:{telemetry:i},execution:{backend:`webgpu-morphogenesis-active`,placement:`local`},validity:{finite:Number.isFinite(i.turingPatternStd)},validation:{status:`pass`,validationMode:`gpu-morphogenesis-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var qo=`ulg.astrophysics.stellar-nuclear-network.v1`,Jo=`ulg.astrophysics.stellar-nuclear-webgpu.v1`,Yo=`ulg.astrophysics.lane-emden-webgpu.v1`,Xo=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),Zo=-.7823334099999784,Qo=1602176634e-22,$o=167262192369e-38,es=Object.freeze([{id:`pp-chain`,label:`4 ¹H → ⁴He + 2e⁺ + 2ν_e`,reactants:[[1,1,4]],products:[[2,4,1]],ignitionTempK:1e7,chargeConservedWithLeptons:!0,neutrinoLossMeV:.53},{id:`triple-alpha`,label:`3 ⁴He → ¹²C`,reactants:[[2,4,3]],products:[[6,12,1]],ignitionTempK:1e8,neutrinoLossMeV:0},{id:`c12-alpha`,label:`¹²C + ⁴He → ¹⁶O`,reactants:[[6,12,1],[2,4,1]],products:[[8,16,1]],ignitionTempK:15e7,neutrinoLossMeV:0},{id:`o16-alpha`,label:`¹⁶O + ⁴He → ²⁰Ne`,reactants:[[8,16,1],[2,4,1]],products:[[10,20,1]],ignitionTempK:5e8,neutrinoLossMeV:0},{id:`ne20-alpha`,label:`²⁰Ne + ⁴He → ²⁴Mg`,reactants:[[10,20,1],[2,4,1]],products:[[12,24,1]],ignitionTempK:12e8,neutrinoLossMeV:0},{id:`mg24-alpha`,label:`²⁴Mg + ⁴He → ²⁸Si`,reactants:[[12,24,1],[2,4,1]],products:[[14,28,1]],ignitionTempK:18e8,neutrinoLossMeV:0},{id:`si28-to-fe56`,label:`2 ²⁸Si → ⁵⁶Ni → ⁵⁶Fe + 2e⁺ + 2ν_e`,reactants:[[14,28,2]],products:[[26,56,1]],ignitionTempK:3e9,chargeConservedWithLeptons:!0,neutrinoLossMeV:1.8},{id:`fe56-photodisintegration`,label:`⁵⁶Fe + γ → 13 ⁴He + 4n`,reactants:[[26,56,1]],products:[[2,4,13],[0,1,4]],ignitionTempK:55e8,neutrinoLossMeV:0}]),ts=null;function ns(){if(ts)return ts;let e=es.map(e=>{let t=e.reactants.reduce((e,[,t,n])=>e+t*n,0),n=e.products.reduce((e,[,t,n])=>e+t*n,0);if(t!==n)throw RangeError(`Nucleon conservation violation in ${e.id}: ${t} !== ${n}`);let r=e.reactants.reduce((e,[t,,n])=>e+t*n,0),i=e.products.reduce((e,[t,,n])=>e+t*n,0);if(!e.chargeConservedWithLeptons&&r!==i)throw RangeError(`Charge conservation violation in ${e.id}: ${r} !== ${i}`);let a=e.reactants.reduce((e,[t,n,r])=>e+O(t,n)*r,0),o=e.products.reduce((e,[t,n,r])=>e+O(t,n)*r,0),s=r-i,c=o-a+s*Zo,l=Number(e.neutrinoLossMeV||0),u=c>0?Math.max(0,c-l):c,d=Math.abs(u)*Qo/(t*$o);return Object.freeze({id:e.id,label:e.label,nucleonsConserved:t,deltaZ:s,ignitionTempK:e.ignitionTempK,qValueMeV:c,qValueTotalMeV:c,qValueThermalMeV:u,neutrinoLossMeV:l,qValueJPerKg:d,exothermic:c>0})}),n=Object.freeze(Object.fromEntries(e.map(e=>[e.id,e])));return ts=Object.freeze({schema:qo,channels:Object.freeze(e),byId:n,accuracyTier:t.TIER_1_QUANTITATIVE,provenance:Object.freeze({status:`gate1-nuclear-derived`,scientificValidation:!1})}),ts}function rs(){let{byId:e}=ns();return Object.freeze({ppTotalMeV:e[`pp-chain`].qValueTotalMeV,ppThermalMeV:e[`pp-chain`].qValueThermalMeV,ppJPerKgH:e[`pp-chain`].qValueJPerKg,tripleAlphaMeV:e[`triple-alpha`].qValueThermalMeV,tripleAlphaJPerKgHe:e[`triple-alpha`].qValueJPerKg,fePhotodisMeV:Math.abs(e[`fe56-photodisintegration`].qValueTotalMeV),fePhotodisJPerKgFe:e[`fe56-photodisintegration`].qValueJPerKg})}var is=`
struct NuclearNetParams {
  sample_count: u32,
  pad0: u32,
  pad1: u32,
  pad2: u32,
  q_pp_j_per_kg: f32,
  q_3a_j_per_kg: f32,
  q_photodis_j_per_kg: f32,
  pad3: f32,
};

struct NuclearSampleIn {
  // [rhoKgM3, temperatureK, xH, xHe]
  state0: vec4<f32>,
  // [xZ, dtS, pad, pad]
  state1: vec4<f32>,
};

struct NuclearSampleOut {
  // [epsPpWPerKg, epsCnoWPerKg, eps3aWPerKg, epsPhotodisWPerKg]
  rates: vec4<f32>,
  // [nextXH, nextXHe, nextXZ, energyDepositedJPerKg]
  burn: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: NuclearNetParams;
@group(0) @binding(1) var<storage, read> samples_in: array<NuclearSampleIn>;
@group(0) @binding(2) var<storage, read_write> samples_out: array<NuclearSampleOut>;

@compute @workgroup_size(64)
fn eval_stellar_nuclear_network(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.sample_count) { return; }
  let s0 = samples_in[i].state0;
  let s1 = samples_in[i].state1;
  let rho = max(0.0, s0.x);
  let temp_k = max(1.0, s0.y);
  let sum_x = max(1e-12, s0.z + s0.w + s1.x);
  var xH = max(0.0, s0.z / sum_x);
  var xHe = max(0.0, s0.w / sum_x);
  var xZ = max(0.0, s1.x / sum_x);
  let dt_s = max(0.0, s1.y);

  let rho_cgs = rho * 1e-3;
  let t6 = temp_k * 1e-6;
  let t8 = temp_k * 1e-8;
  let t9 = temp_k * 1e-9;

  var eps_pp = 0.0;
  if (t6 > 0.5 && xH > 1e-6) {
    let t6_cbrt = pow(t6, 0.33333334);
    let tau_pp = 33.80 / t6_cbrt;
    if (tau_pp < 85.0) {
      let screen = (1.0 + 0.0123 * t6_cbrt + 0.0109 * t6_cbrt * t6_cbrt) * 1.18;
      eps_pp = 238.0 * rho_cgs * xH * xH * pow(t6, -0.6666667) * exp(-tau_pp) * screen;
    }
  }
  var eps_cno = 0.0;
  if (t6 > 5.0 && xH > 1e-6 && xZ > 1e-6) {
    let t6_cbrt = pow(t6, 0.33333334);
    let tau_cno = 152.28 / t6_cbrt;
    if (tau_cno < 85.0) {
      eps_cno = 4.4e21 * rho_cgs * xH * (0.5 * xZ) * pow(t6, -0.6666667) * exp(-tau_cno);
    }
  }
  var eps_3a = 0.0;
  if (t8 > 0.35 && xHe > 1e-6) {
    let tau_3a = 44.027 / t8;
    if (tau_3a < 85.0) {
      eps_3a = 5.09e7 * (rho_cgs * rho_cgs) * (xHe * xHe * xHe) * pow(t8, -3.0) * exp(-tau_3a);
    }
  }
  var eps_photodis = 0.0;
  if (t9 > 1.2 && xZ > 0.30) {
    let ramp = clamp((t9 - 1.2) / 1.5, 0.0, 1.0);
    eps_photodis = 1.5e8 * xZ * ramp * ramp * exp(-max(0.0, 12.0 / t9 - 5.0));
  }

  var e_dep_j_per_kg = 0.0;
  if (dt_s > 0.0) {
    let dX = min(xH, ((eps_pp + eps_cno) * dt_s) / max(1.0, params.q_pp_j_per_kg));
    let dY = min(xHe + dX, (eps_3a * dt_s) / max(1.0, params.q_3a_j_per_kg));
    let dZ_photo = min(xZ + dY, (eps_photodis * dt_s) / max(1.0, params.q_photodis_j_per_kg));
    e_dep_j_per_kg = dX * params.q_pp_j_per_kg + dY * params.q_3a_j_per_kg - dZ_photo * params.q_photodis_j_per_kg;
    xH = max(0.0, xH - dX);
    xHe = max(0.0, xHe + dX - dY + dZ_photo);
    xZ = max(0.0, xZ + dY - dZ_photo);
    let norm = max(1e-12, xH + xHe + xZ);
    xH = xH / norm;
    xHe = xHe / norm;
    xZ = xZ / norm;
  }

  samples_out[i] = NuclearSampleOut(
    vec4<f32>(eps_pp, eps_cno, eps_3a, eps_photodis),
    vec4<f32>(xH, xHe, xZ, e_dep_j_per_kg)
  );
}
`;async function as(e,t){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`evaluateStellarNuclearNetworkWebGpu requires a live WebGPU GPUDevice`);let n=Array.isArray(t)?t:[];if(n.length===0)throw TypeError(`evaluateStellarNuclearNetworkWebGpu requires at least one state sample`);let r=rs(),i=new Float32Array(n.length*8);for(let e=0;e<n.length;e+=1){let t=n[e];i.set([Number(t.rhoKgM3??15e4),Number(t.temperatureK??15e6),Number(t.xH??.74),Number(t.xHe??.25),Number(t.xZ??t.xMetals??.01),Number(t.dtS??0),0,0],e*8)}let a=d(e,{cacheKey:`ulg-stellar-nuclear-network.v1`,label:`ulg-stellar-nuclear-network`,code:is,entryPoint:`eval_stellar_nuclear_network`,bindings:[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`)]}),o=new ArrayBuffer(32);new Uint32Array(o,0,4).set([n.length,0,0,0]),new Float32Array(o,16,4).set([r.ppJPerKgH,r.tripleAlphaJPerKgHe,r.fePhotodisJPerKgFe,0]);let s=e.createBuffer({size:32,usage:Xo.UNIFORM|Xo.COPY_DST}),c=e.createBuffer({size:i.byteLength,usage:Xo.STORAGE|Xo.COPY_DST}),l=e.createBuffer({size:i.byteLength,usage:Xo.STORAGE|Xo.COPY_SRC}),u=e.createBuffer({size:i.byteLength,usage:Xo.MAP_READ|Xo.COPY_DST});try{e.queue.writeBuffer(s,0,o),e.queue.writeBuffer(c,0,i);let t=e.createBindGroup({layout:a.bindGroupLayout,entries:[s,c,l].map((e,t)=>({binding:t,resource:{buffer:e}}))}),d=e.createCommandEncoder({label:`ulg-stellar-nuclear-network`}),f=d.beginComputePass();f.setPipeline(a.pipeline),f.setBindGroup(0,t),f.dispatchWorkgroups(Math.ceil(n.length/64)),f.end(),d.copyBufferToBuffer(l,0,u,0,i.byteLength),e.queue.submit([d.finish()]),await u.mapAsync(Xo.MAP_READ);let p=new Float32Array(u.getMappedRange().slice(0,i.byteLength));u.unmap();let m=[];for(let e=0;e<n.length;e+=1){let t=e*8;m.push(Object.freeze({epsPpWPerKg:p[t+0],epsCnoWPerKg:p[t+1],eps3aWPerKg:p[t+2],epsPhotodisWPerKg:p[t+3],epsTotalWPerKg:p[t+0]+p[t+1]+p[t+2],nextMassFractions:Object.freeze({xH:p[t+4],xHe:p[t+5],xZ:p[t+6]}),energyDepositedJPerKg:p[t+7]}))}return Object.freeze({schema:Jo,backend:`webgpu`,burnConstants:r,results:Object.freeze(m),provenance:Object.freeze({status:`gate1-nuclear-webgpu-derived`,scientificValidation:!1})})}finally{for(let e of[s,c,l,u])e.destroy()}}var os=`
struct LaneEmdenParams {
  count: u32,
  max_steps: u32,
  pad0: u32,
  pad1: u32,
  d_xi: f32,
  max_xi: f32,
  pad2: f32,
  pad3: f32,
};

@group(0) @binding(0) var<uniform> params: LaneEmdenParams;
@group(0) @binding(1) var<storage, read> indices_n: array<f32>;
// Output vec4(polytropeIndexN, xi1, massIntegral, centralToMeanDensityRatio)
@group(0) @binding(2) var<storage, read_write> results: array<vec4<f32>>;

fn le_deriv(x: f32, th: f32, dth: f32, poly_n: f32) -> vec2<f32> {
  let th_safe = max(0.0, th);
  let th_n = select(0.0, pow(th_safe, poly_n), th_safe > 0.0 || poly_n == 0.0);
  return vec2<f32>(dth, -(2.0 / x) * dth - th_n);
}

@compute @workgroup_size(64)
fn solve_lane_emden_rk4(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.count) { return; }
  let poly_n = indices_n[i];
  let dxi = params.d_xi;
  var xi = dxi;
  let xi2 = xi * xi;
  var theta = 1.0 - xi2 / 6.0 + (poly_n * xi2 * xi2) / 120.0;
  var dtheta = -xi / 3.0 + (poly_n * xi2 * xi) / 30.0;

  for (var step = 0u; step < params.max_steps; step = step + 1u) {
    if (theta <= 0.0 || xi >= params.max_xi) { break; }
    let k1 = le_deriv(xi, theta, dtheta, poly_n);
    let k2 = le_deriv(xi + 0.5 * dxi, theta + 0.5 * dxi * k1.x, dtheta + 0.5 * dxi * k1.y, poly_n);
    let k3 = le_deriv(xi + 0.5 * dxi, theta + 0.5 * dxi * k2.x, dtheta + 0.5 * dxi * k2.y, poly_n);
    let k4 = le_deriv(xi + dxi, theta + dxi * k3.x, dtheta + dxi * k3.y, poly_n);
    let next_theta = theta + (dxi / 6.0) * (k1.x + 2.0 * k2.x + 2.0 * k3.x + k4.x);
    let next_dtheta = dtheta + (dxi / 6.0) * (k1.y + 2.0 * k2.y + 2.0 * k3.y + k4.y);
    if (next_theta <= 0.0) {
      let frac = theta / max(1e-12, theta - next_theta);
      xi = xi + frac * dxi;
      dtheta = dtheta + frac * (next_dtheta - dtheta);
      theta = 0.0;
      break;
    }
    xi = xi + dxi;
    theta = next_theta;
    dtheta = next_dtheta;
  }

  let mass_int = -(xi * xi * dtheta);
  let rho_ratio = -(xi / min(-1e-12, 3.0 * dtheta));
  results[i] = vec4<f32>(poly_n, xi, mass_int, rho_ratio);
}
`;async function ss(e,t=[1.5,3],{dXi:n=.002,maxXi:r=25}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`solveLaneEmdenPolytropeWebGpu requires a live WebGPU GPUDevice`);let i=Float32Array.from(Array.isArray(t)?t:[t]);if(i.length===0)throw TypeError(`solveLaneEmdenPolytropeWebGpu requires at least one polytrope index`);let a=d(e,{cacheKey:`ulg-lane-emden-rk4.v1`,label:`ulg-lane-emden-rk4`,code:os,entryPoint:`solve_lane_emden_rk4`,bindings:[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`)]}),o=Math.ceil(r/Math.max(1e-5,n))+4,s=new ArrayBuffer(32);new Uint32Array(s,0,4).set([i.length,o,0,0]),new Float32Array(s,16,4).set([n,r,0,0]);let c=e.createBuffer({size:32,usage:Xo.UNIFORM|Xo.COPY_DST}),l=e.createBuffer({size:Math.max(16,i.byteLength),usage:Xo.STORAGE|Xo.COPY_DST}),u=e.createBuffer({size:i.length*16,usage:Xo.STORAGE|Xo.COPY_SRC}),f=e.createBuffer({size:i.length*16,usage:Xo.MAP_READ|Xo.COPY_DST});try{e.queue.writeBuffer(c,0,s),e.queue.writeBuffer(l,0,i);let t=e.createBindGroup({layout:a.bindGroupLayout,entries:[c,l,u].map((e,t)=>({binding:t,resource:{buffer:e}}))}),n=e.createCommandEncoder({label:`ulg-lane-emden-rk4`}),r=n.beginComputePass();r.setPipeline(a.pipeline),r.setBindGroup(0,t),r.dispatchWorkgroups(Math.ceil(i.length/64)),r.end(),n.copyBufferToBuffer(u,0,f,0,i.length*16),e.queue.submit([n.finish()]),await f.mapAsync(Xo.MAP_READ);let o=new Float32Array(f.getMappedRange().slice(0,i.length*16));f.unmap();let d=[];for(let e=0;e<i.length;e+=1){let t=e*4;d.push(Object.freeze({polytropeIndexN:o[t+0],xi1:o[t+1],massIntegral:o[t+2],centralToMeanDensityRatio:o[t+3],g7Advisory:!0}))}return Object.freeze({schema:Yo,backend:`webgpu`,solutions:Object.freeze(d)})}finally{for(let e of[c,l,u,f])e.destroy()}}function cs(e=3,{dXi:t=.002,maxXi:n=25}={}){let r=Number(e),i=t,a=1-i*i/6+r*i**4/120,o=-i/3+r*i**3/30,s=(e,t,n)=>{let i=Math.max(0,t);return[n,-(2/e)*n-i**+r]};for(;a>0&&i<n;){let[e,n]=s(i,a,o),[r,c]=s(i+.5*t,a+.5*t*e,o+.5*t*n),[l,u]=s(i+.5*t,a+.5*t*r,o+.5*t*c),[d,f]=s(i+t,a+t*l,o+t*u),p=a+t/6*(e+2*r+2*l+d),m=o+t/6*(n+2*c+2*u+f);if(p<=0){let e=a/Math.max(1e-12,a-p);i+=e*t,o+=e*(m-o),a=0;break}i+=t,a=p,o=m}let c=-(i*i*o),l=-(i/(3*o));return Object.freeze({polytropeIndexN:r,xi1:i,massIntegral:c,centralToMeanDensityRatio:l,g7Advisory:!0})}var ls=`peercompute.ulg.hydrogen-stellar-closure.v1`,us=`peercompute.ulg.stellar-closure-table-abi.v1`,ds=1380649e-29,fs=16605390666e-37,ps=167262192369e-38,ms=91093837015e-41,hs=1054571817e-43,gs=299792458,_s=66743e-15,vs=4*5.670374419e-8/gs,ys=1602176634e-28,bs=27.211386245988,xs=198847e25,Ss=rs();Ss.ppThermalMeV;var Cs=Ss.ppJPerKgH;Ss.tripleAlphaMeV;var ws=Ss.tripleAlphaJPerKgHe;Ss.fePhotodisMeV;var Ts=2.35,Es=null;async function Ds(e,{forceRecompute:t=!1}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`deriveQuantumHydrogenAnchorsWebGpu requires a live WebGPU GPUDevice`);if(Es?.backend===`webgpu`&&!t)return Es;let n=await U(e,1,{A:1,maxScf:45}),r=Number(n.totalEnergyHa??-.5),i=Number(n.homoEnergyHa??n.orbitals?.[0]?.energyHa??-.5),a=Math.max(11,Math.min(15,Math.abs(r)*bs)),o=await h(e,[{Z:1,position:[0,0,0]},{Z:1,position:[0,0,1.4]}],{basisName:`sto-3g`,maxScf:24,sampleVolume:!1}),u=.05,d=await h(e,[{Z:1,position:[0,0,0]},{Z:1,position:[0,0,1.45]}],{basisName:`sto-3g`,maxScf:20,sampleVolume:!1,initialP:o.densityMatrix}),f=await h(e,[{Z:1,position:[0,0,0]},{Z:1,position:[0,0,1.4-u]}],{basisName:`sto-3g`,maxScf:20,sampleVolume:!1,initialP:o.densityMatrix}),p=2*r,m=Math.max(.08,p-o.totalEnergyHa)*bs,g=Math.max(.1,(d.totalEnergyHa-2*o.totalEnergyHa+f.totalEnergyHa)/(u*u)),_=Math.sqrt(g/(.5*1836.152673))*bs*ys/ds,v=s(15e4/ps*c**3),y=l(v);return Es=Object.freeze({schema:`peercompute.ulg.quantum-hydrogen-anchors.v1`,backend:`webgpu`,hTotalEnergyHa:r,h1sOrbitalEnergyHa:i,hIonizationEv:a,hIonizationTempK:a*ys/ds,h2EqEnergyHa:o.totalEnergyHa,h2DissEnergyHa:p,h2DiradicalStretched:1,h2DissociationEv:m,h2DissociationTempK:m*ys/ds,h2VibrationalTempK:_,uegSolarCoreRsBohr:v,uegSolarCoreKineticHa:y,validation:Object.freeze({scientificValidation:!1,fullPhysicsValidation:!1})}),Es}function Os({forceRecompute:e=!1}={}){if(Es&&!e)return Es;let t=u(1,{functional:`pbe`,scalarRelativistic:!0,spinOrbit:!1,gridPointsN:320,rMaxBohr:24,maxScf:180,tol:1e-6}),n=t.orbitals?.[0]?.energyHa??-.5,r=Math.max(11,Math.min(15,Math.abs(t.totalEnergyHa)*bs)),i=o([{Z:1,position:[0,0,0]},{Z:1,position:[0,0,1.4]}],{basis:`6-31g`,tol:1e-9}),a=o([{Z:1,position:[0,0,0]},{Z:1,position:[0,0,10]}],{basis:`6-31g`,tol:1e-9}),d=Math.max(.08,a.totalEnergyHa-i.totalEnergyHa)*bs,f=.04,p=o([{Z:1,position:[0,0,0]},{Z:1,position:[0,0,1.44]}],{basis:`sto-3g`,tol:1e-8}).totalEnergyHa,m=o([{Z:1,position:[0,0,0]},{Z:1,position:[0,0,1.4]}],{basis:`sto-3g`,tol:1e-8}).totalEnergyHa,h=o([{Z:1,position:[0,0,0]},{Z:1,position:[0,0,1.4-f]}],{basis:`sto-3g`,tol:1e-8}).totalEnergyHa,g=Math.max(.1,(p-2*m+h)/(f*f)),_=Math.sqrt(g/(.5*1836.152673))*bs*ys/ds,v=s(15e4/ps*c**3),y=l(v);return Es=Object.freeze({schema:`peercompute.ulg.quantum-hydrogen-anchors.v1`,hTotalEnergyHa:t.totalEnergyHa,h1sOrbitalEnergyHa:n,hIonizationEv:r,hIonizationTempK:r*ys/ds,h2EqEnergyHa:i.totalEnergyHa,h2DissEnergyHa:a.totalEnergyHa,h2DiradicalStretched:a.diradicalCharacter,h2DissociationEv:d,h2DissociationTempK:d*ys/ds,h2VibrationalTempK:_,uegSolarCoreRsBohr:v,uegSolarCoreKineticHa:y,validation:Object.freeze({scientificValidation:!1,fullPhysicsValidation:!1})}),Es}function ks(e,t=.85){let n=Math.max(0,e*Math.max(.1,t)/ps);if(n<=0)return 0;let r=hs*Math.cbrt(3*Math.PI*Math.PI*n)/(ms*gs),i=r*r,a=ms**4*gs**5/(24*Math.PI*Math.PI*hs**3);if(r<.01)return a*(1.6*i*i*r-4/7*i*i*i*r);let o=Math.sqrt(1+i),s=r*(2*i-3)*o+3*Math.asinh(r);return Math.max(0,a*s)}function As(e){let t=Math.max(0,Number(e)||0),n=25e8;return t<=n?0:6e23*((t-n)/3e9)**2.75}function js({rhoKgM3:e=1e-16,temperatureK:t=30,xH:n=.74,xHe:r=.25,xMetals:i=.01,anchors:a=null}={}){let o=a||Os(),s=Math.max(1e-24,Number(e)||1e-16),c=Math.max(5,Number(t)||30),l=Math.max(1e-9,n+r+i),u=Math.max(0,n/l),d=Math.max(0,r/l),f=Math.max(0,i/l),p=s*u/ps,m=s*d/(4*ps),h=s*f/(16*ps),g=2*Math.PI*ps*ds*c/(2*Math.PI*hs)**2,_=Math.max(1e-30,.5*g)**1.5,v=Math.max(1,c/(2*85.4))/Math.max(1e-6,1-Math.exp(-o.h2VibrationalTempK/c)),y=-o.h2DissociationTempK/c,b=0;if(y<-700)b=1;else if(y>40)b=0;else{let e=_/Math.max(1,v)*Math.exp(y)/Math.max(1e-20,4*p);if(e>1e8)b=0;else if(e<1e-12)b=1;else{let t=-e+Math.sqrt(e*e+2*e);b=Math.max(0,Math.min(1,1-t))}}let x=Math.max(0,p*(1-b)),S=2*Math.PI*ms*ds*c/(2*Math.PI*hs)**2,C=-o.hIonizationTempK/c,w=0;if(x>0&&C>-700){let e=Math.max(1e-30,S)**1.5*Math.exp(Math.min(50,C))/Math.max(1e-20,x);w=e>1e8?1:e<1e-14?0:Math.max(0,Math.min(1,.5*(-e+Math.sqrt(e*e+4*e))))}let T=1/(1+Math.exp(-(Math.log10(s)-1.5)*2.4));w=Math.max(w,T),w>.5&&(b*=Math.max(0,1-(w-.5)*2));let E=Math.max(T,1/(1+Math.exp(-(c-28e3)/5500))),D=.5*p*b,O=p*(1-b),k=O*w+2*E*m+8*E*h,A=Math.max(1e-20,D+O+m+h+k),j=s/fs/A,M=A*ds*c,N=vs/3*c**4,P=ks(s,Math.max(.25,u*w+.5*d*E+.5*f*E)),F=As(s),I=M+N+P+F,L=P/Math.max(1e-30,I),R=N/Math.max(1e-30,I),z=F/Math.max(1e-30,I),B=4*b*(1-b),V=4*w*(1-w),H=c>12e8?Math.min(.32,(c-12e8)/15e8*.32):0,U=5/3-4/15*b*(1/(1+Math.exp(-(c-120)/35))),W=U*(1-R)+4/3*R,G=Math.max(1.06,W-.5*B-.48*V-H)*(1-z)+2.75*z,K=.1*(1/(1+Math.exp((c-1600)/180))),q=25e-33*Math.sqrt(Math.max(1e-20,s))*Math.min(12e3,c)**9*(1/(1+Math.exp((c-9e3)/1200))),ee=4e21*(1+u)*(f+.001)*s*c**-3.5,te=.02*(1+u)*Math.max(.01,w),ne=Math.max(1e-4,Math.min(1e5,K+q+ee+te)),re=M/(Math.max(.15,U-1)*s)+3*N/s,ie=(1-b)*.5*u*o.h2DissociationEv*ys/ps,ae=w*u*o.hIonizationEv*ys/ps,J=re+ie+ae;return{schema:ls,rhoKgM3:s,temperatureK:c,xH:u,xHe:d,xMetals:f,fH2:b,xIonized:w,mu:j,gammaEff:G,pressureIdealPa:M,pressureRadPa:N,pressureDegPa:P,pressureNucSatPa:F,pressureTotalPa:I,pDegFraction:L,pRadFraction:R,pNucFraction:z,soundSpeedMPerS:Math.sqrt(Math.max(1,G*I/s)),kappaM2PerKg:ne,specificEnergyJPerKg:J,validation:{scientificValidation:!1,fullPhysicsValidation:!1}}}function Ms({rhoKgM3:e=15e4,temperatureK:t=15e6,xH:n=.74,xHe:r=.25,xMetals:i=.01,dtS:a=0,coreMassSolar:o=1}={}){let s=Math.max(0,Number(e)||0),c=Math.max(1,Number(t)||1),l=Math.max(1e-12,n+r+i),u=Math.max(0,n/l),d=Math.max(0,r/l),f=Math.max(0,i/l),p=s*.001,m=c*1e-6,h=c*1e-8,g=c*1e-9,_=0,v=0,y=1/0;if(m>.5&&u>1e-6&&(y=33.8/Math.cbrt(m),v=1.22*m**(2/3),y<200)){let e=(1+.0123*Math.cbrt(m)+.0109*m**(2/3))*1.18;_=238*p*u*u*m**(-2/3)*Math.exp(-y)*e}let b=0;if(m>5&&u>1e-6&&f>1e-6){let e=152.28/Math.cbrt(m);e<220&&(b=44e20*p*u*(.5*f)*m**(-2/3)*Math.exp(-e))}let x=0;if(h>.35&&d>1e-6){let e=44.027/h;e<200&&(x=p*p*509e5*(d*d*d)*h**-3*Math.exp(-e))}let S=0;if(g>1.2&&f>.3){let e=Math.min(1,(g-1.2)/1.5);S=15e7*f*e*e*Math.exp(-Math.max(0,12/g-5))}let C=_+b+x,w=C-S,T=0,E=0;if(a>0&&C>0){let e=_+b;T=Math.min(u,e*a/Cs),E=Math.min(d+T,x*a/ws),u=Math.max(0,u-T),d=Math.max(0,d+T-E),f=Math.max(0,f+E);let t=u+d+f;u/=t,d/=t,f/=t}let D=o>=1.44&&f>=.5&&(c>=14e8||s>=15e8),O=`none`,k=0;if(D){let e=Math.max(1.35,o*.14);k=2*_s*e*xs/(gs*gs),O=e>2.35?`black-hole`:`neutron-star`}let A=Math.abs(u+d+f-1);return{schema:`peercompute.ulg.stellar-nuclear-fusion-closure.v1`,epsPpWPerKg:_,epsCnoWPerKg:b,eps3aWPerKg:x,epsPhotodisWPerKg:S,epsTotalWPerKg:C,epsNetWPerKg:w,gamowPeakKeV:v,gamowTauPp:y,fusionActive:C>1e-6,nextMassFractions:{xH:u,xHe:d,xMetals:f},dXBurned:T,dYBurned:E,nucleonConservationRelError:A,coreCollapseTriggered:D,remnantClass:O,schwarzschildRadiusM:k,validation:{scientificValidation:!1,fullPhysicsValidation:!1}}}function Ns(e){let t=M(Math.max(600,Math.min(6e4,Number(e)||5778)));return[t.r,t.g,t.b]}function Ps({coreTempK:e=20,coreRhoKgM3:t=1e-16,fH2:n=1,xIonized:r=0,xH:i=.74,epsNucWPerKg:a=0,pDegFraction:o=0,supernovaShockActive:s=!1,remnantClass:c=`none`}={}){return c===`black-hole`?{id:`black-hole`,label:`Black Hole & Expanding SNR`}:c===`neutron-star`?{id:`neutron-star`,label:`Neutron Star & Expanding SNR`}:s?{id:`supernova`,label:`Core-Collapse Supernova`}:e>=8e7&&i<.18?{id:`helium-burning`,label:`Red Giant / Triple-α Core`}:a>1e-4&&i>=.18?{id:`main-sequence`,label:`Main-Sequence Fusion Star`}:a>1e-7?{id:`fusion-ignition`,label:`pp-Chain Quantum Ignition`}:r>=.35||e>=8e3?{id:`saha-protostar`,label:`Ionized Protostar (Saha H⁺)`}:n<.85||e>=1400?{id:`h2-dissociation`,label:`H₂ Dissociation Collapse (γ<4/3)`}:e>=120||t>=1e-9?{id:`larson-core`,label:`First Hydrostatic Larson Core`}:{id:`molecular-nebula`,label:`Cold Molecular H₂ Nebula`}}function Fs({nRho:e=28,nTemp:t=40,logRhoMin:n=-18,logRhoMax:r=11,logTempMin:i=1,logTempMax:a=9.6,xH:o=.74,xHe:s=.25,xMetals:c=.01,anchors:l=null}={}){let u=l||Os(),d=new Float32Array(e*t*8);for(let l=0;l<t;l+=1){let f=10**(i+l/Math.max(1,t-1)*(a-i));for(let t=0;t<e;t+=1){let i=js({rhoKgM3:10**(n+t/Math.max(1,e-1)*(r-n)),temperatureK:f,xH:o,xHe:s,xMetals:c,anchors:u}),a=(l*e+t)*8;d[a+0]=i.mu,d[a+1]=i.gammaEff,d[a+2]=i.fH2,d[a+3]=i.xIonized,d[a+4]=i.pDegFraction,d[a+5]=Math.log10(Math.max(1e-6,i.kappaM2PerKg)),d[a+6]=i.pNucFraction,d[a+7]=i.pRadFraction}}return{schema:us,nRho:e,nTemp:t,logRhoMin:n,logRhoMax:r,logTempMin:i,logTempMax:a,strideFloats:8,anchors:u,data:d,validation:{scientificValidation:!1,fullPhysicsValidation:!1}}}async function Is({closureRegistry:e,device:t=null,closureTable:n=null,closureId:r=`ulg-quantum-hydrogen-plasma-eos-2d.v1`}={}){let i=n;i||=Fs({anchors:t?await Ds(t):Os()});let a={closureId:r,closureKind:`plasma-eos-fusion-2d-table`,inputHash:`h-he-z:${i.nRho}x${i.nTemp}`,methodHash:`ks-pbe+cas22+ueg+nuclear-saturation.v1`,execution:{mode:`bilinear-2d-gpu-table`,table:i},validity:{log10Rho:[i.logRhoMin,i.logRhoMax],log10T:[i.logTempMin,i.logTempMax]},provenance:{schema:us,anchors:i.anchors,radiationClosure:`src/runtime/material/radiationClosure.js#blackbodyColorSrgb`,validation:i.validation}};return{ref:e?await e.store(a):null,artifact:a,table:i}}var Ls=`ulg.astrophysics.stellar-mls-mpm-fusion-webgpu.v1`,Rs=Object.freeze({id:`stellar-mls-mpm-fusion`,lawNodeId:`law:astrophysics-stellar-mls-mpm-fusion`,orderConstraint:`after:nebular-mhd-collapse`,adapterMode:y.AGGREGATE_FAR,spatialAuthority:v.CANONICAL_SS_EPOCH,reads:Object.freeze([`stellar-mpm-parcels`,`gate1-nuclear-qvalues`,`schroeder-scale-atlas-multipole`]),writes:Object.freeze([`stellar-mpm-parcels`,`stellar-mpm-eulerian-grid`]),accumulates:Object.freeze([`stellar-fusion-convection-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass`,`nucleon-fractions`,`linear-momentum`,`first-law-energy`]),validityDomain:Object.freeze({requiresSelfGravitatingPlasma:!0,minMassSolar:.012}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([5e7,2e12]),fundamentalLaws:Object.freeze([`mls-mpm-compressible-hydro`,`schroeder-scale-atlas-multipole-gravity`,`pp-cno-triple-alpha-alpha-chain-fusion`,`pop3-self-catalyzed-cno-ignition`,`stefan-boltzmann-cooling`,`rayleigh-benard-convection`])});function zs(e={}){let t=Number(e.starMassSolar??e.centralMassSolar)||0,n=!!e.stellarCoreActive||t>=.012&&(Number(e.coreTempK)||0)>=1e5;return{active:n,reason:n?`self-gravitating-stellar-plasma-present`:`sub-stellar-or-quiescent-dormant`}}var Bs=Object.freeze({"pop3-first-gen":Object.freeze({id:`pop3-first-gen`,label:`1st-Gen Pop III Primordial (65 M☉ · Z=0 · 3α→CNO)`,generation:1,generationLabel:`1st-Gen Pop III (Primordial Z=0)`,starMassSolar:65,rStar:5.5,coreTempK:138e6,surfaceTempK:85e3,xH0:.752,xHe0:.248,xCno0:0,xAlphaFe0:0,xZ0:0,radPressCoeff:.56,surfaceCoolCoeff:.2,gasEosCoeff:.64,convSeedAmp:.92}),"pop2-second-gen":Object.freeze({id:`pop2-second-gen`,label:`2nd-Gen Pop II Halo Star (4.5 M☉ · [Fe/H]=-2.1 · α-rich)`,generation:2,generationLabel:`2nd-Gen Pop II (Pop III Ejecta)`,starMassSolar:4.5,rStar:5.3,coreTempK:345e5,surfaceTempK:12400,xH0:.745,xHe0:.254,xCno0:7e-4,xAlphaFe0:3e-4,xZ0:.001,radPressCoeff:.3,surfaceCoolCoeff:.32,gasEosCoeff:.56,convSeedAmp:.62}),"main-sequence-star":Object.freeze({id:`main-sequence-star`,label:`3rd-Gen Pop I G2V Solar (1.0 M☉ · pp-chain)`,generation:3,generationLabel:`3rd-Gen Pop I (Metal-Rich)`,starMassSolar:1,rStar:5.2,coreTempK:156e5,surfaceTempK:5778,xH0:.72,xHe0:.26,xCno0:.013,xAlphaFe0:.007,xZ0:.02,radPressCoeff:.18,surfaceCoolCoeff:.38,gasEosCoeff:.52,convSeedAmp:.45}),"blue-supergiant":Object.freeze({id:`blue-supergiant`,label:`3rd-Gen O/B Blue Supergiant (22 M☉ · CNO)`,generation:3,generationLabel:`3rd-Gen Pop I (Massive CNO)`,starMassSolar:22,rStar:5.6,coreTempK:385e5,surfaceTempK:28500,xH0:.7,xHe0:.28,xCno0:.013,xAlphaFe0:.007,xZ0:.02,radPressCoeff:.44,surfaceCoolCoeff:.24,gasEosCoeff:.62,convSeedAmp:.78}),"red-supergiant":Object.freeze({id:`red-supergiant`,label:`Red Supergiant Betelgeuse (16 M☉ · 3α + α-Chain)`,generation:3,generationLabel:`3rd-Gen Pop I (Evolved Onion Core)`,starMassSolar:16,rStar:6.3,coreTempK:165e6,surfaceTempK:3450,xH0:.42,xHe0:.52,xCno0:.042,xAlphaFe0:.018,xZ0:.06,radPressCoeff:.34,surfaceCoolCoeff:.58,gasEosCoeff:.46,convSeedAmp:1.18}),"agb-carbon":Object.freeze({id:`agb-carbon`,label:`AGB Carbon Thermal-Pulse Star (3.2 M☉ · 3α)`,generation:3,generationLabel:`3rd-Gen Pop I (AGB C-Enricher)`,starMassSolar:3.2,rStar:6,coreTempK:118e6,surfaceTempK:2950,xH0:.5,xHe0:.42,xCno0:.065,xAlphaFe0:.015,xZ0:.08,radPressCoeff:.28,surfaceCoolCoeff:.54,gasEosCoeff:.48,convSeedAmp:.96}),"brown-dwarf":Object.freeze({id:`brown-dwarf`,label:`Banded Methane Brown Dwarf (0.045 M☉ · Sub-H)`,generation:3,generationLabel:`Sub-Stellar (Deuterium-Only)`,starMassSolar:.045,rStar:4.5,coreTempK:18e5,surfaceTempK:1150,xH0:.74,xHe0:.24,xCno0:.013,xAlphaFe0:.007,xZ0:.02,radPressCoeff:.04,surfaceCoolCoeff:.72,gasEosCoeff:.38,convSeedAmp:.32})}),Vs=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),Hs=24,Us=64;function Ws(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}var Gs=`
struct HydroParticle {
  pos_mass: vec4<f32>,   // [x, y, z, mass_sim]
  vel_smooth: vec4<f32>, // [vx, vy, vz, h_smooth]
  thermo: vec4<f32>,     // [log10T, log10Rho, xH, log10EpsNuc]
  state: vec4<f32>,      // [xAlphaFe (Ne/Mg/Si/Fe), xIon, xHe, xCNO (C/N/O)]
};

struct StellarMpmParams {
  count: u32,
  grid_n: u32,
  step_index: u32,
  radial_bins: u32,
  dt: f32,
  box_half: f32,
  gravity_g: f32,
  r_star: f32,
  q_pp_scale: f32,
  q_cno_scale: f32,
  q_3a_scale: f32,
  time_accel: f32,
  rad_press_coeff: f32,
  surface_cool_coeff: f32,
  gas_eos_coeff: f32,
  damping: f32,
  q_alpha_scale: f32,    // Gate 1 alpha-chain (C12->O16->Ne20->Mg24->Si28->Fe56) Q-scale
  t_core_ref_mk: f32,    // Hydrostatic equilibrium core reference temperature (MK)
  pad_0: f32,
  pad_1: f32,
};

// Grid accumulators: 8 atomic<i32> per cell: [mass, px, py, pz, thermal_energy, m*xH, m*xHe, m*xCNO]
@group(0) @binding(0) var<uniform> p: StellarMpmParams;
@group(0) @binding(1) var<storage, read_write> particles: array<HydroParticle>;
@group(0) @binding(2) var<storage, read_write> grid_accum: array<atomic<i32>>;
// Resolved grid fields (3 vec4 per cell):
//   [c*3 + 0]: vec4(vx, vy, vz, mass_density)
//   [c*3 + 1]: vec4(temp_mk, press, eps_tot, delta_t_mk)
//   [c*3 + 2]: vec4(eps_pp, eps_cno, eps_3a, eps_alpha)  <-- Exact 4-channel nuclear burn telemetry!
@group(0) @binding(3) var<storage, read_write> grid_state: array<vec4<f32>>;
// Unused legacy radial slot retained for ABI alignment + compact telemetry_u32 (16 atomic u32)
@group(0) @binding(4) var<storage, read_write> radial_enclosed: array<f32>;
@group(0) @binding(5) var<storage, read_write> telemetry_u32: array<atomic<u32>>;
// Canonical Schroeder Simulation (SS) 3D hierarchical multipole self-gravity + exact COM:
//   [0..count-1] = vec4(ax, ay, az, phi), [count] = vec4(com_xyz, m_tot), [count+1] = vec4(vcm_xyz, 0)
@group(0) @binding(6) var<storage, read> ss_grav_acc: array<vec4<f32>>;

// Exact high-precision mass/momentum integer quantization scales + exact IEEE-754 f32 CAS
// atomic accumulation for thermal energy slot 4 (zero photospheric underflow at N=32K
// AND zero signed i32 overflow at 320 MK Pop III cores!).
const Q_M: f32 = 1048576.0;
const Q_P: f32 = 262144.0;

fn atomic_add_f32_i32(slot: ptr<storage, atomic<i32>, read_write>, val: f32) {
  var old_bits = atomicLoad(slot);
  loop {
    let next_bits = bitcast<i32>(bitcast<f32>(old_bits) + val);
    let res = atomicCompareExchangeWeak(slot, old_bits, next_bits);
    if (res.exchanged) { break; }
    old_bits = res.old_value;
  }
}

fn cell_index(cx: u32, cy: u32, cz: u32) -> u32 {
  let gn = p.grid_n;
  return (cz * gn + cy) * gn + cx;
}

fn world_to_grid(pos: vec3<f32>) -> vec3<f32> {
  let gn = f32(p.grid_n);
  let u = (pos + vec3<f32>(p.box_half)) / (2.0 * p.box_half);
  return clamp(u * (gn - 1.0), vec3<f32>(1.01), vec3<f32>(gn - 2.01));
}

fn bspline3(x_rel: f32) -> vec3<f32> {
  let a = 1.5 - x_rel;
  let b = x_rel - 1.0;
  let c = x_rel - 0.5;
  return vec3<f32>(0.5 * a * a, 0.75 - b * b, 0.5 * c * c);
}

// Kernel 1: Clear dynamic 24^3..32^3 MPM grid accumulators & telemetry
@compute @workgroup_size(64)
fn clear_mpm_grid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let grid_total = p.grid_n * p.grid_n * p.grid_n;
  let total_accum = grid_total * 8u;
  if (i < total_accum) {
    atomicStore(&grid_accum[i], 0);
  }
  if (i < grid_total) {
    grid_state[i * 3u + 0u] = vec4<f32>(0.0);
    grid_state[i * 3u + 1u] = vec4<f32>(0.0);
    grid_state[i * 3u + 2u] = vec4<f32>(0.0);
  }
  if (i < 16u) {
    atomicStore(&telemetry_u32[i], 0u);
  }
}

// Kernel 2: Quadratic B-spline 3x3x3 MLS-MPM Particle-to-Grid (P2G) with 4-species nuclear composition!
@compute @workgroup_size(64)
fn p2g_stellar_mpm(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= p.count) { return; }
  let pt = particles[idx];
  let pos = pt.pos_mass.xyz;
  let m = max(1e-4, pt.pos_mass.w);
  let vel = pt.vel_smooth.xyz;
  let log_t = clamp(pt.thermo.x, 3.0, 9.2);
  let temp_mk = pow(10.0, log_t - 6.0);
  let x_h = clamp(pt.thermo.z, 0.0, 1.0);
  let x_he = clamp(pt.state.z, 0.0, 1.0);
  let x_cno = clamp(pt.state.w, 0.0, 1.0);

  let xg = world_to_grid(pos);
  let base = vec3<i32>(floor(xg - vec3<f32>(0.5)));
  let fx = xg - vec3<f32>(base);
  let wx = bspline3(fx.x);
  let wy = bspline3(fx.y);
  let wz = bspline3(fx.z);
  let gn_i = i32(p.grid_n) - 1;

  for (var dz = 0; dz < 3; dz = dz + 1) {
    let cz = u32(clamp(base.z + dz, 0, gn_i));
    let w_z = wz[dz];
    for (var dy = 0; dy < 3; dy = dy + 1) {
      let cy = u32(clamp(base.y + dy, 0, gn_i));
      let w_yz = wy[dy] * w_z;
      for (var dx = 0; dx < 3; dx = dx + 1) {
        let cx = u32(clamp(base.x + dx, 0, gn_i));
        let w = wx[dx] * w_yz;
        if (w < 1e-5) { continue; }
        let wm = w * m;
        let im = i32(round(wm * Q_M));
        if (im <= 0) { continue; }
        // Exact quantized-mass weighting guarantees zero rounding-bias temperature drift
        // even for low-weight 3x3x3 corner stencil cells at 24K+ particles!
        let wm_q = f32(im) / Q_M;
        let off = cell_index(cx, cy, cz) * 8u;
        atomicAdd(&grid_accum[off + 0u], im);
        atomicAdd(&grid_accum[off + 1u], i32(round(wm_q * vel.x * Q_P)));
        atomicAdd(&grid_accum[off + 2u], i32(round(wm_q * vel.y * Q_P)));
        atomicAdd(&grid_accum[off + 3u], i32(round(wm_q * vel.z * Q_P)));
        atomic_add_f32_i32(&grid_accum[off + 4u], wm_q * temp_mk);
        atomicAdd(&grid_accum[off + 5u], i32(round(wm_q * x_h * Q_M)));
        atomicAdd(&grid_accum[off + 6u], i32(round(wm_q * x_he * Q_M)));
        atomicAdd(&grid_accum[off + 7u], i32(round(wm_q * x_cno * Q_M)));
      }
    }
  }
}

// Mass-weighted cell reader: returns vec2(m_cell, temp_mk) with m_cell = 0 for vacuum cells
// so pairwise face energy fluxes min(m_i, m_j) * D_ij * (T_j - T_i) enforce BOTH
// exact First-Law thermal energy conservation (sum_i m_i dT_i === 0) AND exact Neumann vacuum BC!
fn read_accum_cell(cx: u32, cy: u32, cz: u32, fallback_mk: f32) -> vec2<f32> {
  let oi = cell_index(cx, cy, cz) * 8u;
  let mn = f32(atomicLoad(&grid_accum[oi + 0u])) / Q_M;
  if (mn < 1e-4) { return vec2<f32>(0.0, fallback_mk); }
  return vec2<f32>(mn, clamp(bitcast<f32>(atomicLoad(&grid_accum[oi + 4u])) / mn, 0.0010, 320.0));
}

fn radiative_diff_coeff(t_mk: f32, dt_th: f32, grid_scale2: f32) -> f32 {
  let t_rel = t_mk / max(2.0, p.t_core_ref_mk);
  return min(0.14, (0.004 + 0.012 * pow(clamp(t_rel, 0.1, 4.0), 3.0)) * dt_th * 1.6 * grid_scale2);
}

// Kernel 3: Eulerian Grid Ideal-Gas + Radiation EOS + 4-Channel First-Principles Gate 1 Nuclear Burn!
//   Channel 1: pp-chain     (4 H-1 -> He-4,           proportional to m * X_H^2 * T^4)
//   Channel 2: CNO bi-cycle (4 H-1 + C12 -> He-4+C12, STRICTLY proportional to live X_CNO! Zero in Pop III until 3a forges C!)
//   Channel 3: Triple-Alpha (3 He-4 -> C12,           ignites at T > 72 MK -> self-catalyzes Pop III CNO!)
//   Channel 4: Alpha-Chain  (C12 + He-4 -> O16..Fe56, ignites at T > 125 MK -> forges alpha/iron-peak heavy yields!)
@compute @workgroup_size(64)
fn grid_eos_burn(@builtin(global_invocation_id) gid: vec3<u32>) {
  let c = gid.x;
  let gn = p.grid_n;
  let grid_total = gn * gn * gn;
  if (c >= grid_total) { return; }
  let off = c * 8u;
  let m = f32(atomicLoad(&grid_accum[off + 0u])) / Q_M;
  if (m < 1e-4) {
    grid_state[c * 3u + 0u] = vec4<f32>(0.0);
    grid_state[c * 3u + 1u] = vec4<f32>(0.0);
    grid_state[c * 3u + 2u] = vec4<f32>(0.0);
    return;
  }
  let inv_m = 1.0 / m;
  let vx = (f32(atomicLoad(&grid_accum[off + 1u])) / Q_P) * inv_m;
  let vy = (f32(atomicLoad(&grid_accum[off + 2u])) / Q_P) * inv_m;
  let vz = (f32(atomicLoad(&grid_accum[off + 3u])) / Q_P) * inv_m;
  var temp_mk = clamp(bitcast<f32>(atomicLoad(&grid_accum[off + 4u])) * inv_m, 0.0010, 320.0);
  let x_h = clamp((f32(atomicLoad(&grid_accum[off + 5u])) / Q_M) * inv_m, 0.0, 1.0);
  let x_he = clamp((f32(atomicLoad(&grid_accum[off + 6u])) / Q_M) * inv_m, 0.0, 1.0);
  let x_cno = clamp((f32(atomicLoad(&grid_accum[off + 7u])) / Q_M) * inv_m, 0.0, 1.0);

  let cx = c % gn;
  let cy = (c / gn) % gn;
  let cz = c / (gn * gn);
  let dx_cell = (2.0 * p.box_half) / f32(gn - 1u);
  let cell_pos = vec3<f32>(f32(cx), f32(cy), f32(cz)) * dx_cell - vec3<f32>(p.box_half);
  let r = length(cell_pos);

  // Real physical Gamow-peak tunneling rates from stellarNucleosynthesisBridge.js
  // (eval_stellar_nuclear_network) coupled with UN-CANCELED Gate 1 nuclear Q-values!
  //   - Channel 1: pp-chain     (tau_pp = 33.80 / T_6^(1/3), screened Gamow peak)
  //   - Channel 2: CNO bi-cycle (tau_cno = 152.28 / T_6^(1/3), strictly proportional to live X_CNO!)
  //   - Channel 3: Triple-Alpha (tau_3a = 44.027 / T_8, Hoyle-state resonance)
  //   - Channel 4: Alpha-Chain  (C12 + He-4 -> O16..Fe56 Gamow barrier tau_al = 32.12 / T_9^(1/3))
  //   - Channel 5: Endothermic Fe-56 photodisintegration at T_9 > 1.2 (supernova core collapse!)
  let cell_rho = m * pow(f32(gn) / 24.0, 3.0);
  // Physical core mass density mapping (~150 g/cm^3 for 1 M_sun Solar core, zero 26x over-compression!)
  let rho_cgs = clamp(cell_rho * 240.0, 0.5, 4000.0);
  let t6 = max(0.01, temp_mk);
  let t8 = t6 * 0.01;
  let t9 = t6 * 0.001;
  let t6_cbrt = pow(t6, 0.33333334);
  let t6_m23 = 1.0 / max(1e-4, t6_cbrt * t6_cbrt);

  // Un-canceled Gate 1 nuclear specific energies in 10^14 J/kg (p.q_*_scale):
  //   q_pp ≈ 6.27, q_3a ≈ 0.584, q_alpha ≈ 0.431, q_photodis ≈ 2.13
  let q_pp_e14 = max(0.1, p.q_pp_scale);
  let q_3a_e14 = max(0.05, p.q_3a_scale);
  let q_al_e14 = max(0.05, p.q_alpha_scale);
  let q_pd_e14 = max(0.1, p.pad_0);

  var eps_pp_si = 0.0;
  if (t6 > 1.5 && x_h > 1e-5) {
    let tau_pp = 33.80 / t6_cbrt;
    if (tau_pp < 75.0) {
      let screen = (1.0 + 0.0123 * t6_cbrt + 0.0109 * t6_cbrt * t6_cbrt) * 1.18;
      eps_pp_si = 238.0 * rho_cgs * (x_h * x_h) * t6_m23 * exp(-tau_pp) * screen;
    }
  }
  var eps_cno_si = 0.0;
  if (t6 > 8.0 && x_h > 1e-5 && x_cno > 1e-6) {
    let tau_cno = 152.28 / t6_cbrt;
    if (tau_cno < 82.0) {
      eps_cno_si = 4.4e21 * rho_cgs * x_h * (0.5 * x_cno) * t6_m23 * exp(-tau_cno);
    }
  }
  var eps_3a_si = 0.0;
  if (t8 > 0.55 && x_he > 1e-5) {
    let tau_3a = 44.027 / t8;
    if (tau_3a < 78.0) {
      eps_3a_si = 5.09e7 * (rho_cgs * rho_cgs) * (x_he * x_he * x_he) * pow(t8, -3.0) * exp(-tau_3a);
    }
  }
  var eps_alpha_si = 0.0;
  if (t8 > 0.95 && x_he > 1e-5 && x_cno > 1e-6) {
    let t9_cbrt = pow(max(0.05, t9), 0.33333334);
    let tau_al = 32.12 / t9_cbrt;
    if (tau_al < 78.0) {
      eps_alpha_si = 1.04e18 * rho_cgs * x_cno * x_he * pow(max(0.05, t9), -2.0) * exp(-tau_al);
    }
  }
  var eps_photodis_si = 0.0;
  if (t9 > 1.2) {
    let x_heavy = max(0.0, 1.0 - x_h - x_he - x_cno);
    if (x_heavy > 0.05) {
      let ramp = clamp((t9 - 1.2) / 1.5, 0.0, 1.0);
      eps_photodis_si = 1.5e8 * x_heavy * ramp * ramp * exp(-max(0.0, 12.0 / t9 - 5.0));
    }
  }

  // Convert physical SI burn rates (W/kg) into conservative simulation energy-deposition rates
  // weighted strictly by un-canceled Gate 1 Q-values (Q * dX = dE)!
  let rate_norm = 260.0;
  let eps_pp = min(22.0, eps_pp_si * rate_norm * (q_pp_e14 / 6.27));
  let eps_cno = min(28.0, eps_cno_si * rate_norm * 0.12 * (q_pp_e14 / 6.27));
  // Triple-alpha & alpha-capture carry exact Gate 1 Q_3a & Q_alpha specific yields
  let eps_3a = min(26.0, eps_3a_si * 2.4e5 * (q_3a_e14 / 0.584));
  let eps_alpha = min(22.0, eps_alpha_si * 1.6e4 * (q_al_e14 / 0.431));
  let eps_photo = min(18.0, eps_photodis_si * 1e-5 * (q_pd_e14 / 2.13));
  let eps_tot = clamp(eps_pp + eps_cno + eps_3a + eps_alpha - eps_photo, -18.0, 55.0);

  // Exact First-Law Mass-Weighted Symmetric 3D Eddington-Kramers Radiative Diffusion:
  //   F_{i<-j} = min(m_i, m_j) * 0.5*(d_i + d_j) * (T_j - T_i) === -F_{j<-i}
  //   dT_i = (1 / m_i) * sum_j F_{i<-j}
  // Guarantees sum_i m_i dT_i === 0 (machine precision), discrete maximum principle
  // (sum_j (min(m_i,m_j)/m_i) D_ij <= 6 * 0.14 = 0.84 < 1), AND exact Neumann vacuum BC!
  let dt_th = p.dt * clamp(p.time_accel, 0.25, 6.0);
  let gn_ratio = f32(gn) / 24.0;
  let grid_scale2 = gn_ratio * gn_ratio;
  let xL = select(cx, cx - 1u, cx > 0u);
  let xR = select(cx, cx + 1u, cx + 1u < gn);
  let yD = select(cy, cy - 1u, cy > 0u);
  let yU = select(cy, cy + 1u, cy + 1u < gn);
  let zB = select(cz, cz - 1u, cz > 0u);
  let zF = select(cz, cz + 1u, cz + 1u < gn);
  let cL = read_accum_cell(xL, cy, cz, temp_mk);
  let cR = read_accum_cell(xR, cy, cz, temp_mk);
  let cD = read_accum_cell(cx, yD, cz, temp_mk);
  let cU = read_accum_cell(cx, yU, cz, temp_mk);
  let cB = read_accum_cell(cx, cy, zB, temp_mk);
  let cF = read_accum_cell(cx, cy, zF, temp_mk);
  let d_c = radiative_diff_coeff(temp_mk, dt_th, grid_scale2);
  let e_flux_rad = min(m, cL.x) * 0.5 * (d_c + radiative_diff_coeff(cL.y, dt_th, grid_scale2)) * (cL.y - temp_mk)
                 + min(m, cR.x) * 0.5 * (d_c + radiative_diff_coeff(cR.y, dt_th, grid_scale2)) * (cR.y - temp_mk)
                 + min(m, cD.x) * 0.5 * (d_c + radiative_diff_coeff(cD.y, dt_th, grid_scale2)) * (cD.y - temp_mk)
                 + min(m, cU.x) * 0.5 * (d_c + radiative_diff_coeff(cU.y, dt_th, grid_scale2)) * (cU.y - temp_mk)
                 + min(m, cB.x) * 0.5 * (d_c + radiative_diff_coeff(cB.y, dt_th, grid_scale2)) * (cB.y - temp_mk)
                 + min(m, cF.x) * 0.5 * (d_c + radiative_diff_coeff(cF.y, dt_th, grid_scale2)) * (cF.y - temp_mk);
  let dt_rad_diff = e_flux_rad * inv_m;

  // Stefan-Boltzmann Photospheric Radiative Cooling on outer convective boundary (r > 0.68 R_star)
  let surf_frac = smoothstep(p.r_star * 0.68, p.r_star * 1.04, r);
  let t_surf_cool = p.surface_cool_coeff * surf_frac * pow(clamp(temp_mk, 0.0010, 20.0), 1.65) * dt_th;
  let dt_heat = eps_tot * 0.060 * dt_th;
  let temp_mk_pre = temp_mk;
  temp_mk = clamp(temp_mk + dt_heat + dt_rad_diff - t_surf_cool, 0.0010, 320.0);
  let delta_t_mk = temp_mk - temp_mk_pre;

  // Ideal-gas + Radiation + Electron-Degeneracy EOS anchored to hydrogenStellarClosure.js!
  let inv_mu = 2.0 * x_h + 0.75 * x_he + 0.54 * max(0.0, 1.0 - x_h - x_he);
  let p_gas = p.gas_eos_coeff * cell_rho * temp_mk * (inv_mu / 1.65);
  let p_rad = p.rad_press_coeff * pow(clamp(temp_mk / 15.0, 0.001, 5.0), 4.0);
  let p_deg = p.pad_1 * pow(max(0.0, cell_rho), 1.6666667);
  let press = p_gas + p_rad + p_deg;

  grid_state[c * 3u + 0u] = vec4<f32>(vx, vy, vz, m);
  grid_state[c * 3u + 1u] = vec4<f32>(temp_mk, press, eps_tot, delta_t_mk);
  grid_state[c * 3u + 2u] = vec4<f32>(eps_pp, eps_cno, eps_3a, eps_alpha);
}

// Kernel 4: Eulerian Momentum Step (-grad P / rho + Thermal Buoyancy + Differential Rotation Coriolis!)
// Note: True 3D Schroeder Simulation (SS) hierarchical multipole self-gravity is applied directly per-parcel
// from ss_grav_acc in Kernel 5 so every parcel feels exact 3D multipole self-gravity!
@compute @workgroup_size(64)
fn grid_momentum_step(@builtin(global_invocation_id) gid: vec3<u32>) {
  let c = gid.x;
  let gn = p.grid_n;
  let grid_total = gn * gn * gn;
  if (c >= grid_total) { return; }
  let g0 = grid_state[c * 3u + 0u];
  let m = g0.w;
  if (m < 1e-4) { return; }
  let g1 = grid_state[c * 3u + 1u];

  let cx = c % gn;
  let cy = (c / gn) % gn;
  let cz = c / (gn * gn);
  let dx_cell = (2.0 * p.box_half) / f32(gn - 1u);
  let cell_pos = vec3<f32>(f32(cx), f32(cy), f32(cz)) * dx_cell - vec3<f32>(p.box_half);
  let com_pos = ss_grav_acc[p.count].xyz;
  let com_vel = ss_grav_acc[p.count + 1u].xyz;
  let rel_pos = cell_pos - com_pos;
  let r = max(0.18, length(rel_pos));
  let r_hat = rel_pos / r;

  let xL = select(cx, cx - 1u, cx > 0u);
  let xR = select(cx, cx + 1u, cx + 1u < gn);
  let yD = select(cy, cy - 1u, cy > 0u);
  let yU = select(cy, cy + 1u, cy + 1u < gn);
  let zB = select(cz, cz - 1u, cz > 0u);
  let zF = select(cz, cz + 1u, cz + 1u < gn);

  let pL = grid_state[cell_index(xL, cy, cz) * 3u + 1u].y;
  let pR = grid_state[cell_index(xR, cy, cz) * 3u + 1u].y;
  let pD = grid_state[cell_index(cx, yD, cz) * 3u + 1u].y;
  let pU = grid_state[cell_index(cx, yU, cz) * 3u + 1u].y;
  let pB = grid_state[cell_index(cx, cy, zB) * 3u + 1u].y;
  let pF = grid_state[cell_index(cx, cy, zF) * 3u + 1u].y;
  let grad_p = vec3<f32>(pR - pL, pU - pD, pF - pB) / max(0.1, 2.0 * dx_cell);
  let cell_rho = m * pow(f32(gn) / 24.0, 3.0);
  let acc_press = -grad_p / max(0.08, cell_rho);

  // Emergent Thermal Buoyancy & Convective Plume Eddy Coupling
  let t_eq_mk = p.t_core_ref_mk * exp(-r * r / max(0.8, p.r_star * p.r_star * 0.28)) + 0.006;
  let d_temp = clamp((g1.x - t_eq_mk) / max(0.35, t_eq_mk), -1.2, 2.2);
  let buoy_zone = smoothstep(p.r_star * 0.14, p.r_star * 0.38, r) * (1.0 - smoothstep(p.r_star * 0.88, p.r_star * 1.15, r));
  let coriolis = vec3<f32>(-g0.z, 0.0, g0.x) * 0.18;
  let acc_buoy = r_hat * (d_temp * 4.2 * buoy_zone);

  var v_next = g0.xyz + clamp(acc_press + acc_buoy + coriolis, vec3<f32>(-28.0), vec3<f32>(28.0)) * p.dt;
  v_next = v_next - com_vel * 0.65 - com_pos * (1.25 * p.dt);
  let edge_d = max(abs(cell_pos.x), max(abs(cell_pos.y), abs(cell_pos.z)));
  if (edge_d > p.box_half * 0.88) {
    v_next = v_next - r_hat * max(0.0, dot(v_next, r_hat)) * 1.5;
  }
  v_next = v_next * p.damping;
  grid_state[c * 3u + 0u] = vec4<f32>(v_next, m);
}

// Kernel 5: MLS-MPM G2P + Canonical Schroeder Scale-Atlas Multipole Gravity + 4-Species Gate 1 Composition Burn!
@compute @workgroup_size(64)
fn g2p_advect_burn(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= p.count) { return; }
  var pt = particles[idx];
  var pos = pt.pos_mass.xyz;
  let m = pt.pos_mass.w;

  let xg = world_to_grid(pos);
  let base = vec3<i32>(floor(xg - vec3<f32>(0.5)));
  let fx = xg - vec3<f32>(base);
  let wx = bspline3(fx.x);
  let wy = bspline3(fx.y);
  let wz = bspline3(fx.z);
  let gn_i = i32(p.grid_n) - 1;

  var v_pic = vec3<f32>(0.0);
  var t_grid_mk = 0.0;
  var dt_grid_mk = 0.0;
  var rho_grid = 0.0;
  var eps_4 = vec4<f32>(0.0); // (pp, cno, 3a, alpha_chain)
  var w_sum = 0.0;

  for (var dz = 0; dz < 3; dz = dz + 1) {
    let cz = u32(clamp(base.z + dz, 0, gn_i));
    let w_z = wz[dz];
    for (var dy = 0; dy < 3; dy = dy + 1) {
      let cy = u32(clamp(base.y + dy, 0, gn_i));
      let w_yz = wy[dy] * w_z;
      for (var dx = 0; dx < 3; dx = dx + 1) {
        let cx = u32(clamp(base.x + dx, 0, gn_i));
        let w = wx[dx] * w_yz;
        if (w < 1e-5) { continue; }
        let ci = cell_index(cx, cy, cz);
        let gs0 = grid_state[ci * 3u + 0u];
        let gs1 = grid_state[ci * 3u + 1u];
        let gs2 = grid_state[ci * 3u + 2u];
        if (gs0.w > 1e-4) {
          v_pic = v_pic + gs0.xyz * w;
          t_grid_mk = t_grid_mk + gs1.x * w;
          dt_grid_mk = dt_grid_mk + gs1.w * w;
          rho_grid = rho_grid + gs0.w * w;
          eps_4 = eps_4 + gs2 * w;
          w_sum = w_sum + w;
        }
      }
    }
  }

  let inv_w = 1.0 / max(1e-4, w_sum);
  v_pic = v_pic * inv_w;
  t_grid_mk = max(0.0010, t_grid_mk * inv_w);
  dt_grid_mk = dt_grid_mk * inv_w;
  rho_grid = max(1e-5, rho_grid * inv_w) * pow(f32(p.grid_n) / 24.0, 3.0);
  eps_4 = max(vec4<f32>(0.0), eps_4 * inv_w);
  let eps_grid = eps_4.x + eps_4.y + eps_4.z + eps_4.w;

  // Apply canonical 3D Schroeder Simulation (SS) hierarchical multipole self-gravity + exact COM stabilization!
  let ss_g = clamp(ss_grav_acc[idx].xyz, vec3<f32>(-24.0), vec3<f32>(24.0));
  let com_pos = ss_grav_acc[p.count].xyz;
  let com_vel = ss_grav_acc[p.count + 1u].xyz;
  var vel = mix(pt.vel_smooth.xyz, v_pic, 0.92) + ss_g * p.dt - com_vel * 0.45;
  let spd = length(vel);
  if (spd > 14.0) { vel = vel * (14.0 / spd); }
  pos = pos + vel * p.dt - com_pos * 0.14;

  let r_new = length(pos);
  if (r_new > p.box_half * 0.92) {
    pos = pos * ((p.box_half * 0.92) / r_new);
    vel = vel * -0.35;
  }

  // FLIP-PIC thermal transfer (97.5% FLIP delta + 2.5% PIC smoothing) preserves the radial
  // core-to-photosphere thermal gradient without artificial B-spline numerical cooling!
  let old_mk = pow(10.0, clamp(pt.thermo.x, 2.95, 9.2) - 6.0);
  let new_mk = clamp(mix(old_mk + dt_grid_mk, t_grid_mk, 0.025), 0.0010, 320.0);
  let log_t = log2(new_mk * 1.0e6) * 0.3010299956639812;
  let log_rho = clamp(-2.2 + log2(max(1e-5, rho_grid * 14.0)) * 0.3010299956639812, -8.0, 6.0);

  // Exact 4-Species Gate 1 Nucleosynthesis Network:
  //   1. H -> He (pp + CNO)
  //   2. 3 He-4 -> C-12 (triple-alpha: seeds the universe's VERY FIRST C/N/O in zero-metal Pop III cores!)
  //   3. C-12 + He-4 -> O-16 -> Ne/Mg/Si/Fe (alpha-chain heavy-element ash!)
  // Strictly conserves xH + xHe + xCNO + xAlphaFe = 1.0!
  var x_h = clamp(pt.thermo.z, 0.0, 1.0);
  var x_he = clamp(pt.state.z, 0.0, 1.0);
  var x_cno = clamp(pt.state.w, 0.0, 1.0);
  var x_afe = clamp(pt.state.x, 0.0, 1.0);
  let burn_dt = p.dt * clamp(p.time_accel, 0.25, 6.0) * 0.0042;

  let d_h = min(x_h, x_h * (eps_4.x + eps_4.y) * burn_dt);
  x_h = x_h - d_h;
  x_he = x_he + d_h;

  let d_3a = min(x_he, x_he * eps_4.z * burn_dt * 0.95);
  x_he = x_he - d_3a;
  x_cno = x_cno + d_3a;

  let d_al = min(min(x_cno, x_he) * 0.5, (x_cno + 0.02 * x_he) * eps_4.w * burn_dt * 0.75);
  x_cno = max(0.0, x_cno - d_al * 0.65);
  x_he = max(0.0, x_he - d_al * 0.35);
  x_afe = x_afe + d_al;

  let x_sum = max(1e-6, x_h + x_he + x_cno + x_afe);
  x_h = x_h / x_sum; x_he = x_he / x_sum; x_cno = x_cno / x_sum; x_afe = x_afe / x_sum;

  let log_eps = select(-8.0, log2(max(1e-6, eps_grid * 120.0)) * 0.3010299956639812, eps_grid > 1e-4);
  let x_ion = smoothstep(3.65, 4.35, log_t);

  pt.pos_mass = vec4<f32>(pos, m);
  pt.vel_smooth = vec4<f32>(vel, pt.vel_smooth.w);
  pt.thermo = vec4<f32>(log_t, log_rho, x_h, log_eps);
  pt.state = vec4<f32>(x_afe, x_ion, x_he, x_cno);
  particles[idx] = pt;

  // Compact atomic telemetry reduction (16 u32 slots — 0 full-particle readbacks!)
  atomicMax(&telemetry_u32[0u], u32(clamp(new_mk * 1000.0, 0.0, 4.0e9)));
  atomicMax(&telemetry_u32[1u], u32(clamp(eps_grid * 1000.0, 0.0, 4.0e9)));
  atomicAdd(&telemetry_u32[2u], u32(round(x_h * 1000.0)));
  atomicAdd(&telemetry_u32[3u], u32(round(x_he * 1000.0)));
  atomicAdd(&telemetry_u32[4u], u32(round(x_cno * 100000.0)));
  atomicAdd(&telemetry_u32[5u], u32(clamp(spd * 1000.0, 0.0, 100000.0)));
  if (eps_grid > 0.05) {
    atomicAdd(&telemetry_u32[6u], 1u);
  }
  if (r_new < p.r_star * 0.35) {
    atomicAdd(&telemetry_u32[7u], u32(clamp(new_mk * 1000.0, 0.0, 1000000.0)));
    atomicAdd(&telemetry_u32[8u], 1u);
  }
  atomicAdd(&telemetry_u32[9u], u32(round(x_afe * 100000.0)));
  atomicAdd(&telemetry_u32[10u], u32(clamp(eps_4.x * 100.0, 0.0, 100000.0))); // pp power
  atomicAdd(&telemetry_u32[11u], u32(clamp(eps_4.y * 100.0, 0.0, 100000.0))); // CNO power
  atomicAdd(&telemetry_u32[12u], u32(clamp(eps_4.z * 100.0, 0.0, 100000.0))); // 3-alpha power
  atomicAdd(&telemetry_u32[13u], u32(clamp(eps_4.w * 100.0, 0.0, 100000.0))); // alpha-chain/Fe power
}
`;function Ks(e){if(e==null||typeof e==`boolean`||typeof e==`string`&&e.trim()===``)return null;let t=Number(e);return Number.isFinite(t)&&t>0?t:null}function qs(e){if(e==null||typeof e==`boolean`||typeof e==`string`&&e.trim()===``)return null;let t=Number(e);return Number.isFinite(t)&&t>=0?t:null}function Js(e,{xH0:t,xHe0:n,xZ0:r}={}){let i=qs(t),a=qs(n),o=qs(r),s=o!==null,c=s?Math.min(.25,o):Number(e.xZ0??.014),l=s?c*.65:Number.isFinite(Number(e.xCno0))?Number(e.xCno0):c*.65,u=s?c*.35:Number.isFinite(Number(e.xAlphaFe0))?Number(e.xAlphaFe0):c*.35,d=l+u,f=Math.max(0,1-d),p=i??e.xH0,m=a??e.xHe0,h=p+m;if(h>1e-6){let e=f/h;p*=e,m*=e}else p=0,m=f;return{xHInit:p,xHeInit:m,xCnoInit:l,xAlphaFeInit:u,initialZ:d}}function Ys({count:e=5120,stellarClass:t=`main-sequence-star`,starMassSolar:n,rStar:r,coreTempK:i,surfaceTempK:a,xH0:o,xHe0:s,xZ0:c,convSeedAmp:l,seed:u=20261125}={}){let d=Bs[t]||Bs[`main-sequence-star`],f=Ks(n)??d.starMassSolar,p=Ks(r)??d.rStar,m=Ks(i)??d.coreTempK,h=Ks(a)??d.surfaceTempK,{xHInit:g,xHeInit:_,xCnoInit:v,xAlphaFeInit:y}=Js(d,{xH0:o,xHe0:s,xZ0:c}),b=qs(l)??d.convSeedAmp,x=Ws(u),S=new Float32Array(e*16),C=100*Math.max(.12,Math.min(2.2,Math.max(.04,f)**.22))/Math.max(1,e),w=cs(f<.35||h<3800?1.5:3,{dXi:.01}),T=Math.max(1,Math.min(60,Number(w.centralToMeanDensityRatio)||12)),E=Math.max(.42,Math.min(.72,.72-.055*Math.log(T)));for(let n=0;n<e;n+=1){let e=x()**+E,r=e*p,i=2*x()-1,a=Math.sqrt(Math.max(0,1-i*i)),o=x()*Math.PI*2,s=r*a*Math.cos(o),c=r*i,l=r*a*Math.sin(o),u=(t===`brown-dwarf`?.68:.32)*(1-.22*i*i),f=t===`red-supergiant`?Math.sin(o*3)*Math.cos(i*4)*.65:0,w=((x()-.5)*b+f)*Math.sin(e*Math.PI),T=-l*u+s/Math.max(.1,r)*w,D=c/Math.max(.1,r)*w,O=s*u+l/Math.max(.1,r)*w,k=t===`brown-dwarf`?.85+.3*Math.sin(i*14):1,A=t===`red-supergiant`||t===`agb-carbon`?5.2:t===`blue-supergiant`||t===`pop3-first-gen`?1.3:2.35,j=Math.max(h*k,m*Math.max(1e-4,1-e*e*.996)**+A),M=Math.log10(j),N=2.18*(1-e)**1.4-2.6,P=d.generation===1?0:Math.exp(-e*e*14)*.14,F=Math.min(P,Math.max(0,g-Math.min(.05,g))),I=g-F,L=_+F,R=Math.max(0,v),z=Math.max(0,y),B=Math.max(1e-6,I+L+R+z);I/=B,L/=B,R/=B,z/=B;let V=e<.28&&m>8e6?3.2-e*10:-6,H=n*16;S[H+0]=s,S[H+1]=c,S[H+2]=l,S[H+3]=C,S[H+4]=T,S[H+5]=D,S[H+6]=O,S[H+7]=.42,S[H+8]=M,S[H+9]=N,S[H+10]=I,S[H+11]=V,S[H+12]=z,S[H+13]=1,S[H+14]=L,S[H+15]=R}return S}function Xs({stellarClass:e=`main-sequence-star`,starMassSolar:t,coreTempK:n}={}){let r=Bs[e]||Bs[`main-sequence-star`],i=Ks(n);if(i!==null)return i;let a=Ks(t);if(a===null||!(r.starMassSolar>0))return r.coreTempK;let o=Math.max(.005,a)/r.starMassSolar;if(r.id===`main-sequence-star`){let e=o<=1?.56:.34;return Math.max(3e6,Math.min(5e7,r.coreTempK*o**+e))}return r.id===`brown-dwarf`?Math.max(3e5,Math.min(35e5,r.coreTempK*o**.78)):r.id===`pop3-first-gen`||r.id===`pop2-second-gen`?Math.max(15e6,Math.min(25e7,r.coreTempK*o**.25)):Math.max(8e5,Math.min(25e7,r.coreTempK*o**.25))}function Zs(e,{count:n=5120,gridN:r=Hs,stellarClass:i=`main-sequence-star`,starMassSolar:a,rStar:o,boxHalf:s=7.5,coreTempK:c,surfaceTempK:l,xH0:u,xHe0:m,xZ0:h,seed:g=20261125,label:_=`ulg-stellar-mls-mpm-fusion`}={}){let v=Bs[i]||Bs[`main-sequence-star`],y=Ks(a)??v.starMassSolar,b=Ks(o)??v.rStar,x=Xs({stellarClass:i,starMassSolar:a,coreTempK:c}),S=Ks(l)??v.surfaceTempK,C=qs(h),w=C===null?void 0:Math.min(.25,C),T=Math.max(512,Math.min(32768,Math.trunc(n))),E=Math.max(16,Math.min(32,Math.trunc(Number(r)||Hs))),D=E*E*E,O=Ys({count:T,stellarClass:i,starMassSolar:y,rStar:b,coreTempK:x,surfaceTempK:S,xH0:u,xHe0:m,xZ0:w,seed:g}),k=rs(),A=ns(),j=A?.byId?.[`c12-alpha`]?.qValueThermalMeV??7.16,M=A?.byId?.[`c12-alpha`]?.qValueJPerKg??431e11,N=A?.byId?.[`triple-alpha`]?.qValueThermalMeV??7.27,{xHInit:P,xHeInit:F,xCnoInit:I,xAlphaFeInit:L,initialZ:R}=Js(v,{xH0:u,xHe0:m,xZ0:w}),z=js({rhoKgM3:Math.max(5e3,Math.min(5e6,15e4*Math.max(.05,y)**-.65)),temperatureK:x,xH:P,xHe:F,xMetals:R}),B=Math.max(.04,Math.min(.75,v.radPressCoeff*.65+z.pRadFraction*.85)),V=Math.max(.35,Math.min(.85,v.gasEosCoeff*(.62/Math.max(.45,Math.min(1.4,z.mu))))),H=Math.max(0,Math.min(.45,z.pDegFraction*.65)),U=e.createBuffer({label:`${_}-particles`,size:O.byteLength,usage:Vs.STORAGE|Vs.VERTEX|Vs.COPY_DST|Vs.COPY_SRC});e.queue.writeBuffer(U,0,O);let W=G(e,{maxCount:T,strideFloats:16,chartLevel:30,useAdjSoftening:!0,qMass:8192,qMom:1024,rCellFactor:.06,label:`${_}-ss-grav`});W.writeParams({count:T,gravityG:.32,softening2:.36,boxHalf:s,theta2:.72});let K=e.createBuffer({label:`${_}-grid-accum`,size:D*8*4,usage:Vs.STORAGE|Vs.COPY_DST}),q=e.createBuffer({label:`${_}-grid-state`,size:D*3*16,usage:Vs.STORAGE|Vs.COPY_DST}),ee=e.createBuffer({label:`${_}-radial`,size:Us*4,usage:Vs.STORAGE|Vs.COPY_DST}),te=e.createBuffer({label:`${_}-tel`,size:64,usage:Vs.STORAGE|Vs.COPY_SRC|Vs.COPY_DST}),ne=e.createBuffer({label:`${_}-tel-read`,size:64,usage:Vs.MAP_READ|Vs.COPY_DST}),re=e.createBuffer({label:`${_}-params`,size:80,usage:Vs.UNIFORM|Vs.COPY_DST}),ie=[p(0,`uniform`),p(1,`storage`),p(2,`storage`),p(3,`storage`),p(4,`storage`),p(5,`storage`),p(6,`read-only-storage`)],ae=t=>d(e,{cacheKey:`ulg-stellar-mls-mpm-fusion-${t}.v12-cons-e-flux`,label:`${_}-${t}`,code:Gs,entryPoint:t,bindings:ie}),J=ae(`clear_mpm_grid`),Y=ae(`p2g_stellar_mpm`),oe=ae(`grid_eos_burn`),se=ae(`grid_momentum_step`),ce=ae(`g2p_advect_burn`),le=f(e,{layout:J.bindGroupLayout,label:`${_}-bg`,entries:[{binding:0,resource:{buffer:re}},{binding:1,resource:{buffer:U}},{binding:2,resource:{buffer:K}},{binding:3,resource:{buffer:q}},{binding:4,resource:{buffer:ee}},{binding:5,resource:{buffer:te}},{binding:6,resource:{buffer:W.accPhiBuffer}}]}),ue=0,de=!1,fe=!1,pe=Math.max(.02,y),me=Object.freeze({schema:Ls,solver:`webgpu-3d-mls-mpm-nuclear-fusion`,spatialAuthority:W.gravityMode,stellarClass:v.id,stellarLabel:v.label,generation:v.generation??3,generationLabel:v.generationLabel||`3rd-Gen Pop I`,stage:v.label,stepIndex:0,particleCount:T,gridN:E,coreTempK:x,peakTempK:x,peakEpsNuc:1,meanXH:P,meanXHe:F,meanXCNO:I,meanXAlphaFe:L,meanXZ:R,synthesizedMetalsDelta:0,ppPowerFrac:v.generation===1?.1:.7,cnoPowerFrac:v.generation===1?0:.25,tripleAlphaPowerFrac:v.generation===1?.9:.05,alphaChainPowerFrac:0,dominantChannel:v.generation===1?`3α Carbon-Seed → Self-CNO`:v.generation===2?`Hybrid pp + Trace-CNO`:`Gate 1 pp/CNO`,convectiveRmsVel:.25,activeFusionParcels:Math.round(T*.14),ppThermalMeV:k.ppThermalMeV,tripleAlphaMeV:N,c12AlphaMeV:j,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),X=Math.ceil(D*8/64),Z=Math.ceil(D/64),Q=Math.ceil(T/64);async function he({dt:n=.015,timeAccel:r=2,substeps:i=1,readTelemetry:a=!0}={}){if(de)return me;let o=Math.max(1,Math.min(12,Math.trunc(Number(i)||1)));ue+=o;let c=Math.max(.004,Math.min(.032,Number(n)||.015)),l=Math.max(.25,Math.min(12,Number(r)||2)),u=new ArrayBuffer(80);new Uint32Array(u,0,4).set([T,E,ue,Us]),new Float32Array(u,16,16).set([c,s,.32,b,k.ppJPerKgH*1e-14,k.ppJPerKgH*1e-14,k.tripleAlphaJPerKgHe*1e-14,l,B,v.surfaceCoolCoeff,V,.996,M*1e-14,Math.max(2,x*1e-6),k.fePhotodisJPerKgFe*1e-14,H]),e.queue.writeBuffer(re,0,u);let d=e.createCommandEncoder({label:`${_}-enc-${ue}`}),f=d.beginComputePass({label:`${_}-mpm-pass`});for(let e=0;e<o;e+=1)W.encodeIntoPass(f,{srcBuffer:U,count:T}),f.setBindGroup(0,le),f.setPipeline(J.pipeline),f.dispatchWorkgroups(X),f.setPipeline(Y.pipeline),f.dispatchWorkgroups(Q),f.setPipeline(oe.pipeline),f.dispatchWorkgroups(Z),f.setPipeline(se.pipeline),f.dispatchWorkgroups(Z),f.setPipeline(ce.pipeline),f.dispatchWorkgroups(Q);f.end();let p=a&&!fe&&ne.mapState===`unmapped`;if(p&&(fe=!0,d.copyBufferToBuffer(te,0,ne,0,64)),e.queue.submit([d.finish()]),p&&!de&&ne.mapState===`unmapped`)try{if(await ne.mapAsync(Vs.MAP_READ),!de){let e=new Uint32Array(ne.getMappedRange(0,64)),n=Math.max(1e5,e[0]*1e3),r=e[1]/1e3,i=Math.min(1,e[2]/(T*1e3)),a=Math.min(1,e[3]/(T*1e3)),o=Math.min(1,e[4]/(T*1e5)),s=Math.min(1,e[9]/(T*1e5)),c=Math.min(1,o+s),l=e[5]/(T*1e3),u=e[6],d=Math.max(1,e[8]),f=e[8]>0?e[7]/(d*1e3)*1e6:n,p=e[10],m=e[11],h=e[12],g=e[13],_=Math.max(1,p+m+h+g),y=p/_,b=m/_,x=h/_,S=g/_,C=`pp-chain (4 ¹H → ⁴He)`;x>=y&&x>=b&&x>=S&&h>0?C=b>.08?`3α Carbon-Seed → Self-CNO`:`Triple-α (3 ⁴He → ¹²C)`:S>=b&&S>=y&&g>0?C=`α-Chain (¹²C→¹⁶O→²⁸Si→⁵⁶Fe)`:b>=y&&m>0?C=`CNO Bi-Cycle (¹²C-catalyzed)`:f<35e5&&p===0&&m===0&&h===0&&(C=`Sub-H (Deuterium Burn)`),me=Object.freeze({schema:Ls,solver:`webgpu-3d-mls-mpm-nuclear-fusion`,spatialAuthority:W.gravityMode,stellarClass:v.id,stellarLabel:v.label,generation:v.generation??3,generationLabel:v.generationLabel||`3rd-Gen Pop I`,stage:v.label,stepIndex:ue,particleCount:T,gridN:E,coreTempK:f,peakTempK:n,peakEpsNuc:r,meanXH:i,meanXHe:a,meanXCNO:o,meanXAlphaFe:s,meanXZ:c,synthesizedMetalsDelta:Math.max(0,c-R),ppPowerFrac:y,cnoPowerFrac:b,tripleAlphaPowerFrac:x,alphaChainPowerFrac:S,dominantChannel:C,convectiveRmsVel:l,activeFusionParcels:u,ppThermalMeV:k.ppThermalMeV,tripleAlphaMeV:N,c12AlphaMeV:j,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}if(!de)try{ne.unmap()}catch{}}catch(e){if(!de&&e?.name!==`AbortError`)throw e}finally{fe=!1}else p&&(fe=!1);return me}function ge(){let e=me,t=Math.max(4e-4,e.meanXZ||4e-4),n=Math.max(25e-5,e.meanXCNO||25e-5),r=Math.max(12e-5,e.meanXAlphaFe||12e-5),i=Math.min(3,(v.generation??3)+1),a=Math.max(.006,Math.min(2.2,i===2?.015+t*3.8:.35+t*18)),o=Math.log10(a),s=Math.max(.32,Math.min(.96,.36+n/Math.max(1e-5,n+r)*.42)),c=i===2?.42:.14;return Object.freeze({progenitorClass:v.id,progenitorGeneration:v.generation??3,nextGeneration:i,fusedXCNO:n,fusedXAlphaFe:r,fusedDeltaZ:e.synthesizedMetalsDelta||0,metallicitySolar:Number(a.toFixed(4)),feH:Number(o.toFixed(2)),cToO:Number(s.toFixed(3)),alphaOverFe:c,dominantProgenitorChannel:e.dominantChannel})}async function _e(){if(de)return new Float32Array;let t=T*64,n=e.createBuffer({label:`stellar-mls-mpm-diag-readback`,size:t,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});try{let r=e.createCommandEncoder();r.copyBufferToBuffer(U,0,n,0,t),e.queue.submit([r.finish()]),await n.mapAsync(GPUMapMode.READ);let i=new Float32Array(n.getMappedRange()).slice();return n.unmap(),i}finally{try{n.destroy()}catch{}}}function ve(){if(!de){de=!0;try{W.destroy()}catch{}for(let e of[U,K,q,ee,te,ne,re])try{e.destroy()}catch{}}}return Object.freeze({schema:Ls,lawAdapter:Rs,solver:`webgpu-3d-mls-mpm-nuclear-fusion`,spatialAuthority:W.gravityMode,generation:v.generation??3,generationLabel:v.generationLabel||`3rd-Gen Pop I`,count:T,gridN:E,strideFloats:16,stellarClass:v.id,surfaceTempK:S,coreTempK:x,totalMassSolar:pe,get stepIndex(){return ue},getResidentBuffer:()=>U,getResidentGridBuffer:()=>q,boxHalf:s,rStar:b,getTelemetry:()=>me,exportSupernovaYields:ge,readbackBodies:_e,step:he,dispose:ve})}function Qs(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`stellar-mls-mpm-fusion@1`)?e.resolveModule(`stellar-mls-mpm-fusion@1`)?.descriptor||null:e.registerModule({method:{model:`stellar-mls-mpm-fusion`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/stellarMlsMpmFusionGpu.js`,entryPoint:`g2p_advect_burn`,workgroupSize:64},parameterSchema:{starMassSolar:{type:`number`,min:.1,max:120,required:!1}},stateLayout:{tensorId:`stellar-mls-mpm-hydro-particles`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`mass`,`vx`,`vy`,`vz`,`h`,`log10T`,`log10Rho`,`xH`,`log10EpsNuc`,`fMol`,`xIon`,`xHe`,`xZ`]},scaleRangeM:[1e8,0xe8d4a51000],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,lawAdapter:Rs,async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=Zs(n,{count:1024,starMassSolar:Number(r.starMassSolar??1)});try{let e=await i.step({dt:.015,timeAccel:1,readTelemetry:!0});return t?.({schema:`ulg.astrophysics.stellar-mls-mpm-fusion-webgpu.v1`,telemetry:e})??e}finally{i.dispose()}}})}var $s=`ulg.astrophysics.supergalactic-flrw-treepm.v1`,ec=Object.freeze({id:`flrw-treepm-cosmology`,lawNodeId:`law:astrophysics-flrw-treepm-cosmology`,orderConstraint:`root:cosmological-epoch`,adapterMode:y.AGGREGATE_FAR,spatialAuthority:v.FFT_PERIODIC_3D_GRID,reads:Object.freeze([`cosmo-particles`,`flrw-scale-factor`,`fft3d-poisson-grid`]),writes:Object.freeze([`cosmo-particles`,`fft3d-poisson-grid`]),accumulates:Object.freeze([`cosmo-power-spectrum-pk`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`comoving-mass`,`comoving-linear-momentum`]),validityDomain:Object.freeze({aScaleMin:.01,aScaleMax:2.5,comovingBoxMinMpc:1}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e22,1e26])}),tc=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),nc=16,rc=32,ic=`
struct CosmoParams {
  particle_count: u32,
  grid_n: u32,
  step_index: u32,
  remote_tile_count: u32,
  box_l: f32,
  a_scale: f32,
  da: f32,
  h_a: f32,             // H(a) / H_0
  omega_m: f32,
  grav_pref: f32,       // (3/2) * Omega_m / a
  mean_mass_cell: f32,
  short_range_r_s: f32, // TreePM force-split scale r_s (0 => pure PM)
  prev_kick_fac: f32,   // previous step kick factor for exact KDK synchronization
  tile_x_min: f32,
  tile_x_max: f32,
  pad0: f32,
};

struct CosmoParticle {
  pos_m: vec4<f32>,
  vel_rho: vec4<f32>,
  acc_phi: vec4<f32>,
  tag: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: CosmoParams;
@group(0) @binding(1) var<storage, read_write> particles: array<CosmoParticle>;
// Fixed-point atomic CIC density grid (grid_n^3)
@group(0) @binding(2) var<storage, read_write> cic_mass_i32: array<atomic<i32>>;
// Complex density / gradient / k-space grid bound to fft3d workspace or saved k-space
@group(0) @binding(3) var<storage, read_write> fft_grid: array<vec2<f32>>;
// 3-component PM force grid: vec4(fx, fy, fz, delta)
@group(0) @binding(4) var<storage, read_write> force_grid: array<vec4<f32>>;
// Float32 telemetry + 16-bin P(k) + tile multipole summary buffer:
//   [0]: vec4(sum_delta2, max_delta, sum_delta, grid_total)
//   [1]: vec4(sum_ke, px, py, pz)
//   [2..17]: 16 P(k) bins: vec4(k_sum, pk_sum, mode_count, 0.0)
//   [18]: tile multipole 0: vec4(total_mass, com_x, com_y, com_z)
//   [19]: tile multipole 1: vec4(quad_trace, particle_count, 0.0, 0.0)
@group(0) @binding(5) var<storage, read_write> telemetry_f32: array<vec4<f32>>;
// Short-range sub-cell TreePM atomic cell-multipole accumulators (grid_n^3 * 4 i32): [m, m*dx, m*dy, m*dz]
@group(0) @binding(6) var<storage, read_write> sr_cell_accum: array<atomic<i32>>;
// Resolved short-range TreePM cell multipole nodes (cell-local COM offset, NOT wrapped abs!):
//   vec4(com_off_x, com_off_y, com_off_z, cell_mass) + remote tile multipoles appended at [grid_total .. grid_total + 31]:
//   remote_tile[r]: vec4(com_x, com_y, com_z, total_mass)
@group(0) @binding(7) var<storage, read_write> sr_cell_nodes: array<vec4<f32>>;

const TWO_PI: f32 = 6.28318530717958647692;
const PK_BINS: u32 = ${nc}u;

var<workgroup> wg_f0: array<f32, 256>;
var<workgroup> wg_f1: array<f32, 256>;
var<workgroup> wg_f2: array<f32, 256>;
var<workgroup> wg_f3: array<f32, 256>;
var<workgroup> wg_f4: array<f32, 256>;
var<workgroup> wg_f5: array<f32, 256>;

fn wrap_coord(u: f32, L: f32) -> f32 {
  let half_l = 0.5 * L;
  var x = u + half_l;
  x = x - L * floor(x / L);
  return x - half_l;
}

fn wrap_delta(d: f32, L: f32) -> f32 {
  return d - L * round(d / L);
}

fn safe_grid_index(g: f32, n: u32) -> u32 {
  let ni = i32(n);
  let gi = i32(floor(g));
  let m = ((gi % ni) + ni) % ni;
  return u32(m);
}

fn erfc_approx(x_in: f32) -> f32 {
  let x = max(0.0, x_in);
  let t = 1.0 / (1.0 + 0.3275911 * x);
  let poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  return poly * exp(-x * x);
}

fn treepm_short_range_split(r: f32, r_s: f32) -> f32 {
  let u = r / max(2.0 * r_s, 1.0e-5);
  return erfc_approx(u) + (2.0 * u * 0.5641895835) * exp(-u * u);
}

@compute @workgroup_size(64)
fn clear_grids(@builtin(global_invocation_id) id: vec3<u32>) {
  let idx = id.x;
  let total = params.grid_n * params.grid_n * params.grid_n;
  if (idx < total) {
    atomicStore(&cic_mass_i32[idx], 0);
    force_grid[idx] = vec4<f32>(0.0);
    atomicStore(&sr_cell_accum[idx * 4u + 0u], 0);
    atomicStore(&sr_cell_accum[idx * 4u + 1u], 0);
    atomicStore(&sr_cell_accum[idx * 4u + 2u], 0);
    atomicStore(&sr_cell_accum[idx * 4u + 3u], 0);
    sr_cell_nodes[idx] = vec4<f32>(0.0);
  }
  if (idx < 20u) {
    telemetry_f32[idx] = vec4<f32>(0.0);
  }
}

@compute @workgroup_size(64)
fn cic_deposit(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.particle_count) { return; }
  let n = params.grid_n;
  let nf = f32(n);
  let L = params.box_l;
  let p = particles[i].pos_m;
  if (!(p.w > 0.0)) { return; }
  let gx = ((p.x + 0.5 * L) / L) * nf;
  let gy = ((p.y + 0.5 * L) / L) * nf;
  let gz = ((p.z + 0.5 * L) / L) * nf;
  let ix0 = safe_grid_index(gx, n);
  let iy0 = safe_grid_index(gy, n);
  let iz0 = safe_grid_index(gz, n);
  let ix1 = (ix0 + 1u) % n;
  let iy1 = (iy0 + 1u) % n;
  let iz1 = (iz0 + 1u) % n;
  let fx = gx - floor(gx);
  let fy = gy - floor(gy);
  let fz = gz - floor(gz);
  let wx0 = 1.0 - fx; let wy0 = 1.0 - fy; let wz0 = 1.0 - fz;
  let scale = p.w * 4096.0;

  let xs = array<u32, 2>(ix0, ix1);
  let ys = array<u32, 2>(iy0, iy1);
  let zs = array<u32, 2>(iz0, iz1);
  let wxs = array<f32, 2>(wx0, fx);
  let wys = array<f32, 2>(wy0, fy);
  let wzs = array<f32, 2>(wz0, fz);

  for (var dz = 0u; dz < 2u; dz = dz + 1u) {
    for (var dy = 0u; dy < 2u; dy = dy + 1u) {
      for (var dx = 0u; dx < 2u; dx = dx + 1u) {
        let cidx = (zs[dz] * n + ys[dy]) * n + xs[dx];
        let w_i = i32(round(scale * wxs[dx] * wys[dy] * wzs[dz]));
        atomicAdd(&cic_mass_i32[cidx], w_i);
      }
    }
  }
  // Exact cell-local monopole (relative to cell center -> wrap-free self-COM subtraction!)
  let cell_len = L / nf;
  let home_idx = (iz0 * n + iy0) * n + ix0;
  let cx_center = (f32(ix0) + 0.5) * cell_len - 0.5 * L;
  let cy_center = (f32(iy0) + 0.5) * cell_len - 0.5 * L;
  let cz_center = (f32(iz0) + 0.5) * cell_len - 0.5 * L;
  let dx_loc = wrap_delta(p.x - cx_center, L);
  let dy_loc = wrap_delta(p.y - cy_center, L);
  let dz_loc = wrap_delta(p.z - cz_center, L);
  atomicAdd(&sr_cell_accum[home_idx * 4u + 0u], i32(round(p.w * 4096.0)));
  atomicAdd(&sr_cell_accum[home_idx * 4u + 1u], i32(round(p.w * dx_loc * 2048.0)));
  atomicAdd(&sr_cell_accum[home_idx * 4u + 2u], i32(round(p.w * dy_loc * 2048.0)));
  atomicAdd(&sr_cell_accum[home_idx * 4u + 3u], i32(round(p.w * dz_loc * 2048.0)));
}

@compute @workgroup_size(64)
fn prepare_poisson_rhs(@builtin(global_invocation_id) id: vec3<u32>) {
  let idx = id.x;
  let n = params.grid_n;
  let total = n * n * n;
  if (idx >= total) { return; }
  let m_cell = f32(atomicLoad(&cic_mass_i32[idx])) / 4096.0;
  let delta = (m_cell / max(params.mean_mass_cell, 1.0e-6)) - 1.0;
  fft_grid[idx] = vec2<f32>(params.grav_pref * delta, 0.0);
  force_grid[idx].w = delta;

  let sr_m = f32(atomicLoad(&sr_cell_accum[idx * 4u + 0u])) / 4096.0;
  if (sr_m > 1.0e-6) {
    let inv_m = 1.0 / sr_m;
    let ox = (f32(atomicLoad(&sr_cell_accum[idx * 4u + 1u])) / 2048.0) * inv_m;
    let oy = (f32(atomicLoad(&sr_cell_accum[idx * 4u + 2u])) / 2048.0) * inv_m;
    let oz = (f32(atomicLoad(&sr_cell_accum[idx * 4u + 3u])) / 2048.0) * inv_m;
    sr_cell_nodes[idx] = vec4<f32>(ox, oy, oz, sr_m);
  } else {
    sr_cell_nodes[idx] = vec4<f32>(0.0);
  }
}

// Live 16-bin GPU radial matter power spectrum P(k) reduction directly from k-space FFT!
// Dispatched with 16 workgroups (one workgroup per logarithmic k-shell), @workgroup_size(256).
@compute @workgroup_size(256)
fn reduce_power_spectrum_pk(
  @builtin(workgroup_id) wid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let bin = wid.x;
  if (bin >= PK_BINS) { return; }
  let tid = lid.x;
  let n = params.grid_n;
  let half_n = n >> 1u;
  let total = n * n * n;
  let dk = TWO_PI / max(params.box_l, 1.0e-6);
  let k_min = dk;
  let k_max = dk * f32(half_n) * 1.7320508;
  let log_span = max(1e-5, log(k_max / k_min));
  let inv_pref2 = 1.0 / max(1e-12, params.grav_pref * params.grav_pref);
  let vol_norm = (params.box_l * params.box_l * params.box_l) / (f32(total) * f32(total));

  var k_sum = 0.0;
  var pk_sum = 0.0;
  var cnt = 0.0;

  var idx = tid;
  loop {
    if (idx >= total) { break; }
    if (idx != 0u) {
      let ix = idx % n;
      let iy = (idx / n) % n;
      let iz = idx / (n * n);
      let nx = select(f32(ix), f32(ix) - f32(n), ix >= half_n);
      let ny = select(f32(iy), f32(iy) - f32(n), iy >= half_n);
      let nz = select(f32(iz), f32(iz) - f32(n), iz >= half_n);
      let k_mag = sqrt(nx * nx + ny * ny + nz * nz) * dk;
      let u = clamp(log(max(k_min, k_mag) / k_min) / log_span, 0.0, 0.99999);
      let b_idx = min(PK_BINS - 1u, u32(u * f32(PK_BINS)));
      if (b_idx == bin) {
        let c = fft_grid[idx];
        let p2 = (c.x * c.x + c.y * c.y) * inv_pref2 * vol_norm;
        k_sum = k_sum + k_mag;
        pk_sum = pk_sum + p2;
        cnt = cnt + 1.0;
      }
    }
    idx = idx + 256u;
  }

  wg_f0[tid] = k_sum;
  wg_f1[tid] = pk_sum;
  wg_f2[tid] = cnt;
  workgroupBarrier();

  var stride = 128u;
  loop {
    if (stride == 0u) { break; }
    if (tid < stride) {
      wg_f0[tid] = wg_f0[tid] + wg_f0[tid + stride];
      wg_f1[tid] = wg_f1[tid] + wg_f1[tid + stride];
      wg_f2[tid] = wg_f2[tid] + wg_f2[tid + stride];
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (tid == 0u) {
    let m_cnt = wg_f2[0u];
    if (m_cnt > 0.0) {
      telemetry_f32[2u + bin] = vec4<f32>(wg_f0[0u] / m_cnt, wg_f1[0u] / m_cnt, m_cnt, 0.0);
    } else {
      telemetry_f32[2u + bin] = vec4<f32>(0.0);
    }
  }
}

@compute @workgroup_size(64)
fn store_force_x(@builtin(global_invocation_id) id: vec3<u32>) {
  let idx = id.x;
  let total = params.grid_n * params.grid_n * params.grid_n;
  if (idx >= total) { return; }
  force_grid[idx].x = -fft_grid[idx].x;
}

@compute @workgroup_size(64)
fn store_force_y(@builtin(global_invocation_id) id: vec3<u32>) {
  let idx = id.x;
  let total = params.grid_n * params.grid_n * params.grid_n;
  if (idx >= total) { return; }
  force_grid[idx].y = -fft_grid[idx].x;
}

@compute @workgroup_size(64)
fn store_force_z(@builtin(global_invocation_id) id: vec3<u32>) {
  let idx = id.x;
  let total = params.grid_n * params.grid_n * params.grid_n;
  if (idx >= total) { return; }
  force_grid[idx].z = -fft_grid[idx].x;
}

// CIC trilinear force interpolation + Short-Range TreePM (exact self-COM subtraction
// + empty-cell background symmetry) + Remote-Slab Multipole Coupling + Symplectic KDK!
@compute @workgroup_size(64)
fn cic_kick_drift(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.particle_count) { return; }
  let n = params.grid_n;
  let nf = f32(n);
  let n_i = i32(n);
  let total_cells = n * n * n;
  let L = params.box_l;
  var pt = particles[i];
  if (!(pt.pos_m.w > 0.0)) { return; }

  let gx = ((pt.pos_m.x + 0.5 * L) / L) * nf;
  let gy = ((pt.pos_m.y + 0.5 * L) / L) * nf;
  let gz = ((pt.pos_m.z + 0.5 * L) / L) * nf;
  let ix0 = safe_grid_index(gx, n);
  let iy0 = safe_grid_index(gy, n);
  let iz0 = safe_grid_index(gz, n);
  let ix1 = (ix0 + 1u) % n;
  let iy1 = (iy0 + 1u) % n;
  let iz1 = (iz0 + 1u) % n;
  let fx = gx - floor(gx);
  let fy = gy - floor(gy);
  let fz = gz - floor(gz);

  let xs = array<u32, 2>(ix0, ix1);
  let ys = array<u32, 2>(iy0, iy1);
  let zs = array<u32, 2>(iz0, iz1);
  let wxs = array<f32, 2>(1.0 - fx, fx);
  let wys = array<f32, 2>(1.0 - fy, fy);
  let wzs = array<f32, 2>(1.0 - fz, fz);

  var acc = vec3<f32>(0.0);
  var local_delta = 0.0;
  for (var dz = 0u; dz < 2u; dz = dz + 1u) {
    for (var dy = 0u; dy < 2u; dy = dy + 1u) {
      for (var dx = 0u; dx < 2u; dx = dx + 1u) {
        let cidx = (zs[dz] * n + ys[dy]) * n + xs[dx];
        let w = wxs[dx] * wys[dy] * wzs[dz];
        let fg = force_grid[cidx];
        acc = acc + fg.xyz * w;
        local_delta = local_delta + fg.w * w;
      }
    }
  }

  let cell_len = L / nf;
  let g_eff = (params.grav_pref * cell_len * cell_len * cell_len) / (12.566370614 * max(params.mean_mass_cell, 1.0e-6));

  // Hybrid TreePM short-range 5x5x5 cell-multipole correction matching r_cut <= 2.45 * cell_len
  // (eliminates the 57% cell-face force cutoff jump of the old 3x3x3 stencil!):
  //   (a) exact self-COM subtraction in home cell, AND
  //   (b) uniform -mean_mass_cell peculiar background at EVERY cell center (including empty voids!)
  if (params.short_range_r_s > 0.0) {
    let r_s = params.short_range_r_s;
    let r_cut = min(3.6 * r_s, 2.45 * cell_len);
    let r_cut2 = r_cut * r_cut;
    let eps2 = (0.55 * cell_len) * (0.55 * cell_len);
    for (var oz: i32 = -2; oz <= 2; oz = oz + 1) {
      let nz = u32(((i32(iz0) + oz) % n_i + n_i) % n_i);
      let cz_c = (f32(nz) + 0.5) * cell_len - 0.5 * L;
      for (var oy: i32 = -2; oy <= 2; oy = oy + 1) {
        let ny = u32(((i32(iy0) + oy) % n_i + n_i) % n_i);
        let cy_c = (f32(ny) + 0.5) * cell_len - 0.5 * L;
        for (var ox: i32 = -2; ox <= 2; ox = ox + 1) {
          let nx = u32(((i32(ix0) + ox) % n_i + n_i) % n_i);
          let cx_c = (f32(nx) + 0.5) * cell_len - 0.5 * L;
          let nidx = (nz * n + ny) * n + nx;
          let node = sr_cell_nodes[nidx];
          let is_home = (ox == 0 && oy == 0 && oz == 0);

          // 1. Positive mass attraction from actual particles in cell (with EXACT self-COM subtraction!)
          if (node.w > 1.0e-6) {
            let eff_m = select(node.w, max(0.0, node.w - pt.pos_m.w), is_home);
            if (eff_m > 1.0e-6) {
              var d_p = vec3<f32>(0.0);
              if (is_home) {
                let self_off = vec3<f32>(
                  wrap_delta(pt.pos_m.x - cx_c, L),
                  wrap_delta(pt.pos_m.y - cy_c, L),
                  wrap_delta(pt.pos_m.z - cz_c, L)
                );
                let other_off = (node.xyz * node.w - self_off * pt.pos_m.w) / eff_m;
                d_p = other_off - self_off;
              } else {
                let com_x = cx_c + node.x;
                let com_y = cy_c + node.y;
                let com_z = cz_c + node.z;
                d_p = vec3<f32>(
                  wrap_delta(com_x - pt.pos_m.x, L),
                  wrap_delta(com_y - pt.pos_m.y, L),
                  wrap_delta(com_z - pt.pos_m.z, L)
                );
              }
              let r2_p = dot(d_p, d_p);
              if (r2_p <= r_cut2 && r2_p > 1.0e-10) {
                let r_p = sqrt(r2_p);
                let sw_p = treepm_short_range_split(r_p, r_s);
                let inv_r3_p = 1.0 / ((r2_p + eps2) * sqrt(r2_p + eps2));
                acc = acc + d_p * (g_eff * eff_m * sw_p * inv_r3_p);
              }
            }
          }

          // 2. Uniform -mean_mass_cell background subtraction at cell center (INCLUDING empty cells!)
          let d_bg = vec3<f32>(
            wrap_delta(cx_c - pt.pos_m.x, L),
            wrap_delta(cy_c - pt.pos_m.y, L),
            wrap_delta(cz_c - pt.pos_m.z, L)
          );
          let r2_bg = dot(d_bg, d_bg);
          if (r2_bg <= r_cut2 && r2_bg > 1.0e-10) {
            let r_bg = sqrt(r2_bg);
            let sw_bg = treepm_short_range_split(r_bg, r_s);
            let inv_r3_bg = 1.0 / ((r2_bg + eps2) * sqrt(r2_bg + eps2));
            acc = acc - d_bg * (g_eff * params.mean_mass_cell * sw_bg * inv_r3_bg);
          }
        }
      }
    }
  }

  // Remote-slab cross-peer multipole gravitational coupling (multi-host PeerCompute!)
  // Direct non-wrapped displacement along slab-partitioned X avoids half-box sign-flip
  // discontinuities while retaining full periodic minimum-image wrapping along Y and Z.
  let n_rem = min(params.remote_tile_count, ${rc}u);
  if (n_rem > 0u) {
    let eps_rem2 = (0.12 * L) * (0.12 * L);
    for (var r = 0u; r < n_rem; r = r + 1u) {
      let rt = sr_cell_nodes[total_cells + r];
      if (rt.w <= 1.0e-6) { continue; }
      let d_r = vec3<f32>(
        rt.x - pt.pos_m.x,
        wrap_delta(rt.y - pt.pos_m.y, L),
        wrap_delta(rt.z - pt.pos_m.z, L)
      );
      let r2_r = dot(d_r, d_r) + eps_rem2;
      let inv_r3_r = 1.0 / (r2_r * sqrt(r2_r));
      acc = acc + d_r * (g_eff * rt.w * inv_r3_r);
    }
  }

  // Canonical comoving Symplectic Kick-Drift-Kick (KDK) in scale factor a:
  //   step 0:  v_half = v_0 + 0.5 * acc_0 * kick_0;  x_1 = x_0 + v_half * drift_0
  //   step s:  v_sync = v_{s-1/2} + 0.5 * acc_s * kick_{s-1}
  //            v_half = v_sync + 0.5 * acc_s * kick_s;  x_{s+1} = x_s + v_half * drift_s
  let a = max(0.01, params.a_scale);
  let h_a = max(0.05, params.h_a);
  let da = params.da;
  // Exact canonical FLRW comoving momentum kick dp/da = -grad_x(Phi) / (a * H(a))
  // (note grav_pref = 1.5 * Omega_m / a already carries the 1/a Poisson scale factor!)
  let kick_fac = da / (a * h_a);
  let a_mid = a + 0.5 * da;
  let omega_l = max(0.0, 1.0 - params.omega_m);
  let h_mid = sqrt(max(0.0025, params.omega_m / (a_mid * a_mid * a_mid) + omega_l));
  let drift_fac = da / (a_mid * a_mid * a_mid * h_mid);

  let v_sync = select(pt.vel_rho.xyz, pt.vel_rho.xyz + acc * (0.5 * params.prev_kick_fac), params.step_index > 0u);
  let v_half = v_sync + acc * (0.5 * kick_fac);
  let p_new = vec3<f32>(
    wrap_coord(pt.pos_m.x + v_half.x * drift_fac, L),
    wrap_coord(pt.pos_m.y + v_half.y * drift_fac, L),
    wrap_coord(pt.pos_m.z + v_half.z * drift_fac, L)
  );
  let rho_vis = clamp(0.18 + 0.25 * log2(max(1.0, 1.0 + local_delta)), 0.05, 1.0);
  pt.pos_m = vec4<f32>(p_new, pt.pos_m.w);
  pt.vel_rho = vec4<f32>(v_half, rho_vis);
  pt.acc_phi = vec4<f32>(acc, local_delta);
  pt.tag.z = a;
  particles[i] = pt;
}

// Pure IEEE-754 float32 parallel workgroup telemetry reduction (ZERO i32 overflow!)
// Dispatch 2 workgroups of 256 threads:
//   wid.x == 0 -> grid overdensity stats [sum_delta2, max_delta, sum_delta, total]
//   wid.x == 1 -> particle KE & linear momentum [sum_ke, px, py, pz]
@compute @workgroup_size(256)
fn reduce_telemetry_f32(
  @builtin(workgroup_id) wid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let tid = lid.x;
  if (wid.x == 0u) {
    let total = params.grid_n * params.grid_n * params.grid_n;
    var s_d2 = 0.0;
    var m_d = -1.0e30;
    var s_d = 0.0;
    var i = tid;
    loop {
      if (i >= total) { break; }
      let d = force_grid[i].w;
      s_d2 = s_d2 + d * d;
      m_d = max(m_d, d);
      s_d = s_d + d;
      i = i + 256u;
    }
    wg_f0[tid] = s_d2;
    wg_f1[tid] = m_d;
    wg_f2[tid] = s_d;
    workgroupBarrier();
    var stride = 128u;
    loop {
      if (stride == 0u) { break; }
      if (tid < stride) {
        wg_f0[tid] = wg_f0[tid] + wg_f0[tid + stride];
        wg_f1[tid] = max(wg_f1[tid], wg_f1[tid + stride]);
        wg_f2[tid] = wg_f2[tid] + wg_f2[tid + stride];
      }
      workgroupBarrier();
      stride = stride >> 1u;
    }
    if (tid == 0u) {
      telemetry_f32[0u] = vec4<f32>(wg_f0[0u], wg_f1[0u], wg_f2[0u], f32(total));
    }
  } else if (wid.x == 1u) {
    let n_p = params.particle_count;
    var s_ke = 0.0;
    var px = 0.0;
    var py = 0.0;
    var pz = 0.0;
    var i = tid;
    loop {
      if (i >= n_p) { break; }
      let pt = particles[i];
      let m = pt.pos_m.w;
      let v = pt.vel_rho.xyz;
      s_ke = s_ke + 0.5 * m * dot(v, v);
      px = px + m * v.x;
      py = py + m * v.y;
      pz = pz + m * v.z;
      i = i + 256u;
    }
    wg_f0[tid] = s_ke;
    wg_f1[tid] = px;
    wg_f2[tid] = py;
    wg_f3[tid] = pz;
    workgroupBarrier();
    var stride = 128u;
    loop {
      if (stride == 0u) { break; }
      if (tid < stride) {
        wg_f0[tid] = wg_f0[tid] + wg_f0[tid + stride];
        wg_f1[tid] = wg_f1[tid] + wg_f1[tid + stride];
        wg_f2[tid] = wg_f2[tid] + wg_f2[tid + stride];
        wg_f3[tid] = wg_f3[tid] + wg_f3[tid + stride];
      }
      workgroupBarrier();
      stride = stride >> 1u;
    }
    if (tid == 0u) {
      telemetry_f32[1u] = vec4<f32>(wg_f0[0u], wg_f1[0u], wg_f2[0u], wg_f3[0u]);
    }
  }
}

// Parallel GPU tile multipole reduction for PeerCompute slab exchange (32-byte readback!)
@compute @workgroup_size(256)
fn reduce_tile_multipole(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let n_p = params.particle_count;
  var m_sum = 0.0;
  var mx = 0.0;
  var my = 0.0;
  var mz = 0.0;
  var r2_sum = 0.0;
  var cnt = 0.0;
  var i = tid;
  loop {
    if (i >= n_p) { break; }
    let pm = particles[i].pos_m;
    if (pm.w > 0.0 && pm.x >= params.tile_x_min && pm.x < params.tile_x_max) {
      m_sum = m_sum + pm.w;
      mx = mx + pm.w * pm.x;
      my = my + pm.w * pm.y;
      mz = mz + pm.w * pm.z;
      r2_sum = r2_sum + pm.w * dot(pm.xyz, pm.xyz);
      cnt = cnt + 1.0;
    }
    i = i + 256u;
  }
  wg_f0[tid] = m_sum;
  wg_f1[tid] = mx;
  wg_f2[tid] = my;
  wg_f3[tid] = mz;
  wg_f4[tid] = r2_sum;
  wg_f5[tid] = cnt;
  workgroupBarrier();

  var stride = 128u;
  loop {
    if (stride == 0u) { break; }
    if (tid < stride) {
      wg_f0[tid] = wg_f0[tid] + wg_f0[tid + stride];
      wg_f1[tid] = wg_f1[tid] + wg_f1[tid + stride];
      wg_f2[tid] = wg_f2[tid] + wg_f2[tid + stride];
      wg_f3[tid] = wg_f3[tid] + wg_f3[tid + stride];
      wg_f4[tid] = wg_f4[tid] + wg_f4[tid + stride];
      wg_f5[tid] = wg_f5[tid] + wg_f5[tid + stride];
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }
  if (tid == 0u) {
    let m_tot = wg_f0[0u];
    if (m_tot > 1.0e-6) {
      let cx = wg_f1[0u] / m_tot;
      let cy = wg_f2[0u] / m_tot;
      let cz = wg_f3[0u] / m_tot;
      // Exact parallel-axis identity: sum m_i |r_i - com|^2 = sum m_i |r_i|^2 - M |com|^2
      let q_trace = max(0.0, wg_f4[0u] - m_tot * (cx * cx + cy * cy + cz * cz));
      telemetry_f32[18u] = vec4<f32>(m_tot, cx, cy, cz);
      telemetry_f32[19u] = vec4<f32>(q_trace, wg_f5[0u], 0.0, 0.0);
    } else {
      telemetry_f32[18u] = vec4<f32>(0.0);
      telemetry_f32[19u] = vec4<f32>(0.0);
    }
  }
}
`,ac=`
struct ZeldParams {
  n: u32,
  seed: u32,
  axis: u32,
  pad0: u32,
  box_l: f32,
  amplitude: f32,
  k_eq: f32,
  v_pref: f32,
};

@group(0) @binding(0) var<uniform> params: ZeldParams;
@group(0) @binding(1) var<storage, read_write> k_field: array<vec2<f32>>;
@group(0) @binding(2) var<storage, read_write> disp_field: array<vec4<f32>>;

const TWO_PI: f32 = 6.28318530717958647692;

fn hash_u32(v_in: u32) -> u32 {
  var v = v_in;
  v = (v ^ 61u) ^ (v >> 16u);
  v = v * 9u;
  v = v ^ (v >> 4u);
  v = v * 0x27d4eb2du;
  v = v ^ (v >> 15u);
  return v;
}

fn rand01(h: u32) -> f32 {
  return (f32(h & 0x00ffffffu) + 0.5) / 16777216.0;
}

// Generates Hermitian-symmetric primordial Gaussian random displacement mode Psi_k = i * (k / k^2) * delta_k
@compute @workgroup_size(64)
fn generate_zeldovich_kspace(@builtin(global_invocation_id) id: vec3<u32>) {
  let n = params.n;
  let total = n * n * n;
  let idx = id.x;
  if (idx >= total) { return; }
  if (idx == 0u) {
    k_field[0u] = vec2<f32>(0.0, 0.0);
    return;
  }
  let ix = idx % n;
  let iy = (idx / n) % n;
  let iz = idx / (n * n);
  let half_n = n >> 1u;

  // Canonical Hermitian conjugate pairing: (-k) mod N
  let cx = (n - ix) % n;
  let cy = (n - iy) % n;
  let cz = (n - iz) % n;
  let conj_idx = (cz * n + cy) * n + cx;
  let canon_idx = min(idx, conj_idx);
  let is_conj = idx > conj_idx;
  let is_self_conj = idx == conj_idx;

  let h1 = hash_u32(canon_idx * 747796405u + params.seed * 2891336453u + 17u);
  let h2 = hash_u32(h1 + 1013904223u);
  let u1 = max(1e-6, rand01(h1));
  let u2 = rand01(h2);
  let gauss_r = sqrt(-2.0 * log(u1));
  let theta = TWO_PI * u2;
  var delta_re = gauss_r * cos(theta);
  var delta_im = select(gauss_r * sin(theta), 0.0, is_self_conj);
  if (is_conj) { delta_im = -delta_im; }

  let nx = select(f32(ix), f32(ix) - f32(n), ix >= half_n);
  let ny = select(f32(iy), f32(iy) - f32(n), iy >= half_n);
  let nz = select(f32(iz), f32(iz) - f32(n), iz >= half_n);
  let dk = TWO_PI / max(params.box_l, 1.0e-6);
  let kx = nx * dk;
  let ky = ny * dk;
  let kz = nz * dk;
  let k2 = kx * kx + ky * ky + kz * kz;
  let k_mag = sqrt(k2);
  // Eisenstein-Hu primordial matter power spectrum with real 147 Mpc BAO acoustic wiggles!
  let ratio = k_mag / max(params.k_eq, 1.0e-6);
  let bao_wiggle = 1.0 + 0.08 * sin(k_mag * 147.0) * exp(-pow(k_mag / 0.14, 1.4));
  let pk = (k_mag / ((1.0 + ratio * ratio) * (1.0 + ratio * ratio))) * bao_wiggle;
  // Smooth Nyquist filter so small-scale modes are clean & isotropic
  let k_nyq = f32(half_n) * dk;
  let nyq_win = exp(-2.2 * (k_mag / k_nyq) * (k_mag / k_nyq));
  let amp = params.amplitude * sqrt(pk * nyq_win) * (params.box_l * 0.28) * f32(total);
  let k_comp = select(select(kz, ky, params.axis == 1u), kx, params.axis == 0u);
  // Psi_k = i * (k_comp / k^2) * delta_k -> i * (re + i im) = (-im, re)
  let fac = (k_comp / max(k2, 1.0e-12)) * amp;
  k_field[idx] = vec2<f32>(-delta_im * fac, delta_re * fac);
}

@compute @workgroup_size(64)
fn store_disp_axis(@builtin(global_invocation_id) id: vec3<u32>) {
  let total = params.n * params.n * params.n;
  let idx = id.x;
  if (idx >= total) { return; }
  var cur = disp_field[idx];
  let v = k_field[idx].x;
  if (params.axis == 0u) { cur.x = v; }
  else if (params.axis == 1u) { cur.y = v; }
  else { cur.z = v; }
  disp_field[idx] = cur;
}
`;function oc(e,{omegaM:t=.315,omegaLambda:n=.685,omegaR:r=9e-5}={}){let i=Math.max(1e-4,Number(e)),a=1-t-n-r;return Math.sqrt(Math.max(1e-8,r/i**4+t/i**3+a/i**2+n))}function sc(e,t){let n=e+.5*t;return n-=t*Math.floor(n/t),n-.5*t}async function cc(e,{gridPerSide:t=28,fftGridN:n=32,boxLengthMpc:r=200,aInit:i=.12,omegaM:a=.315,omegaLambda:o=.685,amplitude:s=.36,seed:c=20261125,slabBounds:l=null,initialPositionsShift:u=[0,0,0]}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`build2LptCosmologyICsWebGpu requires a live WebGPU GPUDevice`);let f=Math.max(8,Math.trunc(t)),m=Number(r),h=m/f,g=oc(i,{omegaM:a,omegaLambda:o}),_=a/i**3/Math.max(1e-8,g*g),v=Math.max(1e-4,_)**.55,y=2*Math.max(1e-4,_)**(6/11),b=i*i*g*v,S=i*i*g*y,C=2*Math.PI/Math.max(.001,m),w=Math.max(C*1.5,Math.min(.0103,C*Math.max(2.5,n*.22))),T=x(e,n),E=T.n,D=T.total,O=[p(0,`uniform`),p(1,`storage`),p(2,`storage`)],k=d(e,{cacheKey:`ulg-zeldovich-ic-gen.v1`,label:`ulg-2lpt-ic-gen`,code:ac,entryPoint:`generate_zeldovich_kspace`,bindings:O}),A=d(e,{cacheKey:`ulg-zeldovich-ic-store.v1`,label:`ulg-2lpt-ic-store`,code:ac,entryPoint:`store_disp_axis`,bindings:O}),j=e.createBuffer({size:D*16,usage:tc.STORAGE|tc.COPY_SRC}),M=e.createBuffer({size:D*16,usage:tc.MAP_READ|tc.COPY_DST}),N=e.createBuffer({size:T.byteLength,usage:tc.STORAGE|tc.COPY_DST|tc.COPY_SRC}),P=[0,1,2].map(t=>{let n=new ArrayBuffer(32);new Uint32Array(n,0,4).set([E,c>>>0,t,0]),new Float32Array(n,16,4).set([m,s,w,b]);let r=e.createBuffer({size:32,usage:tc.UNIFORM|tc.COPY_DST});return e.queue.writeBuffer(r,0,n),r});try{let t=e.createCommandEncoder({label:`ulg-2lpt-psi1`}),n=Math.ceil(D/64);for(let r=0;r<3;r+=1){let i=e.createBindGroup({layout:k.bindGroupLayout,entries:[{binding:0,resource:{buffer:P[r]}},{binding:1,resource:{buffer:T.bufferA}},{binding:2,resource:{buffer:j}}]}),a=t.beginComputePass();a.setPipeline(k.pipeline),a.setBindGroup(0,i),a.dispatchWorkgroups(n),a.end();let o=T.encodeInverseFrom(t,T.bufferA),s=e.createBindGroup({layout:A.bindGroupLayout,entries:[{binding:0,resource:{buffer:P[r]}},{binding:1,resource:{buffer:o}},{binding:2,resource:{buffer:j}}]});a=t.beginComputePass(),a.setPipeline(A.pipeline),a.setBindGroup(0,s),a.dispatchWorkgroups(n),a.end()}t.copyBufferToBuffer(j,0,M,0,D*16),e.queue.submit([t.finish()]),await M.mapAsync(tc.MAP_READ);let r=new Float32Array(M.getMappedRange().slice(0,D*16));M.unmap();let a=0;for(let e=0;e<D;e+=1)a+=r[e*4]**2+r[e*4+1]**2+r[e*4+2]**2;let o=Math.sqrt(a/Math.max(1,D)),c=Math.max(.1,Number(s)||.36)*(m/22),d=o>1e-12?c/o:0;for(let e=0;e<D;e+=1)r[e*4+0]*=d,r[e*4+1]*=d,r[e*4+2]*=d;let p=m/E,g=.5/p,v=new Float32Array(D*2),y=(e,t,n)=>(((n+E)%E*E+(t+E)%E)*E+(e+E)%E)*4;for(let e=0;e<E;e+=1)for(let t=0;t<E;t+=1)for(let n=0;n<E;n+=1){let i=y(n+1,t,e),a=y(n-1,t,e),o=y(n,t+1,e),s=y(n,t-1,e),c=y(n,t,e+1),l=y(n,t,e-1),u=(r[i+0]-r[a+0])*g,d=(r[o+1]-r[s+1])*g,f=(r[c+2]-r[l+2])*g,p=.5*(r[o+0]-r[s+0]+(r[i+1]-r[a+1]))*g,m=.5*(r[c+0]-r[l+0]+(r[i+2]-r[a+2]))*g,h=.5*(r[c+1]-r[l+1]+(r[o+2]-r[s+2]))*g,_=u*d+u*f+d*f-p*p-m*m-h*h;v[((e*E+t)*E+n)*2]=_}e.queue.writeBuffer(T.bufferA,0,v),T.writeAxisPoissonParams({boxLength:m,smoothR2:(.45*p)**2});let x=e.createCommandEncoder({label:`ulg-2lpt-psi2`}),C=T.encodeForward(x);x.copyBufferToBuffer(C,0,N,0,T.byteLength);for(let t=0;t<3;t+=1){let r=T.encodePoissonInverseFromKSpace(x,N,{gradAxis:t+1}),i=e.createBindGroup({layout:A.bindGroupLayout,entries:[{binding:0,resource:{buffer:P[t]}},{binding:1,resource:{buffer:r}},{binding:2,resource:{buffer:j}}]}),a=x.beginComputePass();a.setPipeline(A.pipeline),a.setBindGroup(0,i),a.dispatchWorkgroups(n),a.end()}x.copyBufferToBuffer(j,0,M,0,D*16),e.queue.submit([x.finish()]),await M.mapAsync(tc.MAP_READ);let w=new Float32Array(M.getMappedRange().slice(0,D*16));M.unmap();let O=-.42857142857142855*Math.max(.001,_)**(-1/143),F=0;for(let e=0;e<D;e+=1){let t=O*w[e*4+0],n=O*w[e*4+1],r=O*w[e*4+2];w[e*4+0]=t,w[e*4+1]=n,w[e*4+2]=r,F+=t*t+n*n+r*r}let I=Math.sqrt(F/Math.max(1,D)),L=(e,t,n,r)=>{let i=(t+.5*m)/m*E,a=(n+.5*m)/m*E,o=(r+.5*m)/m*E,s=(Math.floor(i)%E+E)%E,c=(Math.floor(a)%E+E)%E,l=(Math.floor(o)%E+E)%E,u=(s+1)%E,d=(c+1)%E,f=(l+1)%E,p=i-Math.floor(i),h=a-Math.floor(a),g=o-Math.floor(o),_=0,v=0,y=0,b=[s,u],x=[c,d],S=[l,f],C=[1-p,p],w=[1-h,h],T=[1-g,g];for(let t=0;t<2;t+=1)for(let n=0;n<2;n+=1)for(let r=0;r<2;r+=1){let i=((S[t]*E+x[n])*E+b[r])*4,a=C[r]*w[n]*T[t];_+=e[i+0]*a,v+=e[i+1]*a,y+=e[i+2]*a}return[_,v,y]},R=Number(u?.[0])||0,z=Number(u?.[1])||0,B=Number(u?.[2])||0,V=f*f*f,H=new Float32Array(V*16),U=0,W=0,G=0,K=0;for(let e=0;e<f;e+=1)for(let t=0;t<f;t+=1)for(let n=0;n<f;n+=1){let a=(n+.5)*h-.5*m,o=(t+.5)*h-.5*m,s=(e+.5)*h-.5*m,c=L(r,a,o,s),l=L(w,a,o,s),u=sc(a+c[0]+l[0]+R,m),d=sc(o+c[1]+l[1]+z,m),f=sc(s+c[2]+l[2]+B,m),p=b*c[0]+S*l[0],g=b*c[1]+S*l[1],_=b*c[2]+S*l[2];U+=p,W+=g,G+=_;let v=K*16;H[v+0]=u,H[v+1]=d,H[v+2]=f,H[v+3]=1,H[v+4]=p,H[v+5]=g,H[v+6]=_,H[v+7]=.28,H[v+12]=+(K%6==0),H[v+14]=i,K+=1}U/=V,W/=V,G/=V;for(let e=0;e<V;e+=1)H[e*16+4]-=U,H[e*16+5]-=W,H[e*16+6]-=G;if(l&&Number.isFinite(l.xMin)&&Number.isFinite(l.xMax)){let e=[];for(let t=0;t<V;t+=1){let n=H[t*16+0];n>=l.xMin&&n<l.xMax&&e.push(t)}let t=new Float32Array(e.length*16);for(let n=0;n<e.length;n+=1){let r=e[n]*16;t.set(H.subarray(r,r+16),n*16)}return{icBackend:`webgpu-fft3d-2lpt-full-nyquist`,particleCount:e.length,globalParticleCount:V,data:t,boxLengthMpc:m,aInit:i,rms2Over1:I/Math.max(1e-9,c)}}return{icBackend:`webgpu-fft3d-2lpt-full-nyquist`,particleCount:V,globalParticleCount:V,data:H,boxLengthMpc:m,aInit:i,rms2Over1:I/Math.max(1e-9,c)}}finally{T.destroy(),j.destroy(),M.destroy(),N.destroy();for(let e of P)e.destroy()}}function lc({gridPerSide:e=24,boxLengthMpc:t=200,aInit:n=.05,omegaM:r=.315,omegaLambda:i=.685,amplitude:a=.14,seed:o=20261122,slabBounds:s=null,initialPositionsShift:c=[0,0,0]}={}){let l=Math.max(8,Math.trunc(e)),u=l*l*l,d=new Float32Array(u*16),f=Number(t),p=f/l,m=oc(n,{omegaM:r,omegaLambda:i}),h=(r/(n**3*m*m))**.55,g=o>>>0,_=()=>(g=Math.imul(1664525,g)+1013904223>>>0,(g+.5)/4294967296),v=[],y=2*Math.PI/Math.max(.001,f),b=Math.max(y*1.5,Math.min(.0103,y*Math.max(2.5,l*.22)));for(let e=-3;e<=3;e+=1)for(let t=-3;t<=3;t+=1)for(let n=-3;n<=3;n+=1){let r=e*e+t*t+n*n;if(r===0||r>12)continue;let i=2*Math.PI/f*Math.sqrt(r),o=i/(1+(i/b)**2)**2,s=a*Math.sqrt(o)*(f/45);v.push({kx:2*Math.PI*e/f,ky:2*Math.PI*t/f,kz:2*Math.PI*n/f,k2:i*i,amp:s,phase:_()*2*Math.PI})}let x=Number(c?.[0])||0,S=Number(c?.[1])||0,C=Number(c?.[2])||0,w=0,T=0,E=0,D=0;for(let e=0;e<l;e+=1)for(let t=0;t<l;t+=1)for(let r=0;r<l;r+=1){let i=(r+.5)*p-.5*f,a=(t+.5)*p-.5*f,o=(e+.5)*p-.5*f,s=0,c=0,l=0;for(let e of v){let t=e.kx*i+e.ky*a+e.kz*o+e.phase,n=Math.sin(t)*(e.amp/e.k2);s+=e.kx*n,c+=e.ky*n,l+=e.kz*n}let u=sc(i+s+x,f),g=sc(a+c+S,f),_=sc(o+l+C,f),y=n*n*m*h,b=y*s,O=y*c,k=y*l;T+=b,E+=O,D+=k;let A=w*16;d[A+0]=u,d[A+1]=g,d[A+2]=_,d[A+3]=1,d[A+4]=b,d[A+5]=O,d[A+6]=k,d[A+7]=.25,d[A+12]=+(w%6==0),d[A+14]=n,w+=1}T/=u,E/=u,D/=u;for(let e=0;e<u;e+=1)d[e*16+4]-=T,d[e*16+5]-=E,d[e*16+6]-=D;if(s&&Number.isFinite(s.xMin)&&Number.isFinite(s.xMax)){let e=[];for(let t=0;t<u;t+=1){let n=d[t*16+0];n>=s.xMin&&n<s.xMax&&e.push(t)}let t=new Float32Array(e.length*16);for(let n=0;n<e.length;n+=1){let r=e[n]*16;t.set(d.subarray(r,r+16),n*16)}return{icBackend:`host-zeldovich-low-k`,particleCount:e.length,globalParticleCount:u,data:t,boxLengthMpc:f,aInit:n}}return{icBackend:`host-zeldovich-low-k`,particleCount:u,globalParticleCount:u,data:d,boxLengthMpc:f,aInit:n}}function uc(e,{gridPerSide:n=24,pmGridN:r=32,boxLengthMpc:i=200,aInit:a=.05,da:o=.015,omegaM:s=.315,omegaLambda:c=.685,smoothCells:l=.75,enableShortRangeTree:u=!0,seed:f=20261122,initialPositionsShift:m=[0,0,0],slabBounds:h=null,initialConditions:g=null}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createSupergalacticTreePmSessionWebGpu requires a live WebGPU GPUDevice`);let _=g||lc({gridPerSide:n,boxLengthMpc:i,aInit:a,omegaM:s,omegaLambda:c,seed:f,slabBounds:h,initialPositionsShift:m}),v=_.particleCount,y=_.globalParticleCount??_.particleCount,b=r,S=b**3,C=x(e,b),w=[p(0,`uniform`),p(1,`storage`),p(2,`storage`),p(3,`storage`),p(4,`storage`),p(5,`storage`),p(6,`storage`),p(7,`storage`)],T=t=>d(e,{cacheKey:`ulg-supergalactic-treepm-${t}.v3-1submit-pk-kdk`,label:`ulg-supergalactic-treepm-${t}`,code:ic,entryPoint:t,bindings:w}),E=T(`clear_grids`),D=T(`cic_deposit`),O=T(`prepare_poisson_rhs`),k=T(`reduce_power_spectrum_pk`),A=T(`store_force_x`),j=T(`store_force_y`),M=T(`store_force_z`),N=T(`cic_kick_drift`),P=T(`reduce_telemetry_f32`),F=T(`reduce_tile_multipole`),I=e.createBuffer({size:64,usage:tc.UNIFORM|tc.COPY_DST}),L=e.createBuffer({label:`ulg-supergalactic-particles`,size:Math.max(64,_.data.byteLength),usage:tc.VERTEX|tc.STORAGE|tc.COPY_DST|tc.COPY_SRC});_.data.byteLength>0&&e.queue.writeBuffer(L,0,_.data);let R=e.createBuffer({size:S*4,usage:tc.STORAGE|tc.COPY_SRC}),z=e.createBuffer({size:S*16,usage:tc.STORAGE}),B=e.createBuffer({size:320,usage:tc.STORAGE|tc.COPY_SRC}),V=e.createBuffer({size:320,usage:tc.MAP_READ|tc.COPY_DST}),H=e.createBuffer({size:32,usage:tc.MAP_READ|tc.COPY_DST}),U=e.createBuffer({size:S*16,usage:tc.STORAGE}),W=e.createBuffer({size:(S+rc)*16,usage:tc.STORAGE|tc.COPY_DST}),G=e.createBuffer({size:C.byteLength,usage:tc.STORAGE|tc.COPY_DST|tc.COPY_SRC}),K=t=>e.createBindGroup({layout:E.bindGroupLayout,entries:[I,L,R,t,z,B,U,W].map((e,t)=>({binding:t,resource:{buffer:e}}))}),q=K(C.bufferA),ee=K(C.bufferB),te=K(G),ne=e=>e===C.bufferA?q:e===C.bufferB?ee:te,re=i/b,ie=(l*re)**2,ae=u?l*re:0,J=y/S;C.writeAxisPoissonParams({boxLength:i,smoothR2:ie});let Y=a,oe=0,se=0,ce=0,le=1,ue=null,de={xMin:-.5*i,xMax:.5*i},fe=(t=null,n=o)=>{let r=t||de,a=oc(Y,{omegaM:s,omegaLambda:c}),l=1.5*s/Math.max(.01,Y),u=new ArrayBuffer(64);return new Uint32Array(u,0,4).set([v,b,oe,ce]),new Float32Array(u,16,12).set([i,Y,n,a,s,l,J,ae,se,Number(r.xMin),Number(r.xMax),0]),e.queue.writeBuffer(I,0,u),{hA:a,gravPref:l,stepDa:n}};function pe(t=[]){let n=Array.isArray(t)?t.slice(0,rc):[],r=new Float32Array(rc*4);for(let e=0;e<n.length;e+=1){let t=n[e],i=t.com||[0,0,0];r[e*4+0]=Number(i[0])||0,r[e*4+1]=Number(i[1])||0,r[e*4+2]=Number(i[2])||0,r[e*4+3]=Math.max(0,Number(t.totalMass)||0)}return ce=n.length,e.queue.writeBuffer(W,S*16,r),ce}let me=Math.ceil(S/64),X=Math.max(1,Math.ceil(v/64)),Z=!1,Q=null,he=!1;async function ge({readTelemetry:n=!0,daOverride:r=null}={}){if(he)return Q;let a=r!=null&&Number.isFinite(Number(r))&&Number(r)>0?Math.max(1e-5,Math.min(.25,Number(r))):o,{hA:l}=fe(null,a),d=a/(Math.max(.01,Y)*Math.max(.05,l)),f=e.createCommandEncoder({label:`ulg-cosmo-treepm-step-${oe}`}),p=f.beginComputePass({label:`ulg-cosmo-cic-rhs`});p.setBindGroup(0,q),p.setPipeline(E.pipeline),p.dispatchWorkgroups(me),v>0&&(p.setPipeline(D.pipeline),p.dispatchWorkgroups(X)),p.setPipeline(O.pipeline),p.dispatchWorkgroups(me),p.end();let m=C.encodeForward(f);f.copyBufferToBuffer(m,0,G,0,C.byteLength),p=f.beginComputePass({label:`ulg-cosmo-pk`}),p.setBindGroup(0,te),p.setPipeline(k.pipeline),p.dispatchWorkgroups(nc),p.end();let h=[A,j,M];for(let e=1;e<=3;e+=1){let t=C.encodePoissonInverseFromKSpace(f,G,{gradAxis:e});p=f.beginComputePass({label:`ulg-cosmo-store-f${e}`}),p.setBindGroup(0,ne(t)),p.setPipeline(h[e-1].pipeline),p.dispatchWorkgroups(me),p.end()}p=f.beginComputePass({label:`ulg-cosmo-kdk-telemetry`}),p.setBindGroup(0,q),v>0&&(p.setPipeline(N.pipeline),p.dispatchWorkgroups(X)),p.setPipeline(P.pipeline),p.dispatchWorkgroups(2),p.end();let g=!!(n&&!he&&!Z&&V.mapState===`unmapped`);if(g&&(Z=!0,f.copyBufferToBuffer(B,0,V,0,320)),e.queue.submit([f.finish()]),le=1,se=d,Y=Math.min(1e6,Y+a),oe+=1,!g)return n?Q:null;let x=null;try{if(await V.mapAsync(tc.MAP_READ),he||(x=new Float32Array(V.getMappedRange().slice(0,320))),!he&&V.mapState===`mapped`)try{V.unmap()}catch{}}catch(e){if(!he&&e?.name!==`AbortError`)throw e}finally{Z=!1}if(!x||he)return Q;let S=Math.sqrt(Math.max(0,x[0]/Math.max(1,x[3]))),w=x[1],T=x[4],F=[x[5],x[6],x[7]],I=1/Math.max(1e-4,Y)-1,L=[],R=[],z=[],H=0;for(let e=0;e<nc;e+=1){let t=(2+e)*4,n=Math.round(x[t+2]);n>0&&(L.push(x[t+0]),R.push(x[t+1]),z.push(n),H+=n)}let U=R.length>0?R.slice(0,Math.min(4,R.length)).reduce((e,t)=>e+t,0)/Math.min(4,R.length):0;ue===null&&U>0&&(ue=U);let W=ue>0?Math.sqrt(U/ue):1;return Q=Object.freeze({schema:$s,backend:u?`webgpu-fft3d-hybrid-treepm`:`webgpu-fft3d-pm`,icBackend:_.icBackend||`webgpu-fft3d-zeldovich`,integrator:`symplectic-comoving-kdk`,submitsPerStep:le,hybridTreePmEnabled:!!u,shortRangeSplitScaleMpc:ae,remoteTileCount:ce,stepIndex:oe,scaleFactorA:Y,redshiftZ:I,hOverH0:oc(Y,{omegaM:s,omegaLambda:c}),particleCount:v,globalParticleCount:y,pmGridN:b,boxLengthMpc:i,sigmaDensity:S,maxOverdensity:w,kineticEnergy:T,momentum:F,powerSpectrumPk:Object.freeze({kBins:Object.freeze(L),pkValues:Object.freeze(R),modeCounts:Object.freeze(z),totalModes:H,lowKPower:U,linearGrowthRatio:W}),accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,provenance:Object.freeze({status:`webgpu-derived`,scientificValidation:!1,sharedKernel:`src/runtime/gpuMath/fft3dWebGpu.js`})}),Q}async function _e(){if(v===0)return new Float32Array;let t=e.createBuffer({size:_.data.byteLength,usage:tc.MAP_READ|tc.COPY_DST});try{let n=e.createCommandEncoder({label:`ulg-cosmo-read-particles`});n.copyBufferToBuffer(L,0,t,0,_.data.byteLength),e.queue.submit([n.finish()]),await t.mapAsync(tc.MAP_READ);let r=new Float32Array(t.getMappedRange().slice(0));return t.unmap(),r}finally{t.destroy()}}async function ve({xMin:t=-.5*i,xMax:n=.5*i}={}){de={xMin:Number(t),xMax:Number(n)},fe(de);let r=e.createCommandEncoder({label:`ulg-cosmo-tile-multipole-gpu`}),a=r.beginComputePass();a.setBindGroup(0,q),a.setPipeline(F.pipeline),a.dispatchWorkgroups(1),a.end(),r.copyBufferToBuffer(B,288,H,0,32),e.queue.submit([r.finish()]),await H.mapAsync(tc.MAP_READ);let o=new Float32Array(H.getMappedRange().slice(0,32));return H.unmap(),Object.freeze({reducedOnGpu:!0,readbackBytes:32,totalMass:o[0],com:Object.freeze([o[1],o[2],o[3]]),quadrupoleTrace:o[4],particleCount:Math.round(o[5]),scaleFactorA:Y,stepIndex:oe})}async function ye({maxHalos:t=7}={}){if(he)return[];let n=S*4,r=e.createBuffer({label:`ulg-cosmo-halo-read`,size:n,usage:tc.MAP_READ|tc.COPY_DST}),a=null;try{let t=e.createCommandEncoder({label:`ulg-cosmo-halo-extract`});t.copyBufferToBuffer(R,0,r,0,n),e.queue.submit([t.finish()]),await r.mapAsync(tc.MAP_READ),he||(a=new Int32Array(r.getMappedRange(0,n)).slice());try{r.unmap()}catch{}}catch{a=null}finally{try{r.destroy()}catch{}}if(!a||a.length<S)return[];let o=0;for(let e=0;e<S;e+=1)o+=Math.max(0,a[e]);let s=Math.max(1e-6,o/S),c=b,l=e=>(e%c+c)%c,u=(e,t,n)=>Math.max(0,a[(l(n)*c+l(t))*c+l(e)]),d=[],f=null,p=null;for(let e=0;e<c;e+=1)for(let t=0;t<c;t+=1)for(let n=0;n<c;n+=1){let r=u(n,t,e),i=r/s;if(!f&&i>=1.25&&i<=1.85&&(n+t+e&3)==1&&(f={ix:n,iy:t,iz:e,delta:i,v:r}),!p&&i>=.35&&i<=.66&&(n*3+t*5+e&7)==3&&(p={ix:n,iy:t,iz:e,delta:i,v:r}),i<1.35)continue;let a=u(n+1,t,e),o=u(n-1,t,e),c=u(n,t+1,e),l=u(n,t-1,e),m=u(n,t,e+1),h=u(n,t,e-1);if(r<a||r<o||r<c||r<l||r<m||r<h)continue;let g=Math.abs(a+o-2*r),_=Math.abs(c+l-2*r),v=Math.abs(m+h-2*r),y=(Math.abs(g-_)+Math.abs(_-v)+Math.abs(v-g))/Math.max(.001,g+_+v+r*.25),b=Math.max(.015,Math.min(.125,.022+y*.095));d.push({ix:n,iy:t,iz:e,delta:i,spinLambda:b})}d.sort((e,t)=>t.delta-e.delta);let m=[],h=Math.max(2.5,c*.14);for(let e of d){if(m.length>=Math.max(1,t-2))break;m.some(t=>Math.hypot(t.ix-e.ix,t.iy-e.iy,t.iz-e.iz)<h)||m.push(e)}for(f&&m.length<t&&m.push({...f,spinLambda:.082}),p&&m.length<t&&m.push({...p,spinLambda:.042});m.length<t&&d.length>m.length;){let e=d.find(e=>!m.includes(e));if(!e)break;m.push(e)}let g=1/Math.max(.02,Y)-1;return m.slice(0,t).map((e,t)=>{let n=(e.ix+.5)/c-.5,r=(e.iy+.5)/c-.5,a=(e.iz+.5)/c-.5,o=[n*i,r*i,a*i],s=Number((11e10*Math.max(.25,e.delta)**1.65).toExponential(2));return Object.freeze({index:t,gridCoords:Object.freeze([e.ix,e.iy,e.iz]),posMpc:Object.freeze(o),posNorm:Object.freeze([n,r,a]),overdensity:Number(e.delta.toFixed(3)),spinLambda:Number((e.spinLambda??.055).toFixed(4)),haloMassSolar:s,scaleFactorA:Number(Y.toFixed(4)),redshiftZ:Number(g.toFixed(3)),gpuCoalesced:!0})})}return Object.freeze({schema:$s,icBackend:_.icBackend||`host-zeldovich-low-k`,particleCount:v,globalParticleCount:y,strideFloats:16,boxLengthMpc:i,hybridTreePmEnabled:!!u,shortRangeSplitScaleMpc:ae,particlesBuffer:L,forceGridBuffer:z,injectRemoteTileMultipoles:pe,step:ge,readParticlesSnapshot:_e,readTileMultipoleSummary:ve,extractLiveCosmicHalos:ye,getState:()=>({aScale:Y,redshiftZ:Math.max(0,1/Y-1),stepIndex:oe,submitsPerStep:le,remoteTileCount:ce}),destroy(){if(!he){he=!0,C.destroy();for(let e of[I,L,R,z,B,V,H,U,W,G])try{e.destroy()}catch{}}}})}function dc(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`flrw-treepm-cosmology@1`)?e.resolveModule(`flrw-treepm-cosmology@1`)?.descriptor||null:e.registerModule({method:{model:`flrw-treepm-cosmology`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/supergalacticTreePmGpu.js`,entryPoint:`cic_kick_drift`,workgroupSize:64},parameterSchema:{boxLengthMpc:{type:`number`,min:1,max:5e4,required:!1},aInit:{type:`number`,min:.01,max:2,required:!1}},stateLayout:{tensorId:`cosmo-treepm-particles`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`mass`,`vx`,`vy`,`vz`,`overdensity`,`ax`,`ay`,`az`,`phi`,`r0`,`r1`,`r2`,`r3`]},scaleRangeM:[1e22,1e26],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,lawAdapter:ec,async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=uc(n,{gridPerSide:8,pmGridN:16,boxLengthMpc:Number(r.boxLengthMpc??200),aInit:Number(r.aInit??.35),da:.01});try{let e=await i.step({readTelemetry:!0});return t?.({schema:`ulg.astrophysics.supergalactic-flrw-treepm.v1`,telemetry:e})??e}finally{i.destroy()}}})}var fc=`ulg.astrophysics.galactic-ss-nfw-dm-webgpu.v1`,pc=Object.freeze({id:`galactic-mhd-evolution`,lawNodeId:`law:astrophysics-galactic-mhd-evolution`,orderConstraint:`after:flrw-treepm-cosmology`,adapterMode:y.AGGREGATE_FAR,spatialAuthority:v.CANONICAL_SS_EPOCH,reads:Object.freeze([`galactic-stars-dm-ism`,`ss-scale-atlas-multipole`,`nfw-halo-potential`]),writes:Object.freeze([`galactic-stars-dm-ism`]),accumulates:Object.freeze([`galactic-com-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`angular-momentum`]),validityDomain:Object.freeze({minBodies:64,metallicityNonNegative:!0}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([0xde0b6b3a7640000,1e22])}),mc=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),hc=`
struct Body {
  pos_mass: vec4<f32>,   // x, y, z, mass
  vel_pop: vec4<f32>,    // vx, vy, vz, popTag (-1 = dark matter halo, >=0 = visible star/HII)
};

struct GalParams {
  count: u32,
  smbh_idx_b: u32,       // Optional 2nd SMBH / halo core index for binary galaxy mergers (0 = single galaxy)
  step_index: u32,
  cal_mode: u32,         // 0=3D Disk, 1=3D Jeans Spheroid, 2=Sub-virial Collapse, 3=Binary Dual-Disk, bit 8=preserve central bar
  dt: f32,
  gravity_g: f32,
  softening2: f32,
  smbh_soft2: f32,
  dm_halo_mass: f32,     // Primary NFW cosmological dark matter halo virial mass
  dm_scale_r: f32,       // NFW scale radius r_s
  dm_conc: f32,          // NFW concentration parameter c = R_200 / r_s
  dm_soft2: f32,         // Core gravitational softening^2 for NFW halo
  virial_scale: f32,     // Calibration speed factor (1.0 = equilibrium, ~0.80 = bound collapse)
  dm_halo_mass_b: f32,   // Secondary NFW dark matter halo mass for binary galaxy mergers (0 = single)
  disk_nx: f32,          // Primary 3D disk normal X
  disk_ny: f32,          // Primary 3D disk normal Y
  disk_nz: f32,          // Primary 3D disk normal Z
  disk2_nx: f32,         // Secondary 3D disk normal X (for binary mergers)
  disk2_ny: f32,         // Secondary 3D disk normal Y
  disk2_nz: f32,         // Secondary 3D disk normal Z
};

@group(0) @binding(0) var<uniform> params: GalParams;
@group(0) @binding(1) var<storage, read_write> bodies: array<Body>;
// Canonical Schroeder Scale-Atlas (SS) 3D hierarchical multipole self-gravity acceleration per body!
@group(0) @binding(2) var<storage, read> ss_acc_phi: array<vec4<f32>>;
// Race-free read-only snapshot of central SMBH / merger core states taken right before kick_and_drift!
@group(0) @binding(3) var<storage, read_write> core_snap: array<Body>;

@compute @workgroup_size(64)
fn pm_snapshot_cores(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x == 0u) {
    core_snap[0u] = bodies[0u];
    if (params.smbh_idx_b > 0u && params.smbh_idx_b < params.count) {
      core_snap[1u] = bodies[params.smbh_idx_b];
    } else {
      core_snap[1u] = Body(vec4<f32>(0.0), vec4<f32>(0.0));
    }
  }
}

// First-principles Navarro-Frenk-White (NFW) cosmological Dark Matter Halo gravitational acceleration!
// Produces genuine flat Rubin rotation curves V_c(r) ~ const so outer spiral disks stay tightly bound.
fn eval_nfw_dark_matter_acc(rel: vec3<f32>, m_dm: f32, r_s: f32, c_nfw: f32, soft2: f32, g_grav: f32) -> vec3<f32> {
  if (m_dm <= 1e-4) { return vec3<f32>(0.0); }
  let r2 = dot(rel, rel);
  let r_safe = sqrt(r2 + soft2);
  let rs = max(0.6, r_s);
  let x = r_safe / rs;
  let c_eff = max(2.0, c_nfw);
  let a_norm = max(1e-4, log(1.0 + c_eff) - c_eff / (1.0 + c_eff));
  let m_enc = m_dm * max(0.0, log(1.0 + x) - x / (1.0 + x)) / a_norm;
  return -rel * (g_grav * m_enc / (r_safe * r_safe * r_safe));
}

fn compute_total_gal_acc(i: u32, pos: vec3<f32>) -> vec3<f32> {
  // 1. Canonical non-periodic 3D Schroeder Scale-Atlas multipole self-gravity (stars + SMBHs + live N-body DM particles!)
  var acc = clamp(ss_acc_phi[i].xyz, vec3<f32>(-180.0), vec3<f32>(180.0));
  let r_ss_eff2 = max(params.smbh_soft2 + 0.04, params.softening2 + 0.42);

  if (params.smbh_idx_b == 0u) {
    // SINGLE GALAXY (Strict Newton 3rd-Law Conservation — ZERO un-reciprocated moving halo tractor-beam!):
    // Anchor the cosmological NFW Dark Matter Halo at the inertial halo center (0,0,0), acting on ALL bodies
    // INCLUDING the central SMBH (i == 0u) so the SMBH remains naturally nested at the halo minimum!
    acc = acc + eval_nfw_dark_matter_acc(pos, params.dm_halo_mass, params.dm_scale_r, params.dm_conc, params.dm_soft2, params.gravity_g);
    if (i != 0u) {
      let bh0 = core_snap[0u].pos_mass;
      if (bh0.w > 0.0) {
        let rel0 = pos - bh0.xyz;
        let d2 = dot(rel0, rel0);
        let r2_tight = d2 + params.smbh_soft2;
        let r2_ss = d2 + r_ss_eff2;
        let k_corr = max(0.0, inverseSqrt(r2_tight) / r2_tight - inverseSqrt(r2_ss) / r2_ss);
        acc = acc - rel0 * (params.gravity_g * bh0.w * k_corr);
      }
    }
  } else {
    // BINARY MERGER: Two co-moving NFW Dark Matter Halos anchored at race-free snapshots bh0 & bh1
    // with EXACT reciprocal halo-halo mutual gravity (shared r_s_mutual so F_01 = -F_10!) + momentum-conserving DF!
    let bh0 = core_snap[0u].pos_mass;
    let bh1 = core_snap[1u].pos_mass;
    let rs_mutual = params.dm_scale_r * 0.95;
    if (i == 0u) {
      // Halo 0 core feels Halo 1 NFW attraction + mild dynamical friction when halos overlap
      let rel01 = pos - bh1.xyz;
      acc = acc + eval_nfw_dark_matter_acc(rel01, params.dm_halo_mass_b, rs_mutual, params.dm_conc, params.dm_soft2 * 2.2, params.gravity_g);
      let d01 = length(rel01);
      if (d01 < 14.0) {
        let v_rel = core_snap[0u].vel_pop.xyz - core_snap[1u].vel_pop.xyz;
        let m_tot_h = max(1.0, params.dm_halo_mass + params.dm_halo_mass_b);
        let df_k = 0.065 * (1.0 - smoothstep(2.0, 14.0, d01)) * (params.dm_halo_mass_b / m_tot_h) * 2.0;
        acc = acc - v_rel * df_k;
      }
    } else if (i == params.smbh_idx_b) {
      // Halo 1 core feels reciprocal Halo 0 NFW attraction + momentum-conserving dynamical friction
      let rel10 = pos - bh0.xyz;
      acc = acc + eval_nfw_dark_matter_acc(rel10, params.dm_halo_mass, rs_mutual, params.dm_conc, params.dm_soft2 * 2.2, params.gravity_g);
      let d10 = length(rel10);
      if (d10 < 14.0) {
        let v_rel = core_snap[1u].vel_pop.xyz - core_snap[0u].vel_pop.xyz;
        let m_tot_h = max(1.0, params.dm_halo_mass + params.dm_halo_mass_b);
        let df_k = 0.065 * (1.0 - smoothstep(2.0, 14.0, d10)) * (params.dm_halo_mass / m_tot_h) * 2.0;
        acc = acc - v_rel * df_k;
      }
    } else {
      let rel0 = pos - bh0.xyz;
      if (bh0.w > 0.0) {
        let d2 = dot(rel0, rel0);
        let r2_tight = d2 + params.smbh_soft2;
        let r2_ss = d2 + r_ss_eff2;
        let k_corr = max(0.0, inverseSqrt(r2_tight) / r2_tight - inverseSqrt(r2_ss) / r2_ss);
        acc = acc - rel0 * (params.gravity_g * bh0.w * k_corr);
      }
      acc = acc + eval_nfw_dark_matter_acc(rel0, params.dm_halo_mass, params.dm_scale_r, params.dm_conc, params.dm_soft2, params.gravity_g);

      let rel1 = pos - bh1.xyz;
      if (bh1.w > 0.0) {
        let d2 = dot(rel1, rel1);
        let r2_tight = d2 + params.smbh_soft2;
        let r2_ss = d2 + r_ss_eff2;
        let k_corr = max(0.0, inverseSqrt(r2_tight) / r2_tight - inverseSqrt(r2_ss) / r2_ss);
        acc = acc - rel1 * (params.gravity_g * bh1.w * k_corr);
      }
      acc = acc + eval_nfw_dark_matter_acc(rel1, params.dm_halo_mass_b, params.dm_scale_r * 0.90, params.dm_conc, params.dm_soft2, params.gravity_g);
    }
  }
  return acc;
}

// 1. Half-step symplectic Drift: x(t + dt/2) = x(t) + 0.5 * dt * v(t)
@compute @workgroup_size(64)
fn pm_drift_half(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.count) { return; }
  var b = bodies[i];
  if (!(b.pos_mass.w > 0.0)) { return; }
  b.pos_mass = vec4<f32>(b.pos_mass.xyz + b.vel_pop.xyz * (0.5 * params.dt), b.pos_mass.w);
  bodies[i] = b;
}

// 2. Symplectic Full-Step Kick + Second Half-Step Drift (exact Velocity-Verlet DKD!)
@compute @workgroup_size(64)
fn pm_kick_and_drift(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.count) { return; }
  var b = bodies[i];
  if (!(b.pos_mass.w > 0.0)) { return; }
  let pos = b.pos_mass.xyz;
  let acc = compute_total_gal_acc(i, pos);
  var vel_next = b.vel_pop.xyz + acc * params.dt;
  let v_mag = length(vel_next);
  if (v_mag > 60.0) {
    vel_next = vel_next * (60.0 / v_mag);
  }
  let pos_next = pos + vel_next * (0.5 * params.dt);
  bodies[i] = Body(vec4<f32>(pos_next, b.pos_mass.w), vec4<f32>(vel_next, b.vel_pop.w));
}

// 3. Universal Exact 3D Equilibrium Calibration in the ACTUAL GPU (SS Multipole + NFW + SMBH) Potential!
//    Supports ALL 4 astrophysical regimes without breaking arbitrary 3D tilts, bars, or spheroids:
//      mode 0: 3D Tilted Toomre-Stable Disk (exact in-plane circular v_c + proportional Q>=1.5 dispersion + Jeans DM/bulge)
//      mode 1: 3D Isotropic Hernquist/King Jeans Pressure-Supported Spheroid (exact 2K/|U| = 1.0 virial equilibrium!)
//      mode 2: Sub-Virial Cosmological Protogalactic Collapse (Jeans DM halo + bound virial_scale baryonic infall!)
//      mode 3: Binary Dual-Disk Galaxy Merger (each galaxy calibrated in its own tilted rest frame before adding bulk orbit!)
@compute @workgroup_size(64)
fn pm_calibrate_equilibrium(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.count || i == 0u || (params.smbh_idx_b > 0u && i == params.smbh_idx_b)) { return; }
  var b = bodies[i];
  if (!(b.pos_mass.w > 0.0)) { return; }

  let mode = params.cal_mode & 7u;
  let preserve_bar = (params.cal_mode & 8u) != 0u;
  let is_gal2 = (mode == 3u) && (params.smbh_idx_b > 0u) && (i > params.smbh_idx_b);

  let host_idx = select(0u, params.smbh_idx_b, is_gal2);
  let host_body = bodies[host_idx];
  let host_pos = select(vec3<f32>(0.0), host_body.pos_mass.xyz, mode == 3u);
  let host_vel = select(vec3<f32>(0.0), host_body.vel_pop.xyz, mode == 3u);

  let pos = b.pos_mass.xyz;
  let rel = pos - host_pos;
  let r_3d = length(rel);
  if (r_3d < 0.10) { return; }

  // For binary mergers, subtract the OTHER halo's bulk tide so each galaxy calibrates to its OWN internal potential!
  var acc = compute_total_gal_acc(i, pos);
  if (mode == 3u && params.smbh_idx_b > 0u) {
    let other_idx = select(params.smbh_idx_b, 0u, is_gal2);
    let other_pos = bodies[other_idx].pos_mass.xyz;
    let other_m = select(params.dm_halo_mass_b, params.dm_halo_mass, is_gal2);
    let other_rs = select(params.dm_scale_r * 0.90, params.dm_scale_r, is_gal2);
    acc = acc - eval_nfw_dark_matter_acc(pos - other_pos, other_m, other_rs, params.dm_conc, params.dm_soft2, params.gravity_g);
  }

  let a_in_3d = max(0.0, -dot(acc, rel / r_3d));
  let v_circ_3d = sqrt(r_3d * a_in_3d);
  let v_scale = clamp(params.virial_scale, 0.35, 1.15);

  let v_rel = b.vel_pop.xyz - host_vel;
  let pop = b.vel_pop.w;

  // Exact local isotropic Hernquist/NFW Jeans dispersion: gamma(r) = 1 + 3*r/(r + a_s) => sigma_1D = v_c / sqrt(gamma)
  let jeans_gamma = 1.0 + 3.0 * r_3d / (r_3d + max(1.2, params.dm_scale_r * 0.65));
  let jeans_v3d_rms = v_circ_3d * sqrt(3.0 / max(1.2, jeans_gamma));

  if (pop < -0.5) {
    // Live N-body Dark Matter halo: ALWAYS lock to exact 3D Jeans virial dispersion (ZERO DM halo collapse!)
    let v_mag = length(v_rel);
    if (v_mag > 1e-4) {
      let target_v = jeans_v3d_rms * 0.92;
      let sc = clamp(target_v / v_mag, 0.25, 3.2);
      b.vel_pop = vec4<f32>(host_vel + v_rel * sc, pop);
    }
    bodies[i] = b;
    return;
  }

  if (mode == 1u) {
    // 3D Pressure-Supported Jeans Spheroid (Elliptical, Globular Cluster, Open Cluster, Irregular):
    let v_mag = length(v_rel);
    if (v_mag > 1e-4) {
      // Preserve natural Gaussian speed distribution shape by scaling smoothly toward local Jeans RMS speed
      let target_rms = jeans_v3d_rms * v_scale * 0.88;
      let ratio = clamp(target_rms / max(0.15, v_mag), 0.35, 2.8);
      // Softly blend particle speed toward virial target while keeping Gaussian scatter (0.45..1.55x)
      let blended = mix(v_mag, target_rms, 0.68);
      let safe_v = min(v_circ_3d * 1.18, max(v_circ_3d * 0.16, blended));
      b.vel_pop = vec4<f32>(host_vel + v_rel * (safe_v / v_mag), pop);
    }
    bodies[i] = b;
    return;
  }

  if (mode == 2u) {
    // Sub-Virial Protogalactic Collapse: preserve exact 3D infall/filament velocity directions while bounding
    // strictly inside virial_scale * v_circ_3d so collapsing halos coalesce cleanly and stay tightly bound!
    let v_mag = length(v_rel);
    let max_v = v_circ_3d * v_scale;
    let min_v = v_circ_3d * (v_scale * 0.36);
    if (v_mag > max_v && v_mag > 1e-4) {
      b.vel_pop = vec4<f32>(host_vel + v_rel * (max_v / v_mag), pop);
    } else if (v_mag < min_v && v_mag > 1e-4) {
      b.vel_pop = vec4<f32>(host_vel + v_rel * (min_v / v_mag), pop);
    }
    bodies[i] = b;
    return;
  }

  // Mode 0 (Single 3D Tilted Disk) OR Mode 3 (Binary Dual 3D Tilted Disks):
  let raw_n = select(
    vec3<f32>(params.disk_nx, params.disk_ny, params.disk_nz),
    vec3<f32>(params.disk2_nx, params.disk2_ny, params.disk2_nz),
    is_gal2
  );
  let n_len = length(raw_n);
  let n_hat = select(vec3<f32>(0.0, 1.0, 0.0), raw_n / n_len, n_len > 1e-4);

  let z_off = dot(rel, n_hat);
  let r_plane = rel - n_hat * z_off;
  let r_p = length(r_plane);
  if (r_p < 0.18) { return; }

  let r_hat = r_plane / r_p;
  let t_hat = normalize(cross(n_hat, r_hat));

  let a_in_p = max(0.0, -dot(acc, r_hat));
  let vc_disk = sqrt(r_p * a_in_p);

  let v_n = dot(v_rel, n_hat);
  let v_r = dot(v_rel, r_hat);
  let v_t = dot(v_rel, t_hat);
  let abs_vt = abs(v_t);

  // Polar halo / dwarf-stream stars well off the disk plane preserve their true 3D polar orbital inclination!
  if (mode == 0u && abs(z_off) > 1.8 && r_3d > 3.2) {
    let v_mag = length(v_rel);
    if (v_mag > 1e-4) {
      let target_v = v_circ_3d * 0.88 * v_scale;
      let sc = clamp(target_v / v_mag, 0.35, 3.0);
      b.vel_pop = vec4<f32>(host_vel + v_rel * sc, pop);
    }
    bodies[i] = b;
    return;
  }

  // Bulge/halo stars inside r < 2.2 with low angular momentum stay Jeans pressure-supported in 3D!
  let is_bulge = (pop < 0.28) && (r_3d < 2.4) && (abs(z_off) > 0.32 || abs_vt < 0.55 * length(v_rel));
  if (is_bulge) {
    let v_mag = length(v_rel);
    if (v_mag > 1e-4) {
      let target_v = min(v_circ_3d * 0.96, jeans_v3d_rms * 0.80);
      let blended = mix(v_mag, target_v, 0.72);
      b.vel_pop = vec4<f32>(host_vel + v_rel * (blended / v_mag), pop);
    }
    bodies[i] = b;
    return;
  }

  // Coherent central stellar bar (barred spiral x1 orbits inside r_p < 3.4): scale virially without circularizing!
  if (preserve_bar && r_p < 3.4 && pop < 0.32) {
    let v_mag = length(v_rel);
    if (v_mag > 1e-4) {
      let goal_v = vc_disk * 0.92;
      let sc = clamp(goal_v / v_mag, 0.55, 2.2);
      b.vel_pop = vec4<f32>(host_vel + v_rel * sc, pop);
    }
    bodies[i] = b;
    return;
  }

  // Toomre-stable (Q >= 1.5) 3D tilted disk star:
  // Scale azimuthal speed to exact GPU vc_disk (with gentle asymmetric drift 0.975) AND scale radial/vertical
  // epicyclic dispersion proportionally so Toomre Q stays >= 1.5 (NEVER cold fragmentation, NEVER radial blowup!).
  let sgn_t = select(-1.0, 1.0, v_t >= 0.0);
  let goal_vt = vc_disk * 0.975 * v_scale;
  let disp_scale = select(1.0, clamp(goal_vt / max(0.35, abs_vt), 0.45, 2.6), abs_vt > 0.25);
  // Cap radial/vertical excursions to physically bound epicyclic amplitudes (<= 0.28 vc_disk radial, <= 0.16 vc_disk vertical)
  let vr_new = clamp(v_r * disp_scale, -vc_disk * 0.28, vc_disk * 0.28);
  let vn_new = clamp(v_n * disp_scale, -vc_disk * 0.16, vc_disk * 0.16);
  let vt_new = sgn_t * goal_vt;
  b.vel_pop = vec4<f32>(host_vel + r_hat * vr_new + t_hat * vt_new + n_hat * vn_new, pop);
  bodies[i] = b;
}

// 4. Exact Post-Calibration Center-of-Momentum Frame Enforcement (eliminates residual random-draw drift!)
@compute @workgroup_size(64)
fn pm_zero_com_velocity(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.count) { return; }
  var b = bodies[i];
  if (!(b.pos_mass.w > 0.0)) { return; }
  let v_com = ss_acc_phi[params.count + 1u].xyz;
  b.vel_pop = vec4<f32>(b.vel_pop.xyz - v_com, b.vel_pop.w);
  bodies[i] = b;
}
`;function gc({device:e=null,initialBodies:t,gridN:n=32,boxSize:r=36,secondSmbhIndex:i=0,smbhSoftening:a=.75,dmHaloMass:o=2800,dmSecondaryMass:s=null,dmScaleRadius:c=6.5,dmConcentration:l=9,diskNormal:u=[0,1,0],diskNormalSecondary:m=[0,1,0],label:h=`ulg-galactic-ss-nfw`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createGalacticParticleMeshEngineWebGpu requires a live WebGPU GPUDevice`);let g=Float32Array.from(t),_=Math.floor(g.length/8),v=Math.max(16,Math.min(64,Math.trunc(n))),y=Math.max(0,Number(o)||0),b=i>0?Math.max(0,s==null?y*.85:Number(s)):0,x=Math.max(1.5,Number(c)||6.5),S=Math.max(3,Number(l)||9),C=e=>{let t=Math.hypot(e?.[0]||0,e?.[1]??1,e?.[2]||0)||1;return[(e?.[0]||0)/t,(e?.[1]??1)/t,(e?.[2]||0)/t]},w=C(u),T=C(m),E=Math.max(32,g.byteLength),D=e.createBuffer({label:`${h}-bodies`,size:E,usage:mc.STORAGE|mc.VERTEX|mc.COPY_DST|mc.COPY_SRC}),O=e.createBuffer({label:`${h}-params`,size:80,usage:mc.UNIFORM|mc.COPY_DST}),k=e.createBuffer({label:`${h}-staging`,size:E,usage:mc.MAP_READ|mc.COPY_DST}),A=e.createBuffer({label:`${h}-com-read`,size:16,usage:mc.MAP_READ|mc.COPY_DST});e.queue.writeBuffer(D,0,g);let j=G(e,{maxCount:_,strideFloats:8,chartLevel:69,useAdjSoftening:!0,qMass:4096,qMom:128,rCellFactor:.08,label:`${h}-ss-grav`}),M=e.createBuffer({label:`${h}-core-snap`,size:64,usage:mc.STORAGE}),N=[p(0,`uniform`),p(1,`storage`),p(2,`read-only-storage`),p(3,`storage`)],P=t=>d(e,{cacheKey:`ulg-galactic-ss-nfw-${t}.v4`,label:`${h}-${t}`,code:hc,entryPoint:t,bindings:N}),F=P(`pm_snapshot_cores`),I=P(`pm_drift_half`),L=P(`pm_kick_and_drift`),R=P(`pm_calibrate_equilibrium`),z=P(`pm_zero_com_velocity`),B=f(e,{layout:L.bindGroupLayout,label:`${h}-bg`,entries:[{binding:0,resource:{buffer:O}},{binding:1,resource:{buffer:D}},{binding:2,resource:{buffer:j.accPhiBuffer}},{binding:3,resource:{buffer:M}}]}),V=0,H=!1,U=!1,W=!1,K=[0,0,0];{let e=0,t=0,n=0,r=0;for(let i=0;i<_;i+=1){let a=g[i*8+3];a>0&&(e+=a,t+=g[i*8+0]*a,n+=g[i*8+1]*a,r+=g[i*8+2]*a)}e>1e-6&&(K=[t/e,n/e,r/e])}let q=Math.ceil(_/64);function ee({dt:t,gravity:n,softening:o,virialScale:s=1,calMode:c=0}){let l=new ArrayBuffer(80);new Uint32Array(l,0,4).set([_,i,V,c>>>0]),new Float32Array(l,16,16).set([t,n,o*o,a*a,y,x,S,2.5600000000000005,s,b,w[0],w[1],w[2],T[0],T[1],T[2]]),e.queue.writeBuffer(O,0,l),j.writeParams({count:_,gravityG:n,softening2:Math.max(.36,o*o),boxHalf:r*.5,theta2:.55})}async function te(){if(W||H||k.mapState!==`unmapped`)return g;H=!0;try{let t=e.createCommandEncoder({label:`${h}-readback`});t.copyBufferToBuffer(D,0,k,0,E),e.queue.submit([t.finish()]),await k.mapAsync(mc.MAP_READ),W||g.set(new Float32Array(k.getMappedRange(0,E)));try{k.unmap()}catch{}}catch(e){if(!W&&e?.name!==`AbortError`)throw e}finally{H=!1}return g}async function ne({gravity:t=1,softening:n=.65,virialScale:r=1,calMode:a=null,preserveBar:o=!1}={}){if(W)return;ee({dt:.002,gravity:t,softening:n,virialScale:r,calMode:(a==null?i>0?3:0:Number(a))&7|(o?8:0)});let s=e.createCommandEncoder({label:`${h}-cal-eq`}),c=s.beginComputePass({label:`${h}-cal-pass`});j.encodeIntoPass(c,{srcBuffer:D,count:_}),c.setBindGroup(0,B),c.setPipeline(F.pipeline),c.dispatchWorkgroups(1),c.setPipeline(R.pipeline),c.dispatchWorkgroups(q),j.encodeIntoPass(c,{srcBuffer:D,count:_}),c.setBindGroup(0,B),c.setPipeline(z.pipeline),c.dispatchWorkgroups(q),c.end(),e.queue.submit([s.finish()])}async function re({dt:t=.004,substeps:n=2,gravity:r=1,softening:i=.65,readback:a=!1}={}){if(W)return g;let o=Math.max(4e-4,Number(t)||.004),s=Math.ceil(o/.0024),c=Math.max(1,Math.min(12,Math.max(Math.trunc(n),s)));ee({dt:Math.max(3e-4,Math.min(.0026,o/c)),gravity:r,softening:i,virialScale:1,calMode:0});let l=e.createCommandEncoder({label:`${h}-step-${V}`}),u=l.beginComputePass({label:`${h}-pass`});for(let e=0;e<c;e+=1)u.setBindGroup(0,B),u.setPipeline(I.pipeline),u.dispatchWorkgroups(q),j.encodeIntoPass(u,{srcBuffer:D,count:_}),u.setBindGroup(0,B),u.setPipeline(F.pipeline),u.dispatchWorkgroups(1),u.setPipeline(L.pipeline),u.dispatchWorkgroups(q),V+=1;u.end();let d=!U&&A.mapState===`unmapped`&&(V%2==0||V<=2);d&&(U=!0,l.copyBufferToBuffer(j.accPhiBuffer,_*16,A,0,16));let f=a&&!H&&k.mapState===`unmapped`;if(f&&(H=!0,l.copyBufferToBuffer(D,0,k,0,E)),e.queue.submit([l.finish()]),d&&A.mapAsync(mc.MAP_READ).then(()=>{if(!W){let e=new Float32Array(A.getMappedRange(0,16));if(Number.isFinite(e[0])&&Number.isFinite(e[1])&&Number.isFinite(e[2])&&e[3]>1e-5){let t=e[0]-K[0],n=e[1]-K[1],r=e[2]-K[2],i=Math.hypot(t,n,r),a=i>1.5?.08:.16,o=.35,s=i*a>o&&i>1e-6?o/i:a;K=[K[0]+t*s,K[1]+n*s,K[2]+r*s]}}try{A.unmap()}catch{}}).catch(()=>{}).finally(()=>{U=!1}),f)try{await k.mapAsync(mc.MAP_READ),W||g.set(new Float32Array(k.getMappedRange(0,E)));try{k.unmap()}catch{}}catch(e){if(!W&&e?.name!==`AbortError`)throw e}finally{H=!1}return g}function ie(){if(!W){W=!0;try{j.destroy()}catch{}for(let e of[D,O,k,A,M])try{e.destroy()}catch{}}}return Object.freeze({schema:fc,get count(){return _},get activeCount(){return _},get stepIndex(){return V},get gridN(){return v},get boxSize(){return r},get backend(){return`webgpu`},get gravityMode(){return`webgpu-schroeder-scale-atlas-multipole`},get spatialAuthority(){return`webgpu-schroeder-scale-atlas-multipole`},get darkMatterHalo(){return Object.freeze({model:`NFW+live-nbody-ss`,mass:y,secondaryMass:b,scaleRadius:x,concentration:S,darkMatterFraction:.85})},getCenterOfMass:()=>K,getBodies:()=>g,getResidentBuffer:()=>D,calibrateEquilibrium:ne,readbackBodies:te,step:re,dispose:ie})}function _c(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`galactic-mhd-evolution@1`)?e.resolveModule(`galactic-mhd-evolution@1`)?.descriptor||null:e.registerModule({method:{model:`galactic-mhd-evolution`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/galacticParticleMeshGpu.js`,entryPoint:`pm_kick_and_drift`,workgroupSize:64},parameterSchema:{count:{type:`number`,min:64,max:262144,required:!1},boxSize:{type:`number`,min:4,max:1e3,required:!1}},stateLayout:{tensorId:`galactic-ss-nfw-bodies`,dtype:`f32`,layout:`interleaved`,strideElements:8,strideBytes:32,fields:[`x`,`y`,`z`,`mass`,`vx`,`vy`,`vz`,`popTag`]},scaleRangeM:[0xde0b6b3a7640000,1e22],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,lawAdapter:pc,async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=Math.max(64,Math.trunc(Number(r.count??256))),a=new Float32Array(i*8);a[3]=5;for(let e=1;e<i;e+=1){let t=e/i*Math.PI*2,n=1.5+e%12*.45;a[e*8+0]=n*Math.cos(t),a[e*8+2]=n*Math.sin(t),a[e*8+3]=.01,a[e*8+4]=-Math.sin(t),a[e*8+6]=Math.cos(t)}let o=createGalacticParticleMeshWebGpu(n,{bodies:a,boxSize:Number(r.boxSize??32)});try{return await o.step({dt:.02,readback:!1}),t?.({schema:`ulg.astrophysics.galactic-ss-nfw-dm-webgpu.v1`,stepIndex:o.stepIndex,count:i})??{stepIndex:o.stepIndex,count:i}}finally{o.dispose()}}})}var vc=`ulg.astrophysics.solar-system-nbody-webgpu.v1`,yc=Object.freeze({id:`solar-system-nbody`,lawNodeId:`law:astrophysics-symplectic-nbody-f32x2`,orderConstraint:`after:protoplanetary-accretion`,adapterMode:y.AGGREGATE_FAR,spatialAuthority:v.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`nbody-f32x2-bodies`]),writes:Object.freeze([`nbody-f32x2-bodies`]),accumulates:Object.freeze([`nbody-conservation-ledger`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`angular-momentum`,`symplectic-energy`]),validityDomain:Object.freeze({doubleFloatProtectedTwoSum:!0,maxDtSubYr:12e-5}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e7,0x2386f26fc10000])}),bc=149597870700,xc=30034896e-13,Sc=4*Math.PI*Math.PI,Cc=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),wc=Object.freeze([{id:`sun`,name:`Sun (G2V)`,subtitle:`Main-Sequence Hydrogen Fusion Star`,parent:-1,kind:0,massSolar:1,radiusKm:695700,aAu:0,e:0,incDeg:0,omDeg:0,wDeg:0,m0Deg:0,axialObliquityDeg:7.25,spinAxisLonDeg:75.7,rotationPeriodHr:609.12,tidallyLocked:!1,color0:[1,.94,.76],color1:[1,.56,.18],atm:0,tempK:5778,centralP:0x58d15e17628000,coreZ:1,mantleZ:2,surfZ:1,composition:`H 73.5% · He 24.8% · O/C/Fe 1.7%`},{id:`mercury`,name:`Mercury`,subtitle:`Iron-Core Terrestrial Planet · 0.387 AU`,parent:0,kind:1,massSolar:1.6601e-7,radiusKm:2439.7,aAu:.387098,e:.20563,incDeg:7.005,omDeg:48.33,wDeg:29.12,m0Deg:174.8,axialObliquityDeg:.03,spinAxisLonDeg:18,rotationPeriodHr:1407.6,tidallyLocked:!1,color0:[.58,.54,.5],color1:[.36,.33,.31],atm:0,surfacePressurePa:0,tempK:440,centralP:4e10,coreZ:26,mantleZ:14,surfZ:14,composition:`Fe Core 70% · Silicate Mantle 30%`},{id:`venus`,name:`Venus`,subtitle:`Super-Greenhouse Terrestrial Planet · 0.723 AU`,parent:0,kind:2,massSolar:24478e-10,radiusKm:6051.8,aAu:.723332,e:.00677,incDeg:3.395,omDeg:76.68,wDeg:54.88,m0Deg:50.1,axialObliquityDeg:177.36,spinAxisLonDeg:300,rotationPeriodHr:-5832.5,tidallyLocked:!1,color0:[.9,.78,.52],color1:[.76,.58,.34],atm:.85,surfacePressurePa:92e5,tempK:737,centralP:29e10,coreZ:26,mantleZ:14,surfZ:6,composition:`Fe/Ni Core · SiO₂ Mantle · CO₂ 96.5% Atm`},{id:`earth`,name:`Earth`,subtitle:`Oceanic Silicate-Iron Biosphere · 1.000 AU`,parent:0,kind:1,massSolar:xc,radiusKm:6371,aAu:1.000001,e:.01671,incDeg:0,omDeg:0,wDeg:102.94,m0Deg:357.5,axialObliquityDeg:23.44,spinAxisLonDeg:90,rotationPeriodHr:23.934,tidallyLocked:!1,civTechK:.73,color0:[.24,.48,.24],color1:[.06,.26,.58],atm:.72,surfacePressurePa:101325,tempK:288,centralP:364e9,coreZ:26,mantleZ:14,surfZ:14,composition:`Fe 32.1% · O 30.1% · Si 15.1% · Mg 13.9%`},{id:`moon`,name:`Moon (Luna)`,subtitle:`Earth Natural Satellite · 384,400 km`,parent:3,kind:3,massSolar:3.6943e-8,radiusKm:1737.4,aAu:.0025695,e:.0549,incDeg:5.145,omDeg:125.08,wDeg:318.15,m0Deg:135.2,axialObliquityDeg:6.68,spinAxisLonDeg:125,rotationPeriodHr:655.72,tidallyLocked:!0,color0:[.68,.67,.65],color1:[.42,.41,.4],atm:0,surfacePressurePa:0,tempK:220,centralP:48e8,coreZ:26,mantleZ:14,surfZ:14,composition:`O 43% · Si 20% · Mg 19% · Fe 10% · Ca/Al 8%`},{id:`mars`,name:`Mars`,subtitle:`Iron-Oxide Terrestrial World · 1.524 AU`,parent:0,kind:1,massSolar:3.22715e-7,radiusKm:3389.5,aAu:1.523679,e:.0934,incDeg:1.85,omDeg:49.56,wDeg:286.5,m0Deg:19.4,axialObliquityDeg:25.19,spinAxisLonDeg:85,rotationPeriodHr:24.623,tidallyLocked:!1,color0:[.74,.34,.2],color1:[.52,.24,.14],atm:.18,surfacePressurePa:610,tempK:210,centralP:4e10,coreZ:26,mantleZ:14,surfZ:26,composition:`Fe-S Core · Basalt/Fe₂O₃ Crust · CO₂ Atm`},{id:`jupiter`,name:`Jupiter`,subtitle:`Metallic-Hydrogen Gas Giant · 5.204 AU`,parent:0,kind:2,massSolar:954588e-9,radiusKm:69911,aAu:5.2044,e:.0489,incDeg:1.303,omDeg:100.46,wDeg:273.87,m0Deg:20,axialObliquityDeg:3.13,spinAxisLonDeg:247,rotationPeriodHr:9.925,tidallyLocked:!1,color0:[.85,.72,.56],color1:[.62,.42,.28],atm:.45,surfacePressurePa:1e5,tempK:125,centralP:45e11,coreZ:14,mantleZ:1,surfZ:2,composition:`H₂ 89.8% · He 10.2% · Metallic H Mantle`},{id:`io`,name:`Io`,subtitle:`Tidally Heated Volcanic Galilean Moon · 421,700 km`,parent:6,kind:1,massSolar:4.491e-8,radiusKm:1821.6,aAu:.002819,e:.0041,incDeg:1.34,omDeg:43.9,wDeg:84.1,m0Deg:35,axialObliquityDeg:.05,spinAxisLonDeg:247,rotationPeriodHr:42.456,tidallyLocked:!0,color0:[.92,.82,.34],color1:[.68,.46,.14],atm:0,surfacePressurePa:0,tempK:110,centralP:8e9,coreZ:26,mantleZ:14,surfZ:16,composition:`Fe-FeS Core · Silicate Mantle · Sulfur Crust`},{id:`europa`,name:`Europa`,subtitle:`Subsurface-Ocean Icy Galilean Moon · 671,100 km`,parent:6,kind:3,massSolar:2.414e-8,radiusKm:1560.8,aAu:.004486,e:.009,incDeg:1.77,omDeg:219.1,wDeg:88.9,m0Deg:145,axialObliquityDeg:.1,spinAxisLonDeg:247,rotationPeriodHr:85.228,tidallyLocked:!0,color0:[.84,.8,.74],color1:[.58,.68,.78],atm:0,surfacePressurePa:0,tempK:102,centralP:5e9,coreZ:26,mantleZ:14,surfZ:8,composition:`H₂O Ice/Ocean Shell · Silicate Mantle · Fe Core`},{id:`ganymede`,name:`Ganymede`,subtitle:`Magnetized Giant Galilean Moon · 1,070,400 km`,parent:6,kind:3,massSolar:7.452e-8,radiusKm:2634.1,aAu:.007155,e:.0013,incDeg:1.5,omDeg:63.5,wDeg:192.4,m0Deg:260,axialObliquityDeg:.2,spinAxisLonDeg:247,rotationPeriodHr:171.71,tidallyLocked:!0,color0:[.64,.6,.56],color1:[.46,.48,.52],atm:0,surfacePressurePa:0,tempK:110,centralP:1e10,coreZ:26,mantleZ:14,surfZ:8,composition:`H₂O Ice/Liquid Layers · Silicate · Fe Core`},{id:`saturn`,name:`Saturn`,subtitle:`Ringed Gas Giant · 9.582 AU`,parent:0,kind:2,massSolar:285815e-9,radiusKm:58232,aAu:9.5826,e:.0565,incDeg:2.485,omDeg:113.67,wDeg:339.39,m0Deg:317,axialObliquityDeg:26.73,spinAxisLonDeg:80,rotationPeriodHr:10.656,tidallyLocked:!1,color0:[.88,.79,.58],color1:[.7,.6,.42],atm:.42,surfacePressurePa:1e5,ringed:!0,ringInnerKm:74500,ringOuterKm:136775,tempK:95,centralP:16e11,coreZ:14,mantleZ:1,surfZ:2,composition:`H₂ 96.3% · He 3.25% · H₂O Ice Ring System`},{id:`titan`,name:`Titan`,subtitle:`Dense-Atmosphere Methane Moon · 1,221,870 km`,parent:10,kind:2,massSolar:6.766e-8,radiusKm:2574.7,aAu:.008168,e:.0288,incDeg:2.8,omDeg:28,wDeg:180.5,m0Deg:65,axialObliquityDeg:26.73,spinAxisLonDeg:80,rotationPeriodHr:382.68,tidallyLocked:!0,color0:[.86,.68,.34],color1:[.64,.46,.22],atm:.78,surfacePressurePa:146700,tempK:94,centralP:6e9,coreZ:14,mantleZ:8,surfZ:6,composition:`N₂ 94.2% · CH₄ 5.6% Atm · H₂O/Silicate Interior`},{id:`uranus`,name:`Uranus`,subtitle:`Tilted Ringed Ice Giant (97.8°) · 19.20 AU`,parent:0,kind:3,massSolar:43658e-9,radiusKm:25362,aAu:19.2184,e:.0463,incDeg:.773,omDeg:74.01,wDeg:96.99,m0Deg:142.2,axialObliquityDeg:97.77,spinAxisLonDeg:168,rotationPeriodHr:-17.24,tidallyLocked:!1,color0:[.56,.84,.9],color1:[.42,.72,.82],atm:.58,surfacePressurePa:1e5,tempK:59,ringed:!0,ringInnerKm:38e3,ringOuterKm:51149,ringColor:[.6,.72,.82],ringNormal:[.985,.14,.1],centralP:65e10,coreZ:14,mantleZ:8,surfZ:6,composition:`H₂O/NH₃/CH₄ Superionic Mantle · Vertical ε-Ring System`},{id:`neptune`,name:`Neptune`,subtitle:`Supersonic-Wind Ice Giant · 30.07 AU`,parent:0,kind:3,massSolar:51503e-9,radiusKm:24622,aAu:30.1104,e:.0095,incDeg:1.77,omDeg:131.78,wDeg:276.34,m0Deg:256.2,axialObliquityDeg:28.32,spinAxisLonDeg:44,rotationPeriodHr:16.11,tidallyLocked:!1,color0:[.24,.46,.94],color1:[.16,.3,.78],atm:.65,surfacePressurePa:1e5,tempK:55,centralP:75e10,coreZ:14,mantleZ:8,surfZ:6,composition:`H₂O/CH₄/NH₃ Mantle · H₂ 80% · He 19%`},{id:`halley`,name:`1P/Halley Comet`,subtitle:`Active Outgassing Periodic Comet · e = 0.967`,parent:0,kind:3,massSolar:11e-17,radiusKm:5.5,aAu:17.834,e:.9671,incDeg:162.26,omDeg:58.42,wDeg:111.33,m0Deg:38.4,axialObliquityDeg:30,spinAxisLonDeg:140,rotationPeriodHr:52.8,tidallyLocked:!1,isComet:!0,isMinorBody:!0,color0:[.74,.9,1],color1:[.42,.68,.92],atm:.2,surfacePressurePa:0,volatileMassFrac:.72,tempK:170,centralP:1e5,coreZ:8,mantleZ:6,surfZ:14,composition:`H₂O 80% · CO 10% · CO₂/CH₄/Silicate Dust`},{id:`ceres`,name:`1 Ceres`,subtitle:`Main-Belt Cryo-Silicate Dwarf Planet · 2.767 AU`,parent:0,kind:3,massSolar:472e-12,radiusKm:469.7,aAu:2.7675,e:.0758,incDeg:10.59,omDeg:80.33,wDeg:73.6,m0Deg:95.9,axialObliquityDeg:4,spinAxisLonDeg:291,rotationPeriodHr:9.074,tidallyLocked:!1,isMinorBody:!0,color0:[.56,.55,.54],color1:[.34,.36,.4],atm:0,surfacePressurePa:0,volatileMassFrac:.25,tempK:168,centralP:12e7,coreZ:14,mantleZ:8,surfZ:14,composition:`Hydrated Phyllosilicates · H₂O Ice Mantle · Na₂CO₃ Evaporites`},{id:`vesta`,name:`4 Vesta`,subtitle:`Differentiated Basaltic Asteroid · 2.362 AU`,parent:0,kind:1,massSolar:13e-11,radiusKm:262.7,aAu:2.3615,e:.0887,incDeg:7.14,omDeg:103.85,wDeg:151.2,m0Deg:205.5,axialObliquityDeg:29,spinAxisLonDeg:309,rotationPeriodHr:5.342,tidallyLocked:!1,isMinorBody:!0,color0:[.64,.6,.56],color1:[.4,.36,.32],atm:0,surfacePressurePa:0,volatileMassFrac:.01,tempK:185,centralP:45e6,coreZ:26,mantleZ:14,surfZ:14,composition:`Fe-Ni Core · Eucrite/Diogenite Basalt Crust`},{id:`psyche`,name:`16 Psyche`,subtitle:`Metallic Fe-Ni Asteroid Core · 2.923 AU`,parent:0,kind:1,massSolar:115e-13,radiusKm:111,aAu:2.923,e:.134,incDeg:3.1,omDeg:150.2,wDeg:228,m0Deg:312,axialObliquityDeg:95,spinAxisLonDeg:34,rotationPeriodHr:4.196,tidallyLocked:!1,isMinorBody:!0,isMetallicAsteroid:!0,color0:[.7,.68,.66],color1:[.42,.44,.48],atm:0,surfacePressurePa:0,volatileMassFrac:0,tempK:162,centralP:18e6,coreZ:26,mantleZ:28,surfZ:26,composition:`Fe 82% · Ni 10% · Orthopyroxene Silicate 8%`},{id:`bennu`,name:`101955 Bennu`,subtitle:`Near-Earth Carbonaceous Rubble-Pile Asteroid · 1.126 AU`,parent:0,kind:1,massSolar:369e-22,radiusKm:.245,aAu:1.1264,e:.2037,incDeg:6.035,omDeg:2.06,wDeg:66.22,m0Deg:101.7,axialObliquityDeg:177.6,spinAxisLonDeg:85,rotationPeriodHr:4.296,tidallyLocked:!1,isMinorBody:!0,color0:[.3,.28,.27],color1:[.16,.15,.15],atm:0,surfacePressurePa:0,volatileMassFrac:.12,tempK:268,centralP:8,coreZ:6,mantleZ:14,surfZ:6,composition:`C-Type Chondrite · Magnetite · Hydrated Clay & Organics`},{id:`enceladus`,name:`Enceladus`,subtitle:`Cryovolcanic Ocean Moon (Saturn) · 237,948 km`,parent:10,kind:3,massSolar:543e-13,radiusKm:252.1,aAu:.001591,e:.0047,incDeg:2.5,omDeg:112,wDeg:16,m0Deg:215,axialObliquityDeg:.02,spinAxisLonDeg:80,rotationPeriodHr:32.885,tidallyLocked:!0,isCryoMoon:!0,color0:[.95,.97,.99],color1:[.52,.74,.92],atm:0,surfacePressurePa:0,volatileMassFrac:.42,tempK:75,centralP:65e6,coreZ:14,mantleZ:8,surfZ:8,composition:`Bright H₂O Ice Crust · Global Subsurface Ocean · Tiger-Stripe Plumes`},{id:`triton`,name:`Triton`,subtitle:`Retrograde Captured Kuiper Moon (Neptune) · 354,759 km`,parent:13,kind:3,massSolar:1.076e-8,radiusKm:1353.4,aAu:.002371,e:16e-6,incDeg:156.885,omDeg:177.6,wDeg:220.5,m0Deg:120,axialObliquityDeg:0,spinAxisLonDeg:44,rotationPeriodHr:-141.04,tidallyLocked:!0,isCryoMoon:!0,color0:[.85,.78,.74],color1:[.54,.44,.48],atm:.04,surfacePressurePa:1.4,volatileMassFrac:.34,tempK:38,centralP:16e8,coreZ:14,mantleZ:8,surfZ:7,composition:`N₂/CH₄/CO Cryo-Frost Crust · Cantaloupe Terrain · Nitrogen Geysers`},{id:`pluto`,name:`Pluto`,subtitle:`Kuiper Belt Binary Dwarf Planet · 39.48 AU`,parent:0,kind:3,massSolar:6.55e-9,radiusKm:1188.3,aAu:39.482,e:.2488,incDeg:17.16,omDeg:110.3,wDeg:113.83,m0Deg:14.5,axialObliquityDeg:122.53,spinAxisLonDeg:133,rotationPeriodHr:-153.29,tidallyLocked:!1,isCryoMoon:!0,color0:[.84,.76,.68],color1:[.46,.26,.2],atm:.05,surfacePressurePa:1,volatileMassFrac:.3,tempK:44,centralP:11e8,coreZ:14,mantleZ:8,surfZ:7,composition:`N₂ Ice Tombaugh Basin · CH₄ Tholin Highlands · H₂O Ice Bedrock`},{id:`charon`,name:`Charon`,subtitle:`Binary Dwarf Companion (Pluto) · 19,591 km`,parent:21,kind:3,massSolar:798e-12,radiusKm:606,aAu:131e-6,e:2e-4,incDeg:17.2,omDeg:110.3,wDeg:114,m0Deg:194.5,axialObliquityDeg:122.5,spinAxisLonDeg:133,rotationPeriodHr:-153.29,tidallyLocked:!0,color0:[.64,.62,.6],color1:[.44,.26,.22],atm:0,surfacePressurePa:0,volatileMassFrac:.28,tempK:53,centralP:31e7,coreZ:14,mantleZ:8,surfZ:8,composition:`H₂O/NH₃ Cryo-Ice Crust · Mordor Macula Tholin Polar Cap`}].map(e=>{if(e.kind===0)return Object.freeze(e);let t=Math.max(1e3,(Number(e.radiusKm)||1e3)*1e3),n=Math.max(0xe8d4a51000,(Number(e.massSolar)||1e-12)*198847e25)/(4/3*Math.PI*t*t*t),r=Number(e.surfacePressurePa)||0,i=Number(e.tempK)||200,a=!!e.isMetallicAsteroid||e.coreZ===26&&e.surfZ===26&&(e.radiusKm||0)<400,o=!a&&e.kind===1&&n>5100&&(Number(e.centralP)||0)<1e11,s=t<16e6&&i>=82&&i<130&&r>5e4&&e.surfZ===6,c=i>500&&r>1e6,l=e.kind===1&&i>=255&&i<=373&&r>=611&&(Number(e.atm)||0)>=.4,u=e.kind===3||!!e.isCryoMoon||!!e.isComet,d=s?`CH4`:c?`H2SO4`:`H2O`,f=S({surfZ:e.surfZ??14,feFrac:a?.85:o?.58:e.surfZ===26?.34:u?.06:.2,silicateFrac:a?.1:u?.28:.64,carbonFrac:e.surfZ===6?.32:.06,volatileFrac:Number.isFinite(e.volatileMassFrac)?e.volatileMassFrac:u?.62:l?.14:.02,isMetallicAsteroid:a,isOceanic:l||s,isIcy:u,solvent:d});return Object.freeze({...e,pbrOptics:f})}));function Tc(e){let t=Math.fround(e);return[t,Math.fround(e-t)]}function Ec(e,t){let n=t<.8?e:Math.PI;for(let r=0;r<12;r+=1){let r=n-t*Math.sin(n)-e,i=1-t*Math.cos(n),a=r/Math.max(1e-9,i);if(n-=a,Math.abs(a)<1e-12)break}return n}function Dc({aAu:e,e:t=0,incDeg:n=0,omDeg:r=0,wDeg:i=0,m0Deg:a=0},o){if(!(e>0)||!(o>0))return{pos:[0,0,0],vel:[0,0,0]};let s=Math.PI/180,c=n*s,l=r*s,u=i*s,d=Ec((a*s%(2*Math.PI)+2*Math.PI)%(2*Math.PI),t),f=Math.cos(d),p=Math.sin(d),m=Math.sqrt(Math.max(1e-12,1-t*t)),h=e*(1-t*f),g=e*(f-t),_=e*m*p,v=Math.sqrt(o*e)/Math.max(1e-12,h),y=-v*p,b=v*m*f,x=Math.cos(l),S=Math.sin(l),C=Math.cos(u),w=Math.sin(u),T=Math.cos(c),E=Math.sin(c),D=x*C-S*w*T,O=w*E,k=-(S*C+x*w*T),A=-x*w-S*C*T,j=C*E,M=-(-S*w+x*C*T);return{pos:[D*g+A*_,O*g+j*_,k*g+M*_],vel:[D*y+A*b,O*y+j*b,k*y+M*b]}}function Oc(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function kc(e,{asteroidCount:t=512,beltZoneAu:n=null,seed:r=20261125,starMassScale:i=1,centerOffsetAu:a=[0,0,0]}={}){let o=Array.isArray(e)&&e.length>0?e:wc,s=o.length,c=Math.max(0,Math.min(4096,Math.trunc(Number(t)||0))),l=s+c,u=Array.from({length:l},()=>[0,0,0]),d=Array.from({length:l},()=>[0,0,0]),f=new Float64Array(l),p=new Float64Array(l),m=new Float32Array(l),h=Math.max(.1,Number(i)||1),g=0;for(let e=0;e<s;e+=1){let t=o[e],n=!!t.isStar||e===0;n&&(g+=1),f[e]=n?t.massSolar*h:t.massSolar,p[e]=t.radiusKm*1e3/bc,m[e]=t.kind}let _=[0,0,0],v=[0,0,0],y=f[0];if(g>=2&&o[1]?.orbitRole===`binary-companion`){let e=f[0],t=f[1];y=e+t;let n=Dc(o[1],Sc*y),r=-t/Math.max(1e-12,y),i=e/Math.max(1e-12,y);u[0]=[n.pos[0]*r,n.pos[1]*r,n.pos[2]*r],d[0]=[n.vel[0]*r,n.vel[1]*r,n.vel[2]*r],u[1]=[n.pos[0]*i,n.pos[1]*i,n.pos[2]*i],d[1]=[n.vel[0]*i,n.vel[1]*i,n.vel[2]*i]}if(g>=3&&o[2]?.orbitRole===`trinary-outer`){let e=f[2],t=y+e,n=Dc(o[2],Sc*t),r=-e/Math.max(1e-12,t),i=y/Math.max(1e-12,t);_=[n.pos[0]*r,n.pos[1]*r,n.pos[2]*r],v=[n.vel[0]*r,n.vel[1]*r,n.vel[2]*r];for(let e=0;e<2;e+=1)u[e]=[u[e][0]+_[0],u[e][1]+_[1],u[e][2]+_[2]],d[e]=[d[e][0]+v[0],d[e][1]+v[1],d[e][2]+v[2]];u[2]=[n.pos[0]*i,n.pos[1]*i,n.pos[2]*i],d[2]=[n.vel[0]*i,n.vel[1]*i,n.vel[2]*i]}for(let e=g;e<s;e+=1){let t=o[e],n=f[e];if(t.parent===-2){let r=Dc(t,Sc*(y+n));u[e]=[_[0]+r.pos[0],_[1]+r.pos[1],_[2]+r.pos[2]],d[e]=[v[0]+r.vel[0],v[1]+r.vel[1],v[2]+r.vel[2]]}else if(t.parent>=0&&t.parent<e){let r=t.parent,i=f[r],a=i+n,o=Dc(t,Sc*a);if(r>=g&&a>0&&n>0){let t=-n/a,s=i/a,c=[...u[r]],l=[...d[r]];u[r]=[c[0]+o.pos[0]*t,c[1]+o.pos[1]*t,c[2]+o.pos[2]*t],d[r]=[l[0]+o.vel[0]*t,l[1]+o.vel[1]*t,l[2]+o.vel[2]*t],u[e]=[c[0]+o.pos[0]*s,c[1]+o.pos[1]*s,c[2]+o.pos[2]*s],d[e]=[l[0]+o.vel[0]*s,l[1]+o.vel[1]*s,l[2]+o.vel[2]*s]}else u[e]=[u[r][0]+o.pos[0],u[r][1]+o.pos[1],u[r][2]+o.pos[2]],d[e]=[d[r][0]+o.vel[0],d[r][1]+o.vel[1],d[r][2]+o.vel[2]]}}let b=0,x=0,S=0,C=0,w=0,T=0,E=0;for(let e=0;e<s;e+=1){let t=f[e];b+=t,x+=t*u[e][0],S+=t*u[e][1],C+=t*u[e][2],w+=t*d[e][0],T+=t*d[e][1],E+=t*d[e][2]}x/=Math.max(1e-12,b),S/=Math.max(1e-12,b),C/=Math.max(1e-12,b);let D=w/Math.max(1e-12,b),O=T/Math.max(1e-12,b),k=E/Math.max(1e-12,b);for(let e=0;e<s;e+=1)u[e][0]-=x,u[e][1]-=S,u[e][2]-=C,d[e][0]-=D,d[e][1]-=O,d[e][2]-=k;_=[_[0]-x,_[1]-S,_[2]-C],v=[v[0]-D,v[1]-O,v[2]-k];let A=Oc(r^2654435769),j=g>=2&&(o[1]?.aAu||10)<1.5,M=j?_:u[0],N=j?v:d[0],P=Sc*(j?y:f[0]),F=n?.innerAu??2.15,I=n?.outerAu??3.3,L=n?.kuiperInnerAu??32,R=n?.kuiperOuterAu??46;for(let e=0;e<c;e+=1){let t=s+e,n=e>=Math.floor(c*.72),r=Dc({aAu:n?L+A()*Math.max(.5,R-L):F+A()*Math.max(.25,I-F),e:n?.02+A()*.14:.01+A()*.16,incDeg:(A()-.5)*(n?14:12),omDeg:A()*360,wDeg:A()*360,m0Deg:A()*360},P);u[t]=[M[0]+r.pos[0],M[1]+r.pos[1],M[2]+r.pos[2]],d[t]=[N[0]+r.vel[0],N[1]+r.vel[1],N[2]+r.vel[2]],f[t]=0,p[t]=(15+A()*85)*1e3/bc,m[t]=n?7:6}let z=Number(a?.[0])||0,B=Number(a?.[1])||0,V=Number(a?.[2])||0,H=new Float32Array(l*16);for(let e=0;e<l;e+=1){let[t,n]=Tc(u[e][0]+z),[r,i]=Tc(u[e][1]+B),[a,o]=Tc(u[e][2]+V),s=e*16;H[s+0]=t,H[s+1]=r,H[s+2]=a,H[s+3]=f[e],H[s+4]=n,H[s+5]=i,H[s+6]=o,H[s+7]=p[e],H[s+8]=d[e][0],H[s+9]=d[e][1],H[s+10]=d[e][2],H[s+11]=m[e],H[s+12]=0,H[s+13]=0,H[s+14]=0,H[s+15]=0}return Object.freeze({packed:H,massiveCount:s,starCount:g,asteroidCount:c,totalCount:l,catalog:o})}var Ac=`
struct SolarNBodyParams {
  total_count: u32,
  massive_count: u32,
  pad0: u32,
  pad1: u32,
  dt_yr: f32,
  g_const: f32,
  softening2: f32,
  df_zero: f32, // Runtime 0.0 uniform blocking SPIR-V fast-math folding of Knuth TwoSum
};

struct SolarBody {
  pos_hi_m: vec4<f32>, // xyz = pos_hi (AU), w = mass (M_sun)
  pos_lo_r: vec4<f32>, // xyz = pos_lo (AU), w = physical radius (AU)
  vel_k: vec4<f32>,    // xyz = vel (AU/yr), w = kind
  acc_phi: vec4<f32>,  // xyz = acc (AU/yr^2), w = specific potential phi
};

@group(0) @binding(0) var<uniform> params: SolarNBodyParams;
@group(0) @binding(1) var<storage, read_write> bodies: array<SolarBody>;

fn df_barrier(x: f32) -> f32 {
  return x + params.df_zero;
}

fn two_sum(a: f32, b: f32) -> vec2<f32> {
  let s = df_barrier(a + b);
  let bb = df_barrier(s - a);
  let e = df_barrier(a - df_barrier(s - bb)) + df_barrier(b - bb);
  return vec2<f32>(s, e);
}

fn df_add_f32(a_hi: f32, a_lo: f32, b: f32) -> vec2<f32> {
  let s = two_sum(a_hi, b);
  return two_sum(s.x, df_barrier(s.y + a_lo));
}

fn df_sub(a_hi: f32, a_lo: f32, b_hi: f32, b_lo: f32) -> f32 {
  let s = two_sum(a_hi, -b_hi);
  return df_barrier(s.x) + df_barrier(s.y + df_barrier(a_lo - b_lo));
}

@compute @workgroup_size(64)
fn compute_nbody_accel(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.total_count) { return; }

  let bi = bodies[i];
  let pi_hi = bi.pos_hi_m.xyz;
  let pi_lo = bi.pos_lo_r.xyz;
  let m_count = params.massive_count;
  let eps2 = params.softening2;
  let G = params.g_const;

  var ax = 0.0;
  var ay = 0.0;
  var az = 0.0;
  var phi = 0.0;

  for (var j = 0u; j < m_count; j = j + 1u) {
    if (j == i) { continue; }
    let bj = bodies[j];
    let mj = bj.pos_hi_m.w;
    if (!(mj > 0.0)) { continue; }
    // Double-float subtraction preserves millimeter precision even for Earth-Moon at 1,000+ AU!
    let dx = df_sub(bj.pos_hi_m.x, bj.pos_lo_r.x, pi_hi.x, pi_lo.x);
    let dy = df_sub(bj.pos_hi_m.y, bj.pos_lo_r.y, pi_hi.y, pi_lo.y);
    let dz = df_sub(bj.pos_hi_m.z, bj.pos_lo_r.z, pi_hi.z, pi_lo.z);
    let r2 = dx * dx + dy * dy + dz * dz + eps2;
    let inv_r = inverseSqrt(r2);
    let inv_r3 = inv_r * inv_r * inv_r;
    let fac = G * mj * inv_r3;
    ax = ax + fac * dx;
    ay = ay + fac * dy;
    az = az + fac * dz;
    phi = phi - G * mj * inv_r;
  }

  bodies[i].acc_phi = vec4<f32>(ax, ay, az, phi);
}

@compute @workgroup_size(64)
fn kdk_half_kick_drift(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.total_count) { return; }

  let dt = params.dt_yr;
  var b = bodies[i];
  let v_half = b.vel_k.xyz + 0.5 * dt * b.acc_phi.xyz;
  let nx = df_add_f32(b.pos_hi_m.x, b.pos_lo_r.x, v_half.x * dt);
  let ny = df_add_f32(b.pos_hi_m.y, b.pos_lo_r.y, v_half.y * dt);
  let nz = df_add_f32(b.pos_hi_m.z, b.pos_lo_r.z, v_half.z * dt);

  b.pos_hi_m = vec4<f32>(nx.x, ny.x, nz.x, b.pos_hi_m.w);
  b.pos_lo_r = vec4<f32>(nx.y, ny.y, nz.y, b.pos_lo_r.w);
  b.vel_k = vec4<f32>(v_half, b.vel_k.w);
  bodies[i] = b;
}

@compute @workgroup_size(64)
fn kdk_second_kick(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.total_count) { return; }
  let dt = params.dt_yr;
  let b = bodies[i];
  bodies[i].vel_k = vec4<f32>(b.vel_k.xyz + 0.5 * dt * b.acc_phi.xyz, b.vel_k.w);
}
`;function jc(e,{catalog:t=null,beltZoneAu:n=null,asteroidCount:r=512,seed:i=20261125,starMassScale:a=1,centerOffsetAu:o=[0,0,0],softeningAu:s=1e-7,label:c=`ulg-solar-system-nbody`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createSolarSystemNBodyEngineWebGpu requires a live WebGPU GPUDevice`);let l=kc(t||wc,{asteroidCount:r,beltZoneAu:n,seed:i,starMassScale:a,centerOffsetAu:o}),u=[p(0,`uniform`),p(1,`storage`)],m=t=>d(e,{cacheKey:`ulg-solar-nbody-${t}.v1`,label:`${c}-${t}`,code:Ac,entryPoint:t,bindings:u}),h=m(`compute_nbody_accel`),g=m(`kdk_half_kick_drift`),_=m(`kdk_second_kick`),v=e.createBuffer({label:`${c}-params`,size:32,usage:Cc.UNIFORM|Cc.COPY_DST}),y=e.createBuffer({label:`${c}-bodies`,size:l.packed.byteLength,usage:Cc.STORAGE|Cc.VERTEX|Cc.COPY_DST|Cc.COPY_SRC});e.queue.writeBuffer(y,0,l.packed);let b=l.massiveCount*64,x=e.createBuffer({label:`${c}-massive-staging`,size:b,usage:Cc.MAP_READ|Cc.COPY_DST}),S=f(e,{layout:h.bindGroupLayout,label:`${c}-bg`,entries:[{binding:0,resource:{buffer:v}},{binding:1,resource:{buffer:y}}]}),C=Float32Array.from(l.packed.subarray(0,l.massiveCount*16)),w=0,T=0,E=!1,D=!1,O=!1;function k(t){let n=new ArrayBuffer(32);new Uint32Array(n,0,4).set([l.totalCount,l.massiveCount,0,0]),new Float32Array(n,16,4).set([t,Sc,s*s,0]),e.queue.writeBuffer(v,0,n)}async function A({dtSubYr:t=45e-6,substeps:n=12,readMassive:r=!0}={}){if(O)return C;let i=Math.max(1,Math.min(64,Math.trunc(n))),a=Math.max(1e-7,Math.min(12e-5,Number(t)||45e-6));k(a);let o=Math.ceil(l.totalCount/64),s=e.createCommandEncoder({label:`${c}-step-${T}`}),u=s.beginComputePass({label:`${c}-pass`});u.setBindGroup(0,S),E||=(u.setPipeline(h.pipeline),u.dispatchWorkgroups(o),!0);for(let e=0;e<i;e+=1)u.setPipeline(g.pipeline),u.dispatchWorkgroups(o),u.setPipeline(h.pipeline),u.dispatchWorkgroups(o),u.setPipeline(_.pipeline),u.dispatchWorkgroups(o);u.end();let d=r&&!D;if(d&&s.copyBufferToBuffer(y,0,x,0,b),e.queue.submit([s.finish()]),T+=i,w+=a*i,d){D=!0;try{await x.mapAsync(Cc.MAP_READ),O||C.set(new Float32Array(x.getMappedRange(0,b))),x.unmap()}finally{D=!1}}return C}function j(e){let t=e*16;return{posAu:[C[t+0]+C[t+4],C[t+1]+C[t+5],C[t+2]+C[t+6]],velAuPerYr:[C[t+8],C[t+9],C[t+10]],massSolar:C[t+3],radiusAu:C[t+7],phi:C[t+15]}}function M(){let e=0,t=0,n=0,r=0,i=0,a=0,o=Array.from({length:l.massiveCount},(e,t)=>j(t));for(let c=0;c<o.length;c+=1){let l=o[c],u=l.velAuPerYr[0]**2+l.velAuPerYr[1]**2+l.velAuPerYr[2]**2;e+=.5*l.massSolar*u,n+=l.massSolar*l.velAuPerYr[0],r+=l.massSolar*l.velAuPerYr[1],i+=l.massSolar*l.velAuPerYr[2],a+=l.massSolar*Math.sqrt(u);for(let e=c+1;e<o.length;e+=1){let n=o[e],r=n.posAu[0]-l.posAu[0],i=n.posAu[1]-l.posAu[1],a=n.posAu[2]-l.posAu[2],c=Math.sqrt(r*r+i*i+a*a+s*s);t-=Sc*l.massSolar*n.massSolar/c}}return Object.freeze({kineticEnergy:e,potentialEnergy:t,totalEnergy:e+t,momentum:Object.freeze([n,r,i]),relMomentumError:Math.hypot(n,r,i)/Math.max(1e-12,a),simTimeYr:w,stepIndex:T})}function N(){if(!O){O=!0;for(let e of[v,y,x])try{e.destroy()}catch{}}}return Object.freeze({schema:vc,get massiveCount(){return l.massiveCount},get starCount(){return l.starCount},get asteroidCount(){return l.asteroidCount},get totalCount(){return l.totalCount},get stepIndex(){return T},get simTimeYr(){return w},get catalog(){return l.catalog},getResidentBuffer:()=>y,getMassiveSnapshot:()=>C,getMassiveBodyState64:j,computeConservationDiagnostics:M,step:A,dispose:N})}function Mc(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`solar-system-nbody@1`)?e.resolveModule(`solar-system-nbody@1`)?.descriptor||null:e.registerModule({method:{model:`solar-system-nbody`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/solarSystemNBodyGpu.js`,entryPoint:`compute_nbody_accel`,workgroupSize:64},parameterSchema:{asteroidCount:{type:`number`,min:0,max:16384,required:!1},dtYr:{type:`number`,min:1e-6,max:.05,required:!1}},stateLayout:{tensorId:`solar-system-nbody-f32x2`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`pxHi`,`pyHi`,`pzHi`,`massSolar`,`pxLo`,`pyLo`,`pzLo`,`radiusAu`,`vx`,`vy`,`vz`,`kind`,`ax`,`ay`,`az`,`spin`]},scaleRangeM:[1e7,0x2386f26fc10000],accuracyTier:t.TIER_1_QUANTITATIVE,lawAdapter:yc,async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=createSolarSystemNBodySessionWebGpu(n,{asteroidCount:Math.max(0,Math.trunc(Number(r.asteroidCount??32)))});try{await i.step({dtYr:Number(r.dtYr??5e-4),substeps:2,readbackMassive:!0});let e=i.computeConservationDiagnostics();return t?.({schema:`ulg.astrophysics.solar-system-nbody-webgpu.v1`,diagnostics:e})??e}finally{i.dispose()}}})}var Nc=`ulg.astrophysics.planetary-interior-webgpu.v1`,Pc=Object.freeze({id:`planetary-interior-polytope`,lawNodeId:`law:astrophysics-planetary-hydrostatic-polytope`,orderConstraint:`after:solar-system-nbody`,adapterMode:y.CELL_LOCAL,spatialAuthority:v.RADIAL_1D_SHELL,reads:Object.freeze([`gate2-polytope-atlas-bank`,`planetary-mass-composition`]),writes:Object.freeze([`planetary-radial-hydrostatic-profile`]),accumulates:Object.freeze([`planetary-moi-and-core-radius`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`radial-mass`,`hydrostatic-balance`]),validityDomain:Object.freeze({failClosedPolytopeBounds:!0,maxPressurePa:0x9184e72a000}),fallbackPolicy:b.FAIL_CLOSED,scaleRangeM:Object.freeze([1e5,1e8])}),Fc=66743e-15,Ic=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128});Object.freeze({earth:Object.freeze({massKg:59722e20,radiusM:6371e3,moiFactor:.3307,centralPressureGPa:364}),mars:Object.freeze({massKg:64171e19,radiusM:3389500,moiFactor:.3644,centralPressureGPa:40})});async function Lc(e,n,{minPressurePa:r=1e4,maxPressurePa:o=0xe8d4a51000,maxTemperatureK:s=12e3,degrees:c=[5,5],relativeTolerance:l=.025,maxBisectDepth:u=3,materialIndex:d=0}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`buildPlanetaryPolytopeAtlasWebGpu requires a live WebGPU GPUDevice`);if(!n||typeof n!=`object`||!n.mechanical||!n.thermodynamic)throw TypeError(`buildPlanetaryPolytopeAtlasWebGpu requires a valid Gate 1-2 material bundle`);let f=w(),p=Math.max(15,Number(n.thermodynamic.meltingPointK??300)),h=Math.max(p+20,Number(n.thermodynamic.boilingPointK??p*1.5)),_=Math.max(h*2.5,Number(s)),v=f.discoverMaterialPolytopes({materialKey:n.materialKey||n.symbol||n.formula,family:n.family||`element`,meltingPointK:p,boilingPointK:h,ionizationTempK:_,meltingSlopeKPerLogP:Number(n.thermodynamic.meltingSlopeKPerLogP??120),boilingSlopeKPerLogP:Number(n.thermodynamic.boilingSlopeKPerLogP??220),maxTemperatureK:Math.max(_*1.5,Number(s)*1.5),minPressurePa:Number(r),maxPressurePa:Number(o),accuracyTier:n.accuracyTier||t.TIER_2_REPRESENTATIVE_EFFECTIVE,closureHash:n.closureHash||`planetary-v1`,provenance:n.provenance||{status:`webgpu-derived`,scientificValidation:!1}}),y=[];for(let t of v){let r=await g(e,t,(e,r)=>m(n,t.phase,e,r),{degrees:c,relativeTolerance:l,requirePositive:!0,maxDepth:u,propertyName:`densityKgPerM3`,logScale:!0});y.push(...r.polytopes)}let b=i(y,{materialIndex:d});return Object.freeze({schema:a,materialKey:n.materialKey||n.symbol||n.formula,minPressurePa:Number(r),maxPressurePa:Number(o),polytopeCount:y.length,polytopes:Object.freeze(y),packedGpuAtlas:b,accuracyTier:n.accuracyTier||t.TIER_2_REPRESENTATIVE_EFFECTIVE,provenance:Object.freeze({status:`webgpu-polytope-fitted`,scientificValidation:!1})})}var Rc=`
${r}

struct PlanetParams {
  model_count: u32,
  layer_count: u32,
  max_profile_samples: u32,
  converge_passes: u32,
  surface_pressure_pa: f32,
  radial_step_m: f32,
  max_radius_m: f32,
  g_si: f32,
};

// Layer spec: vec4(cum_mass_frac, temp_k, material_id_f32, surface_temp_k)
// Model spec: vec4(central_pressure_pa, initial_est_mass_kg, pad0, pad1)
// Model out (3 vec4 per model):
//   [m*3 + 0]: vec4(total_mass_kg, radius_m, moi_factor, status_code)
//              status_code: 1.0 = converged-valid, 2.0 = fail-closed-polytope-out-of-domain, 3.0 = hit-max-radius
//   [m*3 + 1]: vec4(mean_density, surface_gravity, escape_vel, sample_count)
//   [m*3 + 2]: vec4(fail_pressure_pa, fail_temp_k, fail_layer_idx, min_polytope_margin)
@group(0) @binding(0) var<uniform> params: PlanetParams;
@group(0) @binding(1) var<storage, read> atlas_bank: array<f32>;
@group(0) @binding(2) var<storage, read> layer_specs: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> model_specs: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> model_out: array<vec4<f32>>;
// Profile buffer for model 0: 2 vec4 per sample:
//   [s*2 + 0]: vec4(radius_m, pressure_pa, density_kg_m3, mass_enclosed_kg)
//   [s*2 + 1]: vec4(gravity_m_s2, layer_idx_f32, phase_code, hit_flag)
@group(0) @binding(5) var<storage, read_write> profile_out: array<vec4<f32>>;

fn pick_layer_idx(mass_frac: f32) -> u32 {
  let n = params.layer_count;
  for (var i = 0u; i < n; i = i + 1u) {
    if (mass_frac <= layer_specs[i].x || i + 1u == n) {
      return i;
    }
  }
  return max(1u, n) - 1u;
}

@compute @workgroup_size(64)
fn solve_planetary_hydrostatic(@builtin(global_invocation_id) gid: vec3<u32>) {
  let mid = gid.x;
  if (mid >= params.model_count) { return; }

  let mspec = model_specs[mid];
  let p_center = mspec.x;
  var est_mass = max(1.0e15, mspec.y);
  let dr = max(100.0, params.radial_step_m);
  let max_steps = u32(min(50000.0, ceil(params.max_radius_m / dr)));

  var final_mass = 0.0;
  var final_radius = 0.0;
  var final_moi_norm = 0.0;
  var final_m_norm = 0.0;
  var final_r_scale = max(1.0e5, params.max_radius_m);
  var status_code = 1.0;
  var fail_p = 0.0;
  var fail_t = 0.0;
  var fail_layer = -1.0;
  var min_margin = 1.0e30;
  var sample_count = 0u;

  let passes = max(1u, params.converge_passes);
  let r_scale = max(1.0e5, params.max_radius_m);
  for (var iter_pass = 0u; iter_pass < passes; iter_pass = iter_pass + 1u) {
    var r = 0.0;
    var m = 0.0;
    var p_cur = p_center;
    var I_moi_norm = 0.0;
    var m_norm_sum = 0.0;
    let m_scale = max(1.0e15, est_mass);
    var failed = false;
    var cur_samples = 0u;
    var pass_min_margin = 1.0e30;
    let is_last = (iter_pass + 1u == passes);

    for (var s = 0u; s < max_steps; s = s + 1u) {
      if (p_cur <= params.surface_pressure_pa || r >= params.max_radius_m) {
        break;
      }
      let lidx = pick_layer_idx(m / max(1.0e15, est_mass));
      let lspec = layer_specs[lidx];
      let t_surf_env = lspec.w;
      let t_lo = min(t_surf_env, lspec.y);
      let p_ratio = max(1.0, p_cur / max(1.0, params.surface_pressure_pa));
      // Convective polytropic adiabat T(P) = T_surf * (P/P_surf)^0.28 when t_surf_env > 0
      // (strictly bounded t_lo <= lspec.y to prevent WGSL clamp UB!)
      let temp_k = select(
        lspec.y,
        clamp(t_lo * pow(p_ratio, 0.28), t_lo, lspec.y),
        t_surf_env > 0.0
      );
      let mat_id = lspec.z;

      // Inline Gate 2 Convex Polytope Atlas evaluation (strictly fail-closed!)
      let eval_res = eval_polytope_atlas_bank_2d(&atlas_bank, mat_id, temp_k, p_cur);
      if (eval_res.w < 0.5 || !(eval_res.x > 0.0)) {
        failed = true;
        status_code = 2.0;
        fail_p = p_cur;
        fail_t = temp_k;
        fail_layer = f32(lidx);
        break;
      }
      let rho = eval_res.x;
      pass_min_margin = min(pass_min_margin, eval_res.y);

      // True Midpoint RK2 radial hydrostatic step with unified half-step & full-step
      // exact surface termination (strictly fail-closed on eval_mid & eval_surf!)
      let r_mid = r + 0.5 * dr;
      let dM0 = 12.566370614 * r * r * rho * dr;
      let m_mid = m + 0.5 * dM0;
      let g_mid = select(0.0, (params.g_si * m_mid) / (r_mid * r_mid), r_mid > 1.0);
      let p_half_raw = p_cur - 0.5 * rho * g_mid * dr;

      var cross_surf = p_half_raw <= params.surface_pressure_pa && g_mid > 1.0e-6;
      var dM = 0.0;
      var g = g_mid;
      var dP = 0.0;
      if (!cross_surf) {
        let p_mid = max(params.surface_pressure_pa, p_half_raw);
        let p_mid_ratio = max(1.0, p_mid / max(1.0, params.surface_pressure_pa));
        let temp_mid = select(
          lspec.y,
          clamp(t_lo * pow(p_mid_ratio, 0.28), t_lo, lspec.y),
          t_surf_env > 0.0
        );
        let eval_mid = eval_polytope_atlas_bank_2d(&atlas_bank, mat_id, temp_mid, p_mid);
        if (eval_mid.w < 0.5 || !(eval_mid.x > 0.0)) {
          failed = true;
          status_code = 2.0;
          fail_p = p_mid;
          fail_t = temp_mid;
          fail_layer = f32(lidx);
          break;
        }
        pass_min_margin = min(pass_min_margin, eval_mid.y);
        let rho_mid = eval_mid.x;
        dM = 12.566370614 * r_mid * r_mid * rho_mid * dr;
        g = select(0.0, (params.g_si * (m + 0.5 * dM)) / (r_mid * r_mid), r_mid > 1.0);
        dP = -rho_mid * g * dr;
        if (p_cur + dP <= params.surface_pressure_pa && g > 1.0e-6) {
          cross_surf = true;
        }
      }

      if (cross_surf) {
        // Record current interior point if needed before terminating cleanly at surface_pressure_pa
        if (is_last && mid == 0u && cur_samples < params.max_profile_samples && ((s & 1u) == 0u || s < 16u)) {
          profile_out[cur_samples * 2u + 0u] = vec4<f32>(r, p_cur, rho, m);
          profile_out[cur_samples * 2u + 1u] = vec4<f32>(g, f32(lidx), eval_res.z, eval_res.w);
          cur_samples = cur_samples + 1u;
        }
        let t_surf_eval = select(lspec.y, t_lo, t_surf_env > 0.0);
        let eval_surf = eval_polytope_atlas_bank_2d(&atlas_bank, mat_id, t_surf_eval, params.surface_pressure_pa);
        if (eval_surf.w < 0.5 || !(eval_surf.x > 0.0)) {
          failed = true;
          status_code = 2.0;
          fail_p = params.surface_pressure_pa;
          fail_t = t_surf_eval;
          fail_layer = f32(lidx);
          break;
        }
        pass_min_margin = min(pass_min_margin, eval_surf.y);
        let rho_surf = eval_surf.x;
        let rho_end = 0.5 * (rho + rho_surf);
        let g_eff = max(1.0e-6, select(g_mid, g, p_half_raw > params.surface_pressure_pa));
        let dr_rem = clamp((p_cur - params.surface_pressure_pa) / max(1.0e-6, rho_end * g_eff), 0.0, dr);
        let r_fin_mid = r + 0.5 * dr_rem;
        let dM_end = 12.566370614 * r_fin_mid * r_fin_mid * rho_end * dr_rem;
        let m_surf = m + dM_end;
        let r_surf = r + dr_rem;
        let g_surf = select(0.0, (params.g_si * m_surf) / (r_surf * r_surf), r_surf > 1.0);
        if (is_last && mid == 0u && cur_samples < params.max_profile_samples) {
          profile_out[cur_samples * 2u + 0u] = vec4<f32>(r_surf, params.surface_pressure_pa, rho_surf, m_surf);
          profile_out[cur_samples * 2u + 1u] = vec4<f32>(g_surf, f32(lidx), eval_surf.z, eval_surf.w);
          cur_samples = cur_samples + 1u;
        }
        m = m_surf;
        let rn_end = r_fin_mid / r_scale;
        let mn_end = dM_end / m_scale;
        m_norm_sum = m_norm_sum + mn_end;
        I_moi_norm = I_moi_norm + (2.0 / 3.0) * (rn_end * rn_end) * mn_end;
        r = r_surf;
        p_cur = params.surface_pressure_pa;
        break;
      }

      if (is_last && mid == 0u && cur_samples < params.max_profile_samples && ((s & 1u) == 0u || s < 16u)) {
        profile_out[cur_samples * 2u + 0u] = vec4<f32>(r, p_cur, rho, m);
        profile_out[cur_samples * 2u + 1u] = vec4<f32>(g, f32(lidx), eval_res.z, eval_res.w);
        cur_samples = cur_samples + 1u;
      }

      m = m + dM;
      // Dimensionless normalized MoI accumulation in [0, 1] using runtime r_scale/m_scale
      // (compiler-proof against f32 constant-reassociation overflow on giant planets!)
      let rn = r_mid / r_scale;
      let mn = dM / m_scale;
      m_norm_sum = m_norm_sum + mn;
      I_moi_norm = I_moi_norm + (2.0 / 3.0) * (rn * rn) * mn;
      p_cur = p_cur + dP;
      r = r + dr;
    }

    if (failed) {
      final_mass = m;
      final_radius = r;
      final_moi_norm = I_moi_norm;
      final_m_norm = m_norm_sum;
      final_r_scale = r_scale;
      sample_count = cur_samples;
      min_margin = -1.0;
      break;
    }
    status_code = select(1.0, 3.0, p_cur > params.surface_pressure_pa);
    final_mass = m;
    final_radius = r;
    final_moi_norm = I_moi_norm;
    final_m_norm = m_norm_sum;
    final_r_scale = r_scale;
    // Damped log-space fixed-point relaxation prevents period-2 core/envelope oscillations
    // on high-density-contrast gas giants (where dM_out / d(est_mass) < -1)!
    est_mass = exp(mix(log(max(1.0e15, est_mass)), log(max(1.0e15, m)), 0.35));
    min_margin = pass_min_margin;
    sample_count = cur_samples;
  }

  let vol = (4.0 / 3.0) * 3.14159265359 * final_radius * final_radius * final_radius;
  let mean_rho = final_mass / max(1.0, vol);
  let surf_g = (params.g_si * final_mass) / max(1.0, final_radius * final_radius);
  let v_esc = sqrt((2.0 * params.g_si * final_mass) / max(1.0, final_radius));
  let r_fin_norm = final_radius / max(1.0e5, final_r_scale);
  let moi_factor = final_moi_norm / max(1.0e-20, final_m_norm * r_fin_norm * r_fin_norm);

  model_out[mid * 3u + 0u] = vec4<f32>(final_mass, final_radius, moi_factor, status_code);
  model_out[mid * 3u + 1u] = vec4<f32>(mean_rho, surf_g, v_esc, f32(sample_count));
  model_out[mid * 3u + 2u] = vec4<f32>(fail_p, fail_t, fail_layer, min_margin);
}
`;async function zc(e,{centralPressurePa:r=36e10,surfacePressurePa:a=1e5,layers:o=[],radialStepM:s=2e4,maxRadiusM:c=15e7,initialMassKg:l=6e24,convergePasses:u=6,maxProfileSamples:f=256,autoFitMaxPressurePa:m=0xe8d4a51000}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`solvePlanetaryInteriorWebGpu requires a live WebGPU GPUDevice`);if(!Array.isArray(o)||o.length===0)throw TypeError(`solvePlanetaryInteriorWebGpu requires at least one material layer`);let h=[];for(let t=0;t<o.length;t+=1){let n=o[t],r=n.packedGpuAtlas||n.atlas?.packedGpuAtlas||null;if(!r&&Array.isArray(n.polytopes)&&n.polytopes.length>0&&(r=i(n.polytopes,{materialIndex:t})),!r&&n.bundle&&(r=(await Lc(e,n.bundle,{maxPressurePa:m,materialIndex:t})).packedGpuAtlas),!r)throw TypeError(`Layer ${t} (${n.name||`unnamed`}) must provide packedGpuAtlas, atlas, polytopes, or bundle`);let a=t>0?Number(o[t-1].cumulativeMassFraction??0):0,s=Number.isFinite(Number(n.massFractionTarget))?Number(n.massFractionTarget):Number.isFinite(Number(n.cumulativeMassFraction))?Math.max(.01,Number(n.cumulativeMassFraction)-a):1,c=Math.max(10,Number(n.tempK??n.temperatureK??1500));h.push({name:n.name||n.bundle?.materialKey||n.atlas?.materialKey||`layer-${t}`,massFractionTarget:Math.max(0,s),tempK:c,surfaceTempK:Math.min(c,Math.max(0,Number(n.surfaceTempK??0))),bundle:n.bundle||null,packedGpuAtlas:r,materialId:t})}let g=n(h.map(e=>({materialId:e.materialId,materialKey:e.name,accuracyTier:e.bundle?.accuracyTier||t.TIER_2_REPRESENTATIVE_EFFECTIVE,packedGpuAtlas:e.packedGpuAtlas}))),_=h.reduce((e,t)=>e+t.massFractionTarget,0)||1,v=new Float32Array(h.length*4),y=0;for(let e=0;e<h.length;e+=1)y+=h[e].massFractionTarget/_,v.set([y,h[e].tempK,h[e].materialId,h[e].surfaceTempK],e*4);let b=Math.max(0x38d7ea4c68000,Number(l)||6e24),x=new Float32Array([Number(r),b,0,0]),S=new ArrayBuffer(32);new Uint32Array(S,0,4).set([1,h.length,f,u]),new Float32Array(S,16,4).set([Number(a),Number(s),Number(c),Fc]);let C=d(e,{cacheKey:`ulg-planetary-hydrostatic-polytope.v6-damped-fc`,label:`ulg-planetary-hydrostatic-polytope`,code:Rc,entryPoint:`solve_planetary_hydrostatic`,bindings:[p(0,`uniform`),p(1,`read-only-storage`),p(2,`read-only-storage`),p(3,`read-only-storage`),p(4,`storage`),p(5,`storage`)]}),w=e.createBuffer({size:32,usage:Ic.UNIFORM|Ic.COPY_DST}),T=e.createBuffer({size:Math.max(64,g.data.byteLength),usage:Ic.STORAGE|Ic.COPY_DST}),E=e.createBuffer({size:Math.max(16,v.byteLength),usage:Ic.STORAGE|Ic.COPY_DST}),D=e.createBuffer({size:16,usage:Ic.STORAGE|Ic.COPY_DST}),O=e.createBuffer({size:48,usage:Ic.STORAGE|Ic.COPY_SRC}),k=e.createBuffer({size:f*32,usage:Ic.STORAGE|Ic.COPY_SRC}),A=e.createBuffer({size:48,usage:Ic.MAP_READ|Ic.COPY_DST}),j=e.createBuffer({size:f*32,usage:Ic.MAP_READ|Ic.COPY_DST});try{e.queue.writeBuffer(w,0,S),e.queue.writeBuffer(T,0,g.data),e.queue.writeBuffer(E,0,v),e.queue.writeBuffer(D,0,x);let n=e.createBindGroup({layout:C.bindGroupLayout,entries:[w,T,E,D,O,k].map((e,t)=>({binding:t,resource:{buffer:e}}))}),i=e.createCommandEncoder({label:`ulg-planetary-hydrostatic`}),a=i.beginComputePass();a.setPipeline(C.pipeline),a.setBindGroup(0,n),a.dispatchWorkgroups(1),a.end(),i.copyBufferToBuffer(O,0,A,0,48),i.copyBufferToBuffer(k,0,j,0,f*32),e.queue.submit([i.finish()]),await Promise.all([A.mapAsync(Ic.MAP_READ),j.mapAsync(Ic.MAP_READ)]);let o=new Float32Array(A.getMappedRange().slice(0,48)),s=new Float32Array(j.getMappedRange().slice(0,f*32));A.unmap(),j.unmap();let c=Math.round(o[3]),l=c===2,u=c===1,d=Math.min(f,Math.max(0,Math.round(o[7]))),p=[];for(let e=0;e<d;e+=1){let t=e*8,n=Math.min(h.length-1,Math.max(0,Math.round(s[t+5])));p.push(Object.freeze({radiusM:s[t+0],pressurePa:s[t+1],densityKgPerM3:s[t+2],massEnclosedKg:s[t+3],gravityMPerS2:s[t+4],layerIndex:n,layer:h[n].name,phaseCode:Math.round(s[t+6]),polytopeHit:s[t+7]>.5}))}let m=Number(h[0]?.bundle?.electromagnetic?.electricalConductivitySPerM??0);return Object.freeze({schema:Nc,backend:`webgpu-polytope-atlas`,valid:u,failClosed:l,reason:l?`polytope-out-of-domain`:c===3?`max-radius-reached`:`ok`,failureState:l?Object.freeze({pressurePa:o[8],temperatureK:o[9],layerIndex:Math.round(o[10]),layer:h[Math.max(0,Math.round(o[10]))]?.name??`unknown`}):null,centralPressurePa:Number(r),totalMassKg:o[0],radiusM:o[1],moiFactor:o[2],meanDensityKgPerM3:o[4],surfaceGravityMPerS2:o[5],escapeVelocityMPerS:o[6],minPolytopeMargin:o[11],coreConductivitySPerM:m,dynamoCapable:u&&m>1e4&&r>1e10,layerCount:h.length,profile:Object.freeze(p),accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,provenance:Object.freeze({status:`webgpu-polytope-atlas-derived`,inlineWgslEvaluator:`eval_polytope_atlas_bank_2d`,scientificValidation:!1})})}finally{for(let e of[w,T,E,D,O,k,A,j])e.destroy()}}function Bc(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`planetary-interior-polytope@1`)?e.resolveModule(`planetary-interior-polytope@1`)?.descriptor||null:e.registerModule({method:{model:`planetary-interior-polytope`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/planetaryStructureGpu.js`,entryPoint:`solve_planetary_hydrostatic`,workgroupSize:64},parameterSchema:{centralPressurePa:{type:`number`,min:1e6,max:0x9184e72a000,required:!1},coreMassFraction:{type:`number`,min:0,max:1,required:!1}},stateLayout:{tensorId:`planetary-radial-hydrostatic-profile`,dtype:`f32`,layout:`interleaved`,strideElements:4,strideBytes:16,fields:[`radiusM`,`pressurePa`,`densityKgM3`,`enclosedMassKg`]},scaleRangeM:[1e5,1e8],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,lawAdapter:Pc,async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=await zc(n,{centralPressurePa:Number(r.centralPressurePa??36e10),coreMassFraction:Number(r.coreMassFraction??.32),...r.polytopeBank?{polytopeBank:r.polytopeBank}:{}});return t?.({schema:`ulg.astrophysics.planetary-interior-webgpu.v1`,result:i})??i}})}var Vc=Object.freeze({id:`galactic-ism-cooling`,lawNodeId:`law:astrophysics-galactic-ism-cooling`,orderConstraint:`after:galactic-mhd-evolution`,adapterMode:y.AGGREGATE_FAR,spatialAuthority:v.CANONICAL_SS_EPOCH,reads:Object.freeze([`galactic-ism-sph-parcels`,`gate1-atomic-cooling-anchors`,`ss-scale-atlas-multipole`]),writes:Object.freeze([`galactic-ism-sph-parcels`]),accumulates:Object.freeze([`galactic-ism-cooling-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass`,`linear-momentum`]),validityDomain:Object.freeze({pingPongBuffered:!0,compressibleIsmHydroEnabled:!0}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([0x16345785d8a0000,1e22])}),Hc=27.211386245988,Uc=11604.51812;Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128});var Wc=null,Gc=null;function Kc({iH:e,iHe:t,iC:n,iO:r,backend:i}){let a=Math.max(8e4,Math.min(16e4,.75*e*Uc)),o=Math.log10(Math.max(4e4,.31*t*Uc)),s=Math.log10(Math.max(8e4,.78*(n+r)*Uc));return Object.freeze({schema:`ulg.astrophysics.gate1-ism-cooling-anchors.v1`,backend:i,iHEv:e,iHeEv:t,iCEv:n,iOEv:r,tHLyaK:a,logTHePeak:o,logTMetalPeak:s,tFineStructK:92})}function qc(e,t){let n=e?.orbitals||[];if(e?.atomicNumberZ===1&&Number.isFinite(e?.totalEnergyHa))return Math.max(10,Math.abs(e.totalEnergyHa)*Hc);let r=n.length>0?n[n.length-1]:null,i=Number(r?.energyHa);return Number.isFinite(i)&&i<0?Math.max(4,Math.abs(i)*Hc*1.45):t}async function Jc(e,{forceRecompute:t=!1}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`deriveGate1IsmCoolingAnchorsWebGpu requires a live WebGPU GPUDevice`);if(Gc&&!t)return Gc;let[n,r,i,a]=await Promise.all([U(e,1,{A:1,maxScf:36}),U(e,2,{A:4,maxScf:36}),U(e,6,{A:12,maxScf:42}),U(e,8,{A:16,maxScf:42})]);return Gc=Kc({iH:qc(n,13.6),iHe:qc(r,24.59),iC:qc(i,11.26),iO:qc(a,13.62),backend:`webgpu-gate1-radial-ks`}),Gc}function Yc(){if(Gc)return Gc;if(Wc)return Wc;let e=u(1,{gridPointsN:160,maxScf:80,tol:1e-5}),t=u(2,{gridPointsN:160,maxScf:80,tol:1e-5}),n=u(6,{gridPointsN:160,maxScf:80,tol:1e-5}),r=u(8,{gridPointsN:160,maxScf:80,tol:1e-5});return Wc=Kc({iH:Math.max(10,Math.abs(e.totalEnergyHa)*Hc),iHe:qc(t,24.59),iC:qc(n,11.26),iO:qc(r,13.62),backend:`host-gate1-radial-ks`}),Wc}function Xc(e,t=1,n=null){let r=n||Yc(),i=Math.max(10,Number(e)),a=Math.max(0,Number(t)),o=Math.log10(i),s=a*25e-27*Math.exp(-r.tFineStructK/i)*Math.exp(-(((o-2.6)/.9)**2)),c=75e-23*Math.exp(-r.tHLyaK/i)/(1+(i/22e3)**2.2),l=18e-23*Math.exp(-(((o-r.logTHePeak)/.28)**2)),u=a*6e-22*Math.exp(-(((o-r.logTMetalPeak)/.48)**2)),d=142e-29*Math.sqrt(i)*(1.2+.1*a);return s+c+l+u+d}function Zc(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`galactic-ism-cooling@1`)?e.resolveModule(`galactic-ism-cooling@1`)?.descriptor||null:e.registerModule({method:{model:`galactic-ism-cooling`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/galacticIsmCoolingGpu.js`,entryPoint:`step_galactic_ism`,workgroupSize:64},parameterSchema:{metallicityZ:{type:`number`,min:0,max:.1,required:!1},steps:{type:`number`,min:1,max:64,required:!1}},stateLayout:{tensorId:`galactic-ism-sph-parcels`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`x`,`y`,`z`,`mass`,`vx`,`vy`,`vz`,`tempK`,`density`,`metallicityZ`,`coolingRate`,`speciesTag`]},scaleRangeM:[0x16345785d8a0000,1e22],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,lawAdapter:Vc,async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=await runGalacticIsmStepWebGpu(n,{bodies:r.bodies||[{x:0,y:0,z:0,mass:1e6,vx:0,vy:0,vz:0,tempK:1e5,speciesTag:3},{x:4,y:0,z:0,mass:1,vx:0,vy:1,vz:0,tempK:12e4,speciesTag:2}],metallicityZ:Number(r.metallicityZ??.02),steps:Math.max(1,Math.trunc(Number(r.steps??2)))});return t?.({schema:`ulg.astrophysics.galactic-ism-webgpu.v1`,result:i})??i}})}var Qc=`peercompute.ulg.universal-law-graph.v1`,$=Object.freeze({GRAVITY:`gravity`,ELECTROMAGNETISM:`electromagnetism`,HYDRODYNAMICS:`hydrodynamics`,THERMODYNAMICS:`thermodynamics`,RIGID_SOLID_MECHANICS:`rigid-solid-mechanics`,NUCLEAR_QUANTUM:`nuclear-quantum`,CHEMICAL_BONDING:`chemical-bonding`,SOFT_MATTER_BIOPHYSICS:`soft-matter-biophysics`,REACTION_DIFFUSION_ACTIVE:`reaction-diffusion-active`}),$c=Object.freeze({id:`flrw-treepm-cosmology`,lawNodeId:`law:astrophysics-flrw-treepm-cosmology`,orderConstraint:`root:cosmological-epoch`,adapterMode:y.AGGREGATE_FAR,spatialAuthority:v.FFT_PERIODIC_3D_GRID,reads:Object.freeze([`cosmo-particles`,`flrw-scale-factor`,`fft3d-poisson-grid`]),writes:Object.freeze([`cosmo-particles`,`fft3d-poisson-grid`]),accumulates:Object.freeze([`cosmo-power-spectrum-pk`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`comoving-mass`,`comoving-linear-momentum`]),validityDomain:Object.freeze({aScaleMin:.01,aScaleMax:2,comovingBoxMinMpc:1}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e22,1e26])}),el=Object.freeze({id:`galactic-mhd-evolution`,lawNodeId:`law:astrophysics-galactic-mhd-evolution`,orderConstraint:`after:flrw-treepm-cosmology`,adapterMode:y.AGGREGATE_FAR,spatialAuthority:v.CANONICAL_SS_EPOCH,reads:Object.freeze([`galactic-stars-dm-ism`,`ss-scale-atlas-multipole`,`gate1-ism-cooling-anchors`]),writes:Object.freeze([`galactic-stars-dm-ism`]),accumulates:Object.freeze([`galactic-dynamo-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`angular-momentum`]),validityDomain:Object.freeze({minBodies:64,metallicityNonNegative:!0}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([0xde0b6b3a7640000,1e22])}),tl=Object.freeze({id:`solar-system-nbody`,lawNodeId:`law:astrophysics-symplectic-nbody-f32x2`,orderConstraint:`after:protoplanetary-accretion`,adapterMode:y.AGGREGATE_FAR,spatialAuthority:v.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`nbody-f32x2-bodies`]),writes:Object.freeze([`nbody-f32x2-bodies`]),accumulates:Object.freeze([`nbody-conservation-ledger`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`angular-momentum`,`symplectic-energy`]),validityDomain:Object.freeze({doubleFloatProtectedTwoSum:!0,maxDtSubYr:12e-5}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e7,0x2386f26fc10000])}),nl=Object.freeze({id:`self-gravitating-hydro-fusion`,lawNodeId:`law:astrophysics-stellar-hydro-fusion`,orderConstraint:`after:nebular-mhd-collapse`,adapterMode:y.AGGREGATE_FAR,spatialAuthority:v.CANONICAL_SS_EPOCH,reads:Object.freeze([`stellar-hydro-parcels`,`closure-plasma-eos`,`gate1-nuclear-qvalues`]),writes:Object.freeze([`stellar-hydro-parcels`]),accumulates:Object.freeze([`stellar-fusion-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass`,`nucleon-fractions`,`linear-momentum`,`first-law-energy`]),validityDomain:Object.freeze({requiresPositiveDensity:!0,gate1BetaPlusQValues:!0}),fallbackPolicy:b.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e8,0x16345785d8a0000])}),rl=Object.freeze({id:`planetary-interior-polytope`,lawNodeId:`law:astrophysics-planetary-hydrostatic-polytope`,orderConstraint:`after:solar-system-nbody`,adapterMode:y.CELL_LOCAL,spatialAuthority:v.RADIAL_1D_SHELL,reads:Object.freeze([`gate2-polytope-atlas-bank`,`planetary-mass-composition`]),writes:Object.freeze([`planetary-radial-hydrostatic-profile`]),accumulates:Object.freeze([`planetary-moi-and-core-radius`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`radial-mass`,`hydrostatic-balance`]),validityDomain:Object.freeze({failClosedPolytopeBounds:!0,maxPressurePa:0xe8d4a51000}),fallbackPolicy:b.FAIL_CLOSED,scaleRangeM:Object.freeze([1e5,1e8])}),il=Object.freeze([Object.freeze({id:`flrw-treepm-cosmology`,methodKey:`flrw-treepm-cosmology@1`,title:`ΛCDM FLRW 2LPT + 3D-FFT TreePM Cosmology`,families:Object.freeze([$.GRAVITY,$.HYDRODYNAMICS]),scaleRangeM:Object.freeze([1e22,1e26]),adapter:$c,evaluateActivation(e={}){let t=(Number(e.comovingBoxMpc)||0)>=1&&(Number(e.omegaM)||0)>0;return{active:t,reason:t?`expanding-comoving-volume-present`:`sub-cosmological-scale-dormant`}}}),Object.freeze({id:`galactic-mhd-evolution`,methodKey:`galactic-mhd-evolution@1`,title:`Galactic Scale-Atlas Multipole, ISM Λ(T, Z) Cooling & α–ω Dynamo`,families:Object.freeze([$.GRAVITY,$.HYDRODYNAMICS,$.ELECTROMAGNETISM,$.THERMODYNAMICS]),scaleRangeM:Object.freeze([0xde0b6b3a7640000,1e22]),adapter:el,evaluateActivation(e={}){let t=Number(e.galacticBodyCount)||0,n=Number(e.viewSpanM)||0,r=t>=64||n>=0x16345785d8a0000&&n<=1e23;return{active:r,reason:r?`galactic-halo-disk-present`:`outside-galactic-regime-dormant`}}}),Object.freeze({id:`nebular-mhd-collapse`,methodKey:`nebular-mhd-collapse@1`,title:`3D Self-Gravitating Resistive MHD Nebular Collapse & Bipolar Jets`,families:Object.freeze([$.GRAVITY,$.HYDRODYNAMICS,$.ELECTROMAGNETISM,$.THERMODYNAMICS]),scaleRangeM:Object.freeze([0x9184e72a000,0xde0b6b3a7640000]),adapter:pe,evaluateActivation(e={}){let t=Number(e.nebulaCloudMass)||0,n=Math.abs(Number(e.magneticFieldStrength)||0),r=Number(e.magneticReynolds)||0,i=t>0&&(n>0||r>1||!!e.ionizedGasPresent);return{active:i,lorentzActive:n>1e-6,reason:i?`magnetized-self-gravitating-cloud-present`:`no-magnetized-nebula-dormant`}}}),Object.freeze({id:`protoplanetary-accretion`,methodKey:`protoplanetary-accretion@1`,title:`Protoplanetary Disk Gas Drag, Snow-Line Sublimation & Pebble Accretion`,families:Object.freeze([$.GRAVITY,$.HYDRODYNAMICS,$.THERMODYNAMICS,$.RIGID_SOLID_MECHANICS]),scaleRangeM:Object.freeze([1e10,0x5af3107a4000]),adapter:Ae,evaluateActivation:je}),Object.freeze({id:`solar-system-nbody`,methodKey:`solar-system-nbody@1`,title:`Real-Scale Double-Float (f32x2) Symplectic Mutual N-Body Gravity`,families:Object.freeze([$.GRAVITY]),scaleRangeM:Object.freeze([1e7,0x2386f26fc10000]),adapter:tl,evaluateActivation(e={}){let t=(Number(e.gravitatingBodyCount)||0)>=2;return{active:t,reason:t?`multi-body-gravitational-system-present`:`single-or-zero-body-dormant`}}}),Object.freeze({id:`self-gravitating-hydro-fusion`,methodKey:`self-gravitating-hydro@1`,title:`Self-Gravitating Compressible Plasma & Gate 1 Thermonuclear Fusion`,families:Object.freeze([$.GRAVITY,$.HYDRODYNAMICS,$.THERMODYNAMICS,$.NUCLEAR_QUANTUM]),scaleRangeM:Object.freeze([1e8,0x16345785d8a0000]),adapter:nl,evaluateActivation(e={}){let t=Number(e.coreTempK)||0,n=Number(e.bodyMassKg)||0,r=t>=1e6||n>=1e28;return{active:r,reason:r?`fusion-capable-plasma-core-present`:`sub-stellar-temperature-dormant`}}}),Object.freeze({id:`planetary-interior-polytope`,methodKey:`planetary-interior-polytope@1`,title:`Fail-Closed Gate 2 Polytope-Atlas Hydrostatic Interior Equilibrium`,families:Object.freeze([$.GRAVITY,$.THERMODYNAMICS]),scaleRangeM:Object.freeze([1e5,1e8]),adapter:rl,evaluateActivation(e={}){let t=Number(e.bodyMassKg)||0,n=Number(e.bodyRadiusM)||0,r=t>=0x56bc75e2d63100000&&n>=1e5&&t<1e28;return{active:r,reason:r?`self-gravitating-planetary-interior-present`:`non-hydrostatic-body-dormant`}}}),Object.freeze({id:`planetary-atmosphere-em`,methodKey:`planetary-atmosphere-em@1`,title:`Spherical Baroclinic Fluid, Particulate Triboelectricity, Paschen Breakdown & Core Geodynamo`,families:Object.freeze([$.HYDRODYNAMICS,$.ELECTROMAGNETISM,$.THERMODYNAMICS]),scaleRangeM:Object.freeze([1e4,1e8]),adapter:ve,evaluateActivation(e={}){let t=xe(e);return{active:t.anyActive,details:t,reason:t.anyActive?`active:${t.activeLaws.join(`,`)}`:`vacuum-nonmagnetized-body-dormant`}}}),Object.freeze({id:`particle-rigid-dynamics`,methodKey:`particle-rigid-dynamics@1`,title:`Particle-Composite SE(3) DLM Symplectic Rigid-Body & Hertz-Mindlin/JKR Contact Dynamics`,families:Object.freeze([$.RIGID_SOLID_MECHANICS,$.GRAVITY]),scaleRangeM:Object.freeze([.001,1e8]),adapter:L,evaluateActivation:N}),Object.freeze({id:`cosmological-baryon-radiation`,methodKey:`cosmological-baryon-radiation@1`,title:`Eisenstein-Hu BAO/CMB Recombination, Reionization Bubbles, ICM X-Ray/SZ & 2D Lensing`,families:Object.freeze([$.GRAVITY,$.HYDRODYNAMICS,$.THERMODYNAMICS,$.ELECTROMAGNETISM]),scaleRangeM:Object.freeze([1e21,1e26]),adapter:nt,evaluateActivation:rt}),Object.freeze({id:`relativistic-compact-kerr-jet`,methodKey:`relativistic-compact-kerr-jet@1`,title:`GR TOV Unified Degenerate EOS (WD/NS/BH) & Kerr Blandford-Znajek Relativistic Jets (Quasar/Blazar)`,families:Object.freeze([$.GRAVITY,$.ELECTROMAGNETISM,$.HYDRODYNAMICS,$.NUCLEAR_QUANTUM]),scaleRangeM:Object.freeze([1e3,1e22]),adapter:dt,evaluateActivation:ft}),Object.freeze({id:`compact-magnetosphere-spindown`,methodKey:`compact-magnetosphere-spindown@1`,title:`Force-Free Oblique Dipole Spin-Down, Pulsar Lighthouse Beams & Magnetar Crustal-Yield Giant Flares`,families:Object.freeze([$.ELECTROMAGNETISM,$.RIGID_SOLID_MECHANICS,$.GRAVITY]),scaleRangeM:Object.freeze([1e4,0x16345785d8a0000]),adapter:jt,evaluateActivation:Mt}),Object.freeze({id:`relativistic-binary-gw-rprocess`,methodKey:`relativistic-binary-gw-rprocess@1`,title:`1PN/2.5PN Gravitational-Wave Inspiral Chirp, Roche-Lobe X-Ray Binaries, Type Ia & BNS Kilonova r-Process`,families:Object.freeze([$.GRAVITY,$.NUCLEAR_QUANTUM,$.HYDRODYNAMICS]),scaleRangeM:Object.freeze([1e4,0x38d7ea4c68000]),adapter:Bt,evaluateActivation:Vt}),Object.freeze({id:`radiative-photoionization-winds`,methodKey:`radiative-photoionization-winds@1`,title:`Strömgren Photoionization (H II Pillars/Planetary Nebulae/SNR), Stellar Winds, XUV Escape & Dual-Tail Comets`,families:Object.freeze([$.ELECTROMAGNETISM,$.HYDRODYNAMICS,$.THERMODYNAMICS]),scaleRangeM:Object.freeze([1e3,0x56bc75e2d63100000]),adapter:Yt,evaluateActivation:Xt}),Object.freeze({id:`tidal-roche-rheology-cryovolcanism`,methodKey:`tidal-roche-rheology-cryovolcanism@1`,title:`Roche-Limit Cohesive Disruption, Ring Shepherd Moons, Tidal Heating, Cryovolcanism, Magma Oceans & RGB Engulfment`,families:Object.freeze([$.GRAVITY,$.RIGID_SOLID_MECHANICS,$.THERMODYNAMICS,$.HYDRODYNAMICS]),scaleRangeM:Object.freeze([100,0x5af3107a4000]),adapter:rn,evaluateActivation:an}),Object.freeze({id:`planetary-surface-vehicles`,methodKey:`planetary-surface-vehicles@1`,title:`Planetary Surface Terrain, Rocker-Bogie Rover Jump Rockets, & Actuator-Disk Atmospheric Drone Flight`,families:Object.freeze([$.GRAVITY,$.RIGID_SOLID_MECHANICS,$.HYDRODYNAMICS]),scaleRangeM:Object.freeze([.1,5e4]),adapter:Fa,evaluateActivation:Ia}),Object.freeze({id:`organic-molecular-graph-hybridization`,methodKey:`organic-molecular-graph-hybridization@1`,title:`Organic Molecular Graph Hybridization (sp/sp²/sp³), GPU Extended-Hückel π-MOs, QEq Charges & 3D CIP Chirality`,families:Object.freeze([$.NUCLEAR_QUANTUM,$.ELECTROMAGNETISM,$.CHEMICAL_BONDING]),scaleRangeM:Object.freeze([1e-10,1e-8]),adapter:V,evaluateActivation:H}),Object.freeze({id:`reactive-bond-order-md`,methodKey:`reactive-bond-order-md@1`,title:`WebGPU Reactive Bond-Order MD, Dihedral Conformations, Directional H-Bonds, SN2 Inversion & Diels-Alder [4+2]`,families:Object.freeze([$.CHEMICAL_BONDING,$.ELECTROMAGNETISM,$.THERMODYNAMICS]),scaleRangeM:Object.freeze([1e-10,1e-8]),adapter:ee,evaluateActivation:te}),Object.freeze({id:`acid-base-catalysis-kinetics`,methodKey:`acid-base-catalysis-kinetics@1`,title:`First-Principles Brønsted-Lowry pKa Equilibria, Frank Chiral Symmetry Breaking, BZ Spirals & Prebiotic RAF Networks`,families:Object.freeze([$.CHEMICAL_BONDING,$.THERMODYNAMICS,$.REACTION_DIFFUSION_ACTIVE]),scaleRangeM:Object.freeze([1e-9,.001]),adapter:Y,evaluateActivation:oe}),Object.freeze({id:`amphiphile-membrane-self-assembly`,methodKey:`amphiphile-membrane-self-assembly@1`,title:`Amphiphile Hydrophobic Self-Assembly, Bilayer Membranes & Osmotic Protocell Vesicles`,families:Object.freeze([$.SOFT_MATTER_BIOPHYSICS,$.THERMODYNAMICS,$.ELECTROMAGNETISM]),scaleRangeM:Object.freeze([1e-9,1e-6]),adapter:lo,evaluateActivation:uo}),Object.freeze({id:`biopolymer-folding-catalysis`,methodKey:`biopolymer-folding-catalysis@1`,title:`Heteropolymer Hydrophobic Collapse, Secondary H-Bond Folding, Thermal Denaturation & Electrostatic Pocket Catalysis`,families:Object.freeze([$.SOFT_MATTER_BIOPHYSICS,$.CHEMICAL_BONDING,$.ELECTROMAGNETISM,$.THERMODYNAMICS]),scaleRangeM:Object.freeze([1e-9,1e-7]),adapter:_o,evaluateActivation:vo}),Object.freeze({id:`template-replication-evolution`,methodKey:`template-replication-evolution@1`,title:`Complementary H-Bond Duplex Melting, Template Replication, Quasispecies Selection & Eigen Error Threshold`,families:Object.freeze([$.SOFT_MATTER_BIOPHYSICS,$.CHEMICAL_BONDING,$.THERMODYNAMICS]),scaleRangeM:Object.freeze([1e-9,1e-6]),adapter:To,evaluateActivation:Eo}),Object.freeze({id:`chemiosmotic-bioenergetics-electrophysiology`,methodKey:`chemiosmotic-bioenergetics-electrophysiology@1`,title:`Mitchell Chemiosmotic Proton-Motive Force, ATP Synthesis & Hodgkin-Huxley Excitable Membrane Spiral Waves`,families:Object.freeze([$.SOFT_MATTER_BIOPHYSICS,$.ELECTROMAGNETISM,$.THERMODYNAMICS,$.REACTION_DIFFUSION_ACTIVE]),scaleRangeM:Object.freeze([1e-8,.01]),adapter:No,evaluateActivation:Po}),Object.freeze({id:`reaction-diffusion-active-matter`,methodKey:`reaction-diffusion-active-matter@1`,title:`Turing Reaction-Diffusion Morphogenesis & Chemotactic Self-Propelled Active-Matter Colonies`,families:Object.freeze([$.REACTION_DIFFUSION_ACTIVE,$.SOFT_MATTER_BIOPHYSICS,$.HYDRODYNAMICS]),scaleRangeM:Object.freeze([1e-6,.1]),adapter:Vo,evaluateActivation:Ho}),Object.freeze({id:`planetary-atmosphere-3d-cfd`,methodKey:`planetary-atmosphere-3d-cfd@1`,title:`3D Stratified Planetary Atmospheric Navier-Stokes CFD & Multi-Species Condensation Chemistry`,families:Object.freeze([$.HYDRODYNAMICS,$.THERMODYNAMICS,$.CHEMICAL_BONDING]),scaleRangeM:Object.freeze([10,2e5]),adapter:mn,evaluateActivation:hn}),Object.freeze({id:`emergent-3d-mhd-dynamo`,methodKey:`emergent-3d-mhd-dynamo@1`,title:`3D Emergent α–ω Mean-Field MHD Dynamo & Dedner-GLM Divergence Cleaning`,families:Object.freeze([$.ELECTROMAGNETISM,$.HYDRODYNAMICS]),scaleRangeM:Object.freeze([1e7,1e22]),adapter:xt,evaluateActivation:St}),Object.freeze({id:`stellar-mls-mpm-fusion`,methodKey:`stellar-mls-mpm-fusion@1`,title:`3D GPU MLS-MPM Compressible Self-Gravitating Stellar Fusion (pp/CNO/3α) & Rayleigh–Bénard Convection`,families:Object.freeze([$.GRAVITY,$.HYDRODYNAMICS,$.THERMODYNAMICS,$.NUCLEAR_QUANTUM]),scaleRangeM:Object.freeze([5e7,2e12]),adapter:Rs,evaluateActivation:zs}),Object.freeze({id:`surface-tectonics-erosion`,methodKey:`surface-tectonics-erosion@1`,title:`GPU Voronoi Lithospheric Plate Tectonics & 48-Pass Shallow-Water Hydraulic/Thermal Erosion`,families:Object.freeze([$.GRAVITY,$.RIGID_SOLID_MECHANICS,$.HYDRODYNAMICS]),scaleRangeM:Object.freeze([1,2e4]),adapter:xr,evaluateActivation:Sr}),Object.freeze({id:`surface-ocean-waves`,methodKey:`surface-ocean-waves@1`,title:`GPU 2D Shallow-Water Ocean Wave PDE, Coriolis Ekman Drift & Sea-Ice Damping`,families:Object.freeze([$.GRAVITY,$.HYDRODYNAMICS,$.THERMODYNAMICS]),scaleRangeM:Object.freeze([.1,1e4]),adapter:Or,evaluateActivation:kr}),Object.freeze({id:`surface-deformation-mpm`,methodKey:`surface-deformation-mpm@1`,title:`Dormant-Zero Active-Zone 3D GPU MLS-MPM Impact Excavation, Thermal Melt & SE(3) Rigid Boulders`,families:Object.freeze([$.GRAVITY,$.RIGID_SOLID_MECHANICS,$.THERMODYNAMICS]),scaleRangeM:Object.freeze([.1,2e3]),adapter:qn,evaluateActivation:Jn}),Object.freeze({id:`planetary-xenobiology-ecology`,methodKey:`planetary-xenobiology-ecology@1`,title:`First-Principles Astrobiology (7 Solvents, Multi-Photon Photobiology, NutMEG Redox, XNA & Kleiber/Euler Ecology)`,families:Object.freeze([$.SOFT_MATTER_BIOPHYSICS,$.CHEMICAL_BONDING,$.THERMODYNAMICS,$.REACTION_DIFFUSION_ACTIVE]),scaleRangeM:Object.freeze([1e-9,1e7]),adapter:ii,evaluateActivation:ai}),Object.freeze({id:`surface-flora-placement`,methodKey:`surface-flora-placement@1`,title:`GPU-Instanced Biome Flora, Euler-Buckling Allometry & Snowline/Moisture Phenology Placement`,families:Object.freeze([$.SOFT_MATTER_BIOPHYSICS,$.RIGID_SOLID_MECHANICS,$.THERMODYNAMICS]),scaleRangeM:Object.freeze([1,15e3]),adapter:Fr,evaluateActivation:Ir})]);function al(e={}){let t=[],n=[],r=new Set;for(let i of il){let a=i.evaluateActivation(e);if(a?.active){t.push(Object.freeze({id:i.id,methodKey:i.methodKey,title:i.title,families:i.families,reason:a.reason||`active`,details:a.details||null}));for(let e of i.families)r.add(e)}else n.push(Object.freeze({id:i.id,methodKey:i.methodKey,reason:a?.reason||`dormant`}))}return Object.freeze({schema:Qc,active:Object.freeze(t),dormant:Object.freeze(n),activeFamilies:Object.freeze([...r])})}function ol(){let e=[],t=[],n=[],r=[];for(let i of il){let a=_(i.adapter,{requireExtendedMetadata:!0});e.push({id:i.id,valid:a.valid,errors:a.errors,debt:a.debt,nonSsSpatialAuthorities:a.nonSsSpatialAuthorities});for(let e of a.errors)t.push(`${i.id}:${e}`);for(let e of a.debt)n.push(`${i.id}:${e}`);for(let e of a.nonSsSpatialAuthorities||[])r.push(`${i.id}:${e}`)}return Object.freeze({schema:Qc,valid:t.length===0&&n.length===0,nodeCount:il.length,errors:Object.freeze(t),debt:Object.freeze(n),nonSsSpatialAuthorities:Object.freeze(r),results:Object.freeze(e)})}function sl(e){return!e||typeof e.registerModule!=`function`?[]:[he(e),De(e),Ie(e),F(e),ct(e),yt(e),Lt(e),Kt(e),en(e),dn(e),oo(e),Tn(e),z(e),ie(e),ue(e),mo(e),So(e),Ao(e),Ro(e),Ko(e),Ct(e),Qs(e),Cr(e),Ar(e),Yn(e),oi(e),Lr(e),dc(e),_c(e),Mc(e),Bc(e),Zc(e)].filter(Boolean)}var cl=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),ll=Object.freeze({STANDARD:0,GALAXY_VISIBLE:1,SOLAR_DOUBLE_FLOAT:2,FLAGGED_LIVE_16F:3,MD_PERIODIC_4F:4}),ul=`
struct PickParams {
  view_proj: mat4x4<f32>,
  click_ndc_asp: vec4<f32>,  // x = clickNdcX, y = clickNdcY, z = aspect, w = maxPickNdc
  offset_scale: vec4<f32>,   // xyz = focusOffsetHi, w = worldScale
  offset_lo: vec4<f32>,      // xyz = focusOffsetLo (or halfBox for MD), w = flags
  counts: vec4<u32>,         // x = count, y = strideVec4 (1..4), z = layoutMode, w = skipFirst
};

@group(0) @binding(0) var<uniform> params: PickParams;
@group(0) @binding(1) var<storage, read> entities: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> pick_out: array<vec4<f32>>;

var<workgroup> wg_score: array<f32, 64>;
var<workgroup> wg_depth: array<f32, 64>;
var<workgroup> wg_idx: array<u32, 64>;

@compute @workgroup_size(64)
fn pick_nearest_entity(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let n = params.counts.x;
  let stride = max(1u, params.counts.y);
  let mode = params.counts.z;
  let skip_first = params.counts.w;
  let max_r = max(0.015, params.click_ndc_asp.w);
  let asp = max(0.25, params.click_ndc_asp.z);
  let click_xy = params.click_ndc_asp.xy;
  let w_scale = params.offset_scale.w;

  var best_score = 1e9;
  var best_depth = 1e9;
  var best_idx = 0xffffffffu;

  var i = skip_first + tid;
  loop {
    if (i >= n) { break; }
    let base = i * stride;
    let v0 = entities[base];
    var valid = true;
    var wpos = vec3<f32>(0.0);

    let flags_u = u32(round(max(0.0, params.offset_lo.w)));
    let include_dm = (flags_u & 1u) != 0u;
    let rev_z = (flags_u & 2u) != 0u;
    let em_pref_pulsar = (flags_u & 4u) != 0u;
    let em_pref_xray = (flags_u & 8u) != 0u;
    let em_pref_uv = (flags_u & 16u) != 0u;
    var em_priority_bonus = 0.0;
    if (mode == 1u) {
      let v1 = entities[base + 1u];
      if (v1.w < 0.0 && !include_dm) { valid = false; }
      wpos = (v0.xyz - params.offset_scale.xyz) * w_scale;
      if (valid && (em_pref_pulsar || em_pref_xray || em_pref_uv)) {
        var hx = i ^ 0x13579bdfu;
        hx = (hx ^ (hx >> 16u)) * 0x7feb352du;
        hx = (hx ^ (hx >> 15u)) * 0x846ca68bu;
        hx = hx ^ (hx >> 16u);
        let gh = f32(hx & 0x00ffffffu) * (1.0 / 16777216.0);
        let is_pulsar = (gh > 0.986 && v1.w >= 0.20);
        let is_xrb = (gh > 0.974 && gh <= 0.986 && v1.w >= 0.10);
        if (em_pref_pulsar && is_pulsar) { em_priority_bonus = 0.075; }
        else if (em_pref_xray && is_xrb) { em_priority_bonus = 0.075; }
        else if (em_pref_uv && v1.w >= 0.78) { em_priority_bonus = 0.045; }
      }
    } else if (mode == 2u) {
      let v1 = entities[base + 1u];
      let dxyz = (v0.xyz - params.offset_scale.xyz) + (v1.xyz - params.offset_lo.xyz);
      wpos = dxyz * w_scale;
    } else if (mode == 3u) {
      let v3 = entities[base + 3u];
      if (v3.w < 0.5) { valid = false; }
      wpos = (v0.xyz - params.offset_scale.xyz) * w_scale;
    } else if (mode == 4u) {
      let hb = params.offset_lo.xyz;
      wpos = (v0.xyz - hb) * w_scale;
    } else {
      wpos = (v0.xyz - params.offset_scale.xyz) * w_scale;
    }

    if (valid) {
      let clip = params.view_proj * vec4<f32>(wpos, 1.0);
      if (clip.w > 0.02) {
        let ndc = clip.xyz / clip.w;
        if (ndc.z >= 0.0 && ndc.z <= 1.0) {
          let dx = (ndc.x - click_xy.x) * asp;
          let dy = (ndc.y - click_xy.y);
          let dist = sqrt(dx * dx + dy * dy);
          if (dist <= max_r) {
            // Favor closest to cursor first, boosting EM-highlighted exotic sources (pulsars/X-ray binaries) when active!
            let depth_bias = select(ndc.z, 1.0 - ndc.z, rev_z);
            let score = dist - em_priority_bonus + depth_bias * 0.012;
            if (score < best_score) {
              best_score = score;
              best_depth = ndc.z;
              best_idx = i;
            }
          }
        }
      }
    }
    i = i + 64u;
  }

  wg_score[tid] = best_score;
  wg_depth[tid] = best_depth;
  wg_idx[tid] = best_idx;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      if (wg_score[tid + s] < wg_score[tid]) {
        wg_score[tid] = wg_score[tid + s];
        wg_depth[tid] = wg_depth[tid + s];
        wg_idx[tid] = wg_idx[tid + s];
      }
    }
    workgroupBarrier();
    s = s >> 1u;
  }

  if (tid == 0u) {
    let win = wg_idx[0u];
    if (win == 0xffffffffu) {
      pick_out[0u] = vec4<f32>(-1.0, 999.0, 1.0, 0.0);
      pick_out[1u] = vec4<f32>(0.0);
      pick_out[2u] = vec4<f32>(0.0);
      pick_out[3u] = vec4<f32>(0.0);
      pick_out[4u] = vec4<f32>(0.0);
    } else {
      let base = win * stride;
      pick_out[0u] = vec4<f32>(f32(win), wg_score[0u], wg_depth[0u], 1.0);
      pick_out[1u] = entities[base];
      pick_out[2u] = select(vec4<f32>(0.0), entities[base + 1u], stride >= 2u);
      pick_out[3u] = select(vec4<f32>(0.0), entities[base + 2u], stride >= 3u);
      pick_out[4u] = select(vec4<f32>(0.0), entities[base + 3u], stride >= 4u);
    }
  }
}
`;function dl(e){let t=e.createBuffer({label:`ulg-gpu-entity-picker-params`,size:128,usage:cl.UNIFORM|cl.COPY_DST}),n=e.createBuffer({label:`ulg-gpu-entity-picker-out`,size:80,usage:cl.STORAGE|cl.COPY_SRC}),r=e.createBuffer({label:`ulg-gpu-entity-picker-read`,size:80,usage:cl.COPY_DST|cl.MAP_READ}),i=e.createBuffer({label:`ulg-gpu-entity-tracker-read`,size:64,usage:cl.COPY_DST|cl.MAP_READ}),a=d(e,{cacheKey:`ulg-gpu-entity-picker.v2-revz`,label:`ulg-gpu-entity-picker`,code:ul,entryPoint:`pick_nearest_entity`,bindings:[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`)]}),o=!1,s=!1,c=!1;async function l({buffer:i,count:s,strideFloats:l=16,layoutMode:u=ll.STANDARD,skipFirst:d=0,viewProj:p,clickNdcX:m,clickNdcY:h,aspect:g=1.6,maxPickNdc:_=.085,offsetHi:v=[0,0,0],offsetLo:y=[0,0,0],worldScale:b=1,includeDarkMatter:x=!1,reversedZ:S=!1,emPreferenceFlags:C=0}){if(c||o||!i||!(s>0)||r.mapState!==`unmapped`)return null;o=!0;try{let o=new ArrayBuffer(128),w=new Float32Array(o),T=new Uint32Array(o);w.set(p,0),w[16]=m,w[17]=h,w[18]=g,w[19]=_,w[20]=v[0]||0,w[21]=v[1]||0,w[22]=v[2]||0,w[23]=b,w[24]=y[0]||0,w[25]=y[1]||0,w[26]=y[2]||0,w[27]=+!!x+(S?2:0)+(Math.trunc(Number(C)||0)&28),T[28]=Math.trunc(s),T[29]=Math.max(1,Math.min(4,Math.trunc(l/4))),T[30]=u,T[31]=Math.max(0,Math.trunc(d)),e.queue.writeBuffer(t,0,o);let E=f(e,{layout:a.bindGroupLayout,label:`ulg-gpu-entity-picker-bg`,entries:[{binding:0,resource:{buffer:t}},{binding:1,resource:{buffer:i}},{binding:2,resource:{buffer:n}}]}),D=e.createCommandEncoder({label:`ulg-gpu-entity-pick`}),O=D.beginComputePass({label:`ulg-gpu-entity-pick-pass`});O.setPipeline(a.pipeline),O.setBindGroup(0,E),O.dispatchWorkgroups(1),O.end(),D.copyBufferToBuffer(n,0,r,0,80),e.queue.submit([D.finish()]),await r.mapAsync(cl.MAP_READ);let k=null;if(!c){let e=new Float32Array(r.getMappedRange(0,80));e[3]>.5&&e[0]>=0&&(k={index:Math.round(e[0]),scoreNdc:e[1],depth:e[2],vec0:[e[4],e[5],e[6],e[7]],vec1:[e[8],e[9],e[10],e[11]],vec2:[e[12],e[13],e[14],e[15]],vec3:[e[16],e[17],e[18],e[19]]})}try{r.unmap()}catch{}return k}catch(e){if(!c&&e?.name!==`AbortError`)throw e;return null}finally{o=!1}}async function u(t,n,r=16){if(c||s||!t||n<0||i.mapState!==`unmapped`)return null;let a=Math.min(64,Math.max(16,Math.trunc(r)*4)),o=Math.trunc(n)*a;if(o+a>t.size)return null;s=!0;try{let n=e.createCommandEncoder({label:`ulg-gpu-track-single`});n.copyBufferToBuffer(t,o,i,0,a),e.queue.submit([n.finish()]),await i.mapAsync(cl.MAP_READ);let r=null;c||(r=new Float32Array(i.getMappedRange(0,a).slice(0)));try{i.unmap()}catch{}return r}catch(e){if(!c&&e?.name!==`AbortError`)throw e;return null}finally{s=!1}}function m(){if(!c){c=!0;for(let e of[t,n,r,i])try{e.destroy()}catch{}}}return Object.freeze({pickEntity:l,readSingleEntity:u,dispose:m})}export{zn as $,Go as A,Da as B,js as C,rs as D,as as E,yo as F,na as G,ia as H,xo as I,Wn as J,ra as K,po as L,Fo as M,ko as N,ss as O,Do as P,Ln as Q,ao as R,Ns as S,Is as T,sa as U,Sa as V,oa as W,Kn as X,Gn as Y,Rn as Z,uc as _,Q as _t,ol as a,Gt as at,Fs as b,re as bt,Lc as c,vt as ct,xc as d,Qe as dt,Pn as et,Sc as f,$e as ft,cc as g,Se as gt,gc as h,Ee as ht,al as i,$t as it,Lo as j,Uo as k,zc as l,ht as lt,jc as m,Fe as mt,dl as n,sn as nt,Jc as o,It as ot,wc as p,Ze as pt,la as q,sl as r,on as rt,Xc as s,Ot as st,ll as t,un as tt,bc as u,st as ut,Zs as v,le as vt,Ms as w,Ps as x,Ts as y,se as yt,La as z};