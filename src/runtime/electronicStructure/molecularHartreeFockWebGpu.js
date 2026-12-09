// Gate 2 (Stage P2.1): WebGPU-Accelerated Molecular Electronic Structure
// (`src/runtime/electronicStructure/molecularHartreeFockWebGpu.js`).
//
// Executes molecular STO-3G RHF generalized Fock diagonalization `F C = S C ε`
// strictly on WebGPU via Gate 0B's `solveGeneralizedSymmetricEigenBatchedWebGpu`
// (Löwdin S^{-1/2} on GPU, zero CPU eigensolver!), plus a GPU compute pass
// sampling live 3D molecular electron density & HOMO/LUMO signed orbital lobes
// for real-time volumetric visualization in `elements-lab.html`.

import {
  computeBufferBinding,
  createCachedExplicitComputePipeline
} from '../webgpuComputeLayout.js';
import { solveGeneralizedSymmetricEigenBatchedWebGpu } from '../gpuMath/batchedSymmetricEigensolverGpu.js';
import {
  buildIntegrals,
  computeWibergBondOrders
} from './molecularHartreeFock.js';
import { ULG_ACCURACY_TIERS } from '../../../ulg-gpu-abi/src/materialFoundationAbi.js';

export const ULG_MOLECULAR_HF_WEBGPU_SCHEMA = 'ulg.electronic.molecular-hf-webgpu.v1';

const HA_TO_EV = 27.211386245988;
const GPU_BUFFER_USAGE = Object.freeze({
  MAP_READ: 0x01,
  COPY_SRC: 0x04,
  COPY_DST: 0x08,
  UNIFORM: 0x40,
  STORAGE: 0x80
});

const molecularVolumeWgsl = /* wgsl */ `
struct MolVolParams {
  dim: u32,
  atom_count: u32,
  mode: u32, // 0 = total electron density, 1 = HOMO signed orbital, 2 = LUMO signed orbital
  pad0: u32,
  box_half_bohr: f32,
  pad1: f32,
  pad2: f32,
  pad3: f32,
};

// Per-atom orbital envelopes:
//   atoms_pos_zeta: vec4(x, y, z, zeta_s)
//   atoms_weights:  vec4(occ_s_weight, homo_s, lumo_s, Z)
//   atoms_p_homo:   vec4(homo_px, homo_py, homo_pz, occ_p_weight)
//   atoms_p_lumo:   vec4(lumo_px, lumo_py, lumo_pz, zeta_p)
@group(0) @binding(0) var<uniform> params: MolVolParams;
@group(0) @binding(1) var<storage, read> atoms_pos_zeta: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> atoms_weights: array<vec4<f32>>;
// Output dim^3 vec4(pos_amp, neg_amp, core_norm, density)
@group(0) @binding(3) var<storage, read_write> volume_out: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> atoms_p_homo: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> atoms_p_lumo: array<vec4<f32>>;

@compute @workgroup_size(64)
fn sample_molecular_volume(@builtin(global_invocation_id) id: vec3<u32>) {
  let dim = params.dim;
  let total = dim * dim * dim;
  let idx = id.x;
  if (idx >= total) { return; }
  let ix = idx % dim;
  let iy = (idx / dim) % dim;
  let iz = idx / (dim * dim);
  let fx = ((f32(ix) + 0.5) / f32(dim)) * 2.0 - 1.0;
  let fy = ((f32(iy) + 0.5) / f32(dim)) * 2.0 - 1.0;
  let fz = ((f32(iz) + 0.5) / f32(dim)) * 2.0 - 1.0;
  let p = vec3<f32>(fx, fy, fz) * params.box_half_bohr;

  var rho_tot = 0.0;
  var psi_orb = 0.0;
  var min_r = 1e9;
  for (var a = 0u; a < params.atom_count; a = a + 1u) {
    let az = atoms_pos_zeta[a];
    let aw = atoms_weights[a];
    let ph = atoms_p_homo[a];
    let pl = atoms_p_lumo[a];
    let dvec = p - az.xyz;
    let r = length(dvec);
    min_r = min(min_r, r);
    let phi_s = exp(-az.w * r);
    let zeta_p = max(0.45, pl.w);
    let phi_p = exp(-zeta_p * r);
    // Total electron density combines contracted s + Cartesian p-shell radial envelopes
    rho_tot = rho_tot + aw.x * phi_s * phi_s + ph.w * (r * r) * phi_p * phi_p * 0.45;
    let c_s = select(aw.z, aw.y, params.mode == 1u);
    let c_p = select(pl.xyz, ph.xyz, params.mode == 1u);
    // Genuine Cartesian s + p_x*dx + p_y*dy + p_z*dz signed molecular orbital (nodal planes & pi-lobes!)
    psi_orb = psi_orb + c_s * phi_s + dot(c_p, dvec) * phi_p * 1.15;
  }
  if (params.mode == 0u) {
    let d = clamp(pow(max(0.0, rho_tot * 0.65), 0.72), 0.0, 1.0);
    let bond_glow = clamp(abs(psi_orb) * 0.85, 0.0, 1.0);
    volume_out[idx] = vec4<f32>(
      clamp(d * 0.82 + bond_glow * 0.25, 0.0, 1.0),
      clamp(d * 0.48 + bond_glow * 0.55, 0.0, 1.0),
      clamp(d * 1.05 + bond_glow * 0.35, 0.0, 1.0),
      d
    );
  } else {
    let pos_a = clamp(max(0.0, psi_orb), 0.0, 1.0);
    let neg_a = clamp(max(0.0, -psi_orb), 0.0, 1.0);
    let d = clamp(abs(psi_orb), 0.0, 1.0);
    volume_out[idx] = vec4<f32>(pos_a, neg_a, clamp(min_r / max(params.box_half_bohr, 1.0), 0.0, 1.0), d);
  }
}
`;

function nuclearRepulsionHa(atoms) {
  let e = 0;
  for (let i = 0; i < atoms.length; i += 1) {
    for (let j = i + 1; j < atoms.length; j += 1) {
      const dx = atoms[i].x - atoms[j].x;
      const dy = atoms[i].y - atoms[j].y;
      const dz = atoms[i].z - atoms[j].z;
      const r = Math.hypot(dx, dy, dz);
      if (r > 1e-8) e += (atoms[i].Z * atoms[j].Z) / r;
    }
  }
  return e;
}

function normalizeValidatedAtoms(atoms, fnName) {
  if (!Array.isArray(atoms) || atoms.length === 0) {
    throw new TypeError(`${fnName} requires non-empty atoms array`);
  }
  return atoms.map((a, idx) => {
    if (!a || typeof a !== 'object') {
      throw new TypeError(`${fnName}: atoms[${idx}] must be an object`);
    }
    const zVal = a.Z;
    if (typeof zVal !== 'number' || !Number.isFinite(zVal) || !Number.isInteger(zVal) || zVal < 1 || zVal > 118) {
      throw new RangeError(`${fnName}: atoms[${idx}].Z must be a finite integer in [1, 118] (got ${zVal})`);
    }
    const rawPos = Array.isArray(a.position) ? a.position : [a.x ?? 0, a.y ?? 0, a.z ?? 0];
    if (rawPos.length !== 3) {
      throw new RangeError(`${fnName}: atoms[${idx}] position must have 3 coordinates`);
    }
    const x = Number(rawPos[0]);
    const y = Number(rawPos[1]);
    const z = Number(rawPos[2]);
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
      throw new RangeError(`${fnName}: atoms[${idx}] has non-finite coordinates`);
    }
    const pos = [x, y, z];
    return { Z: zVal, x, y, z, position: pos };
  });
}

function selectEffectiveBasisName(normAtoms, requestedBasis = 'auto') {
  const key = String(requestedBasis || 'auto').trim().toLowerCase();
  if (key === 'valence-sto3g' || key === 'ecp-sto3g') return 'valence-sto3g';
  const hasHeavy = normAtoms.some((a) => a.Z > 18);
  if (hasHeavy) return 'valence-sto3g';
  if (key === 'auto') {
    let estBasis = 0;
    for (const a of normAtoms) estBasis += a.Z <= 2 ? 1 : (a.Z <= 10 ? 5 : 9);
    if (estBasis > 28) return 'valence-sto3g';
    return 'sto-3g';
  }
  return key;
}

/**
 * Solve closed-shell molecular RHF on WebGPU using `gpuMath` generalized
 * symmetric eigensolver (`F C = S C ε`), exact Wiberg bond orders, Mulliken
 * charges & 3D dipole vector, plus GPU 3D orbital/density volume sampling.
 * Supports ALL Z = 1..118 (all-electron STO-3G for light molecules; frozen-core
 * Slater-shielded `valence-sto3g` ECP automatically for Z > 18 or large complexes).
 */
export async function solveMoleculeRhfWebGpu(device, atoms, {
  maxScf = 35,
  tol = 1e-5,
  damping = 0.35,
  volDim = 24,
  volumeMode = 0,
  basisName = 'auto',
  charge = 0,
  sampleVolume = true,
  initialP = null,
  moonlabHamiltonian = null
} = {}) {
  if (moonlabHamiltonian && typeof moonlabHamiltonian === 'object') {
    return solveMoleculeWithMoonlabHamiltonian(atoms, moonlabHamiltonian, {
      charge,
      basisName
    });
  }
  if (!device || typeof device.createBuffer !== 'function') {
    throw new TypeError('solveMoleculeRhfWebGpu requires a live WebGPU GPUDevice');
  }
  if (typeof maxScf !== 'number' || !Number.isFinite(maxScf) || !Number.isInteger(maxScf) || maxScf <= 0) {
    throw new RangeError(`solveMoleculeRhfWebGpu requires positive integer maxScf (got ${maxScf})`);
  }
  if (typeof tol !== 'number' || !Number.isFinite(tol) || !(tol > 0)) {
    throw new RangeError(`solveMoleculeRhfWebGpu requires finite tol > 0 (got ${tol})`);
  }
  if (typeof damping !== 'number' || !Number.isFinite(damping) || damping < 0 || damping >= 1) {
    throw new RangeError(`solveMoleculeRhfWebGpu requires damping in [0, 1) (got ${damping})`);
  }
  if (sampleVolume) {
    if (typeof volDim !== 'number' || !Number.isInteger(volDim) || volDim < 1 || volDim > 256) {
      throw new RangeError(`solveMoleculeRhfWebGpu requires integer volDim in [1, 256] (got ${volDim})`);
    }
  }
  const normAtoms = normalizeValidatedAtoms(atoms, 'solveMoleculeRhfWebGpu');
  const effectiveBasis = selectEffectiveBasisName(normAtoms, basisName);
  const { basis, n, nElectrons, effCharges, S, Hcore, eri, idx, nuclearRepulsion: eNuc } = buildIntegrals(normAtoms, charge, effectiveBasis);
  const atomEffZ = Array.isArray(effCharges) && effCharges.length === normAtoms.length
    ? effCharges
    : normAtoms.map((a) => a.Z);
  const totalElectrons = nElectrons;
  const nOcc = Math.max(1, Math.min(n, Math.floor(totalElectrons / 2)));

  const sFloat = new Float32Array(n * n);
  const hFlat = new Float64Array(n * n);
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      sFloat[i * n + j] = S[i][j];
      hFlat[i * n + j] = Hcore[i][j];
    }
  }

  let P = (initialP && initialP.length === n * n)
    ? new Float64Array(initialP)
    : new Float64Array(n * n);
  let lastE = 0;
  let eigvals = new Float32Array(n);
  let C = new Float32Array(n * n);
  let scfIter = 0;

  for (let iter = 0; iter < maxScf; iter += 1) {
    scfIter = iter + 1;
    const fFlat = new Float64Array(n * n);
    for (let u = 0; u < n; u += 1) {
      for (let v = 0; v < n; v += 1) {
        let g = 0;
        for (let l = 0; l < n; l += 1) {
          for (let s = 0; s < n; s += 1) {
            const pLs = P[l * n + s];
            if (pLs === 0) continue;
            g += pLs * (eri[idx(u, v, l, s)] - 0.5 * eri[idx(u, s, l, v)]);
          }
        }
        fFlat[u * n + v] = hFlat[u * n + v] + g;
      }
    }
    const fFloat = Float32Array.from(fFlat);
    // Generalized Fock eigensolve strictly on WebGPU!
    const eig = await solveGeneralizedSymmetricEigenBatchedWebGpu(device, {
      fockMatrices: fFloat,
      overlapMatrices: sFloat,
      n,
      batchCount: 1,
      maxSweeps: 28,
      tolerance: 1e-6
    });
    eigvals = eig.eigenvalues;
    C = eig.eigenvectors;

    const Pnew = new Float64Array(n * n);
    for (let u = 0; u < n; u += 1) {
      for (let v = 0; v < n; v += 1) {
        let s = 0;
        for (let k = 0; k < Math.min(nOcc, n); k += 1) {
          s += 2 * C[u * n + k] * C[v * n + k];
        }
        Pnew[u * n + v] = (1 - damping) * s + damping * P[u * n + v];
      }
    }
    let eElec = 0;
    for (let i = 0; i < n * n; i += 1) eElec += 0.5 * Pnew[i] * (hFlat[i] + fFlat[i]);
    const eTot = eElec + eNuc;
    P = Pnew;
    if (iter > 1 && Math.abs(eTot - lastE) < tol) {
      lastE = eTot;
      break;
    }
    lastE = eTot;
  }

  const homoIdx = Math.max(0, Math.min(n - 1, nOcc - 1));
  const lumoIdx = Math.min(n - 1, nOcc);
  const homoHa = eigvals[homoIdx];
  const lumoHa = nOcc < n ? eigvals[lumoIdx] : homoHa + 0.4;
  const homoLumoGapEv = Math.max(0.1, (lumoHa - homoHa) * HA_TO_EV);

  // Mulliken atomic charges, 3D electric dipole vector (Debye), and exact Wiberg bond orders!
  const mullikenCharges = new Float64Array(normAtoms.length);
  for (let a = 0; a < normAtoms.length; a += 1) mullikenCharges[a] = atomEffZ[a];
  for (let u = 0; u < n; u += 1) {
    let ps = 0;
    for (let v = 0; v < n; v += 1) ps += P[u * n + v] * S[v][u];
    const atomIdx = basis[u].atomIndex ?? 0;
    if (atomIdx < mullikenCharges.length) mullikenCharges[atomIdx] -= ps;
  }
  let dxDip = 0; let dyDip = 0; let dzDip = 0;
  for (let a = 0; a < normAtoms.length; a += 1) {
    dxDip += mullikenCharges[a] * normAtoms[a].x;
    dyDip += mullikenCharges[a] * normAtoms[a].y;
    dzDip += mullikenCharges[a] * normAtoms[a].z;
  }
  const BOHR_E_TO_DEBYE = 2.541746;
  const dipoleVecDebye = Object.freeze([
    dxDip * BOHR_E_TO_DEBYE,
    dyDip * BOHR_E_TO_DEBYE,
    dzDip * BOHR_E_TO_DEBYE
  ]);
  const dipoleDebye = Math.hypot(dipoleVecDebye[0], dipoleVecDebye[1], dipoleVecDebye[2]);
  const { bondOrderMatrix, bonds } = computeWibergBondOrders(P, S, basis, normAtoms, n);

  if (!sampleVolume) {
    return Object.freeze({
      schema: ULG_MOLECULAR_HF_WEBGPU_SCHEMA,
      backend: 'webgpu',
      basisUsed: effectiveBasis,
      basisCount: n,
      electronCount: totalElectrons,
      atoms: Object.freeze(normAtoms.map((a) => Object.freeze({ Z: a.Z, x: a.x, y: a.y, z: a.z }))),
      scfIterations: scfIter,
      totalEnergyHa: lastE,
      nuclearRepulsionHa: eNuc,
      homoEnergyHa: homoHa,
      lumoEnergyHa: lumoHa,
      homoLumoGapEv,
      dipoleDebye,
      dipoleVecDebye,
      mullikenCharges: Array.from(mullikenCharges),
      bonds: Object.freeze(bonds),
      bondOrderMatrix,
      densityMatrix: P,
      accuracyTier: ULG_ACCURACY_TIERS.TIER_2_REPRESENTATIVE_EFFECTIVE,
      usesMoonlabHamiltonianOutput: false,
      provenance: Object.freeze({
        status: 'webgpu-derived',
        usesMoonlabHamiltonianOutput: false,
        scientificValidation: false,
        solver: effectiveBasis === 'valence-sto3g' ? 'gpumath-rhf-lowdin-valence-sto3g' : 'gpumath-rhf-lowdin-sto3g'
      })
    });
  }

  // Sample live 3D molecular electron density / HOMO-LUMO volume on WebGPU
  const volBindings = [
    computeBufferBinding(0, 'uniform'),
    computeBufferBinding(1, 'read-only-storage'),
    computeBufferBinding(2, 'read-only-storage'),
    computeBufferBinding(3, 'storage'),
    computeBufferBinding(4, 'read-only-storage'),
    computeBufferBinding(5, 'read-only-storage')
  ];
  const volPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-mol-hf-volume.v2',
    label: 'ulg-mol-hf-volume',
    code: molecularVolumeWgsl,
    entryPoint: 'sample_molecular_volume',
    bindings: volBindings
  });

  const posZeta = new Float32Array(normAtoms.length * 4);
  const weights = new Float32Array(normAtoms.length * 4);
  const pHomo = new Float32Array(normAtoms.length * 4);
  const pLumo = new Float32Array(normAtoms.length * 4);
  let maxCoord = 1.5;
  for (let a = 0; a < normAtoms.length; a += 1) {
    const at = normAtoms[a];
    maxCoord = Math.max(maxCoord, Math.hypot(at.x, at.y, at.z) + 2.5);
    const zetaS = Math.max(0.85, Math.min(2.6, 0.9 + 0.14 * Math.sqrt(at.Z)));
    posZeta[a * 4 + 0] = at.x;
    posZeta[a * 4 + 1] = at.y;
    posZeta[a * 4 + 2] = at.z;
    posZeta[a * 4 + 3] = zetaS;
    // Separate spherical s and directional Cartesian p_x, p_y, p_z MO coefficients on this atom!
    let cHomoS = 0; let cLumoS = 0; let popS = 0; let popP = 0;
    let hx = 0; let hy = 0; let hz = 0;
    let lx = 0; let ly = 0; let lz = 0;
    for (let u = 0; u < n; u += 1) {
      if ((basis[u].atomIndex ?? 0) !== a) continue;
      const lmn = basis[u].lmn || [0, 0, 0];
      const lTot = (lmn[0] || 0) + (lmn[1] || 0) + (lmn[2] || 0);
      const ch = C[u * n + homoIdx];
      const cl = C[u * n + lumoIdx];
      const pu = Math.max(0, P[u * n + u]);
      if (lTot === 0) {
        cHomoS += ch;
        cLumoS += cl;
        popS += pu;
      } else if (lTot === 1) {
        popP += pu;
        if (lmn[0] === 1) { hx += ch; lx += cl; }
        else if (lmn[1] === 1) { hy += ch; ly += cl; }
        else if (lmn[2] === 1) { hz += ch; lz += cl; }
      } else {
        popP += pu * 0.5;
      }
    }
    weights[a * 4 + 0] = Math.max(0.25, popS);
    weights[a * 4 + 1] = cHomoS;
    weights[a * 4 + 2] = cLumoS;
    weights[a * 4 + 3] = at.Z;
    pHomo[a * 4 + 0] = hx;
    pHomo[a * 4 + 1] = hy;
    pHomo[a * 4 + 2] = hz;
    pHomo[a * 4 + 3] = popP;
    pLumo[a * 4 + 0] = lx;
    pLumo[a * 4 + 1] = ly;
    pLumo[a * 4 + 2] = lz;
    pLumo[a * 4 + 3] = Math.max(0.55, zetaS * 0.78);
  }

  const volCount = volDim ** 3;
  const pData = new ArrayBuffer(32);
  new Uint32Array(pData, 0, 4).set([volDim, normAtoms.length, volumeMode, 0]);
  new Float32Array(pData, 16, 4).set([maxCoord, 0, 0, 0]);

  const allocated = [];
  const trackBuf = (desc) => {
    const b = device.createBuffer(desc);
    allocated.push(b);
    return b;
  };

  try {
    const pBuf = trackBuf({ size: 32, usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST });
    device.queue.writeBuffer(pBuf, 0, pData);
    const azBuf = trackBuf({ size: Math.max(16, posZeta.byteLength), usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST });
    device.queue.writeBuffer(azBuf, 0, posZeta);
    const wBuf = trackBuf({ size: Math.max(16, weights.byteLength), usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST });
    device.queue.writeBuffer(wBuf, 0, weights);
    const phBuf = trackBuf({ size: Math.max(16, pHomo.byteLength), usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST });
    device.queue.writeBuffer(phBuf, 0, pHomo);
    const plBuf = trackBuf({ size: Math.max(16, pLumo.byteLength), usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST });
    device.queue.writeBuffer(plBuf, 0, pLumo);
    const volBuf = trackBuf({ size: volCount * 16, usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC });
    const readVol = trackBuf({ size: volCount * 16, usage: GPU_BUFFER_USAGE.MAP_READ | GPU_BUFFER_USAGE.COPY_DST });

    const bg = device.createBindGroup({
      layout: volPipe.bindGroupLayout,
      entries: [pBuf, azBuf, wBuf, volBuf, phBuf, plBuf].map((buffer, binding) => ({ binding, resource: { buffer } }))
    });
    const enc = device.createCommandEncoder({ label: 'ulg-mol-hf-volume' });
    const pass = enc.beginComputePass({ label: 'ulg-mol-hf-volume-pass' });
    pass.setPipeline(volPipe.pipeline);
    pass.setBindGroup(0, bg);
    pass.dispatchWorkgroups(Math.ceil(volCount / 64));
    pass.end();
    enc.copyBufferToBuffer(volBuf, 0, readVol, 0, volCount * 16);
    device.queue.submit([enc.finish()]);

    await readVol.mapAsync(GPU_BUFFER_USAGE.MAP_READ);
    const volumeData = new Float32Array(readVol.getMappedRange().slice(0, volCount * 16));
    readVol.unmap();
    return Object.freeze({
      schema: ULG_MOLECULAR_HF_WEBGPU_SCHEMA,
      backend: 'webgpu',
      basisUsed: effectiveBasis,
      basisCount: n,
      electronCount: totalElectrons,
      atoms: Object.freeze(normAtoms.map((a) => Object.freeze({ Z: a.Z, x: a.x, y: a.y, z: a.z }))),
      scfIterations: scfIter,
      totalEnergyHa: lastE,
      nuclearRepulsionHa: eNuc,
      homoEnergyHa: homoHa,
      lumoEnergyHa: lumoHa,
      homoLumoGapEv,
      dipoleDebye,
      dipoleVecDebye,
      mullikenCharges: Array.from(mullikenCharges),
      bonds: Object.freeze(bonds),
      bondOrderMatrix,
      orbitalEnergiesHa: Array.from(eigvals),
      volDim,
      boxHalfBohr: maxCoord,
      volumeData,
      atomOrbitalParams: Object.freeze({
        posZeta: new Float32Array(posZeta),
        weights: new Float32Array(weights),
        pHomo: new Float32Array(pHomo),
        pLumo: new Float32Array(pLumo),
        boxHalfBohr: maxCoord,
        homoIdx,
        lumoIdx
      }),
      accuracyTier: ULG_ACCURACY_TIERS.TIER_2_REPRESENTATIVE_EFFECTIVE,
      usesMoonlabHamiltonianOutput: false,
      provenance: Object.freeze({
        status: 'webgpu-derived',
        usesMoonlabHamiltonianOutput: false,
        scientificValidation: false,
        solver: effectiveBasis === 'valence-sto3g' ? 'gpumath-rhf-lowdin-valence-sto3g' : 'gpumath-rhf-lowdin-sto3g'
      })
    });
  } finally {
    for (const b of allocated) b.destroy();
  }
}

function jacobiSymmetricEigenF64(n, Ain) {
  const A = Float64Array.from(Ain);
  const V = new Float64Array(n * n);
  for (let i = 0; i < n; i += 1) V[i * n + i] = 1.0;
  for (let sweep = 0; sweep < 60; sweep += 1) {
    let off = 0;
    for (let p = 0; p < n; p += 1) {
      for (let q = p + 1; q < n; q += 1) {
        const apq = A[p * n + q];
        off += apq * apq;
      }
    }
    if (Math.sqrt(2 * off) < 1e-13) break;
    for (let p = 0; p < n; p += 1) {
      for (let q = p + 1; q < n; q += 1) {
        const apq = A[p * n + q];
        if (Math.abs(apq) < 1e-15) continue;
        const app = A[p * n + p];
        const aqq = A[q * n + q];
        const tau = (aqq - app) / (2 * apq);
        const t = tau >= 0 ? (1 / (tau + Math.sqrt(1 + tau * tau))) : (-1 / (-tau + Math.sqrt(1 + tau * tau)));
        const cs = 1 / Math.sqrt(1 + t * t);
        const sn = t * cs;
        A[p * n + p] = app - t * apq;
        A[q * n + q] = aqq + t * apq;
        A[p * n + q] = 0;
        A[q * n + p] = 0;
        for (let r = 0; r < n; r += 1) {
          if (r === p || r === q) continue;
          const arp = A[r * n + p];
          const arq = A[r * n + q];
          const nrp = cs * arp - sn * arq;
          const nrq = sn * arp + cs * arq;
          A[r * n + p] = nrp;
          A[p * n + r] = nrp;
          A[r * n + q] = nrq;
          A[q * n + r] = nrq;
        }
        for (let r = 0; r < n; r += 1) {
          const vrp = V[r * n + p];
          const vrq = V[r * n + q];
          V[r * n + p] = cs * vrp - sn * vrq;
          V[r * n + q] = sn * vrp + cs * vrq;
        }
      }
    }
  }
  const W = new Float64Array(n);
  for (let i = 0; i < n; i += 1) W[i] = A[i * n + i];
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => W[a] - W[b]);
  const sortedW = new Float64Array(n);
  const sortedV = new Float64Array(n * n);
  for (let col = 0; col < n; col += 1) {
    const src = order[col];
    sortedW[col] = W[src];
    for (let r = 0; r < n; r += 1) sortedV[r * n + col] = V[r * n + src];
  }
  return { eigenvalues: sortedW, eigenvectors: sortedV };
}

function diagonalizeMoonlabPauliTerms(numQubits, terms) {
  const nq = Number(numQubits);
  if (!Number.isInteger(nq) || !(nq >= 1 && nq <= 8)) {
    throw new RangeError(`MoonLab exact Pauli diagonalizer supports integer 1..8 qubits (got ${numQubits})`);
  }
  if (!Array.isArray(terms) || terms.length === 0) {
    throw new TypeError('MoonLab exact Pauli diagonalizer requires non-empty terms array');
  }
  const D = 1 << nq;
  const Hre = new Float64Array(D * D);
  const Him = new Float64Array(D * D);
  for (let tIdx = 0; tIdx < terms.length; tIdx += 1) {
    const term = terms[tIdx];
    if (!term || typeof term !== 'object') {
      throw new TypeError(`Invalid Pauli term at index ${tIdx}`);
    }
    const rawPs = term.pauliString ?? term.pauli_string ?? term.pauli;
    if (typeof rawPs !== 'string' || rawPs.length !== nq) {
      throw new TypeError(`Pauli term[${tIdx}] string must have exact length ${nq} (got ${String(rawPs)})`);
    }
    const rawCoeff = term.coefficient ?? term.coeff;
    if (typeof rawCoeff !== 'number' || !Number.isFinite(rawCoeff)) {
      throw new RangeError(`Pauli term[${tIdx}] has non-finite coefficient (${rawCoeff})`);
    }
    for (let q = 0; q < nq; q += 1) {
      const op = rawPs[q];
      if (op !== 'I' && op !== 'X' && op !== 'Y' && op !== 'Z') {
        throw new TypeError(`Pauli term[${tIdx}] contains unrecognized Pauli character '${op}' in '${rawPs}'`);
      }
    }
    const coeff = rawCoeff;
    if (coeff === 0) continue;
    for (let row = 0; row < D; row += 1) {
      let col = row;
      let pr = coeff;
      let pi = 0;
      for (let q = 0; q < nq; q += 1) {
        const op = rawPs[q];
        if (op === 'I') continue;
        const shift = nq - 1 - q;
        const bit = (row >> shift) & 1;
        if (op === 'Z') {
          if (bit) { pr = -pr; pi = -pi; }
        } else if (op === 'X') {
          col ^= (1 << shift);
        } else if (op === 'Y') {
          col ^= (1 << shift);
          const nr = bit === 0 ? pi : -pi;
          const ni = bit === 0 ? -pr : pr;
          pr = nr;
          pi = ni;
        }
      }
      Hre[row * D + col] += pr;
      Him[row * D + col] += pi;
    }
  }
  let maxIm = 0;
  let hSq = 0;
  for (let i = 0; i < D; i += 1) {
    Him[i * D + i] = 0;
    hSq += Hre[i * D + i] * Hre[i * D + i];
    for (let j = i + 1; j < D; j += 1) {
      const re = 0.5 * (Hre[i * D + j] + Hre[j * D + i]);
      const im = 0.5 * (Him[i * D + j] - Him[j * D + i]);
      Hre[i * D + j] = re; Hre[j * D + i] = re;
      Him[i * D + j] = im; Him[j * D + i] = -im;
      if (Math.abs(im) > maxIm) maxIm = Math.abs(im);
      hSq += 2 * (re * re + im * im);
    }
  }
  if (maxIm <= 1e-13) {
    const { eigenvalues, eigenvectors } = jacobiSymmetricEigenF64(D, Hre);
    let resSq = 0;
    for (let r = 0; r < D; r += 1) {
      let s = 0;
      for (let k = 0; k < D; k += 1) s += Hre[r * D + k] * eigenvectors[k * D + 0];
      const d = s - eigenvalues[0] * eigenvectors[r * D + 0];
      resSq += d * d;
    }
    return {
      electronicHa: eigenvalues[0],
      firstExcitedHa: D > 1 ? eigenvalues[1] : eigenvalues[0],
      eigenvaluesHa: Array.from(eigenvalues),
      eigResidual: Math.sqrt(resSq / Math.max(hSq, 1e-30))
    };
  }
  const N = 2 * D;
  const M = new Float64Array(N * N);
  for (let i = 0; i < D; i += 1) {
    for (let j = 0; j < D; j += 1) {
      M[i * N + j] = Hre[i * D + j];
      M[i * N + (D + j)] = -Him[i * D + j];
      M[(D + i) * N + j] = Him[i * D + j];
      M[(D + i) * N + (D + j)] = Hre[i * D + j];
    }
  }
  const { eigenvalues, eigenvectors } = jacobiSymmetricEigenF64(N, M);
  // Verify exact 2N Hermitian eigenvalue doubling invariant across every pair
  const pairedEigenvalues = new Array(D);
  const eScale = Math.max(1.0, Math.abs(eigenvalues[0]), Math.abs(eigenvalues[N - 1]));
  const pairTol = 1e-6 * eScale;
  for (let k = 0; k < D; k += 1) {
    const e0 = eigenvalues[2 * k];
    const e1 = eigenvalues[2 * k + 1];
    if (!Number.isFinite(e0) || !Number.isFinite(e1) || Math.abs(e1 - e0) > pairTol) {
      throw new Error(`Hermitian 2N eigenvalue pairing invariant violated at pair ${k}: ${e0} vs ${e1}`);
    }
    pairedEigenvalues[k] = 0.5 * (e0 + e1);
  }
  let resSq = 0;
  for (let r = 0; r < D; r += 1) {
    let sr = 0; let si = 0;
    for (let k = 0; k < D; k += 1) {
      const vr = eigenvectors[k * N + 0];
      const vi = eigenvectors[(D + k) * N + 0];
      sr += Hre[r * D + k] * vr - Him[r * D + k] * vi;
      si += Hre[r * D + k] * vi + Him[r * D + k] * vr;
    }
    const dr = sr - pairedEigenvalues[0] * eigenvectors[r * N + 0];
    const di = si - pairedEigenvalues[0] * eigenvectors[(D + r) * N + 0];
    resSq += dr * dr + di * di;
  }
  return {
    electronicHa: pairedEigenvalues[0],
    firstExcitedHa: D > 1 ? pairedEigenvalues[1] : pairedEigenvalues[0],
    eigenvaluesHa: pairedEigenvalues,
    eigResidual: Math.sqrt(resSq / Math.max(hSq, 1e-30))
  };
}

/**
 * Canonical MoonLab v1.4.0 Hamiltonian integration hook replacing CPU STO-3G
 * when a MoonLab Bravyi-Kitaev (BK), Double-Factorized (DF), Tensor Hyper-Contraction
 * (THC), or Jordan-Wigner qubit Hamiltonian / pre-diagonalized TensorCore FCI
 * output is supplied.
 */
export function solveMoleculeWithMoonlabHamiltonian(atoms, moonlabHamiltonian, {
  charge = 0,
  basisName = null
} = {}) {
  if (!moonlabHamiltonian || typeof moonlabHamiltonian !== 'object') {
    throw new TypeError('solveMoleculeWithMoonlabHamiltonian requires a MoonLab v1.4.0 Hamiltonian object');
  }
  const normAtoms = normalizeValidatedAtoms(atoms, 'solveMoleculeWithMoonlabHamiltonian');
  const totalElectrons = Math.max(1, normAtoms.reduce((s, a) => s + a.Z, 0) - Math.trunc(Number(charge) || 0));
  const encoding = String(moonlabHamiltonian.encoding || moonlabHamiltonian.fermionMap || 'bravyi-kitaev').toLowerCase();
  const numQubits = Math.trunc(Number(moonlabHamiltonian.numQubits ?? moonlabHamiltonian.num_qubits ?? 0));
  const eNucRaw = Number(moonlabHamiltonian.nuclearRepulsionHa ?? moonlabHamiltonian.nuclear_repulsion);
  const eNuc = Number.isFinite(eNucRaw) ? eNucRaw : nuclearRepulsionHa(normAtoms);

  let electronicHa = Number(moonlabHamiltonian.electronicHa ?? moonlabHamiltonian.electronic_ha ?? NaN);
  let totalEnergyHa = Number(moonlabHamiltonian.totalEnergyHa ?? moonlabHamiltonian.total_energy_ha ?? NaN);
  let eigResidual = Number(moonlabHamiltonian.eigResidual ?? moonlabHamiltonian.eig_residual ?? 0);
  let firstExcitedHa = Number(moonlabHamiltonian.firstExcitedHa ?? NaN);
  let eigenvaluesHa = Array.isArray(moonlabHamiltonian.eigenvaluesHa) ? moonlabHamiltonian.eigenvaluesHa : null;

  if (!Number.isFinite(electronicHa) && !Number.isFinite(totalEnergyHa)) {
    const rawTerms = Array.isArray(moonlabHamiltonian.terms)
      ? moonlabHamiltonian.terms
      : (Array.isArray(moonlabHamiltonian.pauliTerms) ? moonlabHamiltonian.pauliTerms : null);
    if (!rawTerms || rawTerms.length === 0 || numQubits <= 0) {
      throw new TypeError('MoonLab Hamiltonian must provide either pre-solved energies or non-empty Pauli terms + numQubits');
    }
    const diag = diagonalizeMoonlabPauliTerms(numQubits, rawTerms);
    electronicHa = diag.electronicHa;
    totalEnergyHa = electronicHa + eNuc;
    firstExcitedHa = diag.firstExcitedHa;
    eigResidual = diag.eigResidual;
    eigenvaluesHa = diag.eigenvaluesHa;
  } else if (!Number.isFinite(totalEnergyHa)) {
    totalEnergyHa = electronicHa + eNuc;
  } else if (!Number.isFinite(electronicHa)) {
    electronicHa = totalEnergyHa - eNuc;
  }

  const homoHa = Number.isFinite(Number(moonlabHamiltonian.homoEnergyHa))
    ? Number(moonlabHamiltonian.homoEnergyHa)
    : (electronicHa / Math.max(1, totalElectrons));
  const lumoHa = Number.isFinite(Number(moonlabHamiltonian.lumoEnergyHa))
    ? Number(moonlabHamiltonian.lumoEnergyHa)
    : (Number.isFinite(firstExcitedHa) ? (homoHa + Math.max(0.02, firstExcitedHa - electronicHa)) : (homoHa + 0.35));
  const homoLumoGapEv = Math.max(0.05, (lumoHa - homoHa) * HA_TO_EV);
  const dipoleVecDebye = Array.isArray(moonlabHamiltonian.dipoleVecDebye)
    ? Object.freeze(moonlabHamiltonian.dipoleVecDebye.map(Number))
    : Object.freeze([0, 0, 0]);
  const dipoleDebye = Number.isFinite(Number(moonlabHamiltonian.dipoleDebye))
    ? Number(moonlabHamiltonian.dipoleDebye)
    : Math.hypot(dipoleVecDebye[0] || 0, dipoleVecDebye[1] || 0, dipoleVecDebye[2] || 0);

  return Object.freeze({
    schema: ULG_MOLECULAR_HF_WEBGPU_SCHEMA,
    backend: 'moonlab-v1.4.0',
    basisUsed: String(basisName || moonlabHamiltonian.basis || `moonlab-${encoding}`),
    encoding,
    numQubits,
    basisCount: numQubits > 0 ? Math.max(1, Math.floor(numQubits / 2)) : normAtoms.length,
    electronCount: totalElectrons,
    atoms: Object.freeze(normAtoms.map((a) => Object.freeze({ Z: a.Z, x: a.x, y: a.y, z: a.z }))),
    scfIterations: 1,
    electronicEnergyHa: electronicHa,
    totalEnergyHa,
    nuclearRepulsionHa: eNuc,
    eigResidual,
    homoEnergyHa: homoHa,
    lumoEnergyHa: lumoHa,
    homoLumoGapEv,
    dipoleDebye,
    dipoleVecDebye,
    mullikenCharges: Array.isArray(moonlabHamiltonian.mullikenCharges)
      ? [...moonlabHamiltonian.mullikenCharges]
      : new Array(normAtoms.length).fill(0),
    bonds: Object.freeze(Array.isArray(moonlabHamiltonian.bonds) ? moonlabHamiltonian.bonds : []),
    ...(eigenvaluesHa ? { eigenvaluesHa: Object.freeze(eigenvaluesHa) } : {}),
    usesMoonlabHamiltonianOutput: true,
    accuracyTier: ULG_ACCURACY_TIERS.TIER_1_QUANTITATIVE,
    provenance: Object.freeze({
      status: 'moonlab-v1.4.0-hamiltonian-derived',
      usesMoonlabHamiltonianOutput: true,
      replacedCpuSto3g: true,
      encoding,
      scientificValidation: false,
      solver: String(moonlabHamiltonian.solver || `moonlab-v1.4.0-${encoding}-fci`)
    })
  });
}

export const ULG_CI_NEB_WEBGPU_SCHEMA = 'ulg.electronic.ci-neb-webgpu.v1';

/**
 * 100% WebGPU Climbing-Image Nudged Elastic Band (CI-NEB) Transition-State
 * Barrier Finder (`climbingImageNEBWebGpu`):
 *
 * Evaluates every reaction image's electronic energy and central-difference
 * nuclear force via GPU generalized Fock diagonalization (`solveMoleculeRhfWebGpu`
 * with warm-started density matrices — ZERO CPU eigensolver!), applying the
 * Henkelman-Jónsson improved upwind tangent and climbing-image saddle inversion.
 */
export async function climbingImageNEBWebGpu(device, reactantAtoms, productAtoms, {
  nImages = 5,
  maxSteps = 5,
  springK = 0.08,
  stepSize = 0.14,
  climbStartStep = 1,
  forceTol = 0.015,
  gradH = 2.5e-3,
  maxScf = 22,
  tol = 1e-4,
  basisName = 'auto',
  oneSidedGrad = false,
  saddleOnlyGrad = false
} = {}) {
  if (!device || typeof device.createBuffer !== 'function') {
    throw new TypeError('climbingImageNEBWebGpu requires a live WebGPU GPUDevice');
  }
  if (typeof nImages !== 'number' || !Number.isInteger(nImages) || nImages < 3) {
    throw new RangeError(`climbingImageNEBWebGpu requires integer nImages >= 3 (got ${nImages})`);
  }
  if (typeof maxSteps !== 'number' || !Number.isFinite(maxSteps) || !Number.isInteger(maxSteps) || maxSteps < 1) {
    throw new RangeError(`climbingImageNEBWebGpu requires integer maxSteps >= 1 (got ${maxSteps})`);
  }
  if (typeof maxScf !== 'number' || !Number.isFinite(maxScf) || !Number.isInteger(maxScf) || maxScf < 1) {
    throw new RangeError(`climbingImageNEBWebGpu requires integer maxScf >= 1 (got ${maxScf})`);
  }
  if (typeof springK !== 'number' || !Number.isFinite(springK) || springK < 0) {
    throw new RangeError(`climbingImageNEBWebGpu requires finite springK >= 0 (got ${springK})`);
  }
  if (typeof stepSize !== 'number' || !Number.isFinite(stepSize) || !(stepSize > 0)) {
    throw new RangeError(`climbingImageNEBWebGpu requires finite stepSize > 0 (got ${stepSize})`);
  }
  if (typeof climbStartStep !== 'number' || !Number.isInteger(climbStartStep) || climbStartStep < 0) {
    throw new RangeError(`climbingImageNEBWebGpu requires integer climbStartStep >= 0 (got ${climbStartStep})`);
  }
  if (typeof forceTol !== 'number' || !Number.isFinite(forceTol) || !(forceTol > 0)) {
    throw new RangeError(`climbingImageNEBWebGpu requires finite forceTol > 0 (got ${forceTol})`);
  }
  if (typeof tol !== 'number' || !Number.isFinite(tol) || !(tol > 0)) {
    throw new RangeError(`climbingImageNEBWebGpu requires finite tol > 0 (got ${tol})`);
  }
  if (typeof gradH !== 'number' || !Number.isFinite(gradH) || !(gradH > 0)) {
    throw new RangeError(`climbingImageNEBWebGpu requires finite gradH > 0 (got ${gradH})`);
  }
  const normReactants = normalizeValidatedAtoms(reactantAtoms, 'climbingImageNEBWebGpu(reactantAtoms)');
  const normProducts = normalizeValidatedAtoms(productAtoms, 'climbingImageNEBWebGpu(productAtoms)');
  if (normReactants.length !== normProducts.length) {
    throw new RangeError(`climbingImageNEBWebGpu requires matching reactant/product atom counts (${normReactants.length} vs ${normProducts.length})`);
  }
  for (let i = 0; i < normReactants.length; i += 1) {
    if (normReactants[i].Z !== normProducts[i].Z) {
      throw new RangeError(`climbingImageNEBWebGpu atom[${i}] species mismatch (${normReactants[i].Z} vs ${normProducts[i].Z})`);
    }
  }
  const Zs = normReactants.map((a) => a.Z);
  const nAtoms = Zs.length;
  const rPos = normReactants.map((a) => a.position);
  const pPos = normProducts.map((a) => a.position);

  const images = [];
  for (let img = 0; img < nImages; img += 1) {
    const f = img / Math.max(1, nImages - 1);
    const coords = rPos.map((rp, i) => [
      rp[0] + f * (pPos[i][0] - rp[0]),
      rp[1] + f * (pPos[i][1] - rp[1]),
      rp[2] + f * (pPos[i][2] - rp[2])
    ]);
    // For interior multi-atom reaction images, gently relieve unphysical linear-interpolation nuclear overlap
    // (< 1.75 Bohr for heavy-heavy pairs, < 1.35 Bohr involving H) so CI-NEB climbs a genuine saddle rather than a core spike!
    if (img > 0 && img < nImages - 1 && nAtoms >= 3) {
      for (let pass = 0; pass < 6; pass += 1) {
        for (let a = 0; a < nAtoms; a += 1) {
          for (let b = a + 1; b < nAtoms; b += 1) {
            const minD = (Zs[a] === 1 || Zs[b] === 1) ? 1.40 : 2.15;
            let dx = coords[b][0] - coords[a][0];
            let dy = coords[b][1] - coords[a][1];
            let dz = coords[b][2] - coords[a][2];
            const d = Math.hypot(dx, dy, dz);
            if (d < minD) {
              if (d < 1e-4) { dx = 0; dy = 0.5; dz = 0.866; }
              const dn = Math.max(1e-4, Math.hypot(dx, dy, dz));
              const push = 0.52 * (minD - d);
              coords[a][0] -= (dx / dn) * push;
              coords[a][1] -= (dy / dn) * push;
              coords[a][2] -= (dz / dn) * push;
              coords[b][0] += (dx / dn) * push;
              coords[b][1] += (dy / dn) * push;
              coords[b][2] += (dz / dn) * push;
            }
          }
        }
      }
    }
    images.push(coords);
  }
  const flatSub = (A, B) => {
    const out = [];
    for (let i = 0; i < nAtoms; i += 1) {
      out.push(A[i][0] - B[i][0], A[i][1] - B[i][1], A[i][2] - B[i][2]);
    }
    return out;
  };
  const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  const norm = (a) => Math.sqrt(dot(a, a));
  const toAtomList = (coords) => coords.map((p, idx) => ({ Z: Zs[idx], position: p }));

  const cachedP = new Array(nImages).fill(null);
  let gpuRhfCalls = 0;

  async function evalEnergyAndGrad(imgIdx, coords, computeGrad) {
    const base = await solveMoleculeRhfWebGpu(device, toAtomList(coords), {
      maxScf,
      tol,
      basisName,
      sampleVolume: false,
      initialP: cachedP[imgIdx]
    });
    gpuRhfCalls += 1;
    cachedP[imgIdx] = base.densityMatrix;
    if (!computeGrad) {
      return { energyHa: base.totalEnergyHa, grad: new Array(3 * nAtoms).fill(0) };
    }
    const grad = new Array(3 * nAtoms).fill(0);
    // Use translational invariance sum_a F_a = 0 to compute atom 0 gradient from -sum_{a>0} grad_a,
    // cutting finite-difference GPU RHF calls by 1/nAtoms while remaining exact!
    const work = coords.map((p) => [...p]);
    const startAtom = nAtoms >= 2 ? 1 : 0;
    for (let a = startAtom; a < nAtoms; a += 1) {
      for (let d = 0; d < 3; d += 1) {
        const orig = work[a][d];
        work[a][d] = orig + gradH;
        const ep = (await solveMoleculeRhfWebGpu(device, toAtomList(work), {
          maxScf, tol, basisName, sampleVolume: false, initialP: cachedP[imgIdx]
        })).totalEnergyHa;
        gpuRhfCalls += 1;
        let gVal;
        if (oneSidedGrad) {
          gVal = (ep - base.totalEnergyHa) / gradH;
        } else {
          work[a][d] = orig - gradH;
          const em = (await solveMoleculeRhfWebGpu(device, toAtomList(work), {
            maxScf, tol, basisName, sampleVolume: false, initialP: cachedP[imgIdx]
          })).totalEnergyHa;
          gpuRhfCalls += 1;
          gVal = (ep - em) / (2 * gradH);
        }
        work[a][d] = orig;
        grad[a * 3 + d] = gVal;
        if (startAtom === 1) grad[d] -= gVal;
      }
    }
    return { energyHa: base.totalEnergyHa, grad };
  }

  let energies = new Array(nImages).fill(0);
  let maxForce = Infinity;
  let converged = false;
  let stepsRun = 0;

  // Evaluate fixed endpoints once on WebGPU
  const end0 = await evalEnergyAndGrad(0, images[0], false);
  const endN = await evalEnergyAndGrad(nImages - 1, images[nImages - 1], false);

  for (let step = 0; step < maxSteps; step += 1) {
    stepsRun = step + 1;
    const grads = new Array(nImages);
    energies = new Array(nImages);
    energies[0] = end0.energyHa;
    grads[0] = end0.grad;
    energies[nImages - 1] = endN.energyHa;
    grads[nImages - 1] = endN.grad;

    const computedGrad = new Array(nImages).fill(false);
    if (saddleOnlyGrad) {
      // Evaluate exact GPU RHF energy on all interior images first, then compute the
      // full 3D GPU RHF gradient strictly on the climbing transition-state image iMax!
      for (let i = 1; i < nImages - 1; i += 1) {
        const res = await evalEnergyAndGrad(i, images[i], false);
        energies[i] = res.energyHa;
        grads[i] = res.grad;
      }
      let peakIdx = 1;
      for (let i = 2; i < nImages - 1; i += 1) {
        if (energies[i] > energies[peakIdx]) peakIdx = i;
      }
      const peakRes = await evalEnergyAndGrad(peakIdx, images[peakIdx], true);
      energies[peakIdx] = peakRes.energyHa;
      grads[peakIdx] = peakRes.grad;
      computedGrad[peakIdx] = true;
    } else {
      for (let i = 1; i < nImages - 1; i += 1) {
        const res = await evalEnergyAndGrad(i, images[i], true);
        energies[i] = res.energyHa;
        grads[i] = res.grad;
        computedGrad[i] = true;
      }
    }

    let iMax = 1;
    for (let i = 2; i < nImages - 1; i += 1) {
      if (energies[i] > energies[iMax]) iMax = i;
    }
    if (saddleOnlyGrad && !computedGrad[iMax]) {
      const peakRes = await evalEnergyAndGrad(iMax, images[iMax], true);
      energies[iMax] = peakRes.energyHa;
      grads[iMax] = peakRes.grad;
      computedGrad[iMax] = true;
    }

    const computeNebForces = () => {
      const forces = new Array(nImages);
      let maxF = 0;
      for (let i = 1; i < nImages - 1; i += 1) {
        const dPlus = flatSub(images[i + 1], images[i]);
        const dMinus = flatSub(images[i], images[i - 1]);
        let tau;
        if (energies[i + 1] > energies[i] && energies[i] > energies[i - 1]) {
          tau = dPlus;
        } else if (energies[i + 1] < energies[i] && energies[i] < energies[i - 1]) {
          tau = dMinus;
        } else {
          const dEmax = Math.max(Math.abs(energies[i + 1] - energies[i]), Math.abs(energies[i - 1] - energies[i]));
          const dEmin = Math.min(Math.abs(energies[i + 1] - energies[i]), Math.abs(energies[i - 1] - energies[i]));
          tau = energies[i + 1] > energies[i - 1]
            ? dPlus.map((v, k) => v * dEmax + dMinus[k] * dEmin)
            : dPlus.map((v, k) => v * dEmin + dMinus[k] * dEmax);
        }
        const tauNorm = Math.max(1e-12, norm(tau));
        const tauHat = tau.map((v) => v / tauNorm);
        const trueForce = grads[i].map((g) => -g);
        const fPar = dot(trueForce, tauHat);

        let totalForce;
        if (step >= climbStartStep && i === iMax) {
          totalForce = trueForce.map((f, k) => f - 2 * fPar * tauHat[k]);
        } else {
          const fPerp = trueForce.map((f, k) => f - fPar * tauHat[k]);
          const fSpring = springK * (norm(dPlus) - norm(dMinus));
          totalForce = fPerp.map((f, k) => f + fSpring * tauHat[k]);
        }
        forces[i] = totalForce;
        maxF = Math.max(maxF, ...totalForce.map(Math.abs));
      }
      return { forces, maxF };
    };

    let { forces: nebForces, maxF } = computeNebForces();
    maxForce = maxF;

    if (maxForce < forceTol && step >= climbStartStep) {
      if (saddleOnlyGrad) {
        // Verify full-band interior gradients before certifying full-NEB convergence
        for (let i = 1; i < nImages - 1; i += 1) {
          if (!computedGrad[i]) {
            const fullRes = await evalEnergyAndGrad(i, images[i], true);
            energies[i] = fullRes.energyHa;
            grads[i] = fullRes.grad;
            computedGrad[i] = true;
          }
        }
        const verified = computeNebForces();
        nebForces = verified.forces;
        maxForce = verified.maxF;
      }
      if (maxForce < forceTol) {
        converged = true;
        break;
      }
    }

    const maxDisp = 0.08;
    for (let i = 1; i < nImages - 1; i += 1) {
      const f = nebForces[i];
      const fMag = Math.max(1e-12, norm(f));
      const scale = Math.min(stepSize, maxDisp / fMag);
      for (let a = 0; a < nAtoms; a += 1) {
        images[i][a][0] += scale * f[a * 3];
        images[i][a][1] += scale * f[a * 3 + 1];
        images[i][a][2] += scale * f[a * 3 + 2];
      }
    }
  }

  let saddleImageIndex = 1;
  for (let i = 2; i < nImages - 1; i += 1) {
    if (energies[i] > energies[saddleImageIndex]) saddleImageIndex = i;
  }
  return Object.freeze({
    schema: ULG_CI_NEB_WEBGPU_SCHEMA,
    backend: 'webgpu',
    gpuRhfCalls,
    images: Object.freeze(images.map((coords) => Object.freeze(coords.map((p, idx) => Object.freeze({ Z: Zs[idx], position: [...p] }))))),
    energiesHa: Object.freeze([...energies]),
    saddleImageIndex,
    transitionStateAtoms: Object.freeze(images[saddleImageIndex].map((p, idx) => Object.freeze({ Z: Zs[idx], position: [...p] }))),
    forwardBarrierHa: Math.max(0, energies[saddleImageIndex] - energies[0]),
    reverseBarrierHa: Math.max(0, energies[saddleImageIndex] - energies[nImages - 1]),
    reactionEnergyHa: energies[nImages - 1] - energies[0],
    maxForceHaPerBohr: maxForce,
    steps: stepsRun,
    converged,
    provenance: Object.freeze({
      status: 'webgpu-derived',
      solver: 'gpumath-rhf-ci-neb',
      scientificValidation: false
    })
  });
}

/**
 * Register canonical GPU Molecular Electronic Structure (`molecular-rhf-gpu@1`)
 * on ULG's `SimulationModuleRegistry` so Studio, Lab, and Triad share one solver.
 */
export function registerMolecularRhfSimulationModule(registry) {
  if (!registry || typeof registry.registerModule !== 'function') return null;
  return registry.registerModule({
    method: { model: 'molecular-rhf-gpu', version: '1' },
    kernel: {
      sourceModule: 'src/runtime/electronicStructure/molecularHartreeFockWebGpu.js',
      entryPoint: 'sample_molecular_volume',
      workgroupSize: 64,
      wgsl: molecularVolumeWgsl
    },
    parameterSchema: {
      atoms: { type: 'array' },
      basisName: { type: 'string', default: 'auto' },
      maxScf: { type: 'number', min: 4, max: 120 }
    },
    stateLayout: { tensorId: 'molecular_rhf_density_and_wiberg_bonds', dtype: 'f32', components: 4 },
    stepCapsule: async (capsule, context) => {
      const device = context?.device;
      if (!device) throw new Error('molecular-rhf-gpu@1 requires a WebGPU device');
      const p = capsule?.parameters || {};
      const res = await solveMoleculeRhfWebGpu(device, p.atoms || [], {
        basisName: p.basisName ?? 'auto',
        maxScf: p.maxScf ?? 30,
        sampleVolume: p.sampleVolume !== false
      });
      return { status: 'ok', result: res };
    }
  });
}
