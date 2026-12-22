import{Za as e,qa as t}from"./src-CRkCE8TS.js";import{p as n}from"./opticalGpuBuffers-BWaT5D-Q.js";import{d as r,f as i,h as a,m as o,p as s,u as c}from"./lawAdapterContract-Bnxs6_3s.js";import{S as l,_ as u,m as d,z as f}from"./webgpuComputeLayout-40Q0HyHX.js";import{Et as p,Tt as m,ct as h,ft as g,it as _,ot as v,rt as y,st as b,wt as x}from"./materialDynamicsBank-CicaSBAz.js";var S=`peercompute.ulg.eshkol-triad-closures.v1`,C=e=>{let t=Number(e);if(!Number.isFinite(t))throw RangeError(`Eshkol triad closure parameter must be finite`);return t.toPrecision(17)};function w(e,t){let n=Number(e);if(!Number.isFinite(n)||!(n>0))throw RangeError(`${t} must be a positive finite number`);return n}function T({material:e=`generic`,cvJPerKgK:t=1e3,rSpecificJPerKgK:n=287.05,bulkModulusPa:r=2e9,refTemperatureK:i=300,refSpecificVolumeM3PerKg:o=.001,refInternalEnergyJPerKg:s=0}={}){let c=w(t,`cvJPerKgK`),l=w(n,`rSpecificJPerKgK`),u=w(r,`bulkModulusPa`),d=w(i,`refTemperatureK`),f=w(o,`refSpecificVolumeM3PerKg`),p=Number(s)||0,m=`(define (helmholtz-a T v)
  (+ ${C(p)}
     (* (- ${C(c)}) T (- (log (/ T ${C(d)})) 1.0))
     (* (- ${C(l)}) T (log (/ v ${C(f)})))
     (* 0.5 ${C(u)} ${C(f)} (expt (- (/ v ${C(f)}) 1.0) 2.0))))
(define (helmholtz-s T v) (- (derivative (lambda (tau) (helmholtz-a tau v)) T)))
(define (helmholtz-p T v) (- (derivative (lambda (vol) (helmholtz-a T vol)) v)))
(define (helmholtz-cv T v) (* (- T) (derivative (lambda (tau) (derivative (lambda (t2) (helmholtz-a t2 v)) tau)) T)))
(define (helmholtz-kt T v) (* v (derivative (lambda (vol) (derivative (lambda (v2) (helmholtz-a T v2)) vol)) v)))`,h={a:(e,t)=>p-c*e*(Math.log(e/d)-1)-l*e*Math.log(t/f)+.5*u*f*(t/f-1)**2,s:(e,t)=>c*Math.log(e/d)+l*Math.log(t/f),p:(e,t)=>l*e/t-u*(t/f-1),cv:()=>c,kt:(e,t)=>l*e/t+t/f*u},g=a(`eshkol-helmholtz:v1:${e}:${m}`,`eshkol-helmholtz`);return Object.freeze({material:e,definition:m,call:`helmholtz-a`,closedForm:h,parameters:Object.freeze({cv:c,rs:l,k0:u,t0:d,v0:f,u0:p}),sourceFingerprint:g})}function E({material:e=`fe-solid`,lameLambda0Pa:t=115e9,lameMu0Pa:n=82e9,thermalExpansionPerK:r=12e-6,refTemperatureK:i=300,meltTemperatureK:o=1811,softeningCoeff:s=.35}={}){let c=w(t,`lameLambda0Pa`),l=w(n,`lameMu0Pa`),u=w(r,`thermalExpansionPerK`),d=w(i,`refTemperatureK`),f=w(o,`meltTemperatureK`),p=Math.max(0,Math.min(.8,Number(s)||.35)),m=c+2/3*l,h=.1*m,g=`(define (solid-soften T) (- 1.0 (* ${C(p)} (/ (- T ${C(d)}) ${C(f)}))))
(define (solid-j-th T) (+ 1.0 (* 3.0 ${C(u)} (- T ${C(d)}))))
(define (solid-psi J T)
  (let ((s (solid-soften T)) (jel (/ J (solid-j-th T))))
    (+ ${C(h)}
       (* 0.5 ${C(m)} s (expt (- jel 1.0) 2.0))
       (* ${C(l)} s (- (expt jel (/ 2.0 3.0)) 1.0 (* (/ 2.0 3.0) (log jel)))))))
(define (solid-pressure J T) (- (derivative (lambda (j) (solid-psi j T)) J)))
(define (solid-mu T) (* ${C(l)} (solid-soften T)))
(define (solid-lambda T) (* ${C(c)} (solid-soften T)))`,_=e=>Math.max(.05,1-p*((e-d)/f)),v=e=>1+3*u*(e-d),y={psi:(e,t)=>{let n=_(t),r=e/v(t);return h+.5*m*n*(r-1)**2+l*n*(Math.cbrt(r*r)-1-2/3*Math.log(r))},mu:e=>l*_(e),lambda:e=>c*_(e),alpha:()=>u},b=a(`eshkol-solid-hyperelastic:v1:${e}:${g}`,`eshkol-solid-hyperelastic`);return Object.freeze({material:e,definition:g,call:`solid-psi`,closedForm:y,parameters:Object.freeze({lam0:c,mu0:l,k0:m,alpha0:u,t0:d,tm:f,beta:p}),sourceFingerprint:b})}function D({material:e=`h2o`,refTemperatureK:t=300,refDensityKgPerM3:n=1.2,sutherlandK:r=120,kRefWPerMK:i=.026,muRefPaS:o=185e-7,diffusivityRefM2PerS:s=22e-6,enskogDensityCoeff:c=.12}={}){let l=w(t,`refTemperatureK`),u=w(n,`refDensityKgPerM3`),d=w(r,`sutherlandK`),f=w(i,`kRefWPerMK`),p=w(o,`muRefPaS`),m=w(s,`diffusivityRefM2PerS`),h=Math.max(0,Number(c)||.12),g=`(* (expt (/ T ${C(l)}) 1.5) (/ (+ ${C(l)} ${C(d)}) (+ T ${C(d)})))`,_=`(+ 1.0 (* ${C(h)} (/ rho ${C(u)})))`,v=`(define (transport-k T rho) (* ${C(f)} ${g} ${_}))
(define (transport-mu T rho) (* ${C(p)} ${g} ${_}))
(define (transport-D T rho) (* ${C(m)} (expt (/ T ${C(l)}) 1.5) (/ ${C(u)} rho)))`,y=e=>(e/l)**1.5*((l+d)/(e+d)),b=e=>1+e/u*h,x={k:(e,t)=>f*y(e)*b(t),mu:(e,t)=>p*y(e)*b(t),D:(e,t)=>m*(e/l)**1.5*(u/t)},S=a(`eshkol-transport:v1:${e}:${v}`,`eshkol-transport`);return Object.freeze({material:e,definition:v,calls:Object.freeze({k:`transport-k`,mu:`transport-mu`,D:`transport-D`}),closedForm:x,parameters:Object.freeze({t0:l,rho0:u,suth:d,kRef:f,muRef:p,dRef:m,bDens:h}),sourceFingerprint:S})}async function O({sample:e,definition:t,call:n,closedFormFn:r,id:i,sourceFingerprint:a,axes:s,outputUnit:c,box:l,degrees:u,signs:d=null,relativeTolerance:f=1e-5,heldOutPerAxis:p=5}){let m=[],h=new Set,g=([e,t])=>`${Number(e).toPrecision(17)}|${Number(t).toPrecision(17)}`;o({box:l,degrees:u,relativeTolerance:1,heldOutPerAxis:p,generator:{id:`${i}:probe`,axes:s,outputUnit:c,sourceFingerprint:a,regimeOf:()=>`single-phase`,evaluate(e){let t=g(e);return h.has(t)||(h.add(t),m.push([e[0],e[1]])),1}}});let _=typeof e==`function`?await e(t,n,m):m.map(([e,t])=>r(e,t));if(!Array.isArray(_)||_.length!==m.length||!_.every(Number.isFinite))throw Error(`Eshkol sampling failed for ${n}: incomplete or non-finite batch`);let v=0,y=new Map;for(let e=0;e<m.length;e+=1){let t=m[e],n=_[e],i=r(t[0],t[1]),a=Math.max(1e-12,Math.abs(i));v=Math.max(v,Math.abs(n-i)/a),y.set(g(t),n)}if(v>1e-4)throw RangeError(`Eshkol AD sample cross-check failed for ${n}: err=${v}`);let b=o({box:l,degrees:u,...d?{signs:d}:{},relativeTolerance:f,heldOutPerAxis:p,generator:{id:i,axes:s,outputUnit:c,sourceFingerprint:a,regimeOf:()=>`single-phase`,evaluate(e){let t=y.get(g(e));if(t===void 0)throw Error(`Unsampled point requested for ${n}`);return t}}});return Object.freeze({responseFunction:b,sampleCount:m.length,crossCheckMaxRelativeError:v})}function k(e,t=10,n=22){let r=Math.max(1e-6,Number(e?.[0])||200),i=Math.max(r*1.01,Number(e?.[1])||1200)/r;return i>10?Math.min(n,Math.max(t,20)):i>5?Math.min(n,Math.max(t,16)):i>2.5?Math.min(n,Math.max(t,14)):t}async function A({sample:e=null,material:t=`generic`,cvJPerKgK:n=1e3,rSpecificJPerKgK:r=287.05,bulkModulusPa:i=2e9,refTemperatureK:a=300,refSpecificVolumeM3PerKg:o=.001,refInternalEnergyJPerKg:s=0,temperatureRangeK:c=[240,600],specificVolumeRangeM3PerKg:l=[92e-5,.00108],degrees:u=null,relativeTolerance:d=1e-5}={}){let f=Array.isArray(u)?u:[k(c,14,22),8],p=T({material:t,cvJPerKgK:n,rSpecificJPerKgK:r,bulkModulusPa:i,refTemperatureK:a,refSpecificVolumeM3PerKg:o,refInternalEnergyJPerKg:s}),m=await O({sample:e,definition:p.definition,call:p.call,closedFormFn:p.closedForm.a,id:`a4:eshkol-helmholtz:${t}`,sourceFingerprint:p.sourceFingerprint,axes:[{name:`temperature`,unit:`K`},{name:`specificVolume`,unit:`m^3/kg`}],outputUnit:`J/kg`,box:[[Number(c[0]),Number(c[1])],[Number(l[0]),Number(l[1])]],degrees:f,relativeTolerance:d});return Object.freeze({schema:S,kind:`helmholtz-potential`,material:t,program:p,...m})}async function j({sample:e=null,material:t=`fe-solid`,lameLambda0Pa:n=115e9,lameMu0Pa:r=82e9,thermalExpansionPerK:i=12e-6,refTemperatureK:a=300,meltTemperatureK:o=1811,softeningCoeff:s=.35,jacobianRange:c=[.92,1.08],temperatureRangeK:l=[200,1400],degrees:u=[8,6],relativeTolerance:d=1e-5}={}){let f=E({material:t,lameLambda0Pa:n,lameMu0Pa:r,thermalExpansionPerK:i,refTemperatureK:a,meltTemperatureK:o,softeningCoeff:s}),p=await O({sample:e,definition:f.definition,call:`solid-psi`,closedFormFn:f.closedForm.psi,id:`a4:eshkol-solid-psi:${t}`,sourceFingerprint:f.sourceFingerprint,axes:[{name:`jacobian`,unit:`1`},{name:`temperature`,unit:`K`}],outputUnit:`J/m^3`,box:[[Number(c[0]),Number(c[1])],[Number(l[0]),Number(l[1])]],degrees:u,relativeTolerance:d});return Object.freeze({schema:S,kind:`solid-hyperelastic`,material:t,program:f,...p})}async function M({sample:e=null,material:t=`h2o`,refTemperatureK:n=300,refDensityKgPerM3:r=1.2,sutherlandK:i=120,kRefWPerMK:a=.026,muRefPaS:o=185e-7,diffusivityRefM2PerS:s=22e-6,enskogDensityCoeff:c=.12,temperatureRangeK:l=[220,1200],densityRangeKgPerM3:u=[.4,4],degrees:d=null,relativeTolerance:f=1e-5}={}){let p=k(l,14,24),m=Array.isArray(d)?d:[p,6],h=Array.isArray(d)?[d[0],Math.max(24,d[1])]:[p,24],g=D({material:t,refTemperatureK:n,refDensityKgPerM3:r,sutherlandK:i,kRefWPerMK:a,muRefPaS:o,diffusivityRefM2PerS:s,enskogDensityCoeff:c}),_=[{name:`temperature`,unit:`K`},{name:`density`,unit:`kg/m^3`}],v=[[Number(l[0]),Number(l[1])],[Number(u[0]),Number(u[1])]],y=await O({sample:e,definition:g.definition,call:g.calls.k,closedFormFn:g.closedForm.k,id:`a4:eshkol-transport-k:${t}`,sourceFingerprint:g.sourceFingerprint,axes:_,outputUnit:`W/(m*K)`,box:v,degrees:m,signs:[1,1],relativeTolerance:f}),b=await O({sample:e,definition:g.definition,call:g.calls.mu,closedFormFn:g.closedForm.mu,id:`a4:eshkol-transport-mu:${t}`,sourceFingerprint:g.sourceFingerprint,axes:_,outputUnit:`Pa*s`,box:v,degrees:m,signs:[1,1],relativeTolerance:f}),x=await O({sample:e,definition:g.definition,call:g.calls.D,closedFormFn:g.closedForm.D,id:`a4:eshkol-transport-D:${t}`,sourceFingerprint:g.sourceFingerprint,axes:_,outputUnit:`m^2/s`,box:v,degrees:h,signs:[1,-1],relativeTolerance:f});return Object.freeze({schema:S,kind:`transport-closures`,material:t,program:g,conductivity:y,viscosity:b,diffusivity:x,responseFunctions:Object.freeze([y.responseFunction,b.responseFunction,x.responseFunction])})}function N({helmholtz:e,solidHyperelastic:t,transport:n}){let i=r([e.responseFunction,t.responseFunction,n.conductivity.responseFunction,n.viscosity.responseFunction,n.diffusivity.responseFunction]),o=a([e.program.sourceFingerprint,t.program.sourceFingerprint,n.program.sourceFingerprint].join(`|`),`eshkol-triad-bundle`);return Object.freeze({schema:S,gpuTableSchema:c,functionSlots:Object.freeze({helmholtz:0,solidHyperelastic:1,conductivity:2,viscosity:3,diffusivity:4}),sourceFingerprint:o,packed:i,evaluateHost:Object.freeze({helmholtz:(t,n)=>s(e.responseFunction,[t,n]),solidPsi:(e,n)=>s(t.responseFunction,[e,n]),k:(e,t)=>s(n.conductivity.responseFunction,[e,t]),mu:(e,t)=>s(n.viscosity.responseFunction,[e,t]),D:(e,t)=>s(n.diffusivity.responseFunction,[e,t])})})}function P(e=`triad_a4_table`){return`
${i(e)}

struct TriadHelmholtzState {
  free_energy_j_per_kg: f32,
  entropy_j_per_kg_k: f32,
  pressure_pa: f32,
  cv_j_per_kg_k: f32,
  bulk_modulus_kt_pa: f32,
  ok: u32,
};

fn triad_eval_helmholtz(slot: u32, temperature_k: f32, specific_volume: f32) -> TriadHelmholtzState {
  var out: TriadHelmholtzState;
  if (!(temperature_k > 0.0) || !(specific_volume > 0.0)) { return out; }
  let d = rf_eval_differential(slot, vec3<f32>(temperature_k, specific_volume, 0.0));
  if (d.ok == 0u) { return out; }
  let s = -d.gradient.x;
  let p = -d.gradient.y;
  let cv = -temperature_k * d.hessian[0][0];
  let kt = specific_volume * d.hessian[1][1];
  if (!rf_finite(s) || !rf_finite(p) || !rf_finite(cv) || !rf_finite(kt) || !(cv > 0.0) || !(kt > 0.0)) {
    return out;
  }
  out.free_energy_j_per_kg = d.value;
  out.entropy_j_per_kg_k = s;
  out.pressure_pa = p;
  out.cv_j_per_kg_k = cv;
  out.bulk_modulus_kt_pa = kt;
  out.ok = 1u;
  return out;
}

// Returns vec4(psi_j_per_m3, pressure_pa, tangent_modulus_pa, ok)
fn triad_eval_solid_hyperelastic(slot: u32, jacobian: f32, temperature_k: f32) -> vec4<f32> {
  if (!(jacobian > 0.0) || !(temperature_k > 0.0)) { return vec4<f32>(0.0); }
  let d = rf_eval_differential(slot, vec3<f32>(jacobian, temperature_k, 0.0));
  if (d.ok == 0u) { return vec4<f32>(0.0); }
  let pressure = -d.gradient.x;
  let tangent_k = jacobian * d.hessian[0][0];
  if (!rf_finite(pressure) || !rf_finite(tangent_k) || !(tangent_k > 0.0)) {
    return vec4<f32>(0.0);
  }
  return vec4<f32>(d.value, pressure, tangent_k, 1.0);
}

// Returns vec4(k_w_per_mk, mu_pa_s, D_m2_per_s, ok)
fn triad_eval_transport(k_slot: u32, mu_slot: u32, d_slot: u32, temperature_k: f32, density_kg_per_m3: f32) -> vec4<f32> {
  let pt = vec3<f32>(temperature_k, density_kg_per_m3, 0.0);
  let rk = rf_eval(k_slot, pt);
  let rmu = rf_eval(mu_slot, pt);
  let rd = rf_eval(d_slot, pt);
  if (rk.y != 1.0 || rmu.y != 1.0 || rd.y != 1.0 || !(rk.x > 0.0) || !(rmu.x > 0.0) || !(rd.x > 0.0)) {
    return vec4<f32>(0.0);
  }
  return vec4<f32>(rk.x, rmu.x, rd.x, 1.0);
}
`}var F=`peercompute.ulg.moonlab-first-principles-cold-miss-synthesis.v1`,I=8.314462618,L=1380649e-29,R=602214076e15,z=1054571817e-43;function B(e,t){let n=Number(e);if(!Number.isFinite(n)||!(n>0))throw RangeError(`${t} must be a positive finite number`);return n}function ee(e,t){let n=B(e,`temperatureK`),r=B(t,`debyeTemperatureK`),i=Math.min(40,r/n);if(i<1e-4)return 1;let a=[-.9602898564975363,-.7966664774136267,-.525532409916329,-.1834346424956498,.1834346424956498,.525532409916329,.7966664774136267,.9602898564975363],o=[.1012285362903763,.2223810344533745,.3137066458778873,.362683783378362,.362683783378362,.3137066458778873,.2223810344533745,.1012285362903763],s=.5*i,c=0;for(let e=0;e<a.length;e+=1){let t=s*(a[e]+1),n=Math.exp(t),r=(n-1)*(n-1),i=r>0?t*t*t*t*n/r:0;c+=o[e]*i}return c*=s,Math.max(1e-4,Math.min(1,3/(i*i*i)*c))}function V({material:e,molarMassKgPerMol:t,atomsPerFormula:n=1,cohesiveEnergyEvPerAtom:r,debyeTemperatureK:i,molecularDiameterM:o,refDensityKgPerM3:s,meltTemperatureK:c=1200,quantumProbeReceipt:l=null}={}){if(typeof e!=`string`||!e.trim())throw TypeError(`MoonLab cold-miss synthesis requires a material identifier`);let u=B(t,`molarMassKgPerMol`),d=B(n,`atomsPerFormula`),f=B(r,`cohesiveEnergyEvPerAtom`),p=B(i,`debyeTemperatureK`),m=B(o,`molecularDiameterM`),h=B(s,`refDensityKgPerM3`),g=B(c,`meltTemperatureK`),_=I/u,v=3*d*_,y=u/(R*d*h),b=f*1602176634e-28,x=Math.max(1e7,b/y*2.2),S=.4615384615*x,C=x-2/3*S,w=Math.max(1e-6,Math.min(2e-4,.018/g)),T=u/R,E=5/16*Math.sqrt(Math.PI*T*L*300)/(Math.PI*m*m),D=E*(Math.max(1.5*_,.75*v)+2.25*_),O=101325*u/(I*300),k=3/8*Math.sqrt(Math.PI*L*300/T)*(1/(Math.PI*m*m*(O/T))),A=L*p/z,j=a(JSON.stringify({schema:F,material:e.trim(),M:u,atoms:d,eCohEv:f,thetaD:p,sigmaM:m,rho0:h,tMelt:g,quantumProbeFingerprint:l?.fingerprint??l?.qubits??null}),`moonlab-cold-miss-params`);return Object.freeze({material:e.trim(),molarMassKgPerMol:u,atomsPerFormula:d,rSpecificJPerKgK:_,dulongPetitCvJPerKgK:v,debyeTemperatureK:p,debyeAngularFreqRadPerS:A,bulkModulusPa:x,lameLambda0Pa:C,lameMu0Pa:S,thermalExpansionPerK:w,refDensityKgPerM3:h,gasRefDensityKgPerM3:O,meltTemperatureK:g,muRefPaS:E,kRefWPerMK:D,diffusivityRefM2PerS:k,derivationMethod:`analytical-rose-vinet-chapman-enskog-from-scalars`,usesMoonlabHamiltonianOutput:!1,quantumProbeRole:`webgpu-worker-residency-benchmark-only`,provenanceFingerprint:j})}function H({dulongPetitCvJPerKgK:e,debyeTemperatureK:t,tMinK:n=60,tMaxK:r=900,sampleCount:i=17,uOriginJPerKg:a=0}={}){let o=B(e,`dulongPetitCvJPerKgK`),s=B(t,`debyeTemperatureK`),c=B(n,`tMinK`),l=B(r,`tMaxK`);if(!(l>c))throw RangeError(`tMaxK must exceed tMinK`);let u=Math.max(3,Math.min(128,Math.round(Number(i)||17))),d=[],f=Number(a)||0;d.push({u:f,temperatureK:c});let p=(l-c)/(u-1);for(let e=1;e<u;e+=1){let t=c+(e-1)*p,n=c+e*p,r=.5*(t+n),i=o*ee(t,s),a=o*ee(r,s),l=o*ee(n,s),u=p/6*(i+4*a+l);if(!(u>0)||!Number.isFinite(u))throw RangeError(`Non-positive Debye caloric energy increment`);f+=u,d.push({u:f,temperatureK:n})}return Object.freeze(d.map(e=>Object.freeze(e)))}async function te({material:e,molarMassKgPerMol:t,atomsPerFormula:n=1,cohesiveEnergyEvPerAtom:r,debyeTemperatureK:i,molecularDiameterM:o,refDensityKgPerM3:s,meltTemperatureK:c=1200,temperatureRangeK:l=[240,800],eshkolSample:u=null,quantumProbeReceipt:d=null,g6SampleCount:f=33}={}){let p=V({material:e,molarMassKgPerMol:t,atomsPerFormula:n,cohesiveEnergyEvPerAtom:r,debyeTemperatureK:i,molecularDiameterM:o,refDensityKgPerM3:s,meltTemperatureK:c,quantumProbeReceipt:d}),m=1/p.refDensityKgPerM3,h=await A({sample:u,material:p.material,cvJPerKgK:p.dulongPetitCvJPerKgK,rSpecificJPerKgK:p.rSpecificJPerKgK,bulkModulusPa:p.bulkModulusPa,refTemperatureK:300,refSpecificVolumeM3PerKg:m,refInternalEnergyJPerKg:2*p.dulongPetitCvJPerKgK*300,temperatureRangeK:l,specificVolumeRangeM3PerKg:[.92*m,1.08*m]}),g=Math.max(10,Math.min(p.meltTemperatureK*.9,l[1])),_=Math.max(4,Math.min(200,l[0],g*.4)),v=await j({sample:u,material:p.material,lameLambda0Pa:p.lameLambda0Pa,lameMu0Pa:p.lameMu0Pa,thermalExpansionPerK:p.thermalExpansionPerK,refTemperatureK:Math.min(300,Math.max(_,g*.8)),meltTemperatureK:p.meltTemperatureK,temperatureRangeK:[_,g]}),y=await M({sample:u,material:p.material,refTemperatureK:300,refDensityKgPerM3:p.gasRefDensityKgPerM3,kRefWPerMK:p.kRefWPerMK,muRefPaS:p.muRefPaS,diffusivityRefM2PerS:p.diffusivityRefM2PerS,temperatureRangeK:l,densityRangeKgPerM3:[.35*p.gasRefDensityKgPerM3,3.5*p.gasRefDensityKgPerM3]}),b=N({helmholtz:h,solidHyperelastic:v,transport:y}),x=Math.max(12,Math.min(p.meltTemperatureK,l[1])),S=Math.max(4,Math.min(60,l[0]*.5,x*.4)),C=H({dulongPetitCvJPerKgK:p.dulongPetitCvJPerKgK,debyeTemperatureK:p.debyeTemperatureK,tMinK:S,tMaxK:x,sampleCount:f}),w=a(`${p.provenanceFingerprint}|${b.sourceFingerprint}|g6:${C.length}`,`moonlab-triad-synthesis`);return Object.freeze({schema:F,material:p.material,parameters:p,helmholtz:h,solidHyperelastic:v,transport:y,gpuBundle:b,g6DebyeSamples:C,quantumProbeReceipt:d??null,provenanceFingerprint:w})}var ne=`peercompute.ulg.triad-closure-gpu-registry.v1`,U=4294967295,W={MAP_READ:1,COPY_SRC:4,COPY_DST:8,STORAGE:128},re=Symbol.for(`ulg.triadClosureRegistryByDevice.v1`),G=globalThis[re]??=new WeakMap;function ie(e){if(!(e instanceof Float32Array)||e.length<4)return[];let t=Math.floor(e[0]),n=Math.floor(e[1]);if(!(t>0)||n<4+t*16)return[];let r=[];for(let i=0;i<t;i+=1){let t=4+i*16,a=e.slice(t,t+16),o=Math.max(1,Math.min(3,Math.floor(a[0]))),s=Math.max(1,Math.floor(a[2])),c=o>=2?Math.max(1,Math.floor(a[3])):1,l=o>=3?Math.max(1,Math.floor(a[4])):1,u=s*c*l,d=n+Math.floor(a[1]);if(d+u>e.length)throw RangeError(`Packed response function ${i} exceeds table length`);r.push({record:a,coefficients:e.slice(d,d+u)})}return r}function ae(e){if(!Array.isArray(e)||e.length===0)return new Float32Array(4);let t=e.length,n=4+t*16,r=0;for(let t of e)r+=t.coefficients.length;let i=new Float32Array(n+r);i[0]=t,i[1]=n;let a=0;for(let r=0;r<t;r+=1){let t=4+r*16,o=e[r].record;i.set(o,t),i[t+1]=a,i.set(e[r].coefficients,n+a),a+=e[r].coefficients.length}return i}function K(e){let t=f(e),n=G.get(t);return n||(n={device:e,generation:0,gasByMaterialId:new Map,triadByMaterialId:new Map,tableBuffer:null,materialMapBuffer:null,packedTableAndMapBuffer:null,receiptBuffer:null,tableByteLength:0,materialCount:0,functionCount:0,dirty:!1,destroyed:!1},G.set(t,n),n)}function oe(e,t){if(t)try{l(e,()=>{try{t.destroy?.()}catch{}})}catch{try{t.destroy?.()}catch{}}}function se(e){let{device:t}=e;if(!t?.createBuffer||!t?.queue?.writeBuffer)return!1;let n=Array.from(new Set([...e.gasByMaterialId.keys(),...e.triadByMaterialId.keys()])).sort((e,t)=>e-t);if(n.length===0)return!1;let r=[],i=new Uint32Array(n.length*8);i.fill(U);for(let t=0;t<n.length;t+=1){let a=n[t],o=t*8;i[o]=a>>>0;let s=e.triadByMaterialId.get(a);if(s&&s.slices.length===5){let e=r.length;for(let e of s.slices)r.push(e);i[o+1]=e,i[o+2]=e+1,i[o+3]=e+2}let c=e.gasByMaterialId.get(a);c&&(c.soundSpeed&&(i[o+4]=r.length,r.push(c.soundSpeed)),c.dynamicViscosity&&(i[o+5]=r.length,r.push(c.dynamicViscosity)),c.thermalConductivity&&(i[o+6]=r.length,r.push(c.thermalConductivity)),c.density&&(i[o+7]=r.length,r.push(c.density)))}if(r.length===0)return!1;let a=ae(r),o=t.createBuffer({label:`ulg-triad-a4-unified-table-g${e.generation+1}`,size:Math.max(16,a.byteLength),usage:W.STORAGE|W.COPY_DST});t.queue.writeBuffer(o,0,a);let s=t.createBuffer({label:`ulg-triad-a4-material-map-g${e.generation+1}`,size:Math.max(32,i.byteLength),usage:W.STORAGE|W.COPY_DST});t.queue.writeBuffer(s,0,i);let c=a.length+i.length+2,l=new ArrayBuffer(c*4),u=new Float32Array(l),d=new Uint32Array(l);u.set(a,0),d.set(i,a.length),d[a.length+i.length]=a.length>>>0,d[a.length+i.length+1]=n.length>>>0;let f=t.createBuffer({label:`ulg-triad-a4-packed-table-map-g${e.generation+1}`,size:Math.max(32,l.byteLength),usage:W.STORAGE|W.COPY_DST});t.queue.writeBuffer(f,0,l),e.receiptBuffer||(e.receiptBuffer=t.createBuffer({label:`ulg-triad-a4-envelope-receipt`,size:8*Uint32Array.BYTES_PER_ELEMENT,usage:W.STORAGE|W.COPY_DST|W.COPY_SRC}),t.queue.writeBuffer(e.receiptBuffer,0,new Uint32Array(8)));let p=e.tableBuffer,m=e.materialMapBuffer,h=e.packedTableAndMapBuffer;return e.tableBuffer=o,e.materialMapBuffer=s,e.packedTableAndMapBuffer=f,e.tableByteLength=a.byteLength,e.materialCount=n.length,e.functionCount=r.length,e.generation+=1,e.dirty=!1,t.queue.writeBuffer(e.receiptBuffer,7*Uint32Array.BYTES_PER_ELEMENT,new Uint32Array([e.generation])),p&&oe(t,p),m&&oe(t,m),h&&oe(t,h),ce(e),!0}function ce(e){let t=q(e);return globalThis.__ulgTriadA4ClosureStatus=t,t}function q(e){return Object.freeze(e?{schema:ne,active:!!(e.tableBuffer&&e.materialMapBuffer&&e.receiptBuffer&&e.functionCount>0),generation:e.generation,materialCount:e.materialCount,triadMaterialCount:e.triadByMaterialId.size,gasMaterialCount:e.gasByMaterialId.size,functionCount:e.functionCount,tableByteLength:e.tableByteLength,triadMaterials:Object.freeze(Array.from(e.triadByMaterialId.values(),e=>e.materialKey)),gasMaterials:Object.freeze(Array.from(e.gasByMaterialId.values(),e=>e.materialKey))}:{schema:ne,active:!1,generation:0,materialCount:0,triadMaterialCount:0,gasMaterialCount:0,functionCount:0,tableByteLength:0,triadMaterials:Object.freeze([]),gasMaterials:Object.freeze([])})}function le(e,{a4GasResponseTable:t=null,a4GasResponseByMaterial:r=null}={}){if(!e||!t?.data||!r)return null;let i=ie(t.data);if(i.length===0)return null;let a=K(e),o=!1;for(let[e,t]of Object.entries(r)){let r=Number.isInteger(t?.materialId)?t.materialId:n(e),s=t?.soundSpeedIndex,c=t?.dynamicViscosityIndex,l=t?.thermalConductivityIndex,u=t?.densityIndex,d={materialKey:e,soundSpeed:Number.isInteger(s)&&s<i.length?i[s]:null,dynamicViscosity:Number.isInteger(c)&&c<i.length?i[c]:null,thermalConductivity:Number.isInteger(l)&&l<i.length?i[l]:null,density:Number.isInteger(u)&&u<i.length?i[u]:null,sourceFingerprint:t?.sourceFingerprint??null},f=a.gasByMaterialId.get(r);(!f||f.sourceFingerprint!==d.sourceFingerprint)&&(a.gasByMaterialId.set(r,d),o=!0)}return(o||!a.tableBuffer)&&se(a),q(a)}function ue(e,{materialKey:t,materialId:r=null,packedData:i,sourceFingerprint:a=null,g6DebyeSamples:o=null}={}){if(!e||!t)return null;let s=i instanceof Float32Array?i:i?.data instanceof Float32Array?i.data:ArrayBuffer.isView(i)?new Float32Array(i.buffer,i.byteOffset,i.byteLength/4):null;if(!s||s.length<4)return null;let c=ie(s);if(c.length!==5)throw RangeError(`Triad A4 closure bundle expects 5 slots, got ${c.length}`);let l=Number.isInteger(r)?r:n(String(t)),u=K(e),d=u.triadByMaterialId.get(l);return d&&a&&d.sourceFingerprint===a&&u.tableBuffer?q(u):(u.triadByMaterialId.set(l,{materialKey:String(t),sourceFingerprint:a??null,slices:c,g6DebyeSamples:Array.isArray(o)?o:null}),se(u),q(u))}function J(e){let t=e?G.get(f(e)):null;return!t||!t.tableBuffer||!t.materialMapBuffer||!t.receiptBuffer||t.functionCount<=0?Object.freeze({active:!1,generation:0,materialCount:0,functionCount:0,tableBuffer:null,materialMapBuffer:null,packedTableAndMapBuffer:null,receiptBuffer:null,status:q(t)}):Object.freeze({active:!0,generation:t.generation,materialCount:t.materialCount,functionCount:t.functionCount,tableBuffer:t.tableBuffer,materialMapBuffer:t.materialMapBuffer,packedTableAndMapBuffer:t.packedTableAndMapBuffer??t.tableBuffer,receiptBuffer:t.receiptBuffer,status:q(t)})}function Y(e){return q(e?G.get(f(e)):null)}function X({packedMap:e=!1,tableBinding:t=9,mapBinding:n=10,receiptBinding:r=11,sharedReceiptVar:i=null,sharedReceiptBaseWord:a=0}={}){let o=!!i,s=o?String(i):`triad_envelope_receipt`,c=e=>`${s}[${Math.max(0,Math.trunc(Number(a)||0))+e}u]`,l=[`@group(0) @binding(${t}) var<storage, read> triad_a4_table: array<f32>;`,...e?[]:[`@group(0) @binding(${n}) var<storage, read> triad_material_map: array<vec4<u32>>;`],...o?[]:[`@group(0) @binding(${r}) var<storage, read_write> triad_envelope_receipt: array<atomic<u32>>;`]].join(`
`),u=e?`  let total_words = arrayLength(&triad_a4_table);
  if (total_words < 10u) { return out; }
  let map_base = bitcast<u32>(triad_a4_table[total_words - 2u]);
  let row_count = bitcast<u32>(triad_a4_table[total_words - 1u]);
  for (var i = 0u; i < row_count; i = i + 1u) {
    let base = map_base + i * 8u;
    if (base + 7u >= total_words - 2u) { break; }
    let mat_w = bitcast<u32>(triad_a4_table[base]);
    if (mat_w == material_id) {
      out.found = 1u;
      out.helmholtz_slot = bitcast<u32>(triad_a4_table[base + 1u]);
      out.solid_slot = bitcast<u32>(triad_a4_table[base + 2u]);
      out.transport_base = bitcast<u32>(triad_a4_table[base + 3u]);
      out.gas_sound_slot = bitcast<u32>(triad_a4_table[base + 4u]);
      out.gas_visc_slot = bitcast<u32>(triad_a4_table[base + 5u]);
      out.gas_cond_slot = bitcast<u32>(triad_a4_table[base + 6u]);
      out.gas_dens_slot = bitcast<u32>(triad_a4_table[base + 7u]);
      return out;
    }
  }`:`  let row_count = arrayLength(&triad_material_map) / 2u;
  for (var i = 0u; i < row_count; i = i + 1u) {
    let r0 = triad_material_map[i * 2u];
    if (r0.x == material_id) {
      let r1 = triad_material_map[i * 2u + 1u];
      out.found = 1u;
      out.helmholtz_slot = r0.y;
      out.solid_slot = r0.z;
      out.transport_base = r0.w;
      out.gas_sound_slot = r1.x;
      out.gas_visc_slot = r1.y;
      out.gas_cond_slot = r1.z;
      out.gas_dens_slot = r1.w;
      return out;
    }
  }`;return`
${l}

${P(`triad_a4_table`)}

const TRIAD_ABSENT_SLOT: u32 = ${U}u;

struct TriadMaterialSlots {
  found: u32,
  helmholtz_slot: u32,
  solid_slot: u32,
  transport_base: u32,
  gas_sound_slot: u32,
  gas_visc_slot: u32,
  gas_cond_slot: u32,
  gas_dens_slot: u32,
};

fn triad_lookup_material_slots(material_id: u32) -> TriadMaterialSlots {
  var out: TriadMaterialSlots;
  out.found = 0u;
  out.helmholtz_slot = TRIAD_ABSENT_SLOT;
  out.solid_slot = TRIAD_ABSENT_SLOT;
  out.transport_base = TRIAD_ABSENT_SLOT;
  out.gas_sound_slot = TRIAD_ABSENT_SLOT;
  out.gas_visc_slot = TRIAD_ABSENT_SLOT;
  out.gas_cond_slot = TRIAD_ABSENT_SLOT;
  out.gas_dens_slot = TRIAD_ABSENT_SLOT;
${u}
  return out;
}

fn apply_triad_a4_mechanics_envelopes(
  material_id_f: f32,
  temperature_k: f32,
  current_density: f32,
  volume_ratio_j: f32,
  base: PhaseMechanics
) -> PhaseMechanics {
  var out = base;
  if (!(temperature_k > 0.0) || !(current_density > 0.0) || !(volume_ratio_j > 0.0)) {
    return out;
  }
  let mat_id = u32(max(0.0, floor(material_id_f + 0.5)));
  let slots = triad_lookup_material_slots(mat_id);
  if (slots.found == 0u) {
    return out;
  }
  atomicAdd(&${c(0)}, 1u);

  // 1. A4 2-D (T, P) Gas response closures (strict in-box, CFL-ceiling safe).
  if (base.eos_model == 2.0 && slots.gas_sound_slot != TRIAD_ABSENT_SLOT) {
    let c_sq = base.sound_speed * base.sound_speed;
    let p_est = max(1.0, current_density * c_sq / 1.4);
    let r_cs = rf_eval(slots.gas_sound_slot, vec3<f32>(temperature_k, p_est, 0.0));
    if (r_cs.y == 1.0 && r_cs.x > 0.0 && rf_finite(r_cs.x)) {
      // Never exceed the CFL-admitted sound speed cap on explicit lanes.
      out.sound_speed = min(r_cs.x, max(base.sound_speed, 1.0));
      atomicAdd(&${c(4)}, 1u);
    } else {
      atomicAdd(&${c(5)}, 1u);
    }
    if (base.dynamic_viscosity > 0.0 && slots.gas_visc_slot != TRIAD_ABSENT_SLOT) {
      let r_mu = rf_eval(slots.gas_visc_slot, vec3<f32>(temperature_k, p_est, 0.0));
      if (r_mu.y == 1.0 && r_mu.x > 0.0 && rf_finite(r_mu.x)) {
        out.dynamic_viscosity = r_mu.x;
        atomicAdd(&${c(4)}, 1u);
      } else {
        atomicAdd(&${c(5)}, 1u);
      }
    }
  }

  // 2. Triad Eshkol Transport mu(T, rho) closure (only when viscosity enabled).
  if (slots.transport_base != TRIAD_ABSENT_SLOT) {
    let tr = triad_eval_transport(
      slots.transport_base,
      slots.transport_base + 1u,
      slots.transport_base + 2u,
      temperature_k,
      current_density
    );
    if (tr.w == 1.0) {
      if (base.dynamic_viscosity > 0.0 && base.eos_model != 2.0) {
        out.dynamic_viscosity = tr.y;
      }
      atomicAdd(&${c(3)}, 1u);
    } else {
      atomicAdd(&${c(5)}, 1u);
    }
  }

  // 3. Triad Eshkol Solid Hyperelastic Psi(J, T) tangent stiffness envelope.
  if (base.solid > 0.5 && slots.solid_slot != TRIAD_ABSENT_SLOT) {
    let sol = triad_eval_solid_hyperelastic(slots.solid_slot, volume_ratio_j, temperature_k);
    if (sol.w == 1.0) {
      atomicAdd(&${c(2)}, 1u);
      if (base.bulk > 0.0 && sol.z > 0.0 && sol.z <= base.bulk) {
        out.bulk = sol.z;
      }
    } else {
      atomicAdd(&${c(5)}, 1u);
    }
  }

  // 4. Triad Eshkol Fluid Helmholtz a(T, v) Maxwell-consistent K_T envelope.
  if (base.solid <= 0.5 && slots.helmholtz_slot != TRIAD_ABSENT_SLOT) {
    let v_spec = 1.0 / current_density;
    let helm = triad_eval_helmholtz(slots.helmholtz_slot, temperature_k, v_spec);
    if (helm.ok == 1u) {
      atomicAdd(&${c(1)}, 1u);
      if (base.bulk > 0.0 && helm.bulk_modulus_kt_pa > 0.0 && helm.bulk_modulus_kt_pa <= base.bulk) {
        out.bulk = helm.bulk_modulus_kt_pa;
      }
    } else {
      atomicAdd(&${c(5)}, 1u);
    }
  }

  return out;
}
`}var de=`peercompute.ulg.a4-response-function-fit-gpu.v1`,Z=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),Q=`
struct FitParams {
  // dim (1 or 2), n0 (nodes axis 0), n1 (nodes axis 1, 1 for 1D), heldout_count
  dims: vec4<u32>,
  // deg0, deg1, coeff_count, flags
  degrees: vec4<u32>,
  // lo0, hi0, lo1, hi1
  box_bounds: vec4<f32>,
  // rel_tol, abs_floor, safety_factor, unused
  tol: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: FitParams;
// Chebyshev-node samples: length = n0 * n1 (row-major i0 * n1 + i1)
@group(0) @binding(1) var<storage, read> node_samples: array<f32>;
// Held-out probe rows: vec4<f32>(x0, x1, expected_y, 0.0)
@group(0) @binding(2) var<storage, read> heldout_samples: array<vec4<f32>>;
// Output Chebyshev coefficients: length = (deg0 + 1) * (deg1 + 1)
@group(0) @binding(3) var<storage, read_write> coeffs: array<f32>;
// Receipt: [0]=valid(1/0), [1]=nonfinite_count, [2]=max_rel_err_nano (1e9 scaled), [3]=max_abs_err_micro (1e6 scaled)
@group(0) @binding(4) var<storage, read_write> receipt: array<atomic<u32>>;

const PI: f32 = 3.14159265358979323846;

fn finite_f32(v: f32) -> bool {
  return v == v && abs(v) <= 3.402823e38;
}

@compute @workgroup_size(64)
fn reset_fit_receipt(@builtin(global_invocation_id) id: vec3<u32>) {
  if (id.x < 4u) {
    atomicStore(&receipt[id.x], select(0u, 1u, id.x == 0u));
  }
}

// Gauss-Chebyshev first-kind discrete cosine projection (exact for polynomials <= degree):
//   c_{k0,k1} = scale0 * scale1 * sum_{j0=0..n0-1} sum_{j1=0..n1-1} f(x_{j0}, x_{j1})
//               * cos(k0 * (j0 + 0.5) * pi / n0) * cos(k1 * (j1 + 0.5) * pi / n1)
@compute @workgroup_size(64)
fn project_chebyshev_coeffs(@builtin(global_invocation_id) id: vec3<u32>) {
  let idx = id.x;
  let c0 = params.degrees.x + 1u;
  let c1 = params.degrees.y + 1u;
  let total_coeffs = c0 * c1;
  if (idx >= total_coeffs) { return; }
  let k0 = idx / c1;
  let k1 = idx % c1;
  let n0 = params.dims.y;
  let n1 = max(1u, params.dims.z);
  let inv_n0 = 1.0 / f32(n0);
  let inv_n1 = 1.0 / f32(n1);
  let scale0 = select(2.0 * inv_n0, inv_n0, k0 == 0u);
  let scale1 = select(select(2.0 * inv_n1, inv_n1, k1 == 0u), 1.0, params.dims.x == 1u);

  var sum = 0.0;
  for (var j0 = 0u; j0 < n0; j0 = j0 + 1u) {
    let t0 = cos(f32(k0) * (f32(j0) + 0.5) * PI * inv_n0);
    for (var j1 = 0u; j1 < n1; j1 = j1 + 1u) {
      let val = node_samples[j0 * n1 + j1];
      if (!finite_f32(val)) {
        atomicAdd(&receipt[1], 1u);
        atomicStore(&receipt[0], 0u);
        coeffs[idx] = 0.0;
        return;
      }
      let t1 = select(cos(f32(k1) * (f32(j1) + 0.5) * PI * inv_n1), 1.0, params.dims.x == 1u);
      sum = sum + val * t0 * t1;
    }
  }
  coeffs[idx] = scale0 * scale1 * sum;
}

fn clenshaw_1d(u: f32, base: u32, count: u32) -> f32 {
  var b1 = 0.0;
  var b2 = 0.0;
  let two_u = 2.0 * u;
  for (var step = 0u; step < count; step = step + 1u) {
    let k = count - 1u - step;
    if (k == 0u) {
      return coeffs[base] + u * b1 - b2;
    }
    let b0 = coeffs[base + k] + two_u * b1 - b2;
    b2 = b1;
    b1 = b0;
  }
  return 0.0;
}

fn eval_fitted(x0: f32, x1: f32) -> f32 {
  let u0 = clamp(
    2.0 * (x0 - params.box_bounds.x) / max(params.box_bounds.y - params.box_bounds.x, 1.0e-30) - 1.0,
    -1.0, 1.0
  );
  let c0 = params.degrees.x + 1u;
  let c1 = params.degrees.y + 1u;
  if (params.dims.x == 1u) {
    return clenshaw_1d(u0, 0u, c0);
  }
  let u1 = clamp(
    2.0 * (x1 - params.box_bounds.z) / max(params.box_bounds.w - params.box_bounds.z, 1.0e-30) - 1.0,
    -1.0, 1.0
  );
  var b1 = 0.0;
  var b2 = 0.0;
  let two_u0 = 2.0 * u0;
  for (var step = 0u; step < c0; step = step + 1u) {
    let k0 = c0 - 1u - step;
    let row_val = clenshaw_1d(u1, k0 * c1, c1);
    if (k0 == 0u) {
      return row_val + u0 * b1 - b2;
    }
    let b0 = row_val + two_u0 * b1 - b2;
    b2 = b1;
    b1 = b0;
  }
  return 0.0;
}

@compute @workgroup_size(64)
fn verify_heldout(@builtin(global_invocation_id) id: vec3<u32>) {
  let p = id.x;
  if (p >= params.dims.w) { return; }
  let sample = heldout_samples[p];
  let expected = sample.z;
  let predicted = eval_fitted(sample.x, sample.y);
  if (!finite_f32(expected) || !finite_f32(predicted)) {
    atomicAdd(&receipt[1], 1u);
    atomicStore(&receipt[0], 0u);
    return;
  }
  let abs_err = abs(predicted - expected);
  let denom = max(params.tol.y, abs(expected));
  let rel_err = abs_err / denom;
  let rel_nano = u32(clamp(rel_err * 1.0e9, 0.0, 4294967000.0));
  let abs_micro = u32(clamp(abs_err * 1.0e6, 0.0, 4294967000.0));
  atomicMax(&receipt[2], rel_nano);
  atomicMax(&receipt[3], abs_micro);
  if (rel_err > params.tol.x) {
    atomicStore(&receipt[0], 0u);
  }
}
`;function $(e,t,n){let r=new Float64Array(n),i=.5*(e+t),a=.5*(t-e);for(let e=0;e<n;e+=1)r[e]=i+a*Math.cos((e+.5)*Math.PI/n);return r}async function fe(e,{box:t,degrees:n,nodeSamples:r,heldOutSamples:i,relativeTolerance:a=1e-4,absoluteFloor:o=1e-12,safetyFactor:s=2,id:l=`a4-gpu-fit`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`fitResponseFunctionWebGpu requires a live WebGPU GPUDevice`);let f=Array.isArray(t)?t.length:0;if(f!==1&&f!==2)throw RangeError(`fitResponseFunctionWebGpu supports 1D and 2D closures (got dim=${f})`);let p=Math.max(0,Math.min(31,Math.trunc(Number(n?.[0])||0))),m=f===2?Math.max(0,Math.min(31,Math.trunc(Number(n?.[1])||0))):0,h=p+1,g=f===2?m+1:1,_=h*g,v=r instanceof Float32Array?r:Float32Array.from(r);if(v.length!==_)throw RangeError(`nodeSamples length ${v.length} must equal ${_}`);let y=Math.max(1,Math.floor((i?.length??0)/4)),b=i instanceof Float32Array?i:Float32Array.from(i?.length?i:[t[0][0],f===2?t[1][0]:0,v[0],0]),x=[d(0,`uniform`),d(1,`read-only-storage`),d(2,`read-only-storage`),d(3,`storage`),d(4,`storage`)],S=u(e,{cacheKey:`ulg-a4-rf-fit-reset.v1`,label:`ulg-a4-rf-fit-reset`,code:Q,entryPoint:`reset_fit_receipt`,bindings:x}),C=u(e,{cacheKey:`ulg-a4-rf-fit-project.v1`,label:`ulg-a4-rf-fit-project`,code:Q,entryPoint:`project_chebyshev_coeffs`,bindings:x}),w=u(e,{cacheKey:`ulg-a4-rf-fit-verify.v1`,label:`ulg-a4-rf-fit-verify`,code:Q,entryPoint:`verify_heldout`,bindings:x}),T=new ArrayBuffer(64),E=new Uint32Array(T),D=new Float32Array(T);E.set([f,h,g,y],0),E.set([p,m,_,0],4),D.set([Number(t[0][0]),Number(t[0][1]),f===2?Number(t[1][0]):0,f===2?Number(t[1][1]):1],8),D.set([Number(a),Number(o),Number(s),0],12);let O=(t,n,r)=>{let i=typeof n==`number`?Math.max(16,n):Math.max(16,n.byteLength),a=e.createBuffer({label:t,size:i,usage:r|Z.COPY_DST});return typeof n!=`number`&&e.queue.writeBuffer(a,0,n),a},k=O(`ulg-a4-fit-params`,T,Z.UNIFORM),A=O(`ulg-a4-fit-samples`,v,Z.STORAGE),j=O(`ulg-a4-fit-heldout`,b,Z.STORAGE),M=O(`ulg-a4-fit-coeffs`,_*4,Z.STORAGE|Z.COPY_SRC),N=O(`ulg-a4-fit-receipt`,16,Z.STORAGE|Z.COPY_SRC),P=e.createBuffer({label:`ulg-a4-fit-read-coeffs`,size:Math.max(16,_*4),usage:Z.MAP_READ|Z.COPY_DST}),F=e.createBuffer({label:`ulg-a4-fit-read-receipt`,size:16,usage:Z.MAP_READ|Z.COPY_DST});try{let n=e.createBindGroup({layout:C.bindGroupLayout,entries:[k,A,j,M,N].map((e,t)=>({binding:t,resource:{buffer:e}}))}),r=e.createCommandEncoder({label:`ulg-a4-rf-fit`}),i=r.beginComputePass({label:`ulg-a4-rf-fit-pass`});i.setBindGroup(0,n),i.setPipeline(S.pipeline),i.dispatchWorkgroups(1),i.setPipeline(C.pipeline),i.dispatchWorkgroups(Math.ceil(_/64)),i.setPipeline(w.pipeline),i.dispatchWorkgroups(Math.ceil(y/64)),i.end(),r.copyBufferToBuffer(M,0,P,0,_*4),r.copyBufferToBuffer(N,0,F,0,16),e.queue.submit([r.finish()]),await Promise.all([P.mapAsync(Z.MAP_READ),F.mapAsync(Z.MAP_READ)]);let a=new Float32Array(P.getMappedRange().slice(0,_*4)),o=new Uint32Array(F.getMappedRange().slice(0,16));P.unmap(),F.unmap();let u=o[2]/1e9,d=o[3]/1e6,h=o[1],g=o[0]===1&&h===0,v=20+_,b=new Float32Array(v);return b[0]=1,b[4]=f,b[5]=p,b[6]=m,b[7]=0,b[8]=Number(t[0][0]),b[9]=Number(t[0][1]),b[10]=f===2?Number(t[1][0]):0,b[11]=f===2?Number(t[1][1]):0,b[12]=0,b[13]=0,b[14]=20,b[15]=_,b[16]=d*s,b[17]=u,b[18]=+!!g,b[19]=0,b.set(a,20),Object.freeze({schema:de,id:l,backend:`webgpu`,dim:f,degrees:Object.freeze(f===1?[p]:[p,m]),box:Object.freeze(t.map(([e,t])=>Object.freeze([Number(e),Number(t)]))),coefficients:a,valid:g,nonFiniteCount:h,maxRelativeError:u,maxAbsoluteError:d,uncertaintyBound:d*s,packedGpuTable:Object.freeze({schema:c,functionCount:1,data:b})})}finally{for(let e of[k,A,j,M,N,P,F])e.destroy()}}var pe=`ulg.gpumath.polytope-chebyshev-fit.v1`;function me(e,t,n,r,i,a,o=`linear`){let s=t+1,c=n+1,l=Math.max(-1,Math.min(1,2*(i-r[0][0])/Math.max(r[0][1]-r[0][0],1e-30)-1)),u=Math.max(-1,Math.min(1,2*(a-r[1][0])/Math.max(r[1][1]-r[1][0],1e-30)-1)),d=(t,n,r)=>{let i=0,a=0;for(let o=r-1;o>=1;--o){let r=e[n+o]+2*t*i-a;a=i,i=r}return e[n]+t*i-a},f=0,p=0;for(let e=s-1;e>=1;--e){let t=d(u,e*c,c)+2*l*f-p;p=f,f=t}let m=d(u,0,c)+l*f-p;return o===`exp`?Math.exp(Math.max(-80,Math.min(80,m))):m}async function he(t,n,r,{degrees:i=[5,4],relativeTolerance:a=.01,requirePositive:o=!0,maxDepth:s=2,propertyName:c=`densityKgPerM3`,logScale:l=!1}={}){let u=async(e,n)=>{let d=e.axes[0].min,f=e.axes[0].max,m=Math.log10(Math.max(1e-12,e.axes[1].min)),h=Math.log10(Math.max(1e-12,e.axes[1].max)),g=i[0]+1,_=i[1]+1,v=$(d,f,g),y=$(m,h,_),b=new Float32Array(g*_),S=1/0;for(let e=0;e<g;e+=1)for(let t=0;t<_;t+=1){let n=Number(r(v[e],10**y[t]));n<S&&(S=n),b[e*_+t]=l?Math.log(Math.max(1e-30,n)):n}let C=[d+.003*(f-d),f-.003*(f-d)];for(let e=1;e<=5;e+=1)C.push(d+e/6*(f-d));let w=f/Math.max(.001,d);if(w>2.5)for(let e=1;e<=5;e+=1)C.push(d*w**(e/6));300>d&&300<f&&C.push(300);let T=[],E=[];for(let t of C)for(let n=1;n<=5;n+=1){let i=m+n/6*(h-m),a=10**i;if(p(e,{temperatureK:t,pressurePa:a}).inside){let e=Number(r(t,a));E.push([t,i,e]),T.push(t,i,l?Math.log(Math.max(1e-30,e)):e,0)}}if(T.length===0){let e=.5*(d+f),t=.5*(m+h),n=Number(r(e,10**t));E.push([e,t,n]),T.push(e,t,l?Math.log(Math.max(1e-30,n)):n,0)}let D=await fe(t,{id:`${e.polytopeId}:${c}`,box:[[d,f],[m,h]],degrees:i,nodeSamples:b,heldOutSamples:Float32Array.from(T),relativeTolerance:l?Math.max(a,.5):a}),O=D.maxRelativeError,k=.5*(d+f);if(l&&D.coefficients){let e=0,t=[[d,f],[m,h]];for(let[n,r,a]of E){let o=me(D.coefficients,i[0],i[1],t,n,r,`exp`),s=Math.abs(o-a)/Math.max(1e-30,Math.abs(a));s>e&&(e=s,k=n)}O=e}let A=l?Number.isFinite(O)&&O<=a:D.valid,j=!o||S>0;if((!A||!j)&&n<s){let t=0,r=0;for(let e=1;e<g-1;e+=1)for(let n=0;n<_;n+=1){let r=Math.abs(b[(e+1)*_+n]-2*b[e*_+n]+b[(e-1)*_+n]);r>t&&(t=r)}for(let e=0;e<g;e+=1)for(let t=1;t<_-1;t+=1){let n=Math.abs(b[e*_+(t+1)]-2*b[e*_+t]+b[e*_+(t-1)]);n>r&&(r=n)}let[i,a]=x(e,l&&w>6&&t>=.25*r&&k<d+.35*(f-d)?0:r>t*1.05?1:t>r*1.05?0:n%2),[o,s]=await Promise.all([u(i,n+1),u(a,n+1)]);return[...o,...s]}return[Object.freeze({...e,fit:Object.freeze({...D,maxRelativeError:O,uncertaintyBound:l?Math.max(O*1.15,1e-4):D.uncertaintyBound,valueTransform:l?`exp`:`linear`,propertyName:c,valid:A&&j,positivityOk:j})})]},d=await u(n,0),f=e(d);return Object.freeze({schema:pe,propertyName:c,polytopes:Object.freeze(d),packedGpuAtlas:f})}var ge=`ulg.polytope-atlas-persistent-cache.v1`,_e=`ulg-polytope-atlas-cache-v1`,ve=`ulg-polytope-atlas-cache-v1`,ye=`atlases`;function be(e){let t=2166136261,n=2654435769;for(let r=0;r<e.length;r+=1){let i=e.charCodeAt(r);t=Math.imul(t^i,16777619)>>>0,n=Math.imul(n^i+(r&255),2246822507)>>>0}return`${t.toString(16).padStart(8,`0`)}${n.toString(16).padStart(8,`0`)}`}function xe(e){return String(e||`mat`).replace(/[^a-zA-Z0-9_-]/g,`_`).slice(0,40)||`mat`}function Se(e={}){let t=String(e.materialKey||``).trim();if(!t)throw TypeError(`Polytope atlas cache descriptor requires materialKey`);let n=String(e.family||`element`),r=String(e.closureHash||``),i=String(e.generatorFingerprint||`ulg-foundation-v1`),a=String(e.builderSchema||`ulg.polytope-atlas-builder.v1`),o=Math.max(.001,Number(e.pressureRangePa?.[0]??100)),s=Math.max(o*10,Number(e.pressureRangePa?.[1]??1e10)),c=Math.max(1,Math.trunc(Number(e.degrees?.[0]??5))),l=Math.max(1,Math.trunc(Number(e.degrees?.[1]??5))),u=Number(e.relativeTolerance??.02),d=Math.max(0,Math.trunc(Number(e.maxBisectDepth??3))),f=Math.max(0,Math.trunc(Number(e.materialIndex??0))),p=e.activeIce9StructureId?String(e.activeIce9StructureId):null,m={schema:ge,builderSchema:a,materialKey:t,family:n,closureHash:r,generatorFingerprint:i,pressureRangePa:[o,s],degrees:[c,l],relativeTolerance:u,maxBisectDepth:d,materialIndex:f,...p?{activeIce9StructureId:p}:{}},h=be(JSON.stringify(m)),g=`${xe(t)}-${h}`;return Object.freeze({...m,pressureRangePa:Object.freeze(m.pressureRangePa),degrees:Object.freeze(m.degrees),cacheKey:g})}function Ce(e){let t=e?.fit?.coefficients,n=t instanceof Float32Array?Array.from(t):Array.isArray(t)?t.map(Number):[];return{polytopeId:String(e.polytopeId||``),materialKey:String(e.materialKey||``),family:String(e.family||`element`),phase:String(e.phase||`solid`),accuracyTier:e.accuracyTier,closureHash:String(e.closureHash||``),invalidationKey:String(e.invalidationKey||e.closureHash||``),axes:Array.isArray(e.axes)?e.axes.map(e=>({...e})):[],inequalities:Array.isArray(e.inequalities)?e.inequalities.map(e=>({...e,a:Array.isArray(e.a)?e.a.map(Number):[]})):[],crystalStructure:e.crystalStructure?{...e.crystalStructure}:null,provenance:e.provenance?{...e.provenance}:null,fit:e.fit?{...e.fit,degrees:Array.isArray(e.fit.degrees)?e.fit.degrees.map(Number):[0,0],coefficients:n}:null}}function we(e,t){let n=e.cacheKey?e:Se(e);if(!t||!Array.isArray(t.polytopes)||t.polytopes.length===0)throw TypeError(`Cannot cache empty or malformed polytope atlas`);let r=t.packedGpuAtlas?.data;if(!(r instanceof Float32Array)||r.length<16)throw TypeError(`Cannot cache polytope atlas without packed Float32Array GPU data`);return{schema:ge,atlasSchema:t.schema||`ulg.polytope-atlas.v1`,builderSchema:n.builderSchema,cacheKey:n.cacheKey,storedAtMs:Date.now(),materialKey:n.materialKey,family:n.family,accuracyTier:t.accuracyTier,closureHash:n.closureHash,generatorFingerprint:n.generatorFingerprint,pressureRangePa:[n.pressureRangePa[0],n.pressureRangePa[1]],degrees:[n.degrees[0],n.degrees[1]],relativeTolerance:n.relativeTolerance,maxBisectDepth:n.maxBisectDepth,materialIndex:n.materialIndex,activeIce9StructureId:t.activeIce9StructureId??n.activeIce9StructureId??null,ice9PolymorphBands:Array.isArray(t.ice9PolymorphBands)?t.ice9PolymorphBands.map(e=>({structureId:String(e.structureId||``),label:String(e.label||e.structureId||``),regime:String(e.regime||`ambient`),pressureBandPa:[Number(e.pressureBandPa?.[0]??100),Number(e.pressureBandPa?.[1]??1e10)]})):[],polytopeCount:t.polytopes.length,polytopes:t.polytopes.map(Ce),packedGpuAtlas:{schema:t.packedGpuAtlas.schema||`ulg.polytope-atlas-gpu-buffer.v1`,polytopeCount:t.packedGpuAtlas.polytopeCount,totalFacets:t.packedGpuAtlas.totalFacets,totalCoeffs:t.packedGpuAtlas.totalCoeffs,data:Array.from(r)}}}function Te(t,n,r=`memory`){let i=n.cacheKey?n:Se(n);if(!t||typeof t!=`object`)return{ok:!1,reason:`envelope-not-object`};if(t.schema!==`ulg.polytope-atlas-persistent-cache.v1`)return{ok:!1,reason:`schema-mismatch:${t.schema}`};if(t.cacheKey!==i.cacheKey)return{ok:!1,reason:`cache-key-mismatch`};if(t.materialKey!==i.materialKey)return{ok:!1,reason:`material-key-mismatch`};if(t.closureHash!==i.closureHash)return{ok:!1,reason:`closure-hash-stale`};if(t.generatorFingerprint!==i.generatorFingerprint)return{ok:!1,reason:`generator-fingerprint-stale`};if(!Array.isArray(t.pressureRangePa)||t.pressureRangePa.length!==2||Math.abs(Number(t.pressureRangePa[0])-i.pressureRangePa[0])>1e-6*Math.max(1,i.pressureRangePa[0])||Math.abs(Number(t.pressureRangePa[1])-i.pressureRangePa[1])>1e-6*Math.max(1,i.pressureRangePa[1]))return{ok:!1,reason:`pressure-range-mismatch`};if(!Array.isArray(t.polytopes)||t.polytopes.length===0)return{ok:!1,reason:`empty-polytopes`};if(t.polytopeCount!==t.polytopes.length)return{ok:!1,reason:`polytope-count-mismatch`};let a=[];for(let e=0;e<t.polytopes.length;e+=1){let n=t.polytopes[e];if(!n||typeof n!=`object`||!n.fit||n.fit.valid!==!0)return{ok:!1,reason:`invalid-polytope-fit:${e}`};let r=n.fit.degrees;if(!Array.isArray(r)||r.length<2||!(r[0]>=0)||!(r[1]>=0))return{ok:!1,reason:`invalid-degrees:${e}`};let i=(Math.trunc(r[0])+1)*(Math.trunc(r[1])+1);if(!Array.isArray(n.fit.coefficients)||n.fit.coefficients.length!==i)return{ok:!1,reason:`coeff-length-mismatch:${e}`};let o=new Float32Array(i);for(let t=0;t<i;t+=1){let r=Number(n.fit.coefficients[t]);if(!Number.isFinite(r))return{ok:!1,reason:`non-finite-coeff:${e}:${t}`};o[t]=r}if(!Array.isArray(n.axes)||n.axes.length<2||!Array.isArray(n.inequalities))return{ok:!1,reason:`invalid-geometry:${e}`};for(let t of n.inequalities){if(!t||!Array.isArray(t.a)||t.a.length<2||!Number.isFinite(Number(t.b)))return{ok:!1,reason:`invalid-inequality:${e}`};if(!Number.isFinite(Number(t.a[0]))||!Number.isFinite(Number(t.a[1])))return{ok:!1,reason:`non-finite-inequality:${e}`}}a.push(Object.freeze({...n,axes:Object.freeze(n.axes.map(e=>Object.freeze({...e}))),inequalities:Object.freeze(n.inequalities.map(e=>Object.freeze({...e,a:Object.freeze([...e.a])}))),fit:Object.freeze({...n.fit,degrees:Object.freeze([Math.trunc(r[0]),Math.trunc(r[1])]),coefficients:o,valid:!0})}))}let o=t.packedGpuAtlas;if(!o||!Array.isArray(o.data)||o.data.length<16)return{ok:!1,reason:`missing-packed-gpu-data`};let s=new Float32Array(o.data.length);for(let e=0;e<o.data.length;e+=1){let t=Number(o.data[e]);if(!Number.isFinite(t))return{ok:!1,reason:`non-finite-packed-float:${e}`};s[e]=t}if(Math.round(s[0])!==a.length)return{ok:!1,reason:`packed-header-count-mismatch`};let c=e(a,{materialIndex:i.materialIndex});if(c.data.length!==s.length)return{ok:!1,reason:`packed-layout-length-mismatch`};let l=m();l.registerMaterialPolytopes(i.materialKey,a);let u=i.activeIce9StructureId??null,d=t.activeIce9StructureId==null?null:String(t.activeIce9StructureId);if(d!==u)return{ok:!1,reason:`ice9-structure-mismatch`};if(t.ice9PolymorphBands!=null&&!Array.isArray(t.ice9PolymorphBands))return{ok:!1,reason:`invalid-ice9-bands-type`};let f=[];if(Array.isArray(t.ice9PolymorphBands))for(let e=0;e<t.ice9PolymorphBands.length;e+=1){let n=t.ice9PolymorphBands[e];if(!n||typeof n!=`object`||!n.structureId)return{ok:!1,reason:`invalid-ice9-band:${e}`};let r=Number(n.pressureBandPa?.[0]),i=Number(n.pressureBandPa?.[1]);if(!Number.isFinite(r)||!Number.isFinite(i)||!(r>0)||!(i>=r))return{ok:!1,reason:`invalid-ice9-band-pressure:${e}`};f.push(Object.freeze({structureId:String(n.structureId),label:String(n.label||n.structureId),regime:String(n.regime||`ambient`),pressureBandPa:Object.freeze([r,i])}))}return{ok:!0,atlas:Object.freeze({schema:t.atlasSchema||`ulg.polytope-atlas.v1`,builderSchema:i.builderSchema,materialKey:i.materialKey,family:i.family,accuracyTier:t.accuracyTier,closureHash:i.closureHash,pressureRangePa:i.pressureRangePa,activeIce9StructureId:d??u,ice9PolymorphBands:Object.freeze(f),polytopeCount:a.length,polytopes:Object.freeze(a),packedGpuAtlas:Object.freeze({schema:o.schema||`ulg.polytope-atlas-gpu-buffer.v1`,polytopeCount:a.length,totalFacets:Number(o.totalFacets??c.totalFacets),totalCoeffs:Number(o.totalCoeffs??c.totalCoeffs),data:s}),registry:l,cacheStatus:`hit`,cacheBackend:r,cacheKey:i.cacheKey})}}function Ee(e){let t=null,n=async()=>(t||=(async()=>(await e()).getDirectoryHandle(_e,{create:!0}))(),t),r=e=>`${e}.json`;return{name:`opfs`,async readRaw(e){let t=await n();try{return await(await(await t.getFileHandle(r(e),{create:!1})).getFile()).text()}catch(e){if(e?.name===`NotFoundError`)return null;throw e}},async writeRaw(e,t){let i=await(await n()).getFileHandle(r(e),{create:!0});if(typeof i.createWritable!=`function`)throw Error(`OPFS FileSystemFileHandle.createWritable unavailable`);let a=await i.createWritable();await a.write(t),await a.close()},async deleteKey(e){let t=await n();try{await t.removeEntry(r(e))}catch(e){if(e?.name!==`NotFoundError`)throw e}},async listKeys(){let e=await n(),t=[];if(typeof e.keys==`function`)for await(let n of e.keys())String(n).endsWith(`.json`)&&t.push(String(n).slice(0,-5));else if(typeof e.entries==`function`)for await(let[n]of e.entries())String(n).endsWith(`.json`)&&t.push(String(n).slice(0,-5));return t},async clear(){let e=await this.listKeys();for(let t of e)await this.deleteKey(t)}}}function De(e,t=ve){let n=null,r=()=>(n||=new Promise((n,r)=>{let i=e.open(t,1);i.onupgradeneeded=()=>{let e=i.result;e.objectStoreNames.contains(`atlases`)||e.createObjectStore(ye)},i.onsuccess=()=>n(i.result),i.onerror=()=>r(i.error||Error(`IndexedDB open failed`))}),n),i=async(e,t)=>{let n=await r();return new Promise((r,i)=>{let a=t(n.transaction(ye,e).objectStore(ye));a.onsuccess=()=>r(a.result),a.onerror=()=>i(a.error||Error(`IndexedDB request failed`))})};return{name:`indexeddb`,async readRaw(e){let t=await i(`readonly`,t=>t.get(e));return t==null?null:String(t)},async writeRaw(e,t){await i(`readwrite`,n=>n.put(t,e))},async deleteKey(e){await i(`readwrite`,t=>t.delete(e))},async listKeys(){let e=await i(`readonly`,e=>e.getAllKeys());return Array.isArray(e)?e.map(String):[]},async clear(){await i(`readwrite`,e=>e.clear())}}}function Oe(){let e=new Map;return{name:`memory`,async readRaw(t){return e.has(t)?e.get(t):null},async writeRaw(t,n){e.set(t,String(n))},async deleteKey(t){e.delete(t)},async listKeys(){return[...e.keys()]},async clear(){e.clear()}}}function ke({backend:e=`auto`,opfsGetDirectory:t=null,indexedDBFactory:n=null,dbName:r=ve,maxEntries:i=192}={}){let a={backend:`uninitialized`,hits:0,misses:0,writes:0,evictions:0,staleRejections:0,errors:0,bytesWritten:0,lastRejectionReason:null},o=null,s=async()=>o||(o=(async()=>{let i=e===`auto`||e===`opfs`,o=e===`auto`||e===`indexeddb`,s=t||(typeof globalThis.navigator?.storage?.getDirectory==`function`?()=>globalThis.navigator.storage.getDirectory():null);if(i&&s)try{let e=Ee(s),t=`__ulg_opfs_probe__`;return await e.writeRaw(t,`{"ok":true}`),await e.deleteKey(t),a.backend=`opfs`,e}catch{if(e===`opfs`)return a.backend=`memory`,Oe()}let c=n||(globalThis.indexedDB===void 0?null:globalThis.indexedDB);if(o&&c&&typeof c.open==`function`)try{let e=De(c,r);return await e.listKeys(),a.backend=`indexeddb`,e}catch{}return a.backend=`memory`,Oe()})(),o);return Object.freeze({schema:ge,async getBackend(){return(await s()).name},async get(e){let t=e?.cacheKey?e:Se(e),n=await s(),r=null;try{r=await n.readRaw(t.cacheKey)}catch{return a.errors+=1,a.misses+=1,null}if(r==null)return a.misses+=1,null;let i=null;try{i=JSON.parse(r)}catch{a.evictions+=1,a.staleRejections+=1,a.lastRejectionReason=`corrupt-json`;try{await n.deleteKey(t.cacheKey)}catch{}return a.misses+=1,null}let o=Te(i,t,n.name);if(!o.ok){a.evictions+=1,a.staleRejections+=1,a.lastRejectionReason=o.reason;try{await n.deleteKey(t.cacheKey)}catch{}return a.misses+=1,null}return a.hits+=1,o.atlas},async set(e,t){let n=e?.cacheKey?e:Se(e),r=await s(),o=we(n,t),c=JSON.stringify(o);try{let e=await r.listKeys();if(e.length>=i&&!e.includes(n.cacheKey)){let t=e.length-i+1;for(let n=0;n<t;n+=1)await r.deleteKey(e[n]),a.evictions+=1}return await r.writeRaw(n.cacheKey,c),a.writes+=1,a.bytesWritten+=c.length,Object.freeze({ok:!0,cacheKey:n.cacheKey,backend:r.name,bytes:c.length})}catch(e){return a.errors+=1,Object.freeze({ok:!1,cacheKey:n.cacheKey,backend:r.name,error:String(e?.message||e)})}},async writeRawForTest(e,t){await(await s()).writeRaw(String(e),String(t))},async delete(e){await(await s()).deleteKey(String(e))},async listKeys(){return(await s()).listKeys()},async clear(){await(await s()).clear()},getStats(){return Object.freeze({...a})}})}var Ae=Symbol.for(`ulg.polytopeAtlasPersistentCache.v1`);function je(){return globalThis[Ae]||(globalThis[Ae]=ke({backend:`auto`})),globalThis[Ae]}var Me=`ulg.certified-helmholtz-atlas.v1`,Ne=new WeakMap;function Pe(e,t,n=`face`){let r=e.length,i=new Float32Array(r),a=0;for(let t=0;t<r;t+=1){let r=Math.fround(Number(e[t]));if(!Number.isFinite(r))throw TypeError(`Non-finite polytope face normal component on ${n}`);i[t]=r,a+=r*r}if(!(a>0))throw TypeError(`Zero-norm polytope face normal on ${n}`);let o=1/Math.sqrt(a),s=new Float32Array(r);for(let e=0;e<r;e+=1)s[e]=Math.fround(i[e]*o);let c=Math.fround(Number(t)*o);if(!Number.isFinite(c))throw TypeError(`Non-finite polytope face offset on ${n}`);let l=String(n),u={label:l,offsetF32:c};return Object.defineProperty(u,"normalF32",{enumerable:!0,configurable:!1,get(){return new Float32Array(s)}}),{internal:Object.freeze({label:l,normalF32:s,offsetF32:c}),publicFace:Object.freeze(u)}}function Fe({materialKey:e=`CuNi-alloy`,polytopeId:t=null,phase:n=`solid`,axes:r=null,extraFacets:i=[],v0M3PerMol:a=71e-7,t0K:o=300,k0BasePa:s=14e10,k0DxPa:c=4e10,kPrime:l=5,g0Pa:u=52e9,cv0JPerMolK:d=25,s0JPerMolK:f=33,gammaGruneisen:p=2,omegaMixJPerMol:m=4e3,taylorOrder:h=4,remainderPaddingRel:g=1e-6,eshkolCertificate:_=null}={}){if(r!==null&&(!Array.isArray(r)||r.length<4))throw RangeError(`Certified Helmholtz polytope requires at least 4 axes (T, log10P, X, eps)`);let v=Array.isArray(r)?r.map((e,t)=>{if(!e||typeof e!=`object`)throw TypeError(`Certified axis[${t}] must be an object with finite min < max`);let n=Number(e.min),r=Number(e.max);if(!Number.isFinite(n)||!Number.isFinite(r)||!(r>n))throw RangeError(`Certified axis ${e.name||t} must satisfy finite max > min`);let i=Math.fround(n),a=Math.fround(r);if(!Number.isFinite(i)||!Number.isFinite(a)||!(a>i))throw RangeError(`Certified axis ${e.name||t} must satisfy distinct finite f32 max > min`);return Object.freeze({name:String(e.name||`axis_${t}`),unit:String(e.unit||``),min:i,max:a})}):Object.freeze([Object.freeze({name:`temperatureK`,unit:`K`,min:275,max:325}),Object.freeze({name:`log10PressurePa`,unit:`log10(Pa)`,min:2,max:Math.fround(9.5)}),Object.freeze({name:`compositionX`,unit:`mol/mol`,min:Math.fround(.4),max:Math.fround(.6)}),Object.freeze({name:`shearStrainEps`,unit:`1`,min:Math.fround(-.01),max:Math.fround(.01)})]),y=v.length;for(let e=0;e<y;e+=1)if(!Number.isFinite(v[e].min)||!Number.isFinite(v[e].max)||!(v[e].max>v[e].min))throw RangeError(`Certified axis ${v[e].name} must satisfy finite max > min`);let b=Number(a),x=Number(o),S=Number(s),C=Number(c),w=Number(l),T=Number(u),E=Number(d),D=Number(f),O=Number(p),k=Number(m),A=Math.trunc(Number(h)),j=Number(g);if(!Number.isFinite(b)||!(b>0)||!Number.isFinite(x)||!(x>0)||!Number.isFinite(S)||!(S>0)||!Number.isFinite(C)||!Number.isFinite(w)||w<1||!Number.isFinite(T)||T<0||!Number.isFinite(E)||!(E>0)||!Number.isFinite(D)||!Number.isFinite(O)||!Number.isFinite(k)||!Number.isInteger(A)||A<2||!Number.isFinite(j)||j<0)throw RangeError(`Certified Helmholtz polytope received invalid or non-finite physical parameters`);let M=[],N=[],P=e=>{M.push(e.internal),N.push(e.publicFace)};for(let e=0;e<y;e+=1){let t=Array(y).fill(0);t[e]=-1,P(Pe(t,-v[e].min,`${v[e].name} >= ${v[e].min}`));let n=Array(y).fill(0);n[e]=1,P(Pe(n,v[e].max,`${v[e].name} <= ${v[e].max}`))}if(!Array.isArray(i))throw TypeError(`extraFacets must be an array`);for(let e=0;e<i.length;e+=1){let t=i[e];if(!t||!Array.isArray(t.normal)||t.normal.length!==y)throw TypeError(`extraFacets[${e}] normal must have length ${y}`);P(Pe(t.normal,t.offset,t.label||`slanted-facet-${e}`))}let F=Object.freeze({v0M3PerMol:b,t0K:x,k0BasePa:S,k0DxPa:C,kPrime:w,g0Pa:T,cv0JPerMolK:E,s0JPerMolK:D,gammaGruneisen:O,omegaMixJPerMol:k,taylorOrder:A,remainderPaddingRel:j}),I=y+1,L=new Float32Array(M.length*I);for(let e=0;e<M.length;e+=1){let t=e*I;L.set(M[e].normalF32,t),L[t+y]=M[e].offsetF32}let R=v[0].min,z=v[0].max,B=v[1].min,ee=v[1].max,V=v[2].min,H=v[2].max,te=v[3].min,ne=v[3].max;if(!(R>0)||!(z>R))throw RangeError(`Certified Helmholtz polytope requires strictly positive temperature bounds 0 < tLo < tHi`);let U=10**B,W=10**ee;if(!Number.isFinite(U)||!Number.isFinite(W)||!(U>0)||!(W>U))throw RangeError(`Certified Helmholtz polytope requires finite positive pressure bounds`);if(!Number.isFinite(V)||!Number.isFinite(H)||!(V>=0&&V<H&&H<=1))throw RangeError(`Certified Helmholtz polytope compositionX bounds must satisfy 0 <= min < max <= 1 (got [${V}, ${H}])`);if(!Number.isFinite(te)||!Number.isFinite(ne)||!(ne>te))throw RangeError(`Certified Helmholtz polytope requires finite shear strain bounds`);for(let e=4;e<y;e+=1){let t=v[e];if(!Number.isFinite(t.min)||!Number.isFinite(t.max)||!(t.max>t.min))throw RangeError(`Certified Helmholtz polytope extra axis[${e}] '${t.name}' has invalid bounds`);if((t.unit===`mol/mol`||/composition|species|fraction/i.test(t.name))&&(t.min<0||t.max>1))throw RangeError(`Certified Helmholtz polytope extra composition axis '${t.name}' must lie within [0, 1]`)}let re=e=>F.cv0JPerMolK/(F.t0K*F.t0K)*e*(2*F.t0K-e),G=Math.min(re(R),re(z));if(!Number.isFinite(G)||!(G>0))throw RangeError(`Certified Helmholtz polytope failed exact thermal stability (min Cv = ${G} <= 0 on [${R}, ${z}] K)`);let ie=F.k0BasePa+F.k0DxPa*V,ae=F.k0BasePa+F.k0DxPa*H,K=Math.min(ie,ae),oe=Math.max(ie,ae);if(!Number.isFinite(K)||!(K>0))throw RangeError(`Certified Helmholtz polytope failed K0(X) > 0 precondition (min K0 = ${K} Pa)`);let se=F.gammaGruneisen*F.cv0JPerMolK/F.v0M3PerMol,ce=se*(R-F.t0K),q=se*(z-F.t0K),le=U-Math.max(ce,q),ue=W-Math.min(ce,q),J=F.kPrime-1,Y=1/0,X=-1/0,de=[le,ue],Z=[K,oe];for(let e=0;e<2;e+=1)for(let t=0;t<2;t+=1){let n=de[e],r=Z[t],i;if(J<=1e-12)i=-n/r;else{let e=1+2*J*n/r;if(!Number.isFinite(e)||!(e>0))throw RangeError(`Certified Helmholtz polytope crosses spinodal fold (discriminant <= 0 -> K_T <= 0)`);i=-2*n/r/(1+Math.sqrt(e))}if(!Number.isFinite(i)||!(1+i>0)||!(1-J*i>0))throw RangeError(`Certified Helmholtz polytope volume exits mechanical stability branch (V <= 0 or K_T <= 0)`);i<Y&&(Y=i),i>X&&(X=i)}let Q=e=>(1+e)*(1-J*e),$=K*Math.min(Q(Y),Q(X));if(!Number.isFinite($)||!($>0))throw RangeError(`Certified Helmholtz polytope failed exact mechanical stability (min K_T = ${$} Pa <= 0)`);let fe=t||`certified-helmholtz:${e}:${n}:${y}d`,pe={schema:Me,polytopeId:fe,materialKey:String(e),phase:String(n),dimensions:y,axes:Object.freeze(v),faces:Object.freeze(N),faceCount:M.length,faceStrideF32:I,params:F,stabilityCertified:Object.freeze({mechanicalStabilityKtPositive:!0,thermalStabilityCvPositive:!0,maxwellIdentityExact:!0,ktMinCertifiedPa:$,cvMinCertifiedJPerMolK:G,volumeStrainRange:Object.freeze([Y,X])}),eshkolCertificate:_?Object.freeze({..._}):null,extrapolationPolicy:`fail-closed:ULG_ERR_ENVELOPE_EXIT`};Object.defineProperty(pe,"packedFacesF32",{enumerable:!0,configurable:!1,get(){return new Float32Array(L)}});let me=Object.freeze(pe);return Ne.set(me,Object.freeze({faces:Object.freeze(M),packedFacesF32:L,params:F,axes:Object.freeze(v),dimensions:y,polytopeId:fe})),me}var Ie=`ulg.polytope-atlas-builder.v1`,Le=8.314462618;function Re(e,t){if(!e||typeof e!=`object`)throw TypeError(`${t} requires a validated material bundle object`);if(!e.thermodynamic||typeof e.thermodynamic!=`object`||!e.mechanical||typeof e.mechanical!=`object`)throw TypeError(`${t} requires bundle.thermodynamic and bundle.mechanical domains`);let n=Number(e.thermodynamic.meltingPointK),r=Number(e.thermodynamic.boilingPointK);if(!Number.isFinite(n)||!(n>0)||!Number.isFinite(r)||!(r>n))throw RangeError(`${t} requires finite thermodynamic bounds 0 < meltingPointK < boilingPointK (got ${n}, ${r})`);let i=Number(e.mechanical.densityKgPerM3),a=Number(e.mechanical.bulkModulusPa);if(!Number.isFinite(i)||!(i>0)||!Number.isFinite(a)||!(a>0))throw RangeError(`${t} requires finite positive mechanical densityKgPerM3 and bulkModulusPa (got ${i}, ${a})`);return{tMelt:n,tBoil:r,rho0:i,k0:a}}function ze(e){return typeof e!=`object`||!e?JSON.stringify(e):Array.isArray(e)?`[${e.map(ze).join(`,`)}]`:`{${Object.keys(e).sort().map(t=>`${JSON.stringify(t)}:${ze(e[t])}`).join(`,`)}}`}function Be(e,{phase:t=`solid`,temperatureRangeK:n=null,log10PressureRange:r=[2,8],degrees:i=[6,8],relativeTolerance:a=.02}={}){let{tMelt:o,tBoil:s}=Re(e,`compilePolytopeEshkolHigherOrderLaws`),c=Math.max(15,o),l=Math.max(c+20,s),u=n||(t===`solid`?[Math.max(10,c*.15),Math.max(20,c*.95)]:t===`liquid`?[c*1.02,Math.max(c*1.15,l*.96)]:[l*1.05,Math.max(l*2,4e3)]),d=String(e.materialKey||`mat`).replace(/[^a-zA-Z0-9_-]/g,`_`),f=(n,r,o=``)=>{let s=b({id:`ulg:polytope-eos:${d}:${t}${o}`,inputs:[{name:`temperatureK`,unit:`K`,referenceValue:.5*(u[0]+u[1])},{name:`log10PressurePa`,unit:`log10(Pa)`,referenceValue:.5*(n+r)}],output:{name:`densityKgPerM3`,unit:`kg/m^3`},parameters:{materialKey:e.materialKey,phase:t,closureHash:e.closureHash},stateContract:{reads:[`temperatureK`,`pressurePa`],writes:[`densityKgPerM3`],accumulates:[]},conservationInvariants:[`positivity:density>0`,`thermodynamic-stability:dRho/dP>=0`],envelope:{temperatureRangeK:u,pressureRangePa:[10**n,10**r],phase:t,ranges:{temperatureK:u,log10PressurePa:[n,r]}},fallbackPolicy:y.ASYNC,sourceMethod:`eshkol-higher-order-polytope-eos(${e.accuracyTier})`,eshkolBody:`(lambda (T log10P) (polytope-eos "${e.materialKey}" '${t} T (expt 10 log10P)))`,evaluate:({temperatureK:n,log10PressurePa:r})=>Ue(e,t,n,10**r)});return{law:s,approx:_(s,{representation:`chebyshev`,degrees:i,relativeTolerance:a,composition:{[e.materialKey]:1}}),lo:n,hi:r}},p=[],m=(e,t,n=0,r=``)=>{try{p.push(f(e,t,r))}catch(i){if(n>=4||t-e<.25)throw i;let a=.5*(e+t);m(e,a,n+1,`${r}L`),m(a,t,n+1,`${r}H`)}};m(r[0],r[1],0,``);let g=p.find(e=>e.lo<=5.01&&e.hi>=5)||p[0],x=g.law,S=g.approx,C=h(x,{id:`ulg:polytope-eos:${d}:${t}:dRho_dT`,axis:`temperatureK`}),w=h(x,{id:`ulg:polytope-eos:${d}:${t}:dRho_dLogP`,axis:`log10PressurePa`}),T=v(S,{fnPrefix:`eshkol_${d}_${t}`.slice(0,36)});return Object.freeze({schema:`ulg.eshkol.polytope-higher-order-laws.v1`,materialKey:e.materialKey,phase:t,densityLaw:x,thermalExpTangent:C,compressibilityTangent:w,approximatedDensity:S,subPolytopeCount:p.length,subPolytopes:Object.freeze(p.map(e=>Object.freeze({log10PressureRange:[e.lo,e.hi],surrogateRelativeBound:e.approx.errorBudget.surrogateRelativeBound}))),compiledWgsl:T,surrogateRelativeBound:Math.max(...p.map(e=>e.approx.errorBudget.surrogateRelativeBound))})}async function Ve(e,{eshkolSample:t=null,quantumProbeReceipt:n=null,temperatureRangeK:r=null}={}){let i=Math.max(1,Number(e.nuclear.atomicMassU??e.nuclear.molarMassU??28)),a=Math.max(1,Number(e.nuclear.atomsPerFormula??1)),o=Math.max(.05,Number(e.mechanical.cohesiveEnergyEv??1)/a),s=Math.max(30,Number(e.mechanical.debyeTempK??250)),c=Math.max(1.5,Number(e.mechanical.latticeConstantA??3.8)),l=Math.max(15e-11,c*.72*1e-10),u=Math.max(50,Number(e.mechanical.densityKgPerM3??1e3)),d=Math.max(20,Number(e.thermodynamic.meltingPointK??300)),f=Math.max(15,Math.min(240,d*.4)),p=Math.max(f+80,Math.min(2400,d*1.4));return te({material:e.materialKey,molarMassKgPerMol:i*.001,atomsPerFormula:a,cohesiveEnergyEvPerAtom:o,debyeTemperatureK:s,molecularDiameterM:l,refDensityKgPerM3:u,meltTemperatureK:d,temperatureRangeK:r||[f,p],eshkolSample:t,quantumProbeReceipt:n||{fingerprint:e.closureHash,accuracyTier:e.accuracyTier}})}async function He(e,t,n={}){let r=await Ve(t,n),i=ue(e,{materialKey:t.materialKey,materialId:n.materialId??null,packedData:r.gpuBundle.packed.data,sourceFingerprint:r.provenanceFingerprint,g6DebyeSamples:r.g6DebyeSamples});return Object.freeze({materialKey:t.materialKey,triad:r,gpuRegistryStatus:i})}function Ue(e,t,n,r){if(!e||typeof e!=`object`)throw TypeError(`evaluateBundleDensityEos requires a validated material bundle`);let i=Number(n),a=Number(r);if(!Number.isFinite(i)||!(i>0))throw RangeError(`evaluateBundleDensityEos requires finite temperatureK > 0 (got ${n})`);if(!Number.isFinite(a)||!(a>0))throw RangeError(`evaluateBundleDensityEos requires finite pressurePa > 0 (got ${r})`);let o=Math.max(1,Number(e?.mechanical?.densityKgPerM3??1e3)),s=Math.max(1e6,Number(e?.mechanical?.bulkModulusPa??2e9)),c=Math.max(1e-6,Math.min(.005,Number(e?.thermodynamic?.thermalExpansionVolPerK??4e-5))),l=Number(e?.thermodynamic?.temperatureK??300),u=Number(e?.nuclear?.atomicMassU??e?.nuclear?.molarMassU??e?.molarMassU??e?.atomicMassU??(e?.molarMassKgPerMol?e.molarMassKgPerMol*1e3:28))*.001;if(t===`solid`){let t=Math.max(10,Number(e.thermodynamic.meltingPointK??300)),n=Math.min(l,.5*t),r=Math.min(c,.45/Math.max(10,t)),u=Math.exp(-r*(i-n)),d=(1+4*a/s)**.25;return o*u*d}if(t===`liquid`){let t=Math.max(1,Number(e.thermodynamic.liquidDensityKgPerM3??o*.92)),n=Math.max(10,Number(e.thermodynamic.meltingPointK??300)),r=Math.max(n+20,Number(e.thermodynamic.boilingPointK??n*1.5)),l=Math.min(2.2*c,.5/Math.max(20,r-n)),u=Math.exp(-l*(i-n)),d=(1+4*a/Math.max(5e8,s*.45))**.25;return t*u*d}let d=t===`plasma`?1.85:1,f=a*u/(d*Le*i),p=(1+4*a/Math.max(5e8,s))**.25;return f/(1+1/Math.max(10,o*.65*p)*f)}async function We(n,r,{degrees:i=[5,5],relativeTolerance:a=.02,maxBisectDepth:o=3,materialIndex:s=0,pressureRangePa:c=[100,1e10],persistentCache:l=null,useSharedPersistentCache:u=!1,includeCertifiedHelmholtzAtlas:d=!1,certifiedHelmholtzOptions:f=null}={}){if(!n||typeof n.createBuffer!=`function`)throw TypeError(`buildMaterialPolytopeAtlasWebGpu requires a live WebGPU GPUDevice`);let{tMelt:p,tBoil:h}=Re(r,`buildMaterialPolytopeAtlasWebGpu`),_=Number(c?.[0]),v=Number(c?.[1]);if(!Number.isFinite(_)||!(_>0)||!Number.isFinite(v)||!(v>_))throw RangeError(`buildMaterialPolytopeAtlasWebGpu requires finite 0 < pressureRangePa[0] < pressureRangePa[1] (got ${JSON.stringify(c)})`);let y=_,b=v,x=Object.freeze([y,b]),S=d?`:certH=1:${ze(f||{})}`:`:certH=0`,C=l||(u?je():null),w=C?Se({builderSchema:Ie,materialKey:r.materialKey,family:r.family,closureHash:r.closureHash,generatorFingerprint:`${r.generatorFingerprint||`ulg-foundation-v1`}:murnaghan-covol-v3${S}`,pressureRangePa:x,degrees:i,relativeTolerance:a,maxBisectDepth:o,materialIndex:s,activeIce9StructureId:r.mechanical?.ice9StructureId??null}):null;if(C&&w){let e=await C.get(w);if(e){if(d&&!e.certifiedHelmholtzAtlas){let t=Ge(r,{pressureRangePa:x,...f||{}});return Object.freeze({...e,certifiedHelmholtzAtlas:t})}return e}}let T=m(),E=Math.max(h*2.5,6500),D=T.discoverMaterialPolytopes({materialKey:r.materialKey,family:r.family,meltingPointK:p,boilingPointK:h,ionizationTempK:E,meltingSlopeKPerLogP:Number(r.thermodynamic.meltingSlopeKPerLogP??15),boilingSlopeKPerLogP:Number(r.thermodynamic.boilingSlopeKPerLogP??180),maxTemperatureK:Math.max(E*2,16e3),minPressurePa:y,maxPressurePa:b,accuracyTier:r.accuracyTier,closureHash:r.closureHash,crystalStructure:{id:r.mechanical.crystalStructure,ice9StructureId:r.mechanical.ice9StructureId??null,bondingTopology:r.mechanical.bondingTopology??null,habitKind:r.mechanical.habitKind??null,spaceGroup:r.mechanical.spaceGroup,latticeConstantA:r.mechanical.latticeConstantA},provenance:r.provenance}),O=[];for(let e of D){let t=e.phase===`gas`||e.phase===`plasma`,s=await he(n,e,(t,n)=>Ue(r,e.phase,t,n),{degrees:i,relativeTolerance:a,requirePositive:!0,maxDepth:t?Math.max(o,5):o,propertyName:`densityKgPerM3`,logScale:t});O.push(...s.polytopes)}T.registerMaterialPolytopes(r.materialKey,O);let k=e(O,{materialIndex:s}),A=`bypass`,j=null,M=g().listPolymorphsForMaterial(r.materialKey),N=Object.freeze((M?.knownPolymorphs||[]).map(e=>Object.freeze({structureId:e.structureId,label:e.label,regime:e.regime,pressureBandPa:Object.freeze([e.pressureBandPa[0],e.pressureBandPa[1]])}))),P=d?Ge(r,{pressureRangePa:x,...f||{}}):null,F={schema:t,builderSchema:Ie,materialKey:r.materialKey,family:r.family,accuracyTier:r.accuracyTier,closureHash:r.closureHash,pressureRangePa:x,activeIce9StructureId:r.mechanical?.ice9StructureId??null,ice9PolymorphBands:N,polytopeCount:O.length,polytopes:Object.freeze(O),packedGpuAtlas:k,registry:T,...P?{certifiedHelmholtzAtlas:P}:{}};if(C&&w){let e=await C.set(w,F);A=e?.ok?`miss-stored`:`miss-store-failed`,j=e?.backend??null}return Object.freeze({...F,cacheStatus:A,cacheBackend:j,cacheKey:w?.cacheKey??null})}function Ge(e,{phase:t=`solid`,temperatureRangeK:n=null,pressureRangePa:r=[100,1e9],compositionRange:i=[0,1],shearStrainRange:a=[-.02,.02],extraFacets:o=[],eshkolCertificate:s=null}={}){let{tMelt:c,tBoil:l,rho0:u,k0:d}=Re(e,`buildCertifiedNdHelmholtzPolytopeAtlas`),f=Math.max(20,c),p=Math.max(f+20,l),m=n||(t===`solid`?[Math.max(10,f*.15),Math.max(25,f*.95)]:[f*1.02,Math.max(f*1.15,p*.96)]),h=Number(r?.[0]),g=Number(r?.[1]);if(!Number.isFinite(h)||!(h>0)||!Number.isFinite(g)||!(g>h))throw RangeError(`buildCertifiedNdHelmholtzPolytopeAtlas requires finite 0 < pressureRangePa[0] < pressureRangePa[1] (got ${JSON.stringify(r)})`);let _=Math.max(10,u),v=Number(e.nuclear?.atomicMassU??e.nuclear?.molarMassU??e.molarMassU??63.546)*.001,y=Math.max(1e-7,v/_),b=Math.max(1e8,d),x=Math.max(1e7,Number(e.mechanical?.shearModulusPa??b*.38)),S=Math.max(100,Number(e.thermodynamic?.heatCapacityCpJPerKgK??385)),C=Math.max(5,S*v);return Fe({materialKey:String(e.materialKey||`mat`),phase:t,axes:[{name:`temperatureK`,unit:`K`,min:m[0],max:m[1]},{name:`log10PressurePa`,unit:`log10(Pa)`,min:Math.log10(h),max:Math.log10(g)},{name:`compositionX`,unit:`mol/mol`,min:i[0],max:i[1]},{name:`shearStrainEps`,unit:`1`,min:a[0],max:a[1]}],extraFacets:o,v0M3PerMol:y,t0K:.5*(m[0]+m[1]),k0BasePa:b,k0DxPa:b*.15,g0Pa:x,cv0JPerMolK:C,eshkolCertificate:s})}export{Ve as a,Y as c,ue as d,X as f,He as i,J as l,Be as n,je as o,te as p,Ue as r,he as s,We as t,le as u};