import{n as e}from"./chunk-QTnfLwEv.js";import{Ft as t,J as n,Ot as r,Y as i,_r as a,c as o,d as s,f as c,gr as l,hr as u,kt as d,p as f,q as p,rt as m,u as h}from"./src-B8N66L30.js";import{Ar as g,Dr as _,Fr as v,Ir as y,Pr as b,kr as x}from"./wgsl-3z_mI1Qb.js";import{a as S,c as C,i as w,r as T,s as E,t as D}from"./sphExactMassWgsl-quqzAZyn.js";import{b as O,c as k,l as A,o as j}from"./webgpuComputeLayout-BsXzVqBb.js";import{o as M,r as N}from"./sphReactionResidualHistoryGpu-Bx8nn8aK.js";import{c as P,i as F,o as I}from"./sphGpuDeviceIdentity-CsdIpAMj.js";import{_ as L,a as ee,c as te,g as ne,l as re,n as ie,r as ae,v as oe}from"./sphExactThermalEnergyWgsl-BKZNwcHJ.js";import{a as se,i as ce,l as le,n as ue,o as de,t as fe}from"./sphExactMassInventoryGpu-5ZLdsuhb.js";import{q as pe}from"./sphRetiredExactStubs-pWDwmcgv.js";const me=`peercompute.ulg.condensable-thermodynamics.v1`,he=8.314462618,ge=`peercompute.ulg.ideal-gas-caloric.v1`,_e=new WeakSet,ve=[`schema`,`energyBasis`,`provenance`,`molarMassKgPerMol`,`referenceTemperatureK`,`referencePressurePa`,`minTemperatureK`,`maxTemperatureK`,`maxPressurePa`];function ye(e,t){if(!e||typeof e!=`object`||Array.isArray(e)||![Object.prototype,null].includes(Object.getPrototypeOf(e)))throw TypeError(`Phase caloric input must be a plain data record`);for(let n of Reflect.ownKeys(e))if(!t.includes(n)||!Object.hasOwn(Object.getOwnPropertyDescriptor(e,n),`value`))throw TypeError(`Unsupported phase caloric input field: `+String(n))}function be(e){if(ye(e,[...ve,`liquidReferenceEnthalpyJPerKg`,`vaporizationReferenceEnthalpyJPerKg`,`liquidCpJPerKgK`,`vaporCpJPerKgK`,`liquidDensityKgPerM3`,`vaporMaxTemperatureK`,`solidCaloric`,`cvJPerKgK`,`referenceSpecificInternalEnergyJPerKg`]),e?.schema===`peercompute.ulg.condensable-thermodynamics.v1`)return ye(e,[...ve,`liquidReferenceEnthalpyJPerKg`,`vaporizationReferenceEnthalpyJPerKg`,`liquidCpJPerKgK`,`vaporCpJPerKgK`,`liquidDensityKgPerM3`,`vaporMaxTemperatureK`,`solidCaloric`]),e.solidCaloric!==void 0&&ye(e.solidCaloric,[`referenceTemperatureK`,`referencePressurePa`,`fusionEnthalpyJPerKg`,`cpJPerKgK`,`densityKgPerM3`,`minTemperatureK`,`maxTemperatureK`,`provenance`]),Se(e);if(e?.schema===`peercompute.ulg.ideal-gas-caloric.v1`)return ye(e,[...ve,`cvJPerKgK`,`referenceSpecificInternalEnergyJPerKg`]),we(e);throw TypeError(`Unsupported phase caloric input schema`)}function R(e,t){if(typeof e!=`number`||!Number.isFinite(e))throw TypeError(`${t} must be a finite number`);return e}function xe(e,t){if(!(R(e,t)>0))throw RangeError(`${t} must be positive`);return e}function Se(e){if(e?.schema!==`peercompute.ulg.condensable-thermodynamics.v1`||e.energyBasis!==`specific-enthalpy-at-reference-pressure`)throw TypeError(`Explicit condensable schema and enthalpy reference basis required`);if(typeof e.provenance!=`string`||!e.provenance.trim())throw TypeError(`Condensable reference provenance required`);let t={schema:me,energyBasis:`specific-enthalpy-at-reference-pressure`,model:`constant-cp-ideal-vapor-incompressible-liquid`,provenance:e.provenance,scientificValidation:!1,liveStateEnrollment:!1};for(let n of[`referenceTemperatureK`,`referencePressurePa`,`vaporizationReferenceEnthalpyJPerKg`,`liquidCpJPerKgK`,`vaporCpJPerKgK`,`liquidDensityKgPerM3`,`molarMassKgPerMol`,`minTemperatureK`,`maxTemperatureK`,`maxPressurePa`])t[n]=xe(e[n],n);if(t.liquidReferenceEnthalpyJPerKg=R(e.liquidReferenceEnthalpyJPerKg,`liquidReferenceEnthalpyJPerKg`),!(t.minTemperatureK<t.maxTemperatureK)||t.referenceTemperatureK<t.minTemperatureK||t.referenceTemperatureK>t.maxTemperatureK||t.maxPressurePa<t.referencePressurePa)throw RangeError(`Reference state must be inside the declared validity domain`);let n=Object.getOwnPropertyDescriptor(e,`vaporMaxTemperatureK`);if(`vaporMaxTemperatureK`in e&&(!n||!Object.hasOwn(n,`value`)))throw TypeError(`vaporMaxTemperatureK must be an own data property`);let r=n?.value;if(t.vaporMaxTemperatureK=r===void 0?t.maxTemperatureK:xe(r,`vaporMaxTemperatureK`),t.vaporMaxTemperatureK<t.maxTemperatureK)throw RangeError(`vaporMaxTemperatureK must be at least maxTemperatureK`);t.specificGasConstantJPerKgK=he/t.molarMassKgPerMol,t.liquidCvJPerKgK=t.liquidCpJPerKgK,t.vaporCvJPerKgK=t.vaporCpJPerKgK-t.specificGasConstantJPerKgK,xe(t.specificGasConstantJPerKgK,`specificGasConstantJPerKgK`),xe(t.vaporCvJPerKgK,`vaporCvJPerKgK`),t.liquidSpecificVolumeM3PerKg=1/t.liquidDensityKgPerM3,t.liquidReferenceInternalEnergyJPerKg=t.liquidReferenceEnthalpyJPerKg-t.referencePressurePa*t.liquidSpecificVolumeM3PerKg,t.vaporReferenceInternalEnergyJPerKg=t.liquidReferenceEnthalpyJPerKg+t.vaporizationReferenceEnthalpyJPerKg-t.specificGasConstantJPerKgK*t.referenceTemperatureK,t.vaporizationReferenceInternalEnergyJPerKg=t.vaporizationReferenceEnthalpyJPerKg-t.specificGasConstantJPerKgK*t.referenceTemperatureK+t.referencePressurePa*t.liquidSpecificVolumeM3PerKg;for(let e of[`liquidSpecificVolumeM3PerKg`,`liquidReferenceInternalEnergyJPerKg`,`vaporReferenceInternalEnergyJPerKg`,`vaporizationReferenceInternalEnergyJPerKg`])R(t[e],e);if(!(t.referencePressurePa*t.liquidSpecificVolumeM3PerKg<t.specificGasConstantJPerKgK*t.referenceTemperatureK))throw RangeError(`Reference vapor must be less dense than liquid`);for(let e of[t.minTemperatureK,t.maxTemperatureK])xe(t.vaporizationReferenceInternalEnergyJPerKg+(t.vaporCvJPerKgK-t.liquidCvJPerKgK)*(e-t.referenceTemperatureK),`vaporization internal-energy gap throughout validity domain`),xe(t.vaporizationReferenceEnthalpyJPerKg+(t.vaporCpJPerKgK-t.liquidCpJPerKgK)*(e-t.referenceTemperatureK)-t.liquidSpecificVolumeM3PerKg*(t.maxPressurePa-t.referencePressurePa),`vaporization enthalpy throughout validity domain`);for(let e of[`liquid`,`vapor`]){let n=t[`${e}ReferenceInternalEnergyJPerKg`],r=t[`${e}CvJPerKgK`],i=e===`vapor`?t.vaporMaxTemperatureK:t.maxTemperatureK,a=n+r*(t.minTemperatureK-t.referenceTemperatureK),o=n+r*(i-t.referenceTemperatureK);if(!Number.isFinite(a)||!Number.isFinite(o)||!(a<o))throw RangeError(`Unrepresentable phase caloric basis or collapsed energy domain`);t[`${e}EnergyMinJPerKg`]=a,t[`${e}EnergyMaxJPerKg`]=o}if(e.solidCaloric!==void 0){let n=e.solidCaloric;if(!n||typeof n!=`object`||Array.isArray(n)||typeof n.provenance!=`string`||!n.provenance.trim())throw TypeError(`Explicit solid caloric inputs and provenance required`);let r={phase:`solid`,provenance:n.provenance};for(let e of[`referenceTemperatureK`,`referencePressurePa`,`fusionEnthalpyJPerKg`,`cpJPerKgK`,`densityKgPerM3`,`minTemperatureK`,`maxTemperatureK`])r[e]=xe(n[e],`solidCaloric.${e}`);if(!(r.minTemperatureK<r.maxTemperatureK)||r.referenceTemperatureK<r.minTemperatureK||r.referenceTemperatureK>r.maxTemperatureK||r.referenceTemperatureK<t.minTemperatureK||r.referenceTemperatureK>t.maxTemperatureK||r.referencePressurePa>t.maxPressurePa)throw RangeError(`Fusion reference must be inside both declared phase domains`);if(r.referenceInternalEnergyJPerKg=R(t.liquidReferenceInternalEnergyJPerKg+t.liquidCvJPerKgK*(r.referenceTemperatureK-t.referenceTemperatureK)+r.referencePressurePa*(t.liquidSpecificVolumeM3PerKg-1/r.densityKgPerM3)-r.fusionEnthalpyJPerKg,`solid reference internal energy`),r.cvJPerKgK=r.cpJPerKgK,r.energyMinJPerKg=R(r.referenceInternalEnergyJPerKg+r.cvJPerKgK*(r.minTemperatureK-r.referenceTemperatureK),`solid minimum U`),r.energyMaxJPerKg=R(r.referenceInternalEnergyJPerKg+r.cvJPerKgK*(r.maxTemperatureK-r.referenceTemperatureK),`solid maximum U`),!(r.energyMinJPerKg<r.energyMaxJPerKg))throw RangeError(`Collapsed solid caloric domain`);t.solidCaloric=Object.freeze(r)}_e.add(t);try{for(let e of[t.minTemperatureK,t.maxTemperatureK])for(let n of[0,t.maxPressurePa])ke(t,{temperatureK:e,totalPressurePa:n});if(t.vaporMaxTemperatureK>t.maxTemperatureK)for(let e of[0,t.maxPressurePa])Oe(t,{phase:`gas`,specificInternalEnergyJPerKg:t.vaporEnergyMaxJPerKg,totalPressurePa:e})}catch(e){throw _e.delete(t),RangeError(`Unrepresentable thermodynamics in declared validity domain`,{cause:e})}return Object.freeze(t)}function Ce(e){return _e.has(e)&&e.schema===`peercompute.ulg.condensable-thermodynamics.v1`}function we(e){if(e?.schema!==`peercompute.ulg.ideal-gas-caloric.v1`||e.energyBasis!==`specific-internal-energy-at-reference-temperature`||typeof e.provenance!=`string`||!e.provenance.trim())throw TypeError(`Explicit ideal-gas caloric schema, energy basis and provenance required`);let t={schema:ge,energyBasis:e.energyBasis,model:`constant-cv-ideal-gas-only`,provenance:e.provenance,scientificValidation:!1,liveStateEnrollment:!1};for(let n of[`molarMassKgPerMol`,`referenceTemperatureK`,`referencePressurePa`,`minTemperatureK`,`maxTemperatureK`,`maxPressurePa`])t[n]=xe(e[n],n);if(t.vaporCvJPerKgK=xe(e.cvJPerKgK,`cvJPerKgK`),t.vaporReferenceInternalEnergyJPerKg=R(e.referenceSpecificInternalEnergyJPerKg,`referenceSpecificInternalEnergyJPerKg`),!(t.minTemperatureK<t.maxTemperatureK)||t.referenceTemperatureK<t.minTemperatureK||t.referenceTemperatureK>t.maxTemperatureK||t.referencePressurePa>t.maxPressurePa)throw RangeError(`Gas reference must be inside its declared domain`);t.specificGasConstantJPerKgK=xe(he/t.molarMassKgPerMol,`gas specific R`),t.vaporCpJPerKgK=xe(t.vaporCvJPerKgK+t.specificGasConstantJPerKgK,`gas Cp`);for(let[e,n]of[[`Min`,t.minTemperatureK],[`Max`,t.maxTemperatureK]])t[`vaporEnergy${e}JPerKg`]=R(t.vaporReferenceInternalEnergyJPerKg+t.vaporCvJPerKgK*(n-t.referenceTemperatureK),`gas ${e} U`);if(!(t.vaporEnergyMinJPerKg<t.vaporEnergyMaxJPerKg))throw RangeError(`Collapsed gas caloric domain`);return xe(t.referencePressurePa/(t.specificGasConstantJPerKgK*t.referenceTemperatureK),`gas reference density`),_e.add(t),Object.freeze(t)}function Te(e){return _e.has(e)}function Ee(e){return _e.has(e)&&e.schema===`peercompute.ulg.ideal-gas-caloric.v1`}function De(e){if(!_e.has(e))throw TypeError(`Original created phase caloric model required`);let t=(Ce(e)?[`liquid`,`gas`]:[`gas`]).map(t=>{let n=t===`gas`?`vapor`:`liquid`,r=t===`gas`&&Ce(e)?e.vaporMaxTemperatureK:e.maxTemperatureK;return Object.freeze({phase:t,referenceTemperatureK:e.referenceTemperatureK,referenceInternalEnergyJPerKg:e[`${n}ReferenceInternalEnergyJPerKg`],cpJPerKgK:e[`${n}CpJPerKgK`],cvJPerKgK:e[`${n}CvJPerKgK`],energyMinJPerKg:e[`${n}EnergyMinJPerKg`],energyMaxJPerKg:e[`${n}EnergyMaxJPerKg`],minTemperatureK:e.minTemperatureK,maxTemperatureK:r,densityKgPerM3:t===`gas`?101325/(e.specificGasConstantJPerKgK*e.referenceTemperatureK):e.liquidDensityKgPerM3})});return e.solidCaloric&&t.unshift(e.solidCaloric),Object.freeze(t)}function Oe(e,{phase:t,specificInternalEnergyJPerKg:n,totalPressurePa:r}={}){if(!_e.has(e))throw TypeError(`Created condensable thermodynamic model required`);if(Ee(e)||t===`solid`){let i=De(e).find(e=>e.phase===t);if(!i)throw TypeError(`Explicit enrolled caloric phase required`);if(R(n,`specificInternalEnergyJPerKg`),R(r,`totalPressurePa`),n<i.energyMinJPerKg||n>i.energyMaxJPerKg||r<0||r>e.maxPressurePa)throw RangeError(`State outside declared caloric domain`);let a=n===i.energyMinJPerKg?i.minTemperatureK:n===i.energyMaxJPerKg?i.maxTemperatureK:i.referenceTemperatureK+(n-i.referenceInternalEnergyJPerKg)/i.cvJPerKgK;return Object.freeze({phase:t,temperatureK:a,specificInternalEnergyJPerKg:n,cvJPerKgK:i.cvJPerKgK,energyMinJPerKg:i.energyMinJPerKg,energyMaxJPerKg:i.energyMaxJPerKg,specificEnthalpyJPerKg:R(n+(t===`gas`?e.specificGasConstantJPerKgK*a:r/i.densityKgPerM3),`specific enthalpy`)})}if(t!==`liquid`&&t!==`gas`)throw TypeError(`Explicit liquid or gas phase required; no phase inference from energy`);R(n,`specificInternalEnergyJPerKg`);let i=t===`liquid`,a=i?e.liquidReferenceInternalEnergyJPerKg:e.vaporReferenceInternalEnergyJPerKg,o=i?e.liquidCvJPerKgK:e.vaporCvJPerKgK,s=i?e.liquidEnergyMinJPerKg:e.vaporEnergyMinJPerKg,c=i?e.liquidEnergyMaxJPerKg:e.vaporEnergyMaxJPerKg,l=i?e.maxTemperatureK:e.vaporMaxTemperatureK;if(n<s||n>c)throw RangeError(`Phase-specific energy outside declared caloric domain`);let u=n===s?e.minTemperatureK:n===c?l:e.referenceTemperatureK+(n-a)/o;if(!Number.isFinite(u)||u<e.minTemperatureK||u>l)throw RangeError(`Condensable state outside declared temperature/pressure domain`);let d;if(!i&&u>e.maxTemperatureK){if(R(r,`totalPressurePa`),r<0||r>e.maxPressurePa)throw RangeError(`Condensable state outside declared temperature/pressure domain`);d=R(n+e.specificGasConstantJPerKgK*u,`specific enthalpy`)}else{let t=ke(e,{temperatureK:u,totalPressurePa:r});d=i?t.liquidSpecificEnthalpyJPerKg:t.vaporSpecificEnthalpyJPerKg}return Object.freeze({phase:t,temperatureK:u,specificInternalEnergyJPerKg:n,cvJPerKgK:o,energyMinJPerKg:s,energyMaxJPerKg:c,specificEnthalpyJPerKg:d})}function ke(e,{temperatureK:t,totalPressurePa:n}={}){if(!Ce(e))throw TypeError(`Created condensable thermodynamic model required`);if(R(t,`temperatureK`),R(n,`totalPressurePa`),t<e.minTemperatureK||t>e.maxTemperatureK||n<0||n>e.maxPressurePa)throw RangeError(`Condensable state outside declared temperature/pressure domain`);let r=t-e.referenceTemperatureK,i=e.specificGasConstantJPerKgK,a=e.liquidSpecificVolumeM3PerKg,o=e.vaporCpJPerKgK-e.liquidCpJPerKgK,s=e.liquidReferenceInternalEnergyJPerKg+e.liquidCvJPerKgK*r,c=e.vaporReferenceInternalEnergyJPerKg+e.vaporCvJPerKgK*r,l=e.vaporizationReferenceInternalEnergyJPerKg+(e.vaporCvJPerKgK-e.liquidCvJPerKgK)*r,u=e.vaporizationReferenceEnthalpyJPerKg+o*r-a*(n-e.referencePressurePa),d=Math.log(e.referencePressurePa)+e.vaporizationReferenceEnthalpyJPerKg/i*(r/e.referenceTemperatureK)/t+o/i*(Math.log1p(r/e.referenceTemperatureK)-r/t)+a*(n-e.referencePressurePa)/(i*t),f=Math.exp(d);xe(f,`equilibriumPressurePa`);let p={temperatureK:t,totalPressurePa:n,liquidSpecificInternalEnergyJPerKg:s,vaporSpecificInternalEnergyJPerKg:c,liquidSpecificEnthalpyJPerKg:s+n*a,vaporSpecificEnthalpyJPerKg:c+i*t,vaporizationInternalEnergyJPerKg:l,vaporizationEnthalpyJPerKg:u,liquidCvJPerKgK:e.liquidCvJPerKgK,vaporCvJPerKgK:e.vaporCvJPerKgK,logEquilibriumPressurePa:d,equilibriumPressurePa:f};for(let[e,t]of Object.entries(p))R(t,e);return Object.freeze(p)}const Ae=Object.freeze(`H.He.Li.Be.B.C.N.O.F.Ne.Na.Mg.Al.Si.P.S.Cl.Ar.K.Ca.Sc.Ti.V.Cr.Mn.Fe.Co.Ni.Cu.Zn.Ga.Ge.As.Se.Br.Kr.Rb.Sr.Y.Zr.Nb.Mo.Tc.Ru.Rh.Pd.Ag.Cd.In.Sn.Sb.Te.I.Xe.Cs.Ba.La.Ce.Pr.Nd.Pm.Sm.Eu.Gd.Tb.Dy.Ho.Er.Tm.Yb.Lu.Hf.Ta.W.Re.Os.Ir.Pt.Au.Hg.Tl.Pb.Bi.Po.At.Rn.Fr.Ra.Ac.Th.Pa.U.Np.Pu.Am.Cm.Bk.Cf.Es.Fm.Md.No.Lr.Rf.Db.Sg.Bh.Hs.Mt.Ds.Rg.Cn.Nh.Fl.Mc.Lv.Ts.Og`.split(`.`)),je=Object.freeze([1.008,4.0026,6.94,9.0122,10.81,12.011,14.007,15.999,18.998,20.18,22.99,24.305,26.982,28.085,30.974,32.06,35.45,39.948,39.098,40.078,44.956,47.867,50.942,51.996,54.938,55.845,58.933,58.693,63.546,65.38,69.723,72.63,74.922,78.971,79.904,83.798,85.468,87.62,88.906,91.224,92.906,95.95,98,101.07,102.91,106.42,107.87,112.41,114.82,118.71,121.76,127.6,126.9,131.29,132.91,137.33,138.91,140.12,140.91,144.24,145,150.36,151.96,157.25,158.93,162.5,164.93,167.26,168.93,173.05,174.97,178.49,180.95,183.84,186.21,190.23,192.22,195.08,196.97,200.59,204.38,207.2,208.98,209,210,222,223,226,227,232.04,231.04,238.03,237,244,243,247,247,251,252,257,258,259,266,267,268,269,270,269,278,281,282,285,286,289,290,293,294,294]);function Me(e){return je[e-1]*16605390666e-37}const Ne=Object.freeze({0:2,1:6,2:10,3:14}),Pe=[`s`,`p`,`d`,`f`];function Fe(e){return Ae[e-1]??null}function Ie(e){let t=Ae.indexOf(e);return t>=0?t+1:null}function Le(){let e=[];for(let t=1;t<=8;t+=1)for(let n=0;n<t&&n<=3;n+=1)e.push({n:t,l:n});return e.sort((e,t)=>e.n+e.l-(t.n+t.l)||e.n-t.n),e}const Re=Le(),ze={24:{"3,2":5,"4,0":1},29:{"3,2":10,"4,0":1},41:{"4,2":4,"5,0":1},42:{"4,2":5,"5,0":1},44:{"4,2":7,"5,0":1},45:{"4,2":8,"5,0":1},46:{"4,2":10,"5,0":0},47:{"4,2":10,"5,0":1},57:{"4,3":0,"5,2":1,"6,0":2},58:{"4,3":1,"5,2":1,"6,0":2},64:{"4,3":7,"5,2":1,"6,0":2},78:{"4,3":14,"5,2":9,"6,0":1},79:{"4,3":14,"5,2":10,"6,0":1},89:{"5,3":0,"6,2":1,"7,0":2},90:{"5,3":0,"6,2":2,"7,0":2},91:{"5,3":2,"6,2":1,"7,0":2},92:{"5,3":3,"6,2":1,"7,0":2},93:{"5,3":4,"6,2":1,"7,0":2},96:{"5,3":7,"6,2":1,"7,0":2}};function Be(e,{applyAnomalies:t=!0}={}){if(!Number.isInteger(e)||e<1||e>118)throw RangeError(`Z out of range: ${e}`);let n=new Map,r=e;for(let{n:e,l:t}of Re){if(r<=0)break;let i=Math.min(Ne[t],r);n.set(`${e},${t}`,i),r-=i}if(t&&ze[e])for(let[t,r]of Object.entries(ze[e]))r===0?n.delete(t):n.set(t,r);let i=[];for(let[e,t]of n){if(t<=0)continue;let[n,r]=e.split(`,`).map(Number);i.push({n,l:r,occupancy:t})}return i.sort((e,t)=>e.n-t.n||e.l-t.l),i}function Ve(e,t){let n=Be(e,t),r=new Map(Re.map((e,t)=>[`${e.n},${e.l}`,t]));return[...n].sort((e,t)=>(r.get(`${e.n},${e.l}`)??99)-(r.get(`${t.n},${t.l}`)??99)).map(e=>`${e.n}${Pe[e.l]}${e.occupancy}`).join(` `)}function He(e,t){return Be(e,t).map(({n:e,l:t,occupancy:n})=>{let r=2*t+1,i=Math.min(n,r);return{n:e,l:t,occUp:i,occDown:n-i}})}function Ue(e,t){return He(e,t).reduce((e,t)=>e+(t.occUp-t.occDown),0)}function We(e,t){let n=Be(e,t),r=n.reduce((e,t)=>Math.max(e,t.n),0);return n.filter(e=>e.n===r&&(e.l===0||e.l===1)).reduce((e,t)=>e+t.occupancy,0)}function Ge(e){let t=Be(e),n=t.reduce((e,t)=>Math.max(e,t.n),1);if(n===1)return e===1?2.2:3.2;let r=0,i=0,a=0;for(let e of t)e.n===n&&(e.l===0||e.l===1)?r+=e.occupancy:e.n===n-1?i+=e.occupancy:a+=e.occupancy;let o=.35*Math.max(0,r-1)+.85*i+1*a,s=Math.max(1,e-o),c=n<=3?n:3.4+.3*(n-3),l=Math.max(.55,Math.min(2.6,.385*c*c/s**.68)),u=.359*(s/(l*l))+.744;return u<=3?Math.max(.7,u):3+1.05*Math.tanh((u-3)/2.2)}const Ke=8.314462618,qe=Object.freeze([{species:`N2`,moleFraction:.7808,molarMassKgPerMol:.0280134,degreesOfFreedom:5},{species:`O2`,moleFraction:.2095,molarMassKgPerMol:.0319988,degreesOfFreedom:5},{species:`Ar`,moleFraction:.0093,molarMassKgPerMol:.039948,degreesOfFreedom:3},{species:`CO2`,moleFraction:4e-4,molarMassKgPerMol:.0440095,degreesOfFreedom:5}]);function Je(e=qe){let t=0,n=0;for(let r of e)t+=r.moleFraction*r.molarMassKgPerMol,n+=r.moleFraction*(r.degreesOfFreedom/2)*Ke;let r=n+Ke;return{derivation:`equipartition-ideal-gas`,molarMassKgPerMol:t,cvJPerKgK:n/t,cpJPerKgK:r/t,gamma:r/n}}function Ye({soundSpeedMPerS:e,numberDensityPerM3:t}){return 1054571817e-43*e/1380649e-29*Math.cbrt(6*Math.PI*Math.PI*t)}function Xe({densityKgPerM3:e,molarMassKgPerMol:t,atomsPerFormula:n=1}){return e/t*602214076e15*n}function Ze(e){if(e<=0)return 1;let t=0;for(let n=1;n<=256;n+=1){let r=e*(n-.5)/256,i=Math.exp(r);t+=r**4*i/(i-1)**2}return t*=e/256,3/e**3*t}function Qe(e,{debyeTemperatureK:t,molarMassKgPerMol:n,atomsPerFormula:r=1}){return 3*Ke*r/n*Ze(t/e)}function $e(e){if(e<=0)return 0;let t=0;for(let n=1;n<=256;n+=1){let r=e*(n-.5)/256;t+=r**3/(Math.exp(r)-1)}return e/256*t}function et(e,{debyeTemperatureK:t,molarMassKgPerMol:n,atomsPerFormula:r=1}){if(e<=0)return 0;let i=t/e;return 9*(Ke*r/n)*e*(1/i**3)*$e(i)}const tt=43597447222071e-31,nt=529177210903e-22,rt=(9*Math.PI/4)**(1/3),it=(Math.log(2)-1)/(2*Math.PI*Math.PI),at=20.4562557,ot=(Math.log(2)-1)/(4*Math.PI*Math.PI),st=27.4203609;function ct(e){return(3/(4*Math.PI*e))**(1/3)}function lt(e){return 3/(4*Math.PI*e**3)}function ut(e){let t=rt/e;return .3*t*t}function dt(e){return-(3/(4*Math.PI))*(rt/e)}function ft(e){return it*Math.log(1+at/e+at/(e*e))}function pt(e){return ot*Math.log(1+st/e+st/(e*e))}function mt(e){return((1+e)**(4/3)+(1-e)**(4/3)-2)/(2**(4/3)-2)}function ht(e,t){return dt(e)*.5*((1+t)**(4/3)+(1-t)**(4/3))}function gt(e,t){let n=ft(e);return n+(pt(e)-n)*mt(t)}function _t(e,t){return ht(e,t)+gt(e,t)}function vt(e){return ut(e)+dt(e)+ft(e)}const yt=.0072973525693;function bt(e){if(e<=1e-12)return 0;let t=ct(e);return e*(vt(t)-xt(t))}function xt(e){let t=(9*Math.PI/4)**(1/3)/e;return .3*t*t}function St(e){if(e<=1e-12)return 0;let t=e*1e-4+1e-15;return(bt(e+t)-bt(e-t))/(2*t)}const Ct=.804,wt=(1-Math.LN2)/(Math.PI*Math.PI),Tt=.06672455060314922;function Et(e,t){if(!(e>1e-14))return 0;let n=Math.max(0,Math.abs(t)),r=ct(e),i=Math.cbrt(3*Math.PI*Math.PI*e),a=n/(2*i*e),o=a*a,s=-.75*Math.cbrt(3/Math.PI)*Math.cbrt(e),c=s*(1.804-Ct/(1+.2195149727645171/Ct*o)),l=vt(r)-xt(r)-s,u=n/(2*Math.sqrt(4*i/Math.PI)*e),d=u*u,f=Math.min(500,-l/wt),p=Math.exp(f)-1,m=0;if(p>1e-30&&d>0){let e=Tt/wt/p*d,t=(1+e)/(1+e+e*e);m=wt*Math.log(1+Tt/wt*d*t)}return e*(c+l+m)}function Dt(e,t,n){let r=t.length,{fp:i}=Rt(e,t,n),a=new Float64Array(r),o=new Float64Array(r),s=new Float64Array(r);for(let n=0;n<r;n+=1){let r=e[n],c=i[n],l=Math.abs(c);if(r<=1e-13)continue;a[n]=Et(r,l);let u=r*1e-4+1e-15;o[n]=(Et(r+u,l)-Et(Math.max(1e-16,r-u),l))/(2*u);let d=l*1e-4+1e-12,f=(Et(r,l+d)-Et(r,Math.max(0,l-d)))/(2*d),p=c>=0?1:-1;s[n]=t[n]*t[n]*f*p}let{fp:c}=Rt(s,t,n),l=new Float64Array(r);for(let n=0;n<r;n+=1){if(e[n]<=1e-13)continue;let r=o[n]-c[n]/(t[n]*t[n]);l[n]=Number.isFinite(r)?r:St(e[n])}return{vXC:l,fxc:a}}function Ot(e,t,n){let r=e.length,i=new Float64Array(r),a=new Float64Array(r);i[0]=t[0]/e[0],a[0]=n[0]/e[0];for(let o=1;o<r;o+=1){let s=e[o]-t[o-1]*i[o-1];i[o]=(o<r-1?t[o]:0)/s,a[o]=(n[o]-t[o-1]*a[o-1])/s}let o=new Float64Array(r);o[r-1]=a[r-1];for(let e=r-2;e>=0;--e)o[e]=a[e]-i[e]*o[e+1];return o}function kt(e,t,n){let r=e.length,i=0,a=e[0]-n;a<0&&(i+=1);for(let o=1;o<r;o+=1)Math.abs(a)<1e-300&&(a=-1e-300),a=e[o]-n-t[o-1]*t[o-1]/a,a<0&&(i+=1);return i}function At(e,t){let n=e.length,r=1/0,i=-1/0;for(let a=0;a<n;a+=1){let o=Math.abs(a>0?t[a-1]:0)+Math.abs(a<n-1?t[a]:0);r=Math.min(r,e[a]-o),i=Math.max(i,e[a]+o)}return{lo:r,hi:i}}function jt(e){return Math.min(160,Math.max(48,Math.ceil(Math.log2(Math.max(e,1e-300)/1e-13))))}function Mt(e,t,n,r,{lowerVecs:i=null,bounds:a=null,bracketHint:o=null}={}){let s=e.length,c,l;if(o&&kt(e,t,o[0])<n&&kt(e,t,o[1])>=n)[c,l]=o;else{let{lo:n,hi:r}=a??At(e,t);c=n,l=r}let u=jt(l-c);for(let r=0;r<u;r+=1){let r=.5*(c+l);kt(e,t,r)>=n?l=r:c=r}let d=.5*(c+l),f=d-1e-7*(Math.abs(d)+1),p=new Float64Array(s);for(let t=0;t<s;t+=1)p[t]=e[t]-f;let m=new Float64Array(s);for(let e=0;e<s;e+=1)m[e]=Math.sin(n*Math.PI*(e+1)/(s+1));for(let e=0;e<12;e+=1){let e=Ot(p,t,m);if(i)for(let t of i){let n=0;for(let i=0;i<s;i+=1)n+=e[i]*t[i]*r;for(let r=0;r<s;r+=1)e[r]-=n*t[r]}let n=0;for(let t=0;t<s;t+=1)n+=e[t]*e[t]*r;n=Math.sqrt(n);for(let t=0;t<s;t+=1)m[t]=e[t]/n}if(m[1]<0)for(let e=0;e<s;e+=1)m[e]=-m[e];return{energyHa:d,u:m}}function Nt(e,t,n,r){let i=At(e,t),a=[],o=[];for(let s=1;s<=n;s+=1){let n=Mt(e,t,s,r,{lowerVecs:o,bounds:i});a.push(n),o.push(n.u)}return a}Object.freeze({H:{Z:1,config:[{n:1,l:0,occupancy:1}]},He:{Z:2,config:[{n:1,l:0,occupancy:2}]},Be:{Z:4,config:[{n:1,l:0,occupancy:2},{n:2,l:0,occupancy:2}]},Ne:{Z:10,config:[{n:1,l:0,occupancy:2},{n:2,l:0,occupancy:2},{n:2,l:1,occupancy:6}]},Ar:{Z:18,config:[{n:1,l:0,occupancy:2},{n:2,l:0,occupancy:2},{n:2,l:1,occupancy:6},{n:3,l:0,occupancy:2},{n:3,l:1,occupancy:6}]},Fe:{Z:26,config:[{n:1,l:0,occupancy:2},{n:2,l:0,occupancy:2},{n:2,l:1,occupancy:6},{n:3,l:0,occupancy:2},{n:3,l:1,occupancy:6},{n:4,l:0,occupancy:2},{n:3,l:2,occupancy:6}]}});function Pt(e,t,n){let r=t.length,i=new Float64Array(r),a=new Float64Array(r);i[0]=e[0]*t[0]*t[0]*t[0]/3;for(let a=1;a<r;a+=1){let r=e[a-1]*t[a-1]*t[a-1]*t[a-1],o=e[a]*t[a]*t[a]*t[a];i[a]=i[a-1]+.5*(r+o)*n}a[r-1]=0;for(let i=r-2;i>=0;--i){let r=e[i]*t[i]*t[i],o=e[i+1]*t[i+1]*t[i+1];a[i]=a[i+1]+.5*(r+o)*n}let o=new Float64Array(r);for(let e=0;e<r;e+=1)o[e]=4*Math.PI*(i[e]/t[e]+a[e]);return o}function Ft(e,t,n,r,i){let a=t.length,o=1/(n*n),s=new Float64Array(a),c=new Float64Array(a);for(let n=0;n<a;n+=1)s[n]=(o+.5*(r+.5)*(r+.5))/(t[n]*t[n])+e[n],n<a-1&&(c[n]=-o/(2*t[n]*t[n+1]));let l=Nt(s,c,i,n);for(let e of l){let r=new Float64Array(a);for(let n=0;n<a;n+=1)r[n]=e.u[n]/Math.sqrt(2*t[n]);let i=0;for(let e=0;e<a;e+=1)i+=r[e]*r[e]*t[e]*n;i=Math.sqrt(i);for(let e=0;e<a;e+=1)r[e]/=i;e.u=r}return l}function It({u:e,energyHa:t,vFull:n,r,dx:i,l:a,atomicNumberZ:o}){let s=yt*yt,c=0;for(let a=0;a<r.length;a+=1){let o=t-n[a];c+=o*o*e[a]*e[a]*r[a]*i}let l=0;if(a===0){let t=e[0]/r[0];l=s/8*o*t*t}return-.5*s*c+l}function Lt({u:e,energyHa:t,vElec:n,r,dx:i,l:a,atomicNumberZ:o}){if(!(a>=1))return Object.freeze({xiHa:0,splittingHa:0,shiftJMinusHa:0,shiftJPlusHa:0,energyJMinusHa:t,energyJPlusHa:t});let s=yt*yt*.5,{fp:c}=Rt(n,r,i),l=0;for(let a=0;a<r.length;a+=1){let u=r[a],d=-o/u+n[a],f=o/(u*u)+c[a],p=1+s*(t-d);l+=s*(f/(p*p))*e[a]*e[a]*i}let u=.5*a*l,d=-.5*(a+1)*l;return Object.freeze({xiHa:l,splittingHa:(a+.5)*l,shiftJMinusHa:d,shiftJPlusHa:u,energyJMinusHa:t+d,energyJPlusHa:t+u})}function Rt(e,t,n){let r=e.length,i=new Float64Array(r),a=new Float64Array(r);for(let o=1;o<r-1;o+=1){let r=(e[o+1]-e[o-1])/(2*n),s=(e[o+1]-2*e[o]+e[o-1])/(n*n);i[o]=r/t[o],a[o]=(s-r)/(t[o]*t[o])}return i[0]=i[1],i[r-1]=i[r-2],a[0]=a[1],a[r-1]=a[r-2],{fp:i,fpp:a}}function zt(e,t,n,r,i,a,o,s=0,c={}){let l=t.length,u=1/(n*n),d=new Float64Array(l);for(let n=0;n<l;n+=1)d[n]=-a/t[n]+e[n];let{fp:f,fpp:p}=Rt(c?.vSmoothDeriv||e,t,n),m=new Float64Array(l),h=new Float64Array(l);for(let e=0;e<l;e+=1)m[e]=a/(t[e]*t[e])+f[e],h[e]=-2*a/(t[e]*t[e]*t[e])+p[e];let g=new Float64Array(l),_=new Float64Array(l),v=new Float64Array(l),y=[];for(let e=s;e<i;e+=1){let i=o?.[e]??-a*a/(2*(e+r+1)*(e+r+1)),s=null;for(let a=0;a<40;a+=1){for(let e=0;e<l;e+=1)g[e]=Math.max(1e-4,1+26625677260334657e-21*(i-d[e]));for(let e=0;e<l;e+=1){let n=-26625677260334657e-21*m[e]/g[e],i=2*g[e]*d[e]-n/t[e]+.75*n*n-.5*(-26625677260334657e-21*h[e])/g[e];_[e]=(2*u+(r+.5)*(r+.5)+t[e]*t[e]*i)/(2*g[e]*t[e]*t[e]),e<l-1&&(v[e]=-u/(2*t[e]*t[e+1]*Math.sqrt(g[e]*g[e+1])))}let o=Math.max(2,.05*Math.abs(i)),c=Mt(_,v,e+1,n,{bracketHint:[i-o,i+o]}),f=c.energyHa;if(s=c.u,Math.abs(f-i)<1e-9&&a>1){i=f;break}i=f}let c=new Float64Array(l);for(let e=0;e<l;e+=1)c[e]=s[e]/Math.sqrt(2*t[e]);let f=0;for(let e=0;e<l;e+=1)f+=c[e]*c[e]*t[e]*n;f=Math.sqrt(f);for(let e=0;e<l;e+=1)c[e]/=f;y.push({energyHa:i,u:c})}return y}function Bt({atomicNumberZ:e,configuration:t,gridPointsN:n=1400,rMinBohr:r=1e-5,rMaxBohr:i=40,mixing:a=.2,maxScf:o=500,tol:s=1e-7,functional:c=`lda`,relativistic:l=!1,spinOrbit:u=!1,returnRadialDensity:d=!1,returnOrbitalWavefunctions:f=!1}){let p=String(c||`lda`).toLowerCase()===`pbe`,m=Math.log(r),h=(Math.log(i)-m)/(n-1),g=new Float64Array(n);for(let e=0;e<n;e+=1)g[e]=Math.exp(m+e*h);let _=new Map,v=new Map;for(let e of t){let t=e.n-e.l;_.set(e.l,Math.max(_.get(e.l)||0,t)),e.occupancy>0&&v.set(e.l,Math.max(v.get(e.l)||0,t))}let y=new Float64Array(n);for(let t=0;t<n;t+=1)y[t]=e*(e**3/Math.PI)*Math.exp(-2*e*g[t]);let b=new Map,x=new Float64Array(n),S=new Float64Array(n),C=null,w=new Float64Array(n);for(let r=0;r<o;r+=1){if(x=Pt(y,g,h),p){let t=Dt(y,g,h);S=t.vXC,C=t.fxc;for(let t=0;t<n;t+=1)w[t]=-e/g[t]+x[t]+S[t]}else for(let t=0;t<n;t+=1)S[t]=St(y[t]),w[t]=-e/g[t]+x[t]+S[t];b=new Map;for(let[e,t]of v)b.set(e,Ft(w,g,h,e,t));let i=new Float64Array(n);for(let e of t){if(!(e.occupancy>0))continue;let t=b.get(e.l)[e.n-e.l-1];for(let r=0;r<n;r+=1)i[r]+=e.occupancy*t.u[r]*t.u[r]/(4*Math.PI*g[r]*g[r])}let o=0;for(let e=0;e<n;e+=1)o+=Math.abs(i[e]-y[e])*4*Math.PI*g[e]*g[e]*g[e]*h,y[e]=(1-a)*y[e]+a*i[e];if(o<s&&r>8)break}for(let[e,t]of _)t>(v.get(e)||0)&&b.set(e,Ft(w,g,h,e,t));let T=new Float64Array(n);for(let e=0;e<n;e+=1)T[e]=x[e]+S[e];let E=0,D=0,O=0,k=[];for(let n of t){let t=b.get(n.l)[n.n-n.l-1];E+=n.occupancy*t.energyHa,D+=n.occupancy;let r={n:n.n,l:n.l,occupancy:n.occupancy,energyHa:t.energyHa};if(l&&(r.relativisticShiftHa=It({u:t.u,energyHa:t.energyHa,vFull:w,r:g,dx:h,l:n.l,atomicNumberZ:e}),O+=n.occupancy*r.relativisticShiftHa),u&&n.l>=1){let i=Lt({u:t.u,energyHa:t.energyHa,vElec:T,r:g,dx:h,l:n.l,atomicNumberZ:e});r.spinOrbitXiHa=i.xiHa,r.spinOrbitSplittingHa=i.splittingHa,r.energyJMinusHa=i.energyJMinusHa,r.energyJPlusHa=i.energyJPlusHa}k.push(r)}let A=0,j=0,M=0;for(let e=0;e<n;e+=1){let t=4*Math.PI*g[e]*g[e]*g[e]*h;A+=y[e]*t,j+=.5*y[e]*x[e]*t;let n=p?C[e]:bt(y[e]);M+=(n-S[e]*y[e])*t}let N=d||f,P=f?t.map(e=>{let t=b.get(e.l)[e.n-e.l-1];return{n:e.n,l:e.l,occupancy:e.occupancy,energyHa:t.energyHa,u:Array.from(t.u)}}):null,F=E-j+M;return{totalEnergyHa:F,functional:p?`pbe`:`lda`,orbitals:k,electronCount:D,integratedElectrons:A,atomicNumberZ:e,...N?{radialGrid:{r:Array.from(g),rho:Array.from(y),dx:h,...P?{orbitalWavefunctions:P}:{}}}:{},...l?{relativisticCorrectionHa:O,totalEnergyRelHa:F+O}:{}}}function Vt(e,t){let n=e+t;return n<=1e-12?0:n*_t(ct(n),Math.max(-1,Math.min(1,(e-t)/n)))}function Ht(e,t){let n=e*1e-4+1e-15,r=t*1e-4+1e-15;return{vUp:(Vt(e+n,t)-Vt(e-n,t))/(2*n),vDown:(Vt(e,t+r)-Vt(e,t-r))/(2*r)}}function Ut(e,t,n,r,i){let a=new Float64Array(i),o=new Float64Array(i);for(let s of e){let e=s.n-s.l-1;if(s.occUp>0){let n=t.get(s.l)[e].u;for(let e=0;e<i;e+=1)a[e]+=s.occUp*n[e]*n[e]/(4*Math.PI*r[e]*r[e])}if(s.occDown>0){let t=n.get(s.l)[e].u;for(let e=0;e<i;e+=1)o[e]+=s.occDown*t[e]*t[e]/(4*Math.PI*r[e]*r[e])}}return{rhoUp:a,rhoDown:o}}function Wt({atomicNumberZ:e,spinConfiguration:t,gridPointsN:n=1400,rMinBohr:r=1e-5,rMaxBohr:i=40,mixing:a=.2,maxScf:o=600,tol:s=1e-7,relativistic:c=!1}){let l=Math.log(r),u=(Math.log(i)-l)/(n-1),d=new Float64Array(n);for(let e=0;e<n;e+=1)d[e]=Math.exp(l+e*u);let f=new Map,p=new Map,m=0,h=0;for(let e of t)e.occUp>0&&f.set(e.l,Math.max(f.get(e.l)||0,e.n-e.l)),e.occDown>0&&p.set(e.l,Math.max(p.get(e.l)||0,e.n-e.l)),m+=e.occUp,h+=e.occDown;let g=m+h,_=new Float64Array(n),v=new Float64Array(n);for(let t=0;t<n;t+=1){let n=e*(e**3/Math.PI)*Math.exp(-2*e*d[t]);_[t]=m/g*n,v[t]=h/g*n}let y=new Map,b=new Map,x=new Float64Array(n),S=new Float64Array(n),C=new Float64Array(n),w=new Float64Array(n),T=new Float64Array(n);for(let r=0;r<o;r+=1){let i=new Float64Array(n);for(let e=0;e<n;e+=1)i[e]=_[e]+v[e];x=Pt(i,d,u);for(let t=0;t<n;t+=1){let{vUp:n,vDown:r}=Ht(_[t],v[t]);S[t]=n,C[t]=r,w[t]=-e/d[t]+x[t]+n,T[t]=-e/d[t]+x[t]+r}y=new Map,b=new Map;for(let[e,t]of f)y.set(e,Ft(w,d,u,e,t));for(let[e,t]of p)b.set(e,Ft(T,d,u,e,t));let{rhoUp:o,rhoDown:c}=Ut(t,y,b,d,n),l=0;for(let e=0;e<n;e+=1)l+=(Math.abs(o[e]-_[e])+Math.abs(c[e]-v[e]))*4*Math.PI*d[e]*d[e]*d[e]*u,_[e]=(1-a)*_[e]+a*o[e],v[e]=(1-a)*v[e]+a*c[e];if(l<s&&r>8)break}let E=0,D=0,O=[];for(let n of t){let t=n.n-n.l-1,r={n:n.n,l:n.l,occUp:n.occUp,occDown:n.occDown};if(n.occUp>0){let i=y.get(n.l)[t];r.energyUpHa=i.energyHa,E+=n.occUp*i.energyHa,c&&(D+=n.occUp*It({u:i.u,energyHa:i.energyHa,vFull:w,r:d,dx:u,l:n.l,atomicNumberZ:e}))}if(n.occDown>0){let i=b.get(n.l)[t];r.energyDownHa=i.energyHa,E+=n.occDown*i.energyHa,c&&(D+=n.occDown*It({u:i.u,energyHa:i.energyHa,vFull:T,r:d,dx:u,l:n.l,atomicNumberZ:e}))}O.push(r)}let k=0,A=0,j=0,M=0;for(let e=0;e<n;e+=1){let t=4*Math.PI*d[e]*d[e]*d[e]*u,n=_[e]+v[e];k+=n*t,A+=(_[e]-v[e])*t,j+=.5*n*x[e]*t,M+=(Vt(_[e],v[e])-S[e]*_[e]-C[e]*v[e])*t}let N=E-j+M;return{totalEnergyHa:N,spinMoment:A,orbitals:O,electronCount:g,integratedElectrons:k,atomicNumberZ:e,...c?{relativisticCorrectionHa:D,totalEnergyRelHa:N+D}:{}}}function Gt({atomicNumberZ:e,configuration:t,gridPointsN:n=1400,rMinBohr:r=1e-6,rMaxBohr:i=40,mixing:a=.2,maxScf:o=500,tol:s=1e-7,functional:c=`lda`,spinOrbit:l=!1,returnRadialDensity:u=!1,returnOrbitalWavefunctions:d=!1}){let f=String(c||`lda`).toLowerCase()===`pbe`,p=Math.log(r),m=(Math.log(i)-p)/(n-1),h=new Float64Array(n);for(let e=0;e<n;e+=1)h[e]=Math.exp(p+e*m);let g=new Map,_=new Map;for(let e of t){let t=e.n-e.l;g.set(e.l,Math.max(g.get(e.l)||0,t)),e.occupancy>0&&_.set(e.l,Math.max(_.get(e.l)||0,t))}let v=new Float64Array(n);for(let t=0;t<n;t+=1)v[t]=e*(e**3/Math.PI)*Math.exp(-2*e*h[t]);let y=new Map,b=new Map,x=new Float64Array(n),S=new Float64Array(n),C=null,w=new Float64Array(n);for(let r=0;r<o;r+=1){if(x=Pt(v,h,m),f){let e=Dt(v,h,m);S=e.vXC,C=e.fxc;for(let e=0;e<n;e+=1)w[e]=x[e]+S[e]}else for(let e=0;e<n;e+=1)S[e]=St(v[e]),w[e]=x[e]+S[e];y=new Map;for(let[t,n]of _){let r=zt(w,h,m,t,n,e,b.get(t),0,{vSmoothDeriv:x});b.set(t,r.map(e=>e.energyHa)),y.set(t,r)}let i=new Float64Array(n);for(let e of t){if(!(e.occupancy>0))continue;let t=y.get(e.l)[e.n-e.l-1];for(let r=0;r<n;r+=1)i[r]+=e.occupancy*t.u[r]*t.u[r]/(4*Math.PI*h[r]*h[r])}let o=0;for(let e=0;e<n;e+=1)o+=Math.abs(i[e]-v[e])*4*Math.PI*h[e]*h[e]*h[e]*m,v[e]=(1-a)*v[e]+a*i[e];if(o<s&&r>8)break}for(let[t,n]of g){let r=_.get(t)||0;if(n>r){let i=y.get(t)||[],a=zt(w,h,m,t,n,e,null,r,{vSmoothDeriv:x});y.set(t,[...i,...a])}}let T=0,E=0,D=[];for(let n of t){let t=y.get(n.l)[n.n-n.l-1];T+=n.occupancy*t.energyHa,E+=n.occupancy;let r={n:n.n,l:n.l,occupancy:n.occupancy,energyHa:t.energyHa};if(l&&n.l>=1){let i=Lt({u:t.u,energyHa:t.energyHa,vElec:w,r:h,dx:m,l:n.l,atomicNumberZ:e});r.spinOrbitXiHa=i.xiHa,r.spinOrbitSplittingHa=i.splittingHa,r.energyJMinusHa=i.energyJMinusHa,r.energyJPlusHa=i.energyJPlusHa}D.push(r)}let O=0,k=0,A=0;for(let e=0;e<n;e+=1){let t=4*Math.PI*h[e]*h[e]*h[e]*m;O+=v[e]*t,k+=.5*v[e]*x[e]*t;let n=f?C[e]:bt(v[e]);A+=(n-S[e]*v[e])*t}let j=u||d,M=d?t.map(e=>{let t=y.get(e.l)[e.n-e.l-1];return{n:e.n,l:e.l,occupancy:e.occupancy,energyHa:t.energyHa,u:Array.from(t.u)}}):null;return{totalEnergyHa:T-k+A,functional:f?`pbe`:`lda`,orbitals:D,electronCount:E,integratedElectrons:O,atomicNumberZ:e,...j?{radialGrid:{r:Array.from(h),rho:Array.from(v),dx:m,...M?{orbitalWavefunctions:M}:{}}}:{},relativisticMethod:l?`koelling-harmon+spin-orbit`:`koelling-harmon`}}function Kt(e,t={}){let n=t.gridPointsN??Math.round(1200+12*e),r=t.rMaxBohr??Math.max(20,60/Math.sqrt(e));if(t.spinPolarized){let i=t.spinConfiguration??He(e),a=Wt({atomicNumberZ:e,spinConfiguration:i,gridPointsN:n,rMaxBohr:r,...t});return{symbol:Fe(e),spinConfiguration:i,...a}}let i=t.configuration??Be(e);if(t.scalarRelativistic){let a=Gt({atomicNumberZ:e,configuration:i,gridPointsN:n,rMaxBohr:r,...t});return{symbol:Fe(e),configuration:i,...a}}let a=Bt({atomicNumberZ:e,configuration:i,gridPointsN:n,rMaxBohr:r,...t});return{symbol:Fe(e),configuration:i,...a}}function qt(e,t){let n=e.map(e=>e.slice()),r=Array.from({length:t},(e,n)=>Array.from({length:t},(e,t)=>+(n===t)));for(let e=0;e<100;e+=1){let e=0;for(let r=0;r<t;r+=1)for(let i=r+1;i<t;i+=1)e+=n[r][i]*n[r][i];if(e<1e-22)break;for(let e=0;e<t;e+=1)for(let i=e+1;i<t;i+=1){if(Math.abs(n[e][i])<1e-18)continue;let a=(n[i][i]-n[e][e])/(2*n[e][i]),o=Math.sign(a||1)/(Math.abs(a)+Math.sqrt(a*a+1)),s=1/Math.sqrt(o*o+1),c=o*s;for(let r=0;r<t;r+=1){let t=n[r][e],a=n[r][i];n[r][e]=s*t-c*a,n[r][i]=c*t+s*a}for(let r=0;r<t;r+=1){let t=n[e][r],a=n[i][r];n[e][r]=s*t-c*a,n[i][r]=c*t+s*a}for(let n=0;n<t;n+=1){let t=r[n][e],a=r[n][i];r[n][e]=s*t-c*a,r[n][i]=c*t+s*a}}}return{values:n.map((e,t)=>e[t]),vectors:r}}function Jt(e,t){let n=Array(e+1);if(t<1e-12){for(let t=0;t<=e;t+=1)n[t]=1/(2*t+1);return n}if(t>16){n[0]=.5*Math.sqrt(Math.PI/t);let r=Math.exp(-t);for(let i=1;i<=e;i+=1)n[i]=((2*i-1)*n[i-1]-r)/(2*t);return n}let r=1/(2*e+1),i=r;for(let n=1;n<300&&(r*=-t/n*(2*e+2*n-1)/(2*e+2*n+1),i+=r,!(Math.abs(r)<1e-17*Math.abs(i)));n+=1);n[e]=i;let a=Math.exp(-t);for(let r=e-1;r>=0;--r)n[r]=(2*t*n[r+1]+a)/(2*r+1);return n}function z(e,t,n,r,i,a){let o=i+a,s=i*a/o;return n<0||n>e+t?0:e===0&&t===0&&n===0?Math.exp(-s*r*r):t===0?1/(2*o)*z(e-1,t,n-1,r,i,a)-s*r/i*z(e-1,t,n,r,i,a)+(n+1)*z(e-1,t,n+1,r,i,a):1/(2*o)*z(e,t-1,n-1,r,i,a)+s*r/a*z(e,t-1,n,r,i,a)+(n+1)*z(e,t-1,n+1,r,i,a)}function Yt(e,t,n,r,i,a,o,s,c){return e===0&&t===0&&n===0?(-2*i)**r*c[r]:e>0?(e-1>0?(e-1)*Yt(e-2,t,n,r+1,i,a,o,s,c):0)+a*Yt(e-1,t,n,r+1,i,a,o,s,c):t>0?(t-1>0?(t-1)*Yt(e,t-2,n,r+1,i,a,o,s,c):0)+o*Yt(e,t-1,n,r+1,i,a,o,s,c):(n-1>0?(n-1)*Yt(e,t,n-2,r+1,i,a,o,s,c):0)+s*Yt(e,t,n-1,r+1,i,a,o,s,c)}const Xt=(e,t,n,r)=>[(e*t[0]+n*r[0])/(e+n),(e*t[1]+n*r[1])/(e+n),(e*t[2]+n*r[2])/(e+n)];function Zt(e,t,n,r,i,a){let o=e+r,s=z(t[0],i[0],0,n[0]-a[0],e,r),c=z(t[1],i[1],0,n[1]-a[1],e,r),l=z(t[2],i[2],0,n[2]-a[2],e,r);return s*c*l*(Math.PI/o)**1.5}function Qt(e,t,n,r,i,a){let[o,s,c]=i,l=r*(2*(o+s+c)+3)*Zt(e,t,n,r,i,a),u=-2*r*r*(Zt(e,t,n,r,[o+2,s,c],a)+Zt(e,t,n,r,[o,s+2,c],a)+Zt(e,t,n,r,[o,s,c+2],a)),d=-.5*(o*(o-1)*Zt(e,t,n,r,[o-2,s,c],a)+s*(s-1)*Zt(e,t,n,r,[o,s-2,c],a)+c*(c-1)*Zt(e,t,n,r,[o,s,c-2],a));return l+u+d}function $t(e,t,n,r,i,a,o){let s=e+r,c=Xt(e,n,r,a),l=c[0]-o[0],u=c[1]-o[1],d=c[2]-o[2],f=l*l+u*u+d*d,p=Jt(t[0]+t[1]+t[2]+i[0]+i[1]+i[2],s*f),m=0;for(let o=0;o<=t[0]+i[0];o+=1){let c=z(t[0],i[0],o,n[0]-a[0],e,r);for(let f=0;f<=t[1]+i[1];f+=1){let h=z(t[1],i[1],f,n[1]-a[1],e,r);for(let g=0;g<=t[2]+i[2];g+=1){let _=z(t[2],i[2],g,n[2]-a[2],e,r);m+=c*h*_*Yt(o,f,g,0,s,l,u,d,p)}}}return 2*Math.PI/s*m}function en(e,t,n,r,i,a,o,s,c,l,u,d){let f=e+r,p=o+l,m=Xt(e,n,r,a),h=Xt(o,c,l,d),g=f*p/(f+p),_=m[0]-h[0],v=m[1]-h[1],y=m[2]-h[2],b=_*_+v*v+y*y,x=t[0]+i[0],S=t[1]+i[1],C=t[2]+i[2],w=s[0]+u[0],T=s[1]+u[1],E=s[2]+u[2],D=x+S+C+w+T+E,O=Jt(D,g*b);if(D===0){let t=z(0,0,0,n[0]-a[0],e,r)*z(0,0,0,n[1]-a[1],e,r)*z(0,0,0,n[2]-a[2],e,r);return t===0?0:t*(z(0,0,0,c[0]-d[0],o,l)*z(0,0,0,c[1]-d[1],o,l)*z(0,0,0,c[2]-d[2],o,l))*O[0]*2*Math.PI**2.5/(f*p*Math.sqrt(f+p))}let k=n[0]-a[0],A=n[1]-a[1],j=n[2]-a[2],M=c[0]-d[0],N=c[1]-d[1],P=c[2]-d[2],F=new Float64Array(x+1),I=new Float64Array(S+1),L=new Float64Array(C+1),ee=new Float64Array(w+1),te=new Float64Array(T+1),ne=new Float64Array(E+1);for(let n=0;n<=x;n+=1)F[n]=z(t[0],i[0],n,k,e,r);for(let n=0;n<=S;n+=1)I[n]=z(t[1],i[1],n,A,e,r);for(let n=0;n<=C;n+=1)L[n]=z(t[2],i[2],n,j,e,r);for(let e=0;e<=w;e+=1)ee[e]=z(s[0],u[0],e,M,o,l);for(let e=0;e<=T;e+=1)te[e]=z(s[1],u[1],e,N,o,l);for(let e=0;e<=E;e+=1)ne[e]=z(s[2],u[2],e,P,o,l);let re=0;for(let e=0;e<=x;e+=1){let t=F[e];if(t!==0)for(let n=0;n<=S;n+=1){let r=t*I[n];if(r!==0)for(let t=0;t<=C;t+=1){let i=r*L[t];if(i!==0)for(let r=0;r<=w;r+=1){let a=ee[r];if(a!==0)for(let o=0;o<=T;o+=1){let s=a*te[o];if(s!==0)for(let a=0;a<=E;a+=1){let c=ne[a];if(c===0)continue;let l=(r+o+a)%2==0?1:-1;re+=i*s*c*l*Yt(e+r,n+o,t+a,0,g,_,v,y,O)}}}}}}return re*2*Math.PI**2.5/(f*p*Math.sqrt(f+p))}function tn(e){if(e<=0)return 1;let t=1;for(let n=e;n>0;n-=2)t*=n;return t}function nn(e,t){let[n,r,i]=t;return Math.sqrt((2*e/Math.PI)**1.5*(4*e)**(n+r+i)/(tn(2*n-1)*tn(2*r-1)*tn(2*i-1)))}function rn(e,t,n,r){let i=[e[0],e[1],e[2]],a=[t[0],t[1],t[2]],o=Array.from(n),s=o.map((e,t)=>r[t]*nn(e,a)),c=0;for(let e=0;e<o.length;e+=1)for(let t=0;t<o.length;t+=1)c+=s[e]*s[t]*Zt(o[e],a,i,o[t],a,i);let l=1/Math.sqrt(c);return{center:i,lmn:a,exps:o,coeffs:s.map(e=>e*l)}}function an(e,t,n){let r=0;for(let i=0;i<e.exps.length;i+=1)for(let a=0;a<t.exps.length;a+=1)r+=e.coeffs[i]*t.coeffs[a]*n(e.exps[i],e.lmn,e.center,t.exps[a],t.lmn,t.center);return r}const B=[.15432897,.53532814,.44463454],V=[-.09996723,.39951283,.70011547],H=[.15591627,.60768372,.39195739],on=[-.219620369,.2255954336,.900398426],sn=[.0105876043,.5951670053,.462001012],cn={1:[{l:`s`,exps:[3.42525091,.62391373,.1688554],sCoef:B}],2:[{l:`s`,exps:[6.36242139,1.158923,.31364979],sCoef:B}],3:[{l:`s`,exps:[16.11957475,2.936200663,.794650487],sCoef:B},{l:`sp`,exps:[.6362897469,.1478600533,.0480886784],sCoef:V,pCoef:H}],4:[{l:`s`,exps:[30.16787069,5.495115306,1.487192653],sCoef:B},{l:`sp`,exps:[1.31483311,.3055389383,.0993707456],sCoef:V,pCoef:H}],5:[{l:`s`,exps:[48.79111318,8.887362172,2.40526704],sCoef:B},{l:`sp`,exps:[2.236956142,.5198204999,.16906176],sCoef:V,pCoef:H}],6:[{l:`s`,exps:[71.616837,13.045096,3.5305122],sCoef:B},{l:`sp`,exps:[2.9412494,.6834831,.2222899],sCoef:V,pCoef:H}],7:[{l:`s`,exps:[99.106169,18.052312,4.8856602],sCoef:B},{l:`sp`,exps:[3.7804559,.8784966,.2857144],sCoef:V,pCoef:H}],8:[{l:`s`,exps:[130.70932,23.808861,6.4436083],sCoef:B},{l:`sp`,exps:[5.0331513,1.1695961,.380389],sCoef:V,pCoef:H}],9:[{l:`s`,exps:[166.679134,30.36081233,8.216820672],sCoef:B},{l:`sp`,exps:[6.464803249,1.502281245,.4885884864],sCoef:V,pCoef:H}],10:[{l:`s`,exps:[207.015607,37.70815124,10.20529731],sCoef:B},{l:`sp`,exps:[8.24631512,1.916266291,.6232292721],sCoef:V,pCoef:H}],11:[{l:`s`,exps:[250.77243,45.67851117,12.36238776],sCoef:B},{l:`sp`,exps:[12.04019274,2.797881859,.909958017],sCoef:V,pCoef:H},{l:`sp`,exps:[1.478740622,.4125648801,.1614750979],sCoef:on,pCoef:sn}],12:[{l:`s`,exps:[299.2374137,54.50646845,14.75157752],sCoef:B},{l:`sp`,exps:[15.12182352,3.513986579,1.142857498],sCoef:V,pCoef:H},{l:`sp`,exps:[1.395448293,.3893265318,.1523797659],sCoef:on,pCoef:sn}],13:[{l:`s`,exps:[351.4214767,64.01186067,17.32410761],sCoef:B},{l:`sp`,exps:[18.89939621,4.391813233,1.42835397],sCoef:V,pCoef:H},{l:`sp`,exps:[1.395448293,.3893265318,.1523797659],sCoef:on,pCoef:sn}],14:[{l:`s`,exps:[407.7975514,74.28083305,20.10329229],sCoef:B},{l:`sp`,exps:[23.19365606,5.389706871,1.752899952],sCoef:V,pCoef:H},{l:`sp`,exps:[1.478740622,.4125648801,.1614750979],sCoef:on,pCoef:sn}],15:[{l:`s`,exps:[468.3656378,85.31338559,23.08913156],sCoef:B},{l:`sp`,exps:[28.03263958,6.514182577,2.118614352],sCoef:V,pCoef:H},{l:`sp`,exps:[1.743103231,.4863213771,.1903428909],sCoef:on,pCoef:sn}],16:[{l:`s`,exps:[533.1257359,97.1095183,26.28162542],sCoef:B},{l:`sp`,exps:[33.32975173,7.745117521,2.518952599],sCoef:V,pCoef:H},{l:`sp`,exps:[2.029194274,.5661400518,.2215833792],sCoef:on,pCoef:sn}],17:[{l:`s`,exps:[601.3456136,109.5358542,29.64467686],sCoef:B},{l:`sp`,exps:[38.96041889,9.053563477,2.944499834],sCoef:V,pCoef:H},{l:`sp`,exps:[2.129386495,.5940934274,.232524141],sCoef:on,pCoef:sn}],18:[{l:`s`,exps:[674.4465184,122.8512753,33.24834945],sCoef:B},{l:`sp`,exps:[45.16424392,10.495199,3.413364448],sCoef:V,pCoef:H},{l:`sp`,exps:[2.621366518,.731354605,.2862472356],sCoef:on,pCoef:sn}]},ln=[[1,0,0],[0,1,0],[0,0,1]],un=[[2,0,0],[0,2,0],[0,0,2],[1,1,0],[1,0,1],[0,1,1]],dn={1:[{l:`s`,exps:[18.731137,2.8253937,.6401217],sCoef:[.0334946,.23472695,.81375733]},{l:`s`,exps:[.1612778],sCoef:[1]}],2:[{l:`s`,exps:[38.421634,5.77803,1.241774],sCoef:[.023766,.154679,.46963]},{l:`s`,exps:[.297964],sCoef:[1]}],3:[{l:`s`,exps:[642.41892,96.798515,22.091121,6.2010703,1.9351177,.6367358],sCoef:[.0021426,.0162089,.0773156,.2457861,.470189,.3454708]},{l:`sp`,exps:[2.3249184,.63243035,.07905344],sCoef:[-.0350917,-.1912328,1.0839878],pCoef:[.0089415,.1410095,.9453637]},{l:`sp`,exps:[.028565],sCoef:[1],pCoef:[1]}],4:[{l:`s`,exps:[1264.5857,189.93682,43.159086,12.098664,3.8063231,1.2728901],sCoef:[.0019448,.0148351,.0720906,.2371542,.4691987,.3565202]},{l:`sp`,exps:[3.1964637,.7478133,.2199603],sCoef:[-.0569285,-.0218639,1.0493026],pCoef:[.0558511,.2615505,.793972]},{l:`sp`,exps:[.0823099],sCoef:[1],pCoef:[1]}],5:[{l:`s`,exps:[2068.872,310.629,70.6487,19.8766,6.29923,2.12904],sCoef:[.001906,.014536,.070698,.234532,.46831,.362709]},{l:`sp`,exps:[4.28561,.955726,.289674],sCoef:[-.112169,.072688,.996959],pCoef:[.068009,.305582,.745303]},{l:`sp`,exps:[.100511],sCoef:[1],pCoef:[1]}],6:[{l:`s`,exps:[3047.5249,457.36951,103.94869,29.210155,9.286663,3.163927],sCoef:[.0018347,.0140373,.0688426,.2321844,.4679413,.362312]},{l:`sp`,exps:[7.8682724,1.8812885,.5442493],sCoef:[-.1193324,-.1608542,1.1434564],pCoef:[.0689991,.316424,.7443083]},{l:`sp`,exps:[.1687144],sCoef:[1],pCoef:[1]}],7:[{l:`s`,exps:[4173.511,627.4579,142.9021,40.23433,12.82021,4.390437],sCoef:[.0018348,.013995,.068587,.232241,.46907,.360455]},{l:`sp`,exps:[11.62636,2.71628,.772218],sCoef:[-.114961,-.169117,1.145852],pCoef:[.06758,.323907,.740895]},{l:`sp`,exps:[.2120313],sCoef:[1],pCoef:[1]}],8:[{l:`s`,exps:[5484.6717,825.23495,188.04696,52.9645,16.89757,5.7996353],sCoef:[.0018311,.0139502,.0684451,.2327143,.4701929,.3585209]},{l:`sp`,exps:[15.539616,3.5999336,1.0137618],sCoef:[-.1107775,-.1480263,1.130767],pCoef:[.0708743,.3397528,.7271586]},{l:`sp`,exps:[.2700058],sCoef:[1],pCoef:[1]}],9:[{l:`s`,exps:[7001.713,1051.366,239.2857,67.39745,21.51996,7.403101],sCoef:[.0018196,.013916,.068405,.233186,.471267,.356619]},{l:`sp`,exps:[20.84795,4.808308,1.34407],sCoef:[-.108507,-.146452,1.128687],pCoef:[.071628,.345912,.722471]},{l:`sp`,exps:[.3581514],sCoef:[1],pCoef:[1]}],10:[{l:`s`,exps:[8698.609,1305.059,297.2784,83.75743,26.76274,9.222962],sCoef:[.001814,.013895,.068345,.233548,.47206,.35514]},{l:`sp`,exps:[27.08194,6.234935,1.727988],sCoef:[-.10664,-.146414,1.127789],pCoef:[.072578,.350853,.718678]},{l:`sp`,exps:[.453543],sCoef:[1],pCoef:[1]}],11:[{l:`s`,exps:[10523.38,1581.53,360.75,102.075,32.7854,11.4301],sCoef:[.00181,.01386,.06821,.23346,.47189,.35542]},{l:`sp`,exps:[36.026,8.4384,2.3887],sCoef:[-.1051,-.1476,1.1268],pCoef:[.0729,.3541,.7155]},{l:`sp`,exps:[.7681,.2435,.0642],sCoef:[-.2145,.159,.962],pCoef:[.025,.32,.76]},{l:`sp`,exps:[.0246],sCoef:[1],pCoef:[1]}],12:[{l:`s`,exps:[12581,1890,431.2,122,39.2,13.7],sCoef:[.00181,.01386,.06821,.23346,.47189,.35542]},{l:`sp`,exps:[46.5,10.9,3.1],sCoef:[-.1051,-.1476,1.1268],pCoef:[.0729,.3541,.7155]},{l:`sp`,exps:[1.05,.34,.102],sCoef:[-.2145,.159,.962],pCoef:[.025,.32,.76]},{l:`sp`,exps:[.0398],sCoef:[1],pCoef:[1]}],13:[{l:`s`,exps:[14840,2230,509,144,46.3,16.2],sCoef:[.00181,.01386,.06821,.23346,.47189,.35542]},{l:`sp`,exps:[58,13.6,3.88],sCoef:[-.1051,-.1476,1.1268],pCoef:[.0729,.3541,.7155]},{l:`sp`,exps:[1.38,.45,.14],sCoef:[-.2145,.159,.962],pCoef:[.025,.32,.76]},{l:`sp`,exps:[.054],sCoef:[1],pCoef:[1]}],14:[{l:`s`,exps:[17300,2600,593,168,54,18.9],sCoef:[.00181,.01386,.06821,.23346,.47189,.35542]},{l:`sp`,exps:[70.5,16.5,4.72],sCoef:[-.1051,-.1476,1.1268],pCoef:[.0729,.3541,.7155]},{l:`sp`,exps:[1.75,.575,.185],sCoef:[-.2145,.159,.962],pCoef:[.025,.32,.76]},{l:`sp`,exps:[.077],sCoef:[1],pCoef:[1]}],15:[{l:`s`,exps:[19950,3e3,684,194,62.3,21.8],sCoef:[.00181,.01386,.06821,.23346,.47189,.35542]},{l:`sp`,exps:[84,19.7,5.65],sCoef:[-.1051,-.1476,1.1268],pCoef:[.0729,.3541,.7155]},{l:`sp`,exps:[2.15,.71,.235],sCoef:[-.2145,.159,.962],pCoef:[.025,.32,.76]},{l:`sp`,exps:[.1],sCoef:[1],pCoef:[1]}],16:[{l:`s`,exps:[22800,3430,782,222,71.2,24.9],sCoef:[.00181,.01386,.06821,.23346,.47189,.35542]},{l:`sp`,exps:[99,23.2,6.65],sCoef:[-.1051,-.1476,1.1268],pCoef:[.0729,.3541,.7155]},{l:`sp`,exps:[2.6,.86,.29],sCoef:[-.2145,.159,.962],pCoef:[.025,.32,.76]},{l:`sp`,exps:[.13],sCoef:[1],pCoef:[1]}],17:[{l:`s`,exps:[25850,3890,887,251,80.7,28.2],sCoef:[.00181,.01386,.06821,.23346,.47189,.35542]},{l:`sp`,exps:[115,27,7.75],sCoef:[-.1051,-.1476,1.1268],pCoef:[.0729,.3541,.7155]},{l:`sp`,exps:[3.1,1.03,.35],sCoef:[-.2145,.159,.962],pCoef:[.025,.32,.76]},{l:`sp`,exps:[.162],sCoef:[1],pCoef:[1]}],18:[{l:`s`,exps:[29100,4380,998,283,90.8,31.8],sCoef:[.00181,.01386,.06821,.23346,.47189,.35542]},{l:`sp`,exps:[132,31,8.95],sCoef:[-.1051,-.1476,1.1268],pCoef:[.0729,.3541,.7155]},{l:`sp`,exps:[3.65,1.22,.42],sCoef:[-.2145,.159,.962],pCoef:[.025,.32,.76]},{l:`sp`,exps:[.195],sCoef:[1],pCoef:[1]}]},fn={3:.2,4:.4,5:.6,6:.8,7:.8,8:.8,9:.8,10:.8,11:.175,12:.175,13:.325,14:.45,15:.55,16:.65,17:.75,18:.85};function pn(e,t=`sto-3g`){let n=String(t||`sto-3g`).trim().toLowerCase(),r=n===`6-31g`||n===`6-31g*`||n===`6-31g(d)`,i=n===`6-31g*`||n===`6-31g(d)`,a=r?dn:cn,o=[];return e.forEach((e,n)=>{let r=a[e.Z];if(!r)throw Error(`No ${t} basis for Z=${e.Z} (have Z=1-18: H–Ar)`);for(let t of r){let r=rn(e.position,[0,0,0],t.exps,t.sCoef);if(r.atomIndex=n,o.push(r),t.l===`sp`)for(let r of ln){let i=rn(e.position,r,t.exps,t.pCoef);i.atomIndex=n,o.push(i)}}if(i&&fn[e.Z]!=null){let t=fn[e.Z];for(let r of un){let i=rn(e.position,r,[t],[1]);i.atomIndex=n,o.push(i)}}}),o}function mn(e,t){let{values:n,vectors:r}=qt(e,t),i=Array.from({length:t},()=>Array(t).fill(0));for(let e=0;e<t;e+=1)for(let a=0;a<t;a+=1){let o=0;for(let i=0;i<t;i+=1)o+=r[e][i]*r[a][i]/Math.sqrt(n[i]);i[e][a]=o}return i}const hn=[1,.279,.1092];function gn(e){let t=Math.max(1,Math.min(118,Math.trunc(Number(e)||1)));if(t<=2)return{Z:t,zVal:t,nCore:0,maxN:1,zeta:t===1?1.24:1.69,coreRadiusBohr:0,shells:cn[t]};let n=Be(t),r=n.reduce((e,t)=>Math.max(e,t.n),2),i=0,a=0,o=0,s=0,c=0;for(let e of n)e.n===r&&(e.l===0||e.l===1)?(i+=e.occupancy,o+=e.occupancy):e.n===r-1?(s+=e.occupancy,e.l===2&&e.occupancy<10&&(a+=e.occupancy)):c+=e.occupancy;let l=Math.max(1,i+a);for(;l>8;)l-=2;t-l&1&&(l=l<8?l+1:l-1);let u=Math.max(0,t-l),d=.35*Math.max(0,o-1)+.85*s+1*c,f=Math.max(1,t-d),p=r<=3?r:3.4+.32*(r-3),m=Math.max(.68,Math.min(2.75,f/p*.92)),h;if(cn[t])h=[cn[t][cn[t].length-1]];else{let e=Math.max(.45,Math.min(5.2,.72*m*m));h=[{l:`sp`,exps:hn.map(t=>e*t),sCoef:on,pCoef:sn}]}let g=u>0?Math.max(.45,Math.min(2.6,.46*p*p/f**.62)):0;return{Z:t,zVal:l,nCore:u,maxN:r,zeta:m,coreRadiusBohr:g,shells:h}}function _n(e,t=0){let n=e.map(e=>gn(e.Z)),r=[];e.forEach((e,t)=>{let i=n[t];for(let n of i.shells){let i=rn(e.position,[0,0,0],n.exps,n.sCoef);if(i.atomIndex=t,r.push(i),n.l===`sp`)for(let i of ln){let a=rn(e.position,i,n.exps,n.pCoef);a.atomIndex=t,r.push(a)}}});let i=r.length,a=n.map(e=>e.zVal),o=a.reduce((e,t)=>e+t,0)-t,s=Array.from({length:i},()=>Array(i).fill(0)),c=Array.from({length:i},()=>Array(i).fill(0));for(let t=0;t<i;t+=1)for(let n=0;n<i;n+=1){s[t][n]=an(r[t],r[n],Zt);let i=an(r[t],r[n],Qt);for(let o=0;o<e.length;o+=1){let s=a[o];i+=-s*an(r[t],r[n],(t,n,r,i,a,s)=>$t(t,n,r,i,a,s,e[o].position))}c[t][n]=i}let l=new Float64Array(i*i*i*i),u=(e,t,n,r)=>((e*i+t)*i+n)*i+r;for(let e=0;e<i;e+=1)for(let t=0;t<=e;t+=1)for(let n=0;n<i;n+=1)for(let i=0;i<=n;i+=1){if(e*(e+1)/2+t<n*(n+1)/2+i)continue;let a=Pn(r[e],r[t],r[n],r[i]);for(let[r,o,s,c]of[[e,t,n,i],[t,e,n,i],[e,t,i,n],[t,e,i,n],[n,i,e,t],[i,n,e,t],[n,i,t,e],[i,n,t,e]])l[u(r,o,s,c)]=a}let d=0;for(let t=0;t<e.length;t+=1)for(let r=t+1;r<e.length;r+=1){let i=e[t].position,o=e[r].position,s=Math.hypot(i[0]-o[0],i[1]-o[1],i[2]-o[2]);if(s>1e-8){d+=a[t]*a[r]/s;let e=n[t].coreRadiusBohr+n[r].coreRadiusBohr,i=Math.sqrt(Math.max(0,n[t].nCore)*Math.max(0,n[r].nCore))+.25*(n[t].nCore+n[r].nCore);if(e>0&&i>0){let t=2.15/Math.max(.6,e);d+=.18*Math.sqrt(i)*Math.exp(-t*(s-.85*e))}}}return{basis:r,n:i,nElectrons:o,effCharges:a,specs:n,S:s,Hcore:c,eri:l,idx:u,X:mn(s,i),nuclearRepulsion:d}}function vn(e,t,n=`sto-3g`){let r=String(n||`sto-3g`).trim().toLowerCase();if(r===`valence-sto3g`||r===`ecp-sto3g`)return _n(e,t);let i=pn(e,n),a=i.length,o=e.map(e=>e.Z),s=e.reduce((e,t)=>e+t.Z,0)-t,c=Array.from({length:a},()=>Array(a).fill(0)),l=Array.from({length:a},()=>Array(a).fill(0));for(let t=0;t<a;t+=1)for(let n=0;n<a;n+=1){c[t][n]=an(i[t],i[n],Zt);let r=an(i[t],i[n],Qt);for(let a of e)r+=-a.Z*an(i[t],i[n],(e,t,n,r,i,o)=>$t(e,t,n,r,i,o,a.position));l[t][n]=r}let u=new Float64Array(a*a*a*a),d=(e,t,n,r)=>((e*a+t)*a+n)*a+r;for(let e=0;e<a;e+=1)for(let t=0;t<=e;t+=1)for(let n=0;n<a;n+=1)for(let r=0;r<=n;r+=1){if(e*(e+1)/2+t<n*(n+1)/2+r)continue;let a=Pn(i[e],i[t],i[n],i[r]);for(let[i,o,s,c]of[[e,t,n,r],[t,e,n,r],[e,t,r,n],[t,e,r,n],[n,r,e,t],[r,n,e,t],[n,r,t,e],[r,n,t,e]])u[d(i,o,s,c)]=a}return{basis:i,n:a,nElectrons:s,effCharges:o,S:c,Hcore:l,eri:u,idx:d,X:mn(c,a),nuclearRepulsion:Fn(e)}}function yn(e,t,n){let{values:r,vectors:i}=qt(Ln(Ln(In(t,n),e,n),t,n),n),a=r.map((e,t)=>t).sort((e,t)=>r[e]-r[t]),o=Array.from({length:n},()=>Array(n).fill(0));for(let e=0;e<n;e+=1)for(let r=0;r<n;r+=1){let s=0;for(let o=0;o<n;o+=1)s+=t[e][o]*i[o][a[r]];o[e][r]=s}return{C:o,epsilon:a.map(e=>r[e])}}function bn(e,t){let n=t.length,r=e.map((e,n)=>[...e,t[n]]);for(let e=0;e<n;e+=1){let t=e;for(let i=e+1;i<n;i+=1)Math.abs(r[i][e])>Math.abs(r[t][e])&&(t=i);if(Math.abs(r[t][e])<1e-14)return null;[r[e],r[t]]=[r[t],r[e]];for(let t=0;t<n;t+=1){if(t===e)continue;let i=r[t][e]/r[e][e];for(let a=e;a<=n;a+=1)r[t][a]-=i*r[e][a]}}return r.map((e,t)=>e[n]/r[t][t])}function xn(e,t,n,r){let i=Ln(Ln(e,t,r),n,r),a=Ln(Ln(n,t,r),e,r),o=Array.from({length:r},()=>Array(r).fill(0));for(let e=0;e<r;e+=1)for(let t=0;t<r;t+=1)o[e][t]=i[e][t]-a[e][t];return o}function Sn(e,t,n){let r=e.length;if(r<2)return null;let i=Array.from({length:r+1},()=>Array(r+1).fill(0));for(let e=0;e<r;e+=1){for(let r=0;r<=e;r+=1){let a=0,o=t[e],s=t[r];for(let e=0;e<n;e+=1)for(let t=0;t<n;t+=1)a+=o[e][t]*s[e][t];i[e][r]=a,i[r][e]=a}i[e][r]=-1,i[r][e]=-1}let a=Array(r+1).fill(0);a[r]=-1;let o=bn(i,a);if(!o)return null;let s=Array.from({length:n},()=>Array(n).fill(0));for(let t=0;t<r;t+=1){let r=o[t],i=e[t];for(let e=0;e<n;e+=1)for(let t=0;t<n;t+=1)s[e][t]+=r*i[e][t]}return s}function Cn(e,t,n,r,i){let a=Array(r).fill(0);for(let i=0;i<r;i+=1){let o=0;for(let a=0;a<n[0].length;a+=1){let s=0;for(let o=0;o<r;o+=1){let c=0;for(let n=0;n<r;n+=1)c+=t[o][n]*e[n][i];s+=n[o][a]*c}o+=s*s}a[i]=o}return a.map((e,t)=>[e,t]).sort((e,t)=>t[0]-e[0]).slice(0,i).map(([,e])=>e).sort((e,t)=>e-t)}const wn={map:new Map,bytes:0},Tn={map:new Map,bytes:0};function En(e){if(!Array.isArray(e))return null;let t=``;for(let n=0;n<e.length;n+=1){let r=e[n],i=r?.position;if(!r||typeof r.Z!=`number`||!Number.isFinite(r.Z)||!Array.isArray(i)&&!ArrayBuffer.isView(i)||i.length<3)return null;let a=i[0],o=i[1],s=i[2];if(typeof a!=`number`||!Number.isFinite(a)||typeof o!=`number`||!Number.isFinite(o)||typeof s!=`number`||!Number.isFinite(s))return null;n>0&&(t+=`;`),t+=`${r.Z}:${a},${o},${s}`}return t}function Dn(e){return Array.isArray(e)?e.map(e=>Array.isArray(e)?[...e]:e):e}function On(e){return{...e,C:Dn(e.C),orbitalEnergies:Array.isArray(e.orbitalEnergies)?[...e.orbitalEnergies]:e.orbitalEnergies,eri:e.eri instanceof Float64Array?new Float64Array(e.eri):e.eri,P:Dn(e.P),S:Dn(e.S),basis:Array.isArray(e.basis)?e.basis.map(e=>({...e,center:[...e.center],lmn:[...e.lmn],exps:[...e.exps],coeffs:[...e.coeffs]})):e.basis,occupiedC:Dn(e.occupiedC)}}function kn(e){return{...e,CAlpha:Dn(e.CAlpha),CBeta:Dn(e.CBeta),epsAlpha:Array.isArray(e.epsAlpha)?[...e.epsAlpha]:e.epsAlpha,epsBeta:Array.isArray(e.epsBeta)?[...e.epsBeta]:e.epsBeta,PAlpha:Dn(e.PAlpha),PBeta:Dn(e.PBeta),S:Dn(e.S),basis:Array.isArray(e.basis)?e.basis.map(e=>({...e,center:[...e.center],lmn:[...e.lmn],exps:[...e.exps],coeffs:[...e.coeffs]})):e.basis,eri:e.eri instanceof Float64Array?new Float64Array(e.eri):e.eri}}function An(e){let t=e?.eri?.byteLength||0,n=Number(e?.nBasis)||0;return t+n*n*48+1024}function jn(e,t,n){let r=An(n);if(r>4194304)return;let i=e.map.get(t);for(i&&(e.bytes=Math.max(0,e.bytes-i.bytes),e.map.delete(t));e.map.size>=256||e.map.size>0&&e.bytes+r>33554432;){let t=e.map.keys().next().value;if(t===void 0)break;let n=e.map.get(t);e.map.delete(t),e.bytes=Math.max(0,e.bytes-(n?.bytes||0))}e.map.set(t,{value:n,bytes:r}),e.bytes+=r}function Mn(e,{charge:t=0,basis:n=`sto-3g`,maxIter:r=200,tol:i=1e-8,damping:a=.5,initialP:o=null,referenceOccupiedC:s=null}={}){let c=o==null&&s==null&&typeof t==`number`&&Number.isFinite(t)&&(n==null||typeof n==`string`)&&typeof r==`number`&&Number.isFinite(r)&&typeof i==`number`&&Number.isFinite(i)&&typeof a==`number`&&Number.isFinite(a)?En(e):null,l=c==null?null:`${c}|q=${t}|b=${String(n||`sto-3g`).trim().toLowerCase()}|m=${r}|t=${i}|d=${a}`;if(l!=null&&wn.map.has(l))return On(wn.map.get(l).value);let{basis:u,n:d,nElectrons:f,S:p,Hcore:m,eri:h,idx:g,X:_,nuclearRepulsion:v}=vn(e,t,n);if(f%2!=0)throw Error(`RHF requires an even electron count (closed shell)`);let y=f/2,b=Array.isArray(o)&&o.length===d?o.map(e=>[...e]):Array.from({length:d},()=>Array(d).fill(0)),x=0,S=!1,C=1/0,w=null,T=null,E=null,D=b,O=[],k=[];for(let e=0;e<r;e+=1){let t=Array.from({length:d},()=>Array(d).fill(0));for(let e=0;e<d;e+=1)for(let n=0;n<d;n+=1){let r=0;for(let t=0;t<d;t+=1)for(let i=0;i<d;i+=1)r+=b[t][i]*(h[g(e,n,i,t)]-.5*h[g(e,t,i,n)]);t[e][n]=m[e][n]+r}O.push(t.map(e=>[...e])),k.push(xn(t,b,p,d)),O.length>8&&(O.shift(),k.shift());let{C:n,epsilon:r}=yn((e>=2?Sn(O,k,d):null)||t,_,d);w=n,T=r;let o=Array.isArray(s)&&s.length===d?Cn(n,p,s,d,y):null;E=o;let c=Array.from({length:d},()=>Array(d).fill(0));for(let e=0;e<d;e+=1)for(let t=0;t<d;t+=1){let r=0;for(let i=0;i<y;i+=1){let a=o?o[i]:i;r+=n[e][a]*n[t][a]}c[e][t]=2*r}let l=0;for(let e=0;e<d;e+=1)for(let n=0;n<d;n+=1)l+=.5*c[e][n]*(m[e][n]+t[e][n]);D=c;for(let e=0;e<d;e+=1)for(let t=0;t<d;t+=1)b[e][t]=a*c[e][t]+(1-a)*b[e][t];if(x=l,Math.abs(x-C)<i&&e>2){S=!0;break}C=x}let A=w?Array.from({length:d},(e,t)=>Array.from({length:y},(e,n)=>w[t][E?E[n]:n])):null,j={totalEnergyHa:x+v,electronicEnergyHa:x,nuclearRepulsionHa:v,nBasis:d,nElectrons:f,nOcc:y,C:w,orbitalEnergies:T,eri:h,idx:g,P:D,S:p,basis:u,scfConverged:S,occupiedC:A};return l!=null&&jn(wn,l,On(j)),j}function Nn(e,{charge:t=0,basis:n=`sto-3g`,multiplicity:r=null,maxIter:i=300,tol:a=1e-9,damping:o=.6,brokenSymmetry:s=!1,brokenSymmetryPairs:c=1}={}){let l=typeof t==`number`&&Number.isFinite(t)&&(n==null||typeof n==`string`)&&(r==null||typeof r==`number`&&Number.isFinite(r))&&typeof i==`number`&&Number.isFinite(i)&&typeof a==`number`&&Number.isFinite(a)&&typeof o==`number`&&Number.isFinite(o)&&typeof s==`boolean`&&typeof c==`number`&&Number.isFinite(c)?En(e):null,u=l==null?null:`${l}|q=${t}|b=${String(n||`sto-3g`).trim().toLowerCase()}|mult=${r??`auto`}|m=${i}|t=${a}|d=${o}|bs=${+!!s}:${c}`;if(u!=null&&Tn.map.has(u))return kn(Tn.map.get(u).value);let{basis:d,n:f,nElectrons:p,S:m,Hcore:h,eri:g,idx:_,X:v,nuclearRepulsion:y}=vn(e,t,n),b=r==null?p%2:r-1,x=(p+b)/2,S=(p-b)/2;if(!Number.isInteger(x)||S<0)throw Error(`inconsistent electron count / multiplicity`);let C=(e,t)=>{let n=Array.from({length:f},()=>Array(f).fill(0));for(let r=0;r<f;r+=1)for(let i=0;i<f;i+=1){let a=0;for(let n=0;n<t;n+=1)a+=e[r][n]*e[i][n];n[r][i]=a}return n},{C:w}=yn(h,v,f),T=w.map(e=>e.slice()),E=w.map(e=>e.slice());if(s&&x>0&&x<f){let e=Math.max(1,Math.min(Math.floor(c),x,f-x)),t=Math.SQRT1_2,n=Math.SQRT1_2;for(let r=0;r<e;r+=1){let e=x-1-r,i=x+r;for(let r=0;r<f;r+=1){let a=w[r][e],o=w[r][i];T[r][e]=t*a+n*o,T[r][i]=-n*a+t*o,E[r][e]=t*a-n*o,E[r][i]=n*a+t*o}}}let D=C(T,x),O=C(E,S),k=0,A=!1,j=1/0,M=w,N=w,P=Array(f).fill(0),F=Array(f).fill(0);for(let e=0;e<i;e+=1){let t=Array.from({length:f},(e,t)=>Array.from({length:f},(e,n)=>D[t][n]+O[t][n])),n=Array.from({length:f},()=>Array(f).fill(0)),r=Array.from({length:f},()=>Array(f).fill(0));for(let e=0;e<f;e+=1)for(let i=0;i<f;i+=1){let a=0,o=0,s=0;for(let n=0;n<f;n+=1)for(let r=0;r<f;r+=1)a+=t[n][r]*g[_(e,i,r,n)],o+=D[n][r]*g[_(e,n,r,i)],s+=O[n][r]*g[_(e,n,r,i)];n[e][i]=h[e][i]+a-o,r[e][i]=h[e][i]+a-s}let i=yn(n,v,f),s=yn(r,v,f);M=i.C,N=s.C,P=i.epsilon,F=s.epsilon;let c=C(i.C,x),l=C(s.C,S),u=0;for(let e=0;e<f;e+=1)for(let t=0;t<f;t+=1)u+=.5*((c[e][t]+l[e][t])*h[e][t]+c[e][t]*n[e][t]+l[e][t]*r[e][t]);for(let e=0;e<f;e+=1)for(let t=0;t<f;t+=1)D[e][t]=o*c[e][t]+(1-o)*D[e][t],O[e][t]=o*l[e][t]+(1-o)*O[e][t];if(k=u,Math.abs(k-j)<a&&e>2){A=!0;break}j=k}let I=.5*(x-S),L=0;for(let e=0;e<x;e+=1)for(let t=0;t<S;t+=1){let n=0;for(let r=0;r<f;r+=1){let i=0;for(let e=0;e<f;e+=1)i+=m[r][e]*N[e][t];n+=M[r][e]*i}L+=n*n}let ee=I*(I+1)+S-L,te={totalEnergyHa:k+y,electronicEnergyHa:k,nuclearRepulsionHa:y,nBasis:f,nElectrons:p,nAlpha:x,nBeta:S,sSquared:ee,CAlpha:M,CBeta:N,epsAlpha:P,epsBeta:F,PAlpha:D,PBeta:O,S:m,basis:d,eri:g,idx:_,scfConverged:A};return u!=null&&jn(Tn,u,kn(te)),te}function Pn(e,t,n,r){let i=0;for(let a=0;a<e.exps.length;a+=1)for(let o=0;o<t.exps.length;o+=1)for(let s=0;s<n.exps.length;s+=1)for(let c=0;c<r.exps.length;c+=1)i+=e.coeffs[a]*t.coeffs[o]*n.coeffs[s]*r.coeffs[c]*en(e.exps[a],e.lmn,e.center,t.exps[o],t.lmn,t.center,n.exps[s],n.lmn,n.center,r.exps[c],r.lmn,r.center);return i}function Fn(e){let t=0;for(let n=0;n<e.length;n+=1)for(let r=n+1;r<e.length;r+=1){let i=e[n].position[0]-e[r].position[0],a=e[n].position[1]-e[r].position[1],o=e[n].position[2]-e[r].position[2];t+=e[n].Z*e[r].Z/Math.sqrt(i*i+a*a+o*o)}return t}const In=(e,t)=>Array.from({length:t},(n,r)=>Array.from({length:t},(t,n)=>e[n][r]));function Ln(e,t,n){let r=Array.from({length:n},()=>Array(n).fill(0));for(let i=0;i<n;i+=1)for(let a=0;a<n;a+=1){let o=e[i][a];if(o!==0)for(let e=0;e<n;e+=1)r[i][e]+=o*t[a][e]}return r}function Rn(e,t={}){return Nn([{Z:e,position:[0,0,0]}],{multiplicity:Ue(e)+1,...t}).totalEnergyHa}function zn(e,{moleculeOptions:t={},atomCache:n=new Map}={}){let r=Nn(e,t).totalEnergyHa,i=0;for(let t of e)n.has(t.Z)||n.set(t.Z,Rn(t.Z)),i+=n.get(t.Z);return{atomizationEnergyHa:i-r,moleculeEnergyHa:r,atomsEnergyHa:i}}var Bn={schema:`peercompute.ulg.conductor-optical-constants.v0`,schemaVersion:1,bankVersion:`johnson-christy-1972-visible-v1`,source:`P. B. Johnson and R. W. Christy, Optical Constants of the Noble Metals, Physical Review B 6, 4370-4379 (1972)`,doi:`10.1103/PhysRevB.6.4370`,referenceState:{phase:`solid`,temperature:`room-temperature laboratory measurement; numeric temperature not reported`,sample:`bulk-like evaporated films above the reported critical thickness`},notes:[`The checked-in values are measured complex refractive indices n + i*k, not selected display RGB colors.`,`Only the rows spanning the visible spectrum are retained. Runtime reflectance, absorption, spectral samples, and CIE/sRGB color are derived from n and k.`,`Use for liquid or elevated-temperature condensed phases is an explicitly labelled nearest-reference extrapolation until phase-specific optical constants are available.`],photonEnergyEv:[1.51,1.64,1.76,1.88,2.01,2.13,2.26,2.38,2.5,2.63,2.75,2.88,3,3.12,3.25,3.37,3.5],records:[{symbol:`Cu`,n:[.26,.24,.21,.22,.3,.7,1.02,1.18,1.22,1.25,1.24,1.25,1.28,1.32,1.33,1.36,1.37],k:[5.18,4.665,4.205,3.747,3.205,2.704,2.577,2.608,2.564,2.483,2.397,2.305,2.207,2.116,2.045,1.975,1.916]},{symbol:`Ag`,n:[.04,.03,.04,.05,.06,.05,.06,.05,.05,.05,.04,.04,.05,.05,.05,.07,.1],k:[5.727,5.242,4.838,4.483,4.152,3.858,3.586,3.324,3.093,2.869,2.657,2.462,2.275,2.07,1.864,1.657,1.419]},{symbol:`Au`,n:[.16,.14,.13,.14,.21,.29,.43,.62,1.04,1.31,1.38,1.45,1.46,1.47,1.46,1.48,1.5],k:[5.083,4.542,4.103,3.697,3.272,2.863,2.455,2.081,1.833,1.849,1.914,1.948,1.958,1.952,1.933,1.895,1.866]}]};const Vn=Bn;function Hn(e){let t=String(e||``);return t?t[0].toUpperCase()+t.slice(1).toLowerCase():``}const Un=new Map((Bn.records||[]).map(e=>[e.symbol,e]));function Wn(e){return Un.get(Hn(e))||null}function Gn(e,t,n){let r=Number(n);if(!Number.isFinite(r)||e.length!==t.length||t.length===0)return null;if(r<=t[0])return e[0];let i=t.length-1;if(r>=t[i])return e[i];for(let n=1;n<t.length;n+=1){if(r>t[n])continue;let i=t[n-1],a=t[n],o=(r-i)/(a-i);return e[n-1]+(e[n]-e[n-1])*o}return e[i]}function Kn(e,t){let n=typeof e==`string`?Wn(e):e,r=Bn.photonEnergyEv||[];if(!n||!Array.isArray(n.n)||!Array.isArray(n.k))return null;let i=Gn(n.n,r,t),a=Gn(n.k,r,t);return Number.isFinite(i)&&Number.isFinite(a)?{n:i,k:a}:null}function qn({n:e,k:t}={}){let n=Number(e),r=Number(t);if(!Number.isFinite(n)||!Number.isFinite(r))return null;let i=(n-1)**2+r**2,a=(n+1)**2+r**2;return a>0?Math.min(1,Math.max(0,i/a)):null}function Jn(e,t){let n=Number(e)*1e-9,r=Number(t);return!(n>0)||!(r>=0)?null:4*Math.PI*r/n}const Yn=27.211386245988,Xn=6582119569e-25,Zn=Object.freeze([380,430,480,530,580,630,680,730,780]),Qn=new Map,$n=(e,t)=>Nn(e,{multiplicity:t}).totalEnergyHa,er=new Map,tr=461.522,nr=1.225,rr=1.000293,ir=1.333,ar=`rayleigh-lorenz-mie-geometric-optics-diffraction-sphere-v1`,or=`clausius-clapeyron-monodisperse-lorenz-mie-v1`,sr=Object.freeze({rayleighMaxSizeParameter:.1,rayleighMaxInternalSizeParameter:.1,rayleighMaxContrastMagnitudeSquared:1,exactMieMaxSizeParameter:32,exactMieMaxTerms:128,exactMieMinInternalSizeParameter:1e-5,exactMieEnergyRelativeTolerance:1e-4,geometricOpticsMinSizeParameter:80,geometricOpticsMinCentralPhaseDelay:48}),cr=sr.rayleighMaxSizeParameter,lr=sr.rayleighMaxInternalSizeParameter,ur=sr.rayleighMaxContrastMagnitudeSquared,dr=sr.exactMieMaxSizeParameter,fr=sr.exactMieMaxTerms,pr=sr.exactMieMinInternalSizeParameter,mr=sr.exactMieEnergyRelativeTolerance,hr=sr.geometricOpticsMinSizeParameter,gr=sr.geometricOpticsMinCentralPhaseDelay;function _r(e,t,n,r){let i=(e-t)*(e<t?1/n:1/r);return Math.exp(-.5*i*i)}function vr(e){return 1.056*_r(e,599.8,37.9,31)+.362*_r(e,442,16,26.7)-.065*_r(e,501.1,20.4,26.2)}function yr(e){return .821*_r(e,568.8,46.9,40.5)+.286*_r(e,530.9,16.3,31.1)}function br(e){return 1.217*_r(e,437,11.8,36)+.681*_r(e,459,26,13.8)}function xr(e){let t=Math.min(1,Math.max(0,e));return t<=.0031308?12.92*t:1.055*t**(1/2.4)-.055}function Sr(e){let t=0,n=0,r=0,i=0;for(let a=380;a<=780;a+=5){let o=e(a);t+=o*vr(a),n+=o*yr(a),r+=o*br(a),i+=yr(a)}t/=i,n/=i,r/=i;let a=3.2406*t-1.5372*n-.4986*r,o=-.9689*t+1.8758*n+.0415*r,s=.0557*t-.204*n+1.057*r;return{r:xr(Math.max(0,a)),g:xr(Math.max(0,o)),b:xr(Math.max(0,s))}}function Cr(e){let t=0,n=0;for(let r=380;r<=780;r+=5){let i=yr(r);t+=e(r)*i,n+=i}return n>0?t/n:0}function wr(e){return Math.min(1,Math.max(0,Number.isFinite(e)?e:0))}function Tr(e){return Array.isArray(e)?[wr(e[0]),wr(e[1]),wr(e[2])]:[wr(e?.r),wr(e?.g),wr(e?.b)]}function U(e){return Number.isFinite(e)?Number(e).toPrecision(10):String(e??`null`)}function Er(e){return e==null?`null`:Array.isArray(e)?`[${e.map(Er).join(`,`)}]`:typeof e==`object`?`{${Dr(e)}}`:typeof e==`number`?U(e):String(e)}function Dr(e){return!e||typeof e!=`object`?`none`:Object.keys(e).sort().map(t=>`${t}:${Er(e[t])}`).join(`|`)}function Or(e,t=null){if(!e||typeof e!=`object`)return null;let n=String(t||``).toLowerCase(),r=Array.isArray(e.phases)?e.phases.find(e=>String(e?.name||``).toLowerCase()===n)||e.phases[0]:null,i=Number(r?.densityKgPerM3??e.densityKgPerM3);return Number.isFinite(i)&&i>0?i:null}function kr(e){return!Array.isArray(e)||e.length===0?`none`:e.map(e=>[e.from??`?`,e.to??`?`,U(e.energyEv),U(e.dampingEv),U(e.strengthWeight)].join(`:`)).join(`|`)}function Ar({material:e,phase:t=`liquid`,pathLengthM:n=.3,properties:r,conductionElectronDensityPerM3:i,opticalState:a=null}={}){return[e??`unknown`,t??`unknown`,U(n),Dr(a),U(i??r?.conductionElectronDensityPerM3),U(Or(r,t)),U(Pi(r,`gas`)),U(r?.molarMassKgPerMol),U(ji(r)),U(r?.electronicGapEv),U(r?.ior??r?.refractiveIndex),U(r?.gasElectronicExcitationEv),U(r?.gasElectronicBandFwhmEv),U(r?.gasElectronicOscillatorStrength),Dr(r?.gasElectronicAbsorptionCrossSection),Dr(r?.conductorOpticalConstants),kr(r?.opticalInterbandOscillators),Array.isArray(r?.intrinsicColorSrgb)?r.intrinsicColorSrgb.map(U).join(`,`):`no-intrinsic`].join(`::`)}function jr(e){return{...e,baseColorSrgb:e.baseColorSrgb?[...e.baseColorSrgb]:e.baseColorSrgb,attenuationColor:e.attenuationColor?[...e.attenuationColor]:e.attenuationColor,interbandOscillators:Array.isArray(e.interbandOscillators)?e.interbandOscillators.map(e=>({...e})):e.interbandOscillators,spectralSamples:Array.isArray(e.spectralSamples)?e.spectralSamples.map(e=>({...e})):e.spectralSamples,dropletMicrophysics:e.dropletMicrophysics?{...e.dropletMicrophysics}:e.dropletMicrophysics,pbr:e.pbr?{...e.pbr,baseColorSrgb:e.pbr.baseColorSrgb?[...e.pbr.baseColorSrgb]:e.pbr.baseColorSrgb}:e.pbr,provenance:e.provenance?{...e.provenance,inputs:e.provenance.inputs?{...e.provenance.inputs}:e.provenance.inputs}:e.provenance}}function Mr(e,{baseColorSrgb:t,renderModel:n,vertexColorPolicy:r=`material-pbr`,spectralSamples:i=[]}){let a=Tr(t);return{...e,baseColorSrgb:a,renderModel:n,vertexColorPolicy:r,spectralSamples:i,pbr:{baseColorSrgb:a,metalness:e.metalness,roughness:e.roughness,opacity:e.opacity,transmission:e.transmission,ior:e.ior??null,renderModel:n,vertexColorPolicy:r}}}function Nr(e){return e>0?1-Math.exp(-Math.min(80,e)):0}function Pr(e){let t=Number(e);return t>0?611.657*Math.exp(25e5/tr*(1/273.16-1/t)):null}function Fr(e,t){return[e[0]+t[0],e[1]+t[1]]}function Ir(e,t){return[e[0]-t[0],e[1]-t[1]]}function Lr(e,t){return[e[0]*t[0]-e[1]*t[1],e[0]*t[1]+e[1]*t[0]]}function Rr(e,t){return[e[0]*t,e[1]*t]}function zr(e,t){let n=t[0]*t[0]+t[1]*t[1];return[(e[0]*t[0]+e[1]*t[1])/n,(e[1]*t[0]-e[0]*t[1])/n]}function Br(e){return e[0]*e[0]+e[1]*e[1]}function Vr(e,t){return e[0]*t[0]+e[1]*t[1]}function Hr(e,t){let n=Lr(t,t),r=zr(Ir(n,[1,0]),Fr(n,[2,0]));return{scatteringEfficiencyQsca:8/3*e**4*Br(r),absorptionEfficiencyQabs:Math.max(0,4*e*r[1]),asymmetryFactorG:0}}function Ur(e,t){if(e>cr||Math.hypot(t[0],t[1])*e>lr)return!1;let n=Lr(t,t),r=Fr(n,[2,0]);if(!(Br(r)>0))return!1;let i=Br(zr(Ir(n,[1,0]),r));return Number.isFinite(i)&&i<=ur}function Wr(e,t){let n=e,r=Rr(t,n);if(Math.hypot(r[0],r[1])<=pr)return{valid:!1,failureReason:`internal-size-parameter-below-numeric-floor`,scatteringEfficiencyQsca:0,absorptionEfficiencyQabs:0,asymmetryFactorG:0};let i=Math.ceil(n+4*Math.cbrt(n)+2),a=Math.ceil(Math.max(i+16,Math.hypot(r[0],r[1])+16));if(i>=fr||a>=fr)return null;let o=Array.from({length:a+1},()=>[0,0]);for(let e=a;e>0;--e){let t=zr([e,0],r);o[e-1]=Ir(t,zr([1,0],Fr(o[e],t)))}let s=Math.cos(n),c=Math.sin(n),l=-Math.sin(n),u=Math.cos(n),d=[c,-u],f=[0,0],p=[0,0],m=0,h=0,g=0;for(let e=1;e<=i;e+=1){let r=(2*e-1)/n,i=r*c-s,a=r*u-l,_=[i,-a],v=[e/n,0],y=Fr(zr(o[e],t),v),b=Fr(Lr(t,o[e]),v),x=zr(Ir(Rr(y,i),[c,0]),Ir(Lr(y,_),d)),S=zr(Ir(Rr(b,i),[c,0]),Ir(Lr(b,_),d)),C=2*e+1;if(m+=C*(Br(x)+Br(S)),h+=C*(x[0]+S[0]),g+=C/(e*(e+1))*Vr(x,S),e>1){let t=(e-1)*(e+1)/e;g+=t*(Vr(f,x)+Vr(p,S))}f=x,p=S,s=c,c=i,l=u,u=a,d=_}let _=2/(n*n),v=Math.max(0,_*m),y=_*h,b=mr*Math.max(1,v,Math.abs(y));return!Number.isFinite(y)||y+b<v?{valid:!1,scatteringEfficiencyQsca:0,absorptionEfficiencyQabs:0,asymmetryFactorG:0}:{valid:!0,scatteringEfficiencyQsca:v,absorptionEfficiencyQabs:Math.max(0,Math.max(v,y)-v),asymmetryFactorG:v>0?Math.max(-1,Math.min(1,4*g/(n*n*v))):0}}function Gr(e,t,n){if(t[1]>0)return null;if(t[0]===1)return{scatteringEfficiencyQsca:0,absorptionEfficiencyQabs:0,asymmetryFactorG:0};if(e<hr||2*e*Math.abs(t[0]-1)<gr)return null;let r=Math.max(0,Math.min(1,1-1/(2*e*e)));return{scatteringEfficiencyQsca:2,absorptionEfficiencyQabs:0,asymmetryFactorG:Math.max(-1,Math.min(1,.5*(r+n)))}}function Kr({relativeRefractiveIndexN:e,quadratureSteps:t=128}={}){let n=Number(e),r=Number(t);if(!(n>0)||!Number.isInteger(r)||r<8)throw RangeError(`sphere ray asymmetry requires positive relative index and at least eight quadrature steps`);let i=0;for(let e=0;e<r;e+=1){let t=(e+.5)/r,a=Math.sqrt(Math.max(0,1-t*t)),o=t/n,s=1,c=0;if(o<1){let e=Math.sqrt(1-o*o),r=a+n*e,i=n*a+e,l=r===0?1:(a-n*e)/r,u=i===0?1:(n*a-e)/i;s=.5*(l*l+u*u);let d=Math.asin(t),f=Math.asin(o),p=2*(d-f),m=Math.PI-2*f,h=1-2*s*Math.cos(m)+s*s;c=h>0?(1-s)**2/h*(Math.cos(p)*(1-s*Math.cos(m))-Math.sin(p)*s*Math.sin(m)):0}let l=2*t*t-1;i+=2*t/r*(s*l+c)}return Math.max(-1,Math.min(1,i))}function qr({radiusM:e,wavelengthM:t,relativeRefractiveIndexN:n,relativeExtinctionCoefficientK:r=0,largeSizeRayAsymmetryFactorG:i=null}={}){let a=Number(e),o=Number(t),s=Number(n),c=Number(r);if(!(a>0)||!(o>0)||!(s>0)||!(c>=0)||![a,o,s,c].every(Number.isFinite))throw RangeError(`sphere optical efficiency requires positive radius/wavelength/index and nonnegative extinction coefficient`);let l=2*Math.PI*a/o;if(s===1&&c===0)return Object.freeze({model:ar,regime:`index-matched-no-scattering`,valid:!0,sizeParameter:l,referenceWavelengthM:o,relativeRefractiveIndexN:s,relativeExtinctionCoefficientK:c,scatteringEfficiencyQsca:0,absorptionEfficiencyQabs:0,extinctionEfficiencyQext:0,asymmetryFactorG:0});let u=[s,c],d,f;if(Ur(l,u))d=`rayleigh-small-sphere`,f=Hr(l,u);else if(l<=dr){if(f=Wr(l,u),f==null)return Object.freeze({model:ar,regime:`blocked-exact-mie-term-cap`,valid:!1,sizeParameter:l,referenceWavelengthM:o,relativeRefractiveIndexN:s,relativeExtinctionCoefficientK:c,scatteringEfficiencyQsca:0,absorptionEfficiencyQabs:0,extinctionEfficiencyQext:0,asymmetryFactorG:0});if(f?.valid===!1){let e=f.failureReason||`energy-balance-failure`;return Object.freeze({model:ar,regime:`blocked-exact-mie-${e}`,valid:!1,sizeParameter:l,referenceWavelengthM:o,relativeRefractiveIndexN:s,relativeExtinctionCoefficientK:c,scatteringEfficiencyQsca:0,absorptionEfficiencyQabs:0,extinctionEfficiencyQext:0,asymmetryFactorG:0})}d=`exact-lorenz-mie-series`}if(!f){d=`geometric-optics-diffraction-lossless-large-sphere-asymptotic`;let e=i==null?Kr({relativeRefractiveIndexN:s}):Number(i);if(!Number.isFinite(e)||Math.abs(e)>1)throw RangeError(`large-size ray asymmetry must be finite in [-1, 1]`);if(f=Gr(l,u,e),!f)return Object.freeze({model:ar,regime:c>0?`blocked-absorbing-large-sphere-asymptotic-unavailable`:`blocked-lossless-large-sphere-asymptotic-domain-unavailable`,valid:!1,sizeParameter:l,referenceWavelengthM:o,relativeRefractiveIndexN:s,relativeExtinctionCoefficientK:c,scatteringEfficiencyQsca:0,absorptionEfficiencyQabs:0,extinctionEfficiencyQext:0,asymmetryFactorG:0})}return!Number.isFinite(f.scatteringEfficiencyQsca)||!Number.isFinite(f.absorptionEfficiencyQabs)||!Number.isFinite(f.asymmetryFactorG)||f.scatteringEfficiencyQsca<0||f.absorptionEfficiencyQabs<0||Math.abs(f.asymmetryFactorG)>1?Object.freeze({model:ar,regime:`blocked-nonfinite-or-nonphysical-sphere-efficiency`,valid:!1,sizeParameter:l,referenceWavelengthM:o,relativeRefractiveIndexN:s,relativeExtinctionCoefficientK:c,scatteringEfficiencyQsca:0,absorptionEfficiencyQabs:0,extinctionEfficiencyQext:0,asymmetryFactorG:0}):Object.freeze({model:ar,regime:d,sizeParameter:l,referenceWavelengthM:o,relativeRefractiveIndexN:s,relativeExtinctionCoefficientK:c,valid:!0,scatteringEfficiencyQsca:f.scatteringEfficiencyQsca,absorptionEfficiencyQabs:f.absorptionEfficiencyQabs,extinctionEfficiencyQext:f.scatteringEfficiencyQsca+f.absorptionEfficiencyQabs,asymmetryFactorG:f.asymmetryFactorG})}function Jr({referenceWavelengthM:e=55e-8,mediumRefractiveIndexN:t=rr}={}){let n=Number(e),r=Number(t);if(!(n>0)||!(r>0))throw RangeError(`water sphere optics require positive wavelength and medium index`);let i=ir/r;return Object.freeze({referenceWavelengthM:n,relativeRefractiveIndexN:i,relativeExtinctionCoefficientK:0,largeSizeRayAsymmetryFactorG:Kr({relativeRefractiveIndexN:i}),provenance:Object.freeze({status:`reference-fallback`,source:`hale-querry-1973-liquid-water-visible-index-550nm-lossless-approximation`,method:`Hale-Querry visible liquid-water refractive index at 550 nm, rounded to n=1.333 and made relative to the carrier gas; k=0 because no quantitative visible absorption spectrum is available to this closure`,blockers:Object.freeze([`h2o-visible-complex-index-spectrum-not-reference-anchored`,`h2o-condensate-size-distribution-not-produced`])})})}function Yr(e,{scatteringCoefficientPerM:t,dropletRadiusM:n,dropletNumberDensityPerM3:r,dropletCrossSectionM2:i,relativeRefractiveIndexN:a,relativeExtinctionCoefficientK:o,largeSizeRayAsymmetryFactorG:s}){if(!(t>0))return 0;let c=Number(n);if(!(c>0)||!(r>0)||!(i>0))return 0;let l=qr({radiusM:c,wavelengthM:e*1e-9,relativeRefractiveIndexN:a,relativeExtinctionCoefficientK:o,largeSizeRayAsymmetryFactorG:s});return r*i*l.scatteringEfficiencyQsca}function Xr({temperatureK:e=null,h2oPartialPressurePa:t=null,pressurePa:n=null,conservedCondensedMassDensityKgPerM3:r=null,dropletRadiusM:i=null,pathLengthM:a=.3}={}){let o=Number(e),s=Number(t??n),c=r!=null&&Number.isFinite(Number(r))&&Number(r)>=0,l=Number(r),u=Number(i),d=Pr(o),f=Jr(),p=({status:e,supersaturationRatio:t=null,condensedMassFraction:r=0,vaporDensityKgPerM3:i=0,condensedMassDensityKgPerM3:l=0})=>({model:or,status:e,temperatureK:Number.isFinite(o)?o:null,h2oPartialPressurePa:Number.isFinite(s)?s:null,pressurePa:Number.isFinite(Number(n))?Number(n):null,saturationPressurePa:d,supersaturationRatio:t,condensedMassFraction:r,vaporDensityKgPerM3:i,condensedMassDensityKgPerM3:l,condensedMassAuthority:c?`caller-supplied-conserved-condensed-mass-density`:null,dropletRadiusM:Number.isFinite(u)&&u>0?u:null,dropletNumberDensityPerM3:0,dropletCrossSectionM2:0,referenceWavelengthM:f.referenceWavelengthM,relativeRefractiveIndexN:f.relativeRefractiveIndexN,relativeExtinctionCoefficientK:f.relativeExtinctionCoefficientK,largeSizeRayAsymmetryFactorG:f.largeSizeRayAsymmetryFactorG,opticalEfficiencyModel:ar,opticalEfficiencyRegime:null,mieScatteringEfficiency:0,mieAbsorptionEfficiency:0,mieExtinctionEfficiency:0,asymmetryFactorG:0,scatteringCoefficientPerM:0,absorptionCoefficientPerM:0,extinctionCoefficientPerM:0,opticalDepth:0,pathLengthM:a,provenance:f.provenance});if(!(o>0)||!(s>0)||!(d>0))return p({status:`pure-vapor-or-state-missing`});let m=s/d,h=s/(tr*o);if(!c)return p({status:`condensate-optics-blocked-missing-conserved-mass`,supersaturationRatio:m,vaporDensityKgPerM3:h});let g=l,_=g>0?wr(g/(g+h)):0;if(!(_>0))return p({status:m>1?`supersaturated-zero-conserved-condensate`:`subsaturated-pure-vapor`,supersaturationRatio:m,condensedMassFraction:_,vaporDensityKgPerM3:h,condensedMassDensityKgPerM3:g});if(!(u>0))return p({status:`conserved-condensate-optics-blocked-missing-radius`,supersaturationRatio:m,condensedMassFraction:_,vaporDensityKgPerM3:h,condensedMassDensityKgPerM3:g});let v=4/3*Math.PI*u**3*997,y=v>0?g/v:0,b=Math.PI*u**2,x=qr({radiusM:u,wavelengthM:f.referenceWavelengthM,relativeRefractiveIndexN:f.relativeRefractiveIndexN,relativeExtinctionCoefficientK:f.relativeExtinctionCoefficientK,largeSizeRayAsymmetryFactorG:f.largeSizeRayAsymmetryFactorG});if(x.valid!==!0)return p({status:`conserved-condensate-optics-blocked-efficiency-domain`,supersaturationRatio:m,condensedMassFraction:_,vaporDensityKgPerM3:h,condensedMassDensityKgPerM3:g});let S=y*b*x.scatteringEfficiencyQsca,C=y*b*x.absorptionEfficiencyQabs,w=S+C,T=w*Math.max(0,Number(a)||0);return{model:or,status:`conserved-condensed-droplets`,temperatureK:o,h2oPartialPressurePa:s,pressurePa:Number.isFinite(Number(n))?Number(n):null,saturationPressurePa:d,supersaturationRatio:m,condensedMassFraction:_,vaporDensityKgPerM3:h,condensedMassDensityKgPerM3:g,condensedMassAuthority:`caller-supplied-conserved-condensed-mass-density`,dropletRadiusM:u,dropletNumberDensityPerM3:y,dropletCrossSectionM2:b,referenceWavelengthM:f.referenceWavelengthM,relativeRefractiveIndexN:f.relativeRefractiveIndexN,relativeExtinctionCoefficientK:f.relativeExtinctionCoefficientK,largeSizeRayAsymmetryFactorG:f.largeSizeRayAsymmetryFactorG,opticalEfficiencyModel:x.model,opticalEfficiencyRegime:x.regime,mieScatteringEfficiency:x.scatteringEfficiencyQsca,mieAbsorptionEfficiency:x.absorptionEfficiencyQabs,mieExtinctionEfficiency:x.extinctionEfficiencyQext,asymmetryFactorG:x.asymmetryFactorG,scatteringCoefficientPerM:S,absorptionCoefficientPerM:C,extinctionCoefficientPerM:w,opticalDepth:T,pathLengthM:a,provenance:f.provenance}}function Zr(e,t){return[e[0]+t[0],e[1]+t[1]]}function Qr(e,t){return[e[0]-t[0],e[1]-t[1]]}function $r(e,t){let n=t[0]*t[0]+t[1]*t[1];return[(e[0]*t[0]+e[1]*t[1])/n,(e[1]*t[0]-e[0]*t[1])/n]}function ei(e){let[t,n]=e,r=Math.hypot(t,n);return[Math.sqrt(Math.max(0,(r+t)/2)),Math.sign(n||1)*Math.sqrt(Math.max(0,(r-t)/2))]}function ti(e){let[t,n]=ei(e);return((t-1)**2+n**2)/((t+1)**2+n**2)}function ni(e,t){let[,n]=ei(t);return 4*Math.PI*Math.max(0,n)/(e*1e-9)}function ri(e,t,n){let[r,i]=ei(t),a=ni(e,t);return{wavelengthNm:e,reflectance:wr(ti(t)),transmittance:Math.exp(-Math.min(80,a*Math.max(0,n))),absorptionCoefficientPerM:a,scatteringCoefficientPerM:0,n:r,k:i}}function ii(e,t){return Kn(e,1239.841984/t)}function ai(e,t){return qn(ii(e,t))??0}function oi(e){let t=Wn(e);return t?Sr(e=>ai(t,e)):null}function si(e,t){let n=t?.conductorOpticalConstants;return!n||n.bankVersion!==Vn.bankVersion?null:Wn(n.symbol||e)}function ci(e,{phase:t=`solid`,pathLengthM:n=.3,marker:r=null}={}){let i=t=>ai(e,t),a=Cr(t=>Jn(t,ii(e,t)?.k)??0),o=Cr(i),s=a*Math.max(0,n),c=Nr(s),l=Math.exp(-Math.min(80,s)),u=Sr(i),d=Zn.map(t=>{let r=ii(e,t),a=Jn(t,r?.k)??0;return{wavelengthNm:t,reflectance:i(t),transmittance:Math.exp(-Math.min(80,a*Math.max(0,n))),absorptionCoefficientPerM:a,scatteringCoefficientPerM:0,n:r?.n??null,k:r?.k??null}}),f=t===`solid`?`within-reference-phase`:`nearest-reference-condensed-phase-extrapolation`;return Mr({metalness:c>.5?1:c,roughness:.32,transmission:l,ior:null,opacity:c,attenuationColor:null,attenuationDistanceM:a>0?1/a:1/0,condensationScatter:0,internalScatter:0,opticalDepth:s,absorptionCoefficientPerM:a,reflectance:o,provenance:{status:`reference-fallback`,source:`johnson-christy-1972-complex-index`,method:`measured complex refractive index interpolation -> normal-incidence Fresnel reflectance + skin-depth absorption -> CIE 1931 equal-energy sRGB`,inputs:{symbol:e.symbol,phase:t,phaseApplication:f,pathLengthM:n,bankVersion:Vn.bankVersion,doi:Vn.doi,marker:r},validation:!1}},{baseColorSrgb:[u.r,u.g,u.b],renderModel:`conductor-reference-complex-index`,spectralSamples:d})}function li(e,{absorptionCoefficientPerM:t,pathLengthM:n,reflectance:r=0,scatteringCoefficientPerM:i=0,n:a=null,k:o=null}){let s=Math.max(0,t??0);return{wavelengthNm:e,reflectance:wr(r),transmittance:Math.exp(-Math.min(80,s*Math.max(0,n))),absorptionCoefficientPerM:s,scatteringCoefficientPerM:Math.max(0,i),n:a,k:o}}function ui(e,t=1){let n=(550/Math.max(1,Number(e)||550))**4;return 11e-6*Math.max(0,Number.isFinite(t)?t:1)*n}function di({phase:e=`gas`,pathLengthM:t=.3,properties:n=null}={}){let r=Or(n,e)??nr,i=r/nr,a=Cr(e=>ui(e,i)),o=a*Math.max(0,t),s=Math.exp(-Math.min(80,o)),c=Nr(o),l=Sr(e=>.85+.15*(450/e)**4),u=Zn.map(e=>li(e,{absorptionCoefficientPerM:0,pathLengthM:t,reflectance:0,scatteringCoefficientPerM:ui(e,i),n:rr,k:0}));return Mr({metalness:0,roughness:.92,transmission:s,ior:rr,opacity:c,attenuationColor:[1,1,1],attenuationDistanceM:1/0,condensationScatter:0,internalScatter:a,scatteringCoefficientPerM:a,opticalDepth:o,absorptionCoefficientPerM:0,provenance:{status:`derived`,source:`dry-air-rayleigh-scattering-reference-composition`,method:`standard dry-air density + Rayleigh 1/lambda^4 molecular scattering -> optically thin transparent PBR row`,inputs:{phase:e,pathLengthM:t,densityKgPerM3:r,densityScale:i},validation:!1}},{baseColorSrgb:[l.r,l.g,l.b],renderModel:`gas-rayleigh-transparent-pbr`,spectralSamples:u})}function fi(e){return typeof e!=`string`||e.length===0?null:Ie(e[0].toUpperCase()+e.slice(1).toLowerCase())??null}function pi(e){return 2*(2*e+1)}function mi(e){return`${e.n}${`spdfg`[e.l]??`l${e.l}`}`}function hi(e){return Be(e).some(e=>e.l>=2&&e.occupancy>0)}function gi(e){let t=Be(e).map(e=>({...e})),n=(e,n)=>{let r=Math.max(e,n+1);for(;t.some(e=>e.n===r&&e.l===n);)r+=1;t.push({n:r,l:n,occupancy:0})};for(let e of[...t])if(!(e.occupancy<=0||e.l<2))for(let t of[e.l-1,e.l+1])t<0||t>4||n(e.n+1,t);return t.sort((e,t)=>e.n+e.l-(t.n+t.l)||e.n-t.n||e.l-t.l)}function _i(e,t={}){if(!hi(e))return[];let n=t.gridPointsN??900,r=t.rMaxBohr??42,i=t.maxScf??160,a=`${e}:${n}:${r}:${i}:so`;if(er.has(a))return er.get(a);let o=Kt(e,{scalarRelativistic:!0,spinOrbit:!0,configuration:gi(e),gridPointsN:n,rMaxBohr:r,maxScf:i}),s=o.orbitals.filter(e=>e.occupancy>0),c=o.orbitals.filter(e=>e.occupancy<pi(e.l)),l=s.reduce((e,t)=>Math.max(e,t.n),1),u=o.orbitals.filter(e=>e.l===1&&e.n===l).reduce((e,t)=>e+(t.occupancy||0),0),d=[];for(let e of s){if(e.l<2)continue;let t=Number.isFinite(e.energyJPlusHa),n=t?e.energyJPlusHa:e.energyHa,r=pi(e.l),i=Math.min(1,Math.max(0,e.occupancy/r)),a=!1;if(e.l===2&&e.occupancy>=r&&u===0){let r=o.orbitals.find(t=>t.l===0&&t.n===e.n+1),s=r&&r.occupancy||0;if(r&&r.n===l&&s>=1&&s<2){let o=1-s/2,c=e.l/(2*e.l+1),l=t&&Number.isFinite(e.energyJMinusHa)&&Math.abs(e.energyJPlusHa-e.energyJMinusHa)>1e-4?[{eHa:e.energyJPlusHa,frac:(e.l+1)/(2*e.l+1),sub:`(${2*e.l+1}/2)`},{eHa:e.energyJMinusHa,frac:e.l/(2*e.l+1),sub:`(${2*e.l-1}/2)`}]:[{eHa:n,frac:1,sub:t?`(${2*e.l+1}/2)`:``}];for(let t of l){if(!(r.energyHa>t.eHa))continue;let n=(r.energyHa-t.eHa)*Yn;if(!(n>0)||n>12)continue;let l=i*o*c*t.frac*5.2;l>0&&(d.push({from:`${mi(e)}${t.sub}`,to:`${r.n}sp(E_F)`,fromL:e.l,toL:1,occupancy:e.occupancy,targetOccupancy:s,rawEnergyEv:n,strengthWeight:l,isBlochSpConduction:!0}),a=!0)}}}for(let t of c){if(t.n===e.n&&t.l===e.l||Math.abs(t.l-e.l)!==1||t.energyHa<=n||a&&t.l===1&&t.n===e.n+1)continue;let r=(t.energyHa-n)*Yn;if(!(r>0)||r>12)continue;let o=t.l>e.l?(e.l+1)/(2*e.l+1):e.l/(2*e.l+1),s=Math.min(1,Math.max(0,1-t.occupancy/pi(t.l))),c=e.l>=2?1:.35,l=i*s*o*c;l>0&&d.push({from:mi(e),to:mi(t),fromL:e.l,toL:t.l,occupancy:e.occupancy,targetOccupancy:t.occupancy,rawEnergyEv:r,strengthWeight:l})}}let f=d.sort((e,t)=>e.rawEnergyEv-t.rawEnergyEv||t.strengthWeight-e.strengthWeight).slice(0,6);return er.set(a,f),f}function vi({atomicNumberZ:e,conductionElectronDensityPerM3:t,options:n={}}={}){if(!(e>0)||!(t>0))return[];let r=Math.max(0,t)*529177210903e-22**3,i=(3*Math.PI*Math.PI*r)**(1/3),a=Math.sqrt(4*i/Math.PI),o=.5*Yn*a*a,s=.5*Yn*i*i;return _i(e,n).map(e=>{let t=e.isBlochSpConduction?e.rawEnergyEv+.45*s:e.rawEnergyEv,n=t/Yn,r=Math.sqrt(1+(a/Math.sqrt(Math.max(n,1e-6)))**2),i=.04*o*Math.sqrt(Math.max(e.strengthWeight,0)),c=e.isBlochSpConduction?Math.max(.26,.14*t+.028*o*Math.sqrt(Math.max(e.strengthWeight,0))):Math.max(.22,.22*t+i);return{...e,energyEv:t,thomasFermiScreeningRatio:r,electronGasEnergyEv:o,bandBroadeningEv:i,thomasFermiWavevectorBohr:a,dampingEv:c}}).filter(e=>e.energyEv>.15&&e.energyEv<8).sort((e,t)=>e.energyEv-t.energyEv||t.strengthWeight-e.strengthWeight).slice(0,6)}const yi=1602176634e-28;function bi(e){return Math.sqrt(e*yi*yi/(88541878128e-22*91093837015e-41))}function xi(e,{plasmaEnergyEv:t,dampingEv:n,oscillators:r}){let i=[1,0];i=Qr(i,$r([t*t,0],[e*e,e*n]));for(let n of r||[]){let r=.36*t*t*n.strengthWeight;i=Zr(i,$r([r,0],[n.energyEv*n.energyEv-e*e,-n.dampingEv*e]))}return i}function Si(e,{atomicNumberZ:t=null,conductionElectronDensityPerM3:n,interbandOptions:r={},interbandOscillators:i=null}={}){let a=Xn*bi(n),o=a/30,s=Array.isArray(i)?i:t?vi({atomicNumberZ:t,conductionElectronDensityPerM3:n,options:r}):[];return ti(xi(1239.841984/e,{plasmaEnergyEv:a,dampingEv:o,oscillators:s}))}function Ci({atomicNumberZ:e=null,conductionElectronDensityPerM3:t,interbandOptions:n={},interbandOscillators:r=null}={}){if(!(t>0))return{r:.7,g:.7,b:.7,interbandOscillators:[]};let i=Array.isArray(r)?r:e?vi({atomicNumberZ:e,conductionElectronDensityPerM3:t,options:n}):[],a=Sr(r=>Si(r,{atomicNumberZ:e,conductionElectronDensityPerM3:t,interbandOptions:n,interbandOscillators:i}));return{r:a.r,g:a.g,b:a.b,plasmaRadPerS:bi(t),interbandOscillators:i}}function wi(e,{pathLengthM:t=.3,atomicNumberZ:n=null,interbandOptions:r={},interbandOscillators:i=null}={}){let a=Xn*bi(e),o=a/30,s=Array.isArray(i)?i:n?vi({atomicNumberZ:n,conductionElectronDensityPerM3:e,options:r}):[],c=e=>xi(1239.841984/e,{plasmaEnergyEv:a,dampingEv:o,oscillators:s}),l=e=>ti(c(e)),u=Cr(e=>ni(e,c(e))),d=Cr(l),f=u*Math.max(0,t),p=Nr(f),m=Math.exp(-Math.min(80,f)),h=Sr(l),g=Zn.map(e=>ri(e,c(e),t));return Mr({metalness:p>.5?1:p,roughness:.32,transmission:m,ior:null,opacity:p,attenuationColor:null,attenuationDistanceM:u>0?1/u:1/0,condensationScatter:0,internalScatter:0,opticalDepth:f,absorptionCoefficientPerM:u,reflectance:d,interbandOscillators:s,provenance:{status:`derived`,source:s.length?`scalar-relativistic-kohn-sham-drude-lorentz-skin-depth`:`drude-free-electron-skin-depth`,method:s.length?`conduction electron density + scalar-relativistic Kohn-Sham dipole-allowed interband transitions -> Drude-Lorentz complex index -> luminous skin-depth opacity`:`conduction electron density -> plasma frequency -> complex index -> luminous absorption coefficient -> Beer-Lambert opacity`,inputs:{atomicNumberZ:n,conductionElectronDensityPerM3:e,pathLengthM:t,damping:`omega_p/30`,oscillatorCount:s.length},validation:!1}},{baseColorSrgb:[h.r,h.g,h.b],renderModel:s.length?`conductor-drude-lorentz-relativistic-interband`:`conductor-drude-free-electron`,spectralSamples:g})}let Ti=null;function Ei(){if(Ti!=null)return Ti;let e=e=>$n([{Z:8,position:[0,0,0]},{Z:1,position:[0,0,e]}],2),t=1.83,n=.02,r=(e(1.85)-2*e(t)+e(t-n))/(n*n),i=529177210903e-22,a=r*43597447222071e-31/(i*i);return Ti=Math.sqrt(Math.max(a,0)/(15.999*1.008/17.007*16605390666e-37))/(2*Math.PI*29979245800),Ti}function Di(e){let t=Ei(),n=1e7/e,r=.001;for(let e=2;e<=9;e+=1){let i=e*t*(1-.02*e),a=.06*i,o=(n-i)/a;r+=120*.12**e*Math.exp(-o*o)}return r}function Oi({material:e,phase:t=`solid`,pathLengthM:n=3,conductionElectronDensityPerM3:r=null,properties:i=null}){if(t===`gas`&&i?.gasElectronicExcitationEv>0){let e=Ui({properties:i,pathLengthM:Math.min(n,.3)});if(e?.baseColorSrgb){let[t,n,r]=e.baseColorSrgb;return{r:t,g:n,b:r}}}if(t!==`gas`&&t!==`plasma`){let t=si(e,i);if(t)return oi(t.symbol)}if(r>0){let t=Ci({atomicNumberZ:fi(e),conductionElectronDensityPerM3:r});return{r:t.r,g:t.g,b:t.b}}if(e===`h2o`){let e=0,n=0;for(let t=380;t<=780;t+=5){let r=yr(t);e+=Di(t)*r,n+=r}let r=e/n,i=(t===`gas`?.03:t===`solid`?.6:1)/r;return Sr(e=>Math.exp(-Di(e)*i))}if(e===`air`)return Sr(e=>.85+.15*(450/e)**4);if(t===`gas`&&Number.isFinite(Number(i?.electronicGapEv))&&Number(i?.electronicGapEv)>0){let e=Ii({properties:i,phase:`gas`,pathLengthM:Math.min(n,.3)});if(e?.baseColorSrgb){let[t,n,r]=e.baseColorSrgb;return{r:t,g:n,b:r}}}if(t!==`gas`&&t!==`plasma`){if(Array.isArray(i?.intrinsicColorSrgb)&&i.intrinsicColorSrgb.length===3&&i.intrinsicColorSrgb.every(e=>Number.isFinite(e))){let[e,t,n]=i.intrinsicColorSrgb;return{r:e,g:t,b:n}}if(Number.isFinite(Number(i?.electronicGapEv))&&Number(i?.electronicGapEv)>0){let e=Ii({properties:i,phase:t,pathLengthM:n});if(e?.baseColorSrgb){let[t,n,r]=e.baseColorSrgb;return{r:t,g:n,b:r}}}}return{r:.7,g:.7,b:.7}}const ki=Object.freeze({waterLiquid:ir,waterIce:1.309,waterVapor:1.00025});function Ai(){let e=0,t=0;for(let n=380;n<=780;n+=5){let r=yr(n);e+=Di(n)*r,t+=r}let n=e/t,r=n>0?1/n:1e3,i=Sr(e=>Math.exp(-Di(e)*r));return{attenuationColor:[i.r,i.g,i.b],attenuationDistanceM:r}}function ji(e){let t=Number(e?.boilingPointK);if(Number.isFinite(t)&&t>0)return t;let n=Number(e?.transitions?.find(e=>e?.to===`gas`)?.temperatureK);return Number.isFinite(n)&&n>0?n:null}function Mi(e){let t=Number(e?.molarMassKgPerMol);if(!Number.isFinite(t)||!(t>0))return null;let n=Pi(e,`gas`);if(n>0)return n/t*602214076e15;let r=ji(e)||298.15;return 101325/(1380649e-29*Math.max(298.15,r))}function Ni(e,{properties:t,phase:n=`solid`}){let r=t?.electronicGapEv??t?.gasElectronicExcitationEv;if(typeof r!=`number`&&typeof r!=`string`||typeof r==`string`&&r.trim()===``)return null;let i=Number(r);if(!Number.isFinite(i)||i<0)return null;let a=1239.841984/e;if(a<=i)return 0;let o=t?.molarMassKgPerMol;if(!(o>0))return null;let s=Math.min(1,Math.max(0,(a-i)/Math.max(1,a)));if(n===`gas`){let e=Mi(t);if(!(e>0))return null;let n=Math.max(.5,i)*zi;return e*(Ri*Li/n)*s}let c=Or(t,n);if(!(c>0))return null;let l=c/o*602214076e15,u=(1/l)**(2/3);return .0072973525693*l*u*s}function Pi(e,t){let n=(e?.phases||[]).find(e=>e?.name===t),r=Number(n?.densityKgPerM3);return Number.isFinite(r)&&r>0?r:null}function Fi(e,t=`solid`){let n=Number(e?.ior??e?.refractiveIndex),r=1.4;if(Number.isFinite(n)&&n>1)r=n;else{let t=Number(e?.electronicGapEv??e?.gasElectronicExcitationEv);if(Number.isFinite(t)&&t>0){let e=13.6/(t+3.47);r=Math.max(1.05,Math.min(3.5,Math.sqrt(1+e*e)))}}if(t===`gas`){let t=Pi(e,`gas`)??Or(e,`gas`),n=Pi(e,`solid`)??Pi(e,`liquid`)??(Number(e?.densityKgPerM3)>0?Number(e.densityKgPerM3):null),i=t>0&&n>0&&t<n*.25?t/n:.001,a=(r*r-1)/(r*r+2),o=1+1.5*i*a;return Math.max(1.00005,Math.min(1.02,o))}return r}function Ii({properties:e,phase:t=`solid`,pathLengthM:n=.3}){if(Ni(500,{properties:e,phase:t})==null)return null;let r=n=>Ni(n,{properties:e,phase:t})??0,i=Cr(r),a=i*Math.max(0,n),o=Nr(a),s=Sr(e=>Math.exp(-r(e)*Math.max(0,n))),c=t!==`gas`&&Array.isArray(e?.intrinsicColorSrgb)&&e.intrinsicColorSrgb.length===3?e.intrinsicColorSrgb:[s.r,s.g,s.b],l=Fi(e,t),u=((l-1)/(l+1))**2,d=Zn.map(e=>li(e,{absorptionCoefficientPerM:r(e),pathLengthM:n,reflectance:u,n:l,k:0}));return Mr({metalness:0,roughness:t===`gas`?1:t===`liquid`?.1:.4,transmission:Math.min(1,Math.max(0,(1-u)*Math.exp(-Math.min(80,a)))),ior:l,opacity:o,attenuationColor:c,attenuationDistanceM:i>0?1/i:1/0,condensationScatter:0,internalScatter:0,opticalDepth:a,absorptionCoefficientPerM:i,provenance:{status:`derived`,source:`molecular-gap-geometric-absorption`,method:`electronic gap + formula density -> Herve-Vandamme dielectric index + geometric oscillator absorption -> Beer-Lambert opacity`,inputs:{electronicGapEv:e?.electronicGapEv??e?.gasElectronicExcitationEv,ior:l,pathLengthM:n,phase:t},validation:!1}},{baseColorSrgb:c,renderModel:`molecular-gap-pbr`,spectralSamples:d})}const Li=.001,Ri=2654e-9,zi=0xdbea32fbe840;function Bi(e,{excitationEv:t,numberDensityPerM3:n,bandSigmaEv:r,oscillatorStrength:i}){if(!(t>0)||!(n>0))return 0;let a=1239.841984/e,o=r>0?r:t/6,s=i>0?i:Li,c=o*zi,l=Ri*s/(Math.sqrt(2*Math.PI)*c),u=a-t;return n*l*Math.exp(-(u*u)/(2*o*o))}const Vi=1/(2*Math.sqrt(2*Math.LN2));function Hi(e,t){let n=t?.wavelengthNm,r=t?.crossSectionM2;if(!Array.isArray(n)||!Array.isArray(r)||n.length===0||n.length!==r.length)return null;let i=Number(e);if(!Number.isFinite(i))return null;if(i<=n[0])return Math.max(0,Number(r[0])||0);let a=n.length-1;if(i>=n[a])return Math.max(0,Number(r[a])||0);for(let e=1;e<n.length;e+=1){if(i>n[e])continue;let t=Number(n[e-1]),a=Number(n[e]),o=(i-t)/(a-t),s=Number(r[e-1])||0,c=Number(r[e])||0;return Math.max(0,s+(c-s)*o)}return Math.max(0,Number(r[a])||0)}function Ui({properties:e,pathLengthM:t=.3}){let n=e?.gasElectronicExcitationEv;if(!(n>0))return null;let r=Mi(e);if(!(r>0))return null;let i=e?.gasElectronicBandFwhmEv>0?e.gasElectronicBandFwhmEv*Vi:null,a=e?.gasElectronicOscillatorStrength??null,o=e?.gasElectronicAbsorptionCrossSection||null,s=Hi(450,o)!=null,c=s?e=>r*Hi(e,o):e=>Bi(e,{excitationEv:n,numberDensityPerM3:r,bandSigmaEv:i,oscillatorStrength:a}),l=Cr(c),u=l*Math.max(0,t),d=Nr(u),f=Math.exp(-Math.min(80,u)),p=1.0005,m=Sr(e=>Math.exp(-c(e)*Math.max(.01,t))),h=Zn.map(e=>li(e,{absorptionCoefficientPerM:c(e),pathLengthM:t,reflectance:((p-1)/2.0004999999999997)**2,n:p,k:0}));return Mr({metalness:0,roughness:1,transmission:f,ior:p,opacity:d,attenuationColor:[m.r,m.g,m.b],attenuationDistanceM:l>0?1/l:1/0,condensationScatter:0,internalScatter:0,opticalDepth:u,absorptionCoefficientPerM:l,provenance:{status:s?`reference-fallback`:`derived`,source:s?`measured-molecular-gas-absorption-cross-section`:`delta-scf-electronic-band-gas-absorption`,method:s?`measured wavelength-resolved molecular absorption cross section -> number-density extinction -> Beer-Lambert transmission and CIE color`:`electronic band centre (banked spectroscopic or ΔSCF) -> Gaussian Franck-Condon continuum (banked FWHM or E0/6) -> Thomas-Reiche-Kuhn cross-section (banked f or 1e-3 weak-continuum estimate) -> Beer-Lambert`,inputs:{gasElectronicExcitationEv:n,bandSigmaEv:i,oscillatorStrength:a,pathLengthM:t,numberDensityPerM3:r,absorptionCrossSectionDoi:s?o.doi:null,absorptionCrossSectionTemperatureK:s?o.temperatureK:null},validation:!1}},{baseColorSrgb:[m.r,m.g,m.b],renderModel:s?`molecular-gas-reference-cross-section-pbr`:`molecular-gas-electronic-band-absorption-pbr`,spectralSamples:h})}function Wi({material:e,phase:t=`liquid`,pathLengthM:n=.3,properties:r=null,conductionElectronDensityPerM3:i=null,opticalState:a=null}={}){if(t!==`gas`&&t!==`plasma`){let i=si(e,r);if(i)return ci(i,{phase:t,pathLengthM:n,marker:r.conductorOpticalConstants})}let o=i??r?.conductionElectronDensityPerM3??null;if(o>0)return wi(o,{pathLengthM:n,atomicNumberZ:fi(e),interbandOscillators:r?.opticalInterbandOscillators});if(e===`air`)return di({phase:t,pathLengthM:n,properties:r});if(e===`h2o`||e===`steam`||e===`ice`){let r=e===`steam`||t===`gas`,i=e===`ice`||t===`solid`,o=r?ki.waterVapor:i?ki.waterIce:ki.waterLiquid,s=((o-1)/(o+1))**2,c=Ai(),l=r?[1,1,1]:c.attenuationColor,u=r?c.attenuationDistanceM*50:c.attenuationDistanceM,d=1/u,f=d*Math.max(0,n),p=r?Xr({...a||{},pathLengthM:n}):null,m=p?.scatteringCoefficientPerM||0,h=f+(p?.opticalDepth||0),g=Math.exp(-Math.min(80,h)),_=Math.min(1,Math.max(0,(1-s)*g)),v=Nr(h),y=r?m>0?1:.9:i?.5:.08,b=r?`gas`:i?`solid`:`liquid`,x=m>0?Sr(e=>Yr(e,p)/Math.max(m,1e-30)):null,S=r?x?[x.r,x.g,x.b]:[1,1,1]:l,C=Zn.map(e=>li(e,{absorptionCoefficientPerM:r?Di(e)/50:Di(e),pathLengthM:n,reflectance:s,scatteringCoefficientPerM:r?Yr(e,p):0,n:o,k:0}));return Mr({metalness:0,roughness:y,transmission:_,ior:o,opacity:v,attenuationColor:l,attenuationDistanceM:u,condensationScatter:m,internalScatter:m,scatteringCoefficientPerM:m,dropletMicrophysics:p,opticalDepth:h,absorptionCoefficientPerM:d,provenance:{status:`derived`,source:m>0?`conserved-condensate-monodisperse-lorenz-mie-scattering`:`beer-lambert-oh-overtone-optical-depth`,method:m>0?`caller-supplied conserved condensed mass density + monodisperse radius -> size/refractive-index-dependent Lorenz-Mie sphere efficiencies with bounded lossless geometric-optics/diffraction asymptotic; saturation is diagnostic only`:`O-H overtone absorption -> luminous attenuation distance -> Beer-Lambert opacity/transmission`,inputs:{pathLengthM:n,phase:b,opticalState:a||null},validation:!1}},{baseColorSrgb:S,renderModel:r?m>0?`molecular-condensed-droplet-scattering-pbr`:`molecular-vapor-transparent-spectrum`:`molecular-transparent-beer-lambert-pbr`,spectralSamples:C})}if(t===`gas`){let e=Ui({properties:r,pathLengthM:n});if(e)return e}return Ii({properties:r,phase:t,pathLengthM:n})||Mr({metalness:0,roughness:.4,transmission:0,ior:1.4,opacity:0,attenuationColor:null,attenuationDistanceM:1/0,condensationScatter:0,internalScatter:0,opticalDepth:null,absorptionCoefficientPerM:null,blocked:!0,provenance:{status:`blocked`,source:`missing-optical-closure`,method:`no conduction density, water absorption model, or electronic-gap opacity available`,inputs:{material:e,phase:t},validation:!1}},{baseColorSrgb:[0,0,0],renderModel:`blocked-missing-optical-closure`,vertexColorPolicy:`blocked`,spectralSamples:[]})}function Gi(e={}){let t=Ar(e),n=Qn.get(t);if(n)return jr(n);let r=Wi(e);return Qn.set(t,jr(r)),jr(r)}function Ki(e,t){return e.debyeTemperatureK?et(t,{debyeTemperatureK:e.debyeTemperatureK,molarMassKgPerMol:e.molarMassKgPerMol,atomsPerFormula:e.atomsPerFormula}):e.cpJPerKgK*t}function qi(e,t){return Ki(e,t)-Ki(e,e.tLo)}function Ji(e,t){if(!e.debyeTemperatureK)return e.tLo+t/e.cpJPerKgK;let n=e.tLo,r=e.tHi;for(let i=0;i<80;i+=1){let i=.5*(n+r);qi(e,i)<t?n=i:r=i}return .5*(n+r)}const Yi=new WeakMap;function Xi(e){let t=Yi.get(e);if(t)return t;let n=ia(e);return Yi.set(e,n),n}const Zi=8.314462618;function Qi(e,t){if(!(Number.isFinite(e)&&e>0))throw TypeError(`Gas phase ${t} needs a molar mass for its internal-energy heat capacity`);return e}function $i(e,t){return Number.isFinite(e.cvJPerKgK)&&e.cvJPerKgK>0?e.cvJPerKgK:e.cpJPerKgK-Zi/Qi(t,e.name)}function ea(e,t){return e.to===`gas`?e.latentHeatJPerKg-Zi*e.temperatureK/Qi(t,e.to):e.latentHeatJPerKg}function ta(e,t,n){let r=ea(e,n);return{type:`plateau`,from:e.from,to:e.to,temperatureK:e.temperatureK,latentHeatJPerKg:r,enthalpyLatentHeatJPerKg:e.latentHeatJPerKg,eStart:t,eEnd:t+r}}function na(e,t,n,r){let i=0;for(let e of t){let t=e/Math.max(r,1e-9);t<60&&(i+=e/(Math.exp(t)-1))}return(e-Zi/n)*r+Zi*i/n}function ra(e,t,n,r,i){let a=e.gasVibrationsCm1.map(e=>e*1.4387768766),o=e.gasRigidRotorCpJPerKgK,s=e=>na(o,a,r,e),c=Math.min(n,Math.max(t+1,4e3)),l=[t];for(let e=1;e<=12;e+=1)l.push(t+(c-t)*e/12);n>c&&l.push(n);let u=[],d=i;for(let t=0;t<l.length-1;t+=1){let n=l[t],i=l[t+1],a=s(i)-s(n),o={type:`phase`,phase:e.name,tLo:n,tHi:i,cpJPerKgK:a/(i-n),debyeTemperatureK:null,molarMassKgPerMol:r,atomsPerFormula:1,gasVibrationalSubSegment:!0,eStart:d};d+=a,o.eEnd=d,u.push(o)}return u}function ia(e){let t=e.phases||[],n=e.transitions||[],r=e.molarMassKgPerMol,i=e.atomsPerFormula??1,a=[],o=0;for(let e=0;e<t.length;e+=1){let s=t[e],c=s.temperatureRange[0],l=e<n.length?n[e].temperatureK:s.temperatureRange[1];if(s.name===`gas`&&Array.isArray(s.gasVibrationsCm1)&&s.gasVibrationsCm1.length>0&&Number.isFinite(s.gasRigidRotorCpJPerKgK)&&s.gasRigidRotorCpJPerKgK>0&&Number.isFinite(r)&&r>0){let t=ra(s,c,l,r,o);if(a.push(...t),o=t[t.length-1].eEnd,e<n.length){let t=ta(n[e],o,r);o=t.eEnd,a.push(t)}continue}let u={type:`phase`,phase:s.name,tLo:c,tHi:l,cpJPerKgK:s.name===`gas`?$i(s,r):s.cpJPerKgK,debyeTemperatureK:s.debyeTemperatureK||null,molarMassKgPerMol:r,atomsPerFormula:i,eStart:o};if(o+=qi(u,l),u.eEnd=o,a.push(u),e<n.length){let t=ta(n[e],o,r);o=t.eEnd,a.push(t)}}return a}function aa(e,t){let n=Number(t);if(!Number.isFinite(n))throw TypeError(`temperatureK must be finite`);let r=Xi(e);for(let e of r)if(e.type===`phase`&&n<=e.tHi){let t=Math.max(n,e.tLo);return e.eStart+qi(e,t)}let i=r[r.length-1];return i.type===`phase`?i.eStart+qi(i,n):i.eEnd}function oa(e,t){return function(n){e.info=n,typeof t==`function`&&t(n)}}const sa=new WeakMap;function ca(e){return typeof WeakRef==`function`?new WeakRef(e):{deref:()=>e}}function la(e,t,n){if(!e||typeof e!=`object`)return;e.info=t;let r=e.notify;if(typeof r==`function`)try{r(t)}catch(e){if(!n)return;queueMicrotask(()=>{try{r(e)}catch{}})}}function ua(e,t,n=null){if(!e?.lost?.then||!t||typeof t!=`object`)return!1;typeof n==`function`&&Object.defineProperty(t,"notify",{value:n,writable:!0,configurable:!0,enumerable:!1});let r=sa.get(e);if(!r){r={watchers:new Set,lost:!1,lostInfo:null,lostFulfilled:!0,nextPruneSize:256},sa.set(e,r);let t=e=>t=>{r.lost=!0,r.lostInfo=t,r.lostFulfilled=e;let n=[...r.watchers];r.watchers.clear();for(let r of n)la(r.deref(),t,e)};Promise.resolve(e.lost).then(t(!0),t(!1))}if(r.lost)return queueMicrotask(()=>la(t,r.lostInfo,r.lostFulfilled)),!0;if(r.watchers.add(ca(t)),r.watchers.size>r.nextPruneSize){for(let e of r.watchers)e.deref()||r.watchers.delete(e);r.nextPruneSize=Math.max(256,r.watchers.size*2)}return!0}const da=new WeakMap;function fa(e,t,n){if(!e?.lost?.then||!t||typeof t!=`object`||typeof n!=`function`)return!1;let r=ca(t),i={info:null};Object.defineProperty(i,"notify",{value:e=>{let t=r.deref();t&&n(t,e)},writable:!0,configurable:!0,enumerable:!1});let a=da.get(t);return a||(a=[],da.set(t,a)),a.push(i),ua(e,i)}const pa=4*1024*1024*1024-4,ma=`timestamp-query`;function ha(e){let t=Number(e);return Number.isFinite(t)&&t>0?t:0}function ga(e=0){let t=ha(e);return t>=12?`canonical-12+`:t>=8?`compact-8`:`blocked`}function _a(e=null){let t=e?.limits||e||{},n=ha(t.maxStorageBuffersPerShaderStage),r=ha(t.maxBufferSize),i=ha(t.maxStorageBufferBindingSize),a=n>=8?Math.min(n,16):n>0?n:12,o={maxStorageBuffersPerShaderStage:a};return r>268435456&&(o.maxBufferSize=Math.min(r,pa)),i>134217728&&(o.maxStorageBufferBindingSize=Math.min(i,pa)),{requiredLimits:o,storageBindingTier:ga(n||a),adapterLimits:{maxStorageBuffersPerShaderStage:n||null,maxBufferSize:r||null,maxStorageBufferBindingSize:i||null}}}function va(e=null){let t=e?.features||e;if(!t)return[];try{return[...t].map(e=>String(e))}catch{return[]}}function ya(e=null,{timestampProfilingRequested:t=!1}={}){let n=va(e),r=n.includes(ma);return{adapterFeatures:n,requiredFeatures:t&&r?[ma]:[],timestampProfilingRequested:t===!0,timestampQuerySupported:r,timestampQueryStatus:t?r?`timestamp-query-supported-and-requested`:`timestamp-query-unsupported-by-adapter`:r?`timestamp-query-supported-not-requested`:`timestamp-query-unsupported-not-requested`}}const ba=new WeakSet;function xa(e,{label:t=`ulg-webgpu`}={}){if(!e||typeof e.addEventListener!=`function`||ba.has(e))return!1;ba.add(e);try{return e.addEventListener(`uncapturederror`,e=>{let n=String(e?.error?.message??e?.error??e??`unknown-webgpu-error`),r=globalThis.__ulgWebGpuUncapturedErrors??=[];r.push({label:t,message:n.slice(0,500),timestampMs:Date.now()}),r.length>32&&r.splice(0,r.length-32),typeof console?.error==`function`&&console.error(`[ULG WebGPU uncapturederror:${t}]`,n)}),!0}catch{return!1}}function Sa(e=null,{timestampProfilingRequested:t=!1}={}){let{requiredLimits:n}=_a(e),{requiredFeatures:r}=ya(e,{timestampProfilingRequested:t}),i={};return Object.keys(n).length>0&&(i.requiredLimits=n),r.length>0&&(i.requiredFeatures=r),Object.keys(i).length>0?i:void 0}const Ca=`peercompute.ulg.material-property-bank.warm-input.v0`,wa=`peercompute.ulg.material-property-bank.gpu-warm-input-table.v0`,Ta=`peercompute.ulg.material-property-bank.particle-size-packing-table.v0`,Ea=Object.freeze([`materialId:f32`,`atomicNumber:f32`,`temperatureK:f32`,`pressurePa:f32`,`targetNeighborCount:f32`,`phaseCount:f32`,`baseColorSrgbR:f32`,`baseColorSrgbG:f32`,`baseColorSrgbB:f32`,`metalness:f32`,`roughness:f32`,`ior:f32`,`strictSourceOfTruth:f32`,`status:f32`,`pad0:f32`,`pad1:f32`]),Da=Object.freeze([`roleId:f32`,`materialId:f32`,`temperatureK:f32`,`pressurePa:f32`,`particlesPerEdge:f32`,`spacingM:f32`,`volumeEquivalentParticleRadiusM:f32`,`restVolumeM3:f32`,`densityKgPerM3:f32`,`targetNeighborCount:f32`,`smoothingLengthM:f32`,`strictSourceOfTruth:f32`,`status:f32`,`crystalPackingFraction:f32`,`crystalCoordinationNumber:f32`,`crystalAtomsPerConventionalCell:f32`]),Oa=Object.freeze({ready:1,missingRoleWarmInput:255}),ka=Object.freeze({drop:1,base:2}),Aa=new Set([`precomputed-json-bank`,`reference-fallback`,`reduced-estimate`,`exact-constant`]);function W(e,t=0){let n=Number(e);return Number.isFinite(n)?n:t}function ja(e){return JSON.parse(JSON.stringify(e))}function Ma(e){let t=e?.roles||{};return Object.entries(t).filter(([,e])=>e?.schema===Ca).sort(([e],[t])=>String(e).localeCompare(String(t)))}function Na(){return{schema:wa,status:`material-bank-gpu-warm-input-table-empty`,rowLayout:[...Ea],rowStrideFloats:Ea.length,rowStrideBytes:Ea.length*Float32Array.BYTES_PER_ELEMENT,rows:new Float32Array,rowCount:0,metadata:[],strictSourceOfTruth:!1,scientificValidation:!1,materialValidation:!1,fullPhysicsValidation:!1}}function Pa(){return{schema:Ta,status:`material-bank-particle-size-packing-empty`,rowLayout:[...Da],rowStrideFloats:Da.length,rowStrideBytes:Da.length*Float32Array.BYTES_PER_ELEMENT,rows:new Float32Array,rowCount:0,metadata:[],strictSourceOfTruth:!1,scientificValidation:!1,materialValidation:!1,fullPhysicsValidation:!1}}function Fa(e){if(typeof e!=`string`)return null;let t=e.trim();return/^[A-Za-z]{1,3}$/.test(t)?`${t[0].toUpperCase()}${t.slice(1).toLowerCase()}`:t||null}function Ia(e){if(e?.schema!==`peercompute.ulg.material-property-bank.element.v0`)throw TypeError(`material property bank record has an unknown schema`);if(!Number.isInteger(e.atomicNumber)||e.atomicNumber<1||e.atomicNumber>118)throw RangeError(`material property bank record has invalid atomic number: ${e.atomicNumber}`);if(!Array.isArray(e.phases)||e.phases.length===0)throw Error(`${e.symbol||`element`} material property bank record has no phases`);if(!Array.isArray(e.provenance)||e.provenance.length===0)throw Error(`${e.symbol||`element`} material property bank record has no provenance`);for(let t of e.provenance){if(!Aa.has(t.status))throw Error(`${e.symbol} material property bank provenance has unknown status: ${t.status}`);for(let n of[`family`,`source`,`method`,`units`,`referenceState`])if(typeof t[n]!=`string`||t[n].length===0)throw Error(`${e.symbol} material property bank provenance missing ${n}`)}return!0}function La(e){if(e?.schema!==`peercompute.ulg.material-property-bank.element-crystal-structure.v0`)throw TypeError(`material crystal structure record has an unknown schema`);if(Fa(e.symbol)!==e.symbol)throw Error(`material crystal structure record has invalid symbol: ${e.symbol}`);if(e.phase!==`solid`)throw Error(`${e.symbol} material crystal structure has unsupported phase: ${e.phase}`);if(typeof e.structureKey!=`string`||e.structureKey.length===0)throw Error(`${e.symbol} material crystal structure has no structureKey`);let t=e.latticeConstants||{};for(let n of[`aAngstrom`,`bAngstrom`,`cAngstrom`,`alphaDeg`,`betaDeg`,`gammaDeg`])if(!Number.isFinite(Number(t[n]))||Number(t[n])<=0)throw Error(`${e.symbol} material crystal structure has invalid lattice constant ${n}`);let n=e.unitCell||{};for(let t of[`atomsPerConventionalCell`,`densityKgPerM3`])if(!Number.isFinite(Number(n[t]))||Number(n[t])<=0)throw Error(`${e.symbol} material crystal structure has invalid unit-cell ${t}`);if(!Number.isFinite(Number(n.packingFraction))||n.packingFraction<=0||n.packingFraction>1)throw Error(`${e.symbol} material crystal structure has invalid packingFraction`);let r=e.validity||{};for(let t of[`temperatureRangeK`,`pressureRangePa`]){let n=r[t];if(!Array.isArray(n)||n.length!==2||!n.every(e=>Number.isFinite(Number(e))))throw Error(`${e.symbol} material crystal structure has invalid ${t}`);if(Number(n[0])>Number(n[1]))throw Error(`${e.symbol} material crystal structure has descending ${t}`)}if(!Array.isArray(e.provenance)||e.provenance.length===0)throw Error(`${e.symbol} material crystal structure has no provenance`);for(let t of e.provenance){if(!Aa.has(t.status))throw Error(`${e.symbol} material crystal structure provenance has unknown status: ${t.status}`);for(let n of[`family`,`source`,`method`,`units`,`referenceState`])if(typeof t[n]!=`string`||t[n].length===0)throw Error(`${e.symbol} material crystal structure provenance missing ${n}`)}return!0}function Ra(e){if(e?.schema!==`peercompute.ulg.material-property-bank.elements.v0`)throw TypeError(`material property bank has an unknown schema`);if(!Number.isInteger(e.schemaVersion))throw RangeError(`material property bank schemaVersion must be an integer`);if(e.schemaVersion!==1)throw RangeError(`unsupported material property bank schemaVersion: ${e.schemaVersion}`);let t=(e.records||[]).map(e=>(Ia(e),ja(e))),n=new Map,r=new Map;for(let e of t){if(n.has(e.symbol))throw Error(`duplicate material property bank symbol: ${e.symbol}`);if(r.has(e.atomicNumber))throw Error(`duplicate material property bank atomic number: ${e.atomicNumber}`);n.set(e.symbol,e),r.set(e.atomicNumber,e)}return{schema:e.schema,schemaVersion:e.schemaVersion,bankFamily:e.bankFamily,generatorFingerprint:e.generatorFingerprint,generatedAt:e.generatedAt||null,recordCount:t.length,records:t,bySymbol:n,byAtomicNumber:r,strictSourceOfTruth:!1,provenanceMode:`precomputed-json-bank-warm-input`}}function za(e){if(e?.schema!==`peercompute.ulg.material-property-bank.element-crystal-structures.v0`)throw TypeError(`material crystal structure bank has an unknown schema`);if(!Number.isInteger(e.schemaVersion))throw RangeError(`material crystal structure bank schemaVersion must be an integer`);if(e.schemaVersion!==1)throw RangeError(`unsupported material crystal structure bank schemaVersion: ${e.schemaVersion}`);let t=(e.records||[]).map(e=>(La(e),ja(e))),n=new Map,r=new Map;for(let e of t){if(r.has(e.structureKey))throw Error(`duplicate material crystal structure key: ${e.structureKey}`);let t=Fa(e.symbol),i=n.get(t)||[];i.push(e),n.set(t,i),r.set(e.structureKey,e)}for(let e of n.values())e.sort((e,t)=>String(e.structureKey).localeCompare(String(t.structureKey)));return{schema:e.schema,schemaVersion:e.schemaVersion,bankFamily:e.bankFamily,generatorFingerprint:e.generatorFingerprint,generatedAt:e.generatedAt||null,recordCount:t.length,records:t,bySymbol:n,byStructureKey:r,strictSourceOfTruth:!1,provenanceMode:`precomputed-json-bank-crystal-warm-input`}}function Ba(e,t){let n=e?.bySymbol instanceof Map?e:Ra(e);return n.bySymbol.get(t)||n.bySymbol.get(Fa(t))||null}function Va(e,t,{phase:n=null}={}){let r=(e?.bySymbol instanceof Map&&e?.byStructureKey instanceof Map?e:za(e)).bySymbol.get(Fa(t))||[];return n?r.filter(e=>e.phase===n):r}function Ha(e,{temperatureK:t=e?.referenceState?.temperatureK,pressurePa:n=e?.referenceState?.pressurePa,bankFamily:r=null,bankSchemaVersion:i=null,generatorFingerprint:a=null}={}){return Ia(e),{schema:Ca,status:`material-property-bank-warm-input-ready`,strictSourceOfTruth:!1,material:e.symbol,atomicNumber:e.atomicNumber,schemaVersion:1,bankFamily:r,bankSchemaVersion:i,bankRecordSchema:e.schema,temperatureK:W(t,e.referenceState.temperatureK),pressurePa:W(n,e.referenceState.pressurePa),phaseCount:e.phases.length,targetNeighborCount:e.mechanics.targetNeighborCount,spacingPolicy:e.mechanics.spacingPolicy||null,pbr:ja(e.opticalPbr),provenance:{source:`precomputed-json-bank`,generatorFingerprint:a,entries:ja(e.provenance)}}}function Ua(e){if(e?.identityMode===`initial-bodies`||Array.isArray(e?.bodies))return Za({initialBodies:e.bodies,materialPropertyBankWarmInputs:e});let t=Ma(e);if(t.length===0)return Na();let n=[],r=[];for(let[e,i]of t){let t=i.pbr||{},a=Array.isArray(t.baseColorSrgb)?t.baseColorSrgb:[0,0,0];n.push(W(i.atomicNumber),W(i.atomicNumber),W(i.temperatureK),W(i.pressurePa),W(i.targetNeighborCount),W(i.phaseCount),W(a[0]),W(a[1]),W(a[2]),W(t.metalness),W(t.roughness),t.ior==null?1:W(t.ior,1),+(i.strictSourceOfTruth===!0),Oa.ready,0,0),r.push({role:e,material:i.material,requestedMaterial:i.requestedMaterial??null,materialId:i.atomicNumber,atomicNumber:i.atomicNumber,temperatureK:i.temperatureK,pressurePa:i.pressurePa,targetNeighborCount:i.targetNeighborCount,spacingPolicy:i.spacingPolicy??null,bankFamily:i.bankFamily??null,bankSchemaVersion:i.bankSchemaVersion??null,generatorFingerprint:i.provenance?.generatorFingerprint??null,strictSourceOfTruth:!1,status:`ready`})}return{schema:wa,status:`material-bank-gpu-warm-input-table-ready`,rowLayout:[...Ea],rowStrideFloats:Ea.length,rowStrideBytes:Ea.length*Float32Array.BYTES_PER_ELEMENT,rows:Float32Array.from(n),rowCount:n.length/Ea.length,metadata:r,strictSourceOfTruth:!1,scientificValidation:!1,materialValidation:!1,fullPhysicsValidation:!1}}function Wa(e){if(Array.isArray(e?.bodies))return Qa({initialParticleSpacing:e});let t=e?.materialPropertyBankWarmInputs,n=Ma(t);if(n.length===0)return Pa();let r=[],i=[],a=e?.materialPropertyCrystalStructureWarmInputs?.roles||{};for(let[t,o]of n){let n=e?.[t]||{},s=a[t]||null,c=s?.unitCell||{};r.push(ka[t]??0,W(o.atomicNumber),W(o.temperatureK),W(o.pressurePa),W(n.particlesPerEdge),W(n.spacingM),W(n.volumeEquivalentParticleRadiusM),W(n.restVolumeM3),W(n.densityKgPerM3),W(o.targetNeighborCount),W(e?.smoothingLengthM),+(o.strictSourceOfTruth===!0),Oa.ready,W(c.packingFraction),W(c.coordinationNumber),W(c.atomsPerConventionalCell)),i.push({role:t,roleId:ka[t]??0,material:o.material,requestedMaterial:o.requestedMaterial??null,materialId:o.atomicNumber,particlesPerEdge:W(n.particlesPerEdge),spacingM:W(n.spacingM),volumeEquivalentParticleRadiusM:W(n.volumeEquivalentParticleRadiusM),restVolumeM3:W(n.restVolumeM3),densityKgPerM3:W(n.densityKgPerM3),targetNeighborCount:o.targetNeighborCount,smoothingLengthM:W(e?.smoothingLengthM),crystalStructureKey:s?.structureKey??null,crystalStructureStatus:s?.status??null,crystalPackingFraction:W(c.packingFraction),crystalCoordinationNumber:W(c.coordinationNumber),crystalAtomsPerConventionalCell:W(c.atomsPerConventionalCell),strictSourceOfTruth:!1,status:`ready`})}return{schema:Ta,status:`material-bank-particle-size-packing-ready`,rowLayout:[...Da],rowStrideFloats:Da.length,rowStrideBytes:Da.length*Float32Array.BYTES_PER_ELEMENT,rows:Float32Array.from(r),rowCount:r.length/Da.length,metadata:i,strictSourceOfTruth:!1,scientificValidation:!1,materialValidation:!1,fullPhysicsValidation:!1}}function Ga(e,t=null){let n=Array.isArray(e)?e:Array.isArray(e?.bodies)?e.bodies:Array.isArray(t?.bodies)?t.bodies:[],r=new Set,i=new Set;return n.map((e,t)=>{let n=String(e?.id??e?.bodyId??``).trim(),a=Math.round(W(e?.domainId,0));if(!n)throw TypeError(`initial body at index ${t} has no stable id`);if(!(a>0))throw RangeError(`initial body '${n}' has no positive domain id`);if(r.has(n))throw Error(`initial body id '${n}' is duplicated`);if(i.has(a))throw Error(`initial body domain id '${a}' is duplicated`);return r.add(n),i.add(a),{...e,id:n,domainId:a,bodyOrder:t,role:e?.legacyRole||n}})}function Ka(e){let t=e?.byBodyId;return t instanceof Map?t:t&&typeof t==`object`?new Map(Object.entries(t)):new Map((e?.bodies||[]).map(e=>[String(e?.bodyId??e?.id??``).trim(),e]))}function qa(e,t){let n=e?.byBodyId;if(n instanceof Map&&n.has(t.id))return n.get(t.id);if(n&&typeof n==`object`&&n[t.id])return n[t.id];if(Array.isArray(e?.bodies)){let n=e.bodies.find(e=>String(e?.bodyId??e?.id??``).trim()===t.id);if(n)return n.warmInput??n}let r=e?.roles;return r&&typeof r==`object`?r[t.id]??r[`body:${t.id}`]??(t.legacyRole?r[t.legacyRole]:null)??null:null}function Ja({body:e,plan:t,warmInputs:n}){let r=t?.materialPropertyBankWarmInput??qa(n,e)??null;return r?.schema===`peercompute.ulg.material-property-bank.warm-input.v0`?r:null}function Ya({body:e,plan:t,crystalWarmInputs:n}){return t?.materialPropertyCrystalStructureWarmInput??qa(n,e)??null}function Xa(e){if(!Array.isArray(e)||e.length!==3)return W(e,0);let t=e.reduce((e,t)=>e*Math.max(0,W(t,0)),1);return t>0?Math.cbrt(t):0}function Za({initialBodies:e=null,initialParticleSpacing:t=null,materialPropertyBankWarmInputs:n=t?.materialPropertyBankWarmInputs??null}={}){let r=Ga(e,t),i=Ka(t),a=r.map(e=>({body:e,warmInput:Ja({body:e,plan:i.get(e.id),warmInputs:n})})).filter(e=>e.warmInput);if(a.length===0)return Na();let o=[],s=[];for(let{body:e,warmInput:t}of a){let n=t.pbr||{},r=Array.isArray(n.baseColorSrgb)?n.baseColorSrgb:[0,0,0];o.push(W(t.atomicNumber),W(t.atomicNumber),W(t.temperatureK),W(t.pressurePa),W(t.targetNeighborCount),W(t.phaseCount),W(r[0]),W(r[1]),W(r[2]),W(n.metalness),W(n.roughness),n.ior==null?1:W(n.ior,1),+(t.strictSourceOfTruth===!0),Oa.ready,0,0),s.push({role:e.role,bodyId:e.id,domainId:e.domainId,bodyOrder:e.bodyOrder,material:t.material,requestedMaterial:t.requestedMaterial??e.material??null,materialId:t.atomicNumber,atomicNumber:t.atomicNumber,temperatureK:t.temperatureK,pressurePa:t.pressurePa,targetNeighborCount:t.targetNeighborCount,spacingPolicy:t.spacingPolicy??null,bankFamily:t.bankFamily??null,bankSchemaVersion:t.bankSchemaVersion??null,generatorFingerprint:t.provenance?.generatorFingerprint??null,identityAuthority:`initial-body-domain-id`,strictSourceOfTruth:!1,status:`ready`})}return{schema:wa,status:`material-bank-gpu-warm-input-table-ready`,rowLayout:[...Ea],rowStrideFloats:Ea.length,rowStrideBytes:Ea.length*Float32Array.BYTES_PER_ELEMENT,rows:Float32Array.from(o),rowCount:o.length/Ea.length,metadata:s,identityMode:`initial-bodies`,strictSourceOfTruth:!1,scientificValidation:!1,materialValidation:!1,fullPhysicsValidation:!1}}function Qa({initialBodies:e=null,initialParticleSpacing:t=null,materialPropertyBankWarmInputs:n=t?.materialPropertyBankWarmInputs??null,materialPropertyCrystalStructureWarmInputs:r=t?.materialPropertyCrystalStructureWarmInputs??null}={}){let i=Ga(e,t),a=Ka(t),o=i.map(e=>{let t=a.get(e.id);if(!t)throw Error(`initial body '${e.id}' has no particle plan`);return{body:e,plan:t,warmInput:Ja({body:e,plan:t,warmInputs:n}),crystalWarmInput:Ya({body:e,plan:t,crystalWarmInputs:r})}}).filter(e=>e.warmInput);if(o.length===0)return Pa();let s=[],c=[];for(let{body:e,plan:n,warmInput:r,crystalWarmInput:i}of o){let a=i?.unitCell||{},o=Array.isArray(n.particlesPerEdge)?n.particlesPerEdge.map(e=>Math.max(0,Math.round(W(e,0)))):[W(n.particlesPerEdge,0)],l=Array.isArray(n.spacingByAxisM)?n.spacingByAxisM.map(e=>W(e,0)):[],u=W(n.representativeCellPitchM??n.spacingM,0),d=W(n.volumeEquivalentParticleRadiusM??n.visualParticleRadiusM,0),f=W(n.targetNeighborCount,W(r.targetNeighborCount,0)),p=W(t?.smoothingLengthM,W(n.targetSmoothingLengthM,0));s.push(e.domainId,W(r.atomicNumber),W(r.temperatureK,n.temperatureK),W(r.pressurePa,n.pressurePa),Xa(o),u,d,W(n.restVolumeM3??n.visualRestVolumeM3),W(n.densityKgPerM3),f,p,+(r.strictSourceOfTruth===!0),Oa.ready,W(a.packingFraction),W(a.coordinationNumber),W(a.atomsPerConventionalCell)),c.push({role:e.role,roleId:e.domainId,bodyId:e.id,domainId:e.domainId,bodyOrder:e.bodyOrder,material:r.material,requestedMaterial:r.requestedMaterial??e.material??null,materialId:r.atomicNumber,particlesPerEdge:o,representativeParticlesPerEdge:Xa(o),particleCount:W(n.particleCount),spacingM:u,spacingByAxisM:l,volumeEquivalentParticleRadiusM:d,restVolumeM3:W(n.restVolumeM3??n.visualRestVolumeM3),mechanicsRestVolumeM3:W(n.mechanicsRestVolumeM3,n.continuumCellVolumeM3),densityKgPerM3:W(n.densityKgPerM3),targetNeighborCount:f,smoothingLengthM:p,crystalStructureKey:i?.structureKey??null,crystalStructureStatus:i?.status??null,crystalPackingFraction:W(a.packingFraction),crystalCoordinationNumber:W(a.coordinationNumber),crystalAtomsPerConventionalCell:W(a.atomsPerConventionalCell),identityAuthority:`initial-body-domain-id`,strictSourceOfTruth:!1,status:`ready`})}return{schema:Ta,status:`material-bank-particle-size-packing-ready`,rowLayout:[...Da],rowStrideFloats:Da.length,rowStrideBytes:Da.length*Float32Array.BYTES_PER_ELEMENT,rows:Float32Array.from(s),rowCount:s.length/Da.length,metadata:c,identityMode:`initial-bodies`,strictSourceOfTruth:!1,scientificValidation:!1,materialValidation:!1,fullPhysicsValidation:!1}}const $a=c.length,eo=f.length;s.length,h.length;const to=c,no=f;new Float32Array(eo);const ro=`
struct OpticalMaterialRecord {
  material_id: f32,
  phase_id: f32,
  spectral_offset: f32,
  spectral_count: f32,
  base_color_linear: vec3<f32>,
  metalness: f32,
  roughness: f32,
  transmission: f32,
  opacity: f32,
  ior: f32,
  attenuation_linear: vec3<f32>,
  attenuation_distance_m: f32,
  absorption_coefficient_per_m: f32,
  scattering_coefficient_per_m: f32,
  render_model_id: f32,
  vertex_color_policy_id: f32,
  optical_depth: f32,
  blocked: f32,
  status: f32,
  optical_state_id: f32,
};

struct OpticalSpectralSample {
  wavelength_nm: f32,
  reflectance: f32,
  transmittance: f32,
  absorption_coefficient_per_m: f32,
  scattering_coefficient_per_m: f32,
  n: f32,
  k: f32,
  pad0: f32,
};
`;globalThis.GPUBufferUsage?.MAP_READ,globalThis.GPUBufferUsage?.COPY_SRC,globalThis.GPUBufferUsage?.COPY_DST,globalThis.GPUBufferUsage?.STORAGE,globalThis.GPUBufferUsage?.UNIFORM,globalThis.GPUMapMode?.READ;const io=Object.freeze({unknown:0,solid:1,liquid:2,gas:3,plasma:4}),ao=Object.freeze({"material-pbr":1,"particle-diagnostic":2,blocked:255}),oo=Object.freeze({"conductor-drude-lorentz-relativistic-interband":1,"molecular-transparent-beer-lambert-pbr":2,"molecular-vapor-transparent-spectrum":3,"molecular-gap-pbr":4,"rayleigh-gas-transparent-spectrum":5,"conductor-drude-free-electron":6,"molecular-condensed-droplet-scattering-pbr":7,"conductor-reference-complex-index":8,"molecular-gas-reference-cross-section-pbr":9,"molecular-gas-electronic-band-absorption-pbr":10,"blocked-missing-optical-closure":255});function G(e,t=0){let n=Number(e);return Number.isFinite(n)?n:t}function so(e,t=0){let n=Number(e);return Number.isFinite(Math.fround(n))?n:t}function co(e){let t=Math.max(0,Math.min(1,G(e)));return t<=.04045?t/12.92:((t+.055)/1.055)**2.4}function lo(e,t=[0,0,0]){let n=Array.isArray(e)?e:t;return[co(n[0]),co(n[1]),co(n[2])]}function uo(e){return io[e]??io.unknown}function fo(e,t){return e[t]??0}function po(e){return typeof e==`string`?e:e?.material||e?.renderKey||null}function mo(e){return typeof e!=`string`||e.length===0?null:`${e[0].toUpperCase()}${e.slice(1).toLowerCase()}`}function ho(e){let t=2166136261;for(let n of String(e))t^=n.charCodeAt(0),t=Math.imul(t,16777619)>>>0;return 1e3+t%8e6}function go(e){let t=Number(e);return Number.isFinite(t)?t.toPrecision(10):String(e??`null`)}function _o(e){if(!e||typeof e!=`object`)return`default`;let t=Object.keys(e).filter(t=>e[t]!=null).sort().map(t=>{let n=e[t];return n&&typeof n==`object`?`${t}:{${_o(n)}}`:`${t}:${go(n)}`});return t.length>0?t.join(`|`):`default`}function vo(e){let t=_o(e);return t==="default"?0:ho(`optical-state:${t}`)}function yo(e){let t=mo(e);return(t?Ie(t):null)??ho(String(e||`unknown`).toLowerCase())}function bo(e){return typeof e==`string`?`unknown`:e?.phase||`unknown`}function xo(e){return typeof e==`object`&&e&&e.opticalState||null}function So(e,t=xo(e)){let n=typeof e==`object`&&e?Number(e.opticalStateId):NaN;return Number.isFinite(n)?n:vo(t)}function Co(e){return[G(e?.wavelengthNm),G(e?.reflectance),G(e?.transmittance),G(e?.absorptionCoefficientPerM),G(e?.scatteringCoefficientPerM),G(e?.n),G(e?.k),0]}function wo(e,t){if(t.length!==$a)throw Error(`Optical GPU record must be ${$a} floats`);e.push(...t)}function To(e){return Ea.findIndex(t=>String(t).split(`:`)[0]===e)}const Eo=Object.freeze({materialId:To(`materialId`),baseColorSrgbR:To(`baseColorSrgbR`),baseColorSrgbG:To(`baseColorSrgbG`),baseColorSrgbB:To(`baseColorSrgbB`),metalness:To(`metalness`),roughness:To(`roughness`),ior:To(`ior`),strictSourceOfTruth:To(`strictSourceOfTruth`),status:To(`status`)});function Do(e,t,n,r=0){let i=Eo[n];return i>=0?G(e[t+i],r):r}function Oo(e=null){let t=new Map,n=new Map;if(e?.schema!==`peercompute.ulg.material-property-bank.gpu-warm-input-table.v0`)return{byMaterialId:t,byMaterialKey:n,sourceRowCount:0};let r=e.rows instanceof Float32Array?e.rows:new Float32Array,i=Math.max(1,Math.round(G(e.rowStrideFloats,Ea.length))),a=Math.max(0,Math.min(Math.round(G(e.rowCount,0)),Math.floor(r.length/i)));for(let o=0;o<a;o+=1){let a=o*i,s=e.metadata?.[o]||{},c=Do(r,a,`status`,s.status===`ready`?Oa.ready:0);if(Math.round(c)!==Oa.ready)continue;let l=Do(r,a,`materialId`,s.materialId),u={schema:`peercompute.ulg.optical-material-bank-pbr-warm-input-row.v0`,status:`ready`,rowIndex:o,role:s.role??null,material:s.material??null,requestedMaterial:s.requestedMaterial??null,materialId:l,atomicNumber:s.atomicNumber??l,temperatureK:s.temperatureK??null,pressurePa:s.pressurePa??null,baseColorSrgb:[Do(r,a,`baseColorSrgbR`),Do(r,a,`baseColorSrgbG`),Do(r,a,`baseColorSrgbB`)],metalness:Do(r,a,`metalness`),roughness:Do(r,a,`roughness`),ior:Do(r,a,`ior`,1),strictSourceOfTruth:Do(r,a,`strictSourceOfTruth`)===1,bankFamily:s.bankFamily??null,bankSchemaVersion:s.bankSchemaVersion??null,generatorFingerprint:s.generatorFingerprint??null};Number.isFinite(l)&&t.set(l,u);for(let e of[s.material,s.requestedMaterial]){let t=String(e||``).toLowerCase();t&&n.set(t,u)}}return{byMaterialId:t,byMaterialKey:n,sourceRowCount:a}}function ko({material:e,materialId:t},n){return n.byMaterialId.get(t)||n.byMaterialKey.get(String(e||``).toLowerCase())||null}function Ao(e){if(!Array.isArray(e)||e.length<3)return null;let t=e.slice(0,3).map(e=>G(e,NaN));return t.every(Number.isFinite)?t.map(e=>Math.max(0,Math.min(1,e))):null}function jo(e,t=null){let n=Ao(e.baseColorSrgb)||[1,1,1],r=e.ior==null?1:G(e.ior,1);return{source:`closure-derived-optical-pbr`,baseColorSrgb:n,metalness:G(e.metalness),roughness:G(e.roughness,.5),ior:r,closureBaseColorSrgb:n,closureMetalness:G(e.metalness),closureRoughness:G(e.roughness,.5),closureIor:e.ior==null?1:G(e.ior,1)}}function Mo({table:e=null,matchedRecordCount:t=0}={}){let n=e?.schema===`peercompute.ulg.material-property-bank.gpu-warm-input-table.v0`?Math.max(0,Math.round(G(e.rowCount,0))):0,r=Math.max(0,Math.round(G(t,0)));return{schema:`peercompute.ulg.optical-material-bank-pbr-warm-input-consumer.v0`,status:n<=0?`no-material-bank-pbr-warm-input-table`:r>0?`optical-gpu-table-annotated-with-material-bank-pbr-warm-inputs`:`material-bank-pbr-warm-inputs-not-matched-to-optical-records`,sourceSchema:e?.schema??null,sourceRowCount:n,matchedRecordCount:r,consumer:`optical-gpu-table`,consumedAs:r>0?`non-authoritative-pbr-warm-input-metadata-only-alongside-closure-derived-optical-rows`:`non-authoritative-pbr-warm-input-metadata-before-closure-derived-optical-rows`,strictSourceOfTruth:!1,shaderBound:!1,scientificValidation:!1,materialValidation:!1,fullPhysicsValidation:!1}}function No(e,{materialProperties:n={},pathLengthM:r=.25,materialPropertyBankGpuWarmInputTable:i=null}={}){if(!Array.isArray(e))throw TypeError(`buildOpticalGpuTable requires an array of material/phase descriptors`);let a=[],o=[],s=[],c=new Map,l=new Map,u=Oo(i),d=0,f=e=>(c.has(e)||c.set(e,yo(e)),c.get(e));for(let t of e){let e=po(t);if(!e)continue;let i=bo(t),c=xo(t),p=_o(c),m=Number(t?.pathLengthM),h=Number.isFinite(m)&&m>0?m:r,g=So(t,c),_=`${e}|${i}|${g}`,v=l.get(_);if(v!=null){if(v.opticalStateKey!==p)throw Error(`conflicting optical states share GPU binding ${_}; assign distinct stable opticalStateId values`);if(v.pathLengthM!==h)throw Error(`conflicting optical path lengths share GPU binding ${_}; assign distinct stable opticalStateId values`);continue}l.set(_,{opticalStateKey:p,pathLengthM:h});let y=Gi({material:e,phase:i,properties:typeof t==`object`&&t?.properties?t.properties:n[e],pathLengthM:h,opticalState:c}),b=f(e),x=ko({material:e,materialId:b},u);x&&(d+=1);let S=jo(y,x),C=o.length/eo;for(let e of y.spectralSamples||[])o.push(...Co(e));let w=o.length/eo-C,T=lo(S.baseColorSrgb),E=lo(y.attenuationColor,[1,1,1]),D=Math.max(G(y.scatteringCoefficientPerM),G(y.condensationScatter),G(y.internalScatter));wo(a,[b,uo(i),C,w,T[0],T[1],T[2],G(S.metalness),G(S.roughness),G(y.transmission),G(y.opacity),G(S.ior,1),E[0],E[1],E[2],so(y.attenuationDistanceM,0x56bc75e2d63100000),G(y.absorptionCoefficientPerM),D,fo(oo,y.renderModel),fo(ao,y.vertexColorPolicy),G(y.opticalDepth),+!!y.blocked,y.provenance?.status===`blocked`?255:1,g]),s.push({material:e,phase:i,opticalState:c?{...c}:null,opticalStateKey:p,opticalStateId:g,pathLengthM:h,pathLengthSource:Number.isFinite(m)&&m>0?t?.pathLengthSource||`descriptor`:`table-default`,materialId:b,phaseId:uo(i),recordIndex:s.length,spectralOffset:C,spectralCount:w,renderModel:y.renderModel,renderModelId:fo(oo,y.renderModel),vertexColorPolicy:y.vertexColorPolicy,vertexColorPolicyId:fo(ao,y.vertexColorPolicy),blocked:y.blocked===!0,provenance:y.provenance||null,baseColorSrgb:[...S.baseColorSrgb],closureBaseColorSrgb:[...S.closureBaseColorSrgb],displayPbrSource:S.source,displayPbr:{source:S.source,baseColorSrgb:[...S.baseColorSrgb],metalness:S.metalness,roughness:S.roughness,ior:S.ior},closurePbr:{baseColorSrgb:[...S.closureBaseColorSrgb],metalness:S.closureMetalness,roughness:S.closureRoughness,ior:S.closureIor},materialPropertyBankPbrWarmInput:x,materialPropertyBankPbrWarmInputStatus:x?`material-bank-pbr-warm-input-attached`:`no-material-bank-pbr-warm-input`})}let p=Mo({table:i,matchedRecordCount:d}),m=i?.schema===`peercompute.ulg.material-property-bank.gpu-warm-input-table.v0`&&i.rows instanceof Float32Array?new Float32Array(i.rows):new Float32Array,h=Math.max(0,Math.round(G(i?.rowStrideFloats,Ea.length)));return{schema:t,status:`cpu-derived-gpu-buffer-ready`,recordLayout:[...to],spectralSampleLayout:[...no],recordStrideFloats:$a,spectralSampleStrideFloats:eo,recordStrideBytes:$a*Float32Array.BYTES_PER_ELEMENT,spectralSampleStrideBytes:eo*Float32Array.BYTES_PER_ELEMENT,wgslStructs:ro,records:Float32Array.from(a),spectralSamples:Float32Array.from(o),recordCount:s.length,spectralSampleCount:o.length/eo,materialPropertyBankPbrWarmInputConsumer:p,materialPropertyBankPbrWarmInputRowCount:p.sourceRowCount,materialPropertyBankPbrWarmInputRows:m,materialPropertyBankPbrWarmInputRowStrideFloats:h,materialPropertyBankPbrWarmInputMatchedRecordCount:p.matchedRecordCount,materialMap:[...c.entries()].map(([e,t])=>({material:e,materialId:t})),recordMetadata:s,colorSpace:`linear-rgb-from-display-pbr-srgb`,scientificValidation:!1,fullPhysicsValidation:!1}}function Po(e,t){e?.lost?.then&&e.lost.then(e=>{t(e)}).catch(e=>{t(e)})}async function Fo(e=globalThis.navigator,{onDeviceLost:t=null,timestampProfilingRequested:n=!1}={}){if(!e?.gpu)return{status:`blocked-webgpu-unavailable`,reason:`navigator.gpu unavailable`,device:null};let r=await e.gpu.requestAdapter();if(!r)return{status:`blocked-webgpu-unavailable`,reason:`requestAdapter returned null`,device:null};let{requiredLimits:i,adapterLimits:a,storageBindingTier:o}=_a(r),s=Number(r?.limits?.maxStorageBuffersPerShaderStage);if(Number.isFinite(s)&&s>0&&s<8)return{status:`blocked-webgpu-resident-storage-limit`,reason:`resident WebGPU requires at least 8 storage buffers per shader stage; adapter exposes ${a.maxStorageBuffersPerShaderStage||0}`,device:null,requiredLimits:i,storageBindingTier:`blocked`,requiredFeatures:[],adapterFeatures:[],enabledFeatures:[],timestampProfilingRequested:n===!0,timestampQuerySupported:!1,timestampQueryStatus:`not-requested-adapter-limit-blocked`,adapterLimits:a};let c=ya(r,{timestampProfilingRequested:n}),l=Sa(r,{timestampProfilingRequested:n}),u;try{u=await r.requestDevice(l)}catch(e){if(l?.requiredLimits){let e={...l};delete e.requiredLimits,u=await r.requestDevice(Object.keys(e).length>0?e:void 0)}else throw e}xa(u,{label:`optical-resident-sph`}),typeof t==`function`&&Po(u,t);let d=Number(u?.limits?.maxStorageBuffersPerShaderStage??a.maxStorageBuffersPerShaderStage??i.maxStorageBuffersPerShaderStage);return u?.limits&&typeof globalThis==`object`&&(globalThis.__ulgActiveWebGpuLimits=u.limits),{status:`webgpu-device-ready`,reason:`device acquired`,device:u,requiredLimits:i,storageBindingTier:ga(d||o),requiredFeatures:[...c.requiredFeatures],adapterFeatures:[...c.adapterFeatures],enabledFeatures:u?.features?[...u.features].map(e=>String(e)):[],timestampProfilingRequested:n===!0,timestampQuerySupported:c.timestampQuerySupported,timestampQueryStatus:c.timestampQueryStatus,adapterLimits:{...a}}}function Io(e,t){let n=Number(t);if(!Number.isFinite(n))throw TypeError(`specificEnergyJPerKg must be finite`);let r=Xi(e),i=r[0],a=r[r.length-1];if(n<=i.eStart)return i.phase||i.from||i.to||null;if(n>=a.eEnd)return a.type===`phase`?a.phase:a.to;for(let e of r)if(!(n<e.eStart||n>e.eEnd))return e.type===`phase`?e.phase:(e.latentHeatJPerKg>0?(n-e.eStart)/e.latentHeatJPerKg:0)>=.5?e.to:e.from;return a.type===`phase`?a.phase:a.to}const Lo=new WeakMap;function Ro(e,t,n){if(!t||typeof t!=`object`&&typeof t!=`function`)return zo(e,n);let r=Number(n);if(!Number.isFinite(r))throw TypeError(`specificEnergyJPerKg must be finite`);let i=Lo.get(t);if(i&&i.properties===e&&i.specificEnergyJPerKg===r)return i.equilibrium;let a=zo(e,r);return Lo.set(t,{properties:e,specificEnergyJPerKg:r,equilibrium:a}),a}function zo(e,t){let n=Number(t);if(!Number.isFinite(n))throw TypeError(`specificEnergyJPerKg must be finite`);let r=Xi(e),i=r[0].eStart,a=r[r.length-1].eEnd;if(n<=i){let e=r[0];return{temperatureK:e.tLo,stablePhase:e.phase,phaseFractions:{[e.phase]:1},clamped:n<i?`low`:null}}if(n>=a){let e=r[r.length-1];return e.type===`phase`?{temperatureK:Ji(e,n-e.eStart),stablePhase:e.phase,phaseFractions:{[e.phase]:1},clamped:n>a?`high`:null}:{temperatureK:e.temperatureK,stablePhase:e.to,phaseFractions:{[e.to]:1},clamped:n>a?`high`:null}}for(let e of r){if(n<e.eStart||n>e.eEnd)continue;if(e.type===`phase`)return{temperatureK:Ji(e,n-e.eStart),stablePhase:e.phase,phaseFractions:{[e.phase]:1},clamped:null};let t=e.latentHeatJPerKg>0?(n-e.eStart)/e.latentHeatJPerKg:0,r=1-t;return{temperatureK:e.temperatureK,stablePhase:t>=.5?e.to:e.from,phaseFractions:{[e.from]:r,[e.to]:t},clamped:null}}let o=r[r.length-1];return{temperatureK:o.type===`phase`?o.tHi:o.temperatureK,stablePhase:null,phaseFractions:{},clamped:null}}const Bo=`peercompute.ulg.schroeder-split-spare-reserve.v1`;function Vo(e,t=e?.particleCapacity){let n=e?.splitSpareReserve;if(n==null)return null;let r=e=>Number.isSafeInteger(e)&&!Object.is(e,-0),i=e.lineageCapacity,a=e.phaseLaneCount;if(!(e.schema===`peercompute.ulg.sph-phase-carrier-plan.v2`&&e.status===`phase-lane-capacity-ready`&&r(i)&&i>0&&(a===4||a===1&&e.phaseCompanionLanesRequired===!1)&&e.primaryCapacity===i&&e.phaseLaneStride===i&&e.companionStart===i&&e.companionCapacity===i*(a-1)&&r(t)&&t<=16777215&&e.particleCapacity===t&&t===i*a&&e.stableLaneAddress===`phaseLane*phaseLaneStride+lineageIndex`&&n.schema===`peercompute.ulg.schroeder-split-spare-reserve.v1`&&r(n.firstLineageIndex)&&n.firstLineageIndex>=0&&r(n.count)&&n.count>0&&n.firstLineageIndex+n.count<=i&&r(n.firstContinuityDomainId)&&n.firstContinuityDomainId>0&&n.firstContinuityDomainId+n.count-1<=16777215))throw RangeError(`splitSpareReserve does not match the fixed phase-carrier layout`);return Object.freeze({schema:Bo,firstLineageIndex:n.firstLineageIndex,count:n.count,firstContinuityDomainId:n.firstContinuityDomainId})}function Ho(e,t=e?.particleCapacity){if(e==null)return null;let n=Vo(e,t);return{...e,...n?{splitSpareReserve:n}:{}}}function Uo(e,t){return e==null||t==null?e==null&&t==null:e.schema===t.schema&&e.firstLineageIndex===t.firstLineageIndex&&e.count===t.count&&e.firstContinuityDomainId===t.firstContinuityDomainId}const Wo=Object.freeze({solid:1,liquid:2,gas:3}),Go=Object.freeze({3:Object.freeze({count:2,mask:12}),4:Object.freeze({count:3,mask:14}),5:Object.freeze({count:1,mask:8})});function Ko(e){return typeof e==`number`&&Object.hasOwn(Go,e)}function qo(e){let t=e?.segments??e?.responses,n=e?.segments?12:16;for(let e=1;e<(t?.length??0);e+=n)if(Ko(t[e]))return!0;return!1}function Jo(e){let t=De(e),n=t.length===3?4:t.length===1?5:3;return t.map(t=>{let{phase:r}=t,i=Math.fround(t.energyMinJPerKg),a=Math.fround(t.energyMaxJPerKg),o=Math.fround(t.minTemperatureK),s=Math.fround(t.maxTemperatureK),c=Math.fround(t.densityKgPerM3),l=(a-i)/(s-o),u=Math.fround(a-i),d=Math.fround(Math.fround(s-o)/u),f=t.cvJPerKgK,p=Math.max(1e-4,t.maxTemperatureK*1e-6),m=Math.max(Math.abs(i-t.energyMinJPerKg)/f+Math.abs(o-t.minTemperatureK),Math.abs(a-t.energyMaxJPerKg)/f+Math.abs(s-t.maxTemperatureK));if(![i,a,o,s,c,l].every(Number.isFinite)||!(i<a)||!(0<o&&o<s)||!(c>0)||!Number.isFinite(u)||!(u>0)||!Number.isFinite(d)||!(d>0)||m>p||Math.abs(l/f-1)>1e-4)throw RangeError(`Unrepresentable f32 phase caloric domain or heat capacity`);return{type:`phase`,phase:r,phaseCaloric:!0,caloricSegmentType:n,eStart:i,eEnd:a,tLo:o,tHi:s,restDensityKgPerM3:c,caloricEnergyBasis:e.energyBasis,caloricProvenance:e.provenance}})}function Yo(e,t,n,r,i){let a=e?.segments??e?.responses,o=e?.segments?12:16,s=0;for(let n=0;n<e.materialCount;n+=1)e.records[n*8]===t&&(s+=1);if(s>1)return-1;for(let s=0;s<e.materialCount;s+=1){let c=s*8;if(e.records[c]!==t)continue;let l=e.records[c+1],u=e.records[c+2];if(!Number.isInteger(l)||!Number.isInteger(u)||l<0||u<=0||(l+u)*o>a.length)return-1;let d=!1;for(let e=0;e<u;e+=1){let t=a[(l+e)*o+1];t!==1&&t!==2&&(d=!0)}if(!d)return null;let f=a[l*o+1],p=Go[f];if(!p||e.records[c+3]!==1||u!==p.count||!Number.isInteger(l)||l<0||(l+u)*o>a.length||!Number.isInteger(t)||t<1||t>16777215||!Number.isFinite(n)||![1,2,3].includes(r)||!(p.mask&1<<r)||i?.length!==4||!Array.from(i).every((e,t)=>e===+(t===r-1)))return-1;let m=-1,h=0;for(let e=0;e<u;e+=1){let i=(l+e)*o,s=a[i+(o===12?2:6)],c=a[i+(o===12?3:7)];if(a[i]!==t||a[i+1]!==f||a[i+(o===12?10:3)]!==1||![1,2,3].includes(s)||!(p.mask&1<<s)||s!==c||h&1<<s||!Number.isFinite(a[i+4])||!Number.isFinite(a[i+5])||!(a[i+4]<a[i+5])||!Number.isFinite(Math.fround(a[i+5]-a[i+4]))||o===12&&(!Number.isFinite(a[i+6])||!Number.isFinite(a[i+7])||!(0<a[i+6]&&a[i+6]<a[i+7])||!Number.isFinite(a[i+8])||!(a[i+8]>0)||a[i+8]!==a[i+9])||o===16&&(!Number.isInteger(a[i+2])||a[i+2]<0||!Number.isFinite(a[i+8])||!(a[i+8]>0)||a[i+8]!==a[i+9]||a[i+10]!==1||a[i+11]!==1||a[i+12]!==0||a[i+13]!==1||a[i+14]!==0||a[i+15]!==0))return-1;h|=1<<s,s===r&&n>=a[i+4]&&n<=a[i+5]&&(m=l+e)}return h===p.mask?m:-1}return null}function Xo(e){if(qo(e))throw TypeError(`Phase-specific caloric reaction energy is not yet admitted`)}const Zo=[`solid`,`liquid`,`gas`,`plasma`];function Qo(e,t={}){if(!t||typeof t!=`object`||Array.isArray(t))throw TypeError(`Expected explicit condensable models by material`);let n=Object.create(null);for(let[t,r]of Object.entries(e))r&&Object.hasOwn(r,`phaseCaloricModel`)&&(n[t]=be(r.phaseCaloricModel));for(let[e,r]of Object.entries(t)){if(!Te(r))throw TypeError(`Original created phase caloric model required`);if(Object.hasOwn(n,e)&&JSON.stringify(n[e])!==JSON.stringify(r))throw TypeError(`Explicit caloric model differs from material phaseCaloricModel input`);n[e]=r}return Object.freeze(n)}function $o(e,t){let n=Qo(t);for(let t of e){let e=n[t.material];if(!e||t.phaseCaloric)continue;let r=De(e).find(e=>e.phase===t.phaseVolumeReferencePhase);if(!r||!Number.isFinite(t.temperatureK)||t.temperatureK<r.minTemperatureK||t.temperatureK>r.maxTemperatureK)throw RangeError(`Cold ${t.material} particle requires a declared phase and temperature in its caloric domain`);is(t.restDensityKgPerM3,r.densityKgPerM3,`cold particle phase density`);let i=Wo[r.phase];t.specificInternalEnergyJPerKg=r.referenceInternalEnergyJPerKg+r.cvJPerKgK*(t.temperatureK-r.referenceTemperatureK),t.phaseCaloric={phaseId:i,phaseFractions:[1,2,3,4].map(e=>Number(e===i))}}}function es(e){return[e.molarMassKgPerMol,...De(e).map(e=>e.cpJPerKgK)].map(Math.fround)}const ts=e=>JSON.stringify(e.sort((e,t)=>e[0]-t[0])),ns=(e,t)=>{let n=Wo[t.phase];return[e,t.caloricSegmentType,n,n,t.eStart,t.eEnd,t.tLo,t.tHi,t.restDensityKgPerM3,t.restDensityKgPerM3,1]};function rs(e,t=null,n=null){let r=e?.phaseCaloricInitializationSignature,i=t?.phaseCaloricInitializationSignature;if(t&&(r!=null||i!=null)&&r!==i)throw TypeError(`SPH and MLS initialization caloric models differ`);if(r==null||n==null)return;if(!(n.records instanceof Float32Array)||!(n.segments instanceof Float32Array)||!Number.isInteger(n.materialCount)||n.materialCount<0||n.materialCount*8>n.records.length)throw TypeError(`Malformed explicit caloric initialization table`);let a=[];for(let e=0;e<n.materialCount;e+=1){let t=e*8,r=n.records[t],i=n.records[t+1],o=n.records[t+2];if(!Number.isInteger(i)||!Number.isInteger(o)||i<0||o<0||(i+o)*12>n.segments.length)throw TypeError(`Malformed explicit caloric initialization row bounds`);let s=[];for(let e=0;e<o;e+=1){let t=(i+e)*12;s.push(Array.from(n.segments.slice(t,t+11)))}if(!s.some(e=>Ko(e[1])))continue;let c=n.metadata?.filter(e=>e.materialId===r);if(n.records[t+3]!==1||c?.length!==1)throw TypeError(`Thermal table lacks unique explicit caloric initialization metadata`);a.push([r,c[0].caloricInitializationProperties,s.sort((e,t)=>e[2]-t[2])])}if(typeof r!=`string`||r!==ts(a))throw TypeError(`Thermal table differs from the particle initialization caloric model`)}function is(e,t,n){if(typeof e!=`number`||!Number.isFinite(e)||!(e>0)||Math.fround(e)!==Math.fround(t))throw TypeError(`Explicit caloric initialization requires matching ${n}`)}function as(e,t={}){t=Qo(e,t);let n=new Map,r=[],i=Object.entries(t);if(i.length){let t=new Set;for(let n of Object.keys(e)){let e=yo(n);if(t.has(e))throw TypeError(`Ambiguous explicit caloric material IDs`);t.add(e)}}for(let[t,a]of i){let i=Object.hasOwn(e,t)?e[t]:null;if(!i?.phases?.length)throw TypeError(`Unknown explicit caloric material: ${t}`);let o=Jo(a),s=De(a);is(i.molarMassKgPerMol,a.molarMassKgPerMol,`molar mass`);for(let e of o){let t=i.phases.filter(t=>t.name===e.phase);if(t.length!==1)throw TypeError(`Exactly one property record per caloric phase required`);let n=s.find(t=>t.phase===e.phase);if(is(t[0].cpJPerKgK,n.cpJPerKgK,`phase Cp`),e.phase===`gas`){let e=t[0].cpJPerKgK-he/i.molarMassKgPerMol;if(!(e>0)||!Number.isFinite(e)||Math.abs(e/a.vaporCvJPerKgK-1)>1e-4)throw TypeError(`Explicit caloric initialization requires matching positive vapor Cv`)}is(t[0].densityKgPerM3,e.restDensityKgPerM3,`phase reference density`)}let c=yo(t);n.set(c,o),r.push([c,es(a),o.map(e=>ns(c,e))])}let a=e=>{let t=n.get(yo(e.material||`unknown`));if(!t){if(Object.hasOwn(e,`phaseCaloric`))throw TypeError(`Explicit phase-caloric particle requires its declared material model`);return null}let{phaseId:r,phaseFractions:i}=e.phaseCaloric||{},a=t.find(e=>Wo[e.phase]===r);if(!a||![1,2,3].includes(r)||i?.length!==4||!Array.from(i).every((e,t)=>e===+(t===r-1)))throw TypeError(t.length===2?`Explicit caloric particle requires an exact pure liquid/gas phase and fractions`:`Explicit caloric particle requires an exact enrolled pure phase and fractions`);let o=e.specificInternalEnergyJPerKg,s=Math.fround(o);if(typeof o!=`number`||!Number.isFinite(o)||!Number.isFinite(s)||s<a.eStart||s>a.eEnd)throw RangeError(`Initial U outside its explicit packed phase caloric domain`);if(e.restDensityKgPerM3!=null&&is(e.restDensityKgPerM3,a.restDensityKgPerM3,`particle reference density`),typeof e.massKg!=`number`||!Number.isFinite(e.massKg)||e.massKg<0||!Number.isFinite(Math.fround(e.massKg))||e.massKg>0&&!(Math.fround(e.massKg)>0))throw RangeError(`Unrepresentable explicit caloric particle mass`);let c=Math.fround(e.massKg)/a.restDensityKgPerM3;if(!Number.isFinite(Math.fround(c))||e.massKg>0&&!(Math.fround(c)>0))throw RangeError(`Unrepresentable explicit caloric reference volume`);if(e.mpmVolume0!=null){if(e.massKg===0&&e.mpmVolume0!==0)throw RangeError(`Empty explicit caloric slot must have zero reference volume`);e.massKg>0&&is(e.mpmVolume0,c,`particle reference volume`)}let l=(s-a.eStart)/(a.eEnd-a.eStart);return{phaseCaloric:!0,stablePhase:a.phase,temperatureK:a.tLo+l*(a.tHi-a.tLo),restDensityKgPerM3:a.restDensityKgPerM3,referenceVolumeM3:c,phaseFractions:Object.fromEntries(Zo.map((e,t)=>[e,i[t]])),clamped:null}};return a.signature=i.length?ts(r):null,a}const os=`peercompute.ulg.law-adapter-contract.v1`,ss=Object.freeze({CELL_LOCAL:`cell-local`,EXACT_NEAR:`exact-near`,CROSS_LEVEL:`cross-level`,AGGREGATE_FAR:`aggregate-far`,SOLID_PROXY:`solid-proxy`,SURFACE_INTERFACE:`surface-interface`,GLOBAL_REDUCTION:`global-reduction`,COUPLED_CONTINUUM_SOLID:`coupled-continuum-solid`,COUPLED_FIELD_PARTICLE:`coupled-field-particle`}),cs=new Set(Object.values(ss)),K=Object.freeze({CANONICAL_SS_EPOCH:`canonical-ss-epoch`,UNIFIED_ACTIVE_GRID_3D:`unified-active-grid-3d`,LEGACY_PRIVATE_GRID:`legacy-private-grid`,PRIVATE_VOLUME_TET_MESH:`private-volume-tet-mesh`,PRIVATE_3D_GRID:`private-3d-grid`,PRIVATE_2D_GRID:`private-2d-grid`,FFT_PERIODIC_3D_GRID:`fft-periodic-3d-grid`,CSR_CELL_DIRECTORY:`csr-cell-directory`,DIRECT_NBODY_PAIRWISE:`direct-nbody-pairwise`,RADIAL_1D_SHELL:`radial-1d-shell`,MOLECULAR_GRAPH:`molecular-graph`,CPU_ECOLOGY_MODEL:`cpu-ecology-model`,POINT_REGION_A3:`point-region-a3`}),ls=new Set(Object.values(K)),us=Object.freeze({STRICT:`strict`,ASYNC:`async`,FROZEN:`frozen`,EXACT_SUBSTEP:`exact-substep`,DIRECT_PAIR:`direct-pair`,DORMANT_SKIP:`dormant-skip`,FAIL_CLOSED:`fail-closed`}),ds=new Set(Object.values(us)),fs=Object.freeze([`sph-particle-state`,`sph-thermo-phase`,`mls-mpm-mechanics`,`mls-mpm-grid-velocity`,`exact-energy-ledger`,`exact-mass-ledger`,`solid-rigid-frames`,`hybrid-rigid-frames`,`hybrid-world-particles`]);function ps(e){return Array.isArray(e)?[...new Set(e.map(e=>String(e??``).trim()).filter(Boolean))]:[]}function ms(e,{requireExtendedMetadata:t=!1}={}){let n=[],r=[],i=[];if(!e||typeof e!=`object`)return Object.freeze({valid:!1,errors:Object.freeze([`law-adapter-not-object`]),debt:Object.freeze([]),nonSsSpatialAuthorities:Object.freeze([])});let a=String(e.id??e.lawId??``).trim();a||n.push(`law-adapter-missing-id`),ps(e.reads);let o=ps(e.writes),s=ps(e.accumulates),c=new Set(o);for(let e of s)c.has(e)&&n.push(`stage-writes-and-accumulates-same-resource:${a||`unknown`}:${e}`);if((e.adapterMode!==void 0||t)&&(cs.has(e.adapterMode)||n.push(`invalid-adapter-mode:${a||`unknown`}:${String(e.adapterMode)}`)),(e.fallbackPolicy!==void 0||t)&&(ds.has(e.fallbackPolicy)||n.push(`invalid-fallback-policy:${a||`unknown`}:${String(e.fallbackPolicy)}`)),(e.spatialAuthority!==void 0||t)&&(ls.has(e.spatialAuthority)?e.spatialAuthority===K.LEGACY_PRIVATE_GRID?r.push(`${e.spatialAuthority}:${a||`unknown`}`):e.spatialAuthority!==K.CANONICAL_SS_EPOCH&&i.push(`${e.spatialAuthority}:${a||`unknown`}`):n.push(`invalid-spatial-authority:${a||`unknown`}:${String(e.spatialAuthority)}`)),t){Array.isArray(e.conservedQuantities)||n.push(`missing-conserved-quantities:${a||`unknown`}`),(!e.validityDomain||typeof e.validityDomain!=`object`)&&n.push(`missing-validity-domain:${a||`unknown`}`);let t=e.pairedVolumeState;t!==`not-applicable`&&!(t&&typeof t==`object`&&typeof t.v0Lane==`string`&&typeof t.jLane==`string`)&&n.push(`invalid-paired-volume-state:${a||`unknown`}`)}return Object.freeze({valid:n.length===0,errors:Object.freeze(n),debt:Object.freeze(r),nonSsSpatialAuthorities:Object.freeze(i)})}function hs(e,{requireExtendedMetadata:t=!1,handoffCompatibleResources:n=fs}={}){let r=[],i=[],a=[];if(!e||typeof e!=`object`||!Array.isArray(e.stages))return Object.freeze({schema:os,valid:!1,errors:Object.freeze([`fused-law-plan-invalid-structure`]),debt:Object.freeze([]),nonSsSpatialAuthorities:Object.freeze([]),stageCount:0,exclusiveWritersByResource:Object.freeze({}),accumulatorsByResource:Object.freeze({})});let o=Array.isArray(e.requiredStageOrder)?e.requiredStageOrder:[],s=new Map(o.map((e,t)=>[e,t])),c=new Set(n),l=new Set,u=new Map,d=new Map;for(let n of e.stages){if(!n||typeof n!=`object`){r.push(`stage-entry-not-object`);continue}let e=String(n.id??n.lawId??``).trim();if(!e){r.push(`stage-missing-id`);continue}l.has(e)&&r.push(`duplicate-stage-id:${e}`),l.add(e),!t&&(!n.lawNodeId||!n.orderConstraint)&&r.push(`stage-missing-contract-metadata:${e}`);let o=ms(n,{requireExtendedMetadata:t});for(let e of o.errors)r.push(e);for(let e of o.debt)i.push(e);for(let e of o.nonSsSpatialAuthorities)a.push(e);let f=ps(n.reads),p=ps(n.writes),m=ps(n.accumulates);for(let t of m)d.has(t)||d.set(t,[]),d.get(t).push(e);for(let t of p){u.has(t)||u.set(t,[]);let n=u.get(t);if(n.length>0){let i=s.get(e),a=s.get(n[n.length-1]);c.has(t)&&Number.isInteger(a)&&Number.isInteger(i)&&i>a&&f.includes(t)||r.push(`illegal-double-writer:${t}:${n[n.length-1]}+${e}`)}n.push(e)}}return Object.freeze({schema:os,valid:r.length===0,errors:Object.freeze(r),debt:Object.freeze(i),nonSsSpatialAuthorities:Object.freeze(a),stageCount:e.stages.length,exclusiveWritersByResource:Object.freeze(Object.fromEntries([...u.entries()].map(([e,t])=>[e,Object.freeze([...t])]))),accumulatorsByResource:Object.freeze(Object.fromEntries([...d.entries()].map(([e,t])=>[e,Object.freeze([...t])])))})}function gs(e,t={}){let n=hs(e,t);if(!n.valid){let e=Error(`Invalid ULG law adapter schedule: ${n.errors.join(`, `)}`);throw e.code=`ERR_LAW_ADAPTER_SCHEDULE_INVALID`,e.validation=n,e}return n}const _s=Object.freeze([Object.freeze({id:`mls-mpm-p2g`,lawNodeId:`law:mechanics-p2g`,orderConstraint:`before:mls-mpm-grid-update`,adapterMode:ss.CELL_LOCAL,spatialAuthority:K.CANONICAL_SS_EPOCH,reads:Object.freeze([`sph-particle-state`,`sph-thermo-phase`,`mls-mpm-mechanics`]),writes:Object.freeze([`mls-mpm-grid-velocity`]),accumulates:Object.freeze([`mls-mpm-grid-momentum`]),pairedVolumeState:Object.freeze({v0Lane:`mls-mpm-mechanics.restVolume`,jLane:`mls-mpm-mechanics.F`}),conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`angular-momentum`]),validityDomain:Object.freeze({cflMax:1,requiresFiniteF:!0}),fallbackPolicy:us.EXACT_SUBSTEP}),Object.freeze({id:`mls-mpm-grid-update`,lawNodeId:`law:mechanics-grid-update`,orderConstraint:`after:mls-mpm-p2g`,adapterMode:ss.CELL_LOCAL,spatialAuthority:K.CANONICAL_SS_EPOCH,reads:Object.freeze([`mls-mpm-grid-velocity`,`mls-mpm-grid-momentum`]),writes:Object.freeze([`mls-mpm-grid-velocity`]),accumulates:Object.freeze([]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`linear-momentum`]),validityDomain:Object.freeze({finiteGravity:!0}),fallbackPolicy:us.FAIL_CLOSED}),Object.freeze({id:`implicit-pressure-solve`,lawNodeId:`law:implicit-pressure-projection`,orderConstraint:`after:mls-mpm-grid-update`,adapterMode:ss.CELL_LOCAL,spatialAuthority:K.CANONICAL_SS_EPOCH,reads:Object.freeze([`sph-particle-state`,`sph-thermo-phase`,`mls-mpm-mechanics`,`mls-mpm-grid-velocity`]),writes:Object.freeze([`mls-mpm-grid-velocity`]),accumulates:Object.freeze([`implicit-pressure-cg-scratch`]),pairedVolumeState:Object.freeze({v0Lane:`mls-mpm-mechanics.restVolumeM3`,jLane:`mls-mpm-mechanics.volumeRatioJ`}),conservedQuantities:Object.freeze([`linear-momentum`,`incompressibility-divergence`]),validityDomain:Object.freeze({cavitationFloorGaugePa:0,eshkolStiffnessDomain:Object.freeze([.9,1.1])}),fallbackPolicy:us.DORMANT_SKIP}),Object.freeze({id:`mls-mpm-g2p`,lawNodeId:`law:mechanics-g2p`,orderConstraint:`after:implicit-pressure-solve`,adapterMode:ss.CELL_LOCAL,spatialAuthority:K.CANONICAL_SS_EPOCH,reads:Object.freeze([`sph-particle-state`,`mls-mpm-mechanics`,`mls-mpm-grid-velocity`]),writes:Object.freeze([`sph-particle-state`,`mls-mpm-mechanics`]),accumulates:Object.freeze([]),pairedVolumeState:Object.freeze({v0Lane:`mls-mpm-mechanics.restVolumeM3`,jLane:`mls-mpm-mechanics.volumeRatioJ`}),conservedQuantities:Object.freeze([`mass`,`linear-momentum`]),validityDomain:Object.freeze({maxDisplacementCells:1}),fallbackPolicy:us.EXACT_SUBSTEP}),Object.freeze({id:`thermal-conduction-radiation`,lawNodeId:`law:thermal-conduction-radiation`,orderConstraint:`after:mls-mpm-g2p`,adapterMode:ss.EXACT_NEAR,spatialAuthority:K.CANONICAL_SS_EPOCH,reads:Object.freeze([`sph-particle-state`,`sph-thermo-phase`,`exact-energy-ledger`]),writes:Object.freeze([`sph-thermo-phase`,`exact-energy-ledger`]),accumulates:Object.freeze([`thermal-flux-proposals`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`internal-energy-minus-entropy-2e-149`]),validityDomain:Object.freeze({temperatureMinK:.001,usesG6Uncertainty:!0}),fallbackPolicy:us.DORMANT_SKIP}),Object.freeze({id:`reaction-discovery-apply`,lawNodeId:`law:chemistry-reaction`,orderConstraint:`after:thermal-conduction-radiation`,adapterMode:ss.EXACT_NEAR,spatialAuthority:K.CANONICAL_SS_EPOCH,reads:Object.freeze([`sph-particle-state`,`sph-thermo-phase`,`exact-mass-ledger`,`exact-energy-ledger`]),writes:Object.freeze([`sph-particle-state`,`sph-thermo-phase`,`exact-mass-ledger`,`exact-energy-ledger`]),accumulates:Object.freeze([`reaction-proposals`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass-2e-149`,`atoms`,`internal-energy-2e-149`]),validityDomain:Object.freeze({requiresBalancedStoichiometry:!0}),fallbackPolicy:us.DORMANT_SKIP}),Object.freeze({id:`phase-carrier-transfer`,lawNodeId:`law:phase-change`,orderConstraint:`after:reaction-discovery-apply`,adapterMode:ss.CELL_LOCAL,spatialAuthority:K.CANONICAL_SS_EPOCH,reads:Object.freeze([`sph-particle-state`,`sph-thermo-phase`,`mls-mpm-mechanics`,`exact-mass-ledger`,`exact-energy-ledger`]),writes:Object.freeze([`sph-particle-state`,`sph-thermo-phase`,`mls-mpm-mechanics`,`exact-mass-ledger`,`exact-energy-ledger`]),accumulates:Object.freeze([]),pairedVolumeState:Object.freeze({v0Lane:`mls-mpm-mechanics.restVolume`,jLane:`mls-mpm-mechanics.F`}),conservedQuantities:Object.freeze([`mass-2e-149`,`internal-energy-2e-149`,`linear-momentum`]),validityDomain:Object.freeze({usesPhaseWindowsAndG6Uncertainty:!0}),fallbackPolicy:us.DORMANT_SKIP}),Object.freeze({id:`phase-slot-refinement`,lawNodeId:`law:dynamic-material-volume-lod`,orderConstraint:`after:phase-carrier-transfer`,adapterMode:ss.SURFACE_INTERFACE,spatialAuthority:K.CANONICAL_SS_EPOCH,reads:Object.freeze([`sph-particle-state`,`sph-thermo-phase`,`mls-mpm-mechanics`,`exact-mass-ledger`,`exact-energy-ledger`]),writes:Object.freeze([`sph-particle-state`,`sph-thermo-phase`,`mls-mpm-mechanics`,`exact-mass-ledger`,`exact-energy-ledger`]),accumulates:Object.freeze([`phase-slot-refinement-evidence`]),pairedVolumeState:Object.freeze({v0Lane:`mls-mpm-mechanics.restVolumeM3`,jLane:`mls-mpm-mechanics.volumeRatioJ`}),conservedQuantities:Object.freeze([`mass-2e-149`,`internal-energy-minus-entropy-2e-149`,`linear-momentum`,`first-moment`,`represented-volume`]),validityDomain:Object.freeze({fluidLanes:Object.freeze([1,2]),requiresStateManagerAdmission:!0}),fallbackPolicy:us.DORMANT_SKIP}),Object.freeze({id:`coherent-solids-rigid-and-coupling`,lawNodeId:`law:coherent-solids`,orderConstraint:`after:phase-slot-refinement`,adapterMode:ss.SOLID_PROXY,spatialAuthority:K.CANONICAL_SS_EPOCH,reads:Object.freeze([`solid-rigid-frames`,`sph-particle-state`,`sph-thermo-phase`]),writes:Object.freeze([`solid-rigid-frames`,`sph-particle-state`,`sph-thermo-phase`]),accumulates:Object.freeze([`solid-impulse-ledger`]),pairedVolumeState:Object.freeze({v0Lane:`solid-members.restVolume`,jLane:`solid-frames.pose`}),conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`angular-momentum`,`internal-energy`]),validityDomain:Object.freeze({requiresNonDegenerateInertia:!0}),fallbackPolicy:us.FAIL_CLOSED})]),vs=globalThis.GPUShaderStage?.COMPUTE??4;function ys(e,t,{visibility:n=vs,uniformBindings:r=[]}={}){let i=ms(e);if(!i.valid){let e=Error(`Cannot derive bind-group layout for invalid law descriptor: ${i.errors.join(`, `)}`);throw e.code=`ERR_LAW_DESCRIPTOR_INVALID`,e}if(!t||typeof t!=`object`)throw TypeError(`resourceBindingTable must map resource names to non-negative integer binding indices`);let a=ps(e.reads),o=ps(e.writes),s=ps(e.accumulates),c=new Set([...o,...s]),l=[...new Set([...a,...o,...s])],u=new Map;for(let r of l){let i=t[r];if(!Number.isSafeInteger(i)||i<0){let t=RangeError(`Law "${e.id}" declares resource "${r}" which has no valid binding index in resourceBindingTable`);throw t.code=`ERR_LAW_BINDING_MISSING`,t}if(u.has(i)){let t=Error(`Law "${e.id}" binding index ${i} collision between "${u.get(i).resource}" and "${r}"`);throw t.code=`ERR_LAW_BINDING_COLLISION`,t}u.set(i,{resource:r,entry:Object.freeze({binding:i,visibility:n,buffer:Object.freeze({type:c.has(r)?`storage`:`read-only-storage`})})})}for(let t of r){let r=typeof t==`number`?t:t?.binding,i=typeof t==`object`&&t?.minBindingSize>0?t.minBindingSize:void 0;if(!Number.isSafeInteger(r)||r<0)throw RangeError(`Law "${e.id}" uniform binding index must be a non-negative integer`);if(u.has(r)){let t=Error(`Law "${e.id}" uniform binding ${r} collides with storage resource "${u.get(r).resource}"`);throw t.code=`ERR_LAW_BINDING_COLLISION`,t}u.set(r,{resource:`uniform:${r}`,entry:Object.freeze({binding:r,visibility:n,buffer:Object.freeze({type:`uniform`,...i===void 0?{}:{minBindingSize:i}})})})}let d=[...u.entries()].sort((e,t)=>e[0]-t[0]).map(([,e])=>e.entry);return Object.freeze(d)}function bs(e,t,n,r={}){let i=ys(e,t,r);if(!Array.isArray(n))throw TypeError(`Law "${e.id}": boundEntries must be an array`);let a=i.map(e=>e.binding),o=n.map(e=>e?.binding),s=new Set(o);if(s.size!==n.length){let t=Error(`Law "${e.id}": duplicate binding index in bind-group entries`);throw t.code=`ERR_LAW_BIND_GROUP_DUPLICATE`,t}let c=a.filter(e=>!s.has(e)),l=o.filter(e=>!a.includes(e));if(c.length>0||l.length>0){let t=Error(`Law "${e.id}": bind-group mismatch (missing=[${c.join(`,`)}], extra=[${l.join(`,`)}])`);throw t.code=`ERR_LAW_BIND_GROUP_MISMATCH`,t.missing=Object.freeze(c),t.extra=Object.freeze(l),t}return i}const xs=ie,Ss=4*xs.wordCount,Cs=Object.freeze({STORAGE:128,UNIFORM:64,COPY_SRC:4,COPY_DST:8}),ws=Object.freeze({baumgarte:.2,maxBiasSpeedMPerS:.5,slopM:25e-5}),Ts=K.CANONICAL_SS_EPOCH;us.DIRECT_PAIR;const Es=`
${D(xs)}
${L(xs)}
${ne(xs,{prefix:`fc`,counters:`impulse_counters`})}
struct ContactParams {
  counts: vec4<u32>,
  law: vec4<f32>,
  time: vec4<f32>,
  ss_geom: vec4<f32>,
  ss_origin: vec4<f32>,
};
@group(0) @binding(0) var<uniform> params: ContactParams;
@group(0) @binding(1) var<storage, read> member_world: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> members: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> frames: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> fluid_state: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> fluid_thermo: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> impulse_counters: array<atomic<u32>>;
@group(0) @binding(7) var<storage, read_write> contact_ledger: array<atomic<u32>>;
// Canonical SS fluid directory (SCHROEDER_SPATIAL_EPOCH_DIRECTORY_ABI)
@group(0) @binding(8) var<storage, read> fluid_directory: array<u32>;
// Fixed-point (1e6 m/s) per-fluid-particle delta-v accumulators + contact count:
// [dvx, dvy, dvz, contact_count] (4 atomic<i32> words per fluid particle)
@group(0) @binding(9) var<storage, read_write> fluid_dv: array<atomic<i32>>;

const ROWS: u32 = 6u;
const SS_DIR_MAGIC: u32 = 0x53534531u;
const DV_SCALE: f32 = 1.0e6;
const DV_CLAMP: f32 = 1.0e9;

fn ss_dir_valid() -> bool {
  if (arrayLength(&fluid_directory) < 48u) { return false; }
  let status = fluid_directory[2u];
  return fluid_directory[0u] == SS_DIR_MAGIC
    && (fluid_directory[1u] == 1u || fluid_directory[1u] == 2u)
    && (status & 3u) == 3u
    && (status & 28u) == 0u;
}

fn ss_find_cell(cell_count: u32, keys_off: u32, want_key: array<u32, 5>) -> u32 {
  var lo = 0u;
  var hi = cell_count;
  while (lo < hi) {
    let mid = lo + ((hi - lo) >> 1u);
    let base = keys_off + mid * 5u;
    var cmp = 0i;
    for (var w = 0u; w < 5u; w = w + 1u) {
      let kv = fluid_directory[base + w];
      if (kv < want_key[w]) { cmp = -1i; break; }
      if (kv > want_key[w]) { cmp = 1i; break; }
    }
    if (cmp == 0i) { return mid; }
    if (cmp < 0i) { lo = mid + 1u; } else { hi = mid; }
  }
  return 0xffffffffu;
}

fn count_member_with_fluid_particle(
  j: u32,
  xm: vec3<f32>,
  vm: vec3<f32>,
  a: f32,
  dt: f32
) {
  if (j >= params.counts.y || (j * 4u + 3u) >= arrayLength(&fluid_dv)) { return; }
  let p = fluid_state[j * 2u];
  let mass_p = p.w;
  if (!(mass_p > 0.0)) { return; }
  let radius_p = fluid_thermo[j * 3u + 2u].w;
  let offset = p.xyz - xm;
  let d = length(offset);
  let reach = a + radius_p;
  if (!(d < reach && d > 1.0e-9)) { return; }
  let n = offset / d;
  let v = fluid_state[j * 2u + 1u].xyz;
  let vn = dot(v - vm, n);
  let goal_speed = min(params.law.z * max(reach - d - params.law.y, 0.0) / dt, params.law.w);
  if (!(vn < goal_speed)) { return; }
  atomicAdd(&fluid_dv[j * 4u + 3u], 1);
}

fn quat_rotate_inverse(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let qi = vec4<f32>(-q.xyz, q.w);
  let t = 2.0 * cross(qi.xyz, v);
  return v + qi.w * t + cross(qi.xyz, t);
}

fn contact_member_with_fluid_particle(
  j: u32,
  body: u32,
  xm: vec3<f32>,
  vm: vec3<f32>,
  frame0: vec4<f32>,
  frame1: vec4<f32>,
  frame4: vec4<f32>,
  a: f32,
  dt: f32
) -> vec2<u32> {
  if (j >= params.counts.y || (j * 4u + 3u) >= arrayLength(&fluid_dv)) { return vec2<u32>(0u, 0u); }
  let p = fluid_state[j * 2u];
  let mass_p = p.w;
  if (!(mass_p > 0.0)) { return vec2<u32>(0u, 0u); }
  let radius_p = fluid_thermo[j * 3u + 2u].w;
  let offset = p.xyz - xm;
  let d = length(offset);
  let reach = a + radius_p;
  if (!(d < reach && d > 1.0e-9)) { return vec2<u32>(0u, 0u); }
  let n = offset / d;
  let v = fluid_state[j * 2u + 1u].xyz;
  let vn = dot(v - vm, n);
  let goal_speed = min(params.law.z * max(reach - d - params.law.y, 0.0) / dt, params.law.w);
  if (!(vn < goal_speed)) { return vec2<u32>(0u, 0u); }
  let lever = (xm + n * a) - frame0.xyz;
  // Exact rotational inertia compliance (r x n)^T I^{-1} (r x n) in principal frame
  // (identically 0 for central impacts where r x n == 0 or immovable bodies frame0.w <= 0).
  let rn_body = quat_rotate_inverse(frame1, cross(lever, n));
  let inv_i = vec3<f32>(
    select(0.0, 1.0 / frame4.x, frame4.x > 1.0e-12),
    select(0.0, 1.0 / frame4.y, frame4.y > 1.0e-12),
    select(0.0, 1.0 / frame4.z, frame4.z > 1.0e-12)
  );
  let rot_inv = dot(rn_body * rn_body, inv_i);
  // Exact Jacobi mass-splitting: when K rigid members simultaneously touch fluid
  // particle j, each contact gets 1/K of the fluid particle's mass (eff_inv_mass =
  // K/mass_p + 1/M_body + (r x n)^T I^{-1} (r x n)).
  let n_contacts = max(1, atomicLoad(&fluid_dv[j * 4u + 3u]));
  let inv_mass = f32(n_contacts) / mass_p + select(0.0, 1.0 / frame0.w + rot_inv, frame0.w > 0.0);
  let impulse = ((goal_speed - vn) / inv_mass) * n;
  let dv = impulse / mass_p;
  let qx = i32(clamp(round(dv.x * DV_SCALE), -DV_CLAMP, DV_CLAMP));
  let qy = i32(clamp(round(dv.y * DV_SCALE), -DV_CLAMP, DV_CLAMP));
  let qz = i32(clamp(round(dv.z * DV_SCALE), -DV_CLAMP, DV_CLAMP));
  atomicAdd(&fluid_dv[j * 4u + 0u], qx);
  atomicAdd(&fluid_dv[j * 4u + 1u], qy);
  atomicAdd(&fluid_dv[j * 4u + 2u], qz);
  let applied_impulse = (vec3<f32>(f32(qx), f32(qy), f32(qz)) / DV_SCALE) * mass_p;
  let reaction = -applied_impulse;
  let angular = cross(lever, reaction);
  let row = body * ROWS;
  var err = 0u;
  err |= fc_scatter_f32(row, bitcast<u32>(reaction.x));
  err |= fc_scatter_f32(row + 1u, bitcast<u32>(reaction.y));
  err |= fc_scatter_f32(row + 2u, bitcast<u32>(reaction.z));
  err |= fc_scatter_f32(row + 3u, bitcast<u32>(angular.x));
  err |= fc_scatter_f32(row + 4u, bitcast<u32>(angular.y));
  err |= fc_scatter_f32(row + 5u, bitcast<u32>(angular.z));
  return vec2<u32>(1u, err);
}

@compute @workgroup_size(64)
fn reset_ledger_ss(@builtin(global_invocation_id) id: vec3<u32>) {
  if (id.x < params.counts.y && (id.x * 4u + 3u) < arrayLength(&fluid_dv)) {
    atomicStore(&fluid_dv[id.x * 4u + 0u], 0);
    atomicStore(&fluid_dv[id.x * 4u + 1u], 0);
    atomicStore(&fluid_dv[id.x * 4u + 2u], 0);
    atomicStore(&fluid_dv[id.x * 4u + 3u], 0);
  }
  if (id.x == 0u) {
    let summary_base = params.counts.z * ROWS * ${Ss}u;
    atomicStore(&impulse_counters[summary_base + 0u], 0u);
    atomicStore(&impulse_counters[summary_base + 1u], 0u);
    atomicStore(&contact_ledger[0], 0u);
    atomicStore(&contact_ledger[2], 0u);
  }
}

@compute @workgroup_size(64)
fn count_contacts_ss(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.counts.x) { return; }
  let m = members[i * 2u];
  if (!(m.w > 0.0)) { return; }
  let body = bitcast<u32>(members[i * 2u + 1u].x);
  if (body >= params.counts.z) { return; }
  let xm = member_world[i * 2u].xyz;
  let vm = member_world[i * 2u + 1u].xyz;
  let a = params.law.x;
  let dt = params.time.x;
  let base_spacing = params.ss_geom.x;

  if (base_spacing > 0.0) {
    if (!ss_dir_valid()) { return; }
    let cell_count = fluid_directory[18u];
    let keys_off = fluid_directory[29u];
    let offsets_off = fluid_directory[30u];
    let members_off = fluid_directory[31u];
    let chart_id = u32(max(0.0, floor(params.ss_geom.y + 0.5)));
    let min_level = i32(round(params.ss_geom.z));
    let max_level = i32(round(params.ss_geom.w));
    let max_reach = 3.0 * a + params.law.y;

    for (var level = min_level; level <= max_level; level = level + 1i) {
      let spacing = base_spacing * exp2(f32(level));
      if (!(spacing > 0.0)) { continue; }
      let level_key = bitcast<u32>(level) ^ 0x80000000u;
      let reach_level = max(max_reach, a + spacing + params.law.y);
      let halo_needed = i32(ceil(reach_level / spacing));
      let halo_r = clamp(halo_needed, 1i, 8i);
      let base_cell = vec3<i32>(floor((xm - params.ss_origin.xyz) / spacing - vec3<f32>(params.ss_origin.w)));
      for (var dz = -halo_r; dz <= halo_r; dz = dz + 1i) {
        for (var dy = -halo_r; dy <= halo_r; dy = dy + 1i) {
          for (var dx = -halo_r; dx <= halo_r; dx = dx + 1i) {
            let c = base_cell + vec3<i32>(dx, dy, dz);
            let want_key = array<u32, 5>(
              chart_id,
              level_key,
              bitcast<u32>(c.x) ^ 0x80000000u,
              bitcast<u32>(c.y) ^ 0x80000000u,
              bitcast<u32>(c.z) ^ 0x80000000u
            );
            let cell_idx = ss_find_cell(cell_count, keys_off, want_key);
            if (cell_idx == 0xffffffffu) { continue; }
            let begin = fluid_directory[offsets_off + cell_idx];
            let end = fluid_directory[offsets_off + cell_idx + 1u];
            for (var mm = begin; mm < end; mm = mm + 1u) {
              let j = fluid_directory[members_off + mm];
              count_member_with_fluid_particle(j, xm, vm, a, dt);
            }
          }
        }
      }
    }
  } else {
    for (var j = 0u; j < params.counts.y; j = j + 1u) {
      count_member_with_fluid_particle(j, xm, vm, a, dt);
    }
  }
}

@compute @workgroup_size(64)
fn contact_members_ss(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.counts.x) { return; }
  let m = members[i * 2u];
  if (!(m.w > 0.0)) { return; }
  let body = bitcast<u32>(members[i * 2u + 1u].x);
  if (body >= params.counts.z) { return; }
  let xm = member_world[i * 2u].xyz;
  let vm = member_world[i * 2u + 1u].xyz;
  let frame0 = frames[body * 8u];
  let frame1 = frames[body * 8u + 1u];
  let frame4 = frames[body * 8u + 4u];
  let a = params.law.x;
  let dt = params.time.x;
  let base_spacing = params.ss_geom.x;
  var contacts = 0u;
  var error = 0u;

  if (base_spacing > 0.0) {
    if (!ss_dir_valid()) { return; }
    let cell_count = fluid_directory[18u];
    let keys_off = fluid_directory[29u];
    let offsets_off = fluid_directory[30u];
    let members_off = fluid_directory[31u];
    let chart_id = u32(max(0.0, floor(params.ss_geom.y + 0.5)));
    let min_level = i32(round(params.ss_geom.z));
    let max_level = i32(round(params.ss_geom.w));
    let max_reach = 3.0 * a + params.law.y;

    for (var level = min_level; level <= max_level; level = level + 1i) {
      let spacing = base_spacing * exp2(f32(level));
      if (!(spacing > 0.0)) { continue; }
      let level_key = bitcast<u32>(level) ^ 0x80000000u;
      let reach_level = max(max_reach, a + spacing + params.law.y);
      let halo_needed = i32(ceil(reach_level / spacing));
      let halo_r = clamp(halo_needed, 1i, 8i);
      if (halo_needed > 8i) { error |= 2u; }
      let base_cell = vec3<i32>(floor((xm - params.ss_origin.xyz) / spacing - vec3<f32>(params.ss_origin.w)));
      for (var dz = -halo_r; dz <= halo_r; dz = dz + 1i) {
        for (var dy = -halo_r; dy <= halo_r; dy = dy + 1i) {
          for (var dx = -halo_r; dx <= halo_r; dx = dx + 1i) {
            let c = base_cell + vec3<i32>(dx, dy, dz);
            let want_key = array<u32, 5>(
              chart_id,
              level_key,
              bitcast<u32>(c.x) ^ 0x80000000u,
              bitcast<u32>(c.y) ^ 0x80000000u,
              bitcast<u32>(c.z) ^ 0x80000000u
            );
            let cell_idx = ss_find_cell(cell_count, keys_off, want_key);
            if (cell_idx == 0xffffffffu) { continue; }
            let begin = fluid_directory[offsets_off + cell_idx];
            let end = fluid_directory[offsets_off + cell_idx + 1u];
            for (var mm = begin; mm < end; mm = mm + 1u) {
              let j = fluid_directory[members_off + mm];
              let res = contact_member_with_fluid_particle(j, body, xm, vm, frame0, frame1, frame4, a, dt);
              contacts += res.x;
              error |= res.y;
            }
          }
        }
      }
    }
  } else {
    // Bounded direct-pair fallback (LAW_FALLBACK_POLICIES.DIRECT_PAIR) for standalone unit tests.
    for (var j = 0u; j < params.counts.y; j = j + 1u) {
      let res = contact_member_with_fluid_particle(j, body, xm, vm, frame0, frame1, frame4, a, dt);
      contacts += res.x;
      error |= res.y;
    }
  }

  let summary_base = params.counts.z * ROWS * ${Ss}u;
  if (contacts > 0u) { atomicAdd(&impulse_counters[summary_base + 0u], contacts); }
  if (error != 0u) { atomicOr(&impulse_counters[summary_base + 1u], error); }
}

@compute @workgroup_size(64)
fn apply_fluid_dv_ss(@builtin(global_invocation_id) id: vec3<u32>) {
  let j = id.x;
  if (j >= params.counts.y || (j * 4u + 3u) >= arrayLength(&fluid_dv)) { return; }
  let ix = atomicExchange(&fluid_dv[j * 4u + 0u], 0);
  let iy = atomicExchange(&fluid_dv[j * 4u + 1u], 0);
  let iz = atomicExchange(&fluid_dv[j * 4u + 2u], 0);
  atomicStore(&fluid_dv[j * 4u + 3u], 0);
  if (ix == 0 && iy == 0 && iz == 0) { return; }
  let old = fluid_state[j * 2u + 1u];
  fluid_state[j * 2u + 1u] = vec4<f32>(old.xyz + vec3<f32>(f32(ix), f32(iy), f32(iz)) / DV_SCALE, old.w);
}

// One thread per body: the exact reaction sums join the frame's P and L.
@compute @workgroup_size(64)
fn apply_impulses(@builtin(global_invocation_id) id: vec3<u32>) {
  let body = id.x;
  if (body >= params.counts.z) { return; }
  if (body == 0u) {
    let summary_base = params.counts.z * ROWS * ${Ss}u;
    let total_contacts = atomicExchange(&impulse_counters[summary_base + 0u], 0u);
    let total_error = atomicExchange(&impulse_counters[summary_base + 1u], 0u);
    if (total_contacts > 0u) { atomicAdd(&contact_ledger[0], total_contacts); }
    if (total_error != 0u) { atomicOr(&contact_ledger[1], total_error); }
  }
  var sums = array<f32, 6>(0.0, 0.0, 0.0, 0.0, 0.0, 0.0);
  for (var k = 0u; k < ROWS; k++) {
    let total = fc_drain(body * ROWS + k);
    sums[k] = bitcast<f32>(el_project_f32_bits(total.value).bits);
    if (total.error != 0u) { atomicOr(&contact_ledger[1], total.error << 8u); }
  }
  let base = body * 8u;
  let momentum = frames[base + 2u];
  let angular = frames[base + 3u];
  frames[base + 2u] = vec4<f32>(momentum.xyz + vec3<f32>(sums[0], sums[1], sums[2]), momentum.w);
  frames[base + 3u] = vec4<f32>(angular.xyz + vec3<f32>(sums[3], sums[4], sums[5]), angular.w);
}
`;function Ds({device:e,memberCount:t,bodyCount:n,memberBuffer:r,memberWorldBuffer:i,frameBuffer:a,memberRadiusM:o,law:s=ws}={}){let c=[`uniform`,`read-only-storage`,`read-only-storage`,`storage`,`storage`,`read-only-storage`,`storage`,`storage`,`read-only-storage`,`storage`],l={reset_ledger_ss:[0,6,7,9],count_contacts_ss:[0,1,2,4,5,8,9],contact_members_ss:[0,1,2,3,4,5,6,8,9],apply_fluid_dv_ss:[0,4,9],apply_impulses:[0,3,6,7]},u=Object.fromEntries(Object.entries(l).map(([t,n])=>[t,A(e,{cacheKey:`ulg-solid-fluid-contact-ss-${t}.v6`,label:`ulg-solid-fluid-contact-ss-${t}`,code:Es,entryPoint:t,bindings:n.map(e=>j(e,c[e]))})])),d=e.createBuffer({label:`ulg-solid-fluid-contact-counters`,size:(n*6*Ss+4)*4,usage:Cs.STORAGE}),f=e.createBuffer({label:`ulg-solid-fluid-contact-ledger`,size:16,usage:Cs.STORAGE|Cs.COPY_SRC|Cs.COPY_DST}),p=e.createBuffer({label:`ulg-solid-fluid-contact-dir-placeholder`,size:16,usage:Cs.STORAGE}),m=null,h=0;function g(t){let n=Math.max(64,t);return m&&h>=n?m:(m?.destroy(),h=n,m=e.createBuffer({label:`ulg-solid-fluid-contact-ss-dv`,size:n*4*4,usage:Cs.STORAGE}),m)}let _=e.createBuffer({label:`ulg-solid-fluid-contact-params`,size:80,usage:Cs.UNIFORM|Cs.COPY_DST}),v=new ArrayBuffer(80),y=new Uint32Array(v),b=new Float32Array(v);return b.set([o,s.slopM,s.baumgarte,s.maxBiasSpeedMPerS],4),Object.freeze({ledgerBuffer:f,spatialAuthority:Ts,prepare(r,{particleCount:i=0,fluidDirectoryBuffer:a=null,fluidBaseGridSpacingM:o=0,fluidChartId:s=0,fluidMinLevel:c=0,fluidMaxLevel:l=0,fluidOriginM:u=null,fluidCellBias:d=0}={}){if(!(i>0)||!(r>0))return!1;g(i);let f=!!(a&&Number(o)>0),p=Array.isArray(u)&&Number(u[0])||0,m=Array.isArray(u)&&Number(u[1])||0,h=Array.isArray(u)&&Number(u[2])||0;return y.set([t,i,n,0],0),b[8]=r,b[9]=0,b.set([f?Number(o):0,Number(s)||0,Number(c)||0,Number(l)||0],12),b.set([p,m,h,Number(d)||0],16),e.queue.writeBuffer(_,0,v),!0},encode(o,s,{fluidStateBuffer:c,fluidThermoBuffer:m,particleCount:h,fluidDirectoryBuffer:x=null,fluidBaseGridSpacingM:S=0,fluidChartId:C=0,fluidMinLevel:w=0,fluidMaxLevel:T=0,fluidOriginM:E=null,fluidCellBias:D=0,pass:O=null,prepared:A=!1}){if(!(h>0)||!(s>0))return!1;let j=!!(x&&Number(S)>0),M=g(h),N=j?x:p;if(!A){let r=Array.isArray(E)&&Number(E[0])||0,i=Array.isArray(E)&&Number(E[1])||0,a=Array.isArray(E)&&Number(E[2])||0;y.set([t,h,n,0],0),b[8]=s,b[9]=0,b.set([j?Number(S):0,Number(C)||0,Number(w)||0,Number(T)||0],12),b.set([r,i,a,Number(D)||0],16),e.queue.writeBuffer(_,0,v)}let P=[_,i,r,a,c,m,d,f,N,M],F=O??o.beginComputePass({label:`ulg-solid-fluid-contact-ss`});for(let[r,i]of[[`reset_ledger_ss`,Math.max(1,h)],[`count_contacts_ss`,t],[`contact_members_ss`,t],[`apply_fluid_dv_ss`,h],[`apply_impulses`,n]]){let t=k(e,{label:`ulg-solid-fluid-contact-ss-bg-${r}`,layout:u[r].bindGroupLayout,entries:l[r].map(e=>({binding:e,resource:{buffer:P[e]}}))});F.setPipeline(u[r].pipeline),F.setBindGroup(0,t),F.dispatchWorkgroups(Math.ceil(i/64))}return O||F.end(),!0},destroy(){m?.destroy();for(let e of[d,f,p,_])e.destroy()}})}const Os=ie,ks=Object.freeze({STORAGE:128,UNIFORM:64,COPY_SRC:4,COPY_DST:8}),As=K.CANONICAL_SS_EPOCH;us.DIRECT_PAIR;const js=`
${D(Os)}
${L(Os)}
struct CouplingParams {
  counts: vec4<u32>,
  solid: vec4<f32>,
  liquid: vec4<f32>,
  melt: vec4<f32>,
  geom: vec4<f32>,
  ss_geom: vec4<f32>,
  ss_origin: vec4<f32>,
};
@group(0) @binding(0) var<uniform> params: CouplingParams;
@group(0) @binding(1) var<storage, read> member_world: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> members: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> member_thermo: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> fluid_state: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> fluid_thermo: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read> fluid_table: array<vec4<f32>>;
// Per-fluid-particle quantized heat accumulator (net quanta leaving fluid -> solid)
@group(0) @binding(7) var<storage, read_write> fluid_heat: array<atomic<i32>>;
@group(0) @binding(8) var<storage, read_write> coupling_ledger: array<atomic<i32>>;
// Canonical SS fluid directory (SCHROEDER_SPATIAL_EPOCH_DIRECTORY_ABI)
@group(0) @binding(9) var<storage, read> fluid_directory: array<u32>;
@group(0) @binding(10) var<storage, read_write> exact_energy_rows: array<atomic<u32>>;

const PI: f32 = 3.14159265;
const Q_MAX: f32 = 1.0e9;
const SS_DIR_MAGIC: u32 = 0x53534531u;

fn caloric(u: f32) -> vec2<f32> {
  if (u <= params.solid.w) { return vec2<f32>(params.solid.x + (u - params.solid.y) / params.solid.z, 0.0); }
  if (u < params.liquid.w) {
    return vec2<f32>(params.melt.x, (u - params.solid.w) / (params.liquid.w - params.solid.w));
  }
  return vec2<f32>(params.liquid.x + (u - params.liquid.y) / params.liquid.z, 1.0);
}

fn fluid_properties(material: f32, phase: f32) -> vec2<f32> {
  for (var r = 0u; r < params.counts.z; r++) {
    let row = fluid_table[r];
    if (row.x == material && row.y == phase) { return row.zw; }
  }
  return vec2<f32>(0.0, 0.0);
}

fn energy_row_load(word: u32) -> ExactMass {
  var value: ExactMass;
  for (var w = 0u; w < EM_WORDS; w++) { value.words[w] = atomicLoad(&exact_energy_rows[word + w]); }
  return value;
}

fn energy_row_store(word: u32, value: ExactMass) {
  for (var w = 0u; w < EM_WORDS; w++) { atomicStore(&exact_energy_rows[word + w], value.words[w]); }
}

fn effective_fluid_radius(j: u32) -> f32 {
  let mass_kg = fluid_state[j * 2u].w;
  if (!(mass_kg > 0.0)) { return 0.0; }
  let row0 = fluid_thermo[j * 3u];
  var r = fluid_thermo[j * 3u + 2u].w;
  if (row0.y >= 2.5 && row0.w > 0.0) {
    let gas_r = pow(max(0.75 * mass_kg / (PI * row0.w), 0.0), 1.0 / 3.0);
    r = max(r, min(gas_r, 3.0 * params.geom.x));
  }
  return r;
}

fn ss_dir_valid() -> bool {
  if (arrayLength(&fluid_directory) < 48u) { return false; }
  let status = fluid_directory[2u];
  return fluid_directory[0u] == SS_DIR_MAGIC
    && (fluid_directory[1u] == 1u || fluid_directory[1u] == 2u)
    && (status & 3u) == 3u
    && (status & 28u) == 0u;
}

fn ss_find_cell(cell_count: u32, keys_off: u32, want_key: array<u32, 5>) -> u32 {
  var lo = 0u;
  var hi = cell_count;
  while (lo < hi) {
    let mid = lo + ((hi - lo) >> 1u);
    let base = keys_off + mid * 5u;
    var cmp = 0i;
    for (var w = 0u; w < 5u; w = w + 1u) {
      let kv = fluid_directory[base + w];
      if (kv < want_key[w]) { cmp = -1i; break; }
      if (kv > want_key[w]) { cmp = 1i; break; }
    }
    if (cmp == 0i) { return mid; }
    if (cmp < 0i) { lo = mid + 1u; } else { hi = mid; }
  }
  return 0xffffffffu;
}

fn couple_member_with_fluid_particle(
  j: u32,
  x_m: vec3<f32>,
  state_y: f32,
  k_m: f32,
  inv_c_m: f32,
  a: f32,
  dt: f32,
  quantum: f32
) -> vec2<i32> {
  if (j >= params.counts.y || j >= arrayLength(&fluid_heat)) { return vec2<i32>(0, 0); }
  let p = fluid_state[j * 2u];
  if (!(p.w > 0.0)) { return vec2<i32>(0, 0); }
  let row0 = fluid_thermo[j * 3u];
  let props = fluid_properties(row0.x, row0.y);
  let k_p = props.x;
  if (!(k_p > 0.0) || !(props.y > 0.0)) { return vec2<i32>(0, 0); }
  let radius = effective_fluid_radius(j);
  let d = length(p.xyz - x_m);
  if (d > a + radius + params.geom.y) { return vec2<i32>(0, 0); }
  let inv_c_p = 1.0 / (p.w * props.y);
  let area = min(4.0 * a * a, PI * radius * radius);
  let k_h = 2.0 * k_m * k_p / (k_m + k_p);
  let length_m = max(d, 0.25 * (a + radius));
  let delta_t = row0.z - state_y;
  var q = k_h * area * delta_t * dt / length_m;
  let equalize = delta_t / (inv_c_m + inv_c_p);
  q = clamp(q, -abs(params.geom.w * equalize), abs(params.geom.w * equalize));
  let quanta_f = clamp(round(q / quantum), -Q_MAX, Q_MAX);
  if (abs(round(q / quantum)) > Q_MAX) { atomicOr(&fluid_heat[params.counts.y + 2u], 1); }
  let quanta = i32(quanta_f);
  if (quanta != 0) {
    atomicAdd(&fluid_heat[j], quanta);
    return vec2<i32>(quanta, 1);
  }
  return vec2<i32>(0, 0);
}

@compute @workgroup_size(64)
fn reset_ledger_ss(@builtin(global_invocation_id) id: vec3<u32>) {
  if (id.x < params.counts.y && id.x < arrayLength(&fluid_heat)) {
    atomicStore(&fluid_heat[id.x], 0);
  }
  if (id.x == 0u) {
    if (params.counts.y + 2u < arrayLength(&fluid_heat)) {
      atomicStore(&fluid_heat[params.counts.y + 0u], 0);
      atomicStore(&fluid_heat[params.counts.y + 1u], 0);
      atomicStore(&fluid_heat[params.counts.y + 2u], 0);
    }
    atomicStore(&coupling_ledger[0], 0);
    atomicStore(&coupling_ledger[1], 0);
    atomicStore(&coupling_ledger[3], 0);
  }
}

@compute @workgroup_size(64)
fn couple_members_ss(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.counts.x) { return; }
  let state = member_thermo[i];
  let mass_m = members[i * 2u].w;
  if (state.w == 0.0 || !(mass_m > 0.0)) { return; }
  let k_m = mix(params.melt.y, params.melt.z, clamp(state.z, 0.0, 1.0));
  if (!(k_m > 0.0)) { return; }
  let x_m = member_world[i * 2u].xyz;
  let a = params.geom.x;
  let dt = params.melt.w;
  let quantum = params.geom.z;
  var inv_c_m = 0.0;
  if (state.z <= 0.0) { inv_c_m = 1.0 / (mass_m * params.solid.z); }
  else if (state.z >= 1.0) { inv_c_m = 1.0 / (mass_m * params.liquid.z); }

  let base_spacing = params.ss_geom.x;
  var net_quanta = 0;
  var pairs = 0;

  if (base_spacing > 0.0) {
    if (!ss_dir_valid()) { return; }
    let cell_count = fluid_directory[18u];
    let keys_off = fluid_directory[29u];
    let offsets_off = fluid_directory[30u];
    let members_off = fluid_directory[31u];
    let chart_id = u32(max(0.0, floor(params.ss_geom.y + 0.5)));
    let min_level = i32(round(params.ss_geom.z));
    let max_level = i32(round(params.ss_geom.w));
    let max_reach = 4.0 * a + params.geom.y;
    for (var level = min_level; level <= max_level; level = level + 1i) {
      let spacing = base_spacing * exp2(f32(level));
      if (!(spacing > 0.0)) { continue; }
      let level_key = bitcast<u32>(level) ^ 0x80000000u;
      let halo_needed = i32(ceil(max_reach / spacing));
      let halo_r = clamp(halo_needed, 1i, 8i);
      if (halo_needed > 8i) { atomicOr(&fluid_heat[params.counts.y + 2u], 4); }
      let base_cell = vec3<i32>(floor((x_m - params.ss_origin.xyz) / spacing - vec3<f32>(params.ss_origin.w)));
      for (var dz = -halo_r; dz <= halo_r; dz = dz + 1i) {
        for (var dy = -halo_r; dy <= halo_r; dy = dy + 1i) {
          for (var dx = -halo_r; dx <= halo_r; dx = dx + 1i) {
            let c = base_cell + vec3<i32>(dx, dy, dz);
            let want_key = array<u32, 5>(
              chart_id,
              level_key,
              bitcast<u32>(c.x) ^ 0x80000000u,
              bitcast<u32>(c.y) ^ 0x80000000u,
              bitcast<u32>(c.z) ^ 0x80000000u
            );
            let cell_idx = ss_find_cell(cell_count, keys_off, want_key);
            if (cell_idx == 0xffffffffu) { continue; }
            let begin = fluid_directory[offsets_off + cell_idx];
            let end = fluid_directory[offsets_off + cell_idx + 1u];
            for (var m = begin; m < end; m = m + 1u) {
              let j = fluid_directory[members_off + m];
              let res = couple_member_with_fluid_particle(j, x_m, state.y, k_m, inv_c_m, a, dt, quantum);
              net_quanta += res.x;
              pairs += res.y;
            }
          }
        }
      }
    }
  } else {
    // Bounded direct-pair fallback (LAW_FALLBACK_POLICIES.DIRECT_PAIR) for standalone unit tests.
    for (var j = 0u; j < params.counts.y; j = j + 1u) {
      let res = couple_member_with_fluid_particle(j, x_m, state.y, k_m, inv_c_m, a, dt, quantum);
      net_quanta += res.x;
      pairs += res.y;
    }
  }

  if (pairs == 0) { return; }
  let u = state.x + f32(net_quanta) * quantum / mass_m;
  let c = caloric(u);
  member_thermo[i] = vec4<f32>(u, c.x, c.y, state.w);
  atomicAdd(&fluid_heat[params.counts.y + 0u], net_quanta);
  atomicAdd(&fluid_heat[params.counts.y + 1u], pairs);
}

@compute @workgroup_size(64)
fn apply_fluid_heat_ss(@builtin(global_invocation_id) id: vec3<u32>) {
  let j = id.x;
  if (j == 0u && params.counts.y + 2u < arrayLength(&fluid_heat)) {
    let q_tot = atomicExchange(&fluid_heat[params.counts.y + 0u], 0);
    let p_tot = atomicExchange(&fluid_heat[params.counts.y + 1u], 0);
    let e_tot = atomicExchange(&fluid_heat[params.counts.y + 2u], 0);
    if (q_tot != 0) { atomicAdd(&coupling_ledger[0], q_tot); }
    if (p_tot != 0) { atomicAdd(&coupling_ledger[1], p_tot); }
    if (e_tot != 0) { atomicOr(&coupling_ledger[2], e_tot); }
  }
  if (j >= params.counts.y || j >= arrayLength(&fluid_heat)) { return; }
  let net_quanta = atomicExchange(&fluid_heat[j], 0);
  if (net_quanta == 0) { return; }
  let p = fluid_state[j * 2u];
  if (!(p.w > 0.0)) { return; }
  let v = fluid_state[j * 2u + 1u];
  let delta_e_fluid = -f32(net_quanta) * params.geom.z;
  if (params.counts.w > 0u && j < params.counts.w) {
    let pkt = el_from_f32_bits(bitcast<u32>(delta_e_fluid));
    let u_word = j * EM_WORDS;
    let s_word = params.counts.w * EM_WORDS + u_word;
    let next_u = el_add(energy_row_load(u_word), pkt.value);
    let next_s = el_add(energy_row_load(s_word), pkt.value);
    let proj = el_project_f32_bits(next_u.value);
    if ((pkt.error | next_u.error | next_s.error | proj.error) == 0u) {
      energy_row_store(u_word, next_u.value);
      energy_row_store(s_word, next_s.value);
      fluid_state[j * 2u + 1u] = vec4<f32>(v.xyz, bitcast<f32>(proj.bits) / p.w);
    } else {
      atomicOr(&coupling_ledger[2], 2);
      fluid_state[j * 2u + 1u] = vec4<f32>(v.xyz, v.w + delta_e_fluid / p.w);
    }
  } else {
    fluid_state[j * 2u + 1u] = vec4<f32>(v.xyz, v.w + delta_e_fluid / p.w);
  }
}
`;function Ms(e){let t=new Float32Array(Math.max(1,e.length)*4);return e.forEach((e,n)=>t.set([e.materialId,e.phaseId,e.conductivityWPerMK,e.heatCapacityJPerKgK],n*4)),t}function Ns({device:e,memberCount:t,memberBuffer:n,memberWorldBuffer:r,fluidTable:i,solidBranch:a,liquidBranch:o,meltTemperatureK:s,solidConductivity:c,liquidConductivity:l,halfPitchM:u,slopM:d=5e-4,quantumJ:f=1e-9,limit:p=.125}={}){let m=[`uniform`,`read-only-storage`,`read-only-storage`,`storage`,`storage`,`read-only-storage`,`read-only-storage`,`storage`,`storage`,`read-only-storage`,`storage`],h={reset_ledger_ss:[0,7,8],couple_members_ss:[0,1,2,3,4,5,6,7,9],apply_fluid_heat_ss:[0,4,7,8,10]},g=Object.fromEntries(Object.entries(h).map(([t,n])=>[t,A(e,{cacheKey:`ulg-solid-fluid-thermal-ss-${t}.v4`,label:`ulg-solid-fluid-thermal-ss-${t}`,code:js,entryPoint:t,bindings:n.map(e=>j(e,m[e]))})])),_=e.createBuffer({label:`ulg-solid-fluid-thermal-table`,size:Math.max(16,i.byteLength),usage:ks.STORAGE|ks.COPY_DST});e.queue.writeBuffer(_,0,i);let v=null,y=0;function b(t){let n=Math.max(64,t);return v&&y>=n?v:(v?.destroy(),y=n,v=e.createBuffer({label:`ulg-solid-fluid-ss-heat`,size:(n+4)*4,usage:ks.STORAGE|ks.COPY_DST}),v)}let x=e.createBuffer({label:`ulg-solid-fluid-thermal-ledger`,size:16,usage:ks.STORAGE|ks.COPY_SRC|ks.COPY_DST}),S=e.createBuffer({label:`ulg-solid-fluid-thermal-dir-placeholder`,size:16,usage:ks.STORAGE}),C=e.createBuffer({label:`ulg-solid-fluid-thermal-exact-placeholder`,size:16,usage:ks.STORAGE}),w=e.createBuffer({label:`ulg-solid-fluid-thermal-params`,size:112,usage:ks.UNIFORM|ks.COPY_DST}),T=new ArrayBuffer(112),E=new Uint32Array(T),D=new Float32Array(T);return D.set([a.referenceTemperatureK,a.referenceInternalEnergyJPerKg,a.cvJPerKgK,a.energyMaxJPerKg],4),D.set([o.referenceTemperatureK,o.referenceInternalEnergyJPerKg,o.cvJPerKgK,o.energyMinJPerKg],8),D.set([s,c,l,0],12),D.set([u,d,f,p],16),Object.freeze({ledgerBuffer:x,quantumJ:f,slopM:d,spatialAuthority:As,prepare(n,r,{particleCount:a=0,exactEnergyBuffer:o=null,exactEnergyRowCount:s=0,fluidDirectoryBuffer:c=null,fluidBaseGridSpacingM:l=0,fluidChartId:u=0,fluidMinLevel:d=0,fluidMaxLevel:f=0,fluidOriginM:p=null,fluidCellBias:m=0}={}){if(!(a>0))return!1;b(a);let h=!!(c&&Number(l)>0),g=o&&s>0?s:0,_=Array.isArray(p)&&Number(p[0])||0,v=Array.isArray(p)&&Number(p[1])||0,y=Array.isArray(p)&&Number(p[2])||0;return E.set([t,a,i.length/4,g],0),D[15]=r,D.set([h?Number(l):0,Number(u)||0,Number(d)||0,Number(f)||0],20),D.set([_,v,y,Number(m)||0],24),e.queue.writeBuffer(w,0,T),!0},encode(a,o,{memberThermoBuffer:s,fluidStateBuffer:c,fluidThermoBuffer:l,particleCount:u,exactEnergyBuffer:d=null,exactEnergyRowCount:f=0,fluidDirectoryBuffer:p=null,fluidBaseGridSpacingM:m=0,fluidChartId:v=0,fluidMinLevel:y=0,fluidMaxLevel:O=0,fluidOriginM:A=null,fluidCellBias:j=0,pass:M=null,prepared:N=!1}){if(!(u>0))return!1;let P=!!(p&&Number(m)>0),F=d&&f>0?f:0,I=F>0?d:C,L=P?p:S,ee=b(u);if(!N){let n=Array.isArray(A)&&Number(A[0])||0,r=Array.isArray(A)&&Number(A[1])||0,a=Array.isArray(A)&&Number(A[2])||0;E.set([t,u,i.length/4,F],0),D[15]=o,D.set([P?Number(m):0,Number(v)||0,Number(y)||0,Number(O)||0],20),D.set([n,r,a,Number(j)||0],24),e.queue.writeBuffer(w,0,T)}let te=[w,r,n,s,c,l,_,ee,x,L,I],ne=M??a.beginComputePass({label:`ulg-solid-fluid-thermal-ss`});for(let[n,r]of[[`reset_ledger_ss`,Math.max(1,u)],[`couple_members_ss`,t],[`apply_fluid_heat_ss`,u]]){let t=k(e,{label:`ulg-solid-fluid-thermal-ss-bg-${n}`,layout:g[n].bindGroupLayout,entries:h[n].map(e=>({binding:e,resource:{buffer:te[e]}}))});ne.setPipeline(g[n].pipeline),ne.setBindGroup(0,t),ne.dispatchWorkgroups(Math.ceil(r/64))}return M||ne.end(),!0},destroy(){v?.destroy();for(let e of[_,x,S,C,w])e.destroy()}})}const Ps=ie,Fs=4*Ps.wordCount,q=Object.freeze({STORAGE:128,UNIFORM:64,COPY_SRC:4,COPY_DST:8});function Is({workgroupSize:e=64}={}){if(![16,32,64,128,256].includes(e))throw RangeError(`Unsupported rigid workgroup size`);return`
${D(Ps)}
${L(Ps)}
${ne(Ps,{prefix:`rr`,counters:`reduction_counters`})}
${ne(Ps,{prefix:`cc`,counters:`contact_counters`})}
struct RigidParams {
  // body_count, member_count, proxy_count, unused
  counts: vec4<u32>,
  // gravity xyz, dt
  gravity_dt: vec4<f32>,
  // external torque xyz (world, applied to every body; driven-rotation gate), unused
  torque: vec4<f32>,
  // box xyz (walls at 0 and box), unused
  box: vec4<f32>,
  // restitution, friction coefficient, Baumgarte factor, penetration slop (m)
  contact: vec4<f32>,
  // restitution threshold speed (m/s), body-body reach speed (m/s), unused...
  contact2: vec4<f32>,
};
@group(0) @binding(0) var<uniform> params: RigidParams;
@group(0) @binding(1) var<storage, read_write> frames: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> members: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> member_world: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> reduction_counters: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read_write> reductions: array<u32>;
// Contact proxies, 8 words: body-frame position xyz, radius; bodyId (u32), member id, unused, unused.
@group(0) @binding(6) var<storage, read_write> proxies: array<vec4<f32>>;
// Per-proxy accumulators, 16 words. Wall contact: normal impulse, approach
// speed at step start, wall tag, unused; tangential impulse xyz, unused. Body
// contact (SOL-2): normal impulse, approach speed, partner proxy + 1, unused;
// tangential impulse xyz, unused.
@group(0) @binding(7) var<storage, read_write> proxy_state: array<vec4<f32>>;
@group(0) @binding(8) var<storage, read_write> contact_counters: array<atomic<u32>>;
// Cumulative exact contact impulse per body (3 rows of EM_WORDS): the
// reaction on the walls is its negative.
@group(0) @binding(9) var<storage, read_write> impulse_ledger: array<u32>;
// Per body, 4 vec4: the seed lattice axes in the body frame (3) and the pitch.
@group(0) @binding(10) var<storage, read_write> lattice: array<vec4<f32>>;
// Per body, 8 vec4: the rebased frame (flag in rebase[base + 7].x).
@group(0) @binding(11) var<storage, read_write> rebase: array<vec4<f32>>;
// Per-body bounding-sphere & proxy-index bounds for exact multi-body (bodyCount >= 2)
// broadphase culling: [max_bound_r_bits, min_proxy, max_proxy_plus_1, alive_count] per body.
// Zero private spatial hash table or bucket array; single-body scenes use a 16-byte placeholder.
@group(0) @binding(12) var<storage, read_write> body_bounds: array<atomic<u32>>;

const FRAME_VEC4: u32 = ${32/4}u;
const MEMBER_VEC4: u32 = ${8/4}u;
const ROWS: u32 = 16u;
const BODY_BOUNDS_EMPTY_PROXY: u32 = 0xffffffffu;

fn quat_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {
  return vec4<f32>(
    a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz),
    a.w * b.w - dot(a.xyz, b.xyz));
}
fn quat_rotate(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}
fn quat_rotate_inverse(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  return quat_rotate(vec4<f32>(-q.xyz, q.w), v);
}
// A rotation of the body about its own principal axis k by theta: q <- q * r.
fn axis_quat(k: u32, theta: f32) -> vec4<f32> {
  let s = sin(0.5 * theta);
  var axis = vec3<f32>(0.0);
  axis[k] = s;
  return vec4<f32>(axis, cos(0.5 * theta));
}
// Body-frame angular momentum under the body's rotation about axis k by
// theta: pi <- Rot(k, -theta) pi.
fn rotate_pi(pi: vec3<f32>, k: u32, theta: f32) -> vec3<f32> {
  let c = cos(theta); let s = sin(theta);
  var out = pi;
  let a = (k + 1u) % 3u; let b = (k + 2u) % 3u;
  out[a] = c * pi[a] + s * pi[b];
  out[b] = -s * pi[a] + c * pi[b];
  return out;
}
fn free_rotation_substep(state: ptr<function, vec4<f32>>, pi: ptr<function, vec3<f32>>,
    inertia: vec3<f32>, k: u32, h: f32) {
  let theta = h * (*pi)[k] / inertia[k];
  *state = quat_mul(*state, axis_quat(k, theta));
  *pi = rotate_pi(*pi, k, theta);
}

@compute @workgroup_size(64)
fn integrate_bodies(@builtin(global_invocation_id) id: vec3<u32>) {
  let body = id.x;
  if (body >= params.counts.x) { return; }
  let base = body * FRAME_VEC4;
  let f0 = frames[base]; var q = frames[base + 1u]; var p = frames[base + 2u].xyz;
  var l = frames[base + 3u].xyz; let inertia = frames[base + 4u].xyz;
  let mass = f0.w; let h = params.gravity_dt.w;
  if (!(mass > 0.0) || !(h > 0.0)) { return; }
  // Half kick: gravity acts at the centre of mass (no torque); the uniform
  // torque parameter drives rotation for the GPU gates.
  let force = mass * params.gravity_dt.xyz;
  p = p + 0.5 * h * force;
  l = l + 0.5 * h * params.torque.xyz;
  let x = f0.xyz + h * p / mass;
  // Free rotation: world L fixed; body-frame pi rotates with the body.
  var pi = quat_rotate_inverse(q, l);
  free_rotation_substep(&q, &pi, inertia, 0u, 0.5 * h);
  free_rotation_substep(&q, &pi, inertia, 1u, 0.5 * h);
  free_rotation_substep(&q, &pi, inertia, 2u, h);
  free_rotation_substep(&q, &pi, inertia, 1u, 0.5 * h);
  free_rotation_substep(&q, &pi, inertia, 0u, 0.5 * h);
  q = q / length(q);
  p = p + 0.5 * h * force;
  l = l + 0.5 * h * params.torque.xyz;
  frames[base] = vec4<f32>(x, mass);
  frames[base + 1u] = q;
  frames[base + 2u] = vec4<f32>(p, 0.0);
  frames[base + 3u] = vec4<f32>(l, 0.0);
}

fn body_angular_velocity(base: u32) -> vec3<f32> {
  let q = frames[base + 1u]; let l = frames[base + 3u].xyz; let inertia = frames[base + 4u].xyz;
  return quat_rotate(q, quat_rotate_inverse(q, l) / inertia);
}

// ---- Contact path (bodies with proxies): kick, K projected-Jacobi contact
// iterations against the six box walls, then drift. Symplectic Euler.
const CROWS: u32 = 6u;
fn contact_count_word(body: u32) -> u32 { return params.counts.x * CROWS * ${Fs}u + body; }

@compute @workgroup_size(64)
fn kick_bodies(@builtin(global_invocation_id) id: vec3<u32>) {
  let body = id.x;
  if (body >= params.counts.x) { return; }
  let base = body * FRAME_VEC4;
  let mass = frames[base].w; let h = params.gravity_dt.w;
  if (!(mass > 0.0) || !(h > 0.0)) { return; }
  frames[base + 2u] = vec4<f32>(frames[base + 2u].xyz + h * mass * params.gravity_dt.xyz, 0.0);
  frames[base + 3u] = vec4<f32>(frames[base + 3u].xyz + h * params.torque.xyz, 0.0);
  // Word 29 counts contact iterations within the step.
  let w7 = frames[base + 7u];
  frames[base + 7u] = vec4<f32>(w7.x, bitcast<f32>(0u), w7.z, w7.w);
}

fn world_inverse_inertia(q: vec4<f32>, inertia: vec3<f32>, a: vec3<f32>) -> vec3<f32> {
  return quat_rotate(q, quat_rotate_inverse(q, a) / inertia);
}

struct ProxyGeometry {
  body: u32, base: u32, wall: u32, valid: u32,
  r: vec3<f32>, gap: f32,
  normal: vec3<f32>, vn: f32,
  vp: vec3<f32>, mass: f32,
};
// World geometry of proxy i against its nearest wall (the box is [0, box]).
fn proxy_geometry(i: u32) -> ProxyGeometry {
  var g: ProxyGeometry;
  let proxy = proxies[i * 2u];
  g.body = bitcast<u32>(proxies[i * 2u + 1u].x);
  if (body_out_of_range(g.body)) { g.valid = 0u; return g; }
  // A released (melted) member no longer touches anything.
  let owner = bitcast<u32>(proxies[i * 2u + 1u].y);
  if (!(members[owner * MEMBER_VEC4].w > 0.0)) { g.valid = 0u; return g; }
  g.valid = 1u; g.base = g.body * FRAME_VEC4;
  let f0 = frames[g.base]; let q = frames[g.base + 1u];
  g.mass = f0.w;
  g.r = quat_rotate(q, proxy.xyz);
  let p = f0.xyz + g.r; let radius = proxy.w;
  g.vp = frames[g.base + 2u].xyz / g.mass + cross(body_angular_velocity(g.base), g.r);
  g.normal = vec3<f32>(0.0, 1.0, 0.0); g.gap = p.y - radius; g.wall = 0u;
  var candidates = array<vec4<f32>, 5>(
    vec4<f32>(0.0, -1.0, 0.0, params.box.y - p.y - radius),
    vec4<f32>(1.0, 0.0, 0.0, p.x - radius), vec4<f32>(-1.0, 0.0, 0.0, params.box.x - p.x - radius),
    vec4<f32>(0.0, 0.0, 1.0, p.z - radius), vec4<f32>(0.0, 0.0, -1.0, params.box.z - p.z - radius));
  for (var k = 0u; k < 5u; k++) {
    if (candidates[k].w < g.gap) { g.gap = candidates[k].w; g.normal = candidates[k].xyz; g.wall = k + 1u; }
  }
  g.vn = dot(g.vp, g.normal);
  return g;
}
fn body_out_of_range(body: u32) -> bool { return body >= params.counts.x; }
fn scatter_contact_impulse(body: u32, r: vec3<f32>, impulse: vec3<f32>) {
  let angular = cross(r, impulse);
  let row = body * CROWS;
  var error = 0u;
  error |= cc_scatter_f32(row, bitcast<u32>(impulse.x)); error |= cc_scatter_f32(row + 1u, bitcast<u32>(impulse.y));
  error |= cc_scatter_f32(row + 2u, bitcast<u32>(impulse.z)); error |= cc_scatter_f32(row + 3u, bitcast<u32>(angular.x));
  error |= cc_scatter_f32(row + 4u, bitcast<u32>(angular.y)); error |= cc_scatter_f32(row + 5u, bitcast<u32>(angular.z));
  if (error != 0u) { atomicOr(&contact_counters[contact_count_word(params.counts.x)], error << 16u); }
}

// Warm start: a proxy still near the same wall keeps last step's accumulated
// normal and friction impulses and applies them before the iterations, so a
// resting load is carried from step to step instead of rebuilt from zero
// (which leaves residual slip and rocking). Otherwise its state resets. The
// approach speed for restitution is recorded here, before any impulse.
@compute @workgroup_size(64)
fn warm_start_proxies(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.counts.z) { return; }
  let g = proxy_geometry(i);
  if (g.valid == 0u) { return; }
  var state0 = proxy_state[i * 4u]; var state1 = proxy_state[i * 4u + 1u];
  let radius = proxies[i * 2u].w;
  let near = g.gap <= params.contact.w + 0.25 * radius;
  if (u32(state0.z) != g.wall + 1u || !near) {
    proxy_state[i * 4u] = vec4<f32>(0.0, g.vn, f32(g.wall + 1u), 0.0);
    proxy_state[i * 4u + 1u] = vec4<f32>(0.0);
    return;
  }
  proxy_state[i * 4u] = vec4<f32>(state0.x, g.vn, state0.z, 0.0);
  if (state0.x > 0.0) {
    atomicAdd(&contact_counters[contact_count_word(g.body)], 1u);
    scatter_contact_impulse(g.body, g.r, state0.x * g.normal + state1.xyz);
  }
}

@compute @workgroup_size(64)
fn contact_proxies(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.counts.z) { return; }
  let g = proxy_geometry(i);
  if (g.valid == 0u) { return; }
  let q = frames[g.base + 1u]; let inertia = frames[g.base + 4u].xyz;
  let h = params.gravity_dt.w;
  let previous_count = max(bitcast<u32>(frames[g.base + 7u].x), 1u);
  let state0 = proxy_state[i * 4u]; let state1 = proxy_state[i * 4u + 1u];
  // Speculative contact: a proxy that cannot reach the wall this step and
  // holds no impulse is inactive.
  if (g.gap > 0.0 && g.gap + h * min(g.vn, 0.0) > 0.0 && state0.x == 0.0) { return; }
  atomicAdd(&contact_counters[contact_count_word(g.body)], 1u);
  // Normal target: close a positive gap within the step; push out a
  // penetration beyond the slop (Baumgarte); Newton restitution of the
  // approach speed at the step's start above the threshold.
  var normal_target = -g.gap / h;
  if (g.gap < 0.0) { normal_target = params.contact.z * max(-g.gap - params.contact.w, 0.0) / h; }
  if (state0.y < -params.contact2.x) { normal_target = max(normal_target, -params.contact.x * state0.y); }
  let rn = cross(g.r, g.normal);
  let kn = 1.0 / g.mass + dot(rn, world_inverse_inertia(q, inertia, rn));
  let share = f32(previous_count);
  let lambda_old = state0.x;
  let lambda_new = max(lambda_old + (normal_target - g.vn) / (kn * share), 0.0);
  let dn = lambda_new - lambda_old;
  // Coulomb friction on the accumulated tangential impulse.
  let vt = g.vp - g.vn * g.normal;
  var dt_vec = vec3<f32>(0.0);
  let vt_len = length(vt);
  var tangential = state1.xyz;
  let limit = params.contact.y * lambda_new;
  if (vt_len > 1.0e-9) {
    let t = vt / vt_len; let rt = cross(g.r, t);
    let kt = 1.0 / g.mass + dot(rt, world_inverse_inertia(q, inertia, rt));
    tangential = tangential - t * (vt_len / (kt * share));
  }
  let c_len = length(tangential);
  if (c_len > limit) { tangential = tangential * (limit / max(c_len, 1.0e-30)); }
  dt_vec = tangential - state1.xyz;
  proxy_state[i * 4u] = vec4<f32>(lambda_new, state0.y, state0.z, 0.0);
  proxy_state[i * 4u + 1u] = vec4<f32>(tangential, 0.0);
  scatter_contact_impulse(g.body, g.r, dn * g.normal + dt_vec);
}

// ---- SOL-2 body-body contact. Each proxy pairs with its nearest proxy on
// another body; the lower proxy index owns the pair, so every pair is solved
// once. Equal and opposite impulses are scattered exactly into both bodies,
// so the system's linear momentum is conserved bit-exactly and its angular
// momentum to f32 rounding of the lever arms. The partner is found once per
// step (warm_start_pairs, O(P^2 / 2)) and reused by the iterations.
fn proxy_alive(i: u32) -> bool {
  let body = bitcast<u32>(proxies[i * 2u + 1u].x);
  if (body_out_of_range(body)) { return false; }
  return members[bitcast<u32>(proxies[i * 2u + 1u].y) * MEMBER_VEC4].w > 0.0;
}
fn proxy_body(i: u32) -> u32 { return bitcast<u32>(proxies[i * 2u + 1u].x); }
fn proxy_lever(i: u32) -> vec3<f32> {
  return quat_rotate(frames[proxy_body(i) * FRAME_VEC4 + 1u], proxies[i * 2u].xyz);
}
fn proxy_world_point(i: u32) -> vec3<f32> { return frames[proxy_body(i) * FRAME_VEC4].xyz + proxy_lever(i); }
fn proxy_point_velocity(i: u32, r: vec3<f32>) -> vec3<f32> {
  let base = proxy_body(i) * FRAME_VEC4;
  return frames[base + 2u].xyz / frames[base].w + cross(body_angular_velocity(base), r);
}
struct PairGeometry {
  valid: u32, a: u32, b: u32, unused: u32,
  ra: vec3<f32>, gap: f32,
  rb: vec3<f32>, vn: f32,
  normal: vec3<f32>, k: f32,
  vrel: vec3<f32>, unused2: f32,
};
fn pair_geometry(i: u32, j: u32) -> PairGeometry {
  var g: PairGeometry;
  g.valid = 0u;
  if (j >= params.counts.z || !proxy_alive(i) || !proxy_alive(j)) { return g; }
  g.a = proxy_body(i); g.b = proxy_body(j);
  if (g.a == g.b) { return g; }
  let xa = frames[g.a * FRAME_VEC4].xyz; let xb = frames[g.b * FRAME_VEC4].xyz;
  let pa = xa + proxy_lever(i); let pb = xb + proxy_lever(j);
  let d = pa - pb;
  let dist = length(d);
  if (!(dist > 1.0e-9)) { return g; }
  g.normal = d / dist;
  let radius_b = proxies[j * 2u].w;
  g.gap = dist - proxies[i * 2u].w - radius_b;
  // One shared application point (midway between the sphere surfaces) for
  // both bodies, so friction carries no spurious torque: c x J - c x J = 0.
  let contact = pb + g.normal * (radius_b + 0.5 * g.gap);
  g.ra = contact - xa; g.rb = contact - xb;
  g.vrel = proxy_point_velocity(i, g.ra) - proxy_point_velocity(j, g.rb);
  g.vn = dot(g.vrel, g.normal);
  let qa = frames[g.a * FRAME_VEC4 + 1u]; let ia = frames[g.a * FRAME_VEC4 + 4u].xyz;
  let qb = frames[g.b * FRAME_VEC4 + 1u]; let ib = frames[g.b * FRAME_VEC4 + 4u].xyz;
  let rna = cross(g.ra, g.normal); let rnb = cross(g.rb, g.normal);
  g.k = 1.0 / frames[g.a * FRAME_VEC4].w + 1.0 / frames[g.b * FRAME_VEC4].w
    + dot(rna, world_inverse_inertia(qa, ia, rna)) + dot(rnb, world_inverse_inertia(qb, ib, rnb));
  g.valid = 1u;
  return g;
}
fn pair_tangent_k(g: PairGeometry, t: vec3<f32>) -> f32 {
  let qa = frames[g.a * FRAME_VEC4 + 1u]; let ia = frames[g.a * FRAME_VEC4 + 4u].xyz;
  let qb = frames[g.b * FRAME_VEC4 + 1u]; let ib = frames[g.b * FRAME_VEC4 + 4u].xyz;
  let rta = cross(g.ra, t); let rtb = cross(g.rb, t);
  return 1.0 / frames[g.a * FRAME_VEC4].w + 1.0 / frames[g.b * FRAME_VEC4].w
    + dot(rta, world_inverse_inertia(qa, ia, rta)) + dot(rtb, world_inverse_inertia(qb, ib, rtb));
}
fn scatter_pair_impulse(g: PairGeometry, impulse: vec3<f32>) {
  scatter_contact_impulse(g.a, g.ra, impulse);
  scatter_contact_impulse(g.b, g.rb, -impulse);
}

@compute @workgroup_size(64)
fn clear_body_bounds(@builtin(global_invocation_id) id: vec3<u32>) {
  let b = id.x;
  if (params.counts.w == 0u || b >= params.counts.x) { return; }
  atomicStore(&body_bounds[b * 4u + 0u], 0u);
  atomicStore(&body_bounds[b * 4u + 1u], BODY_BOUNDS_EMPTY_PROXY);
  atomicStore(&body_bounds[b * 4u + 2u], 0u);
  atomicStore(&body_bounds[b * 4u + 3u], 0u);
}

@compute @workgroup_size(64)
fn measure_body_bounds(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (params.counts.w == 0u || i >= params.counts.z || params.counts.x < 2u || !proxy_alive(i)) { return; }
  let body = proxy_body(i);
  let p0 = proxies[i * 2u];
  let bound_r = length(p0.xyz) + max(p0.w, 0.0);
  if (bound_r > 0.0) { atomicMax(&body_bounds[body * 4u + 0u], bitcast<u32>(bound_r)); }
  atomicMin(&body_bounds[body * 4u + 1u], i);
  atomicMax(&body_bounds[body * 4u + 2u], i + 1u);
  atomicAdd(&body_bounds[body * 4u + 3u], 1u);
}

@compute @workgroup_size(64)
fn warm_start_pairs(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (params.counts.w == 0u || i >= params.counts.z || params.counts.x < 2u) { return; }
  let s0 = proxy_state[i * 4u + 2u]; let s1 = proxy_state[i * 4u + 3u];
  var best = 3.0e38; var partner = 0xffffffffu;
  // Reach: the same near band as the walls, widened by this step's approach.
  let radius = proxies[i * 2u].w;
  let reach = params.contact.w + 0.25 * radius;
  let max_pair_gap = reach + params.gravity_dt.w * 2.0 * params.contact2.y;
  if (proxy_alive(i)) {
    let body = proxy_body(i);
    let p = proxy_world_point(i);
    let body_count = params.counts.x;
    for (var other_body = 0u; other_body < body_count; other_body++) {
      if (other_body == body) { continue; }
      if (atomicLoad(&body_bounds[other_body * 4u + 3u]) == 0u) { continue; }
      let other_com = frames[other_body * FRAME_VEC4].xyz;
      let other_bound_r = bitcast<f32>(atomicLoad(&body_bounds[other_body * 4u + 0u]));
      // Exact O(1) body bounding-sphere cull (triangle inequality guarantees no false negatives).
      if (length(other_com - p) > other_bound_r + radius + max_pair_gap) { continue; }
      let lo_j = max(i + 1u, atomicLoad(&body_bounds[other_body * 4u + 1u]));
      let hi_j = min(params.counts.z, atomicLoad(&body_bounds[other_body * 4u + 2u]));
      for (var j = lo_j; j < hi_j; j++) {
        if (proxy_body(j) != other_body || !proxy_alive(j)) { continue; }
        let gap = length(proxy_world_point(j) - p) - radius - proxies[j * 2u].w;
        if (gap < best || (gap == best && j < partner)) { best = gap; partner = j; }
      }
    }
  }
  if (partner == 0xffffffffu || best > max_pair_gap) {
    proxy_state[i * 4u + 2u] = vec4<f32>(0.0, 0.0, 0.0, 0.0);
    proxy_state[i * 4u + 3u] = vec4<f32>(0.0);
    return;
  }
  let g = pair_geometry(i, partner);
  if (g.valid == 0u) { proxy_state[i * 4u + 2u] = vec4<f32>(0.0); proxy_state[i * 4u + 3u] = vec4<f32>(0.0); return; }
  if (u32(s0.z) != partner + 1u || best > reach) {
    proxy_state[i * 4u + 2u] = vec4<f32>(0.0, g.vn, f32(partner + 1u), 0.0);
    proxy_state[i * 4u + 3u] = vec4<f32>(0.0);
    return;
  }
  proxy_state[i * 4u + 2u] = vec4<f32>(s0.x, g.vn, s0.z, 0.0);
  if (s0.x > 0.0) {
    atomicAdd(&contact_counters[contact_count_word(g.a)], 1u);
    atomicAdd(&contact_counters[contact_count_word(g.b)], 1u);
    scatter_pair_impulse(g, s0.x * g.normal + s1.xyz);
  }
}

@compute @workgroup_size(64)
fn contact_pairs(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.counts.z || params.counts.x < 2u) { return; }
  let s0 = proxy_state[i * 4u + 2u]; let s1 = proxy_state[i * 4u + 3u];
  if (s0.z < 0.5) { return; }
  let g = pair_geometry(i, u32(s0.z) - 1u);
  if (g.valid == 0u) { return; }
  let h = params.gravity_dt.w;
  if (g.gap > 0.0 && g.gap + h * min(g.vn, 0.0) > 0.0 && s0.x == 0.0) { return; }
  atomicAdd(&contact_counters[contact_count_word(g.a)], 1u);
  atomicAdd(&contact_counters[contact_count_word(g.b)], 1u);
  var normal_target = -g.gap / h;
  if (g.gap < 0.0) { normal_target = params.contact.z * max(-g.gap - params.contact.w, 0.0) / h; }
  if (s0.y < -params.contact2.x) { normal_target = max(normal_target, -params.contact.x * s0.y); }
  // Jacobi share: the larger of the two bodies' previous contact counts.
  let share = f32(max(max(bitcast<u32>(frames[g.a * FRAME_VEC4 + 7u].x), bitcast<u32>(frames[g.b * FRAME_VEC4 + 7u].x)), 1u));
  let lambda_new = max(s0.x + (normal_target - g.vn) / (g.k * share), 0.0);
  let dn = lambda_new - s0.x;
  let vt = g.vrel - g.vn * g.normal;
  let vt_len = length(vt);
  var tangential = s1.xyz;
  if (vt_len > 1.0e-9) {
    let t = vt / vt_len;
    tangential = tangential - t * (vt_len / (pair_tangent_k(g, t) * share));
  }
  let limit = params.contact.y * lambda_new;
  let c_len = length(tangential);
  if (c_len > limit) { tangential = tangential * (limit / max(c_len, 1.0e-30)); }
  proxy_state[i * 4u + 2u] = vec4<f32>(lambda_new, s0.y, s0.z, 0.0);
  proxy_state[i * 4u + 3u] = vec4<f32>(tangential, 0.0);
  scatter_pair_impulse(g, dn * g.normal + (tangential - s1.xyz));
}

@compute @workgroup_size(64)
fn apply_contact(@builtin(global_invocation_id) id: vec3<u32>) {
  let body = id.x;
  if (body >= params.counts.x) { return; }
  let base = body * FRAME_VEC4; let row = body * CROWS;
  var sums = array<f32, 6>(0.0, 0.0, 0.0, 0.0, 0.0, 0.0);
  for (var k = 0u; k < CROWS; k++) {
    let total = cc_drain(row + k);
    sums[k] = bitcast<f32>(el_project_f32_bits(total.value).bits);
    if (k < 3u) {
      // Cumulative exact impulse (the wall reaction is its negative).
      var ledger: ExactMass;
      for (var w = 0u; w < EM_WORDS; w++) { ledger.words[w] = impulse_ledger[(body * 3u + k) * EM_WORDS + w]; }
      let next = el_add(ledger, total.value);
      for (var w = 0u; w < EM_WORDS; w++) { impulse_ledger[(body * 3u + k) * EM_WORDS + w] = next.value.words[w]; }
    }
  }
  frames[base + 2u] = vec4<f32>(frames[base + 2u].xyz + vec3<f32>(sums[0], sums[1], sums[2]), 0.0);
  frames[base + 3u] = vec4<f32>(frames[base + 3u].xyz + vec3<f32>(sums[3], sums[4], sums[5]), 0.0);
  let count = atomicExchange(&contact_counters[contact_count_word(body)], 0u);
  let w7 = frames[base + 7u];
  frames[base + 7u] = vec4<f32>(bitcast<f32>(count), bitcast<f32>(bitcast<u32>(w7.y) + 1u), w7.z, w7.w);
}

@compute @workgroup_size(64)
fn drift_bodies(@builtin(global_invocation_id) id: vec3<u32>) {
  let body = id.x;
  if (body >= params.counts.x) { return; }
  let base = body * FRAME_VEC4;
  let f0 = frames[base]; var q = frames[base + 1u]; let p = frames[base + 2u].xyz;
  let l = frames[base + 3u].xyz; let inertia = frames[base + 4u].xyz;
  let mass = f0.w; let h = params.gravity_dt.w;
  if (!(mass > 0.0) || !(h > 0.0)) { return; }
  var pi = quat_rotate_inverse(q, l);
  free_rotation_substep(&q, &pi, inertia, 0u, 0.5 * h);
  free_rotation_substep(&q, &pi, inertia, 1u, 0.5 * h);
  free_rotation_substep(&q, &pi, inertia, 2u, h);
  free_rotation_substep(&q, &pi, inertia, 1u, 0.5 * h);
  free_rotation_substep(&q, &pi, inertia, 0u, 0.5 * h);
  frames[base] = vec4<f32>(f0.xyz + h * p / mass, mass);
  frames[base + 1u] = q / length(q);
}

// One thread per member: world pose and velocity from the frame, and the
// member's contributions to its body's exact invariant reductions.
@compute @workgroup_size(${e})
fn regenerate_members(@builtin(global_invocation_id) id: vec3<u32>) {
  let member = id.x;
  if (member >= params.counts.y) { return; }
  let m0 = members[member * MEMBER_VEC4];
  let body = bitcast<u32>(members[member * MEMBER_VEC4 + 1u].x);
  if (body >= params.counts.x) { return; }
  let base = body * FRAME_VEC4;
  let f0 = frames[base]; let q = frames[base + 1u];
  let r = quat_rotate(q, m0.xyz);
  let v = frames[base + 2u].xyz / f0.w + cross(body_angular_velocity(base), r);
  let world = f0.xyz + r;
  member_world[member * 2u] = vec4<f32>(world, m0.w);
  member_world[member * 2u + 1u] = vec4<f32>(v, 0.0);
  let m = m0.w; let row = body * ROWS;
  // Moments about the frame centre use r directly, so they do not carry the
  // rounding of the absolute position.
  let mr = m * r; let mv = m * v;
  let ang = cross(r, mv);
  let values = array<f32, 16>(
    m, m * world.x, m * world.y, m * world.z, mv.x, mv.y, mv.z, ang.x, ang.y, ang.z,
    m * (r.y * r.y + r.z * r.z), m * (r.x * r.x + r.z * r.z), m * (r.x * r.x + r.y * r.y),
    -mr.x * r.y, -mr.x * r.z, -mr.y * r.z);
  var error = 0u;
  for (var k = 0u; k < ROWS; k++) { error |= rr_scatter_f32(row + k, bitcast<u32>(values[k])); }
  if (error != 0u) { atomicOr(&reduction_counters[params.counts.x * ROWS * ${Fs}u], error); }
}

// ---- Rebase after member release (G3 Phase 4b). The fresh exact reductions
// over alive members give the new mass, centre of mass, momentum, angular
// momentum and inertia; the parallel-axis shift moves them to the new
// centre, a cyclic Jacobi sweep re-diagonalizes the inertia, and member,
// proxy and lattice rest coordinates are re-expressed in the new principal
// frame. Momentum carried by released members has already left with them.
fn reduced(body: u32, k: u32) -> f32 {
  var value: ExactMass;
  let row = body * ROWS + k;
  for (var w = 0u; w < EM_WORDS; w++) { value.words[w] = reductions[row * EM_WORDS + w]; }
  return bitcast<f32>(el_project_f32_bits(value).bits);
}
fn quat_from_columns(c0: vec3<f32>, c1: vec3<f32>, c2: vec3<f32>) -> vec4<f32> {
  let trace = c0.x + c1.y + c2.z;
  var q: vec4<f32>;
  if (trace > 0.0) {
    let s = 0.5 / sqrt(trace + 1.0);
    q = vec4<f32>((c1.z - c2.y) * s, (c2.x - c0.z) * s, (c0.y - c1.x) * s, 0.25 / s);
  } else if (c0.x > c1.y && c0.x > c2.z) {
    let s = 2.0 * sqrt(1.0 + c0.x - c1.y - c2.z);
    q = vec4<f32>(0.25 * s, (c1.x + c0.y) / s, (c2.x + c0.z) / s, (c1.z - c2.y) / s);
  } else if (c1.y > c2.z) {
    let s = 2.0 * sqrt(1.0 + c1.y - c0.x - c2.z);
    q = vec4<f32>((c1.x + c0.y) / s, 0.25 * s, (c2.y + c1.z) / s, (c2.x - c0.z) / s);
  } else {
    let s = 2.0 * sqrt(1.0 + c2.z - c0.x - c1.y);
    q = vec4<f32>((c2.x + c0.z) / s, (c2.y + c1.z) / s, 0.25 * s, (c0.y - c1.x) / s);
  }
  return normalize(q);
}

@compute @workgroup_size(64)
fn rebase_prepare(@builtin(global_invocation_id) id: vec3<u32>) {
  let body = id.x;
  if (body >= params.counts.x) { return; }
  let base = body * FRAME_VEC4;
  rebase[base + 7u] = vec4<f32>(0.0);
  let f0 = frames[base];
  let mass = reduced(body, 0u);
  // A release removes at least one member (>= 1/N of the mass); anything
  // smaller is rounding between the seed's f64 mass and the exact f32 sum.
  if (!(f0.w > 0.0) || abs(mass - f0.w) <= 1.0e-5 * f0.w) { return; }
  if (!(mass > 0.0)) {
    // Every member left: the body is gone (zero mass stops integration).
    rebase[base] = vec4<f32>(f0.xyz, 0.0); rebase[base + 1u] = frames[base + 1u];
    rebase[base + 2u] = vec4<f32>(0.0); rebase[base + 3u] = vec4<f32>(0.0);
    rebase[base + 4u] = frames[base + 4u]; rebase[base + 7u] = vec4<f32>(1.0, 0.0, 0.0, 0.0);
    return;
  }
  let centre = vec3<f32>(reduced(body, 1u), reduced(body, 2u), reduced(body, 3u)) / mass;
  let d = centre - f0.xyz;
  let p = vec3<f32>(reduced(body, 4u), reduced(body, 5u), reduced(body, 6u));
  let l = vec3<f32>(reduced(body, 7u), reduced(body, 8u), reduced(body, 9u)) - cross(d, p);
  // Inertia about the new centre: I_c = I_x - M (|d|^2 1 - d d^T).
  var a = array<array<f32, 3>, 3>();
  let dd = dot(d, d);
  a[0][0] = reduced(body, 10u) - mass * (dd - d.x * d.x);
  a[1][1] = reduced(body, 11u) - mass * (dd - d.y * d.y);
  a[2][2] = reduced(body, 12u) - mass * (dd - d.z * d.z);
  a[0][1] = reduced(body, 13u) + mass * d.x * d.y; a[1][0] = a[0][1];
  a[0][2] = reduced(body, 14u) + mass * d.x * d.z; a[2][0] = a[0][2];
  a[1][2] = reduced(body, 15u) + mass * d.y * d.z; a[2][1] = a[1][2];
  var v = array<array<f32, 3>, 3>();
  v[0][0] = 1.0; v[1][1] = 1.0; v[2][2] = 1.0;
  for (var sweep = 0u; sweep < 12u; sweep++) {
    for (var pair = 0u; pair < 3u; pair++) {
      let pi = select(select(1u, 0u, pair < 2u), 0u, pair == 0u);
      let qi = select(select(2u, 2u, pair == 1u), 1u, pair == 0u);
      let apq = a[pi][qi];
      if (abs(apq) < 1.0e-30) { continue; }
      let theta = (a[qi][qi] - a[pi][pi]) / (2.0 * apq);
      let t = sign(theta + select(0.0, 1.0e-30, theta == 0.0)) / (abs(theta) + sqrt(theta * theta + 1.0));
      let c = 1.0 / sqrt(t * t + 1.0); let s = t * c;
      for (var k = 0u; k < 3u; k++) {
        let akp = a[k][pi]; let akq = a[k][qi];
        a[k][pi] = c * akp - s * akq; a[k][qi] = s * akp + c * akq;
      }
      for (var k = 0u; k < 3u; k++) {
        let apk = a[pi][k]; let aqk = a[qi][k];
        a[pi][k] = c * apk - s * aqk; a[qi][k] = s * apk + c * aqk;
      }
      for (var k = 0u; k < 3u; k++) {
        let vkp = v[k][pi]; let vkq = v[k][qi];
        v[k][pi] = c * vkp - s * vkq; v[k][qi] = s * vkp + c * vkq;
      }
    }
  }
  // Ascending principal moments, right-handed axes.
  var order = vec3<u32>(0u, 1u, 2u);
  let ev = vec3<f32>(a[0][0], a[1][1], a[2][2]);
  if (ev[order.y] < ev[order.x]) { order = vec3<u32>(order.y, order.x, order.z); }
  if (ev[order.z] < ev[order.y]) { order = vec3<u32>(order.x, order.z, order.y); }
  if (ev[order.y] < ev[order.x]) { order = vec3<u32>(order.y, order.x, order.z); }
  let c0 = vec3<f32>(v[0][order.x], v[1][order.x], v[2][order.x]);
  let c1 = vec3<f32>(v[0][order.y], v[1][order.y], v[2][order.y]);
  var c2 = vec3<f32>(v[0][order.z], v[1][order.z], v[2][order.z]);
  if (dot(cross(c0, c1), c2) < 0.0) { c2 = -c2; }
  let moments = max(vec3<f32>(ev[order.x], ev[order.y], ev[order.z]), vec3<f32>(1.0e-30));
  rebase[base] = vec4<f32>(centre, mass);
  rebase[base + 1u] = quat_from_columns(c0, c1, c2);
  rebase[base + 2u] = vec4<f32>(p, 0.0);
  rebase[base + 3u] = vec4<f32>(l, 0.0);
  rebase[base + 4u] = vec4<f32>(moments, 0.0);
  rebase[base + 7u] = vec4<f32>(1.0, 0.0, 0.0, 0.0);
}

// Body-frame vector under the old frame re-expressed in the new frame.
fn rebased_rest(base: u32, rest: vec3<f32>, is_point: bool) -> vec3<f32> {
  let old_q = frames[base + 1u]; let new_q = rebase[base + 1u];
  var world = quat_rotate(old_q, rest);
  if (is_point) { world = world + frames[base].xyz - rebase[base].xyz; }
  return quat_rotate_inverse(new_q, world);
}

@compute @workgroup_size(64)
fn rebase_members(@builtin(global_invocation_id) id: vec3<u32>) {
  let member = id.x;
  if (member >= params.counts.y) { return; }
  let body = bitcast<u32>(members[member * MEMBER_VEC4 + 1u].x);
  if (body >= params.counts.x) { return; }
  let base = body * FRAME_VEC4;
  if (rebase[base + 7u].x != 1.0 || !(rebase[base].w > 0.0)) { return; }
  let m0 = members[member * MEMBER_VEC4];
  members[member * MEMBER_VEC4] = vec4<f32>(rebased_rest(base, m0.xyz, true), m0.w);
}

@compute @workgroup_size(64)
fn rebase_proxies(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.counts.z) { return; }
  let body = bitcast<u32>(proxies[i * 2u + 1u].x);
  if (body >= params.counts.x) { return; }
  let base = body * FRAME_VEC4;
  if (rebase[base + 7u].x != 1.0 || !(rebase[base].w > 0.0)) { return; }
  let p0 = proxies[i * 2u];
  proxies[i * 2u] = vec4<f32>(rebased_rest(base, p0.xyz, true), p0.w);
  // Accumulated impulses refer to the old contact; restart them.
  proxy_state[i * 4u] = vec4<f32>(0.0); proxy_state[i * 4u + 1u] = vec4<f32>(0.0);
  proxy_state[i * 4u + 2u] = vec4<f32>(0.0); proxy_state[i * 4u + 3u] = vec4<f32>(0.0);
}

@compute @workgroup_size(64)
fn rebase_commit(@builtin(global_invocation_id) id: vec3<u32>) {
  let body = id.x;
  if (body >= params.counts.x) { return; }
  let base = body * FRAME_VEC4;
  if (rebase[base + 7u].x != 1.0) { return; }
  if (rebase[base].w > 0.0) {
    for (var k = 0u; k < 3u; k++) {
      lattice[body * 4u + k] = vec4<f32>(rebased_rest(base, lattice[body * 4u + k].xyz, false), 0.0);
    }
  }
  frames[base] = rebase[base]; frames[base + 1u] = rebase[base + 1u];
  frames[base + 2u] = rebase[base + 2u]; frames[base + 3u] = rebase[base + 3u];
  frames[base + 4u] = rebase[base + 4u];
  rebase[base + 7u] = vec4<f32>(0.0);
}

// One thread per body: drain the exact reductions into W-word rows.
@compute @workgroup_size(64)
fn drain_reductions(@builtin(global_invocation_id) id: vec3<u32>) {
  let body = id.x;
  if (body >= params.counts.x) { return; }
  for (var k = 0u; k < ROWS; k++) {
    let row = body * ROWS + k;
    let total = rr_drain(row);
    for (var i = 0u; i < EM_WORDS; i++) { reductions[row * EM_WORDS + i] = total.value.words[i]; }
    if (total.error != 0u) { reductions[params.counts.x * ROWS * EM_WORDS] |= total.error; }
  }
}
`}function Ls(e){let[t,n,r,i,a,o,s,c,l]=[e[0][0],e[0][1],e[0][2],e[1][0],e[1][1],e[1][2],e[2][0],e[2][1],e[2][2]],u=t+a+l,d,f,p,m;if(u>0){let e=.5/Math.sqrt(u+1);m=.25/e,d=(c-o)*e,f=(r-s)*e,p=(i-n)*e}else if(t>a&&t>l){let e=2*Math.sqrt(1+t-a-l);m=(c-o)/e,d=.25*e,f=(n+i)/e,p=(r+s)/e}else if(a>l){let e=2*Math.sqrt(1+a-t-l);m=(r-s)/e,d=(n+i)/e,f=.25*e,p=(o+c)/e}else{let e=2*Math.sqrt(1+l-t-a);m=(i-n)/e,d=(r+s)/e,f=(o+c)/e,p=.25*e}let h=Math.hypot(d,f,p,m);return[d/h,f/h,p/h,m/h]}function Rs(e){let t=e.map(e=>[...e]),n=[[1,0,0],[0,1,0],[0,0,1]];for(let e=0;e<50&&!(Math.abs(t[0][1])+Math.abs(t[0][2])+Math.abs(t[1][2])<1e-300);e++)for(let[e,r]of[[0,1],[0,2],[1,2]]){if(t[e][r]===0)continue;let i=(t[r][r]-t[e][e])/(2*t[e][r]),a=Math.sign(i||1)/(Math.abs(i)+Math.sqrt(i*i+1)),o=1/Math.sqrt(a*a+1),s=a*o;for(let n=0;n<3;n++){let i=t[n][e],a=t[n][r];t[n][e]=o*i-s*a,t[n][r]=s*i+o*a}for(let n=0;n<3;n++){let i=t[e][n],a=t[r][n];t[e][n]=o*i-s*a,t[r][n]=s*i+o*a}for(let t=0;t<3;t++){let i=n[t][e],a=n[t][r];n[t][e]=o*i-s*a,n[t][r]=s*i+o*a}}return{values:[t[0][0],t[1][1],t[2][2]],vectors:n}}function zs({bodyId:e,members:t,velocity:n=[0,0,0],angularVelocity:r=[0,0,0]}){if(!Number.isSafeInteger(e)||e<0||!t?.length)throw TypeError(`A rigid body seed needs a bodyId and members`);let i=0,a=[0,0,0];for(let e of t){if(!(e.massKg>0)||e.x.some(e=>!Number.isFinite(e)))throw TypeError(`Rigid members need positive mass and finite positions`);i+=e.massKg;for(let t=0;t<3;t++)a[t]+=e.massKg*e.x[t]}for(let e=0;e<3;e++)a[e]/=i;let o=[[0,0,0],[0,0,0],[0,0,0]];for(let e of t){let t=e.x.map((e,t)=>e-a[t]),n=t[0]*t[0]+t[1]*t[1]+t[2]*t[2];for(let r=0;r<3;r++)for(let i=0;i<3;i++)o[r][i]+=e.massKg*((r===i?n:0)-t[r]*t[i])}let{values:s,vectors:c}=Rs(o),l=[0,1,2].sort((e,t)=>s[e]-s[t]),u=l.map(e=>[c[0][e],c[1][e],c[2][e]]),d=[u[0][1]*u[1][2]-u[0][2]*u[1][1],u[0][2]*u[1][0]-u[0][0]*u[1][2],u[0][0]*u[1][1]-u[0][1]*u[1][0]];d[0]*u[2][0]+d[1]*u[2][1]+d[2]*u[2][2]<0&&(u[2]=u[2].map(e=>-e));let f=l.map(e=>s[e]);if(!(f[0]>0))throw TypeError(`A rigid body needs a non-degenerate inertia tensor`);let p=Ls([[u[0][0],u[1][0],u[2][0]],[u[0][1],u[1][1],u[2][1]],[u[0][2],u[1][2],u[2][2]]]),m=t.map(e=>{let t=e.x.map((e,t)=>e-a[t]);return[0,1,2].map(e=>u[e][0]*t[0]+u[e][1]*t[1]+u[e][2]*t[2])}),h=[0,1,2].map(e=>u[e][0]*r[0]+u[e][1]*r[1]+u[e][2]*r[2]).map((e,t)=>f[t]*e),g=[0,1,2].map(e=>u[0][e]*h[0]+u[1][e]*h[1]+u[2][e]*h[2]);return Object.freeze({schema:`peercompute.ulg.schroeder-solid-frame.v0`,bodyId:e,massKg:i,centerOfMass:a,quaternion:p,principalMoments:f,linearMomentum:n.map(e=>i*e),angularMomentum:g,members:t.map((e,t)=>({rest:m[t],massKg:e.massKg}))})}function Bs(e){let t=e.reduce((e,t)=>e+t.members.length,0),n=new ArrayBuffer(e.length*32*4),r=new Float32Array(n),i=new Uint32Array(n),a=new ArrayBuffer(t*8*4),o=new Float32Array(a),s=new Uint32Array(a),c=0;return e.forEach((e,t)=>{let n=t*32;r.set([...e.centerOfMass,e.massKg,...e.quaternion,...e.linearMomentum,0,...e.angularMomentum,0,...e.principalMoments,0],n),i.set([e.bodyId,0,c,e.members.length,0,0,0,1],n+20),e.members.forEach((e,n)=>{let r=(c+n)*8;o.set([...e.rest,e.massKg],r),s.set([t,c+n,0,0],r+4)}),c+=e.members.length}),{frames:n,members:a,bodyCount:e.length,memberCount:t}}const Vs=Object.freeze({restitution:.3,friction:.3,baumgarte:.2,slopM:5e-4,restitutionThresholdMPerS:.05,iterations:8,source:`benchmark-fallback`});function Hs({bulkModulusPa:e=null,shearModulusPa:t=null,temperatureK:n=null,meltTemperatureK:r=null,baumgarte:i=Vs.baumgarte,slopM:a=Vs.slopM,restitutionThresholdMPerS:o=Vs.restitutionThresholdMPerS,iterations:s=Vs.iterations}={}){let c=Number(e),l=Number(t),u=Number(n),d=Number(r),f=Number.isFinite(c)&&c>0,p=Number.isFinite(u)&&u>0&&Number.isFinite(d)&&d>0;if(!f&&!p)return Vs;let m=f?Math.max(0,Math.log10(Math.max(c,1e8)/1e8)):1,h=Math.min(.78,Math.max(.16,.2+.14*m)),g=p?Math.min(1.15,Math.max(0,u/d)):.3,_=Math.max(.25,1-.65*g*g),v=Math.min(.85,Math.max(.05,h*_)),y=f&&Number.isFinite(l)&&l>0?Math.min(.75,Math.max(.05,l/c)):.38,b=Math.min(.65,Math.max(.12,.16+.32*(1-y)+.12*Math.min(1,g)));return Object.freeze({restitution:v,friction:b,baumgarte:i,slopM:a,restitutionThresholdMPerS:o,iterations:s,source:`derived-material-mechanics`})}function Us(e,t){let n=new Float32Array(e.length*16);return e.forEach((e,r)=>{let[i,a,o,s]=e.quaternion,c=e=>{let t=-i,n=-a,r=-o,c=[2*(n*e[2]-r*e[1]),2*(r*e[0]-t*e[2]),2*(t*e[1]-n*e[0])];return[e[0]+s*c[0]+(n*c[2]-r*c[1]),e[1]+s*c[1]+(r*c[0]-t*c[2]),e[2]+s*c[2]+(t*c[1]-n*c[0])]};[[1,0,0],[0,1,0],[0,0,1]].forEach((e,t)=>n.set([...c(e),0],r*16+t*4)),n.set([...t[r],0],r*16+12)}),n}function Ws(e,{radiusM:t,memberFilter:n=null}={}){if(!(t>0))throw TypeError(`Contact proxies need a positive radius`);let r=[];e.forEach((e,t)=>e.members.forEach((i,a)=>{(!n||n(i,a,e))&&r.push([t,a,i.rest])}));let i=new ArrayBuffer(Math.max(1,r.length)*8*4),a=new Float32Array(i),o=new Uint32Array(i);return r.forEach(([e,n,r],i)=>{a.set([...r,t],i*8),o.set([e,n,0,0],i*8+4)}),{proxies:i,proxyCount:r.length}}function Gs({device:e,bodyCount:t,memberCount:n,frameBuffer:r,memberBuffer:i,gravity:a=[0,0,0],torque:o=[0,0,0],workgroupSize:s=64,proxyBuffer:c=null,proxyCount:l=0,boxM:u=[5,5,5],contactLaw:d=Vs,latticeBuffer:f=null}={}){if(!(t>0)||!(n>0)||!r||!i)throw TypeError(`The rigid stage needs bodies, members and their buffers`);if(l>0&&!c)throw TypeError(`Contact proxies need their buffer`);if(!(Number(e.limits?.maxStorageBuffersPerShaderStage)>=7))throw RangeError(`The rigid lane requires at least 7 storage buffers per compute stage`);let p=Is({workgroupSize:s}),m=[`uniform`,`storage`,`storage`,`storage`,`storage`,`storage`,`storage`,`storage`,`storage`,`storage`,`storage`,`storage`,`storage`],h={integrate_bodies:[0,1],kick_bodies:[0,1],warm_start_proxies:[0,1,2,6,7,8],contact_proxies:[0,1,2,6,7,8],clear_body_bounds:[0,12],measure_body_bounds:[0,2,6,12],warm_start_pairs:[0,1,2,6,7,8,12],contact_pairs:[0,1,2,6,7,8],apply_contact:[0,1,8,9],drift_bodies:[0,1,5],regenerate_members:[0,1,2,3,4],drain_reductions:[0,4,5],rebase_prepare:[0,1,5,11],rebase_members:[0,1,2,11],rebase_proxies:[0,1,6,7,11],rebase_commit:[0,1,5,10,11]},g=Object.fromEntries(Object.entries(h).map(([t,n])=>[t,A(e,{cacheKey:`ulg-solid-rigid-${t}-wg${s}.v4`,label:`ulg-solid-rigid-${t}`,code:p,entryPoint:t,bindings:n.map(e=>j(e,m[e]))})])),_=e.createBuffer({label:`ulg-solid-rigid-params`,size:96,usage:q.UNIFORM|q.COPY_DST}),v=e.createBuffer({label:`ulg-solid-member-world`,size:n*32,usage:q.STORAGE|q.COPY_SRC}),y=t*16,b=e.createBuffer({label:`ulg-solid-rigid-reduction-counters`,size:(y*Fs+4)*4,usage:q.STORAGE|q.COPY_SRC}),x=e.createBuffer({label:`ulg-solid-rigid-reductions`,size:(y*Ps.wordCount+4)*4,usage:q.STORAGE|q.COPY_SRC|q.COPY_DST}),S=l>0?null:e.createBuffer({label:`ulg-solid-proxy-placeholder`,size:32,usage:q.STORAGE}),C=f?null:e.createBuffer({label:`ulg-solid-lattice`,size:t*16*4,usage:q.STORAGE|q.COPY_SRC}),w=e.createBuffer({label:`ulg-solid-rebase`,size:t*32*4,usage:q.STORAGE}),T=+(t>=2&&l>0),E=e.createBuffer({label:T?`ulg-solid-body-bounds`:`ulg-solid-body-bounds-placeholder`,size:T?t*4*4:16,usage:q.STORAGE}),D=e.createBuffer({label:`ulg-solid-proxy-state`,size:Math.max(1,l)*64,usage:q.STORAGE|q.COPY_SRC}),O=e.createBuffer({label:`ulg-solid-contact-counters`,size:(t*6*Fs+t+2)*4,usage:q.STORAGE|q.COPY_SRC}),k=e.createBuffer({label:`ulg-solid-impulse-ledger`,size:t*3*Ps.wordCount*4,usage:q.STORAGE|q.COPY_SRC}),M=new ArrayBuffer(96),N=new Uint32Array(M),P=new Float32Array(M);N.set([t,n,l,T],0),P.set([...a,0],4),P.set([...o,0],8),P.set([...u,0],12),P.set([d.restitution,d.friction,d.baumgarte,d.slopM],16),P.set([d.restitutionThresholdMPerS,d.pairReachSpeedMPerS??5,0,0],20);let F=[_,r,i,v,b,x,c??S,D,O,k,f??C,w,E],I=Object.fromEntries(Object.entries(h).map(([t,n])=>[t,e.createBindGroup({layout:g[t].bindGroupLayout,entries:n.map(e=>({binding:e,resource:{buffer:F[e]}}))})]));return Object.freeze({memberWorldBuffer:v,reductionBuffer:x,counterBuffer:b,reductionRows:y,impulseLedgerBuffer:k,proxyStateBuffer:D,prepare(t){P[7]=t,e.queue.writeBuffer(_,0,M)},encode(r,i,{pass:a=null,prepared:o=!1}={}){o||(P[7]=i,e.queue.writeBuffer(_,0,M));let c=Math.ceil(t/64),u=a??r.beginComputePass({label:`ulg-solid-rigid`}),f=(e,t)=>{u.setPipeline(g[e].pipeline),u.setBindGroup(0,I[e]),u.dispatchWorkgroups(t)};if(i>0&&(f(`regenerate_members`,Math.ceil(n/s)),f(`drain_reductions`,c),f(`rebase_prepare`,c),f(`rebase_members`,Math.ceil(n/64)),l>0&&f(`rebase_proxies`,Math.ceil(l/64)),f(`rebase_commit`,c)),i>0&&l>0){let e=Math.ceil(l/64),n=t>=2;f(`kick_bodies`,c),f(`warm_start_proxies`,e),n&&T&&(f(`clear_body_bounds`,c),f(`measure_body_bounds`,e),f(`warm_start_pairs`,e)),f(`apply_contact`,c);for(let t=0;t<d.iterations;t++)f(`contact_proxies`,e),n&&f(`contact_pairs`,e),f(`apply_contact`,c);f(`drift_bodies`,c)}else i>0&&f(`integrate_bodies`,c);f(`regenerate_members`,Math.ceil(n/s)),f(`drain_reductions`,c),a||u.end()},destroy(){for(let e of[_,v,b,x,D,O,k,S,C,w,E])e?.destroy()}})}const Ks=ie,qs=Object.freeze({STORAGE:128,UNIFORM:64,COPY_SRC:4,COPY_DST:8}),Js=`
${D(Ks)}
${L(Ks)}
${ne(Ks,{prefix:`wh`,counters:`heat_counters`})}
struct ThermalParams {
  // member_count, body_count, release enabled (1/0), unused
  counts: vec4<u32>,
  // solid branch: reference T, reference u, cv, energy max (plateau start)
  solid: vec4<f32>,
  // liquid branch: reference T, reference u, cv, energy min (plateau end)
  liquid: vec4<f32>,
  // melt temperature, solid conductivity, liquid conductivity, dt
  melt: vec4<f32>,
  // lattice pitch x, y, z, contact slop
  pitch: vec4<f32>,
  // wall temperatures: x min, x max, y min, y max
  walls0: vec4<f32>,
  // wall temperatures: z min, z max; box x, y
  walls1: vec4<f32>,
  // box z, member radius, ambient_temperature_k (0 = off), emissivity (0 = off)
  box: vec4<f32>,
};
@group(0) @binding(0) var<uniform> params: ThermalParams;
@group(0) @binding(1) var<storage, read_write> members: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> member_world: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> thermo_in: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> thermo_out: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> neighbors: array<vec4<u32>>;
@group(0) @binding(6) var<storage, read_write> heat_counters: array<atomic<u32>>;
@group(0) @binding(7) var<storage, read_write> heat_ledger: array<u32>;
// Release events (Phase 4b), 3 vec4 each: [member, mass, u, T], [world pos, body], [velocity, 0];
// release_count[0] is the event count since the last activation.
@group(0) @binding(8) var<storage, read_write> release_events: array<vec4<f32>>;
@group(0) @binding(9) var<storage, read_write> release_count: array<atomic<u32>>;
// Honest finite walls (sphFiniteWallStateGpu.js): the energy each member gives
// a face is added to that face's pending energy. A 16-byte placeholder (fixed
// or adiabatic walls) makes the add a no-op.
@group(0) @binding(10) var<storage, read_write> finite_wall_state: array<atomic<u32>>;
${te(`finite_wall_state`)}

const NONE: u32 = 0xffffffffu;

fn solid_pending_wall_energy_add(face: u32, energy_j: f32) {
  if (face >= 6u || energy_j == 0.0 || energy_j != energy_j) { return; }
  let word = params.counts.y * ${4*Ks.wordCount}u + 4u + face;
  if (word >= arrayLength(&heat_counters)) { return; }
  var prior = atomicLoad(&heat_counters[word]);
  loop {
    let next = bitcast<u32>(bitcast<f32>(prior) + energy_j);
    let exchanged = atomicCompareExchangeWeak(&heat_counters[word], prior, next);
    if (exchanged.exchanged) { break; }
    prior = exchanged.old_value;
  }
}

// Temperature and liquid fraction of u on the solid / plateau / liquid branches.
fn caloric(u: f32) -> vec2<f32> {
  if (u <= params.solid.w) {
    return vec2<f32>(params.solid.x + (u - params.solid.y) / params.solid.z, 0.0);
  }
  if (u < params.liquid.w) {
    return vec2<f32>(params.melt.x, (u - params.solid.w) / (params.liquid.w - params.solid.w));
  }
  return vec2<f32>(params.liquid.x + (u - params.liquid.y) / params.liquid.z, 1.0);
}
fn conductivity(fraction: f32) -> f32 { return mix(params.melt.y, params.melt.z, clamp(fraction, 0.0, 1.0)); }
fn axis_area(axis: u32) -> f32 {
  let p = params.pitch;
  if (axis == 0u) { return p.y * p.z; }
  if (axis == 1u) { return p.x * p.z; }
  return p.x * p.y;
}

@compute @workgroup_size(64)
fn conduct_members(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.counts.x) { return; }
  let state = thermo_in[i];
  if (state.w == 0.0) { thermo_out[i] = state; return; }
  let mass = members[i * 2u].w;
  let body = bitcast<u32>(members[i * 2u + 1u].x);
  let k_i = conductivity(state.z);
  var heat = 0.0;
  let n0 = neighbors[i * 2u]; let n1 = neighbors[i * 2u + 1u];
  let ids = array<u32, 6>(n0.x, n0.y, n0.z, n0.w, n1.x, n1.y);
  var exposed_area_m2 = 0.0;
  for (var face = 0u; face < 6u; face++) {
    let j = ids[face];
    let axis = face / 2u;
    if (j == NONE) {
      exposed_area_m2 += axis_area(axis);
      continue;
    }
    let other = thermo_in[j];
    if (other.w == 0.0) {
      exposed_area_m2 += axis_area(axis);
      continue;
    }
    // Series conductance of the two half cells (harmonic mean), symmetric in i, j.
    let k = 2.0 * k_i * conductivity(other.z) / max(k_i + conductivity(other.z), 1.0e-30);
    heat += k * axis_area(axis) * (other.y - state.y) / params.pitch[axis];
  }
  // Surface-only gray-body ambient thermal radiation: strictly gated on
  // exposed lattice faces (interior solid members have exposed_area_m2 == 0
  // and emit zero ambient radiation).
  var rad_heat = 0.0;
  let amb_t = params.box.z;
  let emiss = params.box.w;
  if (exposed_area_m2 > 0.0 && amb_t > 0.0 && emiss > 0.0) {
    let t_s = max(state.y, 1.0);
    let t_s2 = t_s * t_s;
    let t_a2 = amb_t * amb_t;
    let raw_rad = emiss * 5.670374419e-8 * (t_a2 * t_a2 - t_s2 * t_s2) * exposed_area_m2;
    let cv_eff = select(params.solid.z, params.liquid.z, state.z >= 1.0);
    let max_eq_power = mass * max(cv_eff, 1.0) * abs(amb_t - t_s) / max(params.melt.w, 1.0e-9);
    rad_heat = clamp(raw_rad, -max_eq_power, max_eq_power);
  }
  // Walls: the member's nearest face of the box, if it touches it.
  let p = member_world[i * 2u].xyz; let r = params.box.y;
  let gaps = array<f32, 6>(p.x - r, params.walls1.z - p.x - r, p.y - r, params.walls1.w - p.y - r,
    p.z - r, params.box.x - p.z - r);
  let temps = array<f32, 6>(params.walls0.x, params.walls0.y, params.walls0.z, params.walls0.w,
    params.walls1.x, params.walls1.y);
  var wall_heat = 0.0;
  for (var w = 0u; w < 6u; w++) {
    if (gaps[w] > params.pitch.w || !(temps[w] > 0.0)) { continue; }
    let axis = w / 2u;
    let face_heat = k_i * axis_area(axis) * (temps[w] - state.y) / (0.5 * params.pitch[axis]);
    wall_heat += face_heat;
    solid_pending_wall_energy_add(w, -params.melt.w * face_heat);
  }
  let dt = params.melt.w;
  let boundary_heat = wall_heat + rad_heat;
  let u = state.x + dt * (heat + boundary_heat) / mass;
  let c = caloric(u);
  // A fully melted member leaves the body: ownership passes to the fluid
  // lane (schroederSolidReleaseGpu.js) with its mass, u, position and rigid
  // velocity; the rigid lane rebases the body on its next step.
  if (c.y >= 1.0 && params.counts.z != 0u) {
    thermo_out[i] = vec4<f32>(u, c.x, c.y, 0.0);
    members[i * 2u] = vec4<f32>(members[i * 2u].xyz, 0.0);
    let slot = atomicAdd(&release_count[0], 1u);
    if (slot < params.counts.x) {
      release_events[slot * 3u] = vec4<f32>(bitcast<f32>(i), mass, u, c.x);
      release_events[slot * 3u + 1u] = vec4<f32>(member_world[i * 2u].xyz, bitcast<f32>(body));
      release_events[slot * 3u + 2u] = vec4<f32>(member_world[i * 2u + 1u].xyz, 0.0);
    }
  } else {
    thermo_out[i] = vec4<f32>(u, c.x, c.y, state.w);
  }
  // Exact boundary-heat ledger: the f32 energy the walls + ambient radiation delivered to this member.
  if (boundary_heat != 0.0) {
    let error = wh_scatter_f32(body, bitcast<u32>(dt * boundary_heat));
    if (error != 0u) { atomicOr(&heat_counters[params.counts.y * ${4*Ks.wordCount}u], error); }
  }
}

// One thread per body: accumulate the drained wall heat into its exact ledger row
// and forward pending finite-wall face energies from heat_counters into finite_wall_state.
@compute @workgroup_size(64)
fn drain_wall_heat(@builtin(global_invocation_id) id: vec3<u32>) {
  let body = id.x;
  if (body >= params.counts.y) { return; }
  if (body == 0u) {
    let wall_base = params.counts.y * ${4*Ks.wordCount}u + 4u;
    if (wall_base + 5u < arrayLength(&heat_counters)) {
      for (var w = 0u; w < 6u; w++) {
        let bits = atomicExchange(&heat_counters[wall_base + w], 0u);
        if (bits != 0u) {
          finite_wall_energy_add(w, bitcast<f32>(bits));
        }
      }
    }
  }
  let total = wh_drain(body);
  var ledger: ExactMass;
  for (var w = 0u; w < EM_WORDS; w++) { ledger.words[w] = heat_ledger[body * EM_WORDS + w]; }
  let next = el_add(ledger, total.value);
  for (var w = 0u; w < EM_WORDS; w++) { heat_ledger[body * EM_WORDS + w] = next.value.words[w]; }
}
`;function Ys({seeds:e,pitchByAxisM:t,temperaturesK:n,solidBranch:r}){let i=e.reduce((e,t)=>e+t.members.length,0),a=new Float32Array(i*4),o=new Uint32Array(i*8).fill(4294967295),s=0;return e.forEach((e,i)=>{let c=t[i],[l,u,d,f]=e.quaternion,p=e=>{let t=[2*(u*e[2]-d*e[1]),2*(d*e[0]-l*e[2]),2*(l*e[1]-u*e[0])];return[e[0]+f*t[0]+(u*t[2]-d*t[1]),e[1]+f*t[1]+(d*t[0]-l*t[2]),e[2]+f*t[2]+(l*t[1]-u*t[0])]},m=p(e.members[0].rest),h=e.members.map(e=>p(e.rest).map((e,t)=>Math.round((e-m[t])/c[t]))),g=new Map(h.map((e,t)=>[e.join(`,`),t])),_=r.referenceInternalEnergyJPerKg+r.cvJPerKgK*(n[i]-r.referenceTemperatureK);e.members.forEach((e,t)=>{a.set([_,n[i],0,1],(s+t)*4),[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].forEach((e,n)=>{let r=g.get(h[t].map((t,n)=>t+e[n]).join(`,`));r!==void 0&&(o[(s+t)*8+n]=s+r)})}),s+=e.members.length}),{thermo:a,neighbors:o,memberCount:i}}function Xs({device:e,memberCount:t,bodyCount:n,memberBuffer:r,memberWorldBuffer:i,thermo:a,neighbors:o,solidBranch:s,liquidBranch:c,meltTemperatureK:l,solidConductivity:u,liquidConductivity:d,pitchM:f,memberRadiusM:p,slopM:m=5e-4,wallTemperaturesK:h,boxM:g,neighborBuffer:_=null,finiteWallState:v=null,ambientTemperatureK:y=0,emissivity:b=0}={}){let x=[`uniform`,`storage`,`read-only-storage`,`read-only-storage`,`storage`,`read-only-storage`,`storage`,`storage`,`storage`,`storage`,`storage`],S={conduct_members:[0,1,2,3,4,5,6,8,9],drain_wall_heat:[0,6,7,10]},C=Object.fromEntries(Object.entries(S).map(([t,n])=>[t,A(e,{cacheKey:`ulg-solid-thermal-${t}.v5`,label:`ulg-solid-thermal-${t}`,code:Js,entryPoint:t,bindings:n.map(e=>j(e,x[e]))})])),w=(t,n)=>{let r=e.createBuffer({label:t,size:Math.max(16,n.byteLength),usage:qs.STORAGE|qs.COPY_SRC|qs.COPY_DST});return e.queue.writeBuffer(r,0,n),r},T=w(`ulg-solid-member-thermo-a`,a),E=w(`ulg-solid-member-thermo-b`,a),D=_??w(`ulg-solid-member-neighbors`,o),O=e.createBuffer({label:`ulg-solid-wall-heat-counters`,size:(n*4*Ks.wordCount+12)*4,usage:qs.STORAGE|qs.COPY_SRC}),k=e.createBuffer({label:`ulg-solid-wall-heat-ledger`,size:n*Ks.wordCount*4,usage:qs.STORAGE|qs.COPY_SRC}),M=e.createBuffer({label:`ulg-solid-release-events`,size:Math.max(1,t)*48,usage:qs.STORAGE|qs.COPY_SRC}),N=e.createBuffer({label:`ulg-solid-release-count`,size:16,usage:qs.STORAGE|qs.COPY_SRC|qs.COPY_DST}),P=e.createBuffer({label:`ulg-solid-thermal-params`,size:128,usage:qs.UNIFORM|qs.COPY_DST}),F=new ArrayBuffer(128),I=new Uint32Array(F),L=new Float32Array(F);I.set([t,n,0,0],0),L.set([s.referenceTemperatureK,s.referenceInternalEnergyJPerKg,s.cvJPerKgK,s.energyMaxJPerKg],4),L.set([c.referenceTemperatureK,c.referenceInternalEnergyJPerKg,c.cvJPerKgK,c.energyMinJPerKg],8),L.set([l,u,d,0],12),L.set([...f,m],16),L.set([h[0],h[1],h[2],h[3]],20),L.set([h[4],h[5],g[0],g[1]],24),L.set([g[2],p,Number(y)>0?Number(y):0,Number(b)>0?Math.min(1,Number(b)):0],28);let ee=v?null:e.createBuffer({label:`ulg-solid-finite-wall-placeholder`,size:16,usage:qs.STORAGE}),te=(t,n)=>{let a=[P,r,i,t,n,D,O,k,M,N,v?.buffer??ee];return{conduct_members:e.createBindGroup({layout:C.conduct_members.bindGroupLayout,entries:S.conduct_members.map(e=>({binding:e,resource:{buffer:a[e]}}))}),drain_wall_heat:e.createBindGroup({layout:C.drain_wall_heat.bindGroupLayout,entries:S.drain_wall_heat.map(e=>({binding:e,resource:{buffer:a[e]}}))})}},ne=[te(T,E),te(E,T)],re=0;return Object.freeze({get thermoBuffer(){return re===0?T:E},heatLedgerBuffer:k,releaseEventBuffer:M,releaseCountBuffer:N,prepare(t,n,{releaseEnabled:r=!1}={}){L[15]=n,I[2]=+!!r,e.queue.writeBuffer(P,0,F),v&&(v.encodeTemperatureCopy(t,P,80,4,0),v.encodeTemperatureCopy(t,P,96,2,4))},encode(r,i,{releaseEnabled:a=!1,pass:o=null,prepared:s=!1}={}){s||(L[15]=i,I[2]=+!!a,e.queue.writeBuffer(P,0,F),v&&(v.encodeTemperatureCopy(r,P,80,4,0),v.encodeTemperatureCopy(r,P,96,2,4)));let c=o??r.beginComputePass({label:`ulg-solid-thermal`});for(let[e,r]of[[`conduct_members`,t],[`drain_wall_heat`,n]])c.setPipeline(C[e].pipeline),c.setBindGroup(0,ne[re][e]),c.dispatchWorkgroups(Math.ceil(r/64));o||c.end(),re=1-re},destroy(){for(let e of[T,E,O,k,P,M,N])e.destroy();ee?.destroy(),_||D.destroy()}})}const Zs=ie,Qs=Object.freeze({STORAGE:128,UNIFORM:64,COPY_DST:8}),$s=`
${D(Zs)}
${L(Zs)}
struct ReleaseParams {
  // max events, exact energy ledger row count (0 = f32 only), exact mass enabled (1/0), unused
  counts: vec4<u32>,
  // material id (f32), liquid density, liquid phase id, entities per kg
  liquid: vec4<f32>,
};
@group(0) @binding(0) var<uniform> params: ReleaseParams;
@group(0) @binding(1) var<storage, read> release_events: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> release_count: array<u32>;
@group(0) @binding(3) var<storage, read> release_rows: array<u32>;
@group(0) @binding(4) var<storage, read_write> fluid_state: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> fluid_thermo: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> fluid_mechanics: array<vec4<f32>>;
@group(0) @binding(7) var<storage, read_write> exact_energy_rows: array<atomic<u32>>;
@group(0) @binding(8) var<storage, read_write> exact_mass_rows: array<u32>;

fn release_energy_load(word: u32) -> ExactMass {
  var value: ExactMass;
  for (var w = 0u; w < EM_WORDS; w++) { value.words[w] = atomicLoad(&exact_energy_rows[word + w]); }
  return value;
}

fn release_energy_store(word: u32, value: ExactMass) {
  for (var w = 0u; w < EM_WORDS; w++) { atomicStore(&exact_energy_rows[word + w], value.words[w]); }
}

@compute @workgroup_size(64)
fn activate_releases(@builtin(global_invocation_id) id: vec3<u32>) {
  let slot = id.x;
  let count = min(release_count[0], params.counts.x);
  if (slot >= count) { return; }
  let e0 = release_events[slot * 3u]; let e1 = release_events[slot * 3u + 1u]; let e2 = release_events[slot * 3u + 2u];
  let member = bitcast<u32>(e0.x);
  let row = release_rows[member];
  if (row == 0xffffffffu) { return; }
  let mass = e0.y;
  var specific_u = e0.z;
  if (params.counts.z != 0u) {
    let exact_m = el_from_f32_bits(bitcast<u32>(mass));
    if (exact_m.error == 0u) {
      for (var w = 0u; w < EM_WORDS; w++) { exact_mass_rows[row * EM_WORDS + w] = exact_m.value.words[w]; }
    }
  }
  if (params.counts.y > 0u && row < params.counts.y) {
    let exact_u = el_from_f32_bits(bitcast<u32>(mass * specific_u));
    let u_word = row * EM_WORDS;
    let s_word = params.counts.y * EM_WORDS + u_word;
    let next_u = el_add(release_energy_load(u_word), exact_u.value);
    let next_s = el_add(release_energy_load(s_word), exact_u.value);
    let proj = el_project_f32_bits(next_u.value);
    if ((exact_u.error | next_u.error | next_s.error | proj.error) == 0u && mass > 0.0) {
      release_energy_store(u_word, next_u.value);
      release_energy_store(s_word, next_s.value);
      specific_u = bitcast<f32>(proj.bits) / mass;
    }
  }
  fluid_state[row * 2u] = vec4<f32>(e1.xyz, mass);
  fluid_state[row * 2u + 1u] = vec4<f32>(e2.xyz, specific_u);
  fluid_thermo[row * 3u] = vec4<f32>(params.liquid.x, params.liquid.z, e0.w, params.liquid.y);
  fluid_thermo[row * 3u + 1u] = vec4<f32>(0.0, 1.0, 0.0, 0.0);
  // Keep the seeded smoothing length, status and radius; set the entities.
  let seeded = fluid_thermo[row * 3u + 2u];
  fluid_thermo[row * 3u + 2u] = vec4<f32>(seeded.x, mass * params.liquid.w, seeded.z, seeded.w);
  // F = I, C = 0, J = 1, rest volume m / rho_l; words 20.. keep the seeded liquid fields.
  fluid_mechanics[row * 8u] = vec4<f32>(1.0, 0.0, 0.0, 0.0);
  fluid_mechanics[row * 8u + 1u] = vec4<f32>(1.0, 0.0, 0.0, 0.0);
  fluid_mechanics[row * 8u + 2u] = vec4<f32>(1.0, 0.0, 0.0, 0.0);
  fluid_mechanics[row * 8u + 3u] = vec4<f32>(0.0, 0.0, 0.0, 0.0);
  fluid_mechanics[row * 8u + 4u] = vec4<f32>(0.0, 0.0, 1.0, mass / params.liquid.y);
}

// Parallel workgroup(64) clear (zero serial wg(1) compute bottleneck).
@compute @workgroup_size(64)
fn clear_releases(@builtin(global_invocation_id) id: vec3<u32>) {
  if (id.x == 0u) { release_count[0] = 0u; }
}
`;function ec({device:e,memberCount:t,releaseRows:n,liquidMaterialId:r,liquidDensityKgPerM3:i,liquidPhaseId:a=2,liquidEntitiesPerKg:o=0,releaseEventBuffer:s,releaseCountBuffer:c}={}){let l=[`uniform`,`read-only-storage`,`storage`,`read-only-storage`,`storage`,`storage`,`storage`,`storage`,`storage`].map((e,t)=>j(t,e)),u=Object.fromEntries([`activate_releases`,`clear_releases`].map(t=>[t,A(e,{cacheKey:`ulg-solid-release-${t}.v2`,label:`ulg-solid-release-${t}`,code:$s,entryPoint:t,bindings:l})])),d=e.createBuffer({label:`ulg-solid-release-params`,size:32,usage:Qs.UNIFORM|Qs.COPY_DST}),f=new ArrayBuffer(32),p=new Uint32Array(f),m=new Float32Array(f);p.set([t,0,0,0],0),m.set([r,i,a,Number.isFinite(o)&&o>0?o:0],4),e.queue.writeBuffer(d,0,f);let h=e.createBuffer({label:`ulg-solid-release-rows`,size:Math.max(16,n.byteLength),usage:128|Qs.COPY_DST});e.queue.writeBuffer(h,0,n);let g=e.createBuffer({label:`ulg-solid-release-exact-energy-placeholder`,size:16,usage:Qs.STORAGE}),_=e.createBuffer({label:`ulg-solid-release-exact-mass-placeholder`,size:16,usage:Qs.STORAGE}),v=new Map;return Object.freeze({prepare({exactEnergyBuffer:t=null,exactEnergyRowCount:n=0,exactMassBuffer:r=null}={}){let i=t&&n>0?n:0,a=+!!r;(p[1]!==i||p[2]!==a)&&(p[1]=i,p[2]=a,e.queue.writeBuffer(d,0,f))},encode(n,{stateBuffer:r,thermoBuffer:i,mechanicsBuffer:a,exactEnergyBuffer:o=null,exactEnergyRowCount:l=0,exactMassBuffer:m=null,pass:y=null,prepared:b=!1}){let x=o&&l>0?l:0,S=+!!m,C=x>0?o:g,w=S?m:_;!b&&(p[1]!==x||p[2]!==S)&&(p[1]=x,p[2]=S,e.queue.writeBuffer(d,0,f));let T=[r,i,a,C,w],E=[...v.entries()].find(([e])=>e.every((e,t)=>e===T[t]))?.[1];E||(E=e.createBindGroup({layout:u.activate_releases.bindGroupLayout,entries:[d,s,c,h,r,i,a,C,w].map((e,t)=>({binding:t,resource:{buffer:e}}))}),v.size>8&&v.clear(),v.set(T,E));let D=y??n.beginComputePass({label:`ulg-solid-release`});D.setBindGroup(0,E);for(let[e,n]of[[`activate_releases`,Math.ceil(t/64)],[`clear_releases`,1]])D.setPipeline(u[e].pipeline),D.dispatchWorkgroups(n);y||D.end()},destroy(){d.destroy(),h.destroy(),g.destroy(),_.destroy()}})}const J=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128});function tc({device:e,memberCount:t,proxyCount:n=0,initialBodyCount:r=1,maxBodyCapacity:i,frameBuffer:a,memberBuffer:o,memberWorldBuffer:s,proxyBuffer:c=null,neighborBuffer:l,latticeBuffer:u,thermoBuffer:d=null,pitchM:f,tensileStrengthPa:p=1e5,shearStrengthPa:m=1e5,fractureEnergyJPerM2:h=1,solidBranch:g={referenceTemperatureK:250,referenceInternalEnergyJPerKg:0,cvJPerKgK:2050,energyMaxJPerKg:0},materialId:_=0,propagationRounds:v=12}){let y=Array.isArray(f)?f.map(Number):[Number(f),Number(f),Number(f)],b=Number(a?.size)>0?Math.floor(a.size/128):i,x=Number(u?.size)>0?Math.floor(u.size/64):i,S=Math.max(r,Math.min(i,b,x)),C=[`uniform`,`storage`,`storage`,`read-only-storage`,`storage`,`storage`,`storage`,`storage`,`read-only-storage`,`storage`],w={cleave_overstressed_bonds:[0,1,2,5,6,8,9],init_components:[0,2,5,7,9],propagate_components:[0,2,5,9],elect_primary_roots:[0,2,9],allocate_split_bodies:[0,1,2,6,9],remap_members_and_proxies:[0,2,4,9]},T=Object.fromEntries(Object.entries(w).map(([t,n])=>[t,A(e,{cacheKey:`ulg-sol5-fracture-${t}.v3`,label:`ulg-sol5-fracture-${t}`,code:`
struct FractureParams {
  // member_count, proxy_count, max_body_capacity, fluid_count
  counts: vec4<u32>,
  // tensile_strength_pa, shear_strength_pa, fracture_energy_j_per_m2, dt
  strength: vec4<f32>,
  // pitch_x, pitch_y, pitch_z, solid_energy_max_j_per_kg
  geom: vec4<f32>,
  // solid_ref_T, solid_ref_u, solid_cv, material_id_f32
  caloric: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: FractureParams;
@group(0) @binding(1) var<storage, read_write> frames: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> members: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> member_world: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> proxies: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> neighbors: array<atomic<u32>>;
@group(0) @binding(6) var<storage, read_write> lattice: array<vec4<f32>>;
@group(0) @binding(7) var<storage, read_write> member_thermo: array<vec4<f32>>;
// Applied per-member body/world stress force vector (vec4<f32>: fx, fy, fz, unused)
@group(0) @binding(8) var<storage, read> member_loads: array<vec4<f32>>;
// Scratch: [0]: active_body_count, [1]: cleaved_bonds_total, [2]: split_events_total,
//          [3]: solidified_count_total, [4..4+M-1]: comp_label[M], [4+M..4+2M-1]: root_to_body_plus1[M]
@group(0) @binding(9) var<storage, read_write> topo_state: array<atomic<u32>>;

const NONE: u32 = 0xffffffffu;
const CLEAVED: u32 = 0xfffffffeu;
const FRAME_VEC4: u32 = 8u;
const MEMBER_VEC4: u32 = 2u;

fn quat_rotate(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

fn quat_rotate_inverse(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  return quat_rotate(vec4<f32>(-q.xyz, q.w), v);
}

fn face_area(axis: u32) -> f32 {
  if (axis == 0u) { return params.geom.y * params.geom.z; }
  if (axis == 1u) { return params.geom.x * params.geom.z; }
  return params.geom.x * params.geom.y;
}

fn opposite_face(face: u32) -> u32 {
  return face ^ 1u;
}

fn comp_offset(i: u32) -> u32 { return 4u + i; }
fn root_body_offset(i: u32) -> u32 { return 4u + params.counts.x + i; }
fn body_primary_root_offset(b: u32) -> u32 { return 4u + 2u * params.counts.x + b; }

@compute @workgroup_size(64)
fn cleave_overstressed_bonds(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.counts.x) { return; }
  let m_i = members[i * MEMBER_VEC4].w;
  if (!(m_i > 0.0)) { return; }
  let body = bitcast<u32>(members[i * MEMBER_VEC4 + 1u].x);
  let q = frames[body * FRAME_VEC4 + 1u];
  let fi = member_loads[i].xyz;

  // Each undirected bond {i, j} is owned once by the positive face (+x=0, +y=2, +z=4)
  for (var axis = 0u; axis < 3u; axis = axis + 1u) {
    let face = axis * 2u;
    let j = atomicLoad(&neighbors[i * 8u + face]);
    if (j == NONE || j >= params.counts.x) { continue; }
    let m_j = members[j * MEMBER_VEC4].w;
    if (!(m_j > 0.0)) {
      atomicStore(&neighbors[i * 8u + face], NONE);
      continue;
    }
    let fj = member_loads[j].xyz;
    let axis_world = normalize(quat_rotate(q, lattice[body * 4u + axis].xyz));
    // Relative differential traction across face (j is at +axis_world from i):
    let df = 0.5 * (fj - fi);
    let fn_load = dot(df, axis_world); // > 0 in tension
    let ft_vec = df - fn_load * axis_world;
    let ft_load = length(ft_vec);
    let area = max(face_area(axis), 1.0e-12);
    let sigma_n = max(fn_load, 0.0) / area;
    let tau = ft_load / area;

    if (sigma_n > params.strength.x || tau > params.strength.y) {
      // Mark both half-edges with CLEAVED so init_components settles each member's
      // Griffith surface-creation energy strictly on its own thread (zero write race!).
      atomicStore(&neighbors[i * 8u + face], CLEAVED);
      atomicStore(&neighbors[j * 8u + opposite_face(face)], CLEAVED);
      atomicAdd(&topo_state[1], 1u);
    }
  }
}

@compute @workgroup_size(64)
fn init_components(@builtin(global_invocation_id) id: vec3<u32>) {
  let idx = id.x;
  if (idx < params.counts.x) {
    let m_i = members[idx * MEMBER_VEC4].w;
    let alive = m_i > 0.0;
    if (alive) {
      // Race-free per-member settlement of cleaved faces: clear CLEAVED -> NONE and
      // deduct half of Griffith surface cleavage energy gamma * A from member thermal u.
      var cleaved_area = 0.0;
      for (var f = 0u; f < 6u; f = f + 1u) {
        if (atomicLoad(&neighbors[idx * 8u + f]) == CLEAVED) {
          atomicStore(&neighbors[idx * 8u + f], NONE);
          cleaved_area += face_area(f >> 1u);
        }
      }
      if (cleaved_area > 0.0 && params.strength.z > 0.0) {
        let ti = member_thermo[idx];
        let du = 0.5 * params.strength.z * cleaved_area / m_i;
        member_thermo[idx] = vec4<f32>(ti.x - du, ti.y, ti.z, ti.w);
      }
    }
    atomicStore(&topo_state[comp_offset(idx)], select(NONE, idx, alive));
    atomicStore(&topo_state[root_body_offset(idx)], 0u);
  }
  if (idx < params.counts.z) {
    atomicStore(&topo_state[body_primary_root_offset(idx)], NONE);
  }
}

@compute @workgroup_size(64)
fn propagate_components(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.counts.x) { return; }
  var my_c = atomicLoad(&topo_state[comp_offset(i)]);
  if (my_c == NONE) { return; }
  let my_body = bitcast<u32>(members[i * MEMBER_VEC4 + 1u].x);

  for (var f = 0u; f < 6u; f = f + 1u) {
    let j = atomicLoad(&neighbors[i * 8u + f]);
    if (j != NONE && j < params.counts.x) {
      if (bitcast<u32>(members[j * MEMBER_VEC4 + 1u].x) == my_body && members[j * MEMBER_VEC4].w > 0.0) {
        let cj = atomicLoad(&topo_state[comp_offset(j)]);
        my_c = min(my_c, cj);
      }
    }
  }
  // Pointer jumping halves component diameter each pass!
  if (my_c < params.counts.x) {
    let jumped = atomicLoad(&topo_state[comp_offset(my_c)]);
    if (jumped != NONE) { my_c = min(my_c, jumped); }
  }
  atomicMin(&topo_state[comp_offset(i)], my_c);
}

@compute @workgroup_size(64)
fn elect_primary_roots(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.counts.x) { return; }
  let root = atomicLoad(&topo_state[comp_offset(i)]);
  if (root != i) { return; }
  let b = bitcast<u32>(members[i * MEMBER_VEC4 + 1u].x);
  if (b < params.counts.z) {
    atomicMin(&topo_state[body_primary_root_offset(b)], root);
  }
}

@compute @workgroup_size(64)
fn allocate_split_bodies(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.counts.x) { return; }
  let root = atomicLoad(&topo_state[comp_offset(i)]);
  if (root != i) { return; }
  let parent_b = bitcast<u32>(members[i * MEMBER_VEC4 + 1u].x);
  if (parent_b >= params.counts.z) { return; }
  let primary = atomicLoad(&topo_state[body_primary_root_offset(parent_b)]);
  if (root == primary) {
    atomicStore(&topo_state[root_body_offset(root)], parent_b + 1u);
    return;
  }
  // Secondary connected component -> claim a fresh independent body slot!
  let new_b = atomicAdd(&topo_state[0], 1u);
  if (new_b >= params.counts.z) {
    // Capacity full: keep on parent body fail-closed rather than dropping mass!
    atomicStore(&topo_state[root_body_offset(root)], parent_b + 1u);
    return;
  }
  atomicStore(&topo_state[root_body_offset(root)], new_b + 1u);
  atomicAdd(&topo_state[2], 1u);

  // Initialize new_b with parent's exact kinematic pose & velocity field (v_com + omega x r)
  // and set mass = 1e30 sentinel so schroederSolidRigidGpu's rebase_prepare sees |reduced_mass - f0.w| > 1e-5
  // and diagonalizes both parent_b and new_b from their exact member reductions!
  let p_base = parent_b * FRAME_VEC4;
  let n_base = new_b * FRAME_VEC4;
  let parent_mass = max(frames[p_base].w, 1.0e-12);
  let v_parent = frames[p_base + 2u].xyz / parent_mass;
  let q_parent = frames[p_base + 1u];
  let l_parent = frames[p_base + 3u].xyz;
  let i_parent = max(frames[p_base + 4u].xyz, vec3<f32>(1.0e-20));
  let sentinel_mass = parent_mass * 2.0; // differs by 100% from any fragment mass -> forces exact rebase!

  frames[n_base + 0u] = vec4<f32>(frames[p_base].xyz, sentinel_mass);
  frames[n_base + 1u] = q_parent;
  frames[n_base + 2u] = vec4<f32>(v_parent * sentinel_mass, 0.0);
  frames[n_base + 3u] = vec4<f32>(quat_rotate(q_parent, (quat_rotate_inverse(q_parent, l_parent) / i_parent) * i_parent), 0.0);
  // Note: omega_new = quat_rotate(q_parent, quat_rotate_inverse(q_parent, l_parent) / i_parent) === omega_parent
  // when frames[n_base + 4u] = i_parent and frames[n_base + 3u] = l_parent!
  frames[n_base + 3u] = vec4<f32>(l_parent, 0.0);
  frames[n_base + 4u] = vec4<f32>(i_parent, 0.0);
  let parent_meta = frames[p_base + 5u];
  let next_gen = bitcast<u32>(parent_meta.y) + 1u;
  frames[n_base + 5u] = vec4<f32>(bitcast<f32>(new_b), bitcast<f32>(next_gen), 0.0, 0.0);
  frames[p_base + 5u] = vec4<f32>(parent_meta.x, bitcast<f32>(next_gen), parent_meta.z, parent_meta.w);
  frames[n_base + 6u] = vec4<f32>(0.0, 0.0, 0.0, bitcast<f32>(1u));
  frames[n_base + 7u] = vec4<f32>(0.0);

  for (var k = 0u; k < 4u; k = k + 1u) {
    lattice[new_b * 4u + k] = lattice[parent_b * 4u + k];
  }
}

@compute @workgroup_size(64)
fn remap_members_and_proxies(@builtin(global_invocation_id) id: vec3<u32>) {
  let idx = id.x;
  if (idx < params.counts.x) {
    if (members[idx * MEMBER_VEC4].w > 0.0) {
      let root = atomicLoad(&topo_state[comp_offset(idx)]);
      if (root < params.counts.x) {
        let b_plus1 = atomicLoad(&topo_state[root_body_offset(root)]);
        if (b_plus1 > 0u) {
          let m1 = members[idx * MEMBER_VEC4 + 1u];
          members[idx * MEMBER_VEC4 + 1u] = vec4<f32>(bitcast<f32>(b_plus1 - 1u), m1.y, m1.z, m1.w);
        }
      }
    }
  }
  if (idx < params.counts.y) {
    let owner_m = bitcast<u32>(proxies[idx * 2u + 1u].y);
    if (owner_m < params.counts.x && members[owner_m * MEMBER_VEC4].w > 0.0) {
      let new_b = members[owner_m * MEMBER_VEC4 + 1u].x;
      let p1 = proxies[idx * 2u + 1u];
      proxies[idx * 2u + 1u] = vec4<f32>(new_b, p1.y, p1.z, p1.w);
    }
  }
}
`,entryPoint:t,bindings:n.map(e=>j(e,C[e]))})])),E=e.createBuffer({label:`ulg-sol5-fracture-params`,size:64,usage:J.UNIFORM|J.COPY_DST}),D=new ArrayBuffer(64),O=new Uint32Array(D),k=new Float32Array(D);O.set([t,n,S,0],0),k.set([p,m,h,0],4),k.set([y[0],y[1],y[2],g.energyMaxJPerKg],8),k.set([g.referenceTemperatureK,g.referenceInternalEnergyJPerKg,g.cvJPerKgK,_],12),e.queue.writeBuffer(E,0,D);let M=e.createBuffer({label:`ulg-sol5-member-loads`,size:Math.max(16,t*16),usage:J.STORAGE|J.COPY_DST}),N=4+2*t+S,P=e.createBuffer({label:`ulg-sol5-topo-state`,size:N*4,usage:J.STORAGE|J.COPY_DST|J.COPY_SRC}),F=new Uint32Array(4);F[0]=r,e.queue.writeBuffer(P,0,F);let I=c?null:e.createBuffer({size:32,usage:J.STORAGE}),L=d?null:e.createBuffer({size:Math.max(16,t*16),usage:J.STORAGE}),ee=[E,a,o,s,c??I,l,u,d??L,M,P],te=Object.fromEntries(Object.entries(w).map(([t,n])=>[t,e.createBindGroup({layout:T[t].bindGroupLayout,entries:n.map(e=>({binding:e,resource:{buffer:ee[e]}}))})])),ne=!1;return Object.freeze({memberLoadBuffer:M,topoStateBuffer:P,maxBodyCapacity:S,hasActiveLoads(){return ne},setMemberLoads(t){ne=!!(t&&t.length>0),e.queue.writeBuffer(M,0,t)},prepare(t=.001){k[7]=t,e.queue.writeBuffer(E,0,D)},encode(r,i=.001,{pass:a=null,prepared:o=!1,skipIfNoLoads:s=!1}={}){if(s&&!ne)return!1;o||(k[7]=i,e.queue.writeBuffer(E,0,D));let c=a??r.beginComputePass({label:`ulg-sol5-fracture`}),l=Math.ceil(t/64),u=Math.ceil(Math.max(t,S)/64),d=Math.ceil(Math.max(t,n,1)/64);c.setPipeline(T.cleave_overstressed_bonds.pipeline),c.setBindGroup(0,te.cleave_overstressed_bonds),c.dispatchWorkgroups(l),c.setPipeline(T.init_components.pipeline),c.setBindGroup(0,te.init_components),c.dispatchWorkgroups(u),c.setPipeline(T.propagate_components.pipeline),c.setBindGroup(0,te.propagate_components);for(let e=0;e<v;e+=1)c.dispatchWorkgroups(l);return c.setPipeline(T.elect_primary_roots.pipeline),c.setBindGroup(0,te.elect_primary_roots),c.dispatchWorkgroups(l),c.setPipeline(T.allocate_split_bodies.pipeline),c.setBindGroup(0,te.allocate_split_bodies),c.dispatchWorkgroups(l),c.setPipeline(T.remap_members_and_proxies.pipeline),c.setBindGroup(0,te.remap_members_and_proxies),c.dispatchWorkgroups(d),a||c.end(),!0},async solidifyReleasedRows({releaseRows:r,fluidStateBuffer:i,fluidThermoBuffer:s,thermoBuffer:f=d}){let p=async(t,n)=>{let r=e.createBuffer({size:n*4,usage:J.MAP_READ|J.COPY_DST}),i=e.createCommandEncoder();i.copyBufferToBuffer(t,0,r,0,n*4),e.queue.submit([i.finish()]),await r.mapAsync(J.MAP_READ);let a=new Float32Array(r.getMappedRange().slice(0));return r.unmap(),r.destroy(),a},m=await p(i,Math.floor(i.size/4)),h=await p(o,t*8),_=new Uint32Array(h.buffer),v=await p(a,S*32),b=f?await p(f,t*4):null,x=u?await p(u,S*16):null,C=c&&n>0?await p(c,n*8):null,w=C?new Uint32Array(C.buffer):null,T=l?await p(l,t*8):null,E=T?new Uint32Array(T.buffer):null,D=(e,t)=>{let[n,r,i,a]=e,o=[2*(r*t[2]-i*t[1]),2*(i*t[0]-n*t[2]),2*(n*t[1]-r*t[0])];return[t[0]+a*o[0]+(r*o[2]-i*o[1]),t[1]+a*o[1]+(i*o[0]-n*o[2]),t[2]+a*o[2]+(n*o[1]-r*o[0])]},O=(e,t)=>D([-e[0],-e[1],-e[2],e[3]],t),k=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],A=(e,t,n)=>{let r=e[0]+t[1]+n[2],i,a,o,s;if(r>0){let c=.5/Math.sqrt(r+1);s=.25/c,i=(t[2]-n[1])*c,a=(n[0]-e[2])*c,o=(e[1]-t[0])*c}else if(e[0]>t[1]&&e[0]>n[2]){let r=2*Math.sqrt(1+e[0]-t[1]-n[2]);s=(t[2]-n[1])/r,i=.25*r,a=(t[0]+e[1])/r,o=(n[0]+e[2])/r}else if(t[1]>n[2]){let r=2*Math.sqrt(1+t[1]-e[0]-n[2]);s=(n[0]-e[2])/r,i=(t[0]+e[1])/r,a=.25*r,o=(n[1]+t[2])/r}else{let r=2*Math.sqrt(1+n[2]-e[0]-t[1]);s=(e[1]-t[0])/r,i=(n[0]+e[2])/r,a=(n[1]+t[2])/r,o=.25*r}let c=Math.hypot(i,a,o,s)||1;return[i/c,a/c,o/c,s/c]},j=e=>{let t=e.map(e=>[...e]),n=[[1,0,0],[0,1,0],[0,0,1]];for(let e=0;e<32;e+=1)for(let[e,r]of[[0,1],[0,2],[1,2]]){if(Math.abs(t[e][r])<1e-30)continue;let i=(t[r][r]-t[e][e])/(2*t[e][r]),a=Math.sign(i||1)/(Math.abs(i)+Math.sqrt(i*i+1)),o=1/Math.sqrt(a*a+1),s=a*o;for(let n=0;n<3;n+=1){let i=t[n][e],a=t[n][r];t[n][e]=o*i-s*a,t[n][r]=s*i+o*a}for(let n=0;n<3;n+=1){let i=t[e][n],a=t[r][n];t[e][n]=o*i-s*a,t[r][n]=s*i+o*a}for(let t=0;t<3;t+=1){let i=n[t][e],a=n[t][r];n[t][e]=o*i-s*a,n[t][r]=s*i+o*a}}let r=[0,1,2].sort((e,n)=>t[e][e]-t[n][n]),i=r.map(e=>[n[0][e],n[1][e],n[2][e]]),a=k(i[0],i[1]);return a[0]*i[2][0]+a[1]*i[2][1]+a[2]*i[2][2]<0&&(i[2]=i[2].map(e=>-e)),{moments:r.map(e=>Math.max(t[e][e],1e-30)),quat:A(i[0],i[1],i[2])}},M=Array(t).fill(null);for(let e=0;e<t;e+=1)if(h[e*8+3]>0){let t=_[e*8+4],n=[v[t*32+0],v[t*32+1],v[t*32+2]],r=D([v[t*32+4],v[t*32+5],v[t*32+6],v[t*32+7]],[h[e*8+0],h[e*8+1],h[e*8+2]]);M[e]=[n[0]+r[0],n[1]+r[1],n[2]+r[2]]}let N=0,F=new Map;for(let e=0;e<t;e+=1){if(h[e*8+3]>0)continue;let t=r[e];if(t===4294967295||t*8+7>=m.length)continue;let n=m[t*8+3],i=m[t*8+7];if(!(n>0)||i>g.energyMaxJPerKg)continue;let a=_[e*8+4];if(a>=S||!(v[a*32+3]>0))continue;let o=[m[t*8+0],m[t*8+1],m[t*8+2]],s=[m[t*8+4],m[t*8+5],m[t*8+6]];if(M[e]=o,h[e*8+3]=n,F.has(a)||F.set(a,[]),F.get(a).push({m:e,mass:n,px:o,pv:s}),b){let t=g.referenceTemperatureK+(i-g.referenceInternalEnergyJPerKg)/g.cvJPerKgK;b[e*4+0]=i,b[e*4+1]=t,b[e*4+2]=0,b[e*4+3]=1}m[t*8+3]=0,m[t*8+4]=0,m[t*8+5]=0,m[t*8+6]=0,m[t*8+7]=0,N+=1}for(let[e,r]of F.entries()){let i=e*32;v[i+3];let a=[v[i+0],v[i+1],v[i+2]],o=[v[i+4],v[i+5],v[i+6],v[i+7]],s=[v[i+8],v[i+9],v[i+10]],c=[v[i+12],v[i+13],v[i+14]],l=0,u=[0,0,0];for(let n=0;n<t;n+=1)if(_[n*8+4]===e&&h[n*8+3]>0&&M[n]){let e=h[n*8+3];l+=e,u[0]+=e*M[n][0],u[1]+=e*M[n][1],u[2]+=e*M[n][2]}let d=u.map(e=>e/l),f=[...s];for(let e of r)for(let t=0;t<3;t+=1)f[t]+=e.mass*e.pv[t];let p=k([a[0]-d[0],a[1]-d[1],a[2]-d[2]],s),m=[c[0]+p[0],c[1]+p[1],c[2]+p[2]];for(let e of r){let t=k([e.px[0]-d[0],e.px[1]-d[1],e.px[2]-d[2]],e.pv.map(t=>e.mass*t));for(let e=0;e<3;e+=1)m[e]+=t[e]}let g=[[0,0,0],[0,0,0],[0,0,0]];for(let n=0;n<t;n+=1)if(_[n*8+4]===e&&h[n*8+3]>0&&M[n]){let e=h[n*8+3],t=M[n].map((e,t)=>e-d[t]),r=t[0]*t[0]+t[1]*t[1]+t[2]*t[2];for(let n=0;n<3;n+=1)for(let i=0;i<3;i+=1)g[n][i]+=e*((n===i?r:0)-t[n]*t[i])}let{moments:b,quat:S}=j(g);v.set([...d,l,...S,...f,0,...m,0,...b,0],i);for(let n=0;n<t;n+=1)if(_[n*8+4]===e&&h[n*8+3]>0&&M[n]){let e=O(S,M[n].map((e,t)=>e-d[t]));h[n*8+0]=e[0],h[n*8+1]=e[1],h[n*8+2]=e[2]}if(x)for(let t=0;t<3;t+=1){let n=O(S,D(o,[x[e*16+t*4+0],x[e*16+t*4+1],x[e*16+t*4+2]]));x.set([n[0],n[1],n[2],0],e*16+t*4)}if(C&&w){for(let t=0;t<n;t+=1)if(w[t*8+4]===e){let e=O(S,D(o,[C[t*8+0],C[t*8+1],C[t*8+2]]).map((e,t)=>e+a[t]-d[t]));C[t*8+0]=e[0],C[t*8+1]=e[1],C[t*8+2]=e[2]}}if(E&&x){let n=[0,1,2].map(t=>D(S,[x[e*16+t*4+0],x[e*16+t*4+1],x[e*16+t*4+2]]));for(let r=0;r<t;r+=1)if(!(_[r*8+4]!==e||!(h[r*8+3]>0)||!M[r]))for(let i=r+1;i<t;i+=1){if(_[i*8+4]!==e||!(h[i*8+3]>0)||!M[i])continue;let t=M[i].map((e,t)=>e-M[r][t]);for(let e=0;e<3;e+=1){let a=t[0]*n[e][0]+t[1]*n[e][1]+t[2]*n[e][2],o=t[0]*t[0]+t[1]*t[1]+t[2]*t[2]-a*a;if(Math.abs(Math.abs(a)-y[e])<.2*y[e]&&o<(.2*y[e])**2){let t=a>0?e*2:e*2+1,n=t^1;E[r*8+t]=i,E[i*8+n]=r}}}}}if(N>0){e.queue.writeBuffer(o,0,h),e.queue.writeBuffer(a,0,v),e.queue.writeBuffer(i,0,m),x&&u&&e.queue.writeBuffer(u,0,x),C&&c&&e.queue.writeBuffer(c,0,C),E&&l&&e.queue.writeBuffer(l,0,E),b&&f&&e.queue.writeBuffer(f,0,b),b&&d&&d!==f&&e.queue.writeBuffer(d,0,b);let n=await p(P,4),g=new Uint32Array(n.buffer);if(g[3]+=N,e.queue.writeBuffer(P,0,g),s){let n=await p(s,Math.floor(s.size/4));for(let e=0;e<t;e+=1){let t=r[e];t!==4294967295&&m[t*8+3]===0&&t*12+9<n.length&&(n[t*12+9]=0)}e.queue.writeBuffer(s,0,n)}}return N},async readTopologySummary(){let t=e.createBuffer({size:16,usage:J.MAP_READ|J.COPY_DST}),n=e.createCommandEncoder();n.copyBufferToBuffer(P,0,t,0,16),e.queue.submit([n.finish()]),await t.mapAsync(J.MAP_READ);let r=new Uint32Array(t.getMappedRange().slice(0));return t.unmap(),t.destroy(),{activeBodyCount:r[0],cleavedBonds:r[1],splitEvents:r[2],solidifiedCount:r[3]}},destroy(){E.destroy(),M.destroy(),P.destroy(),I?.destroy(),L?.destroy()}})}const nc=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128});function rc(e){let t=Math.fround(Number(e));return[t,Math.fround(Number(e)-t)]}function ic({bodyIndex:e=0,halfExtentsM:t,finePitchM:n,padToMultipleOf4:r=!1}){let i=t.map(Number),a=Number(n);if(!i.every(e=>e>0)||!(a>0))throw TypeError(`Multilevel proxy catalog requires positive halfExtentsM and finePitchM`);let o=i.map(e=>{let t=Math.max(1,Math.round(2*e/a));return r?Math.max(4,Math.ceil(t/4)*4):Math.max(4,t)});for(let e=0;e<3;e+=1)if(o[e]%4!=0)throw RangeError(`Axis ${e} fine tile count (${o[e]}) must be a multiple of 4 for L=0/1/2 2:1 hierarchy`);let s=[[1,0,0],[0,1,0],[0,0,1]],c=[],l=[],u=0,d=0;for(let t=0;t<3;t+=1){let n=(t+1)%3,r=(t+2)%3,a=2*i[n]/o[n],f=2*i[r]/o[r],p=o[n]/4,m=o[r]/4;for(let o of[-1,1])for(let h=0;h<p;h+=1)for(let p=0;p<m;p+=1){let m=-i[n]+(h*4+2)*a,g=-i[r]+(p*4+2)*f,_=[0,0,0];_[t]=o*i[t],_[n]=m,_[r]=g;let v=s[t].map(e=>o*e);c.push(_[0],_[1],_[2],a,v[0],v[1],v[2],f),l.push(e,n,r,0),u+=16,d+=16*a*f}}return Object.freeze({schema:`peercompute.ulg.schroeder-solid-multilevel.v1`,macroCount:c.length/8,leafCount:u,maxActiveProxies:u,exactAreaM2:d,macroPatches:new Float32Array(c),macroMeta:new Uint32Array(l)})}function ac({device:e,bodyCount:t=1,frameBuffer:n,catalog:r,orbitalBodies:i=[],patchGridDim:a=8}){let o=r?.macroCount??1,s=Math.max(1,i.length),c=[`uniform`,`storage`,`storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`storage`,`storage`,`storage`,`storage`],l={clear_lod_stats:[8],build_multilevel_proxies:[0,1,2,4,5,6,7,8],consume_active_proxy_quadrature:[0,7,8],reflux_proxy_impulses:[6,7,8],rebase_body_chart:[0,1,2,3],orbital_kick_drift:[0,1,2,9],orbital_forces_and_kick:[0,1,9],materialize_local_patch:[0,1,9,10]},u=Object.fromEntries(Object.entries(l).map(([t,n])=>[t,A(e,{cacheKey:`ulg-sol6-multilevel-${t}.v3`,label:`ulg-sol6-multilevel-${t}`,code:`
struct MultilevelParams {
  // macro_count, body_count, orbital_body_count, patch_grid_dim
  counts: vec4<u32>,
  // focus_world.xyz, fine_radius_m
  focus_fine: vec4<f32>,
  // medium_radius_m, dt_s, grav_G, softening_m
  lod_orbit: vec4<f32>,
  // patch_focus_body_dir.xyz (unit in body frame), patch_half_angle_rad
  patch_aperture: vec4<f32>,
  // target_planet_index, patch_enabled (1/0), planet_radius_m, patch_sample_mass_kg
  patch_meta: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: MultilevelParams;
// Rigid frames (32 words = 8 vec4<f32> per body, exact schroederSolidRigidGpu layout)
@group(0) @binding(1) var<storage, read_write> frames: array<vec4<f32>>;
// Per-body chart origins: 2 vec4<f32> per body: [origin_hi.xyz, scale], [origin_lo.xyz, chart_id_f32]
@group(0) @binding(2) var<storage, read_write> body_charts: array<vec4<f32>>;
// Target chart origins for rebase_body_chart: 2 vec4<f32> per body
@group(0) @binding(3) var<storage, read> next_charts: array<vec4<f32>>;
// Macro 4x4 surface patches: 2 vec4<f32> per macro + 1 vec4<u32> meta
@group(0) @binding(4) var<storage, read> macro_patches: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> macro_meta: array<vec4<u32>>;
// Per-leaf-tile persistent normal impulse scalar (16 leaves per macro) for conservative LOD reflux
@group(0) @binding(6) var<storage, read_write> leaf_impulse: array<f32>;
// Emitted active multilevel proxies (4 vec4<f32> per proxy):
//   [0]: body_pos.xyz, effective_radius_m
//   [1]: body_normal.xyz, quadrature_area_m2
//   [2]: world_pos.xyz, refluxed_impulse_ns
//   [3]: bitcast<f32>(bodyId, level, macroId, coveredLeafMask16)
@group(0) @binding(7) var<storage, read_write> active_proxies: array<vec4<f32>>;
// Diagnostics / counters:
//   [0]: active_proxy_count
//   [1]: level0_count
//   [2]: level1_count
//   [3]: level2_count
//   [4]: covered_leaf_count (must equal 16 * macro_count, owner uniqueness check!)
//   [5]: overlap_violation_count (must equal 0!)
//   [6]: area_fixed_hi (sum A_p * 2^20)
//   [7]: impulse_fixed_sum (sum J_p * 2^20)
@group(0) @binding(8) var<storage, read_write> lod_stats: array<atomic<u32>>;
// Orbital double-float state (4 vec4<f32> per celestial body):
//   [0]: pos_hi.xyz, mass_kg
//   [1]: pos_lo.xyz, radius_m
//   [2]: vel.xyz, spin_rate_placeholder
//   [3]: acc.xyz, potential_energy_per_body
@group(0) @binding(9) var<storage, read_write> orbital_state: array<vec4<f32>>;
// Materialized local tangent-chart surface patch samples (2 vec4<f32> per sample + header vec4<f32> at [0..1]):
//   header [0]: patch_origin_hi.xyz, active_sample_count_f32
//   header [1]: patch_origin_lo.xyz, patch_area_m2
//   sample 2 + 2*s + 0: local_pos_m.xyz (relative to patch_origin), sample_mass_kg
//   sample 2 + 2*s + 1: world_vel_m_s.xyz, local_normal_dot_up
@group(0) @binding(10) var<storage, read_write> local_patch: array<vec4<f32>>;

const FRAME_VEC4: u32 = 8u;
const FIXED_AREA: f32 = 1048576.0;

fn quat_rotate(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

fn axis_vec(ax: u32) -> vec3<f32> {
  if (ax == 0u) { return vec3<f32>(1.0, 0.0, 0.0); }
  if (ax == 1u) { return vec3<f32>(0.0, 1.0, 0.0); }
  return vec3<f32>(0.0, 0.0, 1.0);
}

// Two-sum exact error-free transformation in f32 for double-float position drift/rebase
fn two_sum(a: f32, b: f32) -> vec2<f32> {
  let s = a + b;
  let v = s - a;
  let e = (a - (s - v)) + (b - v);
  return vec2<f32>(s, e);
}

fn df_add_vec3(ahi: vec3<f32>, alo: vec3<f32>, bhi: vec3<f32>, blo: vec3<f32>) -> array<vec3<f32>, 2> {
  let sx = two_sum(ahi.x, bhi.x);
  let sy = two_sum(ahi.y, bhi.y);
  let sz = two_sum(ahi.z, bhi.z);
  let ex = sx.y + alo.x + blo.x;
  let ey = sy.y + alo.y + blo.y;
  let ez = sz.y + alo.z + blo.z;
  let rx = two_sum(sx.x, ex);
  let ry = two_sum(sy.x, ey);
  let rz = two_sum(sz.x, ez);
  return array<vec3<f32>, 2>(
    vec3<f32>(rx.x, ry.x, rz.x),
    vec3<f32>(rx.y, ry.y, rz.y)
  );
}

fn df_sub_to_f32(ahi: vec3<f32>, alo: vec3<f32>, bhi: vec3<f32>, blo: vec3<f32>) -> vec3<f32> {
  return (ahi - bhi) + (alo - blo);
}

@compute @workgroup_size(64)
fn clear_lod_stats(@builtin(global_invocation_id) id: vec3<u32>) {
  if (id.x < 12u) {
    atomicStore(&lod_stats[id.x], 0u);
  }
}

@compute @workgroup_size(64)
fn build_multilevel_proxies(@builtin(global_invocation_id) id: vec3<u32>) {
  let m = id.x;
  if (m >= params.counts.x) { return; }

  let mp0 = macro_patches[m * 2u + 0u];
  let mp1 = macro_patches[m * 2u + 1u];
  let mmeta = macro_meta[m];
  let body = mmeta.x;
  let u_ax = mmeta.y;
  let v_ax = mmeta.z;
  let du = mp0.w;
  let dv = mp1.w;
  let eu = axis_vec(u_ax);
  let ev = axis_vec(v_ax);
  let n_body = mp1.xyz;

  let base = body * FRAME_VEC4;
  let com_local = frames[base + 0u].xyz;
  let q = frames[base + 1u];
  let chart_hi = body_charts[body * 2u + 0u].xyz;
  let chart_lo = body_charts[body * 2u + 1u].xyz;
  let body_world = (chart_hi + com_local) + chart_lo;

  let macro_world = body_world + quat_rotate(q, mp0.xyz);
  let n_world = quat_rotate(q, n_body);
  let d_macro = distance(macro_world, params.focus_fine.xyz);

  var ownership_mask = 0u;
  var overlap_err = 0u;

  if (d_macro > params.lod_orbit.x) {
    // Emit single L=2 coarse 4x4 proxy covering all 16 leaves (mask 0xffff)
    var j_sum = 0.0;
    for (var l = 0u; l < 16u; l = l + 1u) {
      j_sum = j_sum + leaf_impulse[m * 16u + l];
    }
    let area = 16.0 * du * dv;
    let rad = 0.5 * sqrt(area);
    let slot = atomicAdd(&lod_stats[0], 1u);
    atomicAdd(&lod_stats[3], 1u);
    active_proxies[slot * 4u + 0u] = vec4<f32>(mp0.xyz, rad);
    active_proxies[slot * 4u + 1u] = vec4<f32>(n_body, area);
    active_proxies[slot * 4u + 2u] = vec4<f32>(macro_world, j_sum);
    active_proxies[slot * 4u + 3u] = vec4<f32>(
      bitcast<f32>(body),
      bitcast<f32>(2u),
      bitcast<f32>(m),
      bitcast<f32>(0xffffu)
    );
    ownership_mask = 0xffffu;
    atomicAdd(&lod_stats[6], u32(round(area * FIXED_AREA)));
    atomicAdd(&lod_stats[7], u32(max(round(j_sum * FIXED_AREA), 0.0)));
  } else {
    // Evaluate each 2x2 L=1 quadrant (qu, qv) in {0, 1}^2 independently -> clean 2:1 transitions!
    for (var qu = 0u; qu < 2u; qu = qu + 1u) {
      for (var qv = 0u; qv < 2u; qv = qv + 1u) {
        let u_off_q = (f32(qu) * 2.0 - 1.0) * du;
        let v_off_q = (f32(qv) * 2.0 - 1.0) * dv;
        let q_body = mp0.xyz + u_off_q * eu + v_off_q * ev;
        let q_world = body_world + quat_rotate(q, q_body);
        let d_quad = distance(q_world, params.focus_fine.xyz);

        if (d_quad > params.focus_fine.w) {
          // Emit L=1 medium 2x2 proxy covering 4 leaves
          var q_mask = 0u;
          var j_quad = 0.0;
          for (var lu = 0u; lu < 2u; lu = lu + 1u) {
            for (var lv = 0u; lv < 2u; lv = lv + 1u) {
              let leaf_idx = (qv * 2u + lv) * 4u + (qu * 2u + lu);
              let bit = 1u << leaf_idx;
              if ((ownership_mask & bit) != 0u) { overlap_err = overlap_err + 1u; }
              ownership_mask = ownership_mask | bit;
              j_quad = j_quad + leaf_impulse[m * 16u + leaf_idx];
            }
          }
          let area = 4.0 * du * dv;
          let rad = 0.5 * sqrt(area);
          let slot = atomicAdd(&lod_stats[0], 1u);
          atomicAdd(&lod_stats[2], 1u);
          active_proxies[slot * 4u + 0u] = vec4<f32>(q_body, rad);
          active_proxies[slot * 4u + 1u] = vec4<f32>(n_body, area);
          active_proxies[slot * 4u + 2u] = vec4<f32>(q_world, j_quad);
          active_proxies[slot * 4u + 3u] = vec4<f32>(
            bitcast<f32>(body),
            bitcast<f32>(1u),
            bitcast<f32>(m),
            bitcast<f32>(q_mask)
          );
          atomicAdd(&lod_stats[6], u32(round(area * FIXED_AREA)));
          atomicAdd(&lod_stats[7], u32(max(round(j_quad * FIXED_AREA), 0.0)));
        } else {
          // Emit 4 L=0 fine 1x1 proxies
          for (var lu = 0u; lu < 2u; lu = lu + 1u) {
            for (var lv = 0u; lv < 2u; lv = lv + 1u) {
              let iu = qu * 2u + lu;
              let iv = qv * 2u + lv;
              let leaf_idx = iv * 4u + iu;
              let bit = 1u << leaf_idx;
              if ((ownership_mask & bit) != 0u) { overlap_err = overlap_err + 1u; }
              ownership_mask = ownership_mask | bit;
              let u_off = (f32(iu) - 1.5) * du;
              let v_off = (f32(iv) - 1.5) * dv;
              let l_body = mp0.xyz + u_off * eu + v_off * ev;
              let l_world = body_world + quat_rotate(q, l_body);
              let j_leaf = leaf_impulse[m * 16u + leaf_idx];
              let area = du * dv;
              let rad = 0.5 * sqrt(area);
              let slot = atomicAdd(&lod_stats[0], 1u);
              atomicAdd(&lod_stats[1], 1u);
              active_proxies[slot * 4u + 0u] = vec4<f32>(l_body, rad);
              active_proxies[slot * 4u + 1u] = vec4<f32>(n_world * 0.0 + n_body, area);
              active_proxies[slot * 4u + 2u] = vec4<f32>(l_world, j_leaf);
              active_proxies[slot * 4u + 3u] = vec4<f32>(
                bitcast<f32>(body),
                bitcast<f32>(0u),
                bitcast<f32>(m),
                bitcast<f32>(bit)
              );
              atomicAdd(&lod_stats[6], u32(round(area * FIXED_AREA)));
              atomicAdd(&lod_stats[7], u32(max(round(j_leaf * FIXED_AREA), 0.0)));
            }
          }
        }
      }
    }
  }

  atomicAdd(&lod_stats[4], countOneBits(ownership_mask));
  if (ownership_mask != 0xffffu || overlap_err > 0u) {
    atomicAdd(&lod_stats[5], 1u + overlap_err);
  }
}

// Live GPU consumer of active_proxies: aggregates emitted multilevel surface
// proxies into lod_stats[8..11] ([consumed_count, near_focus_count,
// consumed_area_fixed, consumed_impulse_fixed]) so activeProxiesBuffer drives
// GPU quadrature verification inside the same single rigid-lane compute pass.
@compute @workgroup_size(64)
fn consume_active_proxy_quadrature(@builtin(global_invocation_id) id: vec3<u32>) {
  let p = id.x;
  let count = atomicLoad(&lod_stats[0]);
  if (p >= count) { return; }
  let p1 = active_proxies[p * 4u + 1u];
  let p2 = active_proxies[p * 4u + 2u];
  let area = max(0.0, p1.w);
  let imp = max(0.0, p2.w);
  let dist_focus = length(p2.xyz - params.focus_fine.xyz);
  atomicAdd(&lod_stats[8], 1u);
  if (dist_focus <= params.focus_fine.w) {
    atomicAdd(&lod_stats[9], 1u);
  }
  atomicAdd(&lod_stats[10], u32(round(area * FIXED_AREA)));
  atomicAdd(&lod_stats[11], u32(round(imp * FIXED_AREA)));
}

// Conservatively scatter/reflux active proxy impulses back to leaf tiles (1/count split for coarse proxies)
@compute @workgroup_size(64)
fn reflux_proxy_impulses(@builtin(global_invocation_id) id: vec3<u32>) {
  let p = id.x;
  let count = atomicLoad(&lod_stats[0]);
  if (p >= count) { return; }
  let j_total = active_proxies[p * 4u + 2u].w;
  let pmeta = active_proxies[p * 4u + 3u];
  let m = bitcast<u32>(pmeta.z);
  let mask = bitcast<u32>(pmeta.w);
  let n_leaves = max(countOneBits(mask), 1u);
  let share = j_total / f32(n_leaves);
  for (var l = 0u; l < 16u; l = l + 1u) {
    if ((mask & (1u << l)) != 0u) {
      leaf_impulse[m * 16u + l] = share;
    }
  }
}

// Chart origin rebasing across SS level / astronomical chart boundaries:
// Preserves world position = (chart_hi + chart_lo) + frames[base].xyz to double-float precision
// while leaving mass, quaternion, linear momentum P, spin angular momentum L, and principal I bit-identical!
@compute @workgroup_size(64)
fn rebase_body_chart(@builtin(global_invocation_id) id: vec3<u32>) {
  let b = id.x;
  if (b >= params.counts.y) { return; }
  let base = b * FRAME_VEC4;
  let old_hi = body_charts[b * 2u + 0u].xyz;
  let old_lo = body_charts[b * 2u + 1u].xyz;
  let new_c0 = next_charts[b * 2u + 0u];
  let new_c1 = next_charts[b * 2u + 1u];

  let delta_origin = df_sub_to_f32(old_hi, old_lo, new_c0.xyz, new_c1.xyz);
  let f0 = frames[base + 0u];
  frames[base + 0u] = vec4<f32>(f0.xyz + delta_origin, f0.w);
  body_charts[b * 2u + 0u] = new_c0;
  body_charts[b * 2u + 1u] = new_c1;
}

// Symplectic Velocity-Verlet N-body orbital integrator on double-float positions:
@compute @workgroup_size(64)
fn orbital_kick_drift(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  let n = params.counts.z;
  if (i >= n) { return; }
  let dt = params.lod_orbit.y;
  if (!(dt > 0.0)) { return; }

  let p0 = orbital_state[i * 4u + 0u];
  let p1 = orbital_state[i * 4u + 1u];
  let v0 = orbital_state[i * 4u + 2u];
  let a0 = orbital_state[i * 4u + 3u].xyz;

  let v_half = v0.xyz + 0.5 * dt * a0;
  let dx = dt * v_half;
  let next_p = df_add_vec3(p0.xyz, p1.xyz, dx, vec3<f32>(0.0));

  orbital_state[i * 4u + 0u] = vec4<f32>(next_p[0], p0.w);
  orbital_state[i * 4u + 1u] = vec4<f32>(next_p[1], p1.w);
  orbital_state[i * 4u + 2u] = vec4<f32>(v_half, v0.w);

  // Sync body_charts + rigid spin orientation when body i has a matching rigid frame
  if (i < params.counts.y) {
    body_charts[i * 2u + 0u] = vec4<f32>(next_p[0], 1.0);
    body_charts[i * 2u + 1u] = vec4<f32>(next_p[1], f32(i));
    let fbase = i * FRAME_VEC4;
    frames[fbase + 0u] = vec4<f32>(0.0, 0.0, 0.0, p0.w);
    // Advance rigid spin about z by spin_rate * dt if nonzero
    let omega_z = v0.w;
    if (abs(omega_z) > 0.0) {
      let half_th = 0.5 * omega_z * dt;
      let dq = vec4<f32>(0.0, 0.0, sin(half_th), cos(half_th));
      let q = frames[fbase + 1u];
      let qn = vec4<f32>(
        q.w * dq.xyz + dq.w * q.xyz + cross(q.xyz, dq.xyz),
        q.w * dq.w - dot(q.xyz, dq.xyz)
      );
      frames[fbase + 1u] = normalize(qn);
    }
  }
}

@compute @workgroup_size(64)
fn orbital_forces_and_kick(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  let n = params.counts.z;
  if (i >= n) { return; }
  let dt = params.lod_orbit.y;
  let G = params.lod_orbit.z;
  let eps2 = params.lod_orbit.w * params.lod_orbit.w;

  let pi_hi = orbital_state[i * 4u + 0u].xyz;
  let pi_lo = orbital_state[i * 4u + 1u].xyz;
  let mi = orbital_state[i * 4u + 0u].w;

  var acc = vec3<f32>(0.0);
  var pot = 0.0;
  for (var j = 0u; j < n; j = j + 1u) {
    if (j == i) { continue; }
    let pj_hi = orbital_state[j * 4u + 0u].xyz;
    let pj_lo = orbital_state[j * 4u + 1u].xyz;
    let mj = orbital_state[j * 4u + 0u].w;
    let rij = df_sub_to_f32(pj_hi, pj_lo, pi_hi, pi_lo);
    let r2 = dot(rij, rij) + eps2;
    let inv_r = inverseSqrt(max(r2, 1.0e-24));
    let inv_r3 = inv_r * inv_r * inv_r;
    acc = acc + (G * mj * inv_r3) * rij;
    // Half pair potential energy 0.5 * (-G mi mj / r) per body so sum_i pot_i == U_grav!
    pot = pot - 0.5 * G * mi * mj * inv_r;
  }

  let v_in = orbital_state[i * 4u + 2u];
  let v_new = select(v_in.xyz, v_in.xyz + 0.5 * dt * acc, dt > 0.0);
  orbital_state[i * 4u + 2u] = vec4<f32>(v_new, v_in.w);
  orbital_state[i * 4u + 3u] = vec4<f32>(acc, pot);
  if (i < params.counts.y) {
    frames[i * FRAME_VEC4 + 2u] = vec4<f32>(mi * v_new, 0.0);
  }
}

// Local tangent-chart planetary surface patch materializer:
// Generates O(grid^2) boundary carriers around patch_focus_body_dir on the target
// celestial body without touching orbital_state (zero orbital recoil/kick) and
// without any O((R/dx)^3) interior particle fill!
@compute @workgroup_size(64)
fn materialize_local_patch(@builtin(global_invocation_id) id: vec3<u32>) {
  let gdim = params.counts.w;
  let total = gdim * gdim;
  let idx = id.x;
  if (idx >= total) { return; }

  let enabled = params.patch_meta.y > 0.5;
  let planet = u32(params.patch_meta.x);
  let radius = params.patch_meta.z;
  let sample_mass = params.patch_meta.w;
  let half_angle = params.patch_aperture.w;
  let focus_body = normalize(params.patch_aperture.xyz);

  let q = select(vec4<f32>(0.0, 0.0, 0.0, 1.0), frames[planet * FRAME_VEC4 + 1u], planet < params.counts.y);
  let p_hi = orbital_state[planet * 4u + 0u].xyz;
  let p_lo = orbital_state[planet * 4u + 1u].xyz;
  let v_planet = orbital_state[planet * 4u + 2u].xyz;
  let omega_z = orbital_state[planet * 4u + 2u].w;
  let omega_world = vec3<f32>(0.0, 0.0, omega_z);

  let n_center_world = quat_rotate(q, focus_body);
  let patch_origin = df_add_vec3(p_hi, p_lo, radius * n_center_world, vec3<f32>(0.0));
  let patch_area = (2.0 * radius * half_angle) * (2.0 * radius * half_angle);

  if (idx == 0u) {
    local_patch[0] = vec4<f32>(patch_origin[0], select(0.0, f32(total), enabled));
    local_patch[1] = vec4<f32>(patch_origin[1], select(0.0, patch_area, enabled));
  }
  if (!enabled) {
    local_patch[2u + idx * 2u + 0u] = vec4<f32>(0.0);
    local_patch[2u + idx * 2u + 1u] = vec4<f32>(0.0);
    return;
  }

  // Orthonormal tangent basis (t1, t2) around focus_body in body frame
  let helper = select(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), abs(focus_body.x) > 0.85);
  let t1 = normalize(cross(helper, focus_body));
  let t2 = cross(focus_body, t1);

  let iu = idx % gdim;
  let iv = idx / gdim;
  let su = ((f32(iu) + 0.5) / f32(gdim) * 2.0 - 1.0) * half_angle;
  let sv = ((f32(iv) + 0.5) / f32(gdim) * 2.0 - 1.0) * half_angle;
  let dir_body = normalize(focus_body + tan(su) * t1 + tan(sv) * t2);
  let dir_world = quat_rotate(q, dir_body);

  // Exact tangent-chart local offset from patch_origin = radius * (dir_world - n_center_world)!
  // Note: |dir_world - n_center_world| ~ O(half_angle * R), avoiding catastrophic cancellation at R = 6.37e6 m!
  let local_offset = radius * (dir_world - n_center_world);
  let world_vel = v_planet + cross(omega_world, radius * dir_world);

  local_patch[2u + idx * 2u + 0u] = vec4<f32>(local_offset, sample_mass);
  local_patch[2u + idx * 2u + 1u] = vec4<f32>(world_vel, dot(dir_world, n_center_world));
}
`,entryPoint:t,bindings:n.map(e=>j(e,c[e]))})])),d=e.createBuffer({label:`ulg-sol6-params`,size:80,usage:nc.UNIFORM|nc.COPY_DST}),f=new ArrayBuffer(80),p=new Uint32Array(f),m=new Float32Array(f);p.set([o,t,i.length,a],0),m.set([0,0,0,.15],4),m.set([.45,0,66743e-15,.001],8),m.set([1,0,0,.05],12),m.set([0,0,1e3,1],16),e.queue.writeBuffer(d,0,f);let h=(t,n)=>{let r=typeof n==`number`?n:n.byteLength,i=e.createBuffer({label:t,size:Math.max(16,r),usage:nc.STORAGE|nc.COPY_SRC|nc.COPY_DST});return typeof n!=`number`&&e.queue.writeBuffer(i,0,n),i},g=new Float32Array(Math.max(1,t)*8);for(let e=0;e<t;e+=1)g[e*8+3]=1;let _=h(`ulg-sol6-body-charts`,g),v=h(`ulg-sol6-next-charts`,g),y=h(`ulg-sol6-macro-patches`,r?r.macroPatches:new Float32Array(8)),b=h(`ulg-sol6-macro-meta`,r?r.macroMeta:new Uint32Array(4)),x=h(`ulg-sol6-leaf-impulse`,Math.max(16,(r?.leafCount??16)*4)),S=h(`ulg-sol6-active-proxies`,Math.max(64,(r?.maxActiveProxies??16)*64)),C=h(`ulg-sol6-lod-stats`,48),w=new Float32Array(s*16);i.forEach((e,t)=>{let[n,r]=rc(e.x[0]),[i,a]=rc(e.x[1]),[o,s]=rc(e.x[2]);w.set([n,i,o,e.massKg],t*16+0),w.set([r,a,s,e.radiusM??1],t*16+4),w.set([e.v[0],e.v[1],e.v[2],e.spinRadPerS??0],t*16+8)});let T=h(`ulg-sol6-orbital-state`,w),E=h(`ulg-sol6-local-patch`,(2+a*a*2)*16),D=[d,n,_,v,y,b,x,S,C,T,E],O=Object.fromEntries(Object.entries(l).map(([t,n])=>[t,e.createBindGroup({layout:u[t].bindGroupLayout,entries:n.map(e=>({binding:e,resource:{buffer:D[e]}}))})]));if(i.length>0){m[9]=0,e.queue.writeBuffer(d,0,f);let t=e.createCommandEncoder(),n=t.beginComputePass({label:`ulg-sol6-orbital-prime`});n.setPipeline(u.orbital_forces_and_kick.pipeline),n.setBindGroup(0,O.orbital_forces_and_kick),n.dispatchWorkgroups(Math.ceil(i.length/64)),n.end(),e.queue.submit([t.finish()])}let k=async(t,n=t.size/4)=>{let r=e.createBuffer({size:n*4,usage:nc.MAP_READ|nc.COPY_DST}),i=e.createCommandEncoder();i.copyBufferToBuffer(t,0,r,0,n*4),e.queue.submit([i.finish()]),await r.mapAsync(nc.MAP_READ);let a=new Float32Array(r.getMappedRange().slice(0));return r.unmap(),r.destroy(),a};return Object.freeze({macroCount:o,bodyCount:t,bodyChartsBuffer:_,activeProxiesBuffer:S,lodStatsBuffer:C,orbitalStateBuffer:T,localPatchBuffer:E,leafImpulseBuffer:x,setLeafImpulses(t){e.queue.writeBuffer(x,0,t)},prepareMultilevelProxies({focusWorldM:t=[0,0,0],fineRadiusM:n=.15,mediumRadiusM:r=.45}={}){m.set([t[0],t[1],t[2],n],4),m[8]=r,e.queue.writeBuffer(d,0,f)},encodeMultilevelProxies(t,{focusWorldM:n=[0,0,0],fineRadiusM:i=.15,mediumRadiusM:a=.45,reflux:s=!0,pass:c=null,prepared:l=!1}={}){if(!(o>0))return;l||(m.set([n[0],n[1],n[2],i],4),m[8]=a,e.queue.writeBuffer(d,0,f));let p=c??t.beginComputePass({label:`ulg-sol6-multilevel-proxies`});p.setPipeline(u.clear_lod_stats.pipeline),p.setBindGroup(0,O.clear_lod_stats),p.dispatchWorkgroups(1),p.setPipeline(u.build_multilevel_proxies.pipeline),p.setBindGroup(0,O.build_multilevel_proxies),p.dispatchWorkgroups(Math.ceil(o/64)),p.setPipeline(u.consume_active_proxy_quadrature.pipeline),p.setBindGroup(0,O.consume_active_proxy_quadrature),p.dispatchWorkgroups(Math.ceil((r?.maxActiveProxies??16)/64)),s&&(p.setPipeline(u.reflux_proxy_impulses.pipeline),p.setBindGroup(0,O.reflux_proxy_impulses),p.dispatchWorkgroups(Math.ceil((r?.maxActiveProxies??16)/64))),c||p.end()},encodeChartRebase(n,r){let i=new Float32Array(Math.max(1,t)*8);r.forEach((e,t)=>{let[n,r]=rc(e.originM[0]),[a,o]=rc(e.originM[1]),[s,c]=rc(e.originM[2]);i.set([n,a,s,e.scale??1],t*8+0),i.set([r,o,c,e.chartId??0],t*8+4)}),e.queue.writeBuffer(v,0,i);let a=n.beginComputePass({label:`ulg-sol6-chart-rebase`});a.setPipeline(u.rebase_body_chart.pipeline),a.setBindGroup(0,O.rebase_body_chart),a.dispatchWorkgroups(Math.ceil(t/64)),a.end()},encodeOrbitalStep(t,n,{gravitationalConstant:r=1,softeningM:o=0,substeps:s=1,patch:c=null}={}){m[9]=n,m[10]=r,m[11]=o,c?(m.set([c.focusBodyDir?.[0]??1,c.focusBodyDir?.[1]??0,c.focusBodyDir?.[2]??0,c.halfAngleRad??.02],12),m.set([c.planetIndex??0,+!!c.enabled,c.planetRadiusM??1e3,c.sampleMassKg??1],16)):m[17]=0,e.queue.writeBuffer(d,0,f);let l=t.beginComputePass({label:`ulg-sol6-orbital-step`}),p=Math.ceil(Math.max(1,i.length)/64);for(let e=0;e<s;e+=1)l.setPipeline(u.orbital_kick_drift.pipeline),l.setBindGroup(0,O.orbital_kick_drift),l.dispatchWorkgroups(p),l.setPipeline(u.orbital_forces_and_kick.pipeline),l.setBindGroup(0,O.orbital_forces_and_kick),l.dispatchWorkgroups(p);c&&(l.setPipeline(u.materialize_local_patch.pipeline),l.setBindGroup(0,O.materialize_local_patch),l.dispatchWorkgroups(Math.ceil(a*a/64))),l.end()},async readLodSummary(){let e=await k(C,12),t=new Uint32Array(e.buffer);return{activeProxies:t[0],level0Fine:t[1],level1Medium:t[2],level2Coarse:t[3],coveredLeaves:t[4],overlapViolations:t[5],totalAreaM2:t[6]/1048576,totalImpulseNs:t[7]/1048576,consumedProxies:t[8],nearFocusProxies:t[9],consumedAreaM2:t[10]/1048576,consumedImpulseNs:t[11]/1048576}},async readOrbitalSummary(){let e=await k(T,i.length*16),t=[],n=0,r=[0,0,0],o=[0,0,0],s=0,c=0;for(let a=0;a<i.length;a+=1){let i=a*16,l=[e[i+0]+e[i+4],e[i+1]+e[i+5],e[i+2]+e[i+6]],u=e[i+3],d=[e[i+8],e[i+9],e[i+10]],f=e[i+15];n+=u;for(let e=0;e<3;e+=1)r[e]+=u*d[e];o[0]+=u*(l[1]*d[2]-l[2]*d[1]),o[1]+=u*(l[2]*d[0]-l[0]*d[2]),o[2]+=u*(l[0]*d[1]-l[1]*d[0]),s+=.5*u*(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]),c+=f,t.push({x:l,v:d,massKg:u})}let l=await k(E,(2+a*a*2)*4),u=[l[0]+l[4],l[1]+l[5],l[2]+l[6]];return{bodies:t,totalMassKg:n,linearMomentum:r,angularMomentum:o,kineticEnergyJ:s,potentialEnergyJ:c,totalEnergyJ:s+c,patch:{activeSampleCount:Math.round(l[3]),areaM2:l[7],originM:u,firstSampleLocalM:[l[8],l[9],l[10]],firstSampleVelMPerS:[l[12],l[13],l[14]]}}},destroy(){for(let e of[d,_,v,y,b,x,S,C,T,E])e.destroy()}})}const oc=`peercompute.ulg.schroeder-deformable-solid-surface.v1`,sc=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,INDEX:16,VERTEX:32,UNIFORM:64,STORAGE:128});function cc(e,{pitchM:t}){let n=Array.isArray(t)?t.map(Number):[Number(t),Number(t),Number(t)];if(!n.every(e=>e>0)||!Array.isArray(e)||e.length===0)throw TypeError(`Deformable solid surface mesh requires positive pitchM and particles`);let r=e.length,i=new Float32Array(r*4);for(let t=0;t<r;t+=1)i[t*4+0]=e[t].x[0],i[t*4+1]=e[t].x[1],i[t*4+2]=e[t].x[2],i[t*4+3]=e[t].massKg??1;let a=e[0].x,o=e.map(e=>[Math.round((e.x[0]-a[0])/n[0]),Math.round((e.x[1]-a[1])/n[1]),Math.round((e.x[2]-a[2])/n[2])]),s=new Map(o.map((e,t)=>[e.join(`,`),t])),c=n.map(e=>.5*e),l=[],u=new Map,d=[],f=[];function p(e,t,r){let i=`${e},${t},${r}`,o=u.get(i);return o===void 0&&(o=l.length/3,u.set(i,o),l.push(a[0]+.5*e*n[0],a[1]+.5*t*n[1],a[2]+.5*r*n[2])),o}let m=[[1,0,0],[0,1,0],[0,0,1]];for(let e=0;e<r;e+=1){let[t,n,r]=o[e];for(let e=0;e<3;e+=1)for(let i of[-1,1]){let a=[t,n,r];if(a[e]+=i,s.has(a.join(`,`)))continue;let o=(e+1)%3,c=(e+2)%3,u=(a,s)=>{let l=[2*t,2*n,2*r];return l[e]+=i,l[o]+=a,l[c]+=s,p(l[0],l[1],l[2])},h=[u(-1,-1),u(1,-1),u(1,1),u(-1,1)],g=l.slice(h[0]*3,h[0]*3+3),_=l.slice(h[1]*3,h[1]*3+3),v=l.slice(h[2]*3,h[2]*3+3),y=[_[0]-g[0],_[1]-g[1],_[2]-g[2]],b=[v[0]-g[0],v[1]-g[1],v[2]-g[2]],x=[y[1]*b[2]-y[2]*b[1],y[2]*b[0]-y[0]*b[2],y[0]*b[1]-y[1]*b[0]],S=m[e].map(e=>i*e);x[0]*S[0]+x[1]*S[1]+x[2]*S[2]<0&&(h=[h[0],h[3],h[2],h[1]]),f.push(h[0],h[1],h[2],h[0],h[2],h[3]),d.push(h[0],h[1],h[2],h[0],h[2],h[3])}}let h=l.length/3,g=f.length/3,_=new Float32Array(h*4),v=new Uint32Array(h*8),y=new Float32Array(h*8),b=1.75*Math.max(...n);for(let t=0;t<h;t+=1){let n=l[t*3+0],i=l[t*3+1],a=l[t*3+2];_[t*4+0]=n,_[t*4+1]=i,_[t*4+2]=a,_[t*4+3]=1;let o=[];for(let t=0;t<r;t+=1){let r=n-e[t].x[0],s=i-e[t].x[1],c=a-e[t].x[2],l=r*r+s*s+c*c;o.push({p:t,d2:l})}o.sort((e,t)=>e.d2-t.d2||e.p-t.p);let s=o.slice(0,Math.min(8,o.length)),c=0,u=s.map(({d2:e})=>{let t=Math.sqrt(e)/b,n=t<1.5?Math.exp(-2*t*t):1e-6/(1+t*t);return c+=n,n}),d=0;for(let e=0;e<8;e+=1)if(e<s.length)if(v[t*8+e]=s[e].p,e===s.length-1)y[t*8+e]=Math.max(0,1-d);else{let n=Math.fround(u[e]/c);y[t*8+e]=n,d=Math.fround(d+n)}else v[t*8+e]=s[0].p,y[t*8+e]=0}return Object.freeze({schema:oc,particleCount:r,vertexCount:h,triangleCount:g,pitchM:Object.freeze([...n]),halfM:Object.freeze(c),restParticlePositions:i,vertexRestPositions:_,vertexEmbedIndices:v,vertexEmbedWeights:y,triangleIndices:new Uint32Array(f)})}function lc({device:e,mesh:t,mechanicsStrideFloats:n=32,particleRowOffset:r=0}){let i=[j(0,`uniform`),j(1,`read-only-storage`),j(2,`read-only-storage`),j(3,`read-only-storage`),j(4,`read-only-storage`),j(5,`read-only-storage`),j(6,`read-only-storage`),j(7,`read-only-storage`),j(8,`storage`),j(9,`storage`),j(10,`storage`)],a=Object.fromEntries([`clear_summary`,`advect_vertices`,`build_render_triangles`].map(t=>[t,A(e,{cacheKey:`ulg-sol4-surface-${t}.v2`,label:`ulg-sol4-surface-${t}`,code:`
struct SurfaceParams {
  // vertex_count, triangle_count, particle_count, mechanics_stride_floats
  counts: vec4<u32>,
  // particle_row_offset, reserved, reserved, reserved
  offsets: vec4<u32>,
};

@group(0) @binding(0) var<uniform> params: SurfaceParams;
@group(0) @binding(1) var<storage, read> particle_state: array<f32>;
@group(0) @binding(2) var<storage, read> particle_mechanics: array<f32>;
@group(0) @binding(3) var<storage, read> rest_particles: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> vert_rest: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> vert_indices: array<vec4<u32>>;
@group(0) @binding(6) var<storage, read> vert_weights: array<vec4<f32>>;
@group(0) @binding(7) var<storage, read> triangles: array<u32>;
@group(0) @binding(8) var<storage, read_write> deformed_verts: array<vec4<f32>>;
// Expanded triangle render vertices (triangle_count * 3 * 2 vec4: [pos, 0], [normal, 0])
// plus 8 f32 summary words at the end: [signed_volume * 6, area * 2, vol_cx, vol_cy, vol_cz, min_y, max_y, inverted_count]
@group(0) @binding(9) var<storage, read_write> render_tris: array<vec4<f32>>;
@group(0) @binding(10) var<storage, read_write> mesh_summary: array<atomic<i32>>;

const FIXED_SCALE: f32 = 1048576.0; // 2^20 fixed-point for volume/area/bounds summary

@compute @workgroup_size(64)
fn clear_summary(@builtin(global_invocation_id) id: vec3<u32>) {
  if (id.x < 8u) {
    if (id.x == 5u) {
      atomicStore(&mesh_summary[id.x], 2147483647);
    } else if (id.x == 6u) {
      atomicStore(&mesh_summary[id.x], -2147483647);
    } else {
      atomicStore(&mesh_summary[id.x], 0);
    }
  }
}

@compute @workgroup_size(64)
fn advect_vertices(@builtin(global_invocation_id) id: vec3<u32>) {
  let v = id.x;
  if (v >= params.counts.x) { return; }
  let xv0 = vert_rest[v].xyz;
  let idx0 = vert_indices[v * 2u];
  let idx1 = vert_indices[v * 2u + 1u];
  let w0 = vert_weights[v * 2u];
  let w1 = vert_weights[v * 2u + 1u];
  let idx = array<u32, 8>(idx0.x, idx0.y, idx0.z, idx0.w, idx1.x, idx1.y, idx1.z, idx1.w);
  let w = array<f32, 8>(w0.x, w0.y, w0.z, w0.w, w1.x, w1.y, w1.z, w1.w);

  var world = vec3<f32>(0.0);
  let mstride = params.counts.w;
  for (var k = 0u; k < 8u; k = k + 1u) {
    let wk = w[k];
    if (wk <= 0.0) { continue; }
    let p = idx[k];
    if (p >= params.counts.z) { continue; }
    let gp = p + params.offsets.x;
    let sbase = gp * 8u;
    let xp = vec3<f32>(particle_state[sbase + 0u], particle_state[sbase + 1u], particle_state[sbase + 2u]);
    let xp0 = rest_particles[p].xyz;
    let dX = xv0 - xp0;
    let mbase = gp * mstride;
    // Exact ULG MLS_MPM_GPU_PARTICLE_MECHANICS_ROW_LAYOUT row-major F00..F22:
    let f0 = vec3<f32>(particle_mechanics[mbase + 0u], particle_mechanics[mbase + 1u], particle_mechanics[mbase + 2u]);
    let f1 = vec3<f32>(particle_mechanics[mbase + 3u], particle_mechanics[mbase + 4u], particle_mechanics[mbase + 5u]);
    let f2 = vec3<f32>(particle_mechanics[mbase + 6u], particle_mechanics[mbase + 7u], particle_mechanics[mbase + 8u]);
    let FdX = vec3<f32>(dot(f0, dX), dot(f1, dX), dot(f2, dX));
    world = world + wk * (xp + FdX);
  }
  deformed_verts[v] = vec4<f32>(world, 1.0);
  let yi = i32(clamp(round(world.y * FIXED_SCALE), -2.0e9, 2.0e9));
  atomicMin(&mesh_summary[5], yi);
  atomicMax(&mesh_summary[6], yi);
}

@compute @workgroup_size(64)
fn build_render_triangles(@builtin(global_invocation_id) id: vec3<u32>) {
  let t = id.x;
  if (t >= params.counts.y) { return; }
  let i0 = triangles[t * 3u + 0u];
  let i1 = triangles[t * 3u + 1u];
  let i2 = triangles[t * 3u + 2u];
  let p0 = deformed_verts[i0].xyz;
  let p1 = deformed_verts[i1].xyz;
  let p2 = deformed_verts[i2].xyz;
  let cr = cross(p1 - p0, p2 - p0);
  let len_cr = length(cr);
  let n = select(vec3<f32>(0.0, 1.0, 0.0), cr / len_cr, len_cr > 1.0e-20);

  let out_base = t * 6u;
  render_tris[out_base + 0u] = vec4<f32>(p0, 1.0);
  render_tris[out_base + 1u] = vec4<f32>(n, 0.0);
  render_tris[out_base + 2u] = vec4<f32>(p1, 1.0);
  render_tris[out_base + 3u] = vec4<f32>(n, 0.0);
  render_tris[out_base + 4u] = vec4<f32>(p2, 1.0);
  render_tris[out_base + 5u] = vec4<f32>(n, 0.0);

  // Divergence theorem: V = (1/6) sum p0 . (p1 x p2), centroid = (1/24V) sum (p0+p1+p2) (p0 . (p1 x p2))
  let vol6 = dot(p0, cr);
  let tri_center = 0.25 * (p0 + p1 + p2);
  atomicAdd(&mesh_summary[0], i32(clamp(round(vol6 * FIXED_SCALE * 64.0), -2.0e9, 2.0e9)));
  atomicAdd(&mesh_summary[1], i32(clamp(round(len_cr * FIXED_SCALE), -2.0e9, 2.0e9)));
  atomicAdd(&mesh_summary[2], i32(clamp(round(vol6 * tri_center.x * FIXED_SCALE * 64.0), -2.0e9, 2.0e9)));
  atomicAdd(&mesh_summary[3], i32(clamp(round(vol6 * tri_center.y * FIXED_SCALE * 64.0), -2.0e9, 2.0e9)));
  atomicAdd(&mesh_summary[4], i32(clamp(round(vol6 * tri_center.z * FIXED_SCALE * 64.0), -2.0e9, 2.0e9)));
  if (len_cr <= 1.0e-18) {
    atomicAdd(&mesh_summary[7], 1);
  }
}
`,entryPoint:t,bindings:i})])),o=(t,n)=>{let r=e.createBuffer({label:t,size:Math.max(16,n.byteLength),usage:sc.STORAGE|sc.COPY_DST|sc.COPY_SRC});return e.queue.writeBuffer(r,0,n),r},s=e.createBuffer({label:`ulg-sol4-surface-params`,size:32,usage:sc.UNIFORM|sc.COPY_DST});e.queue.writeBuffer(s,0,new Uint32Array([t.vertexCount,t.triangleCount,t.particleCount,n,Math.max(0,Math.trunc(Number(r)||0)),0,0,0]));let c=o(`ulg-sol4-rest-particles`,t.restParticlePositions),l=o(`ulg-sol4-vert-rest`,t.vertexRestPositions),u=o(`ulg-sol4-vert-indices`,t.vertexEmbedIndices),d=o(`ulg-sol4-vert-weights`,t.vertexEmbedWeights),f=o(`ulg-sol4-triangles`,t.triangleIndices),p=e.createBuffer({label:`ulg-sol4-deformed-verts`,size:Math.max(16,t.vertexCount*16),usage:sc.STORAGE|sc.COPY_SRC}),m=e.createBuffer({label:`ulg-sol4-render-tris`,size:Math.max(32,t.triangleCount*3*32),usage:sc.STORAGE|sc.COPY_SRC}),h=e.createBuffer({label:`ulg-sol4-mesh-summary`,size:32,usage:sc.STORAGE|sc.COPY_SRC}),g=new Map;return Object.freeze({mesh:t,deformedVertsBuffer:p,renderTrisBuffer:m,summaryBuffer:h,renderVertexCount:t.triangleCount*3,encode(n,{stateBuffer:r,mechanicsBuffer:i,pass:o=null}){let _=null;for(let[e,t]of g)e[0]===r&&e[1]===i&&(_=t);_||(_=e.createBindGroup({layout:a.advect_vertices.bindGroupLayout,entries:[s,r,i,c,l,u,d,f,p,m,h].map((e,t)=>({binding:t,resource:{buffer:e}}))}),g.size>4&&g.clear(),g.set([r,i],_));let v=o??n.beginComputePass({label:`ulg-sol4-surface-advect`});v.setBindGroup(0,_),v.setPipeline(a.clear_summary.pipeline),v.dispatchWorkgroups(1),v.setPipeline(a.advect_vertices.pipeline),v.dispatchWorkgroups(Math.ceil(t.vertexCount/64)),v.setPipeline(a.build_render_triangles.pipeline),v.dispatchWorkgroups(Math.ceil(t.triangleCount/64)),o||v.end()},async readSummary(){let t=e.createBuffer({size:32,usage:sc.MAP_READ|sc.COPY_DST}),n=e.createCommandEncoder();n.copyBufferToBuffer(h,0,t,0,32),e.queue.submit([n.finish()]),await t.mapAsync(sc.MAP_READ);let r=new Int32Array(t.getMappedRange().slice(0));t.unmap(),t.destroy();let i=1048576,a=r[0]/(i*64),o=a/6,s=.5*(r[1]/i),c=Math.abs(a)>1e-12?1/a:0;return{volumeM3:o,areaM2:s,centroidM:[r[2]/(i*64)*c,r[3]/(i*64)*c,r[4]/(i*64)*c],minYM:r[5]/i,maxYM:r[6]/i,degenerateTriangles:r[7]}},destroy(){for(let e of[s,c,l,u,d,f,p,m,h])e.destroy()}})}const uc=`peercompute.ulg.schroeder-solid-bodies.v0`,dc=Object.freeze({STORAGE:128,COPY_SRC:4,COPY_DST:8}),fc=new WeakMap,pc=typeof FinalizationRegistry==`function`?new FinalizationRegistry(e=>{try{e()}catch{}}):null;function mc(e,t,n){let r=e.createBuffer({label:t,size:Math.max(16,n.byteLength),usage:dc.STORAGE|dc.COPY_SRC|dc.COPY_DST});return e.queue.writeBuffer(r,0,n),r}function hc(e,t){if(t?.schema!==`peercompute.ulg.schroeder-solid-bodies.v0`||!t.bodies?.length)throw TypeError(`Rigid bodies require the schroeder-solid-bodies declaration`);let n=t.bodies.map(e=>e.seed),r=globalThis.__ulgSolidRigidLane??={steps:0,bodies:0,noFamily:0,families:0};r.families+=1;let i=Bs(n),a=Math.max(i.bodyCount,Math.trunc(Number(t.maxBodyCapacity)||i.bodyCount)),{proxies:o,proxyCount:s}=Ws(n,{radiusM:.5*Math.min(...t.bodies.flatMap(e=>e.pitchByAxisM))}),c=new Uint8Array(a*32*4);c.set(new Uint8Array(i.frames),0);let l=Us(n,t.bodies.map(e=>e.pitchByAxisM)),u=new Float32Array(a*16);u.set(l,0);let d=mc(e,`ulg-solid-frames`,c),f=mc(e,`ulg-solid-members`,i.members),p=mc(e,`ulg-solid-proxies`,o),m=mc(e,`ulg-solid-lattice`,u),h=t.bodies[0].thermal??null,g=t.bodies.map(e=>e.thermal&&e.material===t.bodies[0].material?e.temperatureK:0),_=h?.solidBranch??{referenceTemperatureK:1,referenceInternalEnergyJPerKg:0,cvJPerKgK:1,energyMaxJPerKg:34e37},v=Ys({seeds:n,pitchByAxisM:t.bodies.map(e=>e.pitchByAxisM),temperaturesK:g.map(e=>e||_.referenceTemperatureK),solidBranch:_}),y=mc(e,`ulg-solid-member-neighbors`,v.neighbors),b=new Uint32Array(i.memberCount).fill(4294967295),x=0;t.bodies.forEach(e=>{e.seed.members.forEach((t,n)=>{Number.isSafeInteger(e.releaseRowStart)&&e.thermal&&(b[x+n]=e.releaseRowStart+n)}),x+=e.seed.members.length});let S={schema:uc,device:e,bodyCount:i.bodyCount,memberCount:i.memberCount,frameBuffer:d,memberBuffer:f,proxyBuffer:p,latticeBuffer:m,neighborBuffer:y,proxyCount:s,materials:t.bodies.map(e=>e.material),sourceBodyIds:t.bodies.map(e=>e.sourceBodyId??e.bodyId??null),bodySizesM:t.bodies.map(e=>Array.isArray(e.sizeM)?[...e.sizeM]:null),fractureOptions:t.bodies[0].fracture??null,mechanicsOptions:t.bodies[0].mechanics??null,fractureEnabled:t.fractureEnabled!==!1,multilevelEnabled:t.multilevelEnabled!==!1,maxBodyCapacity:a,bodyTemperaturesK:t.bodies.map(e=>Number(e.temperatureK)||293.15),thermal:h,seededThermal:v,releaseRows:b,pitchByAxisM:t.bodies[0].pitchByAxisM,fluidThermalRows:Array.isArray(t.fluidThermal)?t.fluidThermal:[],stage:null,thermalStage:null,releaseStage:null,couplingStage:null,contactStage:null,fractureStage:null,multilevelStage:null,multilevelCatalog:null,stageKey:null,destroyed:!1,steps:0,releases:0,destroy(){if(!S.destroyed){S.destroyed=!0,globalThis.__ulgSolidRigidLane?.family===S&&(globalThis.__ulgSolidRigidLane.family=null),S.stage?.destroy(),S.thermalStage?.destroy(),S.releaseStage?.destroy(),S.couplingStage?.destroy(),S.contactStage?.destroy(),S.fractureStage?.destroy(),S.multilevelStage?.destroy();for(let e of[d,f,p,m,y])e.destroy()}}};return S}function gc(e,t){if(!Array.isArray(e)||e.length!==3||!Array.isArray(t)||t.length!==3)return null;let n=Math.min(...t.map(Number));if(!(n>0))return null;let r=e.map(e=>.5*Number(e));if(!r.every(e=>Number.isFinite(e)&&e>0))return null;try{return ic({bodyIndex:0,halfExtentsM:r,finePitchM:n,padToMultipleOf4:!0})}catch{return null}}function _c(e,t){if(!e||!t)return null;let n=fc.get(e);return n&&!n.destroyed?n:(fc.set(e,t),pc?.register(e,t.destroy),t)}function vc(e){let t=e?.identityBuffer?fc.get(e.identityBuffer):null;return t&&!t.destroyed?t:null}function yc(e,t,n){let r=vc(e);return r||!t||!e?.identityBuffer||!n?r:_c(e.identityBuffer,hc(n,t))}function bc(e,{device:t,dtSeconds:n,gravity:r,boxM:i,fluid:a=null,encoder:o=null,skipPrepareWrite:s=!1}={}){let c=globalThis.__ulgSolidRigidLane??={steps:0,bodies:0,noFamily:0,families:0};if(!e||e.destroyed||!(n>0))return c.noFamily+=1,!1;let l=globalThis.__ulgDisableSolidLane??``;if(l===`all`)return c.disabled=(c.disabled??0)+1,!1;if(l===`coupling`&&(a&&={...a,particleCount:0}),t!==e.device)throw TypeError(`The rigid lane must run on its family device`);let u=[...r,...i].join(`,`);if(e.stageKey!==u){e.stage?.destroy(),e.thermalStage?.destroy(),e.releaseStage?.destroy(),e.couplingStage?.destroy(),e.contactStage?.destroy(),e.fractureStage?.destroy(),e.multilevelStage?.destroy(),e.couplingStage=null,e.fractureStage=null,e.multilevelStage=null,e.multilevelCatalog=null;let n=Hs({bulkModulusPa:e.mechanicsOptions?.bulkModulusPa,shearModulusPa:e.mechanicsOptions?.shearModulusPa,temperatureK:e.bodyTemperaturesK?.[0],meltTemperatureK:e.thermal?.meltTemperatureK});e.contactLaw=n,e.stage=Gs({device:t,bodyCount:e.bodyCount,memberCount:e.memberCount,frameBuffer:e.frameBuffer,memberBuffer:e.memberBuffer,proxyBuffer:e.proxyBuffer,proxyCount:e.proxyCount,gravity:r,boxM:i,contactLaw:n,latticeBuffer:e.latticeBuffer}),e.thermalStage=null,e.releaseStage=null,e.contactStage=Ds({device:t,memberCount:e.memberCount,bodyCount:e.bodyCount,memberBuffer:e.memberBuffer,memberWorldBuffer:e.stage.memberWorldBuffer,frameBuffer:e.frameBuffer,memberRadiusM:.5*Math.min(...e.pitchByAxisM)});let a=e.thermal;if(a&&(e.thermalStage=Xs({device:t,memberCount:e.memberCount,bodyCount:e.bodyCount,memberBuffer:e.memberBuffer,memberWorldBuffer:e.stage.memberWorldBuffer,thermo:e.seededThermal.thermo,neighbors:e.seededThermal.neighbors,neighborBuffer:e.neighborBuffer,solidBranch:a.solidBranch,liquidBranch:a.liquidBranch,meltTemperatureK:a.meltTemperatureK,solidConductivity:a.solidConductivityWPerMK,liquidConductivity:a.liquidConductivityWPerMK,pitchM:e.pitchByAxisM,memberRadiusM:.5*Math.min(...e.pitchByAxisM),wallTemperaturesK:a.wallTemperaturesK,boxM:i,finiteWallState:re(t,a.wallReservoirAuthority??null)}),e.releaseStage=ec({device:t,memberCount:e.memberCount,releaseRows:e.releaseRows,liquidMaterialId:a.materialId,liquidDensityKgPerM3:a.liquidDensityKgPerM3,liquidEntitiesPerKg:a.liquidEntitiesPerKg??0,releaseEventBuffer:e.thermalStage.releaseEventBuffer,releaseCountBuffer:e.thermalStage.releaseCountBuffer}),e.fluidThermalRows.length&&(e.couplingStage=Ns({device:t,memberCount:e.memberCount,memberBuffer:e.memberBuffer,memberWorldBuffer:e.stage.memberWorldBuffer,fluidTable:Ms(e.fluidThermalRows),solidBranch:a.solidBranch,liquidBranch:a.liquidBranch,meltTemperatureK:a.meltTemperatureK,solidConductivity:a.solidConductivityWPerMK,liquidConductivity:a.liquidConductivityWPerMK,halfPitchM:.5*Math.min(...e.pitchByAxisM)}))),e.fractureEnabled!==!1&&globalThis.__ulgDisableSol5Fracture!==!0){let n=e.fractureOptions??{};e.fractureStage=tc({device:t,memberCount:e.memberCount,proxyCount:e.proxyCount,initialBodyCount:e.bodyCount,maxBodyCapacity:e.maxBodyCapacity,frameBuffer:e.frameBuffer,memberBuffer:e.memberBuffer,memberWorldBuffer:e.stage.memberWorldBuffer,proxyBuffer:e.proxyBuffer,neighborBuffer:e.neighborBuffer,latticeBuffer:e.latticeBuffer,thermoBuffer:e.thermalStage?.thermoBuffer??null,pitchM:e.pitchByAxisM,tensileStrengthPa:Number(n.tensileStrengthPa)>0?Number(n.tensileStrengthPa):1e6,shearStrengthPa:Number(n.shearStrengthPa)>0?Number(n.shearStrengthPa):1e6,fractureEnergyJPerM2:Number(n.fractureEnergyJPerM2)>0?Number(n.fractureEnergyJPerM2):1,solidBranch:a?.solidBranch??{referenceTemperatureK:250,referenceInternalEnergyJPerKg:0,cvJPerKgK:2050,energyMaxJPerKg:0},materialId:a?.materialId??0})}e.multilevelEnabled!==!1&&globalThis.__ulgDisableSol6Multilevel!==!0&&(e.multilevelCatalog=gc(e.bodySizesM?.[0],e.pitchByAxisM),e.multilevelStage=ac({device:t,bodyCount:e.bodyCount,frameBuffer:e.frameBuffer,catalog:e.multilevelCatalog})),e.stageKey=u}let d=o??t.createCommandEncoder({label:`ulg-solid-rigid-lane`}),f=!!(a?.stateBuffer&&a?.thermoBuffer&&a?.mechanicsBuffer&&e.releaseStage),p=!!(f&&e.couplingStage&&a.particleCount>0),m=!!(a?.stateBuffer&&a?.thermoBuffer&&a.particleCount>0),h=!!(e.multilevelStage&&e.multilevelCatalog?.macroCount>0),g=Array.isArray(i)&&i.length===3?i.map(e=>.5*Number(e)):[0,0,0],_=Array.isArray(i)&&i.length===3?Math.max(...i.map(Number)):1,v=a?.fluidDirectoryBuffer&&Number(a?.fluidBaseGridSpacingM)>0?{fluidDirectoryBuffer:a.fluidDirectoryBuffer,fluidBaseGridSpacingM:a.fluidBaseGridSpacingM,fluidChartId:a.fluidChartId??0,fluidMinLevel:a.fluidMinLevel??0,fluidMaxLevel:a.fluidMaxLevel??0,fluidOriginM:a.fluidOriginM??null,fluidCellBias:a.fluidCellBias??0}:{},y=!!v.fluidDirectoryBuffer;s||(e.stage.prepare?.(n),e.thermalStage?.prepare?.(d,n,{releaseEnabled:f}),p&&e.couplingStage.prepare?.(d,n,{particleCount:a.particleCount,exactEnergyBuffer:a.exactEnergyBuffer??null,exactEnergyRowCount:a.exactEnergyRowCount??0,...v}),m&&e.contactStage.prepare?.(n,{particleCount:a.particleCount,...v}),f&&e.releaseStage.prepare?.(a),e.fractureStage?.prepare?.(n),h&&e.multilevelStage.prepareMultilevelProxies({focusWorldM:g,fineRadiusM:.25*_,mediumRadiusM:.65*_}));let b=d.beginComputePass({label:`ulg-solid-rigid-lane`});e.stage.encode(d,n,{pass:b,prepared:!0}),e.thermalStage?.encode(d,n,{releaseEnabled:f,pass:b,prepared:!0}),e.lastReleaseEnabled=f,e.lastCouplingEnabled=p&&e.couplingStage.encode(d,n,{memberThermoBuffer:e.thermalStage.thermoBuffer,fluidStateBuffer:a.stateBuffer,fluidThermoBuffer:a.thermoBuffer,particleCount:a.particleCount,exactEnergyBuffer:a.exactEnergyBuffer??null,exactEnergyRowCount:a.exactEnergyRowCount??0,...v,pass:b,prepared:!0}),e.lastContactEnabled=m&&e.contactStage.encode(d,n,{fluidStateBuffer:a.stateBuffer,fluidThermoBuffer:a.thermoBuffer,particleCount:a.particleCount,...v,pass:b,prepared:!0}),f&&e.releaseStage.encode(d,{...a,pass:b,prepared:!0}),e.fractureStage?.encode(d,n,{pass:b,prepared:!0,skipIfNoLoads:!0}),h&&e.multilevelStage.encodeMultilevelProxies(d,{focusWorldM:g,fineRadiusM:.25*_,mediumRadiusM:.65*_,reflux:!0,pass:b,prepared:!0}),b.end();let x=globalThis.__ulgFingerprintStep;if(Number.isInteger(x)&&e.steps+1===x&&!c.fingerprint){let n=e=>{if(!e)return null;let n=t.createBuffer({size:e.size,usage:9});return d.copyBufferToBuffer(e,0,n,0,e.size),n};c.fingerprint={step:x,particleCount:a?.particleCount??null,state:n(a?.stateBuffer),thermo:n(a?.thermoBuffer),frames:n(e.frameBuffer)}}return o||t.queue.submit([d.finish()]),e.steps+=1,c.steps+=1,c.bodies=e.bodyCount,c.lastFluid=a?.stateBuffer?{state:new WeakRef(a.stateBuffer),thermo:a.thermoBuffer?new WeakRef(a.thermoBuffer):null,particleCount:a.particleCount,step:e.steps}:null,c.readFingerprint??=async()=>{let e=c.fingerprint;if(!e)return null;let t=async e=>{if(!e)return null;await e.mapAsync(1);let t=new Uint32Array(e.getMappedRange().slice(0));e.unmap();let n=2166136261;for(let e of t)for(let t=0;t<4;t++)n^=e>>>8*t&255,n=Math.imul(n,16777619)>>>0;return{bytes:t.byteLength,hash:n.toString(16)}};return e.result||={step:e.step,particleCount:e.particleCount,state:await t(e.state),thermo:await t(e.thermo),frames:await t(e.frames)},e.result},c.readFluidHash??=async()=>{let e=c.lastFluid,t=c.family,n=async e=>{if(!e||!t||t.destroyed)return null;let n=t.device.createBuffer({size:e.size,usage:9}),r=t.device.createCommandEncoder();r.copyBufferToBuffer(e,0,n,0,e.size),t.device.queue.submit([r.finish()]),await n.mapAsync(1);let i=new Uint32Array(n.getMappedRange().slice(0));n.unmap(),n.destroy();let a=2166136261;for(let e of i)for(let t=0;t<4;t++)a^=e>>>8*t&255,a=Math.imul(a,16777619)>>>0;return{bytes:e.size,hash:a.toString(16)}};if(!e)return null;try{return{step:e.step,particleCount:e.particleCount,state:await n(e.state.deref()),thermo:await n(e.thermo?.deref())}}catch(t){return{step:e.step,error:String(t?.message||t)}}},c.readFrames??=async()=>{let e=c.family;if(!e||e.destroyed)return null;let t=e.device.createBuffer({size:e.frameBuffer.size,usage:9}),n=e.device.createCommandEncoder();n.copyBufferToBuffer(e.frameBuffer,0,t,0,e.frameBuffer.size),e.device.queue.submit([n.finish()]),await t.mapAsync(1);let r=Array.from(new Float32Array(t.getMappedRange().slice(0)));t.unmap(),t.destroy();let i=e.device.createBuffer({size:e.memberBuffer.size,usage:9}),a=e.device.createCommandEncoder();a.copyBufferToBuffer(e.memberBuffer,0,i,0,e.memberBuffer.size),e.device.queue.submit([a.finish()]),await i.mapAsync(1);let o=new Float32Array(i.getMappedRange().slice(0));i.unmap(),i.destroy();let s=0,l=0;for(let t=0;t<e.memberCount;t++)o[t*8+3]>0&&(s++,l+=o[t*8+3]);return{steps:e.steps,frames:r,alive:s,aliveMass:l,memberCount:e.memberCount,thermal:e.thermal?{solidK:e.thermal.solidConductivityWPerMK,liquidK:e.thermal.liquidConductivityWPerMK,walls:e.thermal.wallTemperaturesK}:null,releaseEnabled:e.lastReleaseEnabled??null,couplingEnabled:e.lastCouplingEnabled??null,contactEnabled:e.lastContactEnabled??null,fluidThermalRows:e.fluidThermalRows.length}},c.family=e,c.canonicalSsFluidDirectoryActive=y,globalThis.__ulgA5SolidStatus=Object.freeze({active:!0,rigidBodyCount:e.bodyCount,memberCount:e.memberCount,steps:e.steps,canonicalSsFluidDirectoryActive:y,sol4DeformableSurfaceCount:globalThis.__ulgA5SolidStatus?.sol4DeformableSurfaceCount??0,sol4Steps:globalThis.__ulgA5SolidStatus?.sol4Steps??0,sol5FractureActive:!!e.fractureStage,sol6MultilevelActive:!!e.multilevelStage,sol6MultilevelProxiesActive:h,sol6MacroCount:e.multilevelCatalog?.macroCount??0}),!0}const xc=new WeakMap;function Sc(e,t){if(t?.schema!==`peercompute.ulg.schroeder-deformable-solid-surface.v1`||!Array.isArray(t.surfaces)||!t.surfaces.length)throw TypeError(`Deformable solid surfaces require the schroeder-deformable-solid-surface declaration`);let n=t.surfaces.map(t=>({bodyId:t.bodyId,domainId:Number.isFinite(Number(t.domainId))?Number(t.domainId):null,material:t.material,particleRowOffset:Math.max(0,Math.trunc(Number(t.particleRowOffset)||0)),stage:lc({device:e,mesh:t.mesh,particleRowOffset:t.particleRowOffset??0})})),r={schema:oc,device:e,entries:n,steps:0,destroyed:!1,destroy(){if(!r.destroyed){r.destroyed=!0,globalThis.__ulgSolidDeformableLane?.family===r&&(globalThis.__ulgSolidDeformableLane.family=null);for(let e of n)e.stage.destroy()}}};return r}function Cc(e,t){if(!e||!t)return null;let n=xc.get(e);return n&&!n.destroyed?n:(xc.set(e,t),pc?.register(e,t.destroy),t)}function wc(e){let t=e?.identityBuffer?xc.get(e.identityBuffer):null;return t&&!t.destroyed?t:null}function Tc(e,t,n){let r=wc(e);return r||!t||!e?.identityBuffer||!n?r:Cc(e.identityBuffer,Sc(n,t))}function Ec(e,{device:t,stateBuffer:n,mechanicsBuffer:r,encoder:i=null}={}){if(!e||e.destroyed||!n||!r)return!1;if(t!==e.device)throw TypeError(`The deformable solid surface lane must run on its family device`);let a=i??t.createCommandEncoder({label:`ulg-sol4-deformable-surface-lane`}),o=a.beginComputePass({label:`ulg-sol4-deformable-surface-advect`});for(let t of e.entries)t.stage.encode(a,{stateBuffer:n,mechanicsBuffer:r,pass:o});o.end(),i||t.queue.submit([a.finish()]),e.steps+=1;let s=globalThis.__ulgSolidDeformableLane??={steps:0,surfaces:0,family:null};return s.steps+=1,s.surfaces=e.entries.length,s.family=e,globalThis.__ulgA5SolidStatus=Object.freeze({...globalThis.__ulgA5SolidStatus??{},active:!0,sol4DeformableSurfaceCount:e.entries.length,sol4Steps:e.steps}),!0}const Dc=n.length,Oc=i.length,kc=p.length,Ac=o.length,jc=`peercompute.ulg.algorithm-material-particle-initialization-rows.v0`,Mc=`peercompute.ulg.algorithm-material-particle-initialization-row.v0`,Nc=`peercompute.ulg.algorithm-material-mls-mpm-mechanics-rows.v0`,Pc=`peercompute.ulg.algorithm-material-mls-mpm-mechanics-row.v0`,Fc=`peercompute.ulg.algorithm-material-contact-rows.v0`,Ic=`peercompute.ulg.algorithm-material-contact-row.v0`;function Y(e,t=0){let n=Number(e);if(Number.isFinite(n))return n;let r=Number(t);return Number.isFinite(r)?r:0}function Lc(e,t){let n=Y(e,0),r=Y(t,0);return!(n>0)||!(r>0)?0:n*Math.cbrt(3*r/(4*Math.PI))}function Rc(e,t){return e?.roles?.[t]||null}function zc(e,t){return e?.roles?.[t]||null}function Bc({initialParticleSpacing:e=null,dropMaterial:t=null,baseMaterial:n=null,dropTemperatureK:r=null,baseTemperatureK:i=null}={}){let a=e||{},o=a.materialPropertyBankWarmInputs||null,s=a.materialPropertyCrystalStructureWarmInputs||null,c=[{role:`drop`,requestedMaterial:t,temperatureK:r},{role:`base`,requestedMaterial:n,temperatureK:i}],l=[];for(let e of c){let t=a[e.role];if(!t)continue;let n=Rc(o,e.role),r=zc(s,e.role),i=r?.unitCell||{},c=Y(i.packingFraction,0),u=Lc(t.spacingM,c);l.push({schema:Mc,status:`algorithm-derived-particle-initialization-row-ready`,role:e.role,requestedMaterial:e.requestedMaterial,material:n?.material??e.requestedMaterial??null,materialId:Y(n?.atomicNumber,0),temperatureK:Y(n?.temperatureK,e.temperatureK),pressurePa:Y(n?.pressurePa??t.pressurePa,0),densityKgPerM3:Y(t.densityKgPerM3,0),particlesPerEdge:Y(t.particlesPerEdge,0),spacingM:Y(t.spacingM,0),restVolumeM3:Y(t.restVolumeM3,0),mechanicsRestVolumeM3:Y(t.mechanicsRestVolumeM3,t.continuumCellVolumeM3),volumeEquivalentParticleRadiusM:Y(t.volumeEquivalentParticleRadiusM,0),pressureAdjustedParticleRadiusM:Y(t.pressureAdjustedParticleRadiusM,0),targetSmoothingLengthM:Y(t.targetSmoothingLengthM,0),globalSmoothingLengthM:Y(t.globalSmoothingLengthM,0),targetNeighborCount:Y(t.targetNeighborCount??a.targetNeighborCount,0),estimatedNeighborCount:Y(t.estimatedNeighborCount,0),crystalStructureKey:r?.structureKey??null,crystalStructureStatus:r?.status??null,crystalPackingFraction:c,crystalCoordinationNumber:Y(i.coordinationNumber,0),crystalAtomsPerConventionalCell:Y(i.atomsPerConventionalCell,0),crystalPackingParticleRadiusM:u,particleRadiusPolicy:r?`global-particle-volume-authoritative-crystal-packing-diagnostic`:`global-particle-volume-authoritative`,appliedParticleRadiusM:Y(t.volumeEquivalentParticleRadiusM,0),strictSourceOfTruth:!1,provenance:{source:`algorithm-derived-material-row`,materialBankGeneratorFingerprint:o?.generatorFingerprint??null,crystalBankGeneratorFingerprint:s?.generatorFingerprint??null,materialWarmInputStatus:n?.status??null,crystalWarmInputStatus:r?.status??null}})}return{schema:jc,status:l.length>0?`algorithm-derived-particle-initialization-rows-ready`:`algorithm-derived-particle-initialization-rows-empty`,sourceSchema:a.schema??null,rowCount:l.length,rows:l,strictSourceOfTruth:!1,derivationAuthority:`fundamental-closures-with-versioned-warm-inputs`,cacheKeyParts:{sourceSchema:a.schema??null,targetNeighborCount:Y(a.targetNeighborCount,0),materialBankGeneratorFingerprint:o?.generatorFingerprint??null,crystalBankGeneratorFingerprint:s?.generatorFingerprint??null,roles:l.map(e=>({role:e.role,material:e.material,temperatureK:e.temperatureK,pressurePa:e.pressurePa,crystalStructureKey:e.crystalStructureKey}))}}}function Vc(e,t=null){let n=Array.isArray(e)?e:Array.isArray(e?.bodies)?e.bodies:Array.isArray(t?.bodies)?t.bodies:[],r=new Set,i=new Set;return n.map((e,t)=>{let n=String(e?.id??e?.bodyId??``).trim();if(!n)throw TypeError(`initial body at index ${t} has no stable id`);if(r.has(n))throw Error(`initial body id '${n}' is duplicated`);r.add(n);let a=Math.round(Y(e?.domainId,0));if(!(a>0))throw RangeError(`initial body '${n}' has no positive domain id`);if(i.has(a))throw Error(`initial body domain id '${a}' is duplicated`);return i.add(a),{...e,id:n,domainId:a,bodyOrder:t}})}function Hc(e,t){if(e instanceof Map)return e;let n=e??t?.byBodyId??t?.bodies??null;return n instanceof Map?n:Array.isArray(n)?new Map(n.map(e=>[String(e?.bodyId??e?.id??``).trim(),e])):n&&typeof n==`object`?new Map(Object.entries(n)):new Map}function Uc(e,t){let n=e?.byBodyId;if(n instanceof Map&&n.has(t.id))return n.get(t.id);if(n&&typeof n==`object`&&n[t.id])return n[t.id];if(Array.isArray(e?.bodies)){let n=e.bodies.find(e=>String(e?.bodyId??e?.id??``).trim()===t.id);if(n)return n.warmInput??n}let r=e?.roles;return r&&typeof r==`object`?r[t.id]??r[`body:${t.id}`]??(t.legacyRole?r[t.legacyRole]:null)??null:null}function Wc(e,t,n){return n?.materialPropertyBankWarmInput??Uc(e,t)??null}function Gc(e,t,n){return n?.materialPropertyCrystalStructureWarmInput??Uc(e,t)??null}function Kc(e){return e.legacyRole||e.id}function qc({initialBodies:e=null,bodyPlans:t=null,initialParticleSpacing:n=null}={}){let r=n||{},i=Vc(e,r),a=Hc(t,r),o=r.materialPropertyBankWarmInputs||null,s=r.materialPropertyCrystalStructureWarmInputs||null,c=i.map(e=>{let t=a.get(e.id);if(!t)throw Error(`initial body '${e.id}' has no particle plan`);let n=String(t.bodyId??t.id??e.id).trim();if(n!==e.id)throw Error(`particle plan '${n}' does not match initial body '${e.id}'`);let i=Wc(o,e,t),c=Gc(s,e,t),l=c?.unitCell||{},u=Y(l.packingFraction,0),d=Y(t.representativeCellPitchM??t.spacingM,0),f=Array.isArray(t.particlesPerEdge)?t.particlesPerEdge.map(e=>Math.max(0,Math.round(Y(e,0)))):[],p=Array.isArray(t.spacingByAxisM)?t.spacingByAxisM.map(e=>Y(e,0)):[],m=Y(t.volumeEquivalentParticleRadiusM??t.visualParticleRadiusM,0),h=Y(t.targetSmoothingLengthM??r.smoothingLengthM,0);return{schema:Mc,status:`algorithm-derived-particle-initialization-row-ready`,role:Kc(e),bodyId:e.id,domainId:e.domainId,bodyOrder:e.bodyOrder,requestedMaterial:e.material??t.material??null,material:i?.material??t.material??e.material??null,materialId:Y(i?.atomicNumber,0),phase:t.phase??null,temperatureK:Y(i?.temperatureK,t.temperatureK??e.temperatureK),pressurePa:Y(i?.pressurePa,t.pressurePa),densityKgPerM3:Y(t.densityKgPerM3,0),particlesPerEdge:f,particlesPerAxis:f,particleCount:Y(t.particleCount,f.length===3?f[0]*f[1]*f[2]:0),spacingM:d,spacingByAxisM:p,restVolumeM3:Y(t.restVolumeM3??t.visualRestVolumeM3,0),mechanicsRestVolumeM3:Y(t.mechanicsRestVolumeM3,t.continuumCellVolumeM3),volumeEquivalentParticleRadiusM:m,pressureAdjustedParticleRadiusM:Y(t.pressureAdjustedParticleRadiusM,m),targetSmoothingLengthM:h,globalSmoothingLengthM:Y(r.smoothingLengthM,h),targetNeighborCount:Y(t.targetNeighborCount??r.targetNeighborCount??i?.targetNeighborCount,0),estimatedNeighborCount:Y(t.estimatedNeighborCount,0),crystalStructureKey:c?.structureKey??null,crystalStructureStatus:c?.status??null,crystalPackingFraction:u,crystalCoordinationNumber:Y(l.coordinationNumber,0),crystalAtomsPerConventionalCell:Y(l.atomsPerConventionalCell,0),crystalPackingParticleRadiusM:Lc(d,u),particleRadiusPolicy:c?`global-particle-volume-authoritative-crystal-packing-diagnostic`:`global-particle-volume-authoritative`,appliedParticleRadiusM:m,strictSourceOfTruth:!1,provenance:{source:`algorithm-derived-initial-body-material-row`,materialBankGeneratorFingerprint:o?.generatorFingerprint??null,crystalBankGeneratorFingerprint:s?.generatorFingerprint??null,materialWarmInputStatus:i?.status??null,crystalWarmInputStatus:c?.status??null}}});return{schema:jc,status:c.length>0?`algorithm-derived-particle-initialization-rows-ready`:`algorithm-derived-particle-initialization-rows-empty`,sourceSchema:r.schema??null,rowCount:c.length,rows:c,identityMode:`initial-bodies`,strictSourceOfTruth:!1,derivationAuthority:`fundamental-closures-with-versioned-warm-inputs`,cacheKeyParts:{sourceSchema:r.schema??null,targetNeighborCount:Y(r.targetNeighborCount,0),materialBankGeneratorFingerprint:o?.generatorFingerprint??null,crystalBankGeneratorFingerprint:s?.generatorFingerprint??null,bodies:c.map(e=>({bodyId:e.bodyId,domainId:e.domainId,bodyOrder:e.bodyOrder,role:e.role,material:e.material,temperatureK:e.temperatureK,pressurePa:e.pressurePa,particlesPerAxis:[...e.particlesPerAxis],spacingByAxisM:[...e.spacingByAxisM],crystalStructureKey:e.crystalStructureKey}))}}}function Jc(e){let t=new Map;for(let n of e?.rows||[])n?.role&&t.set(n.role,n);return t}function Yc(e){let t=new Map;for(let n of e?.rows||[])n?.bodyId!=null&&t.set(String(n.bodyId),n);return t}function Xc({role:e,material:t,phase:n,initializationRow:r}){return{role:e,material:t,phase:n,initializationRow:r,particleCount:0,solidParticleCount:0,restVolumeM3Sum:0,effectiveBulkModulusPaSum:0,shearModulusPaSum:0,lameLambdaPaSum:0,soundSpeedMPerSSum:0,dynamicViscosityPaSSum:0,surfaceTensionNPerMSum:0,maxHydrostaticPressurePa:0}}function Zc({role:e,bodyId:t,domainId:n,bodyOrder:r,material:i,phase:a,initializationRow:o}){return{...Xc({role:e,material:i,phase:a,initializationRow:o}),bodyId:t,domainId:n,bodyOrder:r}}function Qc(e,{particle:t,meta:n,mechanics:r,offset:i}){e.particleCount+=1,e.solidParticleCount+=+(Y(r?.[i+20],+!!n.solid)>.5),e.restVolumeM3Sum+=Y(r?.[i+19],0),e.effectiveBulkModulusPaSum+=Y(r?.[i+22],n.effectiveBulkModulusPa),e.shearModulusPaSum+=Y(r?.[i+23],n.shearModulusPa),e.lameLambdaPaSum+=Y(r?.[i+24],n.lameLambdaPa),e.soundSpeedMPerSSum+=Y(r?.[i+25],n.soundSpeedMPerS),e.dynamicViscosityPaSSum+=Y(r?.[i+29],n.dynamicViscosityPaS),e.surfaceTensionNPerMSum+=Y(r?.[i+30],n.surfaceTensionNPerM),e.maxHydrostaticPressurePa=Math.max(e.maxHydrostaticPressurePa,Y(r?.[i+28],n.hydrostaticPressurePa))}function $c(e){let t=Math.max(1,e.particleCount),n=e.initializationRow;return{schema:Pc,status:`algorithm-derived-mls-mpm-mechanics-row-ready`,role:e.role,bodyId:e.bodyId,domainId:e.domainId,bodyOrder:e.bodyOrder,material:e.material,phase:e.phase,particleCount:e.particleCount,solidParticleCount:e.solidParticleCount,restVolumeM3Mean:e.restVolumeM3Sum/t,effectiveBulkModulusPaMean:e.effectiveBulkModulusPaSum/t,shearModulusPaMean:e.shearModulusPaSum/t,lameLambdaPaMean:e.lameLambdaPaSum/t,soundSpeedMPerSMean:e.soundSpeedMPerSSum/t,dynamicViscosityPaSMean:e.dynamicViscosityPaSSum/t,surfaceTensionNPerMMean:e.surfaceTensionNPerMSum/t,maxHydrostaticPressurePa:e.maxHydrostaticPressurePa,crystalStructureKey:n?.crystalStructureKey??null,crystalPackingFraction:Y(n?.crystalPackingFraction,0),initializationSpacingM:Y(n?.spacingM,0),initializationSpacingByAxisM:Array.isArray(n?.spacingByAxisM)?[...n.spacingByAxisM]:[],initializationAppliedParticleRadiusM:Y(n?.appliedParticleRadiusM,0),initializationTargetSmoothingLengthM:Y(n?.targetSmoothingLengthM,0),particleInitializationRowStatus:n?.status??null,particleRadiusPolicy:n?.particleRadiusPolicy??null,strictSourceOfTruth:!1,provenance:{source:`algorithm-derived-initial-body-mls-mpm-mechanics-row`,particleInitializationRowSchema:n?.schema??null}}}function el({particles:e=[],metadata:t=[],mechanics:n=null,mechanicsStrideFloats:r=32,particleInitializationRows:i=null}={}){let a=Yc(i),o=new Map,s=Array.isArray(e)?e.length:0;for(let i=0;i<s;i+=1){let s=e[i]||{},c=t[i]||{};if(s.spareProductSlot===!0||c.spareProductSlot===!0||s.spareSplitSlot===!0||c.spareSplitSlot===!0||s.phaseCompanionSlot===!0||c.phaseCompanionSlot===!0)continue;let l=s.initialBodyId??c.initialBodyId??null,u=l==null?null:String(l),d=u==null?null:a.get(u)||null,f=Math.max(0,Math.round(Y(s.initialBodyDomainId??s.renderDomainId??c.initialBodyDomainId??c.renderDomainId??d?.domainId,0)));if(d&&f>0&&f!==d.domainId)throw Error(`initial body '${u}' maps to domain ${f}, expected ${d.domainId}`);let p=d?.role??u??s.role??c.role??`unassigned`,m=c.material||s.material||`unknown`,h=c.phase||s.phase||`unknown`,g=`${u==null?`unassigned:${p}`:`body:${u}`}|${m}|${h}`,_=o.get(g);if(!_)_=Zc({role:p,bodyId:u,domainId:d?.domainId??f,bodyOrder:d?.bodyOrder??2**53-1,material:m,phase:h,initializationRow:d}),o.set(g,_);else if(u!=null&&f>0&&_.domainId!==f)throw Error(`initial body '${u}' maps to multiple domain ids`);Qc(_,{particle:s,meta:c,mechanics:n,offset:i*r})}let c=[...o.values()].sort((e,t)=>e.bodyOrder-t.bodyOrder||String(e.bodyId??e.role).localeCompare(String(t.bodyId??t.role))||String(e.material).localeCompare(String(t.material))||String(e.phase).localeCompare(String(t.phase))).map($c);return{schema:Nc,status:c.length>0?`algorithm-derived-mls-mpm-mechanics-rows-ready`:`algorithm-derived-mls-mpm-mechanics-rows-empty`,rowCount:c.length,rows:c,particleCount:s,identityMode:`initial-bodies`,strictSourceOfTruth:!1,derivationAuthority:`packed-mls-mpm-mechanics-buffer-with-particle-initialization-rows`}}function tl({particles:e=[],metadata:t=[],mechanics:n=null,mechanicsStrideFloats:r=32,particleInitializationRows:i=null}={}){if(i?.identityMode===`initial-bodies`||(i?.rows||[]).some(e=>e?.bodyId!=null))return el({particles:e,metadata:t,mechanics:n,mechanicsStrideFloats:r,particleInitializationRows:i});let a=Jc(i),o=new Map,s=Array.isArray(e)?e.length:0;for(let i=0;i<s;i+=1){let s=e[i]||{},c=t[i]||{};if(s.spareProductSlot===!0||c.spareProductSlot===!0||s.spareSplitSlot===!0||c.spareSplitSlot===!0||s.phaseCompanionSlot===!0||c.phaseCompanionSlot===!0)continue;let l=s.role||c.role||(s.material===`h2o`?`base`:`drop`),u=c.material||s.material||`unknown`,d=c.phase||s.phase||`unknown`,f=`${l}|${u}|${d}`,p=o.get(f);p||(p=Xc({role:l,material:u,phase:d,initializationRow:a.get(l)||null}),o.set(f,p));let m=i*r;p.particleCount+=1,p.solidParticleCount+=+(Y(n?.[m+20],+!!c.solid)>.5),p.restVolumeM3Sum+=Y(n?.[m+19],0),p.effectiveBulkModulusPaSum+=Y(n?.[m+22],c.effectiveBulkModulusPa),p.shearModulusPaSum+=Y(n?.[m+23],c.shearModulusPa),p.lameLambdaPaSum+=Y(n?.[m+24],c.lameLambdaPa),p.soundSpeedMPerSSum+=Y(n?.[m+25],c.soundSpeedMPerS),p.dynamicViscosityPaSSum+=Y(n?.[m+29],c.dynamicViscosityPaS),p.surfaceTensionNPerMSum+=Y(n?.[m+30],c.surfaceTensionNPerM),p.maxHydrostaticPressurePa=Math.max(p.maxHydrostaticPressurePa,Y(n?.[m+28],c.hydrostaticPressurePa))}let c=[...o.values()].sort((e,t)=>String(e.role).localeCompare(String(t.role))||String(e.material).localeCompare(String(t.material))).map(e=>{let t=Math.max(1,e.particleCount),n=e.initializationRow;return{schema:Pc,status:`algorithm-derived-mls-mpm-mechanics-row-ready`,role:e.role,material:e.material,phase:e.phase,particleCount:e.particleCount,solidParticleCount:e.solidParticleCount,restVolumeM3Mean:e.restVolumeM3Sum/t,effectiveBulkModulusPaMean:e.effectiveBulkModulusPaSum/t,shearModulusPaMean:e.shearModulusPaSum/t,lameLambdaPaMean:e.lameLambdaPaSum/t,soundSpeedMPerSMean:e.soundSpeedMPerSSum/t,dynamicViscosityPaSMean:e.dynamicViscosityPaSSum/t,surfaceTensionNPerMMean:e.surfaceTensionNPerMSum/t,maxHydrostaticPressurePa:e.maxHydrostaticPressurePa,crystalStructureKey:n?.crystalStructureKey??null,crystalPackingFraction:Y(n?.crystalPackingFraction,0),initializationSpacingM:Y(n?.spacingM,0),initializationAppliedParticleRadiusM:Y(n?.appliedParticleRadiusM,0),initializationTargetSmoothingLengthM:Y(n?.targetSmoothingLengthM,0),particleInitializationRowStatus:n?.status??null,particleRadiusPolicy:n?.particleRadiusPolicy??null,strictSourceOfTruth:!1,provenance:{source:`algorithm-derived-mls-mpm-mechanics-row`,particleInitializationRowSchema:n?.schema??null}}});return{schema:Nc,status:c.length>0?`algorithm-derived-mls-mpm-mechanics-rows-ready`:`algorithm-derived-mls-mpm-mechanics-rows-empty`,rowCount:c.length,rows:c,particleCount:s,strictSourceOfTruth:!1,derivationAuthority:`packed-mls-mpm-mechanics-buffer-with-particle-initialization-rows`}}function nl(e){let t=e.map(e=>Y(e,0)).filter(e=>e>0);return t.length>0?Math.min(...t):0}function rl(e){let t=e.filter(e=>e.role===`drop`),n=e.filter(e=>e.role===`base`),r=[];for(let e of t)for(let t of n)r.push([e,t]);return r}function il(e){let t=new Map;for(let n of e){if(n?.bodyId==null)continue;let e=String(n.bodyId),r=t.get(e);if(!r)r={bodyId:e,domainId:Math.max(0,Math.round(Y(n.domainId,0))),bodyOrder:Y(n.bodyOrder,2**53-1),rows:[]},t.set(e,r);else if(Y(n.domainId,r.domainId)>0&&r.domainId!==Math.round(Y(n.domainId,0)))throw Error(`initial body '${e}' has inconsistent mechanics-row domain ids`);r.rows.push(n)}return[...t.values()].sort((e,t)=>e.bodyOrder-t.bodyOrder||e.bodyId.localeCompare(t.bodyId))}function al({mlsMpmMechanicsRows:e=null}={}){let t=il(Array.isArray(e?.rows)?e.rows:[]),n=[];for(let r=0;r<t.length;r+=1){let i=t[r];for(let a=r+1;a<t.length;a+=1){let r=t[a];for(let t of i.rows)for(let a of r.rows){let o=Y(t.effectiveBulkModulusPaMean,0)+4/3*Y(t.shearModulusPaMean,0),s=Y(a.effectiveBulkModulusPaMean,0)+4/3*Y(a.shearModulusPaMean,0),c=Math.max(Y(t.initializationTargetSmoothingLengthM,0),Y(a.initializationTargetSmoothingLengthM,0),Y(t.initializationAppliedParticleRadiusM,0)+Y(a.initializationAppliedParticleRadiusM,0));n.push({schema:Ic,status:`algorithm-derived-contact-row-ready`,pairKey:`${i.bodyId}:${t.material}:${t.phase}|${r.bodyId}:${a.material}:${a.phase}`,roles:[t.role,a.role],bodyIds:[i.bodyId,r.bodyId],domainIds:[i.domainId,r.domainId],bodyOrders:[i.bodyOrder,r.bodyOrder],materials:[t.material,a.material],phases:[t.phase,a.phase],normalStiffnessPa:nl([o,s]),dampingViscosityPaS:Math.max(Y(t.dynamicViscosityPaSMean,0),Y(a.dynamicViscosityPaSMean,0)),supportRadiusM:c,softerMaterial:o>0&&s>0&&o<=s?t.material:a.material,softerBodyId:o>0&&s>0&&o<=s?i.bodyId:r.bodyId,crystalStructureKeys:[t.crystalStructureKey,a.crystalStructureKey],impulsePolicy:`bounded-by-softer-constituent-and-initial-support-radius`,strictSourceOfTruth:!1,forceMutationAuthority:`not-authoritative-contact-policy-row`,provenance:{source:`algorithm-derived-initial-body-contact-row`,mechanicsRowsSchema:e?.schema??null}})}}}return{schema:Fc,status:n.length>0?`algorithm-derived-contact-rows-ready`:`algorithm-derived-contact-rows-empty`,rowCount:n.length,rows:n,bodyCount:t.length,bodyPairCount:t.length*(t.length-1)/2,identityMode:`initial-bodies`,strictSourceOfTruth:!1,derivationAuthority:`mls-mpm-mechanics-rows-contact-policy-view`}}function ol({mlsMpmMechanicsRows:e=null}={}){let t=Array.isArray(e?.rows)?e.rows:[];if(e?.identityMode===`initial-bodies`||t.some(e=>e?.bodyId!=null))return al({mlsMpmMechanicsRows:e});let n=rl(t).map(([t,n])=>{let r=Y(t.effectiveBulkModulusPaMean,0)+4/3*Y(t.shearModulusPaMean,0),i=Y(n.effectiveBulkModulusPaMean,0)+4/3*Y(n.shearModulusPaMean,0),a=Math.max(Y(t.initializationTargetSmoothingLengthM,0),Y(n.initializationTargetSmoothingLengthM,0),Y(t.initializationAppliedParticleRadiusM,0)+Y(n.initializationAppliedParticleRadiusM,0));return{schema:Ic,status:`algorithm-derived-contact-row-ready`,pairKey:`${t.role}:${t.material}|${n.role}:${n.material}`,roles:[t.role,n.role],materials:[t.material,n.material],phases:[t.phase,n.phase],normalStiffnessPa:nl([r,i]),dampingViscosityPaS:Math.max(Y(t.dynamicViscosityPaSMean,0),Y(n.dynamicViscosityPaSMean,0)),supportRadiusM:a,softerMaterial:r>0&&i>0&&r<=i?t.material:n.material,crystalStructureKeys:[t.crystalStructureKey,n.crystalStructureKey],impulsePolicy:`bounded-by-softer-constituent-and-initial-support-radius`,strictSourceOfTruth:!1,forceMutationAuthority:`not-authoritative-contact-policy-row`,provenance:{source:`algorithm-derived-contact-row`,mechanicsRowsSchema:e?.schema??null}}});return{schema:Fc,status:n.length>0?`algorithm-derived-contact-rows-ready`:`algorithm-derived-contact-rows-empty`,rowCount:n.length,rows:n,strictSourceOfTruth:!1,derivationAuthority:`mls-mpm-mechanics-rows-contact-policy-view`}}function sl({particleInitializationRows:e=null,mlsMpmMechanicsRows:t=null,contactRows:n=null}={}){let r=Array.isArray(t?.rows)?t.rows:[],i=new Map,a=new Map;for(let e of n?.rows||[]){for(let t of e.roles||[])i.set(t,Math.max(Y(i.get(t),0),Y(e.supportRadiusM,0)));for(let t of e.bodyIds||[])a.set(t,Math.max(Y(a.get(t),0),Y(e.supportRadiusM,0)))}let o=(e?.rows||[]).map(e=>{let o=e.bodyId==null?r.find(t=>t.role===e.role)||null:r.find(t=>t.bodyId===e.bodyId)||null,s=e.bodyId==null?i.get(e.role):a.get(e.bodyId),c=Math.max(Y(e.targetSmoothingLengthM,0),Y(o?.initializationTargetSmoothingLengthM,0),Y(s,0)),l=c>0?c/2:Y(e.spacingM,0);return{schema:`peercompute.ulg.algorithm-material-surface-extraction-row.v0`,status:`algorithm-derived-surface-extraction-row-ready`,role:e.role,...e.bodyId==null?{}:{bodyId:e.bodyId,domainId:e.domainId,bodyOrder:e.bodyOrder},material:e.material,materialId:Y(e.materialId,0),phase:o?.phase??null,isovalue:.5,isovaluePolicy:`density-kernel-half-occupancy`,smoothingRadiusM:c,voxelSizeM:l,normalScaleM:c,supportRadiusM:Y(s,c),particleRadiusM:Y(e.appliedParticleRadiusM,0),crystalStructureKey:e.crystalStructureKey??null,crystalPackingFraction:Y(e.crystalPackingFraction,0),drawPolicy:`material-phase-surface-row`,strictSourceOfTruth:!1,rendererAuthority:`not-renderer-authoritative-surface-policy-row`,provenance:{source:`algorithm-derived-surface-extraction-row`,particleInitializationRowSchema:e.schema??null,mechanicsRowsSchema:t?.schema??null,contactRowsSchema:n?.schema??null}}});return{schema:`peercompute.ulg.algorithm-material-surface-extraction-rows.v0`,status:o.length>0?`algorithm-derived-surface-extraction-rows-ready`:`algorithm-derived-surface-extraction-rows-empty`,rowCount:o.length,rows:o,strictSourceOfTruth:!1,derivationAuthority:`particle-initialization-mechanics-contact-surface-policy-view`}}const cl=new WeakMap,ll=new WeakMap,ul=new WeakSet,dl=[`id`,`material`,`materialId`,`phaseId`,`renderDomainId`,`molarMassBits`,`initialPhaseReferenceMatchesMass`,`spareProductSlot`,`spareSplitSlot`,`phaseCompanionSlot`,`phaseCarrierPrimaryIndex`,`phaseCarrierCompanionIndex`,`phaseCarrierLineageIndex`,`phaseCarrierLane`,`phaseCarrierTargetPhaseId`],fl=[`particleCount`,`step`,`time`,`topologyEpoch`,`identityRevision`,`stateStrideBytes`,`thermoStrideBytes`,`identityStrideBytes`,`positionEpoch`,`storageGeneration`,`physicsTick`,`physicsSubstep`,`chartEpoch`,`levelEpoch`,`supportEpoch`,`dimension`,`status`];function pl(e){if(!Object.hasOwn(e,`exactMassInitialization`))return null;let t=e.exactMassInitialization;if(!t||t.schema!==`peercompute.ulg.sph-exact-mass-initialization.v1`||Object.keys(t).some(e=>![`schema`,`wordCount`,`quantumExponent`,`reference`,`massWords`,`initialQuantities`,`energyLedger`].includes(e))||!Object.hasOwn(t,`wordCount`)||!Object.hasOwn(t,`quantumExponent`)||Object.hasOwn(t,`initialQuantities`)&&typeof t.initialQuantities!=`boolean`||Object.hasOwn(t,`energyLedger`)&&typeof t.energyLedger!=`boolean`||t.energyLedger===!0&&t.initialQuantities===!0||typeof t.reference!=`string`||!t.reference.trim())throw TypeError(`Explicit exact mass cold initialization declaration required`);return{format:T(t),reference:t.reference,initialQuantities:t.initialQuantities??!1,energyLedger:t.energyLedger===!0,...Object.hasOwn(t,`massWords`)?{massWords:t.massWords}:{}}}function ml(e){return new Uint8Array(e.buffer,e.byteOffset,e.byteLength)}function hl(e,t){return!ArrayBuffer.isView(e)||e.byteLength!==t.length?!1:ml(e).every((e,n)=>e===t[n])}function gl(e,t){if(t==null)return null;let n=t.format;if(C(n),t.initialQuantities!==void 0&&typeof t.initialQuantities!=`boolean`)throw TypeError(`Cold initial quantities declaration must be boolean`);if(t.energyLedger!==void 0&&typeof t.energyLedger!=`boolean`)throw TypeError(`Cold energy ledger declaration must be boolean`);if(t.energyLedger===!0&&t.initialQuantities===!0)throw TypeError(`The integer energy ledger carries no rational initial quantities`);if(typeof t.reference!=`string`||!t.reference.trim()||!Array.isArray(e?.particles)||!e.particles.length||(e.step??0)!==0||(e.time??0)!==0||e.cpuStateStale===!0||e.cpuThermoStale===!0||e.cpuIdentityStale===!0)throw TypeError(`Exact particle mass requires explicit cold initial conditions and a reference`);let r=[],i=[],a=t.massWords;if(a!==void 0&&(!Array.isArray(a)||a.length!==e.particles.length*n.wordCount||Array.from(a).some(e=>!Number.isInteger(e)||e<0||e>4294967295)))throw TypeError(`Cold exact mass requires one complete explicit unsigned word array`);let o=a===void 0?null:Uint32Array.from(a);for(let t=0;t<e.particles.length;t++){let a=Object.getOwnPropertyDescriptor(e.particles,String(t)),s=a&&Object.hasOwn(a,`value`)&&a.value&&Object.getOwnPropertyDescriptor(a.value,`massKg`);if(!s||!Object.hasOwn(s,`value`))throw TypeError(`Exact particle mass requires an explicit own-data mass for every row`);let c=E(o?o.slice(t*n.wordCount,(t+1)*n.wordCount):S(s.value,n),n);if(c.error||c.bits!==0&&!(c.bits&2139095040))throw RangeError(`Exact particle mass is outside the normal-f32 carrier projection domain`);let l=new Uint32Array(new Float32Array([s.value]).buffer)[0];if(o&&(typeof s.value!=`number`||!Number.isFinite(s.value)||s.value<0||l!==c.bits))throw TypeError(`Cold mass projection disagrees with its exact word inventory`);r.push(s.value),i.push(c.bits)}let s=Object.freeze({format:n,reference:t.reference.trim(),rowCount:r.length,initialQuantities:t.initialQuantities===!0,energyLedger:t.energyLedger===!0});return cl.set(s,{massesKg:Object.freeze(r),massWords:o,projections:i}),s}function _l(e,t){if(t==null)return e;let n=cl.get(t);if(!n||ll.has(e)||e.particleCount!==t.rowCount||!(e.state instanceof Float32Array)||!(e.thermo instanceof Float32Array)||!(e.identity instanceof Uint32Array)||!Array.isArray(e.metadata)||[`state`,`thermo`,`identity`].some(t=>!(e[t].buffer instanceof ArrayBuffer)))throw TypeError(`Exact particle seed requires the original packed initial family`);let r=new Uint32Array(e.state.buffer,e.state.byteOffset,e.state.length);for(let e=0;e<t.rowCount;e++)if(r[e*8+3]!==n.projections[e])throw TypeError(`Initial particle mass projection disagrees with exact inventory`);let i=t.format.wordCount===ie.wordCount&&t.format.quantumExponent===ie.quantumExponent,a=i?new Uint32Array(t.rowCount*t.format.wordCount):null,o=i?`exact`:`run-format-is-not-the-energy-ledger-format`;for(let n=0;n<t.rowCount&&a;n++){let r=Math.fround(e.state[n*8+3]*e.state[n*8+7]);try{a.set(oe(r,t.format),n*t.format.wordCount)}catch{a=null,o=`row-${n}-not-exact-in-run-format`}}Object.defineProperty(e,"exactMass",{value:t,enumerable:!0});let s=[`state`,`thermo`,`identity`].map(t=>(ul.add(e[t]),ul.add(e[t].buffer),[t,e[t],ml(e[t]).slice()]));return ll.set(e,{seed:t,...n,energyWords:a,energyRowsStatus:o,arrays:s,packedSnapshot:{...e,metadata:e.metadata.map(e=>({...e}))},fields:fl.map(t=>[t,e[t]]),rows:e.metadata.map(e=>dl.map(t=>[t,e[t]]))}),e}function vl(e,t){let n=cl.get(e);if(!n)throw TypeError(`Unknown initial exact particle seed`);return n.massesKg[t]}function yl(e){return!!(e&&(ll.has(e)||`exactMass`in e||[`state`,`thermo`,`identity`].some(t=>ul.has(e[t])||ul.has(e[t]?.buffer))))}function bl(e){let t=ll.get(e);if(!t){if(yl(e))throw TypeError(`Exact particle mass seed was copied or lost its private initial binding`);return null}if(e.exactMass!==t.seed||e.cpuStateStale===!0||e.cpuThermoStale===!0||e.cpuIdentityStale===!0||t.fields.some(([t,n])=>e[t]!==n)||t.arrays.some(([t,n,r])=>e[t]!==n||!hl(n,r))||e.metadata?.length!==t.rows.length||t.rows.some((t,n)=>t.some(([t,r])=>e.metadata[n]?.[t]!==r)))throw TypeError(`Exact particle mass initial family changed or became a stale CPU mirror`);let n={...t.packedSnapshot};n.metadata=t.packedSnapshot.metadata.map(e=>({...e}));for(let[e,,r]of t.arrays)n[e]=e===`identity`?new Uint32Array(r.slice().buffer):new Float32Array(r.slice().buffer);return Object.freeze({...t.seed,massesKg:t.massesKg,massWords:t.massWords?.slice()??null,energyWords:t.energyWords?.slice()??null,energyRowsStatus:t.energyRowsStatus,packed:Object.freeze(n)})}function xl(e){let t=bl(e);return t?{schema:`peercompute.ulg.sph-exact-mass-cold-input.v1`,wordCount:t.format.wordCount,quantumExponent:t.format.quantumExponent,reference:t.reference,initialQuantities:t.initialQuantities,energyLedger:t.energyLedger,massesKg:[...t.massesKg],massWords:t.massWords?Array.from(t.massWords):null,fields:Object.fromEntries(fl.map(t=>[t,e[t]])),rows:e.metadata.map(e=>Object.fromEntries(dl.map(t=>[t,e[t]]))),arrays:Object.fromEntries([`state`,`thermo`,`identity`].map(t=>[t,ml(e[t]).slice()]))}:null}const Sl=e=>new Uint32Array(e.buffer,e.byteOffset,e.length);function Cl(e,t=0){if(e===0n)return{n:e,e:0};for(;(e&1n)==0n;)e>>=1n,t++;return{n:e,e:t}}function wl(e){let t=e>>>23&255;if(t===255)throw RangeError(`Nonfinite initial particle quantity`);let n=BigInt(e&8388607|(t?8388608:0));return Cl(e>>>31?-n:n,t?t-150:-149)}const Tl=(e,t)=>Cl(e.n*t.n,e.e+t.e);function El(e,t){let n=Math.min(e.e,t.e);return Cl((e.n<<BigInt(e.e-n))+(t.n<<BigInt(t.e-n)),n)}function Dl(e,t,n,r){if(!Number.isInteger(r.e)||r.e<-2147483648||r.e>2147483647)throw RangeError(`Initial particle quantity exponent overflow`);let i=r.n<0n?-r.n:r.n;e[t]=Number(r.n<0n),e[t+2]=r.e>>>0,e[t+4+n.wordCount]=1;for(let r=0;r<n.wordCount;r++,i>>=32n)e[t+4+r]=Number(i&4294967295n);if(i)throw RangeError(`Initial particle quantity capacity exceeded`)}function Ol(e,t){let{format:n,packed:r,massesKg:i,massWords:a}=e,o=r.particleCount;if(!(t instanceof Float32Array)||t.length!==o*32)throw TypeError(`Complete original cold mechanics rows required`);let s=Sl(r.state),c=Sl(t),l=Array.from({length:o},(e,t)=>a?a.slice(t*n.wordCount,(t+1)*n.wordCount):S(i[t],n));for(let e=0;e<o;e++){if(!l[e].some(Boolean))continue;let n=r.metadata[e],i=e*32;if(!n?.initialPhaseReferenceMatchesMass||!(n.molarMassBits>=8388608&&n.molarMassBits<2139095040)||!(c[i+19]>0&&c[i+19]<2139095040)||!(c[i+18]>0&&c[i+18]<2139095040)||c[i+31]!==s[e*8+3]||!t.subarray(i,i+20).every(Number.isFinite))return null}let u=pe(n,{particleCount:o,eventCapacity:1}),d=Object.freeze({...u,rowCount:o,wordLength:o*u.recordWords}),f=new Uint32Array(d.wordLength);for(let e=0;e<o;e++){let t=e*d.recordWords,i=l[e].some(Boolean);f.set([1,0,r.thermo[e*12],r.thermo[e*12+1],r.metadata[e].molarMassBits??0,1,e,4294967295,4294967295,n.wordCount,d.scalar.wordCount,Number(i)],t),f.set(l[e],t+d.massOffsetWords);let a=Array(7).fill(Cl(0n));if(i){let{coefficient:t,exponent:r}=w(l[e],n),i=Cl(t,r),o=[4,5,6].map(t=>wl(s[e*8+t])),u=o.reduce((e,t)=>El(e,Tl(Tl(t,t),Cl(1n,-1))),wl(s[e*8+7])),d=wl(c[e*32+19]);a=[...o.map(e=>Tl(i,e)),Tl(i,u),d,Tl(d,wl(c[e*32+18])),i]}a.forEach((e,n)=>Dl(f,t+d.scalarOffsetWords+n*d.scalar.recordWords,d.scalar,e))}return Object.freeze({words:f,layout:d,format:n})}const kl=new Map,Al=Object.freeze({consumeSphDispersedMediumOpticsProducerAdoptionClaim:`src/runtime/sph/sphDispersedMediumOpticsProducerGpu.js`,resolveSphSpatialGasHistoryVolumeInput:`src/runtime/sph/sphSpatialGasLedgerEosGpu.js`,resolveSphSpatialGasChainPressureInput:`src/runtime/sph/sphSpatialGasLedgerEosGpu.js`,deriveSphReactionStrictGateStaticBlockerFlags:`src/runtime/sph/sphReactionGpuSummary.js`,validateLocallySubmittedMlsMpmMechanicsFieldP2g:`src/runtime/sph/sphGridGpuKernel.js`,validateLocallySubmittedMlsMpmMechanicsFieldGridUpdate:`src/runtime/sph/sphGridUpdateGpuKernel.js`,claimLocallySubmittedMlsMpmFusedCoarseTerminalG2pOutput:`src/runtime/sph/sphG2pGpuKernel.js`,claimLocallySubmittedMlsMpmFusedG2pOutputForContinuation:`src/runtime/sph/sphG2pGpuKernel.js`,releaseClaimedMlsMpmFusedCoarseTerminalOutputBorrow:`src/runtime/sph/sphG2pGpuKernel.js`,retainClaimedMlsMpmFusedCoarseTerminalOutputBorrow:`src/runtime/sph/sphG2pGpuKernel.js`,retireLocallySubmittedMlsMpmFusedCoarseTerminalG2pOutputAfter:`src/runtime/sph/sphG2pGpuKernel.js`,validateClaimedLocallySubmittedMlsMpmFusedCoarseTerminalG2pOutput:`src/runtime/sph/sphG2pGpuKernel.js`,validateLocallySubmittedMlsMpmFusedG2p:`src/runtime/sph/sphG2pGpuKernel.js`,validateMlsMpmFusedExactMassPrivateAdvance:`src/runtime/sph/sphG2pGpuKernel.js`,validateLocallyOwnedSchroederCrossLevelRefluxLedgerGpu:`src/runtime/sph/schroederSpatialParentFieldMechanicsWorkspaceGpu.js`,validateLocallySubmittedSchroederSpatialParentFieldCoarseTerminalGpu:`src/runtime/sph/schroederSpatialParentFieldMechanicsWorkspaceGpu.js`,validateLocallySubmittedSchroederSpatialParentFieldFineCorrectionGpu:`src/runtime/sph/schroederSpatialParentFieldMechanicsWorkspaceGpu.js`,acquireSchroederPrivateParticleExactMassAssociation:`src/runtime/sph/schroederFusedFineSubstepGpu.js`,acquireSchroederPublicParticleExactMassAssociation:`src/runtime/sph/schroederFusedFineSubstepGpu.js`,acquireSchroederSpatialSuccessorExactMassRead:`src/runtime/sph/schroederSpatialSuccessorSourceFamily.js`,acquireSchroederSpatialSuccessorAerosolRead:`src/runtime/sph/schroederSpatialSuccessorSourceFamily.js`,validateSchroederSpatialAerosolPublicationWindow:`src/runtime/sph/schroederSpatialSuccessorSourceFamily.js`,captureSphAerosolSpatialGeneration:`src/runtime/sph/sphAerosolSpatialBinding.js`,assertSphAerosolSpatialContinuation:`src/runtime/sph/sphAerosolSpatialBinding.js`,releaseSphAerosolSpatialTransaction:`src/runtime/sph/sphAerosolSpatialBinding.js`,sphAerosolSourceFamily:`src/runtime/sph/sphAerosolSpatialBinding.js`,sphAerosolCondensateTransitionForUploads:`src/runtime/sph/sphAerosolSpatialBinding.js`,validateMlsMpmPostMechanicsContinuationClaim:`src/runtime/sph/sphMlsMpmPostMechanicsClosure.js`,acquireSphAerosolParcelRead:`src/runtime/sph/sphAerosolParcelGpu.js`,forkSphAerosolParcelRead:`src/runtime/sph/sphAerosolParcelGpu.js`,releaseSphAerosolParcelRead:`src/runtime/sph/sphAerosolParcelGpu.js`,validateSphAerosolParcelRead:`src/runtime/sph/sphAerosolParcelGpu.js`,sphAerosolParcelFamilyMatchesDevice:`src/runtime/sph/sphAerosolParcelGpu.js`,validateSphAerosolCondensateTransition:`src/runtime/sph/sphAerosolParcelGpu.js`});function jl(e){return typeof kl.get(e)==`function`}function Ml(e,t){if(typeof e!=`string`||!e||typeof t!=`function`)throw TypeError(`registerSphAuthorityContract requires (string name, function impl)`);kl.set(e,t)}function Nl(e){for(let[t,n]of Object.entries(e))Ml(t,n)}function X(e,...t){let n=kl.get(e);if(typeof n!=`function`){let t=Al[e],n=t?`import producer module "${t}" before invoking "${e}"`:`import its producer module before invoking this contract`;throw TypeError(`SPH authority contract "${e}" is not registered (${n})`)}return n(...t)}function Pl(e,t,...n){let r=kl.get(e);return typeof r==`function`?r(...n):t}function Fl(...e){return X(`consumeSphDispersedMediumOpticsProducerAdoptionClaim`,...e)}function Il(e,...t){return e==null&&!jl(`resolveSphSpatialGasHistoryVolumeInput`)?null:X(`resolveSphSpatialGasHistoryVolumeInput`,e,...t)}function Ll(...e){return X(`resolveSphSpatialGasChainPressureInput`,...e)}function Rl(...e){return X(`deriveSphReactionStrictGateStaticBlockerFlags`,...e)}function zl(...e){return X(`validateLocallySubmittedMlsMpmMechanicsFieldP2g`,...e)}function Bl(...e){return X(`validateLocallySubmittedMlsMpmMechanicsFieldGridUpdate`,...e)}function Vl(...e){return X(`claimLocallySubmittedMlsMpmFusedCoarseTerminalG2pOutput`,...e)}function Hl(...e){return X(`claimLocallySubmittedMlsMpmFusedG2pOutputForContinuation`,...e)}function Ul(...e){return X(`releaseClaimedMlsMpmFusedCoarseTerminalOutputBorrow`,...e)}function Wl(...e){return X(`retainClaimedMlsMpmFusedCoarseTerminalOutputBorrow`,...e)}function Gl(...e){return X(`retireLocallySubmittedMlsMpmFusedCoarseTerminalG2pOutputAfter`,...e)}function Kl(...e){return X(`validateClaimedLocallySubmittedMlsMpmFusedCoarseTerminalG2pOutput`,...e)}function ql(...e){return X(`validateLocallySubmittedMlsMpmFusedG2p`,...e)}function Jl(...e){return X(`validateLocallyOwnedSchroederCrossLevelRefluxLedgerGpu`,...e)}function Yl(...e){return X(`validateLocallySubmittedSchroederSpatialParentFieldCoarseTerminalGpu`,...e)}function Xl(...e){return X(`validateLocallySubmittedSchroederSpatialParentFieldFineCorrectionGpu`,...e)}function Zl(...e){return Pl(`acquireSchroederPrivateParticleExactMassAssociation`,null,...e)}function Ql(...e){return Pl(`acquireSchroederPublicParticleExactMassAssociation`,null,...e)}function $l(...e){return Pl(`validateMlsMpmFusedExactMassPrivateAdvance`,!1,...e)}function eu(...e){return Pl(`acquireSchroederSpatialSuccessorExactMassRead`,null,...e)}function tu(...e){return Pl(`captureSphAerosolSpatialGeneration`,null,...e)}function nu(...e){return Pl(`assertSphAerosolSpatialContinuation`,void 0,...e)}function ru(...e){return Pl(`releaseSphAerosolSpatialTransaction`,void 0,...e)}function iu(...e){return Pl(`sphAerosolSourceFamily`,null,...e)}function au(...e){return Pl(`sphAerosolCondensateTransitionForUploads`,null,...e)}function ou(...e){return Pl(`validateMlsMpmPostMechanicsContinuationClaim`,!1,...e)}function su(...e){return X(`acquireSphAerosolParcelRead`,...e)}function cu(...e){return X(`forkSphAerosolParcelRead`,...e)}function lu(...e){return X(`releaseSphAerosolParcelRead`,...e)}function uu(...e){return Pl(`validateSphAerosolParcelRead`,!1,...e)}function du(...e){return Pl(`sphAerosolParcelFamilyMatchesDevice`,!1,...e)}function fu(...e){return Pl(`validateSphAerosolCondensateTransition`,!1,...e)}function pu(...e){return Pl(`acquireSchroederSpatialSuccessorAerosolRead`,null,...e)}function mu(...e){return Pl(`validateSchroederSpatialAerosolPublicationWindow`,!1,...e)}const hu={STORAGE:globalThis.GPUBufferUsage?.STORAGE??128},gu=`static-row-prefixes-v0`,_u=`gpu-dynamic-route-catalog-v0`,vu=new WeakMap,yu=new WeakMap,bu=new WeakMap,xu=new WeakMap,Su=new WeakSet;function Cu(){return Object.freeze({})}function wu(e,t){if(e==null)return null;let n=e.particleCount,r=e.topologyEpoch,i=typeof e.identityRevision==`string`?e.identityRevision:``,a=e.identityBuffer??null;if(!Number.isSafeInteger(n)||n<=0||n!==t||!Number.isSafeInteger(r)||r<0||r>4294967295||i.length===0||typeof a!=`object`&&typeof a!=`function`||a===null)throw TypeError(`dispersed-medium particle lineage requires exact count, topology epoch, identity revision, and identity buffer`);return Object.freeze({particleCount:n,topologyEpoch:r,identityRevision:i,identityBuffer:a})}function Tu(e){return e!==null&&(typeof e==`object`||typeof e==`function`)}function Eu(e,{particleCount:t,device:n,particleLineage:r}){if(e==null)return null;let i=e.stateBuffer??null,a=e.thermoBuffer??null,o=wu(e,t);if(!r||o.particleCount!==r.particleCount||o.topologyEpoch!==r.topologyEpoch||o.identityRevision!==r.identityRevision||o.identityBuffer!==r.identityBuffer||!Tu(i)||!Tu(a)||I(i)!==n||I(a)!==n||I(o.identityBuffer)!==n)throw TypeError(`dispersed-medium particle source family requires exact same-device state, thermo, identity, and lineage`);return Object.freeze({particleCount:o.particleCount,topologyEpoch:o.topologyEpoch,identityRevision:o.identityRevision,stateBuffer:i,thermoBuffer:a,identityBuffer:o.identityBuffer,device:n})}function Du(e,t){return((e?.particleSourceFamilies?.get(t?.stateBuffer))?.get(t?.thermoBuffer))?.get(t?.identityBuffer)??null}function Ou(e,t){let n=Du(e,t);return!!(n&&n.device===t.device&&n.particleCount===t.particleCount&&n.topologyEpoch===t.topologyEpoch&&n.identityRevision===t.identityRevision&&n.stateBuffer===t.stateBuffer&&n.thermoBuffer===t.thermoBuffer&&n.identityBuffer===t.identityBuffer)}function ku(e,t){return!!(e&&t&&e.device===t.device&&e.particleCount===t.particleCount&&e.topologyEpoch===t.topologyEpoch&&e.identityRevision===t.identityRevision&&e.stateBuffer===t.stateBuffer&&e.thermoBuffer===t.thermoBuffer&&e.identityBuffer===t.identityBuffer)}function Au(e,t){let n=e.particleSourceFamilies.get(t.stateBuffer);n||(n=new WeakMap,e.particleSourceFamilies.set(t.stateBuffer,n));let r=n.get(t.thermoBuffer);if(r||(r=new WeakMap,n.set(t.thermoBuffer,r)),r.get(t.identityBuffer)??null){if(!Ou(e,t))throw TypeError(`dispersed-medium particle source family conflicts with an existing exact buffer family`);return Object.freeze({inserted:!1,rollback(){return!0}})}r.set(t.identityBuffer,t);let i=!0;return Object.freeze({inserted:!0,rollback(){return i?(i=!1,r.get(t.identityBuffer)===t&&r.delete(t.identityBuffer),!0):!1}})}function ju(e,t,{positive:n=!1}={}){let r=Number(e);if(!Number.isSafeInteger(r)||r<+!!n||r>16777215||Math.fround(r)!==r)throw RangeError(`${t} must be a ${n?`positive`:`non-negative`} integer exactly representable as f32`);return r}function Mu(e,t){let n=Math.fround(Number(e));if(!Number.isFinite(n)||n<0)throw RangeError(`${t} must be a finite non-negative f32`);return n}function Nu(e,t){let n=Math.fround(Number(e));if(!Number.isFinite(n))throw RangeError(`${t} must be a finite f32`);return n}function Pu(e,t){let n=e==null?g.ready:Number(e);if(n!==g.ready&&n!==g.blocked)throw RangeError(`${t} must be ready (${g.ready}) or blocked (${g.blocked})`);return n}function Fu(e,t){e.fill(0,t,t+8),e[t+3]=g.blocked}function Iu(e,t,n,r){let i=`particles[${r}].dispersedMediumOptics`,a=Pu(n.status,`${i}.status`);if(a===g.blocked)return Fu(e,t),a;let o=Mu(n.scatteringCrossSectionM2,`${i}.scatteringCrossSectionM2`),s=Nu(n.scatteringAsymmetryCrossSectionM2,`${i}.scatteringAsymmetryCrossSectionM2`);if(Math.abs(s)>o)throw RangeError(`${i}.scatteringAsymmetryCrossSectionM2 magnitude must not exceed ${i}.scatteringCrossSectionM2`);return e.set([ju(n.dispersedMaterialId,`${i}.dispersedMaterialId`),ju(n.dispersedPhaseId,`${i}.dispersedPhaseId`),ju(n.opticalStateId,`${i}.opticalStateId`,{positive:!0}),a,Mu(n.dispersedMassKg,`${i}.dispersedMassKg`),o,Mu(n.absorptionCrossSectionM2,`${i}.absorptionCrossSectionM2`),s],t),a}function Lu(e){if(e?.schema!==`peercompute.ulg.sph-dispersed-medium-optics.v0`)throw TypeError(`dispersed-medium upload requires a packed dispersed-medium optics sidecar`);if(!(e.rows instanceof Float32Array))throw TypeError(`dispersed-medium optics rows must be a Float32Array`);if(!Number.isSafeInteger(e.rowCount)||e.rowCount<1)throw RangeError(`dispersed-medium optics rowCount must be positive`);if(e.particleCount!==e.rowCount||e.rowCapacity!==e.rowCount||e.rowStrideFloats!==8||e.rowStrideBytes!==_||e.rows.length!==e.rowCount*8||e.bufferByteLength!==e.rows.byteLength)throw RangeError(`dispersed-medium optics rows must exactly fill the canonical particle-aligned layout`);let t=0,n=0,r=new Set;for(let i=0;i<e.rowCount;i+=1){let a=i*8,o=e.rows[a+3];if(o===g.blocked){for(let t=0;t<8;t+=1)if(t!==3&&e.rows[a+t]!==0)throw RangeError(`dispersed-medium blocked row ${i} must have zero data lanes`);n+=1;continue}if(o!==g.ready)throw RangeError(`dispersed-medium row ${i} has an invalid status`);for(let t of[0,1,2])ju(e.rows[a+t],`dispersed-medium row ${i} identifier lane ${t}`,{positive:t===2});r.add(e.rows[a+2]);let s=e.rows[a+4],c=e.rows[a+5],l=e.rows[a+6],u=e.rows[a+7];if(Mu(s,`dispersed-medium row ${i} dispersed mass`),Mu(c,`dispersed-medium row ${i} scattering`),Mu(l,`dispersed-medium row ${i} absorption`),Nu(u,`dispersed-medium row ${i} scattering asymmetry`),Math.abs(u)>c)throw RangeError(`dispersed-medium row ${i} scattering asymmetry exceeds scattering`);t+=1}let i=[...r].sort((e,t)=>e-t);if(e.declarationMode===_u){if(e.readyRowCount!==null||e.blockedRowCount!==null||e.initialReadyRowCount!==t||e.initialBlockedRowCount!==n||t+n!==e.rowCount||!Array.isArray(e.initialReadyOpticalStateIds)||e.initialReadyOpticalStateIds.length!==i.length||e.initialReadyOpticalStateIds.some((e,t)=>e!==i[t]))throw RangeError(`dispersed-medium dynamic route catalog initial row metadata is inconsistent`);let r=e.eligibleOpticalStateIds;if(!Array.isArray(r)||r.some((e,t)=>ju(e,`eligibleOpticalStateIds[${t}]`,{positive:!0})!==e||t>0&&r[t-1]>=e)||i.some(e=>!r.includes(e))||!Array.isArray(e.readyOpticalStateIds)||e.readyOpticalStateIds.length!==r.length||e.readyOpticalStateIds.some((e,t)=>e!==r[t])||e.readyOpticalStateRouteCount!==r.length||e.eligibleOpticalStateRouteCount!==r.length||!Number.isSafeInteger(e.routeCatalogRowCount)||e.routeCatalogRowCount<r.length||typeof e.routeCatalogSignature!=`string`||!e.routeCatalogSignature.startsWith(`f32-bits-v0:`)||e.activeRouteCountAuthority!==`gpu-resident-unobserved-no-host-readback`)throw RangeError(`dispersed-medium dynamic route catalog authority is inconsistent`)}else{if(e.declarationMode!=null&&e.declarationMode!==gu)throw RangeError(`dispersed-medium optics declaration mode is unsupported`);if(e.readyRowCount!==t||e.blockedRowCount!==n||t+n!==e.rowCount)throw RangeError(`dispersed-medium optics row status counts are inconsistent`);if(!Array.isArray(e.readyOpticalStateIds)||e.readyOpticalStateIds.length!==i.length||e.readyOpticalStateIds.some((e,t)=>e!==i[t]))throw RangeError(`dispersed-medium optics ready route identifiers are inconsistent`)}}function Ru(e,{allowDynamic:t=!1}={}){if(Lu(e),e.declarationMode===_u&&!t)throw TypeError(`dispersed-medium dynamic route catalogs require an authenticated producer adoption`);let n=Object.freeze({...e,readyOpticalStateIds:Object.freeze([...e.readyOpticalStateIds]),...Array.isArray(e.initialReadyOpticalStateIds)?{initialReadyOpticalStateIds:Object.freeze([...e.initialReadyOpticalStateIds])}:{},...Array.isArray(e.eligibleOpticalStateIds)?{eligibleOpticalStateIds:Object.freeze([...e.eligibleOpticalStateIds])}:{},rowLayout:Object.freeze([...x]),rows:e.rows.slice()});return Lu(n),n}function zu(e){if(!Array.isArray(e))throw TypeError(`buildSphDispersedMediumGpuBuffers requires a particles array`);if(e.length===0||!e.some(e=>e?.dispersedMediumOptics!=null))return null;let t=new Float32Array(e.length*8),n=0,r=0,i=new Set;for(let a=0;a<e.length;a+=1){let o=e[a]?.dispersedMediumOptics,s=a*8;if(o==null){Fu(t,s),r+=1;continue}if(typeof o!=`object`||Array.isArray(o))throw TypeError(`particles[${a}].dispersedMediumOptics must be an object`);Iu(t,s,o,a)===g.ready?(n+=1,i.add(t[s+2])):r+=1}let a=Object.freeze([...i].sort((e,t)=>e-t));return Object.freeze({schema:y,status:`cpu-derived-dispersed-medium-optics-ready`,particleCount:e.length,rowCount:e.length,rowCapacity:e.length,readyRowCount:n,blockedRowCount:r,readyOpticalStateIds:a,readyOpticalStateRouteCount:a.length,rowLayout:x,rowStrideFloats:8,rowStrideBytes:_,bufferByteLength:t.byteLength,rows:t,hostHotLoopReadback:!1})}function Bu(e){return!e||e.destroyed?!1:e.activeBorrowCount>0?e.destroyRequested?!1:(e.destroyRequested=!0,e.upload.destroyPending=!0,!0):Vu(e)}function Vu(e){return!e||e.destroyed?!1:(e.ownsBuffer&&O(e.buffer,{allowPool:!e.deviceLost})&&bu.get(e.buffer)===e&&bu.delete(e.buffer),e.active=!1,e.destroyed=!0,e.destroyRequested=!1,e.upload.destroyPending=!1,e.upload.destroyed=!0,!0)}function Hu(e,t,{requireParticleLineage:n=!1}={}){return!!(e&&t===e.upload&&t.schema===`peercompute.ulg.sph-dispersed-medium-optics-buffer-set.v0`&&t.status===`webgpu-uploaded`&&t.sourceSchema===`peercompute.ulg.sph-dispersed-medium-optics.v0`&&t.particleCount===e.particleCount&&t.rowCount===e.rowCount&&t.rowCapacity===e.rowCapacity&&t.readyRowCount===e.readyRowCount&&t.blockedRowCount===e.blockedRowCount&&t.readyOpticalStateIds===e.readyOpticalStateIds&&t.readyOpticalStateRouteCount===e.readyOpticalStateRouteCount&&t.declarationMode===e.declarationMode&&t.initialReadyRowCount===e.initialReadyRowCount&&t.initialBlockedRowCount===e.initialBlockedRowCount&&t.initialReadyOpticalStateIds===e.initialReadyOpticalStateIds&&t.eligibleOpticalStateIds===e.eligibleOpticalStateIds&&t.eligibleOpticalStateRouteCount===e.eligibleOpticalStateRouteCount&&t.routeCatalogRowCount===e.routeCatalogRowCount&&t.routeCatalogSignature===e.routeCatalogSignature&&t.activeRouteCountAuthority===e.activeRouteCountAuthority&&t.rowStrideFloats===e.rowStrideFloats&&t.rowStrideBytes===e.rowStrideBytes&&t.bufferByteLength===e.bufferByteLength&&t.buffer===e.buffer&&t.authority===e.authority&&t.ownsBuffer===!0&&t.destroyed!==!0&&(!n||e.particleLineage!=null))}function Uu(e,t=e?.device){return!!(e&&e.active===!0&&e.destroyed!==!0&&e.destroyRequested!==!0&&e.deviceLost!==!0&&e.ownsBuffer===!0&&e.device===t&&yu.get(e.upload)===e&&vu.get(e.authority)===e&&bu.get(e.buffer)===e&&I(e.buffer)===t)}function Wu(e,t){if(!e?.particleLineage||t==null)return!1;let n;try{n=wu(t,e.particleCount)}catch{return!1}return e.particleLineage.particleCount===n.particleCount&&e.particleLineage.topologyEpoch===n.topologyEpoch&&e.particleLineage.identityRevision===n.identityRevision&&e.particleLineage.identityBuffer===n.identityBuffer}function Gu(e,t,{label:n=`ulg-sph-dispersed-medium-optics`,particleLineage:r=null,particleSourceFamily:i=null,particleSourceFamilyRegistrar:a=null}={}){if(t==null)return null;if(!e?.createBuffer)throw TypeError(`uploadSphDispersedMediumGpuBuffers requires a WebGPU-like device`);let o=Ru(t),s=null;try{if(s=e.createBuffer({label:n,size:o.bufferByteLength,usage:hu.STORAGE,mappedAtCreation:!0}),typeof s?.getMappedRange!=`function`||typeof s?.unmap!=`function`)throw TypeError(`dispersed-medium upload requires mapped-at-creation buffer initialization`);let t=s.getMappedRange(0,o.bufferByteLength);if(!(t instanceof ArrayBuffer)||t.byteLength<o.bufferByteLength)throw TypeError(`dispersed-medium mapped-at-creation range must cover the exact packed rows`);return new Uint8Array(t,0,o.bufferByteLength).set(new Uint8Array(o.rows.buffer,o.rows.byteOffset,o.rows.byteLength)),s.unmap(),Ku(e,o,s,{particleLineage:r,particleSourceFamily:i,particleSourceFamilyRegistrar:a})}catch(e){try{s?.destroy?.()}catch{}throw e}}function Ku(e,t,n,{particleLineage:r=null,particleSourceFamily:i=null,particleSourceFamilyRegistrar:a=null,producerAdoptionDeclaration:o=null}={}){Lu(t);let s=t.declarationMode??gu;if(s===_u&&(o?.schema!==`peercompute.ulg.sph-dispersed-medium-optics.v0`||o.declarationMode!==_u||o.routeCatalogSignature!==t.routeCatalogSignature||o.routeCatalogRowCount!==t.routeCatalogRowCount||o.eligibleOpticalStateRouteCount!==t.eligibleOpticalStateRouteCount||!Array.isArray(o.eligibleOpticalStateIds)||o.eligibleOpticalStateIds.length!==t.eligibleOpticalStateIds.length||o.eligibleOpticalStateIds.some((e,n)=>e!==t.eligibleOpticalStateIds[n])))throw TypeError(`dispersed-medium dynamic route catalogs require the exact authenticated producer declaration`);if(!Tu(n))throw TypeError(`dispersed-medium buffer registration requires one exact GPU buffer`);if(bu.has(n))throw TypeError(`dispersed-medium buffer registration refuses an already registered allocation`);if(Number(n.size)!==t.bufferByteLength||!Number.isInteger(Number(n.usage))||(Number(n.usage)&hu.STORAGE)===0)throw RangeError(`dispersed-medium buffer registration requires exact byte length and STORAGE usage`);let c=wu(r,t.particleCount),l=Eu(i,{particleCount:t.particleCount,device:e,particleLineage:c});if(l&&!Tu(a))throw TypeError(`dispersed-medium particle source family requires an opaque continuation registrar`);let u=F(n,e);if(I(u)!==e)throw TypeError(`dispersed-medium buffer registration requires an exact same-device allocation`);let d=null,f=null,p=null;try{let n=Object.freeze([...t.initialReadyOpticalStateIds??t.readyOpticalStateIds]),r=Object.freeze([...t.eligibleOpticalStateIds??t.readyOpticalStateIds]),i=t.initialReadyRowCount??t.readyRowCount,m=t.initialBlockedRowCount??t.blockedRowCount,h=t.eligibleOpticalStateRouteCount??r.length,g=t.routeCatalogRowCount??null,_=t.routeCatalogSignature??null,y=t.activeRouteCountAuthority??`exact-static-row-prefix-counts`;return d=Object.freeze({schema:b,status:`sph-dispersed-medium-optics-authority-ready`,deviceId:P(e),particleCount:t.particleCount,rowCount:t.rowCount,rowCapacity:t.rowCapacity,readyRowCount:t.readyRowCount,blockedRowCount:t.blockedRowCount,readyOpticalStateIds:Object.freeze([...t.readyOpticalStateIds]),readyOpticalStateRouteCount:t.readyOpticalStateRouteCount,declarationMode:s,initialReadyRowCount:i,initialBlockedRowCount:m,initialReadyOpticalStateIds:n,eligibleOpticalStateIds:r,eligibleOpticalStateRouteCount:h,routeCatalogRowCount:g,routeCatalogSignature:_,activeRouteCountAuthority:y,rowStrideFloats:t.rowStrideFloats,rowStrideBytes:t.rowStrideBytes,bufferByteLength:t.bufferByteLength}),f={schema:v,status:`webgpu-uploaded`,sourceSchema:t.schema,particleCount:t.particleCount,rowCount:t.rowCount,rowCapacity:t.rowCapacity,readyRowCount:t.readyRowCount,blockedRowCount:t.blockedRowCount,readyOpticalStateIds:d.readyOpticalStateIds,readyOpticalStateRouteCount:d.readyOpticalStateRouteCount,declarationMode:d.declarationMode,initialReadyRowCount:d.initialReadyRowCount,initialBlockedRowCount:d.initialBlockedRowCount,initialReadyOpticalStateIds:d.initialReadyOpticalStateIds,eligibleOpticalStateIds:d.eligibleOpticalStateIds,eligibleOpticalStateRouteCount:d.eligibleOpticalStateRouteCount,routeCatalogRowCount:d.routeCatalogRowCount,routeCatalogSignature:d.routeCatalogSignature,activeRouteCountAuthority:d.activeRouteCountAuthority,rowStrideFloats:t.rowStrideFloats,rowStrideBytes:t.rowStrideBytes,bufferByteLength:t.bufferByteLength,buffer:u,authority:d,ownsBuffer:!0,hostHotLoopReadback:!1},p={authority:d,upload:f,device:e,buffer:u,packed:t,ownsBuffer:!0,particleCount:t.particleCount,rowCount:t.rowCount,rowCapacity:t.rowCapacity,readyRowCount:t.readyRowCount,blockedRowCount:t.blockedRowCount,readyOpticalStateIds:d.readyOpticalStateIds,readyOpticalStateRouteCount:d.readyOpticalStateRouteCount,declarationMode:d.declarationMode,initialReadyRowCount:d.initialReadyRowCount,initialBlockedRowCount:d.initialBlockedRowCount,initialReadyOpticalStateIds:d.initialReadyOpticalStateIds,eligibleOpticalStateIds:d.eligibleOpticalStateIds,eligibleOpticalStateRouteCount:d.eligibleOpticalStateRouteCount,routeCatalogRowCount:d.routeCatalogRowCount,routeCatalogSignature:d.routeCatalogSignature,activeRouteCountAuthority:d.activeRouteCountAuthority,rowStrideFloats:t.rowStrideFloats,rowStrideBytes:t.rowStrideBytes,bufferByteLength:t.bufferByteLength,active:!0,destroyed:!1,destroyRequested:!1,activeBorrowCount:0,particleLineage:c,particleTopologyEpochTransitionGeneration:Cu(),particleSourceFamilies:new WeakMap,particleSourceFamilyRegistrar:l?a:null,producerAdoptionDeclaration:o,deviceLost:!1},l&&Au(p,l),vu.set(d,p),yu.set(f,p),bu.set(u,p),fa(e,p,ad),f}catch(e){throw d&&vu.delete(d),f&&yu.delete(f),bu.delete(u),e}}function qu(e,t){let n=yu.get(e);return!n||n.upload!==e||n.buffer!==t||n.activeBorrowCount!==0||n.destroyRequested||n.destroyed||n.deviceLost||n.ownsBuffer!==!0||!Hu(n,e,{requireParticleLineage:!0})||!Uu(n)?!1:(vu.delete(n.authority),yu.delete(e),bu.delete(n.buffer),n.active=!1,n.destroyed=!0,n.destroyRequested=!1,n.ownsBuffer=!1,e.ownsBuffer=!1,e.destroyPending=!1,e.destroyed=!0,!0)}function Ju(e,t=null){let n=Object.create(null);return Object.defineProperties(n,{device:{enumerable:!0,get:()=>t?.device},outputBuffer:{enumerable:!0,get:()=>t?.outputBuffer},particleSourceFamily:{enumerable:!0,get:()=>t?.particleSourceFamily??null},adopt:{enumerable:!0,value(e){let n=e.particleSourceFamily,r=wu(t?.particleLineage,n?.particleCount);if(!r||r.particleCount!==n.particleCount||r.topologyEpoch!==n.topologyEpoch||r.identityRevision!==n.identityRevision||r.identityBuffer!==n.identityBuffer)throw TypeError(`dispersed-medium producer adoption requires the exact post-transfer particle lineage`);let i=n,a=t?.particleSourceFamilyRegistrar??null,o=t?.publish??null;if(o!=null&&typeof o!=`function`)throw TypeError(`dispersed-medium producer adoption publish hook must be a function`);let s=Ru(e.adoptionDeclaration,{allowDynamic:!0}),c=Ku(e.device,s,e.outputBuffer,{particleLineage:i,particleSourceFamily:n,particleSourceFamilyRegistrar:a,producerAdoptionDeclaration:e.adoptionDeclaration}),l=[],u=!1,d=!0,f=()=>{if(u)return!0;let t=!0;for(let e=l.length-1;e>=0;--e)try{l[e]()!==!0&&(t=!1)}catch{t=!1}return qu(c,e.outputBuffer)||(t=!1),u=t,t};e.registerRollback(f);let p=o?o(Object.freeze({upload:c,registerPublicationRollback:e=>{if(!d||typeof e!=`function`)throw TypeError(`dispersed-medium parent publication rollback must be registered while publication is open`);return l.push(e),!0}})):c;if(d=!1,p!==c)throw TypeError(`dispersed-medium producer adoption must publish the exact registered child`);return{adoptedOutput:c,rollback:f}}}}),Fl(e,n)}function Yu(e,t=null){let n=yu.get(e)??null;if(!n||n.upload!==e||n.destroyed||n.destroyRequested||n.deviceLost||n.activeBorrowCount!==0||!n.particleLineage||!n.particleSourceFamilyRegistrar||Su.has(e)||!Hu(n,e,{requireParticleLineage:!0})||!Uu(n))throw TypeError(`dispersed-medium topology-epoch transition requires one unborrowed live exact child`);Su.add(e);try{let r=t?.registrar??null;if(r!==n.particleSourceFamilyRegistrar)throw TypeError(`dispersed-medium topology-epoch transition requires the private child registrar`);let i=n.particleLineage,a=Eu(t?.sourceFamily??null,{particleCount:n.particleCount,device:n.device,particleLineage:i});if(!Ou(n,a))throw TypeError(`dispersed-medium topology-epoch transition requires the exact registered source family`);let o=Du(n,a);if(!ku(o,a))throw TypeError(`dispersed-medium topology-epoch transition source registry changed during preflight`);let s=t?.targetTopologyEpoch;if(!Number.isSafeInteger(s)||s<1||s>4294967295||i.topologyEpoch>=4294967295||s!==i.topologyEpoch+1)throw RangeError(`dispersed-medium topology epoch must advance by exactly one`);let c=wu({...i,topologyEpoch:s},n.particleCount),l=Eu({...o,topologyEpoch:s},{particleCount:n.particleCount,device:n.device,particleLineage:c}),u=n.particleSourceFamilies.get(o.stateBuffer)?.get(o.thermoBuffer)??null;if(!u||u.get(o.identityBuffer)!==o||o.device!==l.device||o.particleCount!==l.particleCount||o.identityRevision!==l.identityRevision||o.stateBuffer!==l.stateBuffer||o.thermoBuffer!==l.thermoBuffer||o.identityBuffer!==l.identityBuffer)throw TypeError(`dispersed-medium topology-epoch transition source registry changed during preflight`);let d=Cu(),f=Object.freeze({schema:`peercompute.ulg.sph-dispersed-medium-optics-topology-epoch-transition.v0`,status:`sph-dispersed-medium-optics-topology-epoch-advanced`,particleCount:n.particleCount,identityRevision:i.identityRevision,sourceTopologyEpoch:i.topologyEpoch,targetTopologyEpoch:s}),p={active:!0,witness:f,upload:e,record:n,registrar:r,sourceLineage:i,targetLineage:c,sourceFamily:o,targetFamily:l,byIdentity:u,targetGeneration:d},m=()=>!!(p.active&&yu.get(e)===n&&n.upload===e&&n.destroyed!==!0&&n.destroyRequested!==!0&&n.deviceLost!==!0&&n.activeBorrowCount===0&&n.particleSourceFamilyRegistrar===r&&n.particleLineage===c&&n.particleTopologyEpochTransitionGeneration===d&&u.get(l.identityBuffer)===l&&Hu(n,e,{requireParticleLineage:!0})&&Uu(n));p.exactTargetStateStillLive=m,u.set(l.identityBuffer,l),n.particleLineage=c,n.particleTopologyEpochTransitionGeneration=d,xu.set(f,p);let h=!1;return Object.freeze({witness:f,rollback:()=>h?!0:m()?(u.set(o.identityBuffer,o),n.particleLineage=i,n.particleTopologyEpochTransitionGeneration=Cu(),p.active=!1,h=!0,!0):!1})}finally{Su.delete(e)}}function Xu(e,{upload:t=null,sourceFamily:n=null,targetFamily:r=null}={}){let i=xu.get(e)??null;if(!i||i.witness!==e||i.upload!==t||!Object.isFrozen(e)||e.schema!==`peercompute.ulg.sph-dispersed-medium-optics-topology-epoch-transition.v0`||e.status!==`sph-dispersed-medium-optics-topology-epoch-advanced`||e.particleCount!==i.record.particleCount||e.identityRevision!==i.sourceLineage.identityRevision||e.sourceTopologyEpoch!==i.sourceLineage.topologyEpoch||e.targetTopologyEpoch!==i.targetLineage.topologyEpoch||!i.exactTargetStateStillLive?.())return!1;try{let e=Eu(n,{particleCount:i.record.particleCount,device:i.record.device,particleLineage:i.sourceLineage}),t=Eu(r,{particleCount:i.record.particleCount,device:i.record.device,particleLineage:i.targetLineage});return!!(ku(e,i.sourceFamily)&&ku(t,i.targetFamily))}catch{return!1}}function Zu(e,t){let n=yu.get(e);return!n||!Hu(n,e,{requireParticleLineage:!0})||!Uu(n)?!1:!!(Wu(n,t)&&Hu(n,e,{requireParticleLineage:!0})&&Uu(n))}function Qu(e,t){let n=yu.get(e);if(!n||!Hu(n,e,{requireParticleLineage:!0})||!n.active||n.destroyed||n.deviceLost)return!1;let r;try{r=Eu(t,{particleCount:n.particleCount,device:n.device,particleLineage:n.particleLineage})}catch{return!1}return!!(Ou(n,r)&&Hu(n,e,{requireParticleLineage:!0})&&Uu(n))}function $u(e,{registrar:t,sourceFamily:n,targetFamily:r}={}){let i=yu.get(e);if(!i||!Hu(i,e,{requireParticleLineage:!0})||!i.active||i.destroyed||i.destroyRequested||i.deviceLost||!i.particleSourceFamilyRegistrar||t!==i.particleSourceFamilyRegistrar)throw TypeError(`dispersed-medium source-family continuation requires one live child eligible for a new owner`);let a=Eu(n,{particleCount:i.particleCount,device:i.device,particleLineage:i.particleLineage}),o=Eu(r,{particleCount:i.particleCount,device:i.device,particleLineage:i.particleLineage});if(!Ou(i,a))throw TypeError(`dispersed-medium source-family continuation requires an authenticated predecessor family`);if(!Hu(i,e,{requireParticleLineage:!0})||!Uu(i))throw TypeError(`dispersed-medium source-family continuation requires one live child eligible for a new owner`);let s=Au(i,o);return s.inserted===!0&&(i.particleTopologyEpochTransitionGeneration=Cu()),s}function ed(e){let t=yu.get(e);return!!(t&&Hu(t,e,{requireParticleLineage:!0})&&Uu(t))}function td(e,t){let n=yu.get(t);if(!n||n.upload!==t||n.device!==e||n.destroyed||n.deviceLost||n.destroyRequested||!nd(e,t?.authority,{upload:t,buffer:t?.buffer,particleCount:t?.particleCount,rowCount:t?.rowCount,rowStrideFloats:t?.rowStrideFloats,bufferByteLength:t?.bufferByteLength,requireParticleLineage:!0})||!Hu(n,t,{requireParticleLineage:!0})||!Uu(n,e))throw TypeError(`dispersed-medium borrow requires one live exact same-device sidecar`);n.particleTopologyEpochTransitionGeneration=Cu(),n.activeBorrowCount+=1;let r=!1;return()=>r?!1:(r=!0,n.activeBorrowCount=Math.max(0,n.activeBorrowCount-1),n.activeBorrowCount===0&&n.destroyRequested&&Vu(n),!0)}function nd(e,t,n={}){let r=vu.get(t),i=e=>Object.prototype.hasOwnProperty.call(n,e);try{return!!(r&&r.authority===t&&Object.isFrozen(t)&&t.schema===`peercompute.ulg.sph-dispersed-medium-optics-authority.v0`&&t.status===`sph-dispersed-medium-optics-authority-ready`&&Array.isArray(t.readyOpticalStateIds)&&Object.isFrozen(t.readyOpticalStateIds)&&t.readyOpticalStateRouteCount===t.readyOpticalStateIds.length&&t.readyOpticalStateIds.length===r.packed.readyOpticalStateIds.length&&t.readyOpticalStateIds.every((e,t)=>e===r.packed.readyOpticalStateIds[t])&&t.declarationMode===r.declarationMode&&t.initialReadyRowCount===r.initialReadyRowCount&&t.initialBlockedRowCount===r.initialBlockedRowCount&&t.initialReadyOpticalStateIds===r.initialReadyOpticalStateIds&&Array.isArray(t.initialReadyOpticalStateIds)&&Object.isFrozen(t.initialReadyOpticalStateIds)&&t.eligibleOpticalStateIds===r.eligibleOpticalStateIds&&Array.isArray(t.eligibleOpticalStateIds)&&Object.isFrozen(t.eligibleOpticalStateIds)&&t.eligibleOpticalStateRouteCount===r.eligibleOpticalStateRouteCount&&t.routeCatalogRowCount===r.routeCatalogRowCount&&t.routeCatalogSignature===r.routeCatalogSignature&&t.activeRouteCountAuthority===r.activeRouteCountAuthority&&r.active&&!r.destroyed&&!r.deviceLost&&r.upload.destroyed!==!0&&r.device===e&&I(r.buffer)===e&&Hu(r,r.upload,{requireParticleLineage:n.requireParticleLineage===!0})&&(!i(`upload`)||n.upload===r.upload)&&(!i(`buffer`)||n.buffer===r.buffer)&&(!i(`particleCount`)||n.particleCount===t.particleCount)&&(!i(`rowCount`)||n.rowCount===t.rowCount)&&(!i(`rowStrideFloats`)||n.rowStrideFloats===t.rowStrideFloats)&&(!i(`bufferByteLength`)||n.bufferByteLength===t.bufferByteLength)&&(!i(`particleLineage`)||Wu(r,n.particleLineage))&&(!i(`producerAdoptionDeclaration`)||n.producerAdoptionDeclaration===r.producerAdoptionDeclaration)&&Hu(r,r.upload,{requireParticleLineage:n.requireParticleLineage===!0})&&Uu(r,e))}catch{return!1}}function rd(e,{device:t,particleSourceFamily:n}={}){let r=yu.get(e);if(!r||r.upload!==e||!t||!n||!nd(t,r.authority,{upload:e,buffer:r.buffer,particleCount:r.particleCount,rowCount:r.rowCount,rowStrideFloats:r.rowStrideFloats,bufferByteLength:r.bufferByteLength,particleLineage:n,requireParticleLineage:!0})||!Qu(e,n)||!Hu(r,e,{requireParticleLineage:!0})||!Uu(r,t))throw TypeError(`dispersed-medium declaration snapshot requires one exact live sidecar and source family`);return Object.freeze({...Ru(r.packed,{allowDynamic:!0}),buffer:r.buffer})}function id(e){let t=yu.get(e);return!t||t.upload!==e?!1:Bu(t)}function ad(e){e.deviceLost=!0,Vu(e)}const od=`ulg.gas-constitutive.constant-cp.v1`;Object.freeze([`gammaRSpecificM2PerS2K`,`soundSpeedScale`,`cflMaxSoundSpeedMPerS`,`minGasSoundSpeedMPerS`]);function sd(e,t,{soundSpeedScale:n=1,cflMaxSoundSpeedMPerS:r=0,minGasSoundSpeedMPerS:i=40}={}){if(String(t?.name).toLowerCase()!==`gas`)return[0,0,0,0];let a=Number(e?.molarMassKgPerMol);if(!(a>0)||!Number.isFinite(a))throw RangeError(`Gas constitutive data requires a positive finite molar mass`);let o=8.314462618/a,s=Number(t?.cpJPerKgK),c=[(Number.isFinite(s)&&s>o?s/(s-o):1.33)*o,n,r,i].map(Math.fround);if(!cd(c))throw RangeError(`Invalid packed gas constitutive parameters`);return c}function cd(e){return e?.length===4&&Array.from(e).every(Number.isFinite)&&e[0]>0&&e[1]>=0&&e[2]>=0&&e[3]>=0&&(e[1]>0||e[2]>0||e[3]>0)}function ld(e,t){if(!cd(e)||!(t>0)||!Number.isFinite(t))return-1;let n=Math.fround(e[0]*Math.fround(t));if(!(n>0)||!Number.isFinite(n))return-1;let r=Math.sqrt(n),i=Math.fround(Math.max(e[2]>0?Math.min(r,e[2]):r*e[1],e[3]));return Number.isFinite(i)&&i>0?i:-1}function ud(e,t,n){if(!(e instanceof Float32Array)||!(t instanceof Float32Array)||!Number.isSafeInteger(n)||n<0||e.length<n*12||t.length!==n*4||typeof SharedArrayBuffer<`u`&&(e.buffer instanceof SharedArrayBuffer||t.buffer instanceof SharedArrayBuffer))throw TypeError(`Invalid gas constitutive phase/tail layout`);for(let r=0;r<n;r++){let n=t.subarray(r*4,r*4+4);if(e[r*12+7]===2?!cd(n):n.some(e=>e!==0))throw RangeError(`Invalid gas constitutive row ${r}`)}}function dd(e){let t=e?.phaseRecordCount,n=e?.records;if(!Number.isSafeInteger(t)||t<0||!(n instanceof Float32Array))throw TypeError(`Invalid mechanics phase layout`);if(e.gasConstitutiveSchema==null){if(n.length!==t*12||e.gasConstitutiveOffsetVec4!=null)throw RangeError(`Legacy mechanics table has an unrecognized tail`);return 0}if(e.gasConstitutiveSchema!==`ulg.gas-constitutive.constant-cp.v1`||n.length!==t*16||e.gasConstitutiveOffsetVec4!==t*3)throw RangeError(`Invalid mechanics gas constitutive tail`);return ud(n,n.subarray(t*12),t),e.gasConstitutiveOffsetVec4}function fd(e,{authenticatedCombinedLength:t=null}={}){let n=[`records`,`productPhaseRecords`,`reactionHeaders`,`reactantTermRecords`,`productTermRecords`,`gasProductRecords`,`atomTermRecords`,`spectatorTermRecords`],r=n.reduce((t,n)=>t+(e?.[n]?.length??0),0);if(e?.gasConstitutiveSchema==null){if(e?.gasConstitutiveRecords!=null||e?.gasConstitutiveOffsetVec4!=null)throw RangeError(`Unrecognized reaction gas constitutive tail`);if(e?.combinedRecords!=null&&(!(e.combinedRecords instanceof Float32Array)||e.combinedRecords.length!==r||e.combinedRecordCount!=null&&e.combinedRecordCount!==r/4))throw RangeError(`Legacy reaction table has an unrecognized tail`);return 0}let i=e.gasConstitutiveRecords;for(let t of n)if(!(t===`spectatorTermRecords`&&e[t]==null)&&!(e[t]instanceof Float32Array))throw TypeError(`Invalid reaction gas prefix`);let a=r+e.productPhaseCount*4,o=t??a;if(e.gasConstitutiveSchema!==`ulg.gas-constitutive.constant-cp.v1`||e.gasConstitutiveOffsetVec4!==r/4||!(e.combinedRecords instanceof Float32Array)||o<a||e.combinedRecords.length!==o||e.combinedRecordCount!==o/4||typeof SharedArrayBuffer<`u`&&e.combinedRecords.buffer instanceof SharedArrayBuffer)throw RangeError(`Invalid reaction gas constitutive tail`);ud(e.productPhaseRecords,i,e.productPhaseCount);for(let t=0;t<i.length;t++)if(!Object.is(i[t],e.combinedRecords[r+t]))throw RangeError(`Reaction gas constitutive tail differs from combined upload`);return e.gasConstitutiveOffsetVec4}const pd=Uint32Array.from([1116352408,1899447441,3049323471,3921009573,961987163,1508970993,2453635748,2870763221,3624381080,310598401,607225278,1426881987,1925078388,2162078206,2614888103,3248222580,3835390401,4022224774,264347078,604807628,770255983,1249150122,1555081692,1996064986,2554220882,2821834349,2952996808,3210313671,3336571891,3584528711,113926993,338241895,666307205,773529912,1294757372,1396182291,1695183700,1986661051,2177026350,2456956037,2730485921,2820302411,3259730800,3345764771,3516065817,3600352804,4094571909,275423344,430227734,506948616,659060556,883997877,958139571,1322822218,1537002063,1747873779,1955562222,2024104815,2227730452,2361852424,2428436474,2756734187,3204031479,3329325298]);function md(e,t){return e>>>t|e<<32-t}const hd=new Uint32Array(64);let gd=new Uint8Array(4096),_d=new DataView(gd.buffer);function vd(e){if(gd.length<e){let t=gd.length;for(;t<e;)t*=2;gd=new Uint8Array(t),_d=new DataView(gd.buffer)}return gd}function yd(e){return e.toString(16).padStart(8,`0`)}function bd(e){let t=e.length,n=t*8,r=Math.ceil((t+9)/64)*64,i=vd(r);i.set(e,0),i.fill(0,t,r),i[t]=128;let a=_d;a.setUint32(r-8,Math.floor(n/4294967296)),a.setUint32(r-4,n>>>0);let o=1779033703,s=3144134277,c=1013904242,l=2773480762,u=1359893119,d=2600822924,f=528734635,p=1541459225,m=hd;for(let e=0;e<r;e+=64){for(let t=0;t<16;t+=1)m[t]=a.getUint32(e+t*4);for(let e=16;e<64;e+=1){let t=m[e-15],n=m[e-2],r=md(t,7)^md(t,18)^t>>>3,i=md(n,17)^md(n,19)^n>>>10;m[e]=m[e-16]+r+m[e-7]+i>>>0}let t=o,n=s,r=c,i=l,h=u,g=d,_=f,v=p;for(let e=0;e<64;e+=1){let a=md(h,6)^md(h,11)^md(h,25),o=h&g^~h&_,s=v+a+o+pd[e]+m[e]>>>0,c=(md(t,2)^md(t,13)^md(t,22))+(t&n^t&r^n&r)>>>0;v=_,_=g,g=h,h=i+s>>>0,i=r,r=n,n=t,t=s+c>>>0}o=o+t>>>0,s=s+n>>>0,c=c+r>>>0,l=l+i>>>0,u=u+h>>>0,d=d+g>>>0,f=f+_>>>0,p=p+v>>>0}return yd(o)+yd(s)+yd(c)+yd(l)+yd(u)+yd(d)+yd(f)+yd(p)}function xd(e,t){if(!(e instanceof Uint8Array))throw TypeError(`authority fingerprint input must be Uint8Array bytes`);if(typeof t!=`string`||t.length<1)throw TypeError(`authority fingerprint label must be nonempty`);return`sha256:${t}:${bd(e)}`}function Sd(e,t=`typed-array-content-v1`){if(!ArrayBuffer.isView(e))throw TypeError(`authority fingerprint input must be a typed array`);let n=new Uint8Array(e.buffer,e.byteOffset,e.byteLength);return[e.constructor?.name||`TypedArray`,e.byteLength,xd(n,t)].join(`:`)}function Cd(e){if(!Array.isArray(e)||e.length===0)throw TypeError(`packResponseFunctionsForGpu needs at least one response function`);let t=[],n=[];for(let r of e){let e=r?.axes;if(!Array.isArray(e)||e.length<1||e.length>3)throw RangeError(`a GPU response function needs 1-3 axes`);let i=e.map(e=>e.degree+1);if(i.some(e=>!Number.isInteger(e)||e<1||e>32))throw RangeError(`each axis needs 1-32 Chebyshev terms`);let a=i.reduce((e,t)=>e*t,1);if(!r.coefficients||r.coefficients.length!==a)throw RangeError(`coefficient count ${r.coefficients?.length} does not match the axis terms (${a})`);let o=r.residuals?.relativeBound;if(!Number.isFinite(o)||o<0||!Number.isFinite(Math.fround(o)))throw RangeError(`a GPU response function needs a finite nonnegative residual bound`);if(!Array.from(r.coefficients).every(e=>Number.isFinite(e)&&Number.isFinite(Math.fround(e))))throw RangeError(`GPU response coefficients must remain finite in f32`);let s=Array(16).fill(0);s[0]=e.length,s[1]=n.length,i.forEach((e,t)=>{s[2+t]=e});for(let t=e.length;t<3;t+=1)s[2+t]=1;e.forEach((e,t)=>{let n=Math.fround(e.lo),r=Math.fround(e.hi),i=Math.fround(r-n),a=Math.fround(2/i);if(!Number.isFinite(e.lo)||!Number.isFinite(e.hi)||!Number.isFinite(i)||!(r>n)||!Number.isFinite(a)||!(a>0))throw RangeError(`GPU response domains and derivative scales must be representable in f32`);s[5+2*t]=n,s[6+2*t]=r}),s[11]=o,t.push(...s),n.push(...r.coefficients)}let r=4+t.length;if(r+n.length>=2**24)throw RangeError(`response function table exceeds exact f32 indexing`);let i=new Float32Array(r+n.length);return i[0]=e.length,i[1]=r,i.set(t,4),i.set(n,r),Object.freeze({schema:`peercompute.ulg.response-function-gpu-table.v1`,functionCount:e.length,data:i})}function wd(e=`rf_table`){return`
fn rf_finite(x: f32) -> bool { return abs(x) <= 3.4028234e38; }
fn rf_index(x: f32) -> bool { return x >= 0.0 && x < 16777216.0 && floor(x) == x; }

struct RfCoordinates {
  axes: u32,
  base: u32,
  terms: vec3<u32>,
  t: vec3<f32>,
  scale: vec3<f32>,
  ok: u32,
};

// Validate before integer casts or indexed reads. Pending GPU tables and
// malformed artifacts never acquire validity through robust out-of-bounds zeros.
fn rf_coordinates(index: u32, x: vec3<f32>) -> RfCoordinates {
  var out: RfCoordinates;
  let length = arrayLength(&${e});
  if (length < 4u) { return out; }
  let count_f = ${e}[0];
  let base_f = ${e}[1];
  if (!rf_index(count_f) || !rf_index(base_f)) { return out; }
  let count = u32(count_f);
  let table_base = u32(base_f);
  if (count > (length - 4u) / 16u
    || index >= count || table_base > length
    || table_base < 4u + count * 16u) { return out; }
  let r = 4u + index * 16u;
  let axes_f = ${e}[r];
  let offset_f = ${e}[r + 1u];
  if (!rf_index(axes_f) || axes_f < 1.0 || axes_f > 3.0 || !rf_index(offset_f)) { return out; }
  let axes = u32(axes_f);
  let offset = u32(offset_f);
  if (offset > length - table_base) { return out; }
  out.axes = axes;
  out.base = table_base + offset;
  for (var a = 0u; a < 3u; a = a + 1u) {
    let terms = ${e}[r + 2u + a];
    if (!rf_index(terms) || terms < 1.0 || terms > 32.0
      || (a >= axes && terms != 1.0)) { return RfCoordinates(); }
    out.terms[a] = u32(terms);
    if (a < axes) {
      let lo = ${e}[r + 5u + 2u * a];
      let hi = ${e}[r + 6u + 2u * a];
      let width = hi - lo;
      if (!rf_finite(lo) || !rf_finite(hi) || !rf_finite(width) || !(width > 0.0)
        || !rf_finite(x[a]) || !(x[a] >= lo && x[a] <= hi)) { return RfCoordinates(); }
      out.scale[a] = 2.0 / width;
      if (!rf_finite(out.scale[a]) || !(out.scale[a] > 0.0)) { return RfCoordinates(); }
      out.t[a] = clamp(2.0 * ((x[a] - lo) / width) - 1.0, -1.0, 1.0);
    }
  }
  let terms = out.terms.x * out.terms.y * out.terms.z;
  let bound = ${e}[r + 11u];
  if (terms > length - out.base || !rf_finite(bound) || bound < 0.0) { return RfCoordinates(); }
  out.ok = 1u;
  return out;
}

fn rf_clenshaw_1d_slice(base: u32, n: u32, t: f32) -> f32 {
  var b1 = 0.0;
  var b2 = 0.0;
  let two_t = 2.0 * t;
  for (var step = 0u; step + 1u < n; step = step + 1u) {
    let k = n - 1u - step;
    let b0 = two_t * b1 - b2 + ${e}[base + k];
    b2 = b1;
    b1 = b0;
  }
  return t * b1 - b2 + ${e}[base];
}

fn rf_clenshaw_2d_slice(base: u32, n1: u32, n2: u32, t1: f32, t2: f32) -> f32 {
  if (n1 == 1u) {
    return rf_clenshaw_1d_slice(base, n2, t2);
  }
  var b1 = 0.0;
  var b2 = 0.0;
  let two_t1 = 2.0 * t1;
  for (var step = 0u; step + 1u < n1; step = step + 1u) {
    let j = n1 - 1u - step;
    let c_j = rf_clenshaw_1d_slice(base + j * n2, n2, t2);
    let b0 = two_t1 * b1 - b2 + c_j;
    b2 = b1;
    b1 = b0;
  }
  return t1 * b1 - b2 + rf_clenshaw_1d_slice(base, n2, t2);
}

// Strict zero-stack nested Clenshaw evaluator: ok = 0 outside the fitted box
// (no extrapolation) or for a bad index. Avoids 384 B per-thread stack arrays.
fn rf_eval(index: u32, x_in: vec3<f32>) -> vec2<f32> {
  let coordinates = rf_coordinates(index, x_in);
  if (coordinates.ok == 0u) { return vec2<f32>(0.0); }
  let base = coordinates.base;
  let n0 = coordinates.terms.x;
  let n1 = coordinates.terms.y;
  let n2 = coordinates.terms.z;
  let t = coordinates.t;
  var sum = 0.0;
  if (n1 == 1u && n2 == 1u) {
    sum = rf_clenshaw_1d_slice(base, n0, t.x);
  } else if (n2 == 1u) {
    sum = rf_clenshaw_2d_slice(base, n0, n1, t.x, t.y);
  } else {
    let stride0 = n1 * n2;
    var b1 = 0.0;
    var b2 = 0.0;
    let two_tx = 2.0 * t.x;
    for (var step = 0u; step + 1u < n0; step = step + 1u) {
      let i = n0 - 1u - step;
      let c_i = rf_clenshaw_2d_slice(base + i * stride0, n1, n2, t.y, t.z);
      let b0 = two_tx * b1 - b2 + c_i;
      b2 = b1;
      b1 = b0;
    }
    sum = t.x * b1 - b2 + rf_clenshaw_2d_slice(base, n1, n2, t.y, t.z);
  }
  if (!rf_finite(sum)) { return vec2<f32>(0.0); }
  return vec2<f32>(sum, 1.0);
}

// Fast zero-stack 1-D Chebyshev evaluator: returns vec2(value, ok).
// Rejects non-1D slots (fail-closed) and out-of-box points.
fn rf_eval_1d(index: u32, x: f32) -> vec2<f32> {
  let c = rf_coordinates(index, vec3<f32>(x, 0.0, 0.0));
  if (c.ok == 0u || c.axes != 1u || c.terms.y != 1u || c.terms.z != 1u) { return vec2<f32>(0.0); }
  let val = rf_clenshaw_1d_slice(c.base, c.terms.x, c.t.x);
  if (!rf_finite(val)) { return vec2<f32>(0.0); }
  return vec2<f32>(val, 1.0);
}

// Fast zero-stack 1-D dual Clenshaw evaluator: returns vec3(value, df_dx, ok)
// in 6 scalar registers with consistent physical-axis derivative scaling.
fn rf_eval_1d_diff(index: u32, x: f32) -> vec3<f32> {
  let c = rf_coordinates(index, vec3<f32>(x, 0.0, 0.0));
  if (c.ok == 0u || c.axes != 1u || c.terms.y != 1u || c.terms.z != 1u) { return vec3<f32>(0.0); }
  let n = c.terms.x;
  let t = c.t.x;
  let two_t = 2.0 * t;
  var b1 = 0.0;
  var b2 = 0.0;
  var d1 = 0.0;
  var d2 = 0.0;
  for (var step = 0u; step + 1u < n; step = step + 1u) {
    let k = n - 1u - step;
    let b0 = two_t * b1 - b2 + ${e}[c.base + k];
    let d0 = 2.0 * b1 + two_t * d1 - d2;
    b2 = b1;
    b1 = b0;
    d2 = d1;
    d1 = d0;
  }
  let val = t * b1 - b2 + ${e}[c.base];
  let dval_dt = b1 + t * d1 - d2;
  let dval_dx = dval_dt * c.scale.x;
  if (!rf_finite(val) || !rf_finite(dval_dx)) { return vec3<f32>(0.0); }
  return vec3<f32>(val, dval_dx, 1.0);
}

// Fast zero-stack 2-D Chebyshev evaluator: returns vec2(value, ok).
fn rf_eval_2d(index: u32, x0: f32, x1: f32) -> vec2<f32> {
  let c = rf_coordinates(index, vec3<f32>(x0, x1, 0.0));
  if (c.ok == 0u || c.axes != 2u || c.terms.z != 1u) { return vec2<f32>(0.0); }
  let val = rf_clenshaw_2d_slice(c.base, c.terms.x, c.terms.y, c.t.x, c.t.y);
  if (!rf_finite(val)) { return vec2<f32>(0.0); }
  return vec2<f32>(val, 1.0);
}

struct RfBasisDifferential {
  value: array<f32, 32>,
  first: array<f32, 32>,
  second: array<f32, 32>,
};

fn rf_basis_differential(t: f32, n: u32) -> RfBasisDifferential {
  var out: RfBasisDifferential;
  out.value[0] = 1.0;
  if (n > 1u) { out.value[1] = t; out.first[1] = 1.0; }
  for (var k = 2u; k < n; k = k + 1u) {
    out.value[k] = 2.0 * t * out.value[k - 1u] - out.value[k - 2u];
    out.first[k] = 2.0 * out.value[k - 1u] + 2.0 * t * out.first[k - 1u] - out.first[k - 2u];
    out.second[k] = 4.0 * out.first[k - 1u] + 2.0 * t * out.second[k - 1u] - out.second[k - 2u];
  }
  return out;
}

struct RfDifferential {
  value: f32,
  gradient: vec3<f32>,
  hessian: mat3x3<f32>,
  ok: u32,
};

fn rf_scale_second(value: f32, first_scale: f32, second_scale: f32) -> f32 {
  // An explicit zero branch is necessary: GPU contraction can combine the
  // scales before multiplying a zero derivative, producing 0 * infinity.
  if (value == 0.0 || first_scale == 0.0 || second_scale == 0.0) { return 0.0; }
  return (value * first_scale) * second_scale;
}

fn rf_eval_differential(index: u32, x: vec3<f32>) -> RfDifferential {
  var out: RfDifferential;
  let c = rf_coordinates(index, x);
  if (c.ok == 0u) { return out; }
  let bx = rf_basis_differential(c.t.x, c.terms.x);
  let by = rf_basis_differential(c.t.y, c.terms.y);
  let bz = rf_basis_differential(c.t.z, c.terms.z);
  for (var i = 0u; i < c.terms.x; i = i + 1u) {
    for (var j = 0u; j < c.terms.y; j = j + 1u) {
      for (var k = 0u; k < c.terms.z; k = k + 1u) {
        let a = ${e}[c.base + (i * c.terms.y + j) * c.terms.z + k];
        out.value += a * bx.value[i] * by.value[j] * bz.value[k];
        out.gradient += a * vec3<f32>(bx.first[i] * by.value[j] * bz.value[k],
          bx.value[i] * by.first[j] * bz.value[k], bx.value[i] * by.value[j] * bz.first[k]);
        out.hessian[0][0] += a * bx.second[i] * by.value[j] * bz.value[k];
        out.hessian[1][1] += a * bx.value[i] * by.second[j] * bz.value[k];
        out.hessian[2][2] += a * bx.value[i] * by.value[j] * bz.second[k];
        out.hessian[0][1] += a * bx.first[i] * by.first[j] * bz.value[k];
        out.hessian[0][2] += a * bx.first[i] * by.value[j] * bz.first[k];
        out.hessian[1][2] += a * bx.value[i] * by.first[j] * bz.first[k];
      }
    }
  }
  out.gradient *= c.scale;
  for (var column = 0u; column < 3u; column += 1u) {
    for (var row = 0u; row < 3u; row += 1u) {
      out.hessian[column][row] = rf_scale_second(out.hessian[column][row], c.scale[row], c.scale[column]);
    }
    if (!all(abs(out.hessian[column]) <= vec3<f32>(3.4028234e38))) { return RfDifferential(); }
  }
  out.hessian[1][0] = out.hessian[0][1];
  out.hessian[2][0] = out.hessian[0][2];
  out.hessian[2][1] = out.hessian[1][2];
  if (!rf_finite(out.value) || !all(abs(out.gradient) <= vec3<f32>(3.4028234e38))) { return RfDifferential(); }
  out.ok = 1u;
  return out;
}
`}Object.freeze([`density`,`soundSpeed`,`dynamicViscosity`,`thermalConductivity`,`acousticImpedance`,`volumetricHeatCapacity`]),Object.freeze([200,1200]),Object.freeze([2e4,5e5]);const Td=`peercompute.ulg.mls-mpm-mechanics-material-table.v0`,Ed=`peercompute.ulg.mls-mpm-mechanics-material-bank-warm-input-consumer.v0`,Dd=m.length,Od=Object.freeze({disabled:0,taitCondensed:1,gasLinearized:2,mieGruneisenShock:3}),kd=Object.freeze({ready:1,missingPhase:255});function Ad(e,t=0){let n=Number(e);return Number.isFinite(n)?n:t}function jd(e){if(Number.isFinite(e?.temperatureK))return e.temperatureK;if(Array.isArray(e?.temperatureRange)&&e.temperatureRange.length>=2){let t=Ad(e.temperatureRange[0],293.15);return(t+Ad(e.temperatureRange[1],t))/2}return 293.15}function Md(e,t){let n=String(t?.name||``).toLowerCase();if(n===`gas`){let n=Ad(e?.molarMassKgPerMol,0);if(!(n>0))return 0;let r=8.314462618/n,i=Ad(t?.cpJPerKgK,0),a=i>r?i/(i-r):1.33;return Math.sqrt(Math.max(a*r*jd(t),0))}let r=Ad(t?.bulkModulusPa,0),i=n===`solid`?Ad(t?.shearModulusPa,0):0,a=Ad(t?.densityKgPerM3,0);return r>0&&a>0?Math.sqrt((r+4/3*i)/a):0}function Nd(e,t,{soundSpeedScale:n=1,cflMaxSoundSpeedMPerS:r=0,liquidCflMaxSoundSpeedMPerS:i=0}={}){let a=String(t?.name||``).toLowerCase(),o=Ad(i,0),s=o>0&&a!==`solid`&&a!==`gas`?o:Ad(r,0);if(!(s>0))return Ad(n,1);let c=Md(e,t);return c>0?Math.min(1,s/c):1}function Pd(e,t,n,r=null){if(e?.schema!==`peercompute.ulg.mls-mpm-mechanics-material-table.v0`)throw TypeError(`Expected an MLS-MPM mechanics material table`);for(let i=0;i<e.phaseRecordCount;i+=1){let a=i*Dd;if(e.records[a]===t&&e.records[a+1]===n)return{restDensityKgPerM3:e.records[a+2],effectiveBulkModulusPa:e.records[a+3],shearModulusPa:e.records[a+4],lameLambdaPa:e.records[a+5],soundSpeedMPerS:r!==null&&e.records[a+7]===2&&e.gasConstitutiveSchema===`ulg.gas-constitutive.constant-cp.v1`?ld(e.records.subarray(e.gasConstitutiveOffsetVec4*4+i*4,e.gasConstitutiveOffsetVec4*4+i*4+4),r):e.records[a+6],eosModelId:e.records[a+7],solidFlag:e.records[a+8],status:e.records[a+9],dynamicViscosityPaS:e.records[a+10],surfaceTensionNPerM:e.records[a+11]}}return{restDensityKgPerM3:0,effectiveBulkModulusPa:0,shearModulusPa:0,lameLambdaPa:0,soundSpeedMPerS:0,eosModelId:Od.disabled,solidFlag:0,status:kd.missingPhase,dynamicViscosityPaS:0,surfaceTensionNPerM:0}}var Fd=e({MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS:()=>Ac,MLS_MPM_GPU_PARTICLE_MECHANICS_ROW_LAYOUT:()=>o,MLS_MPM_PARTICLE_SEPARATION_RELAXATION_DEFAULT:()=>Id,MLS_MPM_PARTICLE_SEPARATION_VELOCITY_DAMPING_DEFAULT:()=>0,SPH_EXACT_ENERGY_ROWS_SCHEMA:()=>lp,SPH_GPU_PARTICLE_IDENTITY_ROW_LAYOUT:()=>p,SPH_GPU_PARTICLE_IDENTITY_UINTS:()=>kc,SPH_GPU_PARTICLE_STATE_FLOATS:()=>Dc,SPH_GPU_PARTICLE_STATE_ROW_LAYOUT:()=>n,SPH_GPU_PARTICLE_STATUS:()=>Rd,SPH_GPU_PARTICLE_THERMO_FLOATS:()=>Oc,SPH_GPU_PARTICLE_THERMO_ROW_LAYOUT:()=>i,SPH_GPU_RENDER_DOMAIN_ID_MAX:()=>sf,SPH_LEDGER_PARCEL_FAMILY_SCHEMA:()=>rp,ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SCHEMA:()=>r,ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SET_SCHEMA:()=>d,ULG_SPH_GPU_PARTICLE_BUFFER_SCHEMA:()=>u,ULG_SPH_GPU_PARTICLE_BUFFER_SET_SCHEMA:()=>l,ULG_SPH_GPU_PARTICLE_DISPERSED_MEDIUM_OPTICS_TOPOLOGY_EPOCH_TRANSITION_SCHEMA:()=>ef,ULG_SPH_GPU_PARTICLE_IDENTITY_BUFFER_SCHEMA:()=>a,abandonSphExactMassSpatialContinuation:()=>Bp,acquireSphParticleExactMassRead:()=>mp,activateSphExactMassSpatialContinuation:()=>zp,adoptSphGpuParticleDispersedMediumOpticsSidecar:()=>qf,advanceExactParentSphDispersedMediumOpticsTopologyEpoch:()=>Xf,assertSphLegacyMassPathAllowed:()=>Vp,beginSphGpuParticleUploadLedgerParcelsBorrow:()=>np,bindSphExactMassChainPrivateContinuation:()=>wp,bindSphExactMassChainPublication:()=>Tp,bindSphExactMassFusedSequenceContinuation:()=>Mp,bindSphExactMassFusedTerminalContinuation:()=>jp,bindSphExactMassPostMechanicsContinuation:()=>Cp,bindSphExactMassResidualMechanicsSource:()=>vp,buildMlsMpmGpuParticleBuffers:()=>Up,buildSphGpuParticleBuffers:()=>kf,canRetireSphExactMassContinuationInsideBurst:()=>Dp,cloneSphGpuParticleUploadWithoutDispersedMediumOptics:()=>of,decodeMlsMpmGpuParticleRows:()=>$p,decodeSphGpuParticleRows:()=>Zp,destroyMlsMpmGpuParticleBuffers:()=>qp,destroySphGpuParticleBuffers:()=>Yp,ensureSphGpuParticleBufferSetBorrowLifecycle:()=>Jf,exactParentSphDispersedMediumOpticsTopologyEpochTransitionMatches:()=>Zf,forkSphParticleExactMassRead:()=>hp,markSphExactMassDerivedBuffers:()=>bp,markSphExactMassHistoryDerivedBuffers:()=>Sp,markSphExactMassPlacementDerivedBuffers:()=>xp,mlsMpmGpuParticleUploadMatchesDevice:()=>Gp,registerTopologyStableSphDispersedMediumOpticsSourceFamilyContinuation:()=>Yf,releaseOrDestroyPooledParticleBuffer:()=>Kp,releaseSphExactMassChainImmediatePredecessor:()=>Ep,releaseSphParticleExactMassRead:()=>gp,renderDomainIdentityForSphParticle:()=>df,resolveSphResidualMechanicsSourceRead:()=>yp,retireSphExactMassChainPrivateContinuation:()=>Op,retireSphGpuParticleBufferSetDispersedMediumOptics:()=>zf,runMlsMpmGpuParticleBufferSetCleanupAfterBorrows:()=>Fp,runSphGpuParticleBufferSetCleanupAfterBorrows:()=>$f,sphGpuIdentityValueMaxForBuffer:()=>cf,sphGpuParticleStateHasGasCandidateIndication:()=>Qp,sphGpuParticleUploadAdvertisesDispersedMediumOptics:()=>af,sphGpuParticleUploadAdvertisesExactMass:()=>sp,sphGpuParticleUploadDispersedMediumOpticsMatchesSourceBuffers:()=>Rf,sphGpuParticleUploadExactEnergyRows:()=>ap,sphGpuParticleUploadExactMassBuffer:()=>op,sphGpuParticleUploadLedgerParcels:()=>tp,sphGpuParticleUploadMatchesDevice:()=>Hp,sphParticleStateRequiresExplicitIdentity:()=>ff,transferMlsMpmGpuAuxiliaryRetirementOwnership:()=>Ip,transferSphGpuParticleBufferSetDispersedMediumOpticsOwnership:()=>Qf,uploadMlsMpmGpuParticleBuffers:()=>Wp,uploadSphGpuParticleBuffers:()=>ep,uploadSphGpuParticleDispersedMediumOpticsSidecar:()=>Kf,validateSphExactMassSpatialCommit:()=>Rp,validateSphParticleExactMassRead:()=>_p});const Id=.22,Ld=0,Rd=Object.freeze({ready:1,energyClampedLow:2,energyClampedHigh:3,splitSpareReserved:252,reactionProductReserved:253,phaseCompanionReserved:254,missingMaterialProperties:255}),zd=[`solid`,`liquid`,`gas`,`plasma`],Bd=Object.freeze({disabled:0,taitCondensed:1,gasLinearized:2}),Vd={COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128},Hd=new WeakMap,Z=new WeakMap,Ud=new WeakSet,Wd=new WeakMap,Gd=new WeakMap,Kd=new WeakSet,qd=[`status`,`sourceSchema`,`particleCount`,`phaseCarrierPlan`,`storageGeneration`,`physicsTick`,`physicsSubstep`,`positionEpoch`,`topologyEpoch`,`chartEpoch`,`levelEpoch`,`supportEpoch`,`stateStrideBytes`,`thermoStrideBytes`,`identityStrideBytes`,`identitySchema`,`identityRevision`,`stateBufferByteLength`,`thermoBufferByteLength`,`identityBufferByteLength`],Jd=new WeakMap,Yd=new WeakMap;function Xd(e){let t=Math.max(0,Math.round(Number(e.step)||0)),n=(t,n)=>Number.isInteger(Number(e[t]))?Number(e[t]):n;return{...e.storageGeneration==null?{}:{storageGeneration:e.storageGeneration},physicsTick:n(`physicsTick`,t),physicsSubstep:n(`physicsSubstep`,0),positionEpoch:n(`positionEpoch`,t),topologyEpoch:n(`topologyEpoch`,0),chartEpoch:n(`chartEpoch`,0),levelEpoch:n(`levelEpoch`,t),supportEpoch:n(`supportEpoch`,t)}}const Zd=new WeakSet,Qd=new WeakMap,$d=Object.freeze([`dispersedMediumOptics`,`dispersedMediumOpticsAuthority`,`dispersedMediumOpticsBuffer`,`dispersedMediumOpticsRowCount`,`dispersedMediumOpticsRowStrideFloats`,`dispersedMediumOpticsBufferByteLength`,`ownsDispersedMediumOpticsBuffer`]),ef=`peercompute.ulg.sph-particle-dispersed-medium-optics-topology-epoch-transition.v0`;function tf(){return Object.freeze({})}function nf(e,t){if(!t||t.ownsBuffer!==!0)return!0;let n=Yd.get(t.upload);return n?n.owner===e:(Yd.set(t.upload,{owner:e,generation:tf()}),!0)}function rf(e,t){let n=t&&Yd.get(t.upload);return!n||n.owner!==e?!1:(n.owner=null,n.generation=tf(),!0)}function af(e){let t=e=>e!=null&&!(typeof e==`number`&&e===0);return!!(e?.dispersedMediumOptics!=null||e?.dispersedMediumOpticsAuthority!=null||e?.dispersedMediumOpticsBuffer!=null||t(e?.dispersedMediumOpticsRowCount)||t(e?.dispersedMediumOpticsRowStrideFloats)||t(e?.dispersedMediumOpticsBufferByteLength)||e?.ownsDispersedMediumOpticsBuffer===!0)}function of(e){if(!e||typeof e!=`object`)throw TypeError(`Core SPH particle upload cloning requires one source upload object`);let t={...e};for(let e of $d)delete t[e];return t}const sf=16777215;function cf(e){let t=e&&Hd.get(e);return Number.isInteger(t)&&t>=0&&t<=4294967295?t:null}function Q(e,t=0){let n=Number(e);return Number.isFinite(n)?n:t}function lf(e,{particleIndex:t=null}={}){let n=Number(e);if(!Number.isFinite(n)||n<=0)return 0;let r=Math.round(n);if(r>16777215){let e=t==null?``:` for particle ${t}`;throw RangeError(`render domain id${e} exceeds the exact GPU render range (${sf})`)}return r}function uf(e){let t=String(e?.role??e?.legacyRole??``).trim().toLowerCase();return t===`base`?{renderDomainId:1,renderDomainKey:`base`}:t===`drop`?{renderDomainId:2,renderDomainKey:`drop`}:{renderDomainId:0,renderDomainKey:null}}function df(e,t=null){let n=e?.initialBodyDomainId??e?.renderDomainId;if(n!=null){let r=lf(n,{particleIndex:t});return{renderDomainId:r,renderDomainKey:r>0?e?.initialBodyId??e?.renderDomainKey??null:null,source:e?.initialBodyDomainId==null?`particle-render-domain-id`:`initial-body-domain-id`}}let r=uf(e);return{...r,source:r.renderDomainId>0?`legacy-particle-role`:`unassigned`}}function ff(e=null){if(e?.identityRequired===!0)return!0;let t=Math.max(0,Math.round(Q(e?.particleCount,0))),n=e?.identity;if(n instanceof Uint32Array){let e=Math.min(t,n.length);for(let t=0;t<e;t+=1)if(n[t]>2)return!0}if((Array.isArray(e?.metadata)?e.metadata:[]).some(e=>e?.renderDomainId>0&&e?.renderDomainIdentitySource!==`legacy-particle-role`&&e?.renderDomainIdentitySource!==`unassigned`))return!0;let r=e?.renderDomainKeys;return r&&typeof r==`object`?Object.entries(r).some(([e,t])=>String(e)===`1`&&String(t)===`base`||String(e)===`2`&&String(t)===`drop`?!1:Number(e)>0):!1}function pf(e,t={}){let n=2166136261,r=e=>{n^=e&255,n=Math.imul(n,16777619)>>>0};if(e instanceof Uint32Array)for(let t of e)r(t),r(t>>>8),r(t>>>16),r(t>>>24);for(let[e,n]of Object.entries(t).sort((e,t)=>Number(e[0])-Number(t[0]))){let t=`${e}:${n};`;for(let e=0;e<t.length;e+=1){let n=t.charCodeAt(e);r(n),r(n>>>8)}}return`fnv1a32:${e?.length??0}:${n.toString(16).padStart(8,`0`)}`}function mf(e,t){return!t||!e?null:t[e]??t[String(e).toLowerCase()]??t[String(e).toUpperCase()]??null}function hf(e,t,n,r=null){if(r?.phaseCaloric===!0)return r.restDensityKgPerM3;let i=Q(n.restDensityKgPerM3,0);if(i>0)return i;let a=e?.phases?.find(e=>e.name===t),o=e?.phases?.find(e=>e.densityKgPerM3>0);return Q(a?.densityKgPerM3??o?.densityKgPerM3,0)}function gf(e,t){let n=Q(e.massKg,0),r=Q(t?.molarMassKgPerMol,0);return n>0&&r>0?n/r*602214076e15:0}function _f(){return[1,0,0,0,1,0,0,0,1]}function vf(){return[0,0,0,0,0,0,0,0,0]}function yf(e,t){return(e&&e.length===9?Array.from(e):t).map(e=>Q(e,0))}function bf(e,t,n=null){return n?+!!n.solid:e.mpmSolid===!0?1:e.mpmSolid===!1?0:+(t?.stablePhase===`solid`)}function xf(e,t){return t?e?.clamped===`low`?Rd.energyClampedLow:e?.clamped===`high`?Rd.energyClampedHigh:Rd.ready:Rd.missingMaterialProperties}function Sf(e,t,n){return e?.phaseCompanionSlot===!0?Rd.phaseCompanionReserved:e?.spareProductSlot===!0&&!(Q(e?.massKg,0)>0)?Rd.reactionProductReserved:e?.spareSplitSlot===!0&&!(Q(e?.massKg,0)>0)?Rd.splitSpareReserved:xf(t,n)}function Cf(e){return zd.map(t=>Q(e?.phaseFractions?.[t],0))}function wf(e,t){return t?zo(t,Q(e.specificInternalEnergyJPerKg,0)):{temperatureK:0,stablePhase:`unknown`,phaseFractions:{},clamped:null}}function Tf(e,t){return e?.phases?.length?e.phases.find(e=>e.name===t)||e.phases[0]:null}function Ef(e,{soundSpeedScale:t,cflMaxSoundSpeedMPerS:n,minGasSoundSpeedMPerS:r,viscosityEnabled:i,mlsMpmArtificialViscosityAlpha:a,viscosityLengthM:o,liquidWallDampingAlpha:s,liquidWallDampingDistanceM:c}={}){let l=e?.gpuMechanics||{},u=e?.physicalLawGroups||l.physicalLawGroups||{},d=!!(i??u.viscosity);return{soundSpeedScale:Q(t??l.soundSpeedScale,1),cflMaxSoundSpeedMPerS:Q(n??l.cflMaxSoundSpeedMPerS,0),liquidCflMaxSoundSpeedMPerS:Q(l.liquidCflMaxSoundSpeedMPerS,0),minGasSoundSpeedMPerS:Q(r??l.minGasSoundSpeedMPerS,40),viscosityEnabled:d,mlsMpmArtificialViscosityAlpha:Q(a??l.mlsMpmArtificialViscosityAlpha,.04),viscosityLengthM:Q(o??l.gridSpacingM??e?.smoothingLengthM,0),liquidWallDampingAlpha:d?Q(s??l.mlsMpmLiquidWallDampingAlpha,0):0,liquidWallDampingDistanceM:Q(c??l.mlsMpmLiquidWallDampingDistanceM,0),particleSeparationRelaxation:Q(l.mlsMpmParticleSeparationRelaxation,Id),particleSeparationVelocityDamping:Math.min(Math.max(Q(l.mlsMpmParticleSeparationVelocityDamping,0),0),1)}}function Df(e,t,{restDensityKgPerM3:n,soundSpeedMPerS:r,viscosityEnabled:i,mlsMpmArtificialViscosityAlpha:a,viscosityLengthM:o}={}){return i?Math.max(Q(t?.dynamicViscosityPaS,0),0):0}function Of(e,t,n,r){if(!t)return{solid:!1,effectiveBulkModulusPa:0,shearModulusPa:0,lameLambdaPa:0,soundSpeedMPerS:0,eosModelId:Bd.disabled,constitutiveStatus:Rd.missingMaterialProperties,dynamicViscosityPaS:0,surfaceTensionNPerM:0};let i=n?.stablePhase||`liquid`,a=Tf(t,i),o=Nd(t,a,{soundSpeedScale:Q(r.soundSpeedScale,1),cflMaxSoundSpeedMPerS:Q(r.cflMaxSoundSpeedMPerS,0),liquidCflMaxSoundSpeedMPerS:Q(r.liquidCflMaxSoundSpeedMPerS,0)}),s=o*o,c=Q(a?.densityKgPerM3??e.restDensityKgPerM3,0),l=Q(a?.bulkModulusPa,0),u=i===`solid`?Q(a?.shearModulusPa,0):0;if(i===`gas`){let e=ld(sd(t,a,r),n?.temperatureK);if(!(e>0))throw RangeError(`Invalid initial gas constitutive temperature`);return{solid:!1,effectiveBulkModulusPa:0,shearModulusPa:0,lameLambdaPa:0,soundSpeedMPerS:e,eosModelId:Bd.gasLinearized,constitutiveStatus:Rd.ready,dynamicViscosityPaS:Df(i,a,{restDensityKgPerM3:c,soundSpeedMPerS:e,viscosityEnabled:r.viscosityEnabled,mlsMpmArtificialViscosityAlpha:r.mlsMpmArtificialViscosityAlpha,viscosityLengthM:r.viscosityLengthM}),surfaceTensionNPerM:0}}let d=l*s,f=u*s,p=c>0&&d>0?Math.sqrt(d/c):0;return{solid:i===`solid`&&f>0,effectiveBulkModulusPa:d,shearModulusPa:f,lameLambdaPa:i===`solid`?Math.max((l-2/3*u)*s,0):0,soundSpeedMPerS:p,eosModelId:d>0?Bd.taitCondensed:Bd.disabled,constitutiveStatus:Rd.ready,dynamicViscosityPaS:Df(i,a,{restDensityKgPerM3:c,soundSpeedMPerS:p,viscosityEnabled:r.viscosityEnabled,mlsMpmArtificialViscosityAlpha:r.mlsMpmArtificialViscosityAlpha,viscosityLengthM:r.viscosityLengthM}),surfaceTensionNPerM:r.surfaceTensionEnabled?Math.max(Q(a?.surfaceTensionNPerM,0),0):0}}function kf(e,{materialProperties:t={},initialParticleSpacing:r=null,condensableThermodynamicsByMaterial:o={},exactMass:s=null}={}){if(!e?.particles||!Array.isArray(e.particles))throw TypeError(`buildSphGpuParticleBuffers requires a SPH state with particles`);let c=e.particles.length,l=Ho(e.phaseCarrierPlan,c),d=pl(e);if(s&&d&&(s.format.wordCount!==d.format.wordCount||s.format.quantumExponent!==d.format.quantumExponent||(s.initialQuantities??!1)!==d.initialQuantities||(s.energyLedger??!1)!==d.energyLedger||s.reference!==d.reference))throw TypeError(`Exact mass options conflict with the cold scene declaration`);if(s?.massWords!==void 0&&d?.massWords!==void 0&&(s.massWords.length!==d.massWords.length||Array.from(s.massWords).some((e,t)=>e!==d.massWords[t])))throw TypeError(`Exact mass options conflict with the cold scene word inventory`);let f=gl(e,d?.massWords===void 0?s??d:{...s??d,massWords:d.massWords}),m=new Float32Array(c*Dc),h=new Float32Array(c*Oc),g=new Uint32Array(c*kc),_={},v=[],y=Q(e.smoothingLengthM,0),b=as(t,o);for(let n=0;n<c;n+=1){let r=f?{...e.particles[n],massKg:vl(f,n)}:e.particles[n],i=r.material||`unknown`,a=mf(i,t),o=b(r)??wf(r,a),s=o.stablePhase||`unknown`,c=Cf(o),l=n*Dc,u=n*Oc,d=n*kc,p=df(r,n);m.set([Q(r.x?.[0]),Q(r.x?.[1]),Q(r.x?.[2]),f?vl(f,n):Q(r.massKg),Q(r.v?.[0]),Q(r.v?.[1]),Q(r.v?.[2]),Q(r.specificInternalEnergyJPerKg)],l);let x=Sf(r,o,a);if(h.set([a?yo(i):0,uo(s),Q(o.temperatureK),hf(a,s,r,o),c[0],c[1],c[2],c[3],y,gf(r,a),x,Q(r.visualRestParticleRadiusM??r.visualParticleRadiusM??r.restParticleRadiusM??r.particleRadiusM,0)],u),g[d]=p.renderDomainId,p.renderDomainId>0&&p.renderDomainKey!=null){let e=String(p.renderDomainKey),t=_[p.renderDomainId];if(t!=null&&t!==e)throw RangeError(`render domain id ${p.renderDomainId} maps to both "${t}" and "${e}"`);_[p.renderDomainId]=e}v.push({id:r.id??`p${n}`,material:i,materialId:a?yo(i):0,...f?.initialQuantities?{molarMassBits:new Uint32Array(new Float32Array([a?.molarMassKgPerMol??0]).buffer)[0],initialPhaseReferenceMatchesMass:r.phaseVolumeReferenceMassKg==null||r.phaseVolumeReferenceMassKg===r.massKg}:{},phase:s,phaseId:uo(s),status:x,spareProductSlot:r.spareProductSlot===!0,...r.spareSplitSlot===!0?{spareSplitSlot:!0}:{},phaseCompanionSlot:r.phaseCompanionSlot===!0,phaseCarrierPrimaryIndex:Number.isSafeInteger(r.phaseCarrierPrimaryIndex)?r.phaseCarrierPrimaryIndex:null,phaseCarrierCompanionIndex:Number.isSafeInteger(r.phaseCarrierCompanionIndex)?r.phaseCarrierCompanionIndex:null,phaseCarrierLineageIndex:Number.isSafeInteger(r.phaseCarrierLineageIndex)?r.phaseCarrierLineageIndex:null,phaseCarrierLane:Number.isSafeInteger(r.phaseCarrierLane)?r.phaseCarrierLane:null,phaseCarrierTargetPhaseId:Number.isSafeInteger(r.phaseCarrierTargetPhaseId)?r.phaseCarrierTargetPhaseId:null,initialBodyId:r.initialBodyId??null,initialBodyDomainId:lf(r.initialBodyDomainId,{particleIndex:n}),renderDomainId:p.renderDomainId,renderDomainKey:p.renderDomainKey,renderDomainIdentitySource:p.source})}let x=Ua(r?.materialPropertyBankWarmInputs),S=Wa(r),C=zu(e.particles);return _l({schema:u,status:`cpu-derived-gpu-buffer-ready`,...Xd(e),...b.signature?{phaseCaloricInitializationSignature:b.signature}:{},particleCount:c,dimension:e.dimension??3,step:e.step??0,time:e.time??0,smoothingLengthM:y,phaseIds:{...io},stateLayout:[...n],thermoLayout:[...i],identitySchema:a,identityLayout:[...p],stateStrideFloats:Dc,thermoStrideFloats:Oc,identityStrideUints:kc,stateStrideBytes:Dc*Float32Array.BYTES_PER_ELEMENT,thermoStrideBytes:Oc*Float32Array.BYTES_PER_ELEMENT,identityStrideBytes:kc*Uint32Array.BYTES_PER_ELEMENT,identityBufferByteLength:Math.max(Uint32Array.BYTES_PER_ELEMENT,c*kc*Uint32Array.BYTES_PER_ELEMENT),state:m,thermo:h,identity:g,identityRequired:v.some(e=>e.renderDomainId>0&&e.renderDomainIdentitySource!==`legacy-particle-role`&&e.renderDomainIdentitySource!==`unassigned`),renderDomainKeys:_,identityRevision:pf(g,_),cpuIdentityStale:!1,metadata:v,phaseCarrierPlan:l,dispersedMediumOptics:C,materialPropertyBankWarmInputTable:x,materialPropertyBankParticleSizeTable:S,scientificValidation:!1,sphValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1,...e.ledgerParcels&&f?.energyLedger?{ledgerParcels:e.ledgerParcels}:{},...e.rigidBodies?{rigidBodies:e.rigidBodies}:{},...e.deformableSolidSurfaces?{deformableSolidSurfaces:e.deformableSolidSurfaces}:{},...e.thermalDormancy?{thermalDormancy:e.thermalDormancy}:{},...e.reactionDormancy?{reactionDormancy:e.reactionDormancy}:{},...e.thermalPotentialEnabled===!0?{thermalPotentialEnabled:!0}:{}},f)}function Af(e,t,n,{copySource:r=!1}={}){let i=Math.max(4,n.byteLength),a=e.createBuffer({label:t,size:i,usage:Vd.STORAGE|Vd.COPY_DST|(r?Vd.COPY_SRC:0)});return n.byteLength>0&&e.queue.writeBuffer(a,0,n),F(a,e)}function jf(e,t,n){return n?.byteLength>0?Af(e,t,n):null}function Mf(e){let t=e?.particleCount,n=e?.topologyEpoch,r=typeof e?.identityRevision==`string`?e.identityRevision:``,i=e?.identityBuffer??null;return!Number.isSafeInteger(t)||t<=0||!Number.isSafeInteger(n)||n<0||n>4294967295||r.length===0||typeof i!=`object`&&typeof i!=`function`||i===null?null:{particleCount:t,topologyEpoch:n,identityRevision:r,identityBuffer:i}}function Nf(e,t=null){let n=Mf(e),r=e?.stateBuffer??null,i=e?.thermoBuffer??null,a=t??I(r);return e?.status!==`webgpu-uploaded`||e.destroyed===!0||!n||!r||!i||!a||I(r)!==a||I(i)!==a||I(n.identityBuffer)!==a?null:{device:a,stateBuffer:r,thermoBuffer:i,identityBuffer:n.identityBuffer,particleCount:n.particleCount,topologyEpoch:n.topologyEpoch,identityRevision:n.identityRevision}}function Pf(e,t,{label:n,particleLineage:r,stateBuffer:i,thermoBuffer:a}){let o=Object.freeze(Object.create(null)),s=Gu(e,t,{...n==null?{}:{label:n},particleLineage:r,particleSourceFamily:{...r,stateBuffer:i,thermoBuffer:a},particleSourceFamilyRegistrar:o});return Jd.set(s,o),s}function Ff(e,t=null,{requireNewOwnerEligible:n=!1}={}){if(!af(e))return null;let r=e?.dispersedMediumOptics??null,i=Mf(e),a=e?.stateBuffer??null,o=e?.thermoBuffer??null,s=t??I(r?.buffer);return!r||!i||!a||!o||!s||typeof e.ownsDispersedMediumOpticsBuffer!=`boolean`||e.dispersedMediumOpticsAuthority!==r.authority||e.dispersedMediumOpticsBuffer!==r.buffer||e.dispersedMediumOpticsRowCount!==r.rowCount||e.dispersedMediumOpticsRowStrideFloats!==r.rowStrideFloats||e.dispersedMediumOpticsBufferByteLength!==r.bufferByteLength||n&&!ed(r)||!Zu(r,i)||!nd(s,r.authority,{upload:r,buffer:r.buffer,particleCount:i.particleCount,rowCount:r.rowCount,rowStrideFloats:r.rowStrideFloats,bufferByteLength:r.bufferByteLength,particleLineage:i,requireParticleLineage:!0})?!1:{upload:r,authority:r.authority,buffer:r.buffer,rowCount:r.rowCount,rowStrideFloats:r.rowStrideFloats,bufferByteLength:r.bufferByteLength,stateBuffer:a,thermoBuffer:o,identityBuffer:i.identityBuffer,particleCount:i.particleCount,topologyEpoch:i.topologyEpoch,identityRevision:i.identityRevision,ownsBuffer:e.ownsDispersedMediumOpticsBuffer}}function If(e,t=null,n={}){let r=Ff(e,t,n);return r&&(Qu(r.upload,r)?r:!1)}function $(e,t,n=null){let r=Nf(e,n??t?.device??null);if(!r||r.device!==t?.device||r.stateBuffer!==t.stateBuffer||r.thermoBuffer!==t.thermoBuffer||r.identityBuffer!==t.identityBuffer||r.particleCount!==t.particleCount||r.topologyEpoch!==t.topologyEpoch||r.identityRevision!==t.identityRevision)return!1;let i=t?.dispersedMediumOptics??null,a=af(e);if(!i)return a===!1;let o=If(e,n);return!!(o&&o.upload===i.upload&&o.authority===i.authority&&o.buffer===i.buffer&&o.rowCount===i.rowCount&&o.rowStrideFloats===i.rowStrideFloats&&o.bufferByteLength===i.bufferByteLength&&o.stateBuffer===i.stateBuffer&&o.thermoBuffer===i.thermoBuffer&&o.identityBuffer===i.identityBuffer&&o.particleCount===i.particleCount&&o.topologyEpoch===i.topologyEpoch&&o.identityRevision===i.identityRevision&&o.ownsBuffer===i.ownsBuffer)}function Lf(e,t,n=null){let r=Nf(e,n??t?.device??null),i=t?.dispersedMediumOptics??null;return!r||!i||r.device!==t?.device||r.stateBuffer!==t.stateBuffer||r.thermoBuffer!==t.thermoBuffer||r.identityBuffer!==t.identityBuffer||r.particleCount!==t.particleCount||r.identityRevision!==t.identityRevision||i.stateBuffer!==t.stateBuffer||i.thermoBuffer!==t.thermoBuffer||i.identityBuffer!==t.identityBuffer||i.particleCount!==t.particleCount||i.identityRevision!==t.identityRevision||e.dispersedMediumOptics!==i.upload||e.dispersedMediumOpticsAuthority!==i.authority||e.dispersedMediumOpticsBuffer!==i.buffer||e.dispersedMediumOpticsRowCount!==i.rowCount||e.dispersedMediumOpticsRowStrideFloats!==i.rowStrideFloats||e.dispersedMediumOpticsBufferByteLength!==i.bufferByteLength||e.ownsDispersedMediumOpticsBuffer!==i.ownsBuffer?!1:Qu(i.upload,i)}function Rf(e,{device:t=null,stateBuffer:n=null,thermoBuffer:r=null,identityBuffer:i=null}={}){let a=Z.get(e)||null,o=a?.dispersedMediumOptics??null;return!!(o&&$(e,a,t)&&n===o.stateBuffer&&r===o.thermoBuffer&&i===o.identityBuffer)}function zf(e,{shouldRetire:t=null}={}){let n=Z.get(e)||null;if(!n)return Object.freeze({handled:!1,status:`unregistered-parent`,buffer:null,retirementRequested:!1});let r=n.dispersedMediumOptics??null;if(!r)return Object.freeze({handled:!0,status:`private-sidecar-absent`,buffer:null,retirementRequested:!1});let i=r.buffer;if(r.ownsBuffer!==!0)return Object.freeze({handled:!0,status:`private-sidecar-borrowed`,buffer:i,retirementRequested:!1});if(typeof t==`function`&&t(i)!==!0)return Object.freeze({handled:!0,status:`private-sidecar-preserved`,buffer:i,retirementRequested:!1});if(!id(r.upload))return Object.freeze({handled:!0,status:`private-sidecar-retirement-rejected`,buffer:i,retirementRequested:!1});r.ownsBuffer=!1,rf(e,r);try{e.ownsDispersedMediumOpticsBuffer=!1}catch{}return Object.freeze({handled:!0,status:`private-sidecar-retirement-requested`,buffer:i,retirementRequested:!0})}function Bf(e,t=null){if(!e||(t?t.destroyed:e.destroyed))return!1;if(t?.dispersedMediumOptics){if(t.dispersedMediumOptics.ownsBuffer){if(id(t.dispersedMediumOptics.upload)!==!0)return!1;t.dispersedMediumOptics.ownsBuffer=!1,rf(e,t.dispersedMediumOptics)}}else if(!t&&e.ownsDispersedMediumOpticsBuffer!==!1)if(e.dispersedMediumOptics){if(id(e.dispersedMediumOptics)!==!0)return!1}else e.dispersedMediumOpticsBuffer?.destroy?.();if(pp(t),e.ownsStateBuffer!==!1&&!t?.exactMass?.retainedFamilies?.buffers.has(t.stateBuffer)){let n=t?.stateBuffer??e.stateBuffer;O(n)&&Ud.delete(n)}if(e.ownsThermoBuffer!==!1&&!t?.exactMass?.retainedFamilies?.buffers.has(t.thermoBuffer)){let n=t?.thermoBuffer??e.thermoBuffer;O(n)&&Ud.delete(n)}return e.ownsIdentityBuffer!==!1&&!t?.exactMass&&(t?.identityBuffer??e.identityBuffer)?.destroy?.(),e.ownsMaterialPropertyBankWarmInputBuffer!==!1&&e.materialPropertyBankWarmInputBuffer?.destroy?.(),e.ownsMaterialPropertyBankParticleSizeBuffer!==!1&&e.materialPropertyBankParticleSizeBuffer?.destroy?.(),e.destroyed=!0,t&&(t.destroyRequested=!1,t.destroyed=!0),!0}function Vf(e,t){if(Object.getOwnPropertyDescriptor(e,`__ulgActiveBorrowCount`)||!Object.isExtensible(e))return null;let n=Nf(e);if(!n||t&&(t.stateBuffer!==n.stateBuffer||t.thermoBuffer!==n.thermoBuffer||t.identityBuffer!==n.identityBuffer||t.particleCount!==n.particleCount||t.topologyEpoch!==n.topologyEpoch||t.identityRevision!==n.identityRevision))return null;let r={activeBorrowCount:0,exactMassActiveReadCount:0,admissionClosed:!1,destroyRequested:!1,destroyed:!1,dispersedMediumOptics:t,exactMass:null,...n};return Object.defineProperty(e,"__ulgActiveBorrowCount",{configurable:!0,enumerable:!1,get(){return r.activeBorrowCount+r.exactMassActiveReadCount},set(t){let n=Math.max(0,Math.floor(Number(t)||0)-r.exactMassActiveReadCount);if(r.admissionClosed&&n>r.activeBorrowCount)throw Error(`SPH particle source borrow admission is closed`);r.activeBorrowCount=n,Hf(e,r)}}),r.borrowAccessors=Object.getOwnPropertyDescriptor(e,`__ulgActiveBorrowCount`),Z.set(e,r),r}function Hf(e,t){if(!(t.activeBorrowCount+t.exactMassActiveReadCount!==0||t.destroyed)&&!(t.destroyRequested&&Bf(e,t)!==!0)&&t.deferredCleanups?.size>0){let e=[...t.deferredCleanups];t.deferredCleanups.clear();for(let n of e)try{n()}catch(e){t.deferredCleanupError=e}}}function Uf(e,t){if(!Wf(e,t))return!1;Z.delete(e);try{return delete e.__ulgActiveBorrowCount}catch{return!1}}function Wf(e,t){return!!(t&&Z.get(e)===t&&t.activeBorrowCount===0&&t.exactMassActiveReadCount===0&&!t.destroyRequested&&!t.destroyed&&!(t.deferredCleanups?.size>0))}function Gf(e,t,{sourceSphUpload:n,createSidecar:r,registerParentRollback:i=null,destroySidecarOnFailure:a=!0}={}){let o=Mf(n),s=Nf(n,e),c=Z.get(n)??null,l=()=>{let t=Nf(n,e);return!!(s&&t&&t.device===s.device&&t.stateBuffer===s.stateBuffer&&t.thermoBuffer===s.thermoBuffer&&t.identityBuffer===s.identityBuffer&&t.particleCount===s.particleCount&&t.topologyEpoch===s.topologyEpoch&&t.identityRevision===s.identityRevision)},u=({requirePublicAbsence:e=!1}={})=>{let t=Z.get(n)??null;return!!(t===c&&l()&&(!t||t.destroyed!==!0&&t.destroyRequested!==!0&&t.dispersedMediumOptics==null)&&(!e||!af(n)))},d=!!(c&&c.destroyed!==!0&&c.destroyRequested!==!0&&c.dispersedMediumOptics==null&&$(n,c,e));if(!o||!s||!n?.stateBuffer||!n?.thermoBuffer||c&&!d||af(n))throw TypeError(`SPH dispersed-medium initial attachment requires one live exact sidecar-free particle source`);let f=new Map($d.map(e=>[e,Object.getOwnPropertyDescriptor(n,e)??null])),p=null,m=null,h=!1,g=!1,_=!1,v=!1,y=()=>{if(v)return!0;let e=!0;_&&p&&(Yd.get(p)?.owner===n?Yd.delete(p):e=!1),g&&m?m.dispersedMediumOptics?.upload===p?m.dispersedMediumOptics=null:m.dispersedMediumOptics!=null&&(e=!1):h&&m&&!Uf(n,m)&&(e=!1);for(let t of $d){let r=f.get(t);try{r?Object.defineProperty(n,t,r):delete n[t]}catch{e=!1}}return v=e,e};try{if(p=r({particleLineage:o,stateBuffer:n.stateBuffer,thermoBuffer:n.thermoBuffer}),i!=null){if(typeof i!=`function`)throw TypeError(`SPH dispersed-medium parent rollback registrar must be a function`);i(y)}if(!u({requirePublicAbsence:!0}))throw TypeError(`SPH dispersed-medium attachment source changed while its child was being created`);Object.assign(n,{dispersedMediumOptics:p,dispersedMediumOpticsAuthority:p.authority,dispersedMediumOpticsBuffer:p.buffer,dispersedMediumOpticsRowCount:p.rowCount,dispersedMediumOpticsRowStrideFloats:p.rowStrideFloats,dispersedMediumOpticsBufferByteLength:p.bufferByteLength,ownsDispersedMediumOpticsBuffer:!0});let t=If(n,e,{requireNewOwnerEligible:!0});if(!t)throw TypeError(`SPH dispersed-medium initial attachment did not authenticate its exact source family`);if(!u())throw TypeError(`SPH dispersed-medium attachment source changed before private publication`);if(d?(m=c,m.dispersedMediumOptics=t,g=!0):(m=Vf(n,t),h=!!m),!m)throw TypeError(`SPH dispersed-medium initial attachment could not seed its private parent record`);let a=Yd.get(p);if(!nf(n,t))throw TypeError(`SPH dispersed-medium initial attachment conflicts with its private owner state`);return _=!a&&Yd.get(p)?.owner===n,p}catch(e){try{y()}catch{}if(a)try{id(p)}catch{}throw e}}function Kf(e,t,{sourceSphUpload:n,label:r=null}={}){return Gf(e,t,{sourceSphUpload:n,createSidecar:({particleLineage:n,stateBuffer:i,thermoBuffer:a})=>Pf(e,t,{label:r,particleLineage:n,stateBuffer:i,thermoBuffer:a})})}function qf(e,t,n,r=null){let i=Object.freeze(Object.create(null)),a=null,o=null,s=!1,c=()=>{if(s)return a;let t=r?.sourceSphUpload??null,n=Nf(t,e);return o=t,a=n?Object.freeze({particleCount:n.particleCount,topologyEpoch:n.topologyEpoch,identityRevision:n.identityRevision,identityBuffer:n.identityBuffer,stateBuffer:n.stateBuffer,thermoBuffer:n.thermoBuffer}):null,s=!0,a},l=Object.create(null);return Object.defineProperties(l,{device:{enumerable:!0,value:e},outputBuffer:{enumerable:!0,value:n},particleLineage:{enumerable:!0,get:c},particleSourceFamily:{enumerable:!0,get:c},particleSourceFamilyRegistrar:{enumerable:!0,value:i},publish:{enumerable:!0,value({upload:t,registerPublicationRollback:n}){let r=o;if(!s||!a)throw TypeError(`SPH dispersed-medium producer adoption requires one exact live particle source`);let c=!1;return n(()=>c?Jd.get(t)===i?(Jd.delete(t),c=!1,!0):!1:!0),Jd.set(t,i),c=!0,Gf(e,null,{sourceSphUpload:r,createSidecar:()=>t,registerParentRollback:n,destroySidecarOnFailure:!1})}}}),Ju(t,l).adoptedOutput}function Jf(e){if(!e||typeof e!=`object`||e.destroyed===!0)return!1;let t=Z.get(e);if(t)return!!(t.destroyed!==!0&&t.admissionClosed!==!0&&cp(e,t)&&$(e,t));if(sp(e)||af(e))return!1;let n=If(e,null,{requireNewOwnerEligible:!0});return n===!1?!1:!!Vf(e,n)}function Yf(e=null){let t=e?.sourceSphUpload??null,n=Z.get(t)??null,r=n?.dispersedMediumOptics??null,i=r?.upload??null,a=i?Jd.get(i)??null:null,o=i?Yd.get(i)??null:null;if(!n||n.destroyed||n.destroyRequested||!r||!i||!a||!o||Zd.has(i))throw TypeError(`SPH dispersed-medium topology-stable continuation requires one exact live private parent, child, and registrar`);let s=o.owner,c=o.generation,l=r.ownsBuffer;Zd.add(i);let u=()=>!!(Z.get(t)===n&&n.destroyed!==!0&&n.destroyRequested!==!0&&n.dispersedMediumOptics===r&&Jd.get(i)===a&&Yd.get(i)===o&&o.owner===s&&o.generation===c&&r.ownsBuffer===l&&$(t,n,n.device)&&ed(i));try{if(!u())throw TypeError(`SPH dispersed-medium topology-stable continuation authority is no longer live`);let t=e?.device??null,r=e?.sourceStateBuffer??null,o=e?.sourceThermoBuffer??null,s=e?.targetStateBuffer??null,c=e?.targetThermoBuffer??null;if(t!==n.device||!u())throw TypeError(`SPH dispersed-medium topology-stable continuation requires the exact live parent device`);let l=Object.freeze({particleCount:n.particleCount,topologyEpoch:n.topologyEpoch,identityRevision:n.identityRevision,identityBuffer:n.identityBuffer}),d=Object.freeze({...l,stateBuffer:r,thermoBuffer:o}),f=Object.freeze({...l,stateBuffer:s,thermoBuffer:c});return $u(i,Object.freeze({registrar:a,sourceFamily:d,targetFamily:f}))}finally{Zd.delete(i)}}function Xf(e=null){let t=e?.sourceSphUpload??null,n=Z.get(t)??null,r=n?.dispersedMediumOptics??null,i=r?.upload??null,a=i?Jd.get(i)??null:null,o=i?Yd.get(i)??null:null;if(!n||n.destroyed||n.destroyRequested||n.activeBorrowCount!==0||!r||!i||!a||!o||o.owner!==t||r.ownsBuffer!==!0||Zd.has(i))throw TypeError(`SPH dispersed-medium topology-epoch transition requires one exact unborrowed owning parent and child`);let s=o.generation;Zd.add(i);let c=null,l=!1,u=!1,d=null,f=n.topologyEpoch,p=Object.freeze({particleCount:n.particleCount,topologyEpoch:f,identityRevision:n.identityRevision,identityBuffer:n.identityBuffer,stateBuffer:n.stateBuffer,thermoBuffer:n.thermoBuffer});try{let m=e?.device??null,h=e?.targetTopologyEpoch,g=t?.topologyEpoch;if(d=Object.getOwnPropertyDescriptor(t,`topologyEpoch`)??null,m!==n.device||!Number.isSafeInteger(f)||f<0||f>=4294967295||!Number.isSafeInteger(h)||h!==f+1||g!==f&&g!==h||!d||!Object.prototype.hasOwnProperty.call(d,`value`)||d.writable!==!0||Z.get(t)!==n||n.activeBorrowCount!==0||n.dispersedMediumOptics!==r||Jd.get(i)!==a||Yd.get(i)!==o||o.owner!==t||o.generation!==s||r.ownsBuffer!==!0||!Lf(t,n,m)||!ed(i))throw TypeError(`SPH dispersed-medium topology-epoch transition requires exact source or target stamp observation with no other parent drift`);u=!0,c=Yu(i,{registrar:a,sourceFamily:p,targetTopologyEpoch:h}),Object.defineProperty(t,"topologyEpoch",{...d,value:h}),n.topologyEpoch=h,r.topologyEpoch=h,l=!0;let _=Object.freeze({...p,topologyEpoch:h});if(!$(t,n,m)||!Xu(c.witness,{upload:i,sourceFamily:p,targetFamily:_}))throw TypeError(`SPH dispersed-medium topology-epoch transition failed exact post-publication authentication`);let v=Object.freeze({schema:ef,status:`sph-particle-dispersed-medium-optics-topology-epoch-advanced`,particleCount:n.particleCount,identityRevision:n.identityRevision,sourceTopologyEpoch:f,targetTopologyEpoch:h,childTransitionWitness:c.witness,rollback:null}),y={active:!0,receipt:v,sourceSphUpload:t,sourceRecord:n,privateSidecar:r,childUpload:i,device:m,registrar:a,ownershipState:o,sourceOwnershipGeneration:s,sourceFamily:p,targetFamily:_,sourceTopologyEpoch:f,targetTopologyEpoch:h,topologyDescriptor:d,childTransition:c},b=()=>!!(y.active&&Z.get(t)===n&&n.destroyed!==!0&&n.destroyRequested!==!0&&n.activeBorrowCount===0&&n.dispersedMediumOptics===r&&Jd.get(i)===a&&Yd.get(i)===o&&o.owner===t&&o.generation===s&&r.ownsBuffer===!0&&t.topologyEpoch===h&&$(t,n,m)&&Xu(c.witness,{upload:i,sourceFamily:p,targetFamily:_}));y.exactTargetStateStillLive=b;let x=!1,S=()=>x?!0:b()?(Object.defineProperty(t,"topologyEpoch",{...d,value:f}),n.topologyEpoch=f,r.topologyEpoch=f,c.rollback()===!0?(y.active=!1,x=!0,$(t,n,m)):(Object.defineProperty(t,"topologyEpoch",{...d,value:h}),n.topologyEpoch=h,r.topologyEpoch=h,!1)):!1,C=Object.freeze({...v,rollback:S});return y.receipt=C,Qd.set(C,y),C}catch(e){if(l){try{Object.defineProperty(t,"topologyEpoch",{...d,value:f})}catch{}n.topologyEpoch=f,r.topologyEpoch=f}else if(u&&t?.topologyEpoch!==f)try{Object.defineProperty(t,"topologyEpoch",{...d,value:f})}catch{}try{c?.rollback?.()}catch{}throw e}finally{Zd.delete(i)}}function Zf(e,{sourceSphUpload:t=null,device:n=null,targetTopologyEpoch:r=null}={}){let i=Qd.get(e)??null;try{return!!(i&&i.receipt===e&&i.sourceSphUpload===t&&i.device===n&&i.targetTopologyEpoch===r&&Object.isFrozen(e)&&e.schema===`peercompute.ulg.sph-particle-dispersed-medium-optics-topology-epoch-transition.v0`&&e.status===`sph-particle-dispersed-medium-optics-topology-epoch-advanced`&&e.particleCount===i.sourceRecord.particleCount&&e.identityRevision===i.sourceRecord.identityRevision&&e.sourceTopologyEpoch===i.sourceTopologyEpoch&&e.targetTopologyEpoch===i.targetTopologyEpoch&&e.childTransitionWitness===i.childTransition.witness&&e.rollback===i.receipt.rollback&&i.exactTargetStateStillLive?.())}catch{return!1}}function Qf({sourceSphUpload:e,targetSphUpload:t}={}){let n=Z.get(e),r=Z.get(t),i=n?.dispersedMediumOptics??null,a=i&&Yd.get(i.upload);if(!n||n.destroyed||n.destroyRequested||!$(e,n)||!i||!a||!ed(i.upload))throw TypeError(`SPH dispersed-medium ownership transfer requires an exact live private source parent/child record`);let o=i.ownsBuffer,s=a.owner&&Z.get(a.owner);if(!s||s.destroyed||s.destroyRequested||s.dispersedMediumOptics?.upload!==i.upload||s.dispersedMediumOptics?.ownsBuffer!==!0||!$(a.owner,s)||o===!0!=(a.owner===e))throw TypeError(`SPH dispersed-medium ownership transfer requires one exact current private owner`);let c=null,l=null;try{if(!r){let e=Ff(t,I(i.buffer),{requireNewOwnerEligible:!0});if(!e||e.upload!==i.upload||e.authority!==i.authority||e.buffer!==i.buffer||e.rowCount!==i.rowCount||e.rowStrideFloats!==i.rowStrideFloats||e.bufferByteLength!==i.bufferByteLength||e.identityBuffer!==i.identityBuffer||e.particleCount!==i.particleCount||e.topologyEpoch!==i.topologyEpoch||e.identityRevision!==i.identityRevision||e.ownsBuffer!==!1)throw TypeError(`SPH dispersed-medium ownership transfer requires an exact borrowed topology-stable target family`);c=$u(i.upload,{registrar:Jd.get(i.upload),sourceFamily:i,targetFamily:e});let n=If(t,I(i.buffer),{requireNewOwnerEligible:!0});if(!n)throw TypeError(`SPH dispersed-medium continuation source-family registration did not authenticate the target parent`);if(r=Vf(t,n),!r)throw TypeError(`SPH dispersed-medium continuation could not seed its private target parent record`);l=r}if(r.destroyed||r.destroyRequested||!$(t,r)||!r.dispersedMediumOptics||i.upload!==r.dispersedMediumOptics.upload||r.dispersedMediumOptics.ownsBuffer!==!1||!ed(i.upload))throw TypeError(`SPH dispersed-medium ownership transfer requires exact private parent/child records`)}catch(e){l&&Uf(t,l);try{c?.rollback?.()}catch{}throw e}let u=r.dispersedMediumOptics,d=u.ownsBuffer,f=o===!0,p=a.owner,m=a.generation,h=f?t:p,g=tf(),_=f?!1:o,v=f?!0:d,y=!1,b=()=>{let n=!0;if(f){i.ownsBuffer=o,u.ownsBuffer=d;try{e.ownsDispersedMediumOpticsBuffer=o,t.ownsDispersedMediumOpticsBuffer=d}catch{n=!1}}l&&!Uf(t,l)&&(n=!1);try{c?.rollback?.()===!1&&(n=!1)}catch{n=!1}return n},x=()=>{if(y)return!0;if(Yd.get(i.upload)!==a||a.owner!==h||a.generation!==g||Z.get(e)!==n||Z.get(t)!==r||n.destroyed||n.destroyRequested||r.destroyed||r.destroyRequested||i.ownsBuffer!==_||u.ownsBuffer!==v||!$(e,n)||!$(t,r)||!ed(i.upload)||l&&!Wf(t,l))return!1;let s=!0;if(f){i.ownsBuffer=o,u.ownsBuffer=d;try{e.ownsDispersedMediumOpticsBuffer=o,t.ownsDispersedMediumOpticsBuffer=d}catch{s=!1}}a.owner=p,a.generation=m,l&&!Uf(t,l)&&(s=!1);try{c?.rollback?.()===!1&&(s=!1)}catch{s=!1}return y=s,s};try{if(f&&(i.ownsBuffer=!1,u.ownsBuffer=!0,e.ownsDispersedMediumOpticsBuffer=!1,t.ownsDispersedMediumOpticsBuffer=!0),!$(e,n)||!$(t,r))throw TypeError(`SPH dispersed-medium ownership transfer publication drifted from its private records`);a.owner=h,a.generation=g}catch(e){try{b()}catch{}throw e}return Object.freeze({transferredOwnedBufferCount:+!!f,rollback:x})}function $f(e,t,{terminalSourceRetirement:n=!1}={}){if(typeof t!=`function`)return!1;let r=e&&Z.get(e);if(!r||r.destroyed||e.destroyed===!0)return!1;if(n===!0){r.admissionClosed=!0;let e=t;t=()=>{e(),pp(r)}}return r.activeBorrowCount+r.exactMassActiveReadCount===0?(t(),!0):(r.deferredCleanups??=new Set,r.deferredCleanups.add(t),!0)}function ep(e,t,{initialStorageGeneration:n=null}={}){if(!e?.createBuffer||!e.queue?.writeBuffer)throw TypeError(`uploadSphGpuParticleBuffers requires a WebGPU-like device with queue.writeBuffer`);if(t?.schema!==`peercompute.ulg.sph-gpu-particle-buffer.v0`)throw TypeError(`uploadSphGpuParticleBuffers requires a packed SPH GPU particle buffer`);let r=bl(t);r&&(t=r.packed);let i=Ho(t.phaseCarrierPlan,t.particleCount);if(r&&i&&Object.freeze(i),n!==null&&(!Number.isInteger(n)||n<1||n>4294967295||t.storageGeneration!=null&&t.storageGeneration!==n))throw TypeError(`Initial upload generation must agree with the cold source when declared`);let a=t.topologyEpoch;if(!Number.isSafeInteger(a)||a<0||a>4294967295)throw TypeError(`uploadSphGpuParticleBuffers requires an exact u32 topologyEpoch`);if(t.cpuIdentityStale===!0&&ff(t))throw TypeError(`uploadSphGpuParticleBuffers refuses a stale CPU identity mirror for arbitrary render domains`);let o=jf(e,`ulg-sph-material-bank-warm-input-rows`,t.materialPropertyBankWarmInputTable?.rows),s=jf(e,`ulg-sph-material-bank-particle-size-rows`,t.materialPropertyBankParticleSizeTable?.rows),c=Af(e,`ulg-sph-particle-state`,t.state,{copySource:!0}),u=Af(e,`ulg-sph-particle-thermo`,t.thermo,{copySource:!0}),d=t.identity instanceof Uint32Array?t.identity:new Uint32Array(t.particleCount*kc),f=0;for(let e of d)f=Math.max(f,e);let p=Af(e,`ulg-sph-particle-identity`,d,{copySource:!0});Hd.set(p,f);let m=null;try{if(t.dispersedMediumOptics!=null){if(t.dispersedMediumOptics.particleCount!==t.particleCount)throw RangeError(`dispersed-medium optics particle count must match the SPH particle buffer`);m=Pf(e,t.dispersedMediumOptics,{particleLineage:{particleCount:t.particleCount,topologyEpoch:a,identityRevision:t.identityRevision,identityBuffer:p},stateBuffer:c,thermoBuffer:u})}}catch(e){throw c.destroy?.(),u.destroy?.(),p.destroy?.(),o?.destroy?.(),s?.destroy?.(),e}let h={schema:l,status:`webgpu-uploaded`,sourceSchema:t.schema,particleCount:t.particleCount,storageGeneration:n??(Number.isInteger(Number(t.storageGeneration))&&Number(t.storageGeneration)>0?Number(t.storageGeneration):null),physicsTick:t.physicsTick??null,physicsSubstep:t.physicsSubstep??null,positionEpoch:t.positionEpoch??null,topologyEpoch:a,chartEpoch:t.chartEpoch??null,levelEpoch:t.levelEpoch??null,supportEpoch:t.supportEpoch??null,stateStrideBytes:t.stateStrideBytes,thermoStrideBytes:t.thermoStrideBytes,stateBufferByteLength:Math.max(4,t.state.byteLength),thermoBufferByteLength:Math.max(4,t.thermo.byteLength),identitySchema:t.identitySchema??`peercompute.ulg.sph-gpu-particle-identity-buffer.v0`,identityStrideBytes:t.identityStrideBytes??kc*Uint32Array.BYTES_PER_ELEMENT,identityRequired:ff(t),identityRevision:t.identityRevision??null,identityBufferByteLength:Math.max(Uint32Array.BYTES_PER_ELEMENT,t.particleCount*kc*Uint32Array.BYTES_PER_ELEMENT),stateBuffer:c,thermoBuffer:u,identityBuffer:p,identityValueMax:f,renderDomainKeys:{...t.renderDomainKeys||{}},phaseCarrierPlan:i,dispersedMediumOptics:m,dispersedMediumOpticsAuthority:m?.authority??null,dispersedMediumOpticsBuffer:m?.buffer??null,dispersedMediumOpticsRowCount:m?.rowCount??0,dispersedMediumOpticsRowStrideFloats:m?.rowStrideFloats??0,dispersedMediumOpticsBufferByteLength:m?.bufferByteLength??0,materialPropertyBankWarmInputBuffer:o,materialPropertyBankParticleSizeBuffer:s,materialPropertyBankWarmInputRowCount:t.materialPropertyBankWarmInputTable?.rowCount??0,materialPropertyBankParticleSizeRowCount:t.materialPropertyBankParticleSizeTable?.rowCount??0,ownsStateBuffer:!0,ownsThermoBuffer:!0,ownsIdentityBuffer:!0,ownsDispersedMediumOpticsBuffer:!!m,ownsMaterialPropertyBankWarmInputBuffer:!!o,ownsMaterialPropertyBankParticleSizeBuffer:!!s,scientificValidation:!1,sphValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1},g=If(h,e,{requireNewOwnerEligible:!0}),_=g===!1?null:Vf(h,g);if(!_)throw Bf(h),TypeError(`SPH particle upload could not bind its exact dispersed-medium child authority`);if(!nf(h,g))throw Bf(h,_),TypeError(`SPH particle upload could not bind its private dispersed-medium owner state`);if(r){let n=null,i=null;try{n=ue({device:e,format:r.format,...r.massWords?{massWords:r.massWords}:{massesKg:r.massesKg},provenance:{kind:`initial-conditions`,reference:r.reference}});let a=fe({family:n,device:e}),o=Object.freeze({rowOffset:a.rowOffset,rowCount:a.rowCount});i=r.energyWords?up(e,r.energyWords):null;let s=i&&t.ledgerParcels?ip(e,t.ledgerParcels,r.format):null;_.exactMass={family:n,read:a,range:o,identityOwners:{count:1,identityBuffer:p},retired:!1,energy:i?{owners:1,value:dp(i,r.format,a.rowCount)}:null,parcels:s?{owners:1,value:s}:null,energyRowsStatus:r.energyRowsStatus,coldQuantitySeed:r.initialQuantities?r:null,sourceFields:qd.map(e=>[e,h[e]])},Object.defineProperty(h,"exactMassInventory",{value:n,enumerable:!0}),Object.defineProperty(h,"exactMassInventoryRange",{value:o,enumerable:!0});for(let e of[c,u,p])Ud.add(e)}catch(e){throw n&&se(n),i&&!_.exactMass&&i.destroy(),Bf(h,_),e}}return t.rigidBodies&&_c(p,hc(e,t.rigidBodies)),t.deformableSolidSurfaces&&Cc(p,Sc(e,t.deformableSolidSurfaces)),h}function tp(e){let t=Z.get(e)?.exactMass;return t&&t.active!==!1&&!t.retired?t.parcels?.value??null:null}function np(e){let t=Z.get(e)?.exactMass,n=t&&t.active!==!1&&!t.retired?t.parcels:null;if(!n?.value)return null;n.owners++;let r=!1;return Object.freeze({parcels:n.value,release(){r||(r=!0,--n.owners===0&&(n.destroy??n.value.destroy)())}})}const rp=`peercompute.ulg.sph-ledger-parcel-family.v1`;function ip(e,t,n){let r=n.wordCount,i=t.parcels,a=i.length;if(t.schema!==`peercompute.ulg.sph-ledger-parcels.v1`||!a)throw TypeError(`Ledger parcels require the cold parcel declaration`);let o=new Float32Array(a*8),s=new Uint32Array(a*3*r);i.forEach((e,t)=>{if(o.set([...e.x,e.multiplicity,e.densityKgPerM3,e.hygroscopicity,0,e.dryRadiusM],t*8),e.dryMassWords?.length!==r)throw TypeError(`Ledger parcel dry mass words do not match the run format`);s.set(e.dryMassWords,t*3*r)});let c=(t,n)=>{let r=F(e.createBuffer({label:t,size:Math.max(16,n.byteLength),usage:Vd.STORAGE|Vd.COPY_SRC|Vd.COPY_DST}),e);return e.queue.writeBuffer(r,0,n),r},l=c(`ulg-ledger-parcel-params`,o),u=c(`ulg-ledger-parcel-rows`,s),d=c(`ulg-ledger-parcel-sinks`,new Uint32Array(3*r));for(let e of[`vaporMaterialId`,`pressurePa`,`waterReferenceU0`])if(!Number.isFinite(t[e]))throw TypeError(`Ledger parcels require a finite ${e}`);return Object.freeze({schema:rp,device:e,count:a,format:n,cellsPerAxis:t.cellsPerAxis,boxDimensionsM:Object.freeze([...t.boxDimensionsM]),vaporMaterialId:t.vaporMaterialId,pressurePa:t.pressurePa,waterReferenceU0:t.waterReferenceU0,paramsBuffer:l,ledgerBuffer:u,sinkBuffer:d,destroy(){l.destroy(),u.destroy(),d.destroy()}})}function ap(e){let t=Z.get(e)?.exactMass;return t&&t.active!==!1&&!t.retired?t.energy?.value??null:null}function op(e){let t=Z.get(e)?.exactMass;return t&&t.active!==!1&&!t.retired&&t.energy?.value?t.read?.buffer??null:null}function sp(e){return!!(e&&(Z.get(e)?.exactMass||`exactMassInventory`in e||`exactMassInventoryRange`in e||[`stateBuffer`,`thermoBuffer`,`identityBuffer`].some(t=>Ud.has(e[t]))))}function cp(e,t){let n=t?.exactMass;if(!n)return!sp(e);let r=Object.getOwnPropertyDescriptor(e,`__ulgActiveBorrowCount`);return!n.retired&&e.exactMassInventory===n.family&&e.exactMassInventoryRange===n.range&&r?.get===t.borrowAccessors.get&&r?.set===t.borrowAccessors.set&&n.sourceFields.every(([t,n])=>e[t]===n)&&e.stateBuffer===t.stateBuffer&&e.thermoBuffer===t.thermoBuffer&&e.identityBuffer===t.identityBuffer&&e.particleCount===t.particleCount&&e.topologyEpoch===t.topologyEpoch&&e.identityRevision===t.identityRevision&&fp(n.energy,{device:t.device,format:n.family.format,rowCount:t.particleCount})&&le(n.read,{device:t.device,family:n.family,format:n.family.format,expectedGeneration:n.family.generation,rowOffset:n.range.rowOffset,rowCount:t.particleCount})}const lp=`peercompute.ulg.exact-signed-energy-rows.v1`;function up(e,t){let n=t instanceof Uint32Array?t.length/ae:0,r=Number.isSafeInteger(n)&&n>0?ee(n)*Uint32Array.BYTES_PER_ELEMENT:0;if(r===0||r>(e.limits?.maxBufferSize??1/0)||r>(e.limits?.maxStorageBufferBindingSize??1/0))throw RangeError(`Initial exact energy rows exceed device capacity`);let i=F(e.createBuffer({label:`ulg-exact-energy-initial`,size:r,usage:Vd.STORAGE|Vd.COPY_DST|Vd.COPY_SRC}),e);try{e.queue.writeBuffer(i,0,t)}catch(e){throw i.destroy(),e}return Ud.add(i),i}function dp(e,t,n){return Object.freeze({schema:lp,energyBuffer:e,format:t,rowCount:n})}function fp(e,{device:t,format:n,rowCount:r}){let i=e?.value;return!e||i?.schema===`peercompute.ulg.exact-signed-energy-rows.v1`&&i.format===n&&i.rowCount===r&&n.wordCount===ae&&i.energyBuffer?.size===ee(r)*4&&I(i.energyBuffer)===t}function pp(e){let t=e?.exactMass;if(!t||t.retired)return;if(t.retired=!0,t.publicationBorrow){t.physicalRetirement=gp(t.publicationBorrow,{deferInBurst:!0}),t.physicalRetirement.catch(t=>{e.cleanupError=t});return}let n=t.privateRootSource&&--t.privateRootSource.owners===0?gp(t.privateRootSource.read,{deferInBurst:!0}):null;se(t.family),de(t.read,t.queueOrderedRetirement===!0?{confirmed:!0}:{deferInBurst:!0}),t.quantities&&--t.quantities.owners===0&&t.quantities.value.quantityBuffer.destroy(),t.energy&&--t.energy.owners===0&&(Ud.delete(t.energy.value.energyBuffer),O(t.energy.value.energyBuffer)),t.parcels&&--t.parcels.owners===0&&(t.parcels.destroy??t.parcels.value.destroy)(),t.residentClock?.destroy(),t.finiteWall?.destroy(),t.reactionLineage&&--t.reactionLineage.owners===0&&t.reactionLineage.destroy(),t.residualHistory&&--t.residualHistory.owners===0&&t.residualHistory.destroy(),t.residentHistory&&--t.residentHistory.owners===0&&(t.residentHistory.read.release(),Promise.resolve(t.residentHistory.handle.destroyResidentProductMassBuffers()).catch(t=>{e.cleanupError=t})),--t.identityOwners.count===0&&t.identityOwners.borrowed!==!0&&t.identityOwners.identityBuffer.destroy(),t.releasePrivateSource?.(),t.retainedFamilies?(t.physicalRetirement=Promise.all([t.retainedFamilies.retire(),n]).then(()=>!0),t.physicalRetirement.catch(t=>{e.cleanupError=t})):n&&(t.physicalRetirement=n,n.catch(t=>{e.cleanupError=t}))}function mp(e,t,{mlsMpmParticleUpload:n=null}={}){let r=Z.get(e);if(!r?.exactMass||r.exactMass.active===!1||r.device!==t||r.destroyRequested||!Jf(e))throw TypeError(`Exact particle inventory requires its original live upload and row association`);let i=n==null?null:kp.get(n);if(n!=null&&(!i||i.closed||i.device!==t||i.target&&i.target!==e||i.particleCount!==r.particleCount||!Pp(n,i)))throw TypeError(`Exact particle mechanics read requires its original live MLS owner`);let a=r.exactMass;if(!a.quantities&&a.coldQuantitySeed&&i?.coldMechanics){let e=Ol(a.coldQuantitySeed,i.coldMechanics);if(e){if(e.words.byteLength>(t.limits?.maxBufferSize??1/0)||e.words.byteLength>(t.limits?.maxStorageBufferBindingSize??1/0))throw RangeError(`Initial exact particle quantities exceed device capacity`);let n=F(t.createBuffer({label:`ulg-exact-particle-initial-quantities`,size:e.words.byteLength,usage:Vd.STORAGE|Vd.COPY_DST|Vd.COPY_SRC}),t);try{t.queue.writeBuffer(n,0,e.words)}catch(e){throw n.destroy(),e}a.quantities={owners:1,value:Object.freeze({quantityBuffer:n,quantityLayout:e.layout,format:e.format})},Ud.add(n),a.coldQuantitySeed=null}}let o=ce(r.exactMass.read,{device:t});r.exactMassActiveReadCount++,i&&(i.readCount++,Ap.add(i.physical.mechanicsBuffer));let s=Object.freeze({read:o,sourceSphUpload:e,particleCount:r.particleCount,topologyEpoch:r.topologyEpoch,identityRevision:r.identityRevision,quantities:r.exactMass.quantities?.value??null,energy:r.exactMass.energy?.value??null,residentClock:r.exactMass.residentClock?.clock??null,finiteWallState:r.exactMass.finiteWall?.state??null,reactionLineage:r.exactMass.reactionLineage?.value??null,residualHistory:r.exactMass.residualHistory?.value??null,residualMechanicsSource:r.exactMass.mechanicsSourceRead?.source??null,residentProductMass:r.exactMass.residentHistory?.handle??null,residentProductHistoryRead:r.exactMass.residentHistory?.read??null});return Wd.set(s,{record:r,upload:e,mlsOwner:i,released:!1}),s}function hp(e,{device:t,sourceSphUpload:n}={}){if(!_p(e,{device:t,sourceSphUpload:n}))throw TypeError(`Exact particle read fork requires its original held physical source`);let r=Wd.get(e),i=ce(e.read,{device:t});r.record.exactMassActiveReadCount++,r.mlsOwner&&r.mlsOwner.readCount++;let a=Object.freeze({...e,read:i});return Wd.set(a,{record:r.record,upload:r.upload,mlsOwner:r.mlsOwner,released:!1}),a}async function gp(e,t=void 0){let n=Wd.get(e);if(!n)throw TypeError(`Exact particle read retirement requires the original handle`);return n.released?n.completion:(n.released=!0,n.completion=de(e.read,t).then(async()=>{if(n.record.exactMassActiveReadCount--,n.mlsOwner&&--n.mlsOwner.readCount===0){let e=[...n.mlsOwner.cleanups];n.mlsOwner.cleanups.clear();for(let t of e)try{t()}catch(e){n.mlsOwner.cleanupError=e}}return Hf(n.upload,n.record),await n.record.exactMass?.physicalRetirement,!0}),n.completion)}function _p(e,{device:t,sourceSphUpload:n}={}){let r=Wd.get(e);try{r?.record.exactMass?.mechanicsSourceRead?.validate()}catch{return!1}try{r?.record.exactMass?.residentHistory?.read.validate()}catch{return!1}try{r?.record.exactMass?.residualHistory?.read.validate()}catch{return!1}return!!(r&&!r.released&&r.record.device===t&&r.upload===n&&!r.record.destroyed&&cp(r.upload,r.record)&&(!r.mlsOwner||Pp(r.mlsOwner.upload,r.mlsOwner))&&le(e.read,{device:t,family:r.record.exactMass.family,format:e.read.format,expectedGeneration:e.read.generation,rowOffset:r.record.exactMass.read.rowOffset,rowCount:r.record.particleCount}))}async function vp({device:e,source:t,includeEnergy:n=!1}={}){if(typeof n!=`boolean`)throw TypeError(`Residual energy enrollment must be an explicit boolean`);let{borrowSchroederResidualMechanicsSource:r}=await import(`./schroederResidualMechanicsSourceGpu-1u5c0yO4.js`),{createSphExactMassInventoryFromResidualMechanicsWebGpu:i}=await import(`./sphExactMassInventoryGpu-5ZLdsuhb.js`).then(e=>e.c);if(Kd.has(t))throw TypeError(`Residual mechanics source already has a physical owner`);let a=r(t,{device:e});Kd.add(t);let o=null,s=null,c=null;try{if(a.carrier.quantities)throw TypeError(`Residual mechanics requires canonical ledger quantities`);if(o=await i({device:e,sourceRead:a}),a.validate(),s=fe({family:o,device:e}),n){let{createSphResidualMechanicsEnergyBuffer:t}=await import(`./sphResidualMechanicsEnergyGpu-UApgl-lG.js`);c=t({device:e,sourceRead:a}),Ud.add(c)}let r=Object.freeze({rowOffset:s.rowOffset,rowCount:s.rowCount}),l={...t.sphParticleUpload,ownsStateBuffer:!1,ownsThermoBuffer:!1,ownsIdentityBuffer:!1},u={...t.mlsMpmParticleUpload,ownsMechanicsBuffer:!1},d=Vf(l,null);if(!d)throw TypeError(`Residual mechanics source could not bind its particle lifecycle`);return Object.defineProperty(l,"exactMassInventory",{value:o,enumerable:!0}),Object.defineProperty(l,"exactMassInventoryRange",{value:r,enumerable:!0}),d.exactMass={family:o,read:s,range:r,retired:!1,mechanicsOnly:!0,mechanicsSourceRead:a,energy:c?{owners:1,value:dp(c,s.format,t.particleCount)}:null,identityOwners:{count:1,identityBuffer:l.identityBuffer,borrowed:!0},releasePrivateSource:()=>a.release(),sourceFields:qd.map(e=>[e,l[e]])},Np(u,l,e),Object.freeze({sphParticleUpload:l,mlsMpmParticleUpload:u,sphParticleState:t.sphParticleState,mlsMpmParticleState:t.mlsMpmParticleState,source:t,physicalPublicationAdmitted:!1,destroy(){qp(u),Yp(l)}})}catch(n){throw c?.destroy(),s&&await de(s),o&&se(o),await e.queue.onSubmittedWorkDone(),a.release(),Kd.delete(t),n}}function yp(e,{device:t}={}){let n=Wd.get(e)?.record.exactMass;if(!n?.mechanicsOnly||!_p(e,{device:t,sourceSphUpload:e.sourceSphUpload}))throw TypeError(`Residual transport requires its original combined mechanics source`);return n.mechanicsSourceRead.validate(),n.mechanicsSourceRead}function bp(e,t,{mechanicsBuffers:n=[]}={}){if(!_p(e,{device:e?.read?.device,sourceSphUpload:e?.sourceSphUpload}))throw TypeError(`Invalid exact particle read`);for(let n of t){if(I(n)!==e.read.device)throw TypeError(`Exact derived buffer has a foreign device`);Ud.add(n)}for(let t of n){if(I(t)!==e.read.device)throw TypeError(`Exact derived mechanics has a foreign device`);Ap.add(t)}}async function xp(e,t,{device:n}={}){let{resolveSchroederSpatialReactionPlacementDestinationRead:r}=await import(`./schroederSpatialReactionPlacementEpochGpu-G2OcbkVr.js`).then(e=>e.v);r(e,{device:n});for(let e of t)if(I(e)!==n)throw TypeError(`Exact placement derived buffer has a foreign device`);for(let e of t)Ud.add(e)}async function Sp(e,t,{device:n}={}){let{resolveResidentProductExactHistoryLayout:r}=await import(`./sphMlsMpmGpuStep-Dt22WJbS.js`).then(e=>e.d);if(!r(e,{device:n}))throw TypeError(`Exact history derivation requires its original live owner`);for(let e of t)if(I(e)!==n)throw TypeError(`Exact history derived buffer has a foreign device`);for(let e of t)Ud.add(e)}async function Cp({closure:e,claim:t,nextParticleUploads:n,spatialPublicationPlan:r=null}={}){let i=await import(`./sphMlsMpmPostMechanicsClosure-BmtH83zi.js`).then(e=>e.w);if(!i.validateMlsMpmPostMechanicsContinuationClaim(e,t,{nextParticleUploads:n}))throw TypeError(`Exact inventory continuation requires the original closure claim and envelope`);let a=n.sphParticleUpload,o=Z.get(a);if(o?.exactMass){let n=Gd.get(e);if(n?.target!==a||n?.claim!==t||(o.exactMass.spatialPublicationPlan??null)!==r||!cp(a,o))throw TypeError(`Exact continuation was replaced`);return a.exactMassInventory}let s=i.resolveMlsMpmPostMechanicsExactMassContinuation(e,t,n),c=r==null?null:await import(`./schroederSpatialSuccessorSourceFamily-Djq9sLJw.js`).then(e=>e.d);if(s.transaction!=null&&r==null)throw TypeError(`Exact spatial continuation requires its original publication plan`);if(c&&!c.validateSchroederSpatialExactMassPreparation(r,{closure:e,claim:t,nextParticleUploads:n,transaction:s.transaction,generation:s.generation}))throw TypeError(`Exact spatial continuation has no authenticated final epoch transition`);let l=Lp({target:a,existing:o,capture:s,stateBuffer:t.stateBuffer,thermoBuffer:t.thermoBuffer,spatial:c,spatialPublicationPlan:r});return Np(n.mlsMpmParticleUpload,a,s.sourceRead.read.device),Gd.set(e,{target:a,claim:t}),i.releaseMlsMpmPostMechanicsExactMassCapture(e),l}async function wp({closure:e,claim:t,nextParticleUploads:n,retireOwner:r}){let i=await import(`./sphMlsMpmPostMechanicsClosure-BmtH83zi.js`).then(e=>e.w),a=i.resolveMlsMpmChainPrivateExactMassContinuation(e,t,n);if(typeof r!=`function`||!a.residentClock)throw TypeError(`Private chain requires its clock and retirement owner`);let o=n.sphParticleUpload;if(Gd.has(e))throw TypeError(`Private chain already has an owner`);let s=Wd.get(a.sourceRead),c=s?.record,l=s?.mlsOwner;if(!c||!l)throw TypeError(`Private chain lost its original auxiliary owners`);let u=null,d=null;a.residentProductMass&&(c.exactMass.residentHistory?.handle===a.residentProductMass?u=c.exactMass.residentHistory:(d=(await import(`./sphMlsMpmGpuStep-Dt22WJbS.js`).then(e=>e.d)).acquireResidentProductHistoryRead(a.residentProductMass,{device:c.device}),u={owners:0,handle:a.residentProductMass,read:d})),a={...a,residentHistoryHolder:u};let f,p;try{p=c.exactMass.privateRootSource??{read:hp(a.sourceRead,{device:c.device,sourceSphUpload:s.upload}),owners:0},f=Lp({target:o,existing:Z.get(o),capture:a,stateBuffer:t.stateBuffer,thermoBuffer:t.thermoBuffer,privateChain:!0})}catch(e){throw d?.release(),p?.owners===0&&await gp(p.read),e}Np(n.mlsMpmParticleUpload,o,c.device),c.activeBorrowCount++,l.readCount++;let m=Z.get(o).exactMass;m.privateRootSource=p,p.owners++,m.retainedFamilies=i.transferMlsMpmChainPrivatePhysicalFamilies(e,t,n),m.retireOwner=r;let h=!1;return m.releasePrivateSource=()=>{if(!h){if(h=!0,c.activeBorrowCount--,--l.readCount===0){let e=[...l.cleanups];l.cleanups.clear();for(let t of e)try{t()}catch(e){l.cleanupError=e}}Hf(s.upload,c)}},Gd.set(e,{target:o,claim:t}),f}async function Tp({closure:e,claim:t,nextParticleUploads:n,spatialPublicationPlan:r}){let i=await import(`./schroederSpatialChainPublicationGpu-Sj2MWPFK.js`).then(e=>e.t),a=await import(`./schroederSpatialSuccessorSourceFamily-Djq9sLJw.js`).then(e=>e.d),o=i.resolveSchroederSpatialChainPublication(t,{closure:e,nextParticleUploads:n});if(!a.validateSchroederSpatialExactMassPreparation(r,{closure:e,claim:t,nextParticleUploads:n,transaction:o.transaction,generation:o.generation}))throw TypeError(`Chain publication requires its original spatial preparation`);let s=Wd.get(o.publicationRead),c=s?.record,l=c?.exactMass,u=n.sphParticleUpload,d=n.mlsMpmParticleUpload;if(!l||Z.has(u)||u.stateBuffer!==c.stateBuffer||u.thermoBuffer!==c.thermoBuffer||u.identityBuffer!==c.identityBuffer||u.particleCount!==c.particleCount||u.phaseCarrierPlan!==s.upload.phaseCarrierPlan||d.mechanicsBuffer!==s.mlsOwner?.physical.mechanicsBuffer||u.ownsStateBuffer!==!1||u.ownsThermoBuffer!==!1||u.ownsIdentityBuffer!==!1||d.ownsMechanicsBuffer!==!1||af(u))throw TypeError(`Chain publication changed its retained physical family`);let f=Vf(u,null);if(!f)throw TypeError(`Chain publication has no compatible particle lifecycle`);return Object.defineProperty(u,"exactMassInventory",{value:l.family,enumerable:!0}),Object.defineProperty(u,"exactMassInventoryRange",{value:l.range,enumerable:!0}),f.exactMass={family:l.family,read:o.publicationRead.read,range:l.range,quantities:l.quantities,energy:l.energy,parcels:l.parcels,residentClock:l.residentClock,finiteWall:l.finiteWall,reactionLineage:l.reactionLineage,residualHistory:l.residualHistory,residentHistory:l.residentHistory,identityOwners:l.identityOwners,mechanicsOnly:l.mechanicsOnly,mechanicsSourceRead:l.mechanicsSourceRead,privateRootSource:l.privateRootSource,publicationBorrow:o.takePublicationRead(),retired:!1,active:!1,sourceFields:qd.map(e=>[e,u[e]]),spatialPublicationPlan:r,validateSpatialCommit:a.validateSchroederSpatialExactMassCommitPlan,validateSpatialPublication:a.validateSchroederSpatialExactMassPublicationWindow},Np(d,u,c.device),l.family}async function Ep({closure:e,claim:t,nextParticleUploads:n}){if(!(await import(`./sphMlsMpmPostMechanicsClosure-BmtH83zi.js`).then(e=>e.w)).validateMlsMpmChainPrivateContinuationClaim(e,t,{nextParticleUploads:n})||Gd.get(e)?.claim!==t)throw TypeError(`Private predecessor release requires its original claim`);let r=Z.get(n.sphParticleUpload)?.exactMass;if(!r)throw TypeError(`Private continuation lost its particle owner`);return r.releasePrivateSource?.(),!0}function Dp(e){let t=Z.get(e)?.exactMass;return!(!t||t.publicationBorrow||t.privateRootSource&&t.privateRootSource.owners<=1)}async function Op({closure:e,claim:t,nextParticleUploads:n,queueOrdered:r=!1}){if(!(await import(`./sphMlsMpmPostMechanicsClosure-BmtH83zi.js`).then(e=>e.w)).validateMlsMpmChainPrivateRetirement(e,t,n)||Gd.get(e)?.claim!==t)throw TypeError(`Private retirement requires its original claim`);let i=Z.get(n.sphParticleUpload)?.exactMass;if(!i)throw TypeError(`Private continuation lost its particle owner`);r===!0&&(i.queueOrderedRetirement=!0),i.retireOwner=null,qp(n.mlsMpmParticleUpload),Yp(n.sphParticleUpload),i.releasePrivateSource?.(),i.retired&&i.retainedFamilies&&(i.physicalRetirement??=i.retainedFamilies.retire()),await i.physicalRetirement}const kp=new WeakMap,Ap=new WeakSet;async function jp(e){let t=(await import(`./schroederFusedFineSubstepGpu-CRIyjL9A.js`).then(e=>e.L)).resolveSchroederFusedTerminalExactMassContinuation(e),n=t.nextParticleUploads.sphParticleUpload,r=Z.get(n);if(r?.exactMass){if(Gd.get(e)?.target!==n||!cp(n,r))throw TypeError(`Exact private terminal owner was replaced`);return r.exactMass.family}let i=Lp({target:n,existing:r,capture:t,stateBuffer:t.stateBuffer,thermoBuffer:t.thermoBuffer,preserveEnergy:!0});return Np(t.nextParticleUploads.mlsMpmParticleUpload,n,t.sourceRead.read.device),Z.get(n).exactMass.retireOwner=t.retireOwner,Gd.set(e,{target:n}),gp(mp(n,t.sourceRead.read.device),{deferInBurst:!0}),i}async function Mp(e){let t=(await import(`./sphMlsMpmGpuStep-Dt22WJbS.js`).then(e=>e.d)).resolveMlsMpmFusedSequenceExactMassContinuation(e),n=t.nextParticleUploads.sphParticleUpload,r=Lp({target:n,existing:Z.get(n),capture:t,stateBuffer:t.stateBuffer,thermoBuffer:t.thermoBuffer}),i=t.nextParticleUploads.mlsMpmParticleUpload;Np(i,n,t.sourceRead.read.device);let a=mp(n,t.sourceRead.read.device);return t.completion.then(()=>gp(a,{deferInBurst:!0})),r}function Np(e,t,n){let r=[`schema`,`status`,`particleCount`,`mechanicsBuffer`,`mechanicsStrideBytes`,`storageGeneration`,`bufferFamilyGeneration`,`physicsTick`,`physicsSubstep`,`positionEpoch`,`topologyEpoch`,`chartEpoch`,`levelEpoch`,`supportEpoch`].map(t=>[t,e[t]]);kp.set(e,{upload:e,fields:r,target:t,device:n,particleCount:e.particleCount,closed:!1,readCount:0,cleanups:new Set,transferredAuxiliaries:new Set,physical:Object.freeze({mechanicsBuffer:e.mechanicsBuffer,materialPropertyBankWarmInputBuffer:e.materialPropertyBankWarmInputBuffer,materialPropertyBankParticleSizeBuffer:e.materialPropertyBankParticleSizeBuffer})}),t&&Ap.add(e.mechanicsBuffer)}function Pp(e,t){return t.fields.every(([t,n])=>{let r=Object.getOwnPropertyDescriptor(e,t);return(!r||Object.hasOwn(r,`value`))&&r?.value===n})}function Fp(e,t){let n=kp.get(e);if(!n){if(Ap.has(e?.mechanicsBuffer))throw TypeError(`Exact mechanics retirement requires its original upload`);return!1}if(e.mechanicsBuffer!==n.physical.mechanicsBuffer)throw TypeError(`Exact mechanics owner was replaced`);let r=Z.get(n.target);if(Xp(r))return!0;let i=Object.freeze({...n.physical,ownsMechanicsBuffer:e.ownsMechanicsBuffer!==!1&&!r?.exactMass?.retainedFamilies?.buffers.has(n.physical.mechanicsBuffer),ownsMaterialPropertyBankWarmInputBuffer:e.ownsMaterialPropertyBankWarmInputBuffer,ownsMaterialPropertyBankParticleSizeBuffer:e.ownsMaterialPropertyBankParticleSizeBuffer}),a=()=>(n.retirementStarted=!0,t({...i,ownsMaterialPropertyBankWarmInputBuffer:i.ownsMaterialPropertyBankWarmInputBuffer!==!1&&!n.transferredAuxiliaries.has(i.materialPropertyBankWarmInputBuffer),ownsMaterialPropertyBankParticleSizeBuffer:i.ownsMaterialPropertyBankParticleSizeBuffer!==!1&&!n.transferredAuxiliaries.has(i.materialPropertyBankParticleSizeBuffer)}));return n.closed=!0,n.target?$f(n.target,a,{terminalSourceRetirement:!0})||a():n.readCount?n.cleanups.add(a):a(),!0}function Ip(e,t){let n=kp.get(e),r=kp.get(t);if(!n||!r){if(n?.closed)throw TypeError(`Retiring exact mechanics auxiliaries require an authenticated successor`);return null}if(n.device!==r.device||r.closed||n.retirementStarted)throw TypeError(`Exact mechanics auxiliary ownership cannot transfer from a retired owner`);let i=[];for(let[a,o]of[[`materialPropertyBankWarmInputBuffer`,`ownsMaterialPropertyBankWarmInputBuffer`],[`materialPropertyBankParticleSizeBuffer`,`ownsMaterialPropertyBankParticleSizeBuffer`]]){let s=n.physical[a];if(e[a]!==s||t[a]!==s||r.physical[a]!==s)throw TypeError(`Exact mechanics auxiliary transfer changed its physical allocation`);if(s&&e[o]!==!1){if(n.transferredAuxiliaries.has(s))throw TypeError(`Exact mechanics auxiliary allocation already transferred`);i.push(s)}}for(let e of i)n.transferredAuxiliaries.add(e);let a=!1;return Object.freeze({rollback(){if(a)return!0;if(n.retirementStarted||r.closed||i.some(e=>r.transferredAuxiliaries.has(e)))throw TypeError(`Exact mechanics auxiliary transfer can no longer roll back`);for(let e of i)n.transferredAuxiliaries.delete(e);return a=!0,!0}})}function Lp({target:e,existing:t,capture:n,stateBuffer:r,thermoBuffer:i,spatial:a=null,spatialPublicationPlan:o=null,privateChain:s=!1,preserveEnergy:c=!1}){let l=Wd.get(n.sourceRead),u=l?.record,d=u?.exactMass?.mechanicsSourceRead?.source??null;if(u?.exactMass?.mechanicsOnly){let t=d?.phaseLayout,r=Wd.get(u.exactMass.mechanicsSourceRead.carrier)?.record.exactMass;if(!s||!t||n.residualPhasePlan!==t.plan||!n.residualPhaseValidationBuffer||!n.residentClock||!n.exactEnergy||!n.carrierMassRead||e.particleCount!==t.particleCount||e.phaseCarrierPlan?.phaseLaneCount!==4||e.phaseCarrierPlan?.phaseLaneStride!==t.lineageCount||e.phaseCarrierPlan?.lineageCapacity!==t.lineageCount||!r||r.parcels||r.finiteWall||r.residentClock||r.reactionLineage||r.residentHistory)throw TypeError(`Residual mechanics projection requires a complete private phase closure and represented auxiliary state`)}if(!u||!_p(n.sourceRead,{device:u.device,sourceSphUpload:l.upload})||e.particleCount!==u.particleCount||e.identityBuffer!==u.identityBuffer||e.identityRevision!==u.identityRevision||!a&&!s&&e.topologyEpoch!==u.topologyEpoch||e.stateStrideBytes!==l.upload.stateStrideBytes||e.thermoStrideBytes!==l.upload.thermoStrideBytes||e.identityStrideBytes!==l.upload.identityStrideBytes||t&&!$(e,t,u.device)||!t&&af(e)){let t=[`particleCount`,`identityBuffer`,`identityRevision`].filter(t=>e[t]!==u?.[t]),n=[`stateStrideBytes`,`thermoStrideBytes`,`identityStrideBytes`].filter(t=>e[t]!==l?.upload[t]);throw TypeError(`Exact inventory continuation changed its retained row association (${[...t,...n].join(`,`)||`source ownership or optics`})`)}let f=n.carrierMassRead??n.sourceRead.read,p=f.family,m=n.carrierMassRead?Object.freeze({rowOffset:f.rowOffset,rowCount:f.rowCount}):u.exactMass.range,h=n.exactQuantities;if(f.rowCount!==e.particleCount||h&&(typeof n.transferExactQuantities!=`function`||h.quantityLayout.rowCount!==e.particleCount||h.format!==f.format||h.quantityBuffer.size!==h.quantityLayout.wordLength*4||I(h.quantityBuffer)!==u.device))throw TypeError(`Exact continuation requires complete carrier-only mass and quantity records`);let g=h?{owners:0,value:Object.freeze({quantityBuffer:h.quantityBuffer,quantityLayout:h.quantityLayout,format:h.format})}:u.exactMass.quantities,_=n.exactEnergy??null;if(_&&typeof n.transferExactEnergy!=`function`)throw TypeError(`Exact energy continuation requires its producer hand-over`);let v=_?{owners:0,value:dp(_.energyBuffer,_.format,_.rowCount)}:c?u.exactMass.energy??null:null;if(!fp(v,{device:u.device,format:f.format,rowCount:e.particleCount}))throw TypeError(`Exact continuation requires complete carrier energy rows`);if(n.parcels&&(!v||typeof n.transferParcels!=`function`||n.parcels.device!==u.device||n.parcels.format!==f.format||n.parcels.count!==u.exactMass.parcels?.value.count))throw TypeError(`Parcel continuation requires its genuine aligned successor`);if(u.exactMass.residentClock&&!n.residentClock)throw TypeError(`A private chain continuation cannot drop its resident clock`);if(n.residentClock&&(!s||typeof n.transferResidentClock!=`function`))throw TypeError(`Resident clock requires private chain ownership until batch admission`);if(u.exactMass.finiteWall&&!n.finiteWall)throw TypeError(`A private chain continuation cannot drop its finite wall state`);if(n.finiteWall&&(!s||n.finiteWall.device!==u.device||typeof n.transferFiniteWall!=`function`))throw TypeError(`Finite wall requires private chain ownership until batch admission`);if(n.reactionLineage&&(!s||n.reactionLineage.device!==u.device||typeof n.transferReactionLineage!=`function`))throw TypeError(`Reaction lineage requires its private producer handover`);if(u.exactMass.residualHistory&&!n.residualHistory)throw TypeError(`Private continuation cannot drop its canonical residual history`);if(n.residualHistory){if(!s||typeof n.transferResidualHistory!=`function`)throw TypeError(`Canonical residual history requires private chain handover`);N(n.residualHistory,u.device)}if(s&&(u.exactMass.residentHistory&&!n.residentProductMass||(n.residentProductMass??null)!==(n.residentHistoryHolder?.handle??null)))throw TypeError(`Private chain cannot drop or replace its retained product history`);n.residentHistoryHolder?.read.validate();let y=ce(f,{device:u.device}),b=t;try{if(b||=Vf(e,null),!b||b.destroyed||b.admissionClosed||b.destroyRequested||b.stateBuffer!==r||b.thermoBuffer!==i||`exactMassInventory`in e&&e.exactMassInventory!==p||`exactMassInventoryRange`in e&&e.exactMassInventoryRange!==m)throw TypeError(`Exact inventory successor has no compatible private particle lifecycle`);e.phaseCarrierPlan&&Object.freeze(e.phaseCarrierPlan);let t=qd.map(t=>[t,e[t]]);bp(n.sourceRead,[e.stateBuffer,e.thermoBuffer,e.identityBuffer]),Object.defineProperty(e,"exactMassInventory",{value:p,enumerable:!0}),Object.defineProperty(e,"exactMassInventoryRange",{value:m,enumerable:!0}),h&&n.transferExactQuantities(),_&&n.transferExactEnergy();let s=n.parcels?n.transferParcels():null,c=s?{owners:0,value:s.parcels,destroy:s.destroy}:v?u.exactMass.parcels??null:null,l=n.residentClock?n.transferResidentClock():null,d=n.finiteWall?n.transferFiniteWall():null,f=n.reactionLineage?n.transferReactionLineage():null,x=f?{owners:0,value:f.lineage,destroy:f.destroy}:u.exactMass.reactionLineage??null,S=n.residualHistory?n.transferResidualHistory():null,C=null;if(S){let e;try{e=M(S.history,{device:u.device})}catch(e){throw S.destroy(),e}C={owners:0,value:S.history,read:e,destroy(){e.release(),S.destroy()}}}let w=n.residentHistoryHolder??null;return b.exactMass={family:p,read:y,range:m,quantities:g,energy:v,parcels:c,residentClock:l,finiteWall:d,reactionLineage:x,residentHistory:w,residualHistory:C,...u.exactMass.mechanicsOnly?{mechanicsOnly:!0,mechanicsSourceRead:u.exactMass.mechanicsSourceRead}:{},identityOwners:u.exactMass.identityOwners,retired:!1,sourceFields:t,active:!a,spatialPublicationPlan:o,validateSpatialCommit:a?.validateSchroederSpatialExactMassCommitPlan,validateSpatialPublication:a?.validateSchroederSpatialExactMassPublicationWindow},b.exactMass.identityOwners.count++,g&&g.owners++,v&&v.owners++,c&&c.owners++,x&&x.owners++,C&&C.owners++,w&&w.owners++,p}catch(e){throw b?.exactMass?.read===y&&(b.exactMass.identityOwners.count--,b.exactMass=null),de(y,{deferInBurst:!0}),e}}function Rp(e,{transaction:t,generation:n,nextParticleUploads:r}={}){let i=Z.get(e),a=i?.exactMass;return!!(a&&a.active===!1&&!i.destroyRequested&&!i.admissionClosed&&cp(e,i)&&a.validateSpatialCommit?.(a.spatialPublicationPlan,{transaction:t,generation:n,nextParticleUploads:r}))}function zp({plan:e,commitReceipt:t,nextParticleUploads:n}={}){let r=n?.sphParticleUpload,i=Z.get(r),a=i?.exactMass;if(!a||a.active!==!1||a.spatialPublicationPlan!==e||i.destroyRequested||i.admissionClosed||!cp(r,i)||!a.validateSpatialPublication?.(e,{commitReceipt:t,nextParticleUploads:n}))throw TypeError(`Exact particle activation requires its genuine SS publication window`);a.active=!0;try{let e=mp(r,i.device,{mlsMpmParticleUpload:n.mlsMpmParticleUpload});return a.spatialPublicationPlan=null,a.validateSpatialCommit=null,a.validateSpatialPublication=null,e}catch(e){throw a.active=!1,e}}function Bp(e,t){let n=Z.get(t),r=n?.exactMass;return!r||r.active!==!1||r.spatialPublicationPlan!==e||r.retired?!1:(n.admissionClosed=!0,pp(n),r.spatialPublicationPlan=null,r.validateSpatialCommit=null,r.validateSpatialPublication=null,!0)}function Vp(e,t){if(yl(e?.sphParticleState)||sp(e?.sphParticleUpload)||[`sourceStateBuffer`,`sourceThermoBuffer`,`stateBuffer`,`thermoBuffer`,`identityBuffer`,`productEventBuffer`].some(t=>Ud.has(e?.[t])))throw TypeError(`${t} requires an authenticated exact-inventory continuation; legacy mass path is not admitted`)}function Hp(e,t){if(e?.status!==`webgpu-uploaded`||e.destroyed||!t||!e.stateBuffer||!e.thermoBuffer||I(e.stateBuffer)!==t||I(e.thermoBuffer)!==t||![e.identityBuffer,e.materialPropertyBankWarmInputBuffer,e.materialPropertyBankParticleSizeBuffer].filter(Boolean).every(e=>I(e)===t))return!1;let n=Z.get(e)||null;return cp(e,n)?af(e)?!!(n&&$(e,n,t)):!!(n&&n.dispersedMediumOptics==null&&$(e,n,t)):!1}function Up(e,t={}){let{materialProperties:n={},initialParticleSpacing:i=null,condensableThermodynamicsByMaterial:a={}}=t;if(!e?.particles||!Array.isArray(e.particles))throw TypeError(`buildMlsMpmGpuParticleBuffers requires a SPH state with particles`);let s=Ef(e,t),c=e.particles.length,l=Ho(e.phaseCarrierPlan,c),u=new Float32Array(c*Ac),d=[],f=as(n,a);for(let t=0;t<c;t+=1){let r=e.particles[t],i=r.material||`unknown`,a=mf(i,n),o=f(r)??wf(r,a),c=Of(r,a,o,s),l=yf(r.mpmF,_f()),p=yf(r.mpmC,vf()),m=hf(a,o.stablePhase,r,o),h=o.phaseCaloric===!0?o.referenceVolumeM3:Q(r.mpmVolume0,m>0?Q(r.massKg)/m:0),g=Q(r.mpmJ,1),_=Sf(r,o,a),v=Q(r.phaseVolumeReferenceMassKg,Q(r.massKg,0)),y=t*Ac;u.set([l[0],l[1],l[2],l[3],l[4],l[5],l[6],l[7],l[8],p[0],p[1],p[2],p[3],p[4],p[5],p[6],p[7],p[8],g,h,bf(r,o,c),_,c.effectiveBulkModulusPa,c.shearModulusPa,c.lameLambdaPa,c.soundSpeedMPerS,c.eosModelId,r.phaseCompanionSlot===!0?_:c.constitutiveStatus,Math.max(Q(r.hydrostaticPressurePa,0),0),c.dynamicViscosityPaS,c.surfaceTensionNPerM,v],y),d.push({id:r.id??`p${t}`,material:i,phase:o.stablePhase,solid:c.solid,status:_,spareProductSlot:r.spareProductSlot===!0,...r.spareSplitSlot===!0?{spareSplitSlot:!0}:{},phaseCompanionSlot:r.phaseCompanionSlot===!0,effectiveBulkModulusPa:c.effectiveBulkModulusPa,shearModulusPa:c.shearModulusPa,lameLambdaPa:c.lameLambdaPa,soundSpeedMPerS:c.soundSpeedMPerS,eosModelId:c.eosModelId,resolvedAbsolutePressurePa:Math.max(Q(r.hydrostaticPressurePa,0),0),hydrostaticPressurePa:Math.max(Q(r.hydrostaticPressurePa,0),0),dynamicViscosityPaS:c.dynamicViscosityPaS,surfaceTensionNPerM:c.surfaceTensionNPerM,phaseVolumeReferenceMassKg:v})}let p=Ua(i?.materialPropertyBankWarmInputs),m=Wa(i),h=tl({particles:e.particles,metadata:d,mechanics:u,mechanicsStrideFloats:Ac,particleInitializationRows:i?.algorithmMaterialParticleInitializationRows??null}),g=ol({mlsMpmMechanicsRows:h}),_=sl({particleInitializationRows:i?.algorithmMaterialParticleInitializationRows??null,mlsMpmMechanicsRows:h,contactRows:g});return{schema:r,status:`cpu-derived-gpu-buffer-ready`,...Xd(e),...f.signature?{phaseCaloricInitializationSignature:f.signature}:{},particleCount:c,step:e.step??0,time:e.time??0,mechanicsLayout:[...o],mechanicsStrideFloats:Ac,mechanicsStrideBytes:Ac*Float32Array.BYTES_PER_ELEMENT,soundSpeedScale:s.soundSpeedScale,cflMaxSoundSpeedMPerS:s.cflMaxSoundSpeedMPerS,liquidCflMaxSoundSpeedMPerS:s.liquidCflMaxSoundSpeedMPerS,implicitPressure:e.gpuMechanics?.implicitPressure??null,minGasSoundSpeedMPerS:s.minGasSoundSpeedMPerS,viscosityEnabled:s.viscosityEnabled,mlsMpmArtificialViscosityAlpha:s.mlsMpmArtificialViscosityAlpha,viscosityLengthM:s.viscosityLengthM,liquidWallDampingAlpha:s.liquidWallDampingAlpha,liquidWallDampingDistanceM:s.liquidWallDampingDistanceM,particleSeparationRelaxation:s.particleSeparationRelaxation,particleSeparationVelocityDamping:s.particleSeparationVelocityDamping,mechanicsDtS:Q(e.gpuMechanics?.dt,0),mechanicalSubsteps:Math.max(1,Math.round(Q(e.gpuMechanics?.mechanicalSubsteps,1))),gridCflFactor:Q(e.gpuMechanics?.gridCflFactor,0),gravityMPerS2:Array.isArray(e.gpuMechanics?.gravityMPerS2)?e.gpuMechanics.gravityMPerS2.map(e=>Q(e,0)):[0,-9.80665,0],mechanics:u,metadata:d,phaseCarrierPlan:l,materialPropertyBankWarmInputTable:p,materialPropertyBankParticleSizeTable:m,algorithmMaterialMlsMpmMechanicsRows:h,algorithmMaterialContactRows:g,algorithmMaterialSurfaceExtractionRows:_,scientificValidation:!1,sphValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1}}function Wp(e,t,{initialStorageGeneration:n=null}={}){if(!e?.createBuffer||!e.queue?.writeBuffer)throw TypeError(`uploadMlsMpmGpuParticleBuffers requires a WebGPU-like device with queue.writeBuffer`);if(t?.schema!==`peercompute.ulg.mls-mpm-gpu-particle-buffer.v0`)throw TypeError(`uploadMlsMpmGpuParticleBuffers requires a packed MLS-MPM GPU particle buffer`);if(n!==null&&(!Number.isInteger(n)||n<1||n>4294967295||t.storageGeneration!=null&&t.storageGeneration!==n))throw TypeError(`Initial upload generation must agree with the cold source when declared`);let r=Ho(t.phaseCarrierPlan,t.particleCount),i=(t.step??0)===0&&(t.time??0)===0?t.mechanics.slice():null,a=jf(e,`ulg-mls-mpm-material-bank-warm-input-rows`,t.materialPropertyBankWarmInputTable?.rows),o=jf(e,`ulg-mls-mpm-material-bank-particle-size-rows`,t.materialPropertyBankParticleSizeTable?.rows),s={schema:d,status:`webgpu-uploaded`,sourceSchema:t.schema,particleCount:t.particleCount,physicsTick:t.physicsTick??null,physicsSubstep:t.physicsSubstep??null,positionEpoch:t.positionEpoch??null,topologyEpoch:t.topologyEpoch??null,chartEpoch:t.chartEpoch??null,levelEpoch:t.levelEpoch??null,supportEpoch:t.supportEpoch??null,storageGeneration:n??(Number.isInteger(Number(t.storageGeneration))&&Number(t.storageGeneration)>0?Number(t.storageGeneration):null),bufferFamilyGeneration:n??t.storageGeneration??null,mechanicsStrideBytes:t.mechanicsStrideBytes,mechanicsBufferByteLength:Math.max(4,t.mechanics.byteLength),mechanicsBuffer:Af(e,`ulg-mls-mpm-particle-mechanics`,i??t.mechanics,{copySource:!0}),phaseCarrierPlan:r,materialPropertyBankWarmInputBuffer:a,materialPropertyBankParticleSizeBuffer:o,materialPropertyBankWarmInputRowCount:t.materialPropertyBankWarmInputTable?.rowCount??0,materialPropertyBankParticleSizeRowCount:t.materialPropertyBankParticleSizeTable?.rowCount??0,ownsMechanicsBuffer:!0,ownsMaterialPropertyBankWarmInputBuffer:!!a,ownsMaterialPropertyBankParticleSizeBuffer:!!o,scientificValidation:!1,sphValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1};return Np(s,null,e),kp.get(s).coldMechanics=i,s}function Gp(e,t){return e?.status!==`webgpu-uploaded`||e.destroyed||!t||!e.mechanicsBuffer||I(e.mechanicsBuffer)!==t?!1:[e.materialPropertyBankWarmInputBuffer,e.materialPropertyBankParticleSizeBuffer].filter(Boolean).every(e=>I(e)===t)}function Kp(e,t){if(!e)return!1;let n=O(e,t);return n&&(Ud.delete(e),Ap.delete(e)),n}function qp(e){!e||e.destroyed||Fp(e,t=>Jp(e,t))||Jp(e)}function Jp(e,t=e){t===e&&e.destroyed||(t.ownsMechanicsBuffer!==!1&&O(t.mechanicsBuffer)&&Ap.delete(t.mechanicsBuffer),t.ownsMaterialPropertyBankWarmInputBuffer!==!1&&t.materialPropertyBankWarmInputBuffer?.destroy?.(),t.ownsMaterialPropertyBankParticleSizeBuffer!==!1&&t.materialPropertyBankParticleSizeBuffer?.destroy?.(),e.destroyed=!0)}function Yp(e){if(!e)return!1;let t=Z.get(e)||null;if(!t&&sp(e))throw TypeError(`Exact particle retirement requires the original private upload owner`);if((t?t.destroyed:e.destroyed)||Xp(t))return!1;let n=t?t.activeBorrowCount+t.exactMassActiveReadCount:0;if(!t)try{n=Math.max(0,Math.floor(Number(e.__ulgActiveBorrowCount)||0))}catch{n=0}return n>0?(t&&(t.destroyRequested=!0),!1):Bf(e,t)}function Xp(e){let t=e?.exactMass;if(!t?.retireOwner)return!1;let n=t.retireOwner();return e.admissionClosed=!0,n.catch(e=>{t.retirementError=e}),!0}function Zp(e){if(e?.schema!==`peercompute.ulg.sph-gpu-particle-buffer.v0`)throw TypeError(`decodeSphGpuParticleRows requires a packed SPH GPU particle buffer`);let t=[];for(let n=0;n<e.particleCount;n+=1){let r=n*Dc,i=n*Oc,a=n*kc;t.push({index:n,metadata:e.metadata[n],positionM:[e.state[r],e.state[r+1],e.state[r+2]],massKg:e.state[r+3],velocityMPerS:[e.state[r+4],e.state[r+5],e.state[r+6]],specificInternalEnergyJPerKg:e.state[r+7],materialId:e.thermo[i],phaseId:e.thermo[i+1],temperatureK:e.thermo[i+2],restDensityKgPerM3:e.thermo[i+3],phaseFractions:{solid:e.thermo[i+4],liquid:e.thermo[i+5],gas:e.thermo[i+6],plasma:e.thermo[i+7]},smoothingLengthM:e.thermo[i+8],representedEntityCount:e.thermo[i+9],status:e.thermo[i+10],visualParticleRadiusM:e.thermo[i+11],renderDomainId:e.identity instanceof Uint32Array?e.identity[a]:0,renderDomainKey:e.metadata?.[n]?.renderDomainKey??null})}return t}function Qp(e){if(e?.schema!==`peercompute.ulg.sph-gpu-particle-buffer.v0`)throw TypeError(`sphGpuParticleStateHasGasCandidateIndication requires a packed SPH GPU particle buffer`);let t=Number(e.particleCount);if(!Number.isSafeInteger(t)||Object.is(t,-0)||t<0||!(e.state instanceof Float32Array)||!(e.thermo instanceof Float32Array)||e.state.length<t*Dc||e.thermo.length<t*Oc)throw RangeError(`packed SPH GPU particle rows do not cover an exact live particle prefix`);let n=Math.fround(1e-5);for(let r=0;r<t;r+=1){let t=r*Dc,i=r*Oc,a=e.state[t+3];if(Number.isFinite(a)&&a===0)continue;let o=e.thermo[i+1],s=e.thermo[i+4],c=e.thermo[i+5],l=e.thermo[i+6],u=e.thermo[i+7],d=Number.isFinite(o)&&o>io.gas-.5&&o<io.gas+.5,f=Number.isFinite(s)&&Math.abs(s)<=n&&Number.isFinite(c)&&Math.abs(c)<=n&&Number.isFinite(l)&&Math.abs(l-1)<=n&&Number.isFinite(u)&&Math.abs(u)<=n;if(!(!d&&!f))return!0}return!1}function $p(e){if(e?.schema!==`peercompute.ulg.mls-mpm-gpu-particle-buffer.v0`)throw TypeError(`decodeMlsMpmGpuParticleRows requires a packed MLS-MPM GPU particle buffer`);let t=[];for(let n=0;n<e.particleCount;n+=1){let r=n*Ac;t.push({index:n,metadata:e.metadata[n],deformationF:[e.mechanics[r],e.mechanics[r+1],e.mechanics[r+2],e.mechanics[r+3],e.mechanics[r+4],e.mechanics[r+5],e.mechanics[r+6],e.mechanics[r+7],e.mechanics[r+8]],affineC:[e.mechanics[r+9],e.mechanics[r+10],e.mechanics[r+11],e.mechanics[r+12],e.mechanics[r+13],e.mechanics[r+14],e.mechanics[r+15],e.mechanics[r+16],e.mechanics[r+17]],volumeRatioJ:e.mechanics[r+18],restVolumeM3:e.mechanics[r+19],solidFlag:e.mechanics[r+20],status:e.mechanics[r+21],effectiveBulkModulusPa:e.mechanics[r+22],shearModulusPa:e.mechanics[r+23],lameLambdaPa:e.mechanics[r+24],soundSpeedMPerS:e.mechanics[r+25],eosModelId:e.mechanics[r+26],constitutiveStatus:e.mechanics[r+27],resolvedAbsolutePressurePa:e.mechanics[r+28],hydrostaticPressurePa:e.mechanics[r+28],dynamicViscosityPaS:e.mechanics[r+29],surfaceTensionNPerM:e.mechanics[r+30],phaseVolumeReferenceMassKg:e.mechanics[r+31]})}return t}export{fd as $,xa as $n,Ee as $r,yc as $t,Fp as A,Uo as An,dt as Ar,du as At,Ip as B,vo as Bn,Ve as Br,ou as Bt,Sp as C,Jo as Cn,qt as Cr,lu as Ct,gp as D,Bo as Dn,nt as Dr,Wl as Dt,Kp as E,Yo as En,Kt as Er,Il as Et,sp as F,ro as Fn,Ye as Fr,Bl as Ft,Td as G,Za as Gn,We as Gr,qc as Gt,Rp as H,Ea as Hn,Ge as Hr,fu as Ht,ap as I,No as In,Je as Ir,zl as It,Cd as J,Ba as Jn,he as Jr,kc as Jt,Pd as K,Qa as Kn,Ie as Kr,Bc as Kt,op as L,uo as Ln,je as Lr,Yl as Lt,Fd as M,zo as Mn,vt as Mr,Kl as Mt,cf as N,Io as Nn,Xe as Nr,Jl as Nt,df as O,Ho as On,tt as Or,Gl as Ot,af as P,io as Pn,Qe as Pr,ql as Pt,dd as Q,za as Qn,Ce as Qr,Tc as Qt,tp as R,Fo as Rn,Ae as Rr,Xl as Rt,bp as S,Xo as Sn,zn as Sr,Ul as St,Yf as T,Ko as Tn,Nn as Tr,Ll as Tt,_p as U,wa as Un,He as Ur,uu as Ut,Qf as V,_o as Vn,Be as Vr,mu as Vt,Ed as W,Ua as Wn,Fe as Wr,xl as Wt,Sd as X,Va as Xn,be as Xr,Oc as Xt,wd as Y,Ha as Yn,ge as Yr,Dc as Yt,od as Z,Ra as Zn,ke as Zr,uc as Zt,Dp as _,es as _n,Jr as _r,Vl as _t,mp as a,cc as an,qi as ar,$u as at,Zf as b,Qo as bn,Kn as br,cu as bt,Xf as c,ss as cn,ar as cr,Xu as ct,Tp as d,bs as dn,Oi as dr,Ql as dt,Te as ei,Ec as en,Sa as er,sd as et,Mp as f,gs as fn,Ci as fr,pu as ft,kf as g,rs as gn,Kr as gr,tu as gt,Up as h,hs as hn,Sr as hr,nu as ht,Bp as i,oc as in,Xi as ir,id as it,$f as j,Ro as jn,lt as jr,iu as jt,zf as k,Vo as kn,ft as kr,au as kt,Vp as l,us as ln,sr as lr,nd as lt,Cp as m,ms as mn,oi as mr,su as mt,Ld as n,wc as nn,ua as nr,td as nt,zp as o,zs as on,Ji as or,rd as ot,jp as p,ys as pn,Gi as pr,eu as pt,Nd as q,Wa as qn,me as qr,Ac as qt,sf as r,vc as rn,fa as rr,Ju as rt,qf as s,_s as sn,aa as sr,Zu as st,Id as t,De as ti,bc as tn,oa as tr,ld as tt,np as u,K as un,or as ur,Zl as ut,of as v,$o as vn,Vn as vr,Hl as vt,xp as w,qo as wn,Mn as wr,ru as wt,hp as x,Wo as xn,qn as xr,Nl as xt,Jf as y,as as yn,Wn as yr,Rl as yt,ff as z,yo as zn,Me as zr,$l as zt};