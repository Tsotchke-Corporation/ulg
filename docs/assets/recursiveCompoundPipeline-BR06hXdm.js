import{Ja as e,Ua as t}from"./src-Chs76gOh.js";import{r as n}from"./molecularHartreeFockWebGpu-BdA2yJKa.js";import{$t as r,E as i,Ft as a,Pt as o,S as s,k as c,rn as l,sn as u}from"./canonicalMaterialLookup-CUqFiWcN.js";import{g as d,m as f}from"./webgpuComputeLayout-CHUyeeFd.js";var p=`peercompute.ulg.optical-resolver-webgpu.v1`,m=6582119569e-25,h=1,g=`
struct OpticalDescriptor {
  plasma_energy_ev: f32,
  damping_ev: f32,
  path_length_m: f32,
  osc_offset: f32,
  osc_count: f32,
  mode: f32,
  param0: f32,
  param1: f32,
};

struct OpticalOscillator {
  energy_ev: f32,
  damping_ev: f32,
  strength_weight: f32,
  _pad: f32,
};

struct OpticalOutputRow {
  base_r: f32,
  base_g: f32,
  base_b: f32,
  reflectance: f32,
  absorption_or_photons: f32,
  optical_depth_or_angle_deg: f32,
  opacity_or_active: f32,
  transmission: f32,
  metalness: f32,
  roughness: f32,
  cie_x: f32,
  cie_y: f32,
  cie_z: f32,
  plasma_energy_ev: f32,
  osc_count: f32,
  mode: f32,
};

struct SpectralSampleRow {
  wavelength_nm: f32,
  reflectance: f32,
  absorption_per_m: f32,
  n_re: f32,
};

@group(0) @binding(0) var<storage, read> descriptors: array<OpticalDescriptor>;
@group(0) @binding(1) var<storage, read> oscillators: array<OpticalOscillator>;
@group(0) @binding(2) var<storage, read_write> outputs: array<OpticalOutputRow>;
@group(0) @binding(3) var<storage, read_write> spectral_samples: array<SpectralSampleRow>;

const PI: f32 = 3.14159265358979323846;
const FINE_STRUCTURE_ALPHA: f32 = 0.0072973525693;
const INTERBAND_STRENGTH_SCALE: f32 = 0.36;
const NUM_WAVELENGTHS: u32 = 81u;

var<workgroup> sh_x: array<f32, 128>;
var<workgroup> sh_y: array<f32, 128>;
var<workgroup> sh_z: array<f32, 128>;
var<workgroup> sh_norm: array<f32, 128>;
var<workgroup> sh_refl: array<f32, 128>;
var<workgroup> sh_abs: array<f32, 128>;
var<workgroup> sh_peak: array<f32, 128>;
var<workgroup> sh_raw_spec: array<f32, 128>;

fn gauss_piecewise(x: f32, mu: f32, s1: f32, s2: f32) -> f32 {
  let inv_s = select(1.0 / s2, 1.0 / s1, x < mu);
  let t = (x - mu) * inv_s;
  return exp(-0.5 * t * t);
}

fn cie_x(nm: f32) -> f32 {
  return 1.056 * gauss_piecewise(nm, 599.8, 37.9, 31.0)
    + 0.362 * gauss_piecewise(nm, 442.0, 16.0, 26.7)
    - 0.065 * gauss_piecewise(nm, 501.1, 20.4, 26.2);
}

fn cie_y(nm: f32) -> f32 {
  return 0.821 * gauss_piecewise(nm, 568.8, 46.9, 40.5)
    + 0.286 * gauss_piecewise(nm, 530.9, 16.3, 31.1);
}

fn cie_z(nm: f32) -> f32 {
  return 1.217 * gauss_piecewise(nm, 437.0, 11.8, 36.0)
    + 0.681 * gauss_piecewise(nm, 459.0, 26.0, 13.8);
}

fn srgb_encode(c: f32) -> f32 {
  let x = clamp(c, 0.0, 1.0);
  if (x <= 0.0031308) {
    return 12.92 * x;
  }
  return 1.055 * pow(max(0.0, x), 1.0 / 2.4) - 0.055;
}

fn cdiv(a: vec2<f32>, b: vec2<f32>) -> vec2<f32> {
  let denom = max(b.x * b.x + b.y * b.y, 1e-30);
  return vec2<f32>(
    (a.x * b.x + a.y * b.y) / denom,
    (a.y * b.x - a.x * b.y) / denom
  );
}

@compute @workgroup_size(128, 1, 1)
fn resolve_optical_materials(
  @builtin(workgroup_id) wg_id: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let mat_idx = wg_id.x;
  let tid = lid.x;
  if (mat_idx >= arrayLength(&descriptors)) {
    return;
  }

  let desc = descriptors[mat_idx];
  let mode = u32(round(desc.mode));
  let active_wl = tid < NUM_WAVELENGTHS;
  let nm = 380.0 + 5.0 * f32(tid);
  let wy = select(0.0, cie_y(nm), active_wl);
  let wx = select(0.0, cie_x(nm), active_wl);
  let wz = select(0.0, cie_z(nm), active_wl);

  var s_resp: f32 = 0.0;
  var refl_val: f32 = 0.0;
  var abs_val: f32 = 0.0;
  var n_re_val: f32 = 1.0;
  var raw_cherenkov: f32 = 0.0;

  if (active_wl) {
    let photon_ev = 1239.841984 / nm;
    if (mode == 0u) {
      // Drude-Lorentz + spin-orbit relativistic interband dielectric
      let wp2 = desc.plasma_energy_ev * desc.plasma_energy_ev;
      var eps = vec2<f32>(1.0, 0.0) - cdiv(
        vec2<f32>(wp2, 0.0),
        vec2<f32>(photon_ev * photon_ev, photon_ev * desc.damping_ev)
      );
      let osc_start = u32(max(0.0, desc.osc_offset));
      let osc_count = u32(max(0.0, desc.osc_count));
      let osc_limit = arrayLength(&oscillators);
      for (var k: u32 = 0u; k < osc_count; k = k + 1u) {
        let idx = osc_start + k;
        if (idx >= osc_limit) { break; }
        let osc = oscillators[idx];
        let strength_ev2 = INTERBAND_STRENGTH_SCALE * wp2 * osc.strength_weight;
        eps = eps + cdiv(
          vec2<f32>(strength_ev2, 0.0),
          vec2<f32>(osc.energy_ev * osc.energy_ev - photon_ev * photon_ev, -osc.damping_ev * photon_ev)
        );
      }
      let mag = sqrt(eps.x * eps.x + eps.y * eps.y);
      let n_re = sqrt(max(0.0, 0.5 * (mag + eps.x)));
      let k_im = sqrt(max(0.0, 0.5 * (mag - eps.x)));
      let num_r = (n_re - 1.0) * (n_re - 1.0) + k_im * k_im;
      let den_r = max((n_re + 1.0) * (n_re + 1.0) + k_im * k_im, 1e-30);
      refl_val = clamp(num_r / den_r, 0.0, 1.0);
      abs_val = (4.0 * PI * k_im) / (nm * 1e-9);
      n_re_val = n_re;
      s_resp = refl_val;
    } else if (mode == 1u) {
      // Frank-Tamm Cherenkov spectral photon density d^2N/(dx dlambda)
      let beta = desc.param0;
      let n_ior = max(1.0, desc.param1);
      let z_charge = desc.plasma_energy_ev;
      let sin2 = select(-1.0, 1.0 - 1.0 / (beta * beta * n_ior * n_ior), beta > 0.0);
      if (sin2 > 0.0) {
        let lam_m = nm * 1e-9;
        raw_cherenkov = ((2.0 * PI * FINE_STRUCTURE_ALPHA * z_charge * z_charge) / (lam_m * lam_m)) * sin2;
      }
      abs_val = raw_cherenkov * 5e-9; // photons per meter in this 5 nm bin
      n_re_val = n_ior;
    } else {
      // Mode 2: Band-gap Beer-Lambert transmission with Herve-Vandamme refractive index & exact Fresnel R0
      let gap_ev = max(0.0, desc.param0);
      let density_cross = desc.param1;
      let osc_frac = select(0.0, clamp((photon_ev - gap_ev) / max(1.0, photon_ev), 0.0, 1.0), photon_ev > gap_ev);
      abs_val = density_cross * osc_frac;
      let hv_n = sqrt(1.0 + (13.6 / (gap_ev + 3.47)) * (13.6 / (gap_ev + 3.47)));
      let n_derived = select(clamp(hv_n, 1.0, 4.5), max(1.0, desc.plasma_energy_ev), desc.plasma_energy_ev > 1.0);
      let r_num = (n_derived - 1.0) * (n_derived - 1.0);
      let r_den = max((n_derived + 1.0) * (n_derived + 1.0), 1e-12);
      n_re_val = n_derived;
      refl_val = clamp(r_num / r_den, 0.0, 1.0);
      s_resp = exp(-min(80.0, abs_val * max(0.0, desc.path_length_m)));
    }
  }

  // For Cherenkov mode, first reduce peak spectrum across the workgroup so s_resp = raw / peak
  sh_raw_spec[tid] = raw_cherenkov;
  sh_peak[tid] = raw_cherenkov;
  workgroupBarrier();

  for (var stride: u32 = 64u; stride > 0u; stride = stride >> 1u) {
    if (tid < stride) {
      sh_peak[tid] = max(sh_peak[tid], sh_peak[tid + stride]);
    }
    workgroupBarrier();
  }

  if (mode == 1u && active_wl) {
    let peak = sh_peak[0];
    s_resp = select(0.0, clamp(sh_raw_spec[tid] / peak, 0.0, 1.0), peak > 0.0);
    refl_val = s_resp;
  }

  // Write the 9 canonical spectral sample slots: indices 0, 10, 20, ..., 80 -> 380, 430, ..., 780 nm
  if (active_wl && (tid % 10u) == 0u) {
    let sample_idx = tid / 10u;
    let out_sample = mat_idx * 9u + sample_idx;
    if (out_sample < arrayLength(&spectral_samples)) {
      spectral_samples[out_sample] = SpectralSampleRow(nm, refl_val, abs_val, n_re_val);
    }
  }

  sh_x[tid] = s_resp * wx;
  sh_y[tid] = s_resp * wy;
  sh_z[tid] = s_resp * wz;
  sh_norm[tid] = wy;
  sh_refl[tid] = refl_val * wy;
  sh_abs[tid] = select(abs_val * wy, abs_val, mode == 1u);
  workgroupBarrier();

  for (var stride: u32 = 64u; stride > 0u; stride = stride >> 1u) {
    if (tid < stride) {
      sh_x[tid] = sh_x[tid] + sh_x[tid + stride];
      sh_y[tid] = sh_y[tid] + sh_y[tid + stride];
      sh_z[tid] = sh_z[tid] + sh_z[tid + stride];
      sh_norm[tid] = sh_norm[tid] + sh_norm[tid + stride];
      sh_refl[tid] = sh_refl[tid] + sh_refl[tid + stride];
      sh_abs[tid] = sh_abs[tid] + sh_abs[tid + stride];
    }
    workgroupBarrier();
  }

  if (tid == 0u) {
    let norm = max(sh_norm[0], 1e-30);
    let X = sh_x[0] / norm;
    let Y = sh_y[0] / norm;
    let Z = sh_z[0] / norm;
    let lin_r = 3.2406 * X - 1.5372 * Y - 0.4986 * Z;
    let lin_g = -0.9689 * X + 1.8758 * Y + 0.0415 * Z;
    let lin_b = 0.0557 * X - 0.2040 * Y + 1.0570 * Z;
    var base_r = srgb_encode(max(0.0, lin_r));
    var base_g = srgb_encode(max(0.0, lin_g));
    var base_b = srgb_encode(max(0.0, lin_b));
    let mean_refl = sh_refl[0] / norm;
    var abs_or_photons = select(sh_abs[0] / norm, sh_abs[0], mode == 1u);
    var depth_or_angle: f32 = 0.0;
    var opacity_or_active: f32 = 0.0;
    var transmission: f32 = 1.0;
    var metalness: f32 = 0.0;
    var roughness: f32 = 0.32;

    if (mode == 1u) {
      let peak = sh_peak[0];
      let is_active = peak > 0.0 && abs_or_photons > 0.0;
      if (is_active) {
        let beta = desc.param0;
        let n_ior = max(1.0, desc.param1);
        let cos_t = clamp(1.0 / max(beta * n_ior, 1e-12), -1.0, 1.0);
        depth_or_angle = acos(cos_t) * (180.0 / PI);
        opacity_or_active = 1.0;
      } else {
        base_r = 0.0;
        base_g = 0.0;
        base_b = 0.0;
        abs_or_photons = 0.0;
        depth_or_angle = 0.0;
        opacity_or_active = 0.0;
      }
      roughness = 0.1;
    } else {
      depth_or_angle = abs_or_photons * max(0.0, desc.path_length_m);
      opacity_or_active = select(0.0, 1.0 - exp(-min(80.0, depth_or_angle)), depth_or_angle > 0.0);
      transmission = exp(-min(80.0, depth_or_angle));
      if (mode == 0u) {
        metalness = select(opacity_or_active, 1.0, opacity_or_active > 0.5);
        roughness = 0.32;
      } else {
        metalness = 0.0;
        roughness = 0.4;
      }
    }

    outputs[mat_idx] = OpticalOutputRow(
      base_r, base_g, base_b, mean_refl,
      abs_or_photons, depth_or_angle, opacity_or_active, transmission,
      metalness, roughness, X, Y, Z,
      desc.plasma_energy_ev, desc.osc_count, desc.mode
    );
  }
}
`;function _(e){let t=2166136261,n=2654435769;for(let r=0;r<e.length;r+=1){let i=e.charCodeAt(r);t=Math.imul(t^i,16777619)>>>0,n=Math.imul(n^i+r,2246822507)>>>0}return`wgsl-fnv1a64:${t.toString(16).padStart(8,`0`)}${n.toString(16).padStart(8,`0`)}`}var v=_(g),y=new WeakMap;function b(e){let t=y.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg-optical-resolver-wgsl`,code:g}),r=e.createBindGroupLayout({label:`ulg-optical-resolver-bgl`,entries:[{binding:0,visibility:4,buffer:{type:`read-only-storage`}},{binding:1,visibility:4,buffer:{type:`read-only-storage`}},{binding:2,visibility:4,buffer:{type:`storage`}},{binding:3,visibility:4,buffer:{type:`storage`}}]}),i=e.createPipelineLayout({label:`ulg-optical-resolver-pl`,bindGroupLayouts:[r]});return t={pipeline:e.createComputePipeline({label:`ulg-optical-resolver-pipeline`,layout:i,compute:{module:n,entryPoint:`resolve_optical_materials`}}),bindGroupLayout:r},y.set(e,t),t}function x(e=[]){let t=Array.isArray(e)?e:[],n=new Float32Array(Math.max(1,t.length)*8),r=[],i=Array(t.length).fill(`none`);for(let e=0;e<t.length;e+=1){let s=t[e]||{},c=Number.isInteger(s.mode)?s.mode:0,l=e*8;if(c===0){let t=Number.isFinite(s.plasmaRadPerS)?s.plasmaRadPerS:o(Math.max(1e10,Number(s.conductionElectronDensityPerM3)||1e28)),c=Number.isFinite(s.plasmaEnergyEv)?s.plasmaEnergyEv:m*t,u=Number.isFinite(s.dampingEv)?s.dampingEv:c/30,d=Array.isArray(s.interbandOscillators),f=d?s.interbandOscillators:s.atomicNumberZ?a({atomicNumberZ:s.atomicNumberZ,conductionElectronDensityPerM3:s.conductionElectronDensityPerM3,options:s.interbandOptions||{}}):[];i[e]=d?`caller-supplied`:s.atomicNumberZ?`cpu-radial-ks-interband`:`drude-only`;let p=r.length;for(let e of f)r.push([Number(e.energyEv)||0,Number(e.dampingEv)||.22,Number(e.strengthWeight)||0,0]);n[l+0]=c,n[l+1]=u,n[l+2]=Number.isFinite(s.pathLengthM)?s.pathLengthM:.3,n[l+3]=p,n[l+4]=f.length,n[l+5]=0,n[l+6]=0,n[l+7]=0}else if(c===1){let t=Number.isFinite(Number(s.refractiveIndex))&&Number(s.refractiveIndex)>=1?Number(s.refractiveIndex):1;n[l+0]=Number.isFinite(s.chargeZ)?s.chargeZ:1,n[l+1]=0,n[l+2]=0,n[l+3]=0,n[l+4]=0,n[l+5]=1,n[l+6]=Math.max(0,Math.min(.9999999,Number(s.beta)||0)),n[l+7]=t,i[e]=`frank-tamm-webgpu`}else{let t=Number.isFinite(Number(s.refractiveIndex??s.ior))&&Number(s.refractiveIndex??s.ior)>1?Number(s.refractiveIndex??s.ior):0;n[l+0]=t,n[l+1]=0,n[l+2]=Number.isFinite(s.pathLengthM)?s.pathLengthM:.3,n[l+3]=0,n[l+4]=0,n[l+5]=2,n[l+6]=Math.max(0,Number(s.electronicGapEv)||0),n[l+7]=Math.max(0,Number(s.densityCrossSectionPerM)||0),i[e]=t>1?`band-gap-explicit-ior`:`band-gap-herve-vandamme-webgpu`}}let s=new Float32Array(Math.max(1,r.length)*4);for(let e=0;e<r.length;e+=1){let t=r[e],n=e*4;s[n+0]=t[0],s[n+1]=t[1],s[n+2]=t[2],s[n+3]=t[3]}return{materialCount:t.length,oscillatorCount:r.length,oscSources:i,descData:n,oscData:s}}async function ee(e,t=[],{keepResident:n=!1,readback:r=!0}={}){if(!e||typeof e.createComputePipeline!=`function`)throw TypeError(`resolveOpticalBatchWebGpu requires a valid WebGPU GPUDevice.`);let i=x(t),a=i.materialCount;if(a===0)return{schema:p,resolverStatus:`webgpu-derived`,webgpuProgramHash:v,results:[],residentBuffers:null};let o=r!==!1||!n,{pipeline:s,bindGroupLayout:c}=b(e),l=e.createBuffer({label:`ulg-opt-desc`,size:i.descData.byteLength,usage:136}),u=e.createBuffer({label:`ulg-opt-osc`,size:i.oscData.byteLength,usage:136}),d=a*16*Float32Array.BYTES_PER_ELEMENT,f=e.createBuffer({label:`ulg-opt-out`,size:d,usage:132}),m=a*9*4*Float32Array.BYTES_PER_ELEMENT,g=e.createBuffer({label:`ulg-opt-spec`,size:m,usage:132}),_=o?e.createBuffer({label:`ulg-opt-out-read`,size:d,usage:9}):null,y=o?e.createBuffer({label:`ulg-opt-spec-read`,size:m,usage:9}):null;try{e.queue.writeBuffer(l,0,i.descData),e.queue.writeBuffer(u,0,i.oscData);let t=e.createBindGroup({label:`ulg-opt-bg`,layout:c,entries:[{binding:0,resource:{buffer:l}},{binding:1,resource:{buffer:u}},{binding:2,resource:{buffer:f}},{binding:3,resource:{buffer:g}}]}),r=e.createCommandEncoder({label:`ulg-opt-resolver-enc`}),b=r.beginComputePass({label:`ulg-opt-resolver-pass`});b.setPipeline(s),b.setBindGroup(0,t),b.dispatchWorkgroups(a,1,1),b.end(),o&&(r.copyBufferToBuffer(f,0,_,0,d),r.copyBufferToBuffer(g,0,y,0,m)),e.queue.submit([r.finish()]);let x=null;if(o){await Promise.all([_.mapAsync(h),y.mapAsync(h)]);let e=new Float32Array(_.getMappedRange().slice(0)),t=new Float32Array(y.getMappedRange().slice(0));_.unmap(),y.unmap(),x=[];for(let n=0;n<a;n+=1){let r=n*16,a=Math.round(e[r+15]),o=[];for(let e=0;e<9;e+=1){let r=(n*9+e)*4;o.push({wavelengthNm:t[r+0],reflectance:t[r+1],absorptionCoefficientPerM:t[r+2],nRe:t[r+3]})}let s=[e[r+0],e[r+1],e[r+2]];x.push({mode:a,baseColorSrgb:s,r:s[0],g:s[1],b:s[2],reflectance:e[r+3],absorptionCoefficientPerM:a===1?0:e[r+4],photonsPerMeter:a===1?e[r+4]:0,opticalDepth:a===1?0:e[r+5],cherenkovAngleDeg:a===1?e[r+5]:0,opacity:a===1?0:e[r+6],active:a===1?e[r+6]>.5:!0,transmission:e[r+7],metalness:e[r+8],roughness:e[r+9],cieXYZ:[e[r+10],e[r+11],e[r+12]],plasmaEnergyEv:e[r+13],oscillatorCount:Math.round(e[r+14]),oscillatorSource:i.oscSources[n],spectralSamples:o,resolverStatus:i.oscSources[n]===`cpu-radial-ks-interband`?`hybrid-webgpu-spectral-cpu-oscillators`:`webgpu-derived`,webgpuProgramHash:v,validation:Object.freeze({scientificValidation:!1,opticalValidation:!1,webgpuParity:!1})})}}return{schema:p,resolverStatus:i.oscSources.includes(`cpu-radial-ks-interband`)?`hybrid-webgpu-spectral-cpu-oscillators`:`webgpu-derived`,webgpuProgramHash:v,materialCount:a,readbackSkipped:!o,results:x,residentBuffers:n?{outputBuffer:f,spectralBuffer:g,destroy(){f.destroy(),g.destroy()}}:null}}finally{l.destroy(),u.destroy(),_?.destroy(),y?.destroy(),n||(f.destroy(),g.destroy())}}var te=`ulg.gpumath.molecular-dynamics-webgpu.v1`,S=Object.freeze({LENNARD_JONES:0,MORSE_EAM:1,STILLINGER_WEBER:2}),C=Object.freeze({EQUILIBRIUM:0,STRAIN:1,ACOUSTIC:2,SHEAR_NEMD:3,THERMAL_NEMD:4,SURFACE_SLAB:5}),w=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),T=10.1805057,E=8617333262e-14,D=128,O=131072,k=`
struct MdParams {
  // x=atomCount, y=potentialModel (0=LJ, 1=Morse+EAM, 2=SW), z=rdfStride (>=1),
  // w=thermostatActive (bit0) | wallYActive (bit1) | (expMode << 8)
  counts: vec4<u32>,
  // x=boxLx, y=boxLy, z=boxLz, w=dt_internal
  box_dt: vec4<f32>,
  // x=epsilon_ev, y=sigma_or_r0_A, z=alpha_or_lambda, w=rcut_A
  pot0: vec4<f32>,
  // x=eam_A_ev, y=eam_beta, z=sw_gamma_or_p, w=target_temp_k
  pot1: vec4<f32>,
  // x=thermostat_alpha (dt / tau), y=scale_factor, z=collect_telemetry, w=shear_wall_vel
  ctrl: vec4<f32>,
  // x=hot_vel_scale, y=cold_vel_scale, z=strain_sx, w=strain_sy
  nemd: vec4<f32>,
  // x=strain_sz, y=shear_xy, z=pulse_amp, w=pulse_pol (0=longitudinal X, 1=transverse Y)
  nemd2: vec4<f32>,
  // x=cellNx, y=cellNy, z=cellNz, w=nextBase (0 = direct O(N^2), >0 = O(N) linked-list active & atom_next base offset)
  cell_cfg: vec4<u32>,
  // x=r_nn_A, y=ideal_coord, z=melting_t_k, w=max_dv_step
  phase_cfg: vec4<f32>,
  // x=energyScale, y=msdScale, z=vacfScale, w=coordScale (dynamic anti-overflow scaling up to 100K+ atoms!)
  scale_cfg: vec4<f32>,
  // x=gravity_acc_int (A/t0^2 along -Y), y=v_cm_y (COM-frame thermostat), z=wall_dc_A, w=wall_k_ev_per_A2
  grav_cfg: vec4<f32>,
};

const EMPTY_CELL_U: u32 = 0xFFFFFFFFu;
const MAX_CELL_WALK_U: u32 = 4096u;

@group(0) @binding(0) var<uniform> params: MdParams;
// pos: xyz in [0, box), w = normalized local first-shell coordination (z_i / Z_ideal)
@group(0) @binding(1) var<storage, read_write> pos: array<vec4<f32>>;
// vel: vxyz (A/t0), w = mass (u)
@group(0) @binding(2) var<storage, read_write> vel: array<vec4<f32>>;
// force: fxyz (eV/A), w = per-atom potential energy (eV)
@group(0) @binding(3) var<storage, read_write> force: array<vec4<f32>>;
// unwrapped: xyz unwrapped coords for exact MSD, w = EAM embedding derivative F'(rho)
@group(0) @binding(4) var<storage, read_write> unwrapped: array<vec4<f32>>;
// init_state: [0..n-1] = pos_init (MSD ref), [n..2n-1] = vel_init (VACF/VDOS ref)
@group(0) @binding(5) var<storage, read> init_state: array<vec4<f32>>;
// telemetry: fixed-point scaled atomic accumulators (scaled dynamically by scale_cfg!)
//   [0]=E_kin*eS, [1]=E_pot*eS, [2]=virial*eS, [3]=msd*mS,
//   [4]=px*eS, [5]=py*eS, [6]=pz*eS, [7]=sxy*eS, [8]=sxz*eS, [9]=syz*eS,
//   [10]=vir_x*eS, [11]=vir_y*eS, [12]=vir_z*eS, [13]=kin_x*eS, [14]=kin_y*eS, [15]=kin_z*eS,
//   [16..79]=RDF histogram bins, [80]=vacf_num*vS, [81]=vacf_den*vS, [82]=heat_add*vS, [83]=heat_rem*vS,
//   [84..115]=8 spatial slabs * 4 (count, ke*eS, vx*eS, vy*eS),
//   [116]=coord_sum*cS, [117]=solid_count, [118]=liquid_count, [119]=vapor_count
@group(0) @binding(6) var<storage, read_write> telemetry: array<atomic<i32>>;
// cell_grid (single lock-free linked-cell buffer — total storage buffers = 7 <= 8 WebGPU baseline!):
//   [0 .. nextBase-1]           = cell_head[cid] (EMPTY_CELL_U if empty)
//   [nextBase .. nextBase+n-1]  = atom_next[i]   (next atom index in cell)
@group(0) @binding(7) var<storage, read_write> cell_grid: array<atomic<u32>>;

fn min_image(d: vec3<f32>, box_l: vec3<f32>) -> vec3<f32> {
  return d - box_l * round(d / box_l);
}

fn min_image_cfg(d: vec3<f32>, box_l: vec3<f32>, wall_y: bool) -> vec3<f32> {
  var out = d - box_l * round(d / box_l);
  if (wall_y) {
    out.y = d.y;
  }
  return out;
}

fn wrap_box(p: vec3<f32>, box_l: vec3<f32>) -> vec3<f32> {
  return p - box_l * floor(p / box_l);
}

fn atom_cell_coord(p: vec3<f32>, box_l: vec3<f32>, dims: vec3<u32>) -> vec3<u32> {
  let f = clamp(p / max(vec3<f32>(1.0e-5), box_l), vec3<f32>(0.0), vec3<f32>(0.999999));
  let c = vec3<u32>(floor(f * vec3<f32>(dims)));
  return min(c, dims - vec3<u32>(1u));
}

fn cell_linear_idx(c: vec3<u32>, dims: vec3<u32>) -> u32 {
  return (c.z * dims.y + c.y) * dims.x + c.x;
}

@compute @workgroup_size(64)
fn reset_telemetry(@builtin(global_invocation_id) id: vec3<u32>) {
  if (id.x < 128u) {
    atomicStore(&telemetry[id.x], 0);
  }
}

@compute @workgroup_size(64)
fn clear_cell_list(@builtin(global_invocation_id) id: vec3<u32>) {
  let total_cells = params.cell_cfg.w;
  if (id.x < total_cells) {
    atomicStore(&cell_grid[id.x], EMPTY_CELL_U);
  }
}

@compute @workgroup_size(64)
fn build_cell_list(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  let next_base = params.cell_cfg.w;
  if (i >= params.counts.x || next_base == 0u) { return; }
  let dims = max(params.cell_cfg.xyz, vec3<u32>(1u));
  let cc = atom_cell_coord(pos[i].xyz, params.box_dt.xyz, dims);
  let cid = cell_linear_idx(cc, dims);
  let prev = atomicExchange(&cell_grid[cid], i);
  atomicStore(&cell_grid[next_base + i], prev);
}

@compute @workgroup_size(64)
fn apply_affine_strain(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.counts.x) { return; }
  let box_l = params.box_dt.xyz;
  let wall_y = (params.counts.w & 2u) != 0u;
  let s_vec = vec3<f32>(params.nemd.z, params.nemd.w, params.nemd2.x);
  var p3 = pos[i].xyz * s_vec;
  p3.x = p3.x + params.nemd2.y * (p3.y - 0.5 * box_l.y);
  var p_wrapped = wrap_box(p3, box_l);
  if (wall_y) {
    let y_pad = min(0.15, 0.04 * box_l.y);
    p_wrapped.y = clamp(p3.y, y_pad, box_l.y - y_pad);
  }
  pos[i] = vec4<f32>(p_wrapped, pos[i].w);
  var u3 = unwrapped[i].xyz * s_vec;
  u3.x = u3.x + params.nemd2.y * (u3.y - 0.5 * box_l.y);
  unwrapped[i] = vec4<f32>(u3, unwrapped[i].w);
}

@compute @workgroup_size(64)
fn inject_acoustic_pulse(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.counts.x) { return; }
  let box_l = params.box_dt.xyz;
  let fx = pos[i].x / max(1.0e-5, box_l.x);
  let d = fx - 0.14;
  let env = exp(-(d * d) / (2.0 * 0.055 * 0.055));
  let env_back = exp(-((fx - 0.86) * (fx - 0.86)) / (2.0 * 0.055 * 0.055));
  let amp = params.nemd2.z * (env - 0.25 * env_back);
  var v4 = vel[i];
  if (params.nemd2.w < 0.5) {
    v4.x = v4.x + amp; // Longitudinal P-wave (v_L)
  } else {
    v4.y = v4.y + amp; // Transverse S-wave (v_T)
  }
  vel[i] = v4;
}

@compute @workgroup_size(64)
fn vv_half_kick_drift(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.counts.x) { return; }
  let dt = params.box_dt.w;
  let box_l = params.box_dt.xyz;
  let wall_y = (params.counts.w & 2u) != 0u;
  let v4 = vel[i];
  let m = max(v4.w, 1.0e-6);
  let f3 = force[i].xyz;
  var dv = (0.5 * dt / m) * f3;
  let max_dv = params.phase_cfg.w;
  if (max_dv > 0.0) {
    let dv_len = length(dv);
    if (dv_len > max_dv) {
      dv = dv * (max_dv / dv_len);
    }
  }
  var v_half = v4.xyz + dv;
  let dr = v_half * dt;
  let p_raw = pos[i].xyz + dr;
  var p_new = wrap_box(p_raw, box_l);
  if (wall_y) {
    let y_pad = min(0.15, 0.04 * box_l.y);
    var py = p_raw.y;
    if (py < y_pad) {
      py = y_pad + (y_pad - py) * 0.5;
      if (v_half.y < 0.0) { v_half.y = -v_half.y * 0.85; }
    } else if (py > box_l.y - y_pad) {
      py = (box_l.y - y_pad) - (py - (box_l.y - y_pad)) * 0.5;
      if (v_half.y > 0.0) { v_half.y = -v_half.y * 0.85; }
    }
    p_new.y = clamp(py, y_pad, box_l.y - y_pad);
  }
  pos[i] = vec4<f32>(p_new, pos[i].w);
  unwrapped[i] = vec4<f32>(unwrapped[i].xyz + dr, unwrapped[i].w);
  vel[i] = vec4<f32>(v_half, m);
}

// Pre-pass for Finnis-Sinclair EAM metallic electron density rho_i = sum_j phi(r_ij)
@compute @workgroup_size(64)
fn compute_eam_density(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  let n = params.counts.x;
  if (i >= n || params.counts.y != 1u) { return; }
  let box_l = params.box_dt.xyz;
  let wall_y = (params.counts.w & 2u) != 0u;
  let r0 = params.pot0.y;
  let rcut = params.pot0.w;
  let rcut2 = rcut * rcut;
  let beta = max(params.pot1.y, 0.25);
  let pi = pos[i].xyz;
  var rho = 0.0;

  let next_base = params.cell_cfg.w;
  if (next_base > 0u) {
    let dims = max(params.cell_cfg.xyz, vec3<u32>(1u));
    let ci = atom_cell_coord(pi, box_l, dims);
    let dx_min = select(0i, -1i, dims.x >= 3u);
    let dx_max = select(i32(dims.x) - 1i, 1i, dims.x >= 3u);
    let dy_min = select(0i, -1i, dims.y >= 3u);
    let dy_max = select(i32(dims.y) - 1i, 1i, dims.y >= 3u);
    let dz_min = select(0i, -1i, dims.z >= 3u);
    let dz_max = select(i32(dims.z) - 1i, 1i, dims.z >= 3u);
    for (var dz = dz_min; dz <= dz_max; dz = dz + 1i) {
      let cz = select(u32(dz), u32((i32(ci.z) + dz + i32(dims.z)) % i32(dims.z)), dims.z >= 3u);
      for (var dy = dy_min; dy <= dy_max; dy = dy + 1i) {
        let cy_raw = select(dy, i32(ci.y) + dy, dims.y >= 3u);
        if (wall_y && (cy_raw < 0i || cy_raw >= i32(dims.y))) { continue; }
        let cy = select(u32(cy_raw), u32((cy_raw + i32(dims.y)) % i32(dims.y)), !wall_y && dims.y >= 3u);
        for (var dx = dx_min; dx <= dx_max; dx = dx + 1i) {
          let cx = select(u32(dx), u32((i32(ci.x) + dx + i32(dims.x)) % i32(dims.x)), dims.x >= 3u);
          let cid = cell_linear_idx(vec3<u32>(cx, cy, cz), dims);
          var j = atomicLoad(&cell_grid[cid]);
          var guard = 0u;
          while (j != EMPTY_CELL_U && guard < MAX_CELL_WALK_U) {
            if (j != i) {
              let d = min_image_cfg(pi - pos[j].xyz, box_l, wall_y);
              let r2 = dot(d, d);
              if (r2 < rcut2 && r2 > 1.0e-8) {
                let r = sqrt(r2);
                let sf = 1.0 - r / rcut;
                rho = rho + exp(-beta * (r - r0)) * sf * sf;
              }
            }
            j = atomicLoad(&cell_grid[next_base + j]);
            guard = guard + 1u;
          }
        }
      }
    }
  } else {
    for (var j = 0u; j < n; j = j + 1u) {
      if (j == i) { continue; }
      let d = min_image_cfg(pi - pos[j].xyz, box_l, wall_y);
      let r2 = dot(d, d);
      if (r2 < rcut2 && r2 > 1.0e-8) {
        let r = sqrt(r2);
        let sf = 1.0 - r / rcut;
        rho = rho + exp(-beta * (r - r0)) * sf * sf;
      }
    }
  }

  let a_eam = params.pot1.x;
  let dF = -0.5 * a_eam / sqrt(max(rho, 1.0e-6));
  unwrapped[i].w = dF;
  force[i].w = -a_eam * sqrt(max(rho, 0.0));
}

@compute @workgroup_size(64)
fn compute_forces(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  let n = params.counts.x;
  if (i >= n) { return; }
  let model = params.counts.y;
  let rdf_stride = max(1u, params.counts.z);
  let sample_rdf = params.ctrl.z > 0.5 && (i % rdf_stride) == 0u;
  let wall_y = (params.counts.w & 2u) != 0u;
  let box_l = params.box_dt.xyz;
  let eps = params.pot0.x;
  let sig = params.pot0.y;
  let alpha = params.pot0.z;
  let rcut = params.pot0.w;
  let rcut2 = rcut * rcut;
  let r_coord_cut = 1.25 * max(1.2, params.phase_cfg.x);
  let r_coord_cut2 = r_coord_cut * r_coord_cut;
  let ideal_coord = max(4.0, params.phase_cfg.y);
  let pi = pos[i].xyz;

  var fi = vec3<f32>(0.0);
  var epot_i = select(0.0, force[i].w, model == 1u);
  var vir_v = vec3<f32>(0.0);
  var sxy = 0.0;
  var sxz = 0.0;
  var syz = 0.0;
  var coord_i = 0u;

  let inv_rc = sig / rcut;
  let sr2_c = inv_rc * inv_rc;
  let sr6_c = sr2_c * sr2_c * sr2_c;
  let lj_ecut = 4.0 * eps * (sr6_c * sr6_c - sr6_c);
  let lj_fcut = 24.0 * eps * (2.0 * sr6_c * sr6_c - sr6_c) / rcut;

  let dFi = unwrapped[i].w;
  let beta = max(params.pot1.y, 0.25);

  var nb_vec: array<vec3<f32>, 16>;
  var nb_r: array<f32, 16>;
  var nb_idx: array<u32, 16>;
  var nb_count = 0u;

  let next_base = params.cell_cfg.w;
  if (next_base > 0u) {
    let dims = max(params.cell_cfg.xyz, vec3<u32>(1u));
    let ci = atom_cell_coord(pi, box_l, dims);
    let dx_min = select(0i, -1i, dims.x >= 3u);
    let dx_max = select(i32(dims.x) - 1i, 1i, dims.x >= 3u);
    let dy_min = select(0i, -1i, dims.y >= 3u);
    let dy_max = select(i32(dims.y) - 1i, 1i, dims.y >= 3u);
    let dz_min = select(0i, -1i, dims.z >= 3u);
    let dz_max = select(i32(dims.z) - 1i, 1i, dims.z >= 3u);
    for (var dz = dz_min; dz <= dz_max; dz = dz + 1i) {
      let cz = select(u32(dz), u32((i32(ci.z) + dz + i32(dims.z)) % i32(dims.z)), dims.z >= 3u);
      for (var dy = dy_min; dy <= dy_max; dy = dy + 1i) {
        let cy_raw = select(dy, i32(ci.y) + dy, dims.y >= 3u);
        if (wall_y && (cy_raw < 0i || cy_raw >= i32(dims.y))) { continue; }
        let cy = select(u32(cy_raw), u32((cy_raw + i32(dims.y)) % i32(dims.y)), !wall_y && dims.y >= 3u);
        for (var dx = dx_min; dx <= dx_max; dx = dx + 1i) {
          let cx = select(u32(dx), u32((i32(ci.x) + dx + i32(dims.x)) % i32(dims.x)), dims.x >= 3u);
          let cid = cell_linear_idx(vec3<u32>(cx, cy, cz), dims);
          var j = atomicLoad(&cell_grid[cid]);
          var guard = 0u;
          while (j != EMPTY_CELL_U && guard < MAX_CELL_WALK_U) {
            if (j != i) {
              let d = min_image_cfg(pi - pos[j].xyz, box_l, wall_y);
              let r2 = dot(d, d);
              if (r2 < rcut2 && r2 > 1.0e-8) {
                let r = sqrt(r2);
                if (r2 < r_coord_cut2) { coord_i = coord_i + 1u; }
                if (model == 2u && nb_count < 16u) {
                  nb_vec[nb_count] = -d;
                  nb_r[nb_count] = r;
                  nb_idx[nb_count] = j;
                  nb_count = nb_count + 1u;
                }
                if (sample_rdf) {
                  let bin = u32(clamp((r / rcut) * 64.0, 0.0, 63.0));
                  atomicAdd(&telemetry[16u + bin], 1);
                }
                var f_scalar = 0.0;
                var u_pair = 0.0;
                if (model == 0u) {
                  let sr = sig / r;
                  let sr2 = sr * sr;
                  let sr6 = sr2 * sr2 * sr2;
                  let sr12 = sr6 * sr6;
                  u_pair = 4.0 * eps * (sr12 - sr6) - lj_ecut + (r - rcut) * lj_fcut;
                  let f_mag = 24.0 * eps * (2.0 * sr12 - sr6) / r - lj_fcut;
                  f_scalar = f_mag / r;
                } else if (model == 1u) {
                  let ex = exp(-alpha * (r - sig));
                  let sf = 1.0 - r / rcut;
                  let sf2 = sf * sf;
                  let u_morse = eps * (ex * ex - 2.0 * ex);
                  let du_morse = 2.0 * eps * alpha * (ex - ex * ex);
                  u_pair = u_morse * sf2;
                  let du_dr = du_morse * sf2 - u_morse * (2.0 * sf / rcut);
                  let ex_rho = exp(-beta * (r - sig));
                  let drho_dr = ex_rho * (-beta * sf2 - 2.0 * sf / rcut);
                  let dFj = unwrapped[j].w;
                  let f_mag = -du_dr - (dFi + dFj) * drho_dr;
                  f_scalar = f_mag / r;
                } else {
                  let rs = r / sig;
                  let a_sw = rcut / sig;
                  let denom = rs - a_sw;
                  if (denom < -1.0e-4) {
                    let ex_sw = exp(1.0 / denom);
                    let inv_r4 = 1.0 / (rs * rs * rs * rs);
                    let term = 0.6022245584 * inv_r4 - 1.0;
                    u_pair = 7.049556277 * eps * term * ex_sw;
                    let dterm = -4.0 * 0.6022245584 * inv_r4 / rs;
                    let du_drs = 7.049556277 * eps * ex_sw * (dterm - term / (denom * denom));
                    f_scalar = -(du_drs / sig) / r;
                  }
                }
                let fij = d * f_scalar;
                fi = fi + fij;
                epot_i = epot_i + 0.5 * u_pair;
                vir_v = vir_v + 0.5 * (d * fij);
                sxy = sxy + 0.5 * d.x * fij.y;
                sxz = sxz + 0.5 * d.x * fij.z;
                syz = syz + 0.5 * d.y * fij.z;
              }
            }
            j = atomicLoad(&cell_grid[next_base + j]);
            guard = guard + 1u;
          }
        }
      }
    }
  } else {
    for (var j = 0u; j < n; j = j + 1u) {
      if (j == i) { continue; }
      let d = min_image_cfg(pi - pos[j].xyz, box_l, wall_y);
      let r2 = dot(d, d);
      if (r2 >= rcut2 || r2 <= 1.0e-8) { continue; }
      let r = sqrt(r2);
      if (r2 < r_coord_cut2) { coord_i = coord_i + 1u; }
      if (model == 2u && nb_count < 16u) {
        nb_vec[nb_count] = -d;
        nb_r[nb_count] = r;
        nb_idx[nb_count] = j;
        nb_count = nb_count + 1u;
      }
      if (sample_rdf) {
        let bin = u32(clamp((r / rcut) * 64.0, 0.0, 63.0));
        atomicAdd(&telemetry[16u + bin], 1);
      }
      var f_scalar = 0.0;
      var u_pair = 0.0;
      if (model == 0u) {
        let sr = sig / r;
        let sr2 = sr * sr;
        let sr6 = sr2 * sr2 * sr2;
        let sr12 = sr6 * sr6;
        u_pair = 4.0 * eps * (sr12 - sr6) - lj_ecut + (r - rcut) * lj_fcut;
        let f_mag = 24.0 * eps * (2.0 * sr12 - sr6) / r - lj_fcut;
        f_scalar = f_mag / r;
      } else if (model == 1u) {
        let ex = exp(-alpha * (r - sig));
        let sf = 1.0 - r / rcut;
        let sf2 = sf * sf;
        let u_morse = eps * (ex * ex - 2.0 * ex);
        let du_morse = 2.0 * eps * alpha * (ex - ex * ex);
        u_pair = u_morse * sf2;
        let du_dr = du_morse * sf2 - u_morse * (2.0 * sf / rcut);
        let ex_rho = exp(-beta * (r - sig));
        let drho_dr = ex_rho * (-beta * sf2 - 2.0 * sf / rcut);
        let dFj = unwrapped[j].w;
        let f_mag = -du_dr - (dFi + dFj) * drho_dr;
        f_scalar = f_mag / r;
      } else {
        let rs = r / sig;
        let a_sw = rcut / sig;
        let denom = rs - a_sw;
        if (denom < -1.0e-4) {
          let ex_sw = exp(1.0 / denom);
          let inv_r4 = 1.0 / (rs * rs * rs * rs);
          let term = 0.6022245584 * inv_r4 - 1.0;
          u_pair = 7.049556277 * eps * term * ex_sw;
          let dterm = -4.0 * 0.6022245584 * inv_r4 / rs;
          let du_drs = 7.049556277 * eps * ex_sw * (dterm - term / (denom * denom));
          f_scalar = -(du_drs / sig) / r;
        }
      }
      let fij = d * f_scalar;
      fi = fi + fij;
      epot_i = epot_i + 0.5 * u_pair;
      vir_v = vir_v + 0.5 * (d * fij);
      sxy = sxy + 0.5 * d.x * fij.y;
      sxz = sxz + 0.5 * d.x * fij.z;
      syz = syz + 0.5 * d.y * fij.z;
    }
  }

  // Stillinger-Weber 3-body tetrahedral term when model == 2 (covalent sp3 bonding):
  //   1. Center-vertex (i) triplets (i, j, k): f_i += grad_j + grad_k + exact triplet virial W_ijk = -r_ij x grad_j - r_ik x grad_k!
  //   2. Outer-arm gather on neighbor j triplets (j, i, k): f_i -= grad_i(j, i, k) -> exact Newton's 3rd Law (f_i + f_j + f_k == 0)!
  if (model == 2u && params.pot0.z > 0.0 && nb_count >= 1u) {
    let lambda_sw = params.pot0.z;
    let gamma_sw = max(params.pot1.z, 1.2);
    let a_sw = rcut / sig;
    if (nb_count >= 2u) {
      for (var a = 0u; a + 1u < nb_count; a = a + 1u) {
        let ra = nb_r[a] / sig;
        let da = ra - a_sw;
        if (da >= -1.0e-3) { continue; }
        let ea = exp(gamma_sw / da);
        let ua = nb_vec[a] / nb_r[a];
        for (var b = a + 1u; b < nb_count; b = b + 1u) {
          let rb = nb_r[b] / sig;
          let db = rb - a_sw;
          if (db >= -1.0e-3) { continue; }
          let eb = exp(gamma_sw / db);
          let ub = nb_vec[b] / nb_r[b];
          let cos_t = clamp(dot(ua, ub), -1.0, 1.0);
          let diff = cos_t + 0.33333333;
          let pre = lambda_sw * eps * ea * eb;
          let u3 = pre * diff * diff;
          epot_i = epot_i + u3;
          let d_cos_dj = (ub - ua * cos_t) / nb_r[a];
          let d_cos_dk = (ua - ub * cos_t) / nb_r[b];
          let d_ea_dr = -(gamma_sw / (da * da * sig));
          let d_eb_dr = -(gamma_sw / (db * db * sig));
          let grad_j = pre * (2.0 * diff * d_cos_dj + diff * diff * d_ea_dr * ua);
          let grad_k = pre * (2.0 * diff * d_cos_dk + diff * diff * d_eb_dr * ub);
          fi = fi + grad_j + grad_k;
          // Exact 3-body virial contribution W_ijk = r_ij * (-grad_j) + r_ik * (-grad_k)
          vir_v = vir_v - nb_vec[a] * grad_j - nb_vec[b] * grad_k;
          sxy = sxy - nb_vec[a].x * grad_j.y - nb_vec[b].x * grad_k.y;
          sxz = sxz - nb_vec[a].x * grad_j.z - nb_vec[b].x * grad_k.z;
          syz = syz - nb_vec[a].y * grad_j.z - nb_vec[b].y * grad_k.z;
        }
      }
    }
    // Outer-arm reciprocal forces from every neighbor j acting as central vertex of (j, i, k):
    for (var a = 0u; a < nb_count; a = a + 1u) {
      let ra = nb_r[a] / sig;
      let da = ra - a_sw;
      if (da >= -1.0e-3) { continue; }
      let j_idx = nb_idx[a];
      let pj = pos[j_idx].xyz;
      let ea = exp(gamma_sw / da);
      let u_ji = -nb_vec[a] / nb_r[a]; // unit vector from j -> i
      let d_ea_dr = -(gamma_sw / (da * da * sig));
      if (next_base > 0u) {
        let dims = max(params.cell_cfg.xyz, vec3<u32>(1u));
        let cj = atom_cell_coord(pj, box_l, dims);
        let dx_min = select(0i, -1i, dims.x >= 3u);
        let dx_max = select(i32(dims.x) - 1i, 1i, dims.x >= 3u);
        let dy_min = select(0i, -1i, dims.y >= 3u);
        let dy_max = select(i32(dims.y) - 1i, 1i, dims.y >= 3u);
        let dz_min = select(0i, -1i, dims.z >= 3u);
        let dz_max = select(i32(dims.z) - 1i, 1i, dims.z >= 3u);
        for (var dz = dz_min; dz <= dz_max; dz = dz + 1i) {
          let cz = select(u32(dz), u32((i32(cj.z) + dz + i32(dims.z)) % i32(dims.z)), dims.z >= 3u);
          for (var dy = dy_min; dy <= dy_max; dy = dy + 1i) {
            let cy_raw = select(dy, i32(cj.y) + dy, dims.y >= 3u);
            if (wall_y && (cy_raw < 0i || cy_raw >= i32(dims.y))) { continue; }
            let cy = select(u32(cy_raw), u32((cy_raw + i32(dims.y)) % i32(dims.y)), !wall_y && dims.y >= 3u);
            for (var dx = dx_min; dx <= dx_max; dx = dx + 1i) {
              let cx = select(u32(dx), u32((i32(cj.x) + dx + i32(dims.x)) % i32(dims.x)), dims.x >= 3u);
              let cid = cell_linear_idx(vec3<u32>(cx, cy, cz), dims);
              var k = atomicLoad(&cell_grid[cid]);
              var guard_k = 0u;
              while (k != EMPTY_CELL_U && guard_k < MAX_CELL_WALK_U) {
                if (k != j_idx && k != i) {
                  let r_jk_vec = min_image_cfg(pos[k].xyz - pj, box_l, wall_y);
                  let r_jk2 = dot(r_jk_vec, r_jk_vec);
                  if (r_jk2 < rcut2 && r_jk2 > 1.0e-8) {
                    let r_jk = sqrt(r_jk2);
                    let db = r_jk / sig - a_sw;
                    if (db < -1.0e-3) {
                      let eb = exp(gamma_sw / db);
                      let u_jk = r_jk_vec / r_jk;
                      let cos_t = clamp(dot(u_ji, u_jk), -1.0, 1.0);
                      let diff = cos_t + 0.33333333;
                      let pre = lambda_sw * eps * ea * eb;
                      let d_cos_di = (u_jk - u_ji * cos_t) / nb_r[a];
                      let grad_i = pre * (2.0 * diff * d_cos_di + diff * diff * d_ea_dr * u_ji);
                      fi = fi - grad_i;
                    }
                  }
                }
                k = atomicLoad(&cell_grid[next_base + k]);
                guard_k = guard_k + 1u;
              }
            }
          }
        }
      } else {
        for (var k = 0u; k < n; k = k + 1u) {
          if (k == j_idx || k == i) { continue; }
          let r_jk_vec = min_image_cfg(pos[k].xyz - pj, box_l, wall_y);
          let r_jk2 = dot(r_jk_vec, r_jk_vec);
          if (r_jk2 >= rcut2 || r_jk2 <= 1.0e-8) { continue; }
          let r_jk = sqrt(r_jk2);
          let db = r_jk / sig - a_sw;
          if (db >= -1.0e-3) { continue; }
          let eb = exp(gamma_sw / db);
          let u_jk = r_jk_vec / r_jk;
          let cos_t = clamp(dot(u_ji, u_jk), -1.0, 1.0);
          let diff = cos_t + 0.33333333;
          let pre = lambda_sw * eps * ea * eb;
          let d_cos_di = (u_jk - u_ji * cos_t) / nb_r[a];
          let grad_i = pre * (2.0 * diff * d_cos_di + diff * diff * d_ea_dr * u_ji);
          fi = fi - grad_i;
        }
      }
    }
  }

  // Optional universal gravity body force (-m * g * y_hat) & smooth C^1 harmonic floor/ceiling walls
  let g_acc = params.grav_cfg.x;
  let m_i = max(vel[i].w, 1.0e-6);
  if (g_acc > 0.0) {
    fi.y = fi.y - m_i * g_acc;
    epot_i = epot_i + m_i * g_acc * pi.y;
  }
  if (wall_y) {
    let dc = max(0.35, params.grav_cfg.z);
    let kw = max(0.0, params.grav_cfg.w);
    if (pi.y < dc) {
      let pen = dc - pi.y;
      fi.y = fi.y + kw * pen;
      epot_i = epot_i + 0.5 * kw * pen * pen;
    } else if (pi.y > box_l.y - dc) {
      let pen = pi.y - (box_l.y - dc);
      fi.y = fi.y - kw * pen;
      epot_i = epot_i + 0.5 * kw * pen * pen;
    }
  }

  pos[i] = vec4<f32>(pi, clamp(f32(coord_i) / ideal_coord, 0.0, 1.5));
  force[i] = vec4<f32>(fi, epot_i);

  if (params.ctrl.z > 0.5) {
    let e_s = params.scale_cfg.x;
    let c_s = params.scale_cfg.w;
    let vir_i = vir_v.x + vir_v.y + vir_v.z;
    atomicAdd(&telemetry[1], i32(clamp(epot_i * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[2], i32(clamp(vir_i * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[7], i32(clamp(sxy * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[8], i32(clamp(sxz * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[9], i32(clamp(syz * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[10], i32(clamp(vir_v.x * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[11], i32(clamp(vir_v.y * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[12], i32(clamp(vir_v.z * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[116], i32(f32(coord_i) * c_s));
  }
}

@compute @workgroup_size(64)
fn vv_second_kick_reduce(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.counts.x) { return; }
  let dt = params.box_dt.w;
  let box_l = params.box_dt.xyz;
  let v4 = vel[i];
  let m = max(v4.w, 1.0e-6);
  var dv = (0.5 * dt / m) * force[i].xyz;
  let max_dv = params.phase_cfg.w;
  if (max_dv > 0.0) {
    let dv_len = length(dv);
    if (dv_len > max_dv) {
      dv = dv * (max_dv / dv_len);
    }
  }
  var v_new = v4.xyz + dv;
  let therm_on = (params.counts.w & 1u) != 0u;
  let exp_mode = (params.counts.w >> 8u) & 15u;
  let p4 = pos[i];
  let p3 = p4.xyz;
  var heat_delta_add = 0.0;
  var heat_delta_rem = 0.0;

  if (exp_mode == 3u) {
    let fy = p3.y / max(1.0e-5, box_l.y);
    let v_wall = params.ctrl.w;
    if (fy < 0.18) {
      v_new.x = mix(v_new.x, -v_wall, 0.25);
    } else if (fy > 0.82) {
      v_new.x = mix(v_new.x, v_wall, 0.25);
    }
    if (therm_on) {
      v_new.y = v_new.y * params.ctrl.y;
      v_new.z = v_new.z * params.ctrl.y;
    }
  } else if (exp_mode == 4u) {
    let fx = p3.x / max(1.0e-5, box_l.x);
    let ke_before = 0.5 * m * dot(v_new, v_new);
    if (fx < 0.20) {
      v_new = v_new * params.nemd.x;
      let ke_after = 0.5 * m * dot(v_new, v_new);
      heat_delta_add = ke_after - ke_before;
    } else if (fx >= 0.50 && fx < 0.70) {
      v_new = v_new * params.nemd.y;
      let ke_after = 0.5 * m * dot(v_new, v_new);
      heat_delta_rem = ke_before - ke_after;
    }
  } else if (therm_on) {
    let vy_cm = select(0.0, params.grav_cfg.y, params.grav_cfg.x > 0.0);
    v_new = vec3<f32>(
      v_new.x * params.ctrl.y,
      vy_cm + (v_new.y - vy_cm) * params.ctrl.y,
      v_new.z * params.ctrl.y
    );
  }

  vel[i] = vec4<f32>(v_new, m);

  if (params.ctrl.z > 0.5) {
    let e_s = params.scale_cfg.x;
    let m_s = params.scale_cfg.y;
    let v_s = params.scale_cfg.z;
    let ekin = 0.5 * m * dot(v_new, v_new);
    let kin_v = m * (v_new * v_new);
    let disp = unwrapped[i].xyz - init_state[i].xyz;
    let msd_i = dot(disp, disp);
    let v0 = init_state[params.counts.x + i].xyz;
    let vacf_i = dot(v_new, v0);
    let vacf_d = dot(v0, v0);

    let r_nn = max(1.2, params.phase_cfg.x);
    let disp_norm = sqrt(max(0.0, msd_i)) / r_nn;
    let z_norm = p4.w;
    if (z_norm < 0.22) {
      atomicAdd(&telemetry[119], 1i);
    } else if (z_norm >= 0.45 && disp_norm < 0.36) {
      atomicAdd(&telemetry[117], 1i);
    } else {
      atomicAdd(&telemetry[118], 1i);
    }

    atomicAdd(&telemetry[0], i32(clamp(ekin * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[3], i32(clamp(msd_i * m_s, 0.0, 1.0e7)));
    atomicAdd(&telemetry[4], i32(clamp(m * v_new.x * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[5], i32(clamp(m * v_new.y * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[6], i32(clamp(m * v_new.z * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[13], i32(clamp(kin_v.x * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[14], i32(clamp(kin_v.y * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[15], i32(clamp(kin_v.z * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[80], i32(clamp(vacf_i * v_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[81], i32(clamp(vacf_d * v_s, 0.0, 1.0e7)));
    atomicAdd(&telemetry[82], i32(clamp(heat_delta_add * v_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[83], i32(clamp(heat_delta_rem * v_s, -1.0e7, 1.0e7)));

    let coord_f = select(p3.x / max(1.0e-5, box_l.x), p3.y / max(1.0e-5, box_l.y), exp_mode == 3u);
    let slab = u32(clamp(floor(coord_f * 8.0), 0.0, 7.0));
    let sbase = 84u + slab * 4u;
    atomicAdd(&telemetry[sbase + 0u], 1i);
    atomicAdd(&telemetry[sbase + 1u], i32(clamp(ekin * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[sbase + 2u], i32(clamp(v_new.x * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[sbase + 3u], i32(clamp(v_new.y * e_s, -1.0e7, 1.0e7)));
    atomicAdd(&telemetry[120], i32(clamp(p3.y / max(1.0e-5, box_l.y), 0.0, 1.0) * params.scale_cfg.w));
  }
}
`;function A(e,{positions:t,velocities:n,boxLengthsA:r,potentialModel:i=S.LENNARD_JONES,epsilonEv:a=.0103,sigmaOrR0A:o=3.405,alphaOrLambda:s=1.5,rcutA:c=8.5,eamAEv:l=0,eamBeta:u=1.2,swGamma:p=1.2,dtFs:m=2,targetTemperatureK:h=0,thermostatCouplingFs:g=0,rNearestNeighborA:_=null,idealCoordination:v=null,meltingPointK:y=null,bulkModulusGPa:b=null,cohesiveEnergyEv:x=null,crystalStructure:ee=null,gravityEnabled:A=!1,gravityAccelInternal:j=null}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createMolecularDynamicsSessionWebGpu requires a live WebGPU GPUDevice`);let ne=t instanceof Float32Array?t:Float32Array.from(t),re=n instanceof Float32Array?n:Float32Array.from(n),M=Math.floor(ne.length/4);if(!(M>=2&&re.length===M*4))throw RangeError(`Invalid MD buffers: atomCount=${M}, velFloats=${re.length}`);let ie=Number(e.limits?.maxStorageBufferBindingSize)||128*1024*1024;if(M*32>ie)throw RangeError(`MD init_state (${M*32} B) exceeds device maxStorageBufferBindingSize (${ie} B)`);let N=Array.isArray(r)?[Number(r[0]),Number(r[1]),Number(r[2])]:[Number(r),Number(r),Number(r)],P=String(ee||``).toLowerCase(),F=Number.isFinite(Number(_))&&Number(_)>.8?Number(_):i===S.LENNARD_JONES?Number(o)*2**(1/6):Number(o),ae=Number.isFinite(Number(v))&&Number(v)>=4?Number(v):P===`bcc`||P.startsWith(`cscl`)?14:P===`diamond`||P.startsWith(`zincblende`)||P.startsWith(`cristobalite`)?4:12,oe=Number.isFinite(Number(y))&&Number(y)>1?Number(y):Math.max(50,Number(h)||600),se=Number.isFinite(Number(b))&&Number(b)>.2?Number(b):Math.max(2,Math.min(350,Number(a)*160.22/Math.max(4,F**3)*28)),ce=Math.max(1,Number(re[3])||28),le=Number.isFinite(Number(x))&&Number(x)>.01?Number(x):Math.max(.04,Number(a)*6+Number(l)*1.6),I=M<=2e3?1e4:Math.max(10,Math.floor(2e7/M)),ue=M<=2e3?1e4:Math.max(2,Math.floor(2e6/M)),L=M<=2e3?1e5:Math.max(10,Math.floor(2e7/M)),de=M<=8e3?100:10,fe=M<=4096?1:Math.max(2,Math.floor(M/4096)),pe=Math.ceil(M/fe),me=[f(0,`uniform`),f(1,`storage`),f(2,`storage`),f(3,`storage`),f(4,`storage`),f(5,`read-only-storage`),f(6,`storage`),f(7,`storage`)],R=t=>d(e,{cacheKey:`ulg-gpumath-md-${t}.v6`,label:`ulg-gpumath-md-${t}`,code:k,entryPoint:t,bindings:me}),z=R(`reset_telemetry`),he=R(`clear_cell_list`),B=R(`build_cell_list`),V=R(`apply_affine_strain`),ge=R(`inject_acoustic_pulse`),_e=R(`vv_half_kick_drift`),ve=R(`compute_eam_density`),H=R(`compute_forces`),ye=R(`vv_second_kick_reduce`),U=M*16,be=(t,n,r)=>{let i=e.createBuffer({label:t,size:Math.max(16,n?n.byteLength:U),usage:r});return n&&e.queue.writeBuffer(i,0,n),i},xe=e.createBuffer({label:`ulg-md-params`,size:176,usage:w.UNIFORM|w.COPY_DST}),W=be(`ulg-md-pos`,ne,w.STORAGE|w.COPY_DST|w.COPY_SRC),G=be(`ulg-md-vel`,re,w.STORAGE|w.COPY_DST|w.COPY_SRC),Se=be(`ulg-md-force`,new Float32Array(M*4),w.STORAGE|w.COPY_DST|w.COPY_SRC),K=be(`ulg-md-unwrapped`,ne,w.STORAGE|w.COPY_DST|w.COPY_SRC),Ce=new Float32Array(M*8);Ce.set(ne,0),Ce.set(re,M*4);let q=be(`ulg-md-init-state`,Ce,w.STORAGE|w.COPY_DST),J=e.createBuffer({label:`ulg-md-telemetry`,size:D*4,usage:w.STORAGE|w.COPY_SRC}),Y=e.createBuffer({label:`ulg-md-telemetry-read`,size:D*4,usage:w.MAP_READ|w.COPY_DST}),we=Math.min(ie,(O+M+64)*4),Te=Math.max(1,Math.min(O,Math.floor(we/4)-M-16)),Ee=e.createBuffer({label:`ulg-md-linked-cell-grid`,size:Math.max(64,(Te+M+16)*4),usage:w.STORAGE}),De=e.createBindGroup({layout:H.bindGroupLayout,entries:[xe,W,G,Se,K,q,J,Ee].map((e,t)=>({binding:t,resource:{buffer:e}}))}),Oe=Number(m)/T,X=[...N],ke=Math.max(1,Number(h)||300),Ae=ke*1.25,je=Math.max(1,ke*.75),Me=0,Z=0,Ne=!1,Pe=C.EQUILIBRIUM,Fe=0,Ie=0,Le=0,Q=0,Re=0,ze=!!A,Be=Number.isFinite(Number(j))&&Number(j)>0?Number(j):null,Ve=1,He=0,Ue=null,$=!1,We=()=>{if(!ze)return 0;if(Be!=null)return Be*Ve;let e=2*le/Math.max(1,ce*Math.max(12,N[1])),t=.14*le/Math.max(1,ce*Math.max(1.5,F));return Math.max(15e-6,Math.min(t,e))*Ve},Ge=()=>{let e=Math.max(.5,Number(c)),t=Math.max(1,Math.floor(N[0]/e)),n=Math.max(1,Math.floor(N[1]/e)),r=Math.max(1,Math.floor(N[2]/e));if(t*n*r>Te){let e=Math.cbrt(Te/(t*n*r));for(t=Math.max(1,Math.floor(t*e)),n=Math.max(1,Math.floor(n*e)),r=Math.max(1,Math.floor(r*e));t*n*r>Te;)if(t>=n&&t>=r&&t>1)--t;else if(n>=r&&n>1)--n;else if(r>1)--r;else break}let i=t*n*r,a=+(M>=128&&i>=8);return{nx:t,ny:n,nz:r,totalCells:i,useCellList:a,nextBase:a?i:0}},Ke=({collectTelemetry:t=!1,scaleVel:n=1,useThermostat:r=!1,hotScale:d=1,coldScale:f=1,strainSx:_=1,strainSy:v=1,strainSz:y=1,shearXY:b=0,pulseAmp:x=0,pulsePol:ee=0,dtScale:te=1}={})=>{let S=Math.max(.05,Math.min(1,Number(te)||1)),C=Number(m)*S,w=Oe*S,T=Ge(),E=r?Math.max(.45,.28*F/Math.max(.02,w)):0,D=We(),O=ze&&D>0,k=Math.min(.85*F,.14*N[1]),A=O?.025*ce/Math.max(4e-4,w*w):0,j=new ArrayBuffer(176),ne=!!r|(O?2:0)|(Pe&15)<<8;return new Uint32Array(j,0,4).set([M,i,fe,ne]),new Float32Array(j,16,4).set([N[0],N[1],N[2],w]),new Float32Array(j,32,4).set([a,o,s,c]),new Float32Array(j,48,4).set([l,u,p,h]),new Float32Array(j,64,4).set([g>0?C/g:0,n,+!!t,Fe]),new Float32Array(j,80,4).set([d,f,_,v]),new Float32Array(j,96,4).set([y,b,x,ee]),new Uint32Array(j,112,4).set([T.nx,T.ny,T.nz,T.nextBase]),new Float32Array(j,128,4).set([F,ae,oe,E]),new Float32Array(j,144,4).set([I,ue,L,de]),new Float32Array(j,160,4).set([D,O?He:0,k,A]),e.queue.writeBuffer(xe,0,j),T},qe=Math.ceil(M/64);function Je(e,t){t.nextBase>0&&(e.setPipeline(he.pipeline),e.dispatchWorkgroups(Math.max(1,Math.ceil(t.totalCells/64))),e.setPipeline(B.pipeline),e.dispatchWorkgroups(qe)),i===S.MORSE_EAM&&(e.setPipeline(ve.pipeline),e.dispatchWorkgroups(qe)),e.setPipeline(H.pipeline),e.dispatchWorkgroups(qe)}function Ye(e,{shearWallVel:t=0,thermalDeltaT:n=0}={}){Pe=Math.max(0,Math.min(5,Math.trunc(Number(e)||0))),Fe=Number(t)||0,Ie=Number(n)||0}function Xe(e,{accelInternal:t=null,strength:n=null}={}){let r=!!e;return t!==void 0&&(Be=t!=null&&Number.isFinite(Number(t))&&Number(t)>0?Number(t):null),n!=null&&Number.isFinite(Number(n))&&Number(n)>0&&(Ve=Math.max(.1,Math.min(5,Number(n)))),r!==ze&&(ze=r,He=0,Ne=!1),Ze()}function Ze(){let e=We(),t=e*(1e6/(T*T));return{enabled:ze,strength:Ve,accelInternal:e,accelAPerPs2:t}}function Qe({strainX:t=0,strainY:n=0,strainZ:r=0,shearXY:i=0}={}){if($)return;let a=Math.max(.82,Math.min(1.22,1+Number(t||0))),o=Math.max(.82,Math.min(1.22,1+Number(n||0))),s=Math.max(.82,Math.min(1.22,1+Number(r||0))),c=Math.max(-.22,Math.min(.22,Number(i||0))),l=Math.max(X[0]*.78,Math.min(X[0]*2.35,N[0]*a)),u=Math.max(X[1]*.78,Math.min(X[1]*2.35,N[1]*o)),d=Math.max(X[2]*.78,Math.min(X[2]*2.35,N[2]*s)),f=l/Math.max(1e-6,N[0]),p=u/Math.max(1e-6,N[1]),m=d/Math.max(1e-6,N[2]);N[0]=l,N[1]=u,N[2]=d,Le=(N[0]-X[0])/Math.max(1e-6,X[0]),Q=(N[1]-X[1])/Math.max(1e-6,X[1]),Re+=c,Ke({strainSx:f,strainSy:p,strainSz:m,shearXY:c});let h=e.createCommandEncoder({label:`ulg-md-apply-strain`}),g=h.beginComputePass();g.setBindGroup(0,De),g.setPipeline(V.pipeline),g.dispatchWorkgroups(qe),g.end(),e.queue.submit([h.finish()]),Ne=!1}function $e({polarization:t=`longitudinal`,amplitude:n=.36}={}){if($)return;let r=+(t===`transverse`);Ke({pulseAmp:Number(n)||.36,pulsePol:r});let i=e.createCommandEncoder({label:`ulg-md-inject-acoustic`}),a=i.beginComputePass();a.setBindGroup(0,De),a.setPipeline(ge.pipeline),a.dispatchWorkgroups(qe),a.end(),e.queue.submit([i.finish()])}function et(){if($)return;let t=e.createCommandEncoder({label:`ulg-md-reset-vacf`});t.copyBufferToBuffer(G,0,q,U,U),e.queue.submit([t.finish()])}function tt(){if($)return;let t=e.createCommandEncoder({label:`ulg-md-reset-msd`});t.copyBufferToBuffer(K,0,q,0,U),t.copyBufferToBuffer(G,0,q,U,U),e.queue.submit([t.finish()])}async function nt(t=10,{readTelemetry:n=!0,temperatureK:r=h,nptBarostatGPa:i=null,nonBlocking:a=!1,dtScale:o=1}={}){if($)return null;if(n&&Ue){if(a)return null;try{await Ue}catch{}if($)return null}let s=Math.max(1,Math.trunc(Number(t))),l=Math.max(.05,Math.min(1,Number(o)||1)),u=Number(m)*l,d=Number(r)>0&&Number(g)>0,f=1;if(d&&ke>0){let e=Math.max(1,Number(r)),t=Math.max(u,Number(g)),n=Math.exp(-(s*u)/t),i=e+(ke-e)*n;f=Math.max(.15,Math.min(6,i/Math.max(.5,ke)))**(.5/s)}let p=Math.max(5,Number(r)||300),_=Math.max(10,Math.min(p*.65,Ie||p*.35)),v=p+_,y=Math.max(5,p-_),b=Math.max(1,Math.min(s,14)),x=Math.max(.5,Math.min(2.8,v/Math.max(10,Ae))),ee=Math.max(.3,Math.min(1.6,y/Math.max(10,je))),S=Math.max(.96,Math.min(1.018,x**(.5/b))),T=Math.max(.955,Math.min(1.015,ee**(.5/b)));if(!Ne||s>1){let t=e.createCommandEncoder({label:`ulg-md-batch-${s}`});if(!Ne){let e=Ke({collectTelemetry:!1,scaleVel:1,useThermostat:!1,hotScale:1,coldScale:1,dtScale:l}),n=t.beginComputePass({label:`ulg-md-init-forces`});n.setBindGroup(0,De),Je(n,e),n.end(),Ne=!0}if(s>1){let e=Ke({collectTelemetry:!1,scaleVel:f,useThermostat:d,hotScale:S,coldScale:T,dtScale:l}),n=t.beginComputePass({label:`ulg-md-steps-loop`});n.setBindGroup(0,De);for(let t=0;t<s-1;t+=1)n.setPipeline(_e.pipeline),n.dispatchWorkgroups(qe),Je(n,e),n.setPipeline(ye.pipeline),n.dispatchWorkgroups(qe);n.end()}e.queue.submit([t.finish()])}let O=e.createCommandEncoder({label:`ulg-md-final-step`}),k=Ke({collectTelemetry:n,scaleVel:f,useThermostat:d,hotScale:S,coldScale:T,dtScale:l}),A=O.beginComputePass({label:`ulg-md-final-pass`});if(A.setBindGroup(0,De),n&&(A.setPipeline(z.pipeline),A.dispatchWorkgroups(2)),A.setPipeline(_e.pipeline),A.dispatchWorkgroups(qe),Je(A,k),A.setPipeline(ye.pipeline),A.dispatchWorkgroups(qe),A.end(),n&&O.copyBufferToBuffer(J,0,Y,0,D*4),e.queue.submit([O.finish()]),Me+=s,Z+=s*u,!n)return null;let j=(async()=>{if(await Y.mapAsync(w.MAP_READ),$){try{Y.unmap()}catch{}return null}let e=new Int32Array(Y.getMappedRange().slice(0,D*4));Y.unmap();let t=e[0]/I,n=e[1]/I,r=t+n,a=e[2]/I,o=e[3]/(ue*M),s=[e[4]/I,e[5]/I,e[6]/I],l=N[0]*N[1]*N[2],d=Math.max(1,3*M-3),f=M*ce,p=s[1]/Math.max(1e-6,f),m=ze?.5*(s[0]*s[0]+s[1]*s[1]+s[2]*s[2])/Math.max(1e-6,f):0,h=2*Math.max(1e-9,t-m)/(d*E);ke=Number.isFinite(h)&&h>0?h:ke,He=ze&&Number.isFinite(p)?p:0;let g=160.2176634,_=(2*t+a)/(3*l)*g,v=[e[7]/I/l*g,e[8]/I/l*g,e[9]/I/l*g],y=[(e[13]/I+e[10]/I)/l*g,(e[14]/I+e[11]/I)/l*g,(e[15]/I+e[12]/I)/l*g],b=Math.max(0,.5*N[2]*(.5*(y[0]+y[1])-y[2])*.1),x=e[81]/L,ee=x>1e-6?Math.max(-1.2,Math.min(1.2,e[80]/L/x)):0,S=e[82]/L,T=e[83]/L,O=e[116]/(de*M),A=Math.max(0,e[117]),j=Math.max(0,e[118]),ne=Math.max(0,e[119]),re=e[120]/(de*M),ie=Ze(),P=A/M,oe=j/M,le=ne/M,fe=Math.sqrt(Math.max(0,o))/Math.max(1.2,F),me=`solid`;le>=.45?me=`vapor`:le>=.18&&oe+P>=.25?me=`boiling`:(oe>=P||fe>=.28)&&(me=`liquid`);let R=new Float32Array(8),z=new Float32Array(8),he=new Float32Array(8),B=new Float32Array(8);for(let t=0;t<8;t+=1){let n=84+t*4,r=Math.max(0,e[n]);R[t]=r,r>0&&(z[t]=2*(e[n+1]/I)/(3*r*E),he[t]=e[n+2]/I/r,B[t]=e[n+3]/I/r)}if(Pe===C.THERMAL_NEMD){let e=(z[0]+z[1])*.5,t=(z[4]+z[5])*.5;e>1&&(Ae=e),t>1&&(je=t)}let V=null;if(Pe===C.SHEAR_NEMD&&Fe>1e-4){let e=Math.max(10,Math.abs(he[6]-he[1])*9822.7||2*Fe*9822.7)/Math.max(1e-10,N[1]*.65*1e-10),t=Math.abs(v[0])*1e9;e>1&&t>0&&(V=t/e)}let ge=null;if(Pe===C.THERMAL_NEMD){let e=Math.max(1,Math.abs(z[0]-z[4])),t=Math.max(1e-10,.5*N[0]*1e-10),n=Math.max(1e-20,N[1]*N[2]*1e-20),r=.5*(Math.abs(S)+Math.abs(T))*1602176634e-28/(2*n*Math.max(1e-16,u*1e-15));r>0&&(ge=r/(e/t))}if(i!=null&&Number.isFinite(Number(i))){let e=Number(i),t=Math.max(5e-4,Math.min(.012,.065/Math.max(2,se)));if(Pe===C.STRAIN){let n=Math.max(.99,Math.min(1.01,1+t*(y[1]-e))),r=Math.max(.99,Math.min(1.01,1+t*(y[2]-e)));(Math.abs(n-1)>1e-5||Math.abs(r-1)>1e-5)&&Qe({strainY:n-1,strainZ:r-1})}else{let n=Math.max(.985,Math.min(1.018,1+t*(_-e)));Math.abs(n-1)>1e-5&&Qe({strainX:n-1,strainY:n-1,strainZ:n-1})}}let _e=new Float32Array(64),ve=c/64,H=M/l;for(let t=0;t<64;t+=1){let n=(t+.5)*ve,r=4*Math.PI*n*n*ve,i=Math.max(1e-9,pe*H*r);_e[t]=e[16+t]/i}let ye=l/Math.max(1e-6,X[0]*X[1]*X[2]),U=Math.abs(Le)>.005?Math.max(-.2,Math.min(.49,-Q/Le)):null;return Object.freeze({schema:te,backend:`webgpu`,usedCellList:k.nextBase>0,cellDims:Object.freeze([k.nx,k.ny,k.nz]),experimentMode:Pe,totalSteps:Me,timeFs:Z,atomCount:M,boxLengthsA:Object.freeze([...N]),initBoxLengthsA:Object.freeze([...X]),volumeRatio:ye,strainX:Le,strainY:Q,shearXY:Re,poissonMeasured:U,kineticEnergyEv:t,potentialEnergyEv:n,totalEnergyEv:r,temperatureK:h,pressureGPa:_,diagPressureGPa:Object.freeze(y),msdA2:o,lindemannRatio:fe,meanCoordination:O,idealCoordination:ae,solidFraction:P,liquidFraction:oe,vaporFraction:le,emergentPhase:me,gravityEnabled:ie.enabled,gravityAccelInternal:ie.accelInternal,gravityAccelAPerPs2:ie.accelAPerPs2,meanYFrac:re,vacf:ee,momentum:s,stressOffDiagGPa:v,surfaceTensionNPerM:b,nemdViscosityPaS:V,nemdThermalCondWPerMK:ge,slabTempK:z,slabVx:he,slabVy:B,rdf:_e})})();Ue=j;try{return await j}finally{Ue===j&&(Ue=null)}}async function rt(){let t=e.createBuffer({size:U,usage:w.MAP_READ|w.COPY_DST}),n=e.createBuffer({size:U,usage:w.MAP_READ|w.COPY_DST}),r=e.createCommandEncoder({label:`ulg-md-read-pos-vel`});r.copyBufferToBuffer(W,0,t,0,U),r.copyBufferToBuffer(G,0,n,0,U),e.queue.submit([r.finish()]);try{await Promise.all([t.mapAsync(w.MAP_READ),n.mapAsync(w.MAP_READ)]);let e=new Float32Array(t.getMappedRange().slice(0,U)),r=new Float32Array(n.getMappedRange().slice(0,U));return t.unmap(),n.unmap(),{positions:e,velocities:r}}finally{t.destroy(),n.destroy()}}return Object.freeze({schema:te,atomCount:M,rNearestNeighborA:F,idealCoordination:ae,get boxLengthsA(){return[...N]},get initBoxLengthsA(){return[...X]},positionsBuffer:W,velocitiesBuffer:G,forcesBuffer:Se,setExperimentMode:Ye,setGravity:Xe,getGravity:Ze,applyStrain:Qe,injectAcousticPulse:$e,resetVacfOrigin:et,resetMsdOrigin:tt,stepBatch:nt,readPositionsAndVelocities:rt,destroy(){$=!0;for(let e of[xe,W,G,Se,K,q,J,Y,Ee])try{e.destroy()}catch{}}})}function j(e,t=8,n=32){let r=Array.isArray(e)?e.length:0,i=new Float32Array(n),a=new Float32Array(n);if(r<4)return{freqsThz:i,vdos:a,peakThz:0,effectiveDebyeK:0};let o=Math.min(24,500/Math.max(1,t)),s=1e-6,c=0;for(let l=0;l<n;l+=1){let u=(l+.5)/n*o;i[l]=u;let d=2*Math.PI*u*.001,f=0;for(let n=0;n<r;n+=1){let i=.5*(1+Math.cos(Math.PI*n/Math.max(1,r-1)));f+=e[n]*i*Math.cos(d*n*t)}let p=Math.max(0,f);a[l]=p,p>s&&(s=p,c=l)}for(let e=0;e<n;e+=1)a[e]/=s;let l=i[c];return{freqsThz:i,vdos:a,peakThz:l,effectiveDebyeK:l*47.99243*1.25}}function ne(e){return!e||typeof e.registerModule!=`function`?null:{mechMod:e.registerModule({method:{model:`md-mechanical-probe`,version:`1`},kernel:{sourceModule:`src/runtime/gpuMath/molecularDynamicsWebGpu.js`,entryPoint:`apply_affine_strain`,workgroupSize:64,wgsl:k},parameterSchema:{strainX:{type:`number`,min:-.18,max:.18},shearXY:{type:`number`,min:-.18,max:.18},steps:{type:`number`,min:1,max:512}},stateLayout:{tensorId:`md_crystal_stress_strain`,dtype:`f32`,components:4},stepCapsule:async(e,t)=>{let n=t?.device;if(!n)throw Error(`md-mechanical-probe@1 requires a WebGPU device`);let r=e?.parameters||{},i=A(n,{...re(r.crystal||{crystalStructure:`fcc`,cellsPerSide:2,latticeConstantA:4.05,massU:27,temperatureK:100}),...r.potential||{}});try{i.setExperimentMode(C.STRAIN);let e=await i.stepBatch(6,{readTelemetry:!0,temperatureK:r.temperatureK??100});return i.applyStrain({strainX:r.strainX??-.02,shearXY:r.shearXY??0}),{status:`ok`,baseline:e,strained:await i.stepBatch(r.steps??12,{readTelemetry:!0,temperatureK:r.temperatureK??100})}}finally{i.destroy()}}}),nemdMod:e.registerModule({method:{model:`md-nemd-transport`,version:`1`},kernel:{sourceModule:`src/runtime/gpuMath/molecularDynamicsWebGpu.js`,entryPoint:`vv_second_kick_reduce`,workgroupSize:64,wgsl:k},parameterSchema:{mode:{type:`number`,min:0,max:5},steps:{type:`number`,min:1,max:512}},stateLayout:{tensorId:`md_nemd_slab_transport`,dtype:`f32`,components:4},stepCapsule:async(e,t)=>{let n=t?.device;if(!n)throw Error(`md-nemd-transport@1 requires a WebGPU device`);let r=e?.parameters||{},i=A(n,{...re(r.crystal||{crystalStructure:`fcc`,cellsPerSide:2,latticeConstantA:4.05,massU:27,temperatureK:300}),...r.potential||{}});try{return i.setExperimentMode(r.mode??C.THERMAL_NEMD,{shearWallVel:r.shearWallVel??.12,thermalDeltaT:r.thermalDeltaT??120}),{status:`ok`,telemetry:await i.stepBatch(r.steps??20,{readTelemetry:!0,temperatureK:r.temperatureK??300})}}finally{i.destroy()}}})}}function re({crystalStructure:e=`fcc`,cellsPerSide:t=3,cellsVec:n=null,vacuumZFactor:r=1,chamberScale:i=1,vacancyFraction:a=0,latticeConstantA:o=4.05,massU:s=26.982,temperatureK:c=300,seed:l=1337}={}){let u=Math.max(2,Math.trunc(t)),d=Array.isArray(n)?Math.max(2,Math.trunc(n[0])):u,f=Array.isArray(n)?Math.max(2,Math.trunc(n[1])):u,p=Array.isArray(n)?Math.max(2,Math.trunc(n[2])):u,m=Math.max(1,Number(r)||1),h=Math.max(1,Math.min(3,Number(i)||1)),g=Math.max(0,Math.min(.08,Number(a)||0)),_=Number(o),v=String(e||`fcc`).toLowerCase(),y,b=[1,1,1],x=_/Math.SQRT2,ee=12;if(v===`bcc`||v.startsWith(`cscl`))y=[[0,0,0],[.5,.5,.5]],x=_*Math.sqrt(3)/2,ee=14;else if(v===`diamond`||v.startsWith(`zincblende`)||v.startsWith(`cristobalite`))y=[[0,0,0],[.5,.5,0],[.5,0,.5],[0,.5,.5],[.25,.25,.25],[.75,.75,.25],[.75,.25,.75],[.25,.75,.75]],x=_*Math.sqrt(3)/4,ee=4;else if(v===`hcp`){let e=_/Math.SQRT2;b=[e/_,Math.sqrt(3)*e/_,1.632993*e/_],y=[[0,0,0],[.5,.5,0],[0,1/3,.5],[.5,5/6,.5]],x=e,ee=12}else y=[[0,0,0],[.5,.5,0],[.5,0,.5],[0,.5,.5]],x=_/Math.SQRT2,ee=12;let te=l>>>0,S=()=>(te=Math.imul(1664525,te)+1013904223>>>0,(te+.5)/4294967296),C=()=>Math.sqrt(-2*Math.log(S()))*Math.cos(2*Math.PI*S()),w=y.length,T=w*d*f*p,D=null,O=0;if(g>0&&T>=64){O=Math.max(1,Math.min(Math.floor(T*.05),Math.round(T*g)));let e=Math.max(3,Math.floor(T/(O+1)));D=new Set;for(let t=1;t<=O;t+=1)D.add((t*e+Math.floor(e*.5))%T);O=D.size}let k=T-O,A=new Float32Array(k*4),j=new Float32Array(k*4),ne=_*b[0],re=_*b[1],M=_*b[2],ie=d*ne,N=f*re,P=p*M,F=ie*h,ae=N*h,oe=P*m*h,se=h>1.01?.5*(F-ie):0,ce=h>1.01?.5*(ae-N):0,le=m>1.01||h>1.01?.5*(oe-P):0,I=Math.sqrt(Math.max(1e-9,E*c/Math.max(s,1e-6))),ue=0,L=0,de=0,fe=0,pe=0;for(let e=0;e<d;e+=1)for(let t=0;t<f;t+=1)for(let n=0;n<p;n+=1)for(let r=0;r<w;r+=1){let i=D!==null&&D.has(ue);if(ue+=1,i)continue;let a=y[r],o=L*4;A[o+0]=(e+a[0])*ne+se,A[o+1]=(t+a[1])*re+ce,A[o+2]=(n+a[2])*M+le,A[o+3]=1;let c=C()*I,l=C()*I,u=C()*I;j[o+0]=c,j[o+1]=l,j[o+2]=u,j[o+3]=s,de+=c,fe+=l,pe+=u,L+=1}de/=k,fe/=k,pe/=k;let me=0;for(let e=0;e<k;e+=1){let t=e*4,n=j[t+0]-de,r=j[t+1]-fe,i=j[t+2]-pe;j[t+0]=n,j[t+1]=r,j[t+2]=i,me+=.5*s*(n*n+r*r+i*i)}let R=.5*(3*k-3)*E*c,z=me>0?Math.sqrt(R/me):0;for(let e=0;e<k;e+=1){let t=e*4;j[t+0]*=z,j[t+1]*=z,j[t+2]*=z}return{crystalStructure:v,atomCount:k,rNearestNeighborA:x,idealCoordination:ee,positions:A,velocities:j,boxLengthsA:[F,ae,oe]}}var M=`ulg.compound.recursive-pipeline-webgpu.v1`,ie=`ulg-recursive-compound-feedback-webgpu.v1`,N=602214076e15,P=8.314462618,F=1602176634e-28,ae=1602176634e-28,oe=88541878128e-22,se=529177210903e-22;function ce(e){let t=l(e),n=t.reduce((e,t)=>Math.max(e,t.n),0);if(n===1)return!0;let r=t.find(e=>e.n===n&&e.l===1)?.occupancy??0;return r>0&&(r>=n||n===2&&r>=1||n===3&&r>=2||n>=6&&r>=5)}function le(e){if(!Array.isArray(e)||e.length!==2)return null;let t=[...e].sort((e,t)=>e.count-t.count);if(t[0].count!==1||t[1].count!==2)return null;let n=t[0],r=t[1],i=l(n.Z),a=i.reduce((e,t)=>Math.max(e,t.n),0),o=i.find(e=>e.n===a&&e.l===1)?.occupancy??0,s=i.find(e=>e.n===a&&e.l===0)?.occupancy??0,c=l(r.Z),u=c.reduce((e,t)=>Math.max(e,t.n),0),d=c.find(e=>e.n===u&&e.l===1)?.occupancy??0;return o===2&&s===2&&a>=3&&d===4&&L(r.Z)>L(n.Z)+.35?Object.freeze({center:n,ligand:r,maxNA:a,maxNX:u}):null}var I=Object.freeze([{id:`rocksalt-B1`,spaceGroup:`Fm-3m (225)`,madelung:1.74756,coord:6,packing:.68,stoich:`AB`},{id:`cscl-B2`,spaceGroup:`Pm-3m (221)`,madelung:1.76267,coord:8,packing:.72,stoich:`AB`},{id:`zincblende-B3`,spaceGroup:`F-43m (216)`,madelung:1.63806,coord:4,packing:.56,stoich:`AB`},{id:`fluorite-C1`,spaceGroup:`Fm-3m (225)`,madelung:2.51939,coord:8,packing:.66,stoich:`AB2`},{id:`rutile-C4`,spaceGroup:`P4_2/mnm (136)`,madelung:2.408,coord:6,packing:.62,stoich:`AB2`},{id:`corundum-D51`,spaceGroup:`R-3c (167)`,madelung:4.1719,coord:6,packing:.65,stoich:`A2B3`},{id:`cristobalite-C9`,spaceGroup:`Fd-3m (227)`,madelung:2.201,coord:4,packing:.43,stoich:`AX2-covalent`}]);function ue(e){let t=l(e).reduce((e,t)=>Math.max(e,t.n),1),n=1+.55*(Math.max(1,u(e))-1)+(t>3?.8:0);return Math.max(.65,Math.min(4.8,t*t/n*.72))}function L(e){let t=l(e),n=t.reduce((e,t)=>Math.max(e,t.n),1);if(n===1)return e===1?2.2:3.2;let r=0,i=0,a=0;for(let e of t)e.n===n&&(e.l===0||e.l===1)?r+=e.occupancy:e.n===n-1?i+=e.occupancy:a+=e.occupancy;let o=.35*Math.max(0,r-1)+.85*i+1*a,s=Math.max(1,e-o),c=n<=3?n:3.4+.3*(n-3),u=Math.max(.55,Math.min(2.6,.385*c*c/s**.68));return Math.max(.7,Math.min(4,.359*(s/(u*u))+.744))}function de(e){let t=i(e).elements.map(e=>({sym:e.symbol,Z:e.Z,count:e.count}));if(t.length===0)throw RangeError(`Cannot parse formula: ${e}`);let n=[];for(let e of t)for(let t=0;t<e.count&&n.length<12;t+=1)n.push({sym:e.sym,Z:e.Z,r:ue(e.Z)});if(n.length===1)return[{Z:n[0].Z,x:0,y:0,z:0}];if(n.length===2){let e=Math.max(1.4,(n[0].r+n[1].r)*.88);return[{Z:n[0].Z,x:-.5*e,y:0,z:0},{Z:n[1].Z,x:.5*e,y:0,z:0}]}let r=new Map;for(let e of n)r.set(e.Z,(r.get(e.Z)||0)+1);n.sort((e,t)=>{let n=+(e.Z===1),i=+(t.Z===1);if(n!==i)return n-i;let a=r.get(e.Z)||99,o=r.get(t.Z)||99;if(a!==o)return a-o;let s=L(e.Z),c=L(t.Z);return Math.abs(s-c)>.05?s-c:t.Z-e.Z});let a=n[0],o=n.slice(1),s=[[.8165,.5774,0],[-.8165,.5774,0],[0,-.5774,.8165],[0,-.5774,-.8165],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[.577,.577,.577]],c=u(a.Z),l=o.length===2&&(c===4||c===2),d=[{Z:a.Z,x:0,y:0,z:0}];for(let e=0;e<o.length;e+=1){let t=o[e],n=Math.max(1.75,(a.r+t.r)*1.15),r=s[e%s.length];l&&(r=e===0?[1,0,0]:[-1,0,0]),d.push({Z:t.Z,x:r[0]*n,y:r[1]*n,z:r[2]*n})}return d}function fe(e,{crystalStructure:t=`rocksalt-B1`,latticeConstantA:n=5.2,cellsPerSide:r=2,paulingIonicity:a=.65}={}){let o=i(e),s=o.elements.map(e=>({sym:e.symbol,Z:e.Z,count:e.count,en:L(e.Z),rA:Math.max(.45,Math.min(2.3,ue(e.Z)*.529177))}));if(s.length===0)throw RangeError(`Cannot build crystal for formula: ${e}`);let c=[...s].sort((e,t)=>e.en-t.en||t.Z-e.Z),l=c[0],u=c[c.length-1],d=c.length,f=c.map((e,t)=>d===1?0:t===0?Number((a*(c.length===2?Math.max(1,u.count/l.count):1)).toFixed(2)):t===d-1?Number((-a*Math.max(1,l.count/u.count)).toFixed(2)):0),p,m=`Fm-3m (225)`,h=1,g=String(t||`rocksalt-B1`).toLowerCase();if(g.includes(`rocksalt`)||g.includes(`b1`))m=`Fm-3m (225)`,p=[[0,0,0,0],[.5,.5,0,0],[.5,0,.5,0],[0,.5,.5,0],[.5,0,0,1],[0,.5,0,1],[0,0,.5,1],[.5,.5,.5,1]];else if(g.includes(`cscl`)||g.includes(`b2`))m=`Pm-3m (221)`,p=[[0,0,0,0],[.5,.5,.5,1]];else if(g.includes(`zincblende`)||g.includes(`b3`))m=`F-43m (216)`,p=[[0,0,0,0],[.5,.5,0,0],[.5,0,.5,0],[0,.5,.5,0],[.25,.25,.25,1],[.75,.75,.25,1],[.75,.25,.75,1],[.25,.75,.75,1]];else if(g.includes(`fluorite`)||g.includes(`c1`))m=`Fm-3m (225)`,p=[[0,0,0,0],[.5,.5,0,0],[.5,0,.5,0],[0,.5,.5,0],[.25,.25,.25,1],[.75,.25,.25,1],[.25,.75,.25,1],[.25,.25,.75,1],[.75,.75,.25,1],[.75,.25,.75,1],[.25,.75,.75,1],[.75,.75,.75,1]];else if(g.includes(`rutile`)||g.includes(`c4`))m=`P4_2/mnm (136)`,h=.65,p=[[0,0,0,0],[.5,.5,.5,0],[.305,.305,0,1],[.695,.695,0,1],[.805,.195,.5,1],[.195,.805,.5,1]];else if(g.includes(`corundum`)||g.includes(`d51`))m=`R-3c (167)`,h=1.35,p=[[.16,.16,.15,0],[.66,.66,.35,0],[.16,.66,.65,0],[.66,.16,.85,0],[0,.42,.25,1],[.42,0,.25,1],[.5,.5,.08,1],[0,.92,.75,1],[.92,0,.75,1],[.5,.5,.58,1]];else if(g.includes(`cristobalite`)||g.includes(`c9`))m=`Fd-3m (227)`,p=[[0,0,0,0],[.5,.5,0,0],[.5,0,.5,0],[0,.5,.5,0],[.25,.25,.25,0],[.75,.75,.25,0],[.75,.25,.75,0],[.25,.75,.75,0],[.125,.125,.125,1],[.875,.875,.125,1],[.875,.125,.875,1],[.125,.875,.875,1],[.625,.625,.125,1],[.375,.375,.125,1],[.375,.625,.875,1],[.625,.375,.875,1],[.625,.125,.625,1],[.375,.875,.625,1],[.375,.125,.375,1],[.625,.875,.375,1],[.125,.625,.625,1],[.875,.375,.625,1],[.875,.625,.375,1],[.125,.375,.375,1]];else{m=g.includes(`alloy`)?`Fm-3m (225)`:`P1 (molecular crystal)`;let t=de(e),r=[[.25,.25,.25],[.75,.75,.25],[.75,.25,.75],[.25,.75,.75]],i=.529177/Math.max(2.5,n);p=[];for(let e of r)if(g.includes(`alloy`)){let t=p.length%c.length;p.push([e[0],e[1],e[2],t])}else for(let n of t){let t=Math.max(0,c.findIndex(e=>e.Z===n.Z));p.push([e[0]+n.x*i*.72,e[1]+n.y*i*.72,e[2]+n.z*i*.72,t])}}let _=Math.max(2.6,Number(n)||5.2),v=_*h,y=Math.max(1,Math.min(3,Math.trunc(r))),b=y,x=y,ee=y*_,te=b*_,S=x*v,C=[];for(let e=0;e<y;e+=1)for(let t=0;t<b;t+=1)for(let n=0;n<x;n+=1)for(let[r,i,a,o]of p){let s=o===1?c.length-1:Math.min(c.length-1,o),l=c[s],u=(e+r+10)%y*_,d=(t+i+10)%b*_,p=(n+a+10)%x*v;C.push({x:u,y:d,z:p,Z:l.Z,charge:f[s]??0,rA:l.rA,spIdx:s})}let w=C.length,T=new Float32Array(w*4),E=new Float32Array(w*4);for(let e=0;e<w;e+=1){let t=C[e];T[e*4+0]=t.x,T[e*4+1]=t.y,T[e*4+2]=t.z,T[e*4+3]=t.rA,E[e*4+0]=t.Z,E[e*4+1]=t.charge,E[e*4+2]=t.rA,E[e*4+3]=t.spIdx}let D=[],O=_*(g.includes(`cristobalite`)||g.includes(`c9`)?.28:g.includes(`cscl`)||g.includes(`b2`)?.94:g.includes(`rocksalt`)||g.includes(`b1`)?.58:g.includes(`zincblende`)||g.includes(`b3`)||g.includes(`fluorite`)||g.includes(`c1`)?.52:.78);for(let e=0;e<w;e+=1)for(let t=e+1;t<w;t+=1){if(c.length>=2&&!g.includes(`alloy`)&&C[e].spIdx===C[t].spIdx)continue;let n=Math.hypot(C[e].x-C[t].x,C[e].y-C[t].y,C[e].z-C[t].z);n>.55&&n<=O&&D.push(e,t)}let k=c.map((e,t)=>Object.freeze({Z:e.Z,symbol:e.sym,formalCharge:f[t]??0,radiusA:e.rA,count:C.filter(e=>e.spIdx===t).length}));return Object.freeze({formula:o.canonicalFormula,prototype:t,spaceGroup:m,latticeConstantA:_,boxLengthsA:Object.freeze([ee,te,S]),atomCount:w,positions:T,speciesMeta:E,bonds:new Uint32Array(D),bondCount:D.length/2,speciesLegend:Object.freeze(k)})}async function pe(a,o,{temperatureK:s=300,runLiveMd:d=!0,mdSteps:f=12,mdCellsPerSide:p=3,reactionContext:m=null}={}){let h=String(o||``).trim(),g=i(h),_=g.elements.map(e=>({sym:e.symbol,Z:e.Z,count:e.count})),v=g.sites,y=Object.fromEntries(_.map(e=>[e.sym,e.count]));if(_.length===0)throw RangeError(`Invalid compound formula: ${o}`);let b=0,x=0,te=0,C=0,w=0,T=0,E=!0,D=1/0,O=-1/0,k=0;for(let e of v){let t=c(e.Z,e.A);b+=e.Z*e.count,x+=t.A*e.count,te+=t.bindingEnergyMeV*e.count,C+=e.atomicMassU*e.count,w+=(r[e.Z-1]||t.atomicMassU)*e.count,T=Math.max(T,t.chargeRadiusFm),k+=e.count,ce(e.Z)||(E=!1);let n=L(e.Z);n<D&&(D=n),n>O&&(O=n)}let j=C/Math.max(1e-6,w),ne=0,pe=0;for(let e of v)e.Z===1&&(ne+=e.atomicMassU*e.count,pe+=e.count);let me=pe>0?ne/pe:r[0],R=Math.max(0,O-D),z=1-Math.exp(-.25*R*R),he=le(_),B=!!he,V=!B&&!E&&z>=.3,ge=!B&&!E&&!V,_e=C*.001,ve=_e/N,H=null,ye=k<=10&&b%2==0;if(a&&typeof a.createBuffer==`function`&&ye){let e=de(h);try{H=await n(a,e,{maxScf:25,volDim:20,basisName:`auto`})}catch{H=null}}let U=`molecular-fcc`,be=`P1 (molecular)`,xe=4.5,W=1e3,G=22e8,Se=0,K=.45,Ce=Number.isFinite(H?.homoEnergyHa)&&H.homoEnergyHa<-.05?-H.homoEnergyHa*27.211386245988:null,q=Ce==null?H?Math.max(1.2,Math.min(13.5,H.homoLumoGapEv*.45)):5.5:Math.max(1.5,Math.min(13.5,Ce*.74)),J=ge,Y=273,we=373,Te=260,Ee=e=>{let t=l(e),n=t.reduce((e,t)=>Math.max(e,t.n),1);if(n===1)return e===1?.37:.32;let r=0,i=0,a=0;for(let e of t)e.n===n&&(e.l===0||e.l===1)?r+=e.occupancy:e.n===n-1?i+=e.occupancy:a+=e.occupancy;let o=Math.max(1,e-(.35*Math.max(0,r-1)+.85*i+a)),s=n<=3?n:3.4+.3*(n-3);return Math.max(.55,Math.min(2.4,.385*s*s/o**.68))},De=(e,t)=>{let n=l(e),r=n.reduce((e,t)=>Math.max(e,t.n),1);if(t>0){let e=Math.max(1,r-1),i=e<=3?e:3.4+.25*(e-3),a=n.some(e=>e.l===2&&e.occupancy>0&&e.occupancy<10),o=(.275*i*i+.22)*(a?.62:1);return Math.max(.45,Math.min(1.85,o/Math.max(1,t)**.36))}return Math.max(1.25,Math.min(2.25,Ee(e)+.72+.08*Math.abs(t)))};if(B){let{center:e,ligand:t}=he,n=Math.max(135e-12,(ue(e.Z)+ue(t.Z))*se*.66),r=8*n/Math.sqrt(3),i=Math.max(2e-29,r**3/8);U=`cristobalite-C9`,be=`Fd-3m (227)`,xe=r*1e10,W=Math.max(1200,Math.min(9e3,ve/i));let a=Math.max(2.2,Math.min(5.8,32e-11/n*(1.22+.48*R)));K=Math.max(5.5,Math.min(20,2.35*a)),G=Math.max(18e9,Math.min(12e10,K*F*.16/i)),Se=.72*G,q=Math.max(4.5,Math.min(10.5,4.2+2.6*R)),J=!1,Te=Math.max(260,Math.min(1150,145*Math.sqrt(G*1e-9/Math.max(.5,W*.001)))),Y=Math.max(1150,Math.min(2600,145*K+220)),we=Math.max(Y*1.35,Y+750)}else if(V){let e=[..._].sort((e,t)=>L(e.Z)-L(t.Z)),t=e[0],n=e[e.length-1],r=_.map(e=>e.count).sort((e,t)=>e-t),i=r.length>=2&&r[0]===1&&r[1]===2?`AB2`:r.length>=2&&r[0]===2&&r[1]===3?`A2B3`:`AB`,a=Math.max(1,Math.min(3,8-u(n.Z))),o=Math.max(1,Math.min(4,Math.round(a*n.count/Math.max(1,t.count)))),s=Math.max(1,Math.min(6,o*a)),c=De(t.Z,o),d=De(n.Z,-a),f=c/Math.max(.5,d),p=Math.max(175e-12,(c+d)*1e-10),m=I.filter(e=>!(e.stoich!==i||e.id===`cscl-B2`&&f<.732)),h=m[0]||I[0],g=1/0;for(let e of m.length?m:I){let t=-(e.madelung*s*ae*ae/(4*Math.PI*oe*p))*(1-1/9);t<g&&(g=t,h=e)}U=h.id,be=h.spaceGroup,K=Math.max(1.8,Math.min(14,Math.abs(g)/F/Math.max(1,i===`A2B3`?2.5:1)));let v=i===`A2B3`&&o>=3?.58:1,y=Math.max(18e-30,_.reduce((e,n)=>{let r=(n.Z===t.Z?c:d)*1e-10;return e+4*Math.PI/3*r**3*n.count},0)*v/h.packing);W=Math.max(600,Math.min(24e3,ve/y)),xe=Math.cbrt(y*4)*1e10,G=Math.max(8e9,8*Math.abs(g)/(9*y)),Se=.44*G,q=l(t.Z).find(e=>e.l===2&&e.occupancy>0&&e.occupancy<10)?Math.max(1.8,Math.min(4.2,1.55+1.15*z)):Math.max(2.5,Math.min(11.5,3.2+5.5*z)),J=!1,Te=Math.max(150,Math.min(950,120*Math.sqrt(G*1e-9/(W*.001)))),Y=Math.max(450,Math.min(3100,145*K+120)),we=Math.max(Y*1.45,Y+550)}else if(ge){U=`fcc-alloy`,be=`Fm-3m (225)`;let e=_.reduce((e,t)=>e+4*Math.PI/3*(ue(t.Z)*se*1.22)**3*t.count,0),t=_.reduce((e,t)=>e+Math.max(1,u(t.Z))*t.count,0)/Math.max(1,k),n=Math.cbrt(e/Math.max(1,k)*3/(4*Math.PI))/se;W=Math.max(600,Math.min(24e3,ve/Math.max(1e-29,e))),xe=Math.cbrt(e/Math.max(1,k)*4)*1e10,K=Math.max(.6,Math.min(9.5,1.45*t/Math.max(1.4,n)*k*.65)),G=Math.max(5e9,1.9*K*F/Math.max(1e-29,e)),Se=.44*G,q=0,J=!0,Te=Math.max(60,Math.min(1200,118*Math.sqrt(G*1e-9/(W*.001)))),Y=Math.max(250,Math.min(3600,360*K/Math.max(1,k)+120)),we=Math.max(Y*1.5,Y+600)}else{let e=H?.dipoleDebye??(R>.3?1.4*R:0),t=!!y.H,n=!!(y.N||y.O||y.F),i=(y.N||0)*1+(y.O||0)*2+(y.F||0)*3,a=t&&n?.21*Math.min(y.H,i):0,o=a>0?a*.095*(1-Math.sqrt(r[0]/Math.max(.5,me))):0,c=.012*w**.72+.045*e*e;K=Math.max(.01,c+a+o);let l=t&&n?.52:.64,u=_.reduce((e,t)=>{let n=t.Z===1?1.15:Math.min(2.3,Ee(t.Z)+.85);return e+4*Math.PI/3*n**3*t.count*(k>1?l:1)},0),d=t&&n?.44:.5,f=Math.max(16e-30,u*1e-30/d);W=Math.max(40,Math.min(4500,ve/f)),xe=Math.cbrt(f*4)*1e10,G=Math.max(2e8,K*F/f*1.8),Y=Math.max(12,Math.min(600,460*K+12)),Se=s<Y?.35*G:0,we=Math.max(Y*1.18+5,K*F*N/(t&&n?132:94)),Te=Math.max(60,Math.min(450,Y*.9/Math.sqrt(Math.max(.2,j))))}let Oe=Math.max(2,_.reduce((e,t)=>e+Math.max(1,u(t.Z))*t.count,0)),X=W/Math.max(1e-27,ve),ke=X*Oe,Ae=3713e-17*Math.sqrt(Math.max(1e24,ke)),je=1,Me=1/0;if(!J)if(V||B){let e=Math.max(2.854,Math.max(q+1.8,(q>6.8&&V?1.56:1.25)*q)),t=1/Math.max(.25,1-(2.254/e)**2),n=1+(Ae/e)**2*(.34+.08*t);je=Math.max(1.15,Math.min(3.4,Math.sqrt(n))),Me=n+(B?1.15*z**2+.7:Math.max(1.2,5.4*z**1.6*(.65+.35*Math.min(2.5,Oe/8))))}else{let e=Math.max(12,q+10.5),t=Math.min(.65,.22*(Ae/e)**2),n=(1+2*t)/Math.max(.18,1-t);je=Math.max(1.02,Math.min(2.2,Math.sqrt(n)));let r=k===3&&!y.H&&_.some(e=>e.count===1&&u(e.Z)===4)||k===5&&y.H===4&&_.length===2,i=H?.dipoleDebye??(R>.3?1.4*R:0),a=r?0:i,o=!!y.H,c=!!(y.N||y.O||y.F),l=o&&c&&a>.8?2.65:1,d=a*(o&&c&&H?.dipoleDebye!=null?1.45:1)*333564e-35,f=Math.max(80,Math.min(450,Math.max(s,Y*1.05))),p=n+X*l*d*d/(9*oe*1380649e-29*f)*(n+2)**2;Me=Math.max(n,(p+Math.sqrt(p*p+8*n*n))/4)}let Z=null;a&&typeof a.createBuffer==`function`&&(Z=(await ee(a,[J?{mode:0,conductionElectronDensityPerM3:Math.max(1e27,W/Math.max(1e-27,ve)*k),interbandOscillators:[],pathLengthM:.2}:{mode:2,electronicGapEv:Math.max(.25,q),refractiveIndex:je,pathLengthM:.2}]))?.results?.[0]??null);let Ne=Math.max(15,Math.min(s,.65*Y)),Pe=ve/Math.max(1,W)*1e30,Fe=U.startsWith(`cscl`)||U===`bcc`?2:U.startsWith(`zincblende`)||U===`diamond`||U.startsWith(`cristobalite`)?8:4,Ie=Math.max(2.6,Math.min(9.5,Math.cbrt(Pe*Fe))),Le=Ie*(Fe===2?Math.sqrt(3)/2:Fe===8?Math.sqrt(3)/4:1/Math.SQRT2),Q=Object.freeze({crystalStructure:U,latticeConstantA:Ie,massU:Math.max(2,C),potentialModel:B?S.STILLINGER_WEBER:V?S.MORSE_EAM:S.LENNARD_JONES,modelName:B?`Stillinger-Weber (Tetrahedral Covalent Network)`:V?`Morse+EAM (Ionic Lattice)`:`Lennard-Jones (Molecular/Dispersion)`,epsilonEv:B?Math.max(.35,Math.min(2.6,K/5)):Math.max(.005,Math.min(1.5,K/8)),sigmaOrR0A:B?Math.max(1.5,Le/1.1225):V?Math.max(1.8,Le*1.08):Math.max(1.8,Le/2**(1/6)),alphaOrLambda:B?21:1.4,eamAEv:V?K*.2:0,eamBeta:1.4,swGamma:B?1.2:0,rcutA:B?Math.min(Ie*1.35,Le/1.1225*1.8):Math.max(4.5,Ie*1.25),dtFs:Math.min(2,Math.max(.5,.14*Math.sqrt(Math.max(2,C)))),defaultTemperatureK:Ne}),Re=null;if(d&&a&&typeof a.createBuffer==`function`){let e=A(a,{...re({crystalStructure:Q.crystalStructure,cellsPerSide:p,latticeConstantA:Q.latticeConstantA,massU:Q.massU,temperatureK:Ne}),potentialModel:Q.potentialModel,epsilonEv:Q.epsilonEv,sigmaOrR0A:Q.sigmaOrR0A,alphaOrLambda:Q.alphaOrLambda,eamAEv:Q.eamAEv,eamBeta:Q.eamBeta,swGamma:Q.swGamma,rcutA:Q.rcutA,dtFs:Q.dtFs,targetTemperatureK:Ne,thermostatCouplingFs:40});try{Re=await e.stepBatch(f,{readTelemetry:!0,temperatureK:Ne})}finally{e.destroy()}}let ze=Math.max(2e3,K*F*N*.92),Be=P*1.4*Y/_e,Ve=ze/_e,He=(e,t)=>{let n=Math.max(.001,Math.min(40,t/Math.max(1,e))),r=n/16,i=0;for(let e=0;e<16;e+=1){let t=(e+.5)*r,n=Math.exp(Math.min(60,t)),a=(n-1)*(n-1);a>1e-18&&Number.isFinite(a)&&(i+=t**4*n/a*r)}return Math.max(.01,Math.min(1,3/n**3*i))},Ue=(e,t)=>{let n=Math.min(50,Math.max(.001,t/Math.max(1,e))),r=Math.exp(n);return n*n*r/Math.max(1e-18,(r-1)*(r-1))},$;if(B||V||J||s<Y*.96){let e=He(s,Math.max(80,Te*(B?1.85:V?1.24:1))),t=1+.045*Math.min(1.5,s/Math.max(250,Y));$=3*k*P*e*t}else{let e=k===2||k===3&&!y.H&&_.some(e=>e.count===1&&u(e.Z)===4),t=k<=1?0:e?2:3,n=Math.max(0,3*k-3-t),r=!!y.H,i=r?4200:1950,a=r?1950:960,o=Math.min(n,Math.max(1,k-1)),c=Math.max(0,n-o),l=o*Ue(s,i)+c*Ue(s,a);if(s<we*1.04){let e=y.H&&(y.N||y.O||y.F)&&R>.5?6:3.2;$=((3+t)*.5+l+e)*P}else $=((3+t)*.5+l+1)*P}let We=$/_e,Ge=W*.92,Ke=1/Math.max(1,Ge)-1/Math.max(1,W),qe=Math.max(-40,Math.min(180,Y*Ke/Math.max(1e3,Be)*101325*Math.LN10)),Je=Math.max(8,Math.min(600,P*we*we*Math.LN10/ze)),Ye=Z?.spectralSamples?.find(e=>Math.abs(e.wavelengthNm-550)<=6)||Z?.spectralSamples?.[Math.floor((Z?.spectralSamples?.length||1)/2)]||null,Xe=Array.isArray(Z?.baseColorSrgb)&&Z.baseColorSrgb.length===3?Z.baseColorSrgb.map(e=>Math.max(0,Math.min(1,Number(e)||0))):J?[.74,.76,.79]:[.85,.9,.96],Ze=Number.isFinite(Ye?.nRe)&&Ye.nRe>0?Ye.nRe:je,Qe=Number.isFinite(Ye?.reflectance)?Ye.reflectance:Number.isFinite(Z?.reflectance)?Z.reflectance:J?.72:.04,$e=J?Math.max(5e5,300/Math.max(50,s)*25e6*(Te/300)):Math.max(1e-16,1e-4*Math.exp(-q/(2*8617e-8*Math.max(100,s)))),et=J?2.44300455e-8*$e*s:0,tt=V?1.5:2,nt=Math.cbrt(ve/Math.max(1,W)/Math.max(1,k))*1e10,rt=Math.max(.04,Math.min(120,C/Math.max(1,k)*31e-9*nt*Te**3/Math.max(1,tt*tt*s*k**(2/3)))),it=Math.min(1200,et+rt),at=e({materialKey:g.canonicalIsotopologue,formula:h,canonicalFormula:g.canonicalFormula,canonicalIsotopologue:g.canonicalIsotopologue,hasExplicitIsotopes:g.hasExplicitIsotopes,family:`compound`,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,generatorFingerprint:ie,nuclear:{totalProtonsZ:b,totalNucleonsA:x,molarMassU:C,isotopeMassRatio:j,totalBindingEnergyMeV:te,maxNuclearRadiusFm:T,stoichiometry:y,isotopologueSites:v},atomic:{molecularRhfSolvedOnGpu:!!H,basisUsed:H?.basisUsed??null,totalEnergyHa:H?.totalEnergyHa??null,homoLumoGapEv:H?.homoLumoGapEv??q,dipoleDebye:H?.dipoleDebye??0,dipoleVecDebye:H?.dipoleVecDebye??null,paulingIonicity:z,mullikenCharges:H?.mullikenCharges??null,bonds:H?.bonds??null},electromagnetic:{isMetal:J,bandGapEv:q,plasmaEnergyEv:J?Math.max(1.5,Number(Z?.plasmaEnergyEv)||8):0,drudeDampingEv:J?.45:.08,interbandOscillators:[],electricalConductivitySPerM:$e,staticDielectricConstant:Me,magneticPhase:b%2==1?`paramagnetic`:`diamagnetic`,opticalSrgb:Xe,refractiveIndex550Nm:Ze,reflectance550Nm:Qe,spectralWavelengthsNm:Z?.spectralSamples?.map(e=>e.wavelengthNm)??null,spectralReflectance:Z?.spectralSamples?.map(e=>e.reflectance??0)??null,spectralNRe:Z?.spectralSamples?.map(e=>e.nRe??Ze)??null,spectralAbsorptionPerM:Z?.spectralSamples?.map(e=>e.absorptionPerM??0)??null},mechanical:{crystalStructure:U,spaceGroup:be,latticeConstantA:xe,densityKgPerM3:W,cohesiveEnergyEv:K,bulkModulusPa:G,shearModulusPa:Se,debyeTemperatureK:Te},thermodynamic:{temperatureK:s,heatCapacityCvJPerKgK:We*.92,heatCapacityCpJPerKgK:We,meltingPointK:Y,boilingPointK:we,latentHeatFusionJPerKg:Be,latentHeatVaporizationJPerKg:Ve,meltingSlopeKPerLogP:qe,boilingSlopeKPerLogP:Je,liquidDensityKgPerM3:Ge,dynamicViscosityLiquidPaS:Math.max(1e-4,4e-4*Math.exp(Y/Math.max(s,Y)*1.8)),surfaceTensionNPerM:Math.max(.005,.14*K*F/(ve/Ge)**(2/3)),thermalConductivityWPerMK:it,mdTempK:Re?.temperatureK??null,mdEnergyEv:Re?.totalEnergyEv??null,mdPressureGPa:Re?.pressureGPa??null},provenance:{status:H||Re||Z?`hybrid-empirical-with-gpu-stages`:`reduced-estimate`,empiricalModelComponent:!0,gpuStagesExecuted:{molecularRhf:!!H,opticalSpectrum:!!Z,molecularDynamics:!!Re},scientificValidation:!1,extrapolationPolicy:`fail-closed`,reactionContext:m}}),ot=fe(h,{crystalStructure:U,latticeConstantA:Q.latticeConstantA,cellsPerSide:2,paulingIonicity:z});return Object.freeze({schema:M,bundle:at,visualData:Object.freeze({molQm:H,optics:Z,mdTelemetry:Re,mdConfig:Q,multiSpeciesCrystal:ot})})}function me(e,t){let n,r;try{n=i(e),r=i(t)}catch{return null}if(n.elements.length!==1||r.elements.length!==1)return null;let a=n.elements[0].Z===1?{f:e,d:n}:r.elements[0].Z===1?{f:t,d:r}:null,o=n.elements[0].Z===8?{f:e,d:n}:r.elements[0].Z===8?{f:t,d:r}:null;if(!a||!o)return null;let s=a.d.sites[0],c=s.A===2?`D`:s.A===3?`T`:`H`,l=a.d.elements[0].count,u=o.d.elements[0].count,d=`${c}2O`,f=l===1&&u===1?1:2,p=2*f/l,m=f/u,h=(e,t)=>e===1?t:`${e} ${t}`;return Object.freeze({familyId:`hydrogen-oxygen-synthesis`,familyLabel:`hydrogen + oxygen -> water synthesis`,equation:`${h(p,a.f)} + ${h(m,o.f)} -> ${h(f,d)}`,reactants:[{coefficient:p,formula:a.f,atomCounts:{1:l}},{coefficient:m,formula:o.f,atomCounts:{8:u}}],products:[{coefficient:f,formula:d,atomCounts:{1:2,8:1}}],productFormula:d,atomBalance:{balanced:!0,reactants:{1:2*f,8:f},products:{1:2*f,8:f}},energetics:{model:`provisional-hydrogen-oxygen-combustion-v0`,provisional:!0,reactionEnthalpyJPerBalancedEquation:-241800*f},sedenionScope:{reactiveClass:`reactive`},scientificValidation:!1})}async function R(e,t,n={}){let r=Array.isArray(t)?t:[t],i=[];for(let e=0;e<r.length;e+=1)for(let t=e+1;t<r.length;t+=1){let a=s(r[e],r[t],n.discoveryOptions||{});if(Array.isArray(a?.candidates)&&a.candidates.length>0)i.push(...a.candidates);else{let n=me(r[e],r[t]);n&&i.push(n)}}let a=[],o=new Set;for(let e of i)for(let t of e.products||[]){let e=String(t.formula||t.material||``).trim();e&&!o.has(e)&&(o.add(e),a.push(e))}let c=[];for(let t of a){let i=await pe(e,t,{runLiveMd:n.runLiveMd!==!1,mdSteps:n.mdSteps??10,mdCellsPerSide:n.mdCellsPerSide??2,reactionContext:{source:`discoverAndDeriveReactionProductsWebGpu`,reactants:r}});c.push(i)}return Object.freeze({schema:`ulg.reaction-feedback-pipeline-webgpu.v1`,reactants:Object.freeze([...r]),candidateCount:i.length,candidates:Object.freeze(i),productFormulas:Object.freeze(a),derivedProducts:Object.freeze(c)})}export{C as a,j as c,ee as d,R as i,A as l,fe as n,S as o,pe as r,re as s,de as t,ne as u};