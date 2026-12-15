import{n as e}from"./chunk-QTnfLwEv.js";import{J as t,Ot as n,Y as r,_r as i,c as a,gr as o,hr as s,kt as c,q as l,rt as u}from"./src-d8EMDSVw.js";import{Ar as d,Dr as f,Fr as p,Ir as m,Pr as h,kr as g}from"./wgsl-DC1wsuqP.js";import{a as _,c as v,i as y,r as b,s as x,t as S}from"./sphExactMassWgsl-quqzAZyn.js";import{C,E as w,I as T,g as E,o as D,p as O,s as k,v as A}from"./responseFunctionGpu-CqHkBnit.js";import{b as j,c as M,l as N,o as P}from"./webgpuComputeLayout-BsXzVqBb.js";import{o as F,r as ee}from"./sphReactionResidualHistoryGpu-B4HLfMQ2.js";import{c as I,i as te,o as L}from"./sphGpuDeviceIdentity-CsdIpAMj.js";import{a as ne,c as re,d as ie,f as ae,l as oe,n as se,r as ce,u as le}from"./sphExactThermalEnergyWgsl-Vn1hPWeX.js";import{a as ue,i as de,l as fe,n as pe,o as me,t as he}from"./sphExactMassInventoryGpu-BpmFc0xl.js";import{q as ge}from"./sphRetiredExactStubs-pWDwmcgv.js";const _e=`peercompute.ulg.condensable-thermodynamics.v1`,ve=8.314462618,ye=`peercompute.ulg.ideal-gas-caloric.v1`,be=new WeakSet,xe=[`schema`,`energyBasis`,`provenance`,`molarMassKgPerMol`,`referenceTemperatureK`,`referencePressurePa`,`minTemperatureK`,`maxTemperatureK`,`maxPressurePa`];function Se(e,t){if(!e||typeof e!=`object`||Array.isArray(e)||![Object.prototype,null].includes(Object.getPrototypeOf(e)))throw TypeError(`Phase caloric input must be a plain data record`);for(let n of Reflect.ownKeys(e))if(!t.includes(n)||!Object.hasOwn(Object.getOwnPropertyDescriptor(e,n),`value`))throw TypeError(`Unsupported phase caloric input field: `+String(n))}function Ce(e){if(Se(e,[...xe,`liquidReferenceEnthalpyJPerKg`,`vaporizationReferenceEnthalpyJPerKg`,`liquidCpJPerKgK`,`vaporCpJPerKgK`,`liquidDensityKgPerM3`,`vaporMaxTemperatureK`,`solidCaloric`,`cvJPerKgK`,`referenceSpecificInternalEnergyJPerKg`]),e?.schema===`peercompute.ulg.condensable-thermodynamics.v1`)return Se(e,[...xe,`liquidReferenceEnthalpyJPerKg`,`vaporizationReferenceEnthalpyJPerKg`,`liquidCpJPerKgK`,`vaporCpJPerKgK`,`liquidDensityKgPerM3`,`vaporMaxTemperatureK`,`solidCaloric`]),e.solidCaloric!==void 0&&Se(e.solidCaloric,[`referenceTemperatureK`,`referencePressurePa`,`fusionEnthalpyJPerKg`,`cpJPerKgK`,`densityKgPerM3`,`minTemperatureK`,`maxTemperatureK`,`provenance`]),we(e);if(e?.schema===`peercompute.ulg.ideal-gas-caloric.v1`)return Se(e,[...xe,`cvJPerKgK`,`referenceSpecificInternalEnergyJPerKg`]),Ee(e);throw TypeError(`Unsupported phase caloric input schema`)}function R(e,t){if(typeof e!=`number`||!Number.isFinite(e))throw TypeError(`${t} must be a finite number`);return e}function z(e,t){if(!(R(e,t)>0))throw RangeError(`${t} must be positive`);return e}function we(e){if(e?.schema!==`peercompute.ulg.condensable-thermodynamics.v1`||e.energyBasis!==`specific-enthalpy-at-reference-pressure`)throw TypeError(`Explicit condensable schema and enthalpy reference basis required`);if(typeof e.provenance!=`string`||!e.provenance.trim())throw TypeError(`Condensable reference provenance required`);let t={schema:_e,energyBasis:`specific-enthalpy-at-reference-pressure`,model:`constant-cp-ideal-vapor-incompressible-liquid`,provenance:e.provenance,scientificValidation:!1,liveStateEnrollment:!1};for(let n of[`referenceTemperatureK`,`referencePressurePa`,`vaporizationReferenceEnthalpyJPerKg`,`liquidCpJPerKgK`,`vaporCpJPerKgK`,`liquidDensityKgPerM3`,`molarMassKgPerMol`,`minTemperatureK`,`maxTemperatureK`,`maxPressurePa`])t[n]=z(e[n],n);if(t.liquidReferenceEnthalpyJPerKg=R(e.liquidReferenceEnthalpyJPerKg,`liquidReferenceEnthalpyJPerKg`),!(t.minTemperatureK<t.maxTemperatureK)||t.referenceTemperatureK<t.minTemperatureK||t.referenceTemperatureK>t.maxTemperatureK||t.maxPressurePa<t.referencePressurePa)throw RangeError(`Reference state must be inside the declared validity domain`);let n=Object.getOwnPropertyDescriptor(e,`vaporMaxTemperatureK`);if(`vaporMaxTemperatureK`in e&&(!n||!Object.hasOwn(n,`value`)))throw TypeError(`vaporMaxTemperatureK must be an own data property`);let r=n?.value;if(t.vaporMaxTemperatureK=r===void 0?t.maxTemperatureK:z(r,`vaporMaxTemperatureK`),t.vaporMaxTemperatureK<t.maxTemperatureK)throw RangeError(`vaporMaxTemperatureK must be at least maxTemperatureK`);t.specificGasConstantJPerKgK=ve/t.molarMassKgPerMol,t.liquidCvJPerKgK=t.liquidCpJPerKgK,t.vaporCvJPerKgK=t.vaporCpJPerKgK-t.specificGasConstantJPerKgK,z(t.specificGasConstantJPerKgK,`specificGasConstantJPerKgK`),z(t.vaporCvJPerKgK,`vaporCvJPerKgK`),t.liquidSpecificVolumeM3PerKg=1/t.liquidDensityKgPerM3,t.liquidReferenceInternalEnergyJPerKg=t.liquidReferenceEnthalpyJPerKg-t.referencePressurePa*t.liquidSpecificVolumeM3PerKg,t.vaporReferenceInternalEnergyJPerKg=t.liquidReferenceEnthalpyJPerKg+t.vaporizationReferenceEnthalpyJPerKg-t.specificGasConstantJPerKgK*t.referenceTemperatureK,t.vaporizationReferenceInternalEnergyJPerKg=t.vaporizationReferenceEnthalpyJPerKg-t.specificGasConstantJPerKgK*t.referenceTemperatureK+t.referencePressurePa*t.liquidSpecificVolumeM3PerKg;for(let e of[`liquidSpecificVolumeM3PerKg`,`liquidReferenceInternalEnergyJPerKg`,`vaporReferenceInternalEnergyJPerKg`,`vaporizationReferenceInternalEnergyJPerKg`])R(t[e],e);if(!(t.referencePressurePa*t.liquidSpecificVolumeM3PerKg<t.specificGasConstantJPerKgK*t.referenceTemperatureK))throw RangeError(`Reference vapor must be less dense than liquid`);for(let e of[t.minTemperatureK,t.maxTemperatureK])z(t.vaporizationReferenceInternalEnergyJPerKg+(t.vaporCvJPerKgK-t.liquidCvJPerKgK)*(e-t.referenceTemperatureK),`vaporization internal-energy gap throughout validity domain`),z(t.vaporizationReferenceEnthalpyJPerKg+(t.vaporCpJPerKgK-t.liquidCpJPerKgK)*(e-t.referenceTemperatureK)-t.liquidSpecificVolumeM3PerKg*(t.maxPressurePa-t.referencePressurePa),`vaporization enthalpy throughout validity domain`);for(let e of[`liquid`,`vapor`]){let n=t[`${e}ReferenceInternalEnergyJPerKg`],r=t[`${e}CvJPerKgK`],i=e===`vapor`?t.vaporMaxTemperatureK:t.maxTemperatureK,a=n+r*(t.minTemperatureK-t.referenceTemperatureK),o=n+r*(i-t.referenceTemperatureK);if(!Number.isFinite(a)||!Number.isFinite(o)||!(a<o))throw RangeError(`Unrepresentable phase caloric basis or collapsed energy domain`);t[`${e}EnergyMinJPerKg`]=a,t[`${e}EnergyMaxJPerKg`]=o}if(e.solidCaloric!==void 0){let n=e.solidCaloric;if(!n||typeof n!=`object`||Array.isArray(n)||typeof n.provenance!=`string`||!n.provenance.trim())throw TypeError(`Explicit solid caloric inputs and provenance required`);let r={phase:`solid`,provenance:n.provenance};for(let e of[`referenceTemperatureK`,`referencePressurePa`,`fusionEnthalpyJPerKg`,`cpJPerKgK`,`densityKgPerM3`,`minTemperatureK`,`maxTemperatureK`])r[e]=z(n[e],`solidCaloric.${e}`);if(!(r.minTemperatureK<r.maxTemperatureK)||r.referenceTemperatureK<r.minTemperatureK||r.referenceTemperatureK>r.maxTemperatureK||r.referenceTemperatureK<t.minTemperatureK||r.referenceTemperatureK>t.maxTemperatureK||r.referencePressurePa>t.maxPressurePa)throw RangeError(`Fusion reference must be inside both declared phase domains`);if(r.referenceInternalEnergyJPerKg=R(t.liquidReferenceInternalEnergyJPerKg+t.liquidCvJPerKgK*(r.referenceTemperatureK-t.referenceTemperatureK)+r.referencePressurePa*(t.liquidSpecificVolumeM3PerKg-1/r.densityKgPerM3)-r.fusionEnthalpyJPerKg,`solid reference internal energy`),r.cvJPerKgK=r.cpJPerKgK,r.energyMinJPerKg=R(r.referenceInternalEnergyJPerKg+r.cvJPerKgK*(r.minTemperatureK-r.referenceTemperatureK),`solid minimum U`),r.energyMaxJPerKg=R(r.referenceInternalEnergyJPerKg+r.cvJPerKgK*(r.maxTemperatureK-r.referenceTemperatureK),`solid maximum U`),!(r.energyMinJPerKg<r.energyMaxJPerKg))throw RangeError(`Collapsed solid caloric domain`);t.solidCaloric=Object.freeze(r)}be.add(t);try{for(let e of[t.minTemperatureK,t.maxTemperatureK])for(let n of[0,t.maxPressurePa])je(t,{temperatureK:e,totalPressurePa:n});if(t.vaporMaxTemperatureK>t.maxTemperatureK)for(let e of[0,t.maxPressurePa])Ae(t,{phase:`gas`,specificInternalEnergyJPerKg:t.vaporEnergyMaxJPerKg,totalPressurePa:e})}catch(e){throw be.delete(t),RangeError(`Unrepresentable thermodynamics in declared validity domain`,{cause:e})}return Object.freeze(t)}function Te(e){return be.has(e)&&e.schema===`peercompute.ulg.condensable-thermodynamics.v1`}function Ee(e){if(e?.schema!==`peercompute.ulg.ideal-gas-caloric.v1`||e.energyBasis!==`specific-internal-energy-at-reference-temperature`||typeof e.provenance!=`string`||!e.provenance.trim())throw TypeError(`Explicit ideal-gas caloric schema, energy basis and provenance required`);let t={schema:ye,energyBasis:e.energyBasis,model:`constant-cv-ideal-gas-only`,provenance:e.provenance,scientificValidation:!1,liveStateEnrollment:!1};for(let n of[`molarMassKgPerMol`,`referenceTemperatureK`,`referencePressurePa`,`minTemperatureK`,`maxTemperatureK`,`maxPressurePa`])t[n]=z(e[n],n);if(t.vaporCvJPerKgK=z(e.cvJPerKgK,`cvJPerKgK`),t.vaporReferenceInternalEnergyJPerKg=R(e.referenceSpecificInternalEnergyJPerKg,`referenceSpecificInternalEnergyJPerKg`),!(t.minTemperatureK<t.maxTemperatureK)||t.referenceTemperatureK<t.minTemperatureK||t.referenceTemperatureK>t.maxTemperatureK||t.referencePressurePa>t.maxPressurePa)throw RangeError(`Gas reference must be inside its declared domain`);t.specificGasConstantJPerKgK=z(ve/t.molarMassKgPerMol,`gas specific R`),t.vaporCpJPerKgK=z(t.vaporCvJPerKgK+t.specificGasConstantJPerKgK,`gas Cp`);for(let[e,n]of[[`Min`,t.minTemperatureK],[`Max`,t.maxTemperatureK]])t[`vaporEnergy${e}JPerKg`]=R(t.vaporReferenceInternalEnergyJPerKg+t.vaporCvJPerKgK*(n-t.referenceTemperatureK),`gas ${e} U`);if(!(t.vaporEnergyMinJPerKg<t.vaporEnergyMaxJPerKg))throw RangeError(`Collapsed gas caloric domain`);return z(t.referencePressurePa/(t.specificGasConstantJPerKgK*t.referenceTemperatureK),`gas reference density`),be.add(t),Object.freeze(t)}function De(e){return be.has(e)}function Oe(e){return be.has(e)&&e.schema===`peercompute.ulg.ideal-gas-caloric.v1`}function ke(e){if(!be.has(e))throw TypeError(`Original created phase caloric model required`);let t=(Te(e)?[`liquid`,`gas`]:[`gas`]).map(t=>{let n=t===`gas`?`vapor`:`liquid`,r=t===`gas`&&Te(e)?e.vaporMaxTemperatureK:e.maxTemperatureK;return Object.freeze({phase:t,referenceTemperatureK:e.referenceTemperatureK,referenceInternalEnergyJPerKg:e[`${n}ReferenceInternalEnergyJPerKg`],cpJPerKgK:e[`${n}CpJPerKgK`],cvJPerKgK:e[`${n}CvJPerKgK`],energyMinJPerKg:e[`${n}EnergyMinJPerKg`],energyMaxJPerKg:e[`${n}EnergyMaxJPerKg`],minTemperatureK:e.minTemperatureK,maxTemperatureK:r,densityKgPerM3:t===`gas`?101325/(e.specificGasConstantJPerKgK*e.referenceTemperatureK):e.liquidDensityKgPerM3})});return e.solidCaloric&&t.unshift(e.solidCaloric),Object.freeze(t)}function Ae(e,{phase:t,specificInternalEnergyJPerKg:n,totalPressurePa:r}={}){if(!be.has(e))throw TypeError(`Created condensable thermodynamic model required`);if(Oe(e)||t===`solid`){let i=ke(e).find(e=>e.phase===t);if(!i)throw TypeError(`Explicit enrolled caloric phase required`);if(R(n,`specificInternalEnergyJPerKg`),R(r,`totalPressurePa`),n<i.energyMinJPerKg||n>i.energyMaxJPerKg||r<0||r>e.maxPressurePa)throw RangeError(`State outside declared caloric domain`);let a=n===i.energyMinJPerKg?i.minTemperatureK:n===i.energyMaxJPerKg?i.maxTemperatureK:i.referenceTemperatureK+(n-i.referenceInternalEnergyJPerKg)/i.cvJPerKgK;return Object.freeze({phase:t,temperatureK:a,specificInternalEnergyJPerKg:n,cvJPerKgK:i.cvJPerKgK,energyMinJPerKg:i.energyMinJPerKg,energyMaxJPerKg:i.energyMaxJPerKg,specificEnthalpyJPerKg:R(n+(t===`gas`?e.specificGasConstantJPerKgK*a:r/i.densityKgPerM3),`specific enthalpy`)})}if(t!==`liquid`&&t!==`gas`)throw TypeError(`Explicit liquid or gas phase required; no phase inference from energy`);R(n,`specificInternalEnergyJPerKg`);let i=t===`liquid`,a=i?e.liquidReferenceInternalEnergyJPerKg:e.vaporReferenceInternalEnergyJPerKg,o=i?e.liquidCvJPerKgK:e.vaporCvJPerKgK,s=i?e.liquidEnergyMinJPerKg:e.vaporEnergyMinJPerKg,c=i?e.liquidEnergyMaxJPerKg:e.vaporEnergyMaxJPerKg,l=i?e.maxTemperatureK:e.vaporMaxTemperatureK;if(n<s||n>c)throw RangeError(`Phase-specific energy outside declared caloric domain`);let u=n===s?e.minTemperatureK:n===c?l:e.referenceTemperatureK+(n-a)/o;if(!Number.isFinite(u)||u<e.minTemperatureK||u>l)throw RangeError(`Condensable state outside declared temperature/pressure domain`);let d;if(!i&&u>e.maxTemperatureK){if(R(r,`totalPressurePa`),r<0||r>e.maxPressurePa)throw RangeError(`Condensable state outside declared temperature/pressure domain`);d=R(n+e.specificGasConstantJPerKgK*u,`specific enthalpy`)}else{let t=je(e,{temperatureK:u,totalPressurePa:r});d=i?t.liquidSpecificEnthalpyJPerKg:t.vaporSpecificEnthalpyJPerKg}return Object.freeze({phase:t,temperatureK:u,specificInternalEnergyJPerKg:n,cvJPerKgK:o,energyMinJPerKg:s,energyMaxJPerKg:c,specificEnthalpyJPerKg:d})}function je(e,{temperatureK:t,totalPressurePa:n}={}){if(!Te(e))throw TypeError(`Created condensable thermodynamic model required`);if(R(t,`temperatureK`),R(n,`totalPressurePa`),t<e.minTemperatureK||t>e.maxTemperatureK||n<0||n>e.maxPressurePa)throw RangeError(`Condensable state outside declared temperature/pressure domain`);let r=t-e.referenceTemperatureK,i=e.specificGasConstantJPerKgK,a=e.liquidSpecificVolumeM3PerKg,o=e.vaporCpJPerKgK-e.liquidCpJPerKgK,s=e.liquidReferenceInternalEnergyJPerKg+e.liquidCvJPerKgK*r,c=e.vaporReferenceInternalEnergyJPerKg+e.vaporCvJPerKgK*r,l=e.vaporizationReferenceInternalEnergyJPerKg+(e.vaporCvJPerKgK-e.liquidCvJPerKgK)*r,u=e.vaporizationReferenceEnthalpyJPerKg+o*r-a*(n-e.referencePressurePa),d=Math.log(e.referencePressurePa)+e.vaporizationReferenceEnthalpyJPerKg/i*(r/e.referenceTemperatureK)/t+o/i*(Math.log1p(r/e.referenceTemperatureK)-r/t)+a*(n-e.referencePressurePa)/(i*t),f=Math.exp(d);z(f,`equilibriumPressurePa`);let p={temperatureK:t,totalPressurePa:n,liquidSpecificInternalEnergyJPerKg:s,vaporSpecificInternalEnergyJPerKg:c,liquidSpecificEnthalpyJPerKg:s+n*a,vaporSpecificEnthalpyJPerKg:c+i*t,vaporizationInternalEnergyJPerKg:l,vaporizationEnthalpyJPerKg:u,liquidCvJPerKgK:e.liquidCvJPerKgK,vaporCvJPerKgK:e.vaporCvJPerKgK,logEquilibriumPressurePa:d,equilibriumPressurePa:f};for(let[e,t]of Object.entries(p))R(t,e);return Object.freeze(p)}const Me=8.314462618,Ne=Object.freeze([{species:`N2`,moleFraction:.7808,molarMassKgPerMol:.0280134,degreesOfFreedom:5},{species:`O2`,moleFraction:.2095,molarMassKgPerMol:.0319988,degreesOfFreedom:5},{species:`Ar`,moleFraction:.0093,molarMassKgPerMol:.039948,degreesOfFreedom:3},{species:`CO2`,moleFraction:4e-4,molarMassKgPerMol:.0440095,degreesOfFreedom:5}]);function Pe(e=Ne){let t=0,n=0;for(let r of e)t+=r.moleFraction*r.molarMassKgPerMol,n+=r.moleFraction*(r.degreesOfFreedom/2)*Me;let r=n+Me;return{derivation:`equipartition-ideal-gas`,molarMassKgPerMol:t,cvJPerKgK:n/t,cpJPerKgK:r/t,gamma:r/n}}function Fe({soundSpeedMPerS:e,numberDensityPerM3:t}){return 1054571817e-43*e/1380649e-29*Math.cbrt(6*Math.PI*Math.PI*t)}function Ie({densityKgPerM3:e,molarMassKgPerMol:t,atomsPerFormula:n=1}){return e/t*602214076e15*n}function Le(e){if(e<=0)return 1;let t=0;for(let n=1;n<=256;n+=1){let r=e*(n-.5)/256,i=Math.exp(r);t+=r**4*i/(i-1)**2}return t*=e/256,3/e**3*t}function Re(e,{debyeTemperatureK:t,molarMassKgPerMol:n,atomsPerFormula:r=1}){return 3*Me*r/n*Le(t/e)}function ze(e){if(e<=0)return 0;let t=0;for(let n=1;n<=256;n+=1){let r=e*(n-.5)/256;t+=r**3/(Math.exp(r)-1)}return e/256*t}function Be(e,{debyeTemperatureK:t,molarMassKgPerMol:n,atomsPerFormula:r=1}){if(e<=0)return 0;let i=t/e;return 9*(Me*r/n)*e*(1/i**3)*ze(i)}function Ve(e,t){return e.debyeTemperatureK?Be(t,{debyeTemperatureK:e.debyeTemperatureK,molarMassKgPerMol:e.molarMassKgPerMol,atomsPerFormula:e.atomsPerFormula}):e.cpJPerKgK*t}function He(e,t){return Ve(e,t)-Ve(e,e.tLo)}function Ue(e,t){if(!e.debyeTemperatureK)return e.tLo+t/e.cpJPerKgK;let n=e.tLo,r=e.tHi;for(let i=0;i<80;i+=1){let i=.5*(n+r);He(e,i)<t?n=i:r=i}return .5*(n+r)}const We=new WeakMap;function Ge(e){let t=We.get(e);if(t)return t;let n=$e(e);return We.set(e,n),n}const Ke=8.314462618;function qe(e,t){if(!(Number.isFinite(e)&&e>0))throw TypeError(`Gas phase ${t} needs a molar mass for its internal-energy heat capacity`);return e}function Je(e,t){return Number.isFinite(e.cvJPerKgK)&&e.cvJPerKgK>0?e.cvJPerKgK:e.cpJPerKgK-Ke/qe(t,e.name)}function Ye(e,t){return e.to===`gas`?e.latentHeatJPerKg-Ke*e.temperatureK/qe(t,e.to):e.latentHeatJPerKg}function Xe(e,t,n){let r=Ye(e,n);return{type:`plateau`,from:e.from,to:e.to,temperatureK:e.temperatureK,latentHeatJPerKg:r,enthalpyLatentHeatJPerKg:e.latentHeatJPerKg,eStart:t,eEnd:t+r}}function Ze(e,t,n,r){let i=0;for(let e of t){let t=e/Math.max(r,1e-9);t<60&&(i+=e/(Math.exp(t)-1))}return(e-Ke/n)*r+Ke*i/n}function Qe(e,t,n,r,i){let a=e.gasVibrationsCm1.map(e=>e*1.4387768766),o=e.gasRigidRotorCpJPerKgK,s=e=>Ze(o,a,r,e),c=Math.min(n,Math.max(t+1,4e3)),l=[t];for(let e=1;e<=12;e+=1)l.push(t+(c-t)*e/12);n>c&&l.push(n);let u=[],d=i;for(let t=0;t<l.length-1;t+=1){let n=l[t],i=l[t+1],a=s(i)-s(n),o={type:`phase`,phase:e.name,tLo:n,tHi:i,cpJPerKgK:a/(i-n),debyeTemperatureK:null,molarMassKgPerMol:r,atomsPerFormula:1,gasVibrationalSubSegment:!0,eStart:d};d+=a,o.eEnd=d,u.push(o)}return u}function $e(e){let t=e.phases||[],n=e.transitions||[],r=e.molarMassKgPerMol,i=e.atomsPerFormula??1,a=[],o=0;for(let e=0;e<t.length;e+=1){let s=t[e],c=s.temperatureRange[0],l=e<n.length?n[e].temperatureK:s.temperatureRange[1];if(s.name===`gas`&&Array.isArray(s.gasVibrationsCm1)&&s.gasVibrationsCm1.length>0&&Number.isFinite(s.gasRigidRotorCpJPerKgK)&&s.gasRigidRotorCpJPerKgK>0&&Number.isFinite(r)&&r>0){let t=Qe(s,c,l,r,o);if(a.push(...t),o=t[t.length-1].eEnd,e<n.length){let t=Xe(n[e],o,r);o=t.eEnd,a.push(t)}continue}let u={type:`phase`,phase:s.name,tLo:c,tHi:l,cpJPerKgK:s.name===`gas`?Je(s,r):s.cpJPerKgK,debyeTemperatureK:s.debyeTemperatureK||null,molarMassKgPerMol:r,atomsPerFormula:i,eStart:o};if(o+=He(u,l),u.eEnd=o,a.push(u),e<n.length){let t=Xe(n[e],o,r);o=t.eEnd,a.push(t)}}return a}function et(e,t){let n=Number(t);if(!Number.isFinite(n))throw TypeError(`temperatureK must be finite`);let r=Ge(e);for(let e of r)if(e.type===`phase`&&n<=e.tHi){let t=Math.max(n,e.tLo);return e.eStart+He(e,t)}let i=r[r.length-1];return i.type===`phase`?i.eStart+He(i,n):i.eEnd}function tt(e,t){let n=Number(t);if(!Number.isFinite(n))throw TypeError(`specificEnergyJPerKg must be finite`);let r=Ge(e),i=r[0],a=r[r.length-1];if(n<=i.eStart)return i.phase||i.from||i.to||null;if(n>=a.eEnd)return a.type===`phase`?a.phase:a.to;for(let e of r)if(!(n<e.eStart||n>e.eEnd))return e.type===`phase`?e.phase:(e.latentHeatJPerKg>0?(n-e.eStart)/e.latentHeatJPerKg:0)>=.5?e.to:e.from;return a.type===`phase`?a.phase:a.to}const nt=new WeakMap;function rt(e,t,n){if(!t||typeof t!=`object`&&typeof t!=`function`)return it(e,n);let r=Number(n);if(!Number.isFinite(r))throw TypeError(`specificEnergyJPerKg must be finite`);let i=nt.get(t);if(i&&i.properties===e&&i.specificEnergyJPerKg===r)return i.equilibrium;let a=it(e,r);return nt.set(t,{properties:e,specificEnergyJPerKg:r,equilibrium:a}),a}function it(e,t){let n=Number(t);if(!Number.isFinite(n))throw TypeError(`specificEnergyJPerKg must be finite`);let r=Ge(e),i=r[0].eStart,a=r[r.length-1].eEnd;if(n<=i){let e=r[0];return{temperatureK:e.tLo,stablePhase:e.phase,phaseFractions:{[e.phase]:1},clamped:n<i?`low`:null}}if(n>=a){let e=r[r.length-1];return e.type===`phase`?{temperatureK:Ue(e,n-e.eStart),stablePhase:e.phase,phaseFractions:{[e.phase]:1},clamped:n>a?`high`:null}:{temperatureK:e.temperatureK,stablePhase:e.to,phaseFractions:{[e.to]:1},clamped:n>a?`high`:null}}for(let e of r){if(n<e.eStart||n>e.eEnd)continue;if(e.type===`phase`)return{temperatureK:Ue(e,n-e.eStart),stablePhase:e.phase,phaseFractions:{[e.phase]:1},clamped:null};let t=e.latentHeatJPerKg>0?(n-e.eStart)/e.latentHeatJPerKg:0,r=1-t;return{temperatureK:e.temperatureK,stablePhase:t>=.5?e.to:e.from,phaseFractions:{[e.from]:r,[e.to]:t},clamped:null}}let o=r[r.length-1];return{temperatureK:o.type===`phase`?o.tHi:o.temperatureK,stablePhase:null,phaseFractions:{},clamped:null}}const at=`peercompute.ulg.schroeder-split-spare-reserve.v1`;function ot(e,t=e?.particleCapacity){let n=e?.splitSpareReserve;if(n==null)return null;let r=e=>Number.isSafeInteger(e)&&!Object.is(e,-0),i=e.lineageCapacity,a=e.phaseLaneCount;if(!(e.schema===`peercompute.ulg.sph-phase-carrier-plan.v2`&&e.status===`phase-lane-capacity-ready`&&r(i)&&i>0&&(a===4||a===1&&e.phaseCompanionLanesRequired===!1)&&e.primaryCapacity===i&&e.phaseLaneStride===i&&e.companionStart===i&&e.companionCapacity===i*(a-1)&&r(t)&&t<=16777215&&e.particleCapacity===t&&t===i*a&&e.stableLaneAddress===`phaseLane*phaseLaneStride+lineageIndex`&&n.schema===`peercompute.ulg.schroeder-split-spare-reserve.v1`&&r(n.firstLineageIndex)&&n.firstLineageIndex>=0&&r(n.count)&&n.count>0&&n.firstLineageIndex+n.count<=i&&r(n.firstContinuityDomainId)&&n.firstContinuityDomainId>0&&n.firstContinuityDomainId+n.count-1<=16777215))throw RangeError(`splitSpareReserve does not match the fixed phase-carrier layout`);return Object.freeze({schema:at,firstLineageIndex:n.firstLineageIndex,count:n.count,firstContinuityDomainId:n.firstContinuityDomainId})}function st(e,t=e?.particleCapacity){if(e==null)return null;let n=ot(e,t);return{...e,...n?{splitSpareReserve:n}:{}}}function ct(e,t){return e==null||t==null?e==null&&t==null:e.schema===t.schema&&e.firstLineageIndex===t.firstLineageIndex&&e.count===t.count&&e.firstContinuityDomainId===t.firstContinuityDomainId}const lt=Object.freeze({solid:1,liquid:2,gas:3}),ut=Object.freeze({3:Object.freeze({count:2,mask:12}),4:Object.freeze({count:3,mask:14}),5:Object.freeze({count:1,mask:8})});function dt(e){return typeof e==`number`&&Object.hasOwn(ut,e)}function ft(e){let t=e?.segments??e?.responses,n=e?.segments?12:16;for(let e=1;e<(t?.length??0);e+=n)if(dt(t[e]))return!0;return!1}function pt(e){let t=ke(e),n=t.length===3?4:t.length===1?5:3;return t.map(t=>{let{phase:r}=t,i=Math.fround(t.energyMinJPerKg),a=Math.fround(t.energyMaxJPerKg),o=Math.fround(t.minTemperatureK),s=Math.fround(t.maxTemperatureK),c=Math.fround(t.densityKgPerM3),l=(a-i)/(s-o),u=Math.fround(a-i),d=Math.fround(Math.fround(s-o)/u),f=t.cvJPerKgK,p=Math.max(1e-4,t.maxTemperatureK*1e-6),m=Math.max(Math.abs(i-t.energyMinJPerKg)/f+Math.abs(o-t.minTemperatureK),Math.abs(a-t.energyMaxJPerKg)/f+Math.abs(s-t.maxTemperatureK));if(![i,a,o,s,c,l].every(Number.isFinite)||!(i<a)||!(0<o&&o<s)||!(c>0)||!Number.isFinite(u)||!(u>0)||!Number.isFinite(d)||!(d>0)||m>p||Math.abs(l/f-1)>1e-4)throw RangeError(`Unrepresentable f32 phase caloric domain or heat capacity`);return{type:`phase`,phase:r,phaseCaloric:!0,caloricSegmentType:n,eStart:i,eEnd:a,tLo:o,tHi:s,restDensityKgPerM3:c,caloricEnergyBasis:e.energyBasis,caloricProvenance:e.provenance}})}function mt(e,t,n,r,i){let a=e?.segments??e?.responses,o=e?.segments?12:16,s=0;for(let n=0;n<e.materialCount;n+=1)e.records[n*8]===t&&(s+=1);if(s>1)return-1;for(let s=0;s<e.materialCount;s+=1){let c=s*8;if(e.records[c]!==t)continue;let l=e.records[c+1],u=e.records[c+2];if(!Number.isInteger(l)||!Number.isInteger(u)||l<0||u<=0||(l+u)*o>a.length)return-1;let d=!1;for(let e=0;e<u;e+=1){let t=a[(l+e)*o+1];t!==1&&t!==2&&(d=!0)}if(!d)return null;let f=a[l*o+1],p=ut[f];if(!p||e.records[c+3]!==1||u!==p.count||!Number.isInteger(l)||l<0||(l+u)*o>a.length||!Number.isInteger(t)||t<1||t>16777215||!Number.isFinite(n)||![1,2,3].includes(r)||!(p.mask&1<<r)||i?.length!==4||!Array.from(i).every((e,t)=>e===+(t===r-1)))return-1;let m=-1,h=0;for(let e=0;e<u;e+=1){let i=(l+e)*o,s=a[i+(o===12?2:6)],c=a[i+(o===12?3:7)];if(a[i]!==t||a[i+1]!==f||a[i+(o===12?10:3)]!==1||![1,2,3].includes(s)||!(p.mask&1<<s)||s!==c||h&1<<s||!Number.isFinite(a[i+4])||!Number.isFinite(a[i+5])||!(a[i+4]<a[i+5])||!Number.isFinite(Math.fround(a[i+5]-a[i+4]))||o===12&&(!Number.isFinite(a[i+6])||!Number.isFinite(a[i+7])||!(0<a[i+6]&&a[i+6]<a[i+7])||!Number.isFinite(a[i+8])||!(a[i+8]>0)||a[i+8]!==a[i+9])||o===16&&(!Number.isInteger(a[i+2])||a[i+2]<0||!Number.isFinite(a[i+8])||!(a[i+8]>0)||a[i+8]!==a[i+9]||a[i+10]!==1||a[i+11]!==1||a[i+12]!==0||a[i+13]!==1||a[i+14]!==0||a[i+15]!==0))return-1;h|=1<<s,s===r&&n>=a[i+4]&&n<=a[i+5]&&(m=l+e)}return h===p.mask?m:-1}return null}function ht(e){if(ft(e))throw TypeError(`Phase-specific caloric reaction energy is not yet admitted`)}const gt=[`solid`,`liquid`,`gas`,`plasma`];function _t(e,t={}){if(!t||typeof t!=`object`||Array.isArray(t))throw TypeError(`Expected explicit condensable models by material`);let n=Object.create(null);for(let[t,r]of Object.entries(e))r&&Object.hasOwn(r,`phaseCaloricModel`)&&(n[t]=Ce(r.phaseCaloricModel));for(let[e,r]of Object.entries(t)){if(!De(r))throw TypeError(`Original created phase caloric model required`);if(Object.hasOwn(n,e)&&JSON.stringify(n[e])!==JSON.stringify(r))throw TypeError(`Explicit caloric model differs from material phaseCaloricModel input`);n[e]=r}return Object.freeze(n)}function vt(e,t){let n=_t(t);for(let t of e){let e=n[t.material];if(!e||t.phaseCaloric)continue;let r=ke(e).find(e=>e.phase===t.phaseVolumeReferencePhase);if(!r||!Number.isFinite(t.temperatureK)||t.temperatureK<r.minTemperatureK||t.temperatureK>r.maxTemperatureK)throw RangeError(`Cold ${t.material} particle requires a declared phase and temperature in its caloric domain`);Ct(t.restDensityKgPerM3,r.densityKgPerM3,`cold particle phase density`);let i=lt[r.phase];t.specificInternalEnergyJPerKg=r.referenceInternalEnergyJPerKg+r.cvJPerKgK*(t.temperatureK-r.referenceTemperatureK),t.phaseCaloric={phaseId:i,phaseFractions:[1,2,3,4].map(e=>Number(e===i))}}}function yt(e){return[e.molarMassKgPerMol,...ke(e).map(e=>e.cpJPerKgK)].map(Math.fround)}const bt=e=>JSON.stringify(e.sort((e,t)=>e[0]-t[0])),xt=(e,t)=>{let n=lt[t.phase];return[e,t.caloricSegmentType,n,n,t.eStart,t.eEnd,t.tLo,t.tHi,t.restDensityKgPerM3,t.restDensityKgPerM3,1]};function St(e,t=null,n=null){let r=e?.phaseCaloricInitializationSignature,i=t?.phaseCaloricInitializationSignature;if(t&&(r!=null||i!=null)&&r!==i)throw TypeError(`SPH and MLS initialization caloric models differ`);if(r==null||n==null)return;if(!(n.records instanceof Float32Array)||!(n.segments instanceof Float32Array)||!Number.isInteger(n.materialCount)||n.materialCount<0||n.materialCount*8>n.records.length)throw TypeError(`Malformed explicit caloric initialization table`);let a=[];for(let e=0;e<n.materialCount;e+=1){let t=e*8,r=n.records[t],i=n.records[t+1],o=n.records[t+2];if(!Number.isInteger(i)||!Number.isInteger(o)||i<0||o<0||(i+o)*12>n.segments.length)throw TypeError(`Malformed explicit caloric initialization row bounds`);let s=[];for(let e=0;e<o;e+=1){let t=(i+e)*12;s.push(Array.from(n.segments.slice(t,t+11)))}if(!s.some(e=>dt(e[1])))continue;let c=n.metadata?.filter(e=>e.materialId===r);if(n.records[t+3]!==1||c?.length!==1)throw TypeError(`Thermal table lacks unique explicit caloric initialization metadata`);a.push([r,c[0].caloricInitializationProperties,s.sort((e,t)=>e[2]-t[2])])}if(typeof r!=`string`||r!==bt(a))throw TypeError(`Thermal table differs from the particle initialization caloric model`)}function Ct(e,t,n){if(typeof e!=`number`||!Number.isFinite(e)||!(e>0)||Math.fround(e)!==Math.fround(t))throw TypeError(`Explicit caloric initialization requires matching ${n}`)}function wt(e,t={}){t=_t(e,t);let n=new Map,r=[],i=Object.entries(t);if(i.length){let t=new Set;for(let n of Object.keys(e)){let e=A(n);if(t.has(e))throw TypeError(`Ambiguous explicit caloric material IDs`);t.add(e)}}for(let[t,a]of i){let i=Object.hasOwn(e,t)?e[t]:null;if(!i?.phases?.length)throw TypeError(`Unknown explicit caloric material: ${t}`);let o=pt(a),s=ke(a);Ct(i.molarMassKgPerMol,a.molarMassKgPerMol,`molar mass`);for(let e of o){let t=i.phases.filter(t=>t.name===e.phase);if(t.length!==1)throw TypeError(`Exactly one property record per caloric phase required`);let n=s.find(t=>t.phase===e.phase);if(Ct(t[0].cpJPerKgK,n.cpJPerKgK,`phase Cp`),e.phase===`gas`){let e=t[0].cpJPerKgK-ve/i.molarMassKgPerMol;if(!(e>0)||!Number.isFinite(e)||Math.abs(e/a.vaporCvJPerKgK-1)>1e-4)throw TypeError(`Explicit caloric initialization requires matching positive vapor Cv`)}Ct(t[0].densityKgPerM3,e.restDensityKgPerM3,`phase reference density`)}let c=A(t);n.set(c,o),r.push([c,yt(a),o.map(e=>xt(c,e))])}let a=e=>{let t=n.get(A(e.material||`unknown`));if(!t){if(Object.hasOwn(e,`phaseCaloric`))throw TypeError(`Explicit phase-caloric particle requires its declared material model`);return null}let{phaseId:r,phaseFractions:i}=e.phaseCaloric||{},a=t.find(e=>lt[e.phase]===r);if(!a||![1,2,3].includes(r)||i?.length!==4||!Array.from(i).every((e,t)=>e===+(t===r-1)))throw TypeError(t.length===2?`Explicit caloric particle requires an exact pure liquid/gas phase and fractions`:`Explicit caloric particle requires an exact enrolled pure phase and fractions`);let o=e.specificInternalEnergyJPerKg,s=Math.fround(o);if(typeof o!=`number`||!Number.isFinite(o)||!Number.isFinite(s)||s<a.eStart||s>a.eEnd)throw RangeError(`Initial U outside its explicit packed phase caloric domain`);if(e.restDensityKgPerM3!=null&&Ct(e.restDensityKgPerM3,a.restDensityKgPerM3,`particle reference density`),typeof e.massKg!=`number`||!Number.isFinite(e.massKg)||e.massKg<0||!Number.isFinite(Math.fround(e.massKg))||e.massKg>0&&!(Math.fround(e.massKg)>0))throw RangeError(`Unrepresentable explicit caloric particle mass`);let c=Math.fround(e.massKg)/a.restDensityKgPerM3;if(!Number.isFinite(Math.fround(c))||e.massKg>0&&!(Math.fround(c)>0))throw RangeError(`Unrepresentable explicit caloric reference volume`);if(e.mpmVolume0!=null){if(e.massKg===0&&e.mpmVolume0!==0)throw RangeError(`Empty explicit caloric slot must have zero reference volume`);e.massKg>0&&Ct(e.mpmVolume0,c,`particle reference volume`)}let l=(s-a.eStart)/(a.eEnd-a.eStart);return{phaseCaloric:!0,stablePhase:a.phase,temperatureK:a.tLo+l*(a.tHi-a.tLo),restDensityKgPerM3:a.restDensityKgPerM3,referenceVolumeM3:c,phaseFractions:Object.fromEntries(gt.map((e,t)=>[e,i[t]])),clamped:null}};return a.signature=i.length?bt(r):null,a}const Tt=se,Et=4*Tt.wordCount,Dt=Object.freeze({STORAGE:128,UNIFORM:64,COPY_SRC:4,COPY_DST:8}),Ot=Object.freeze({baumgarte:.2,maxBiasSpeedMPerS:.5,slopM:25e-5}),kt=k.CANONICAL_SS_EPOCH;D.DIRECT_PAIR;const At=`
${S(Tt)}
${ie(Tt)}
${le(Tt,{prefix:`fc`,counters:`impulse_counters`})}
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
    let summary_base = params.counts.z * ROWS * ${Et}u;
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

  let summary_base = params.counts.z * ROWS * ${Et}u;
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
    let summary_base = params.counts.z * ROWS * ${Et}u;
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
`;function jt({device:e,memberCount:t,bodyCount:n,memberBuffer:r,memberWorldBuffer:i,frameBuffer:a,memberRadiusM:o,law:s=Ot}={}){let c=[`uniform`,`read-only-storage`,`read-only-storage`,`storage`,`storage`,`read-only-storage`,`storage`,`storage`,`read-only-storage`,`storage`],l={reset_ledger_ss:[0,6,7,9],count_contacts_ss:[0,1,2,4,5,8,9],contact_members_ss:[0,1,2,3,4,5,6,8,9],apply_fluid_dv_ss:[0,4,9],apply_impulses:[0,3,6,7]},u=Object.fromEntries(Object.entries(l).map(([t,n])=>[t,N(e,{cacheKey:`ulg-solid-fluid-contact-ss-${t}.v6`,label:`ulg-solid-fluid-contact-ss-${t}`,code:At,entryPoint:t,bindings:n.map(e=>P(e,c[e]))})])),d=e.createBuffer({label:`ulg-solid-fluid-contact-counters`,size:(n*6*Et+4)*4,usage:Dt.STORAGE}),f=e.createBuffer({label:`ulg-solid-fluid-contact-ledger`,size:16,usage:Dt.STORAGE|Dt.COPY_SRC|Dt.COPY_DST}),p=e.createBuffer({label:`ulg-solid-fluid-contact-dir-placeholder`,size:16,usage:Dt.STORAGE}),m=null,h=0;function g(t){let n=Math.max(64,t);return m&&h>=n?m:(m?.destroy(),h=n,m=e.createBuffer({label:`ulg-solid-fluid-contact-ss-dv`,size:n*4*4,usage:Dt.STORAGE}),m)}let _=e.createBuffer({label:`ulg-solid-fluid-contact-params`,size:80,usage:Dt.UNIFORM|Dt.COPY_DST}),v=new ArrayBuffer(80),y=new Uint32Array(v),b=new Float32Array(v);return b.set([o,s.slopM,s.baumgarte,s.maxBiasSpeedMPerS],4),Object.freeze({ledgerBuffer:f,spatialAuthority:kt,prepare(r,{particleCount:i=0,fluidDirectoryBuffer:a=null,fluidBaseGridSpacingM:o=0,fluidChartId:s=0,fluidMinLevel:c=0,fluidMaxLevel:l=0,fluidOriginM:u=null,fluidCellBias:d=0}={}){if(!(i>0)||!(r>0))return!1;g(i);let f=!!(a&&Number(o)>0),p=Array.isArray(u)&&Number(u[0])||0,m=Array.isArray(u)&&Number(u[1])||0,h=Array.isArray(u)&&Number(u[2])||0;return y.set([t,i,n,0],0),b[8]=r,b[9]=0,b.set([f?Number(o):0,Number(s)||0,Number(c)||0,Number(l)||0],12),b.set([p,m,h,Number(d)||0],16),e.queue.writeBuffer(_,0,v),!0},encode(o,s,{fluidStateBuffer:c,fluidThermoBuffer:m,particleCount:h,fluidDirectoryBuffer:x=null,fluidBaseGridSpacingM:S=0,fluidChartId:C=0,fluidMinLevel:w=0,fluidMaxLevel:T=0,fluidOriginM:E=null,fluidCellBias:D=0,pass:O=null,prepared:k=!1}){if(!(h>0)||!(s>0))return!1;let A=!!(x&&Number(S)>0),j=g(h),N=A?x:p;if(!k){let r=Array.isArray(E)&&Number(E[0])||0,i=Array.isArray(E)&&Number(E[1])||0,a=Array.isArray(E)&&Number(E[2])||0;y.set([t,h,n,0],0),b[8]=s,b[9]=0,b.set([A?Number(S):0,Number(C)||0,Number(w)||0,Number(T)||0],12),b.set([r,i,a,Number(D)||0],16),e.queue.writeBuffer(_,0,v)}let P=[_,i,r,a,c,m,d,f,N,j],F=O??o.beginComputePass({label:`ulg-solid-fluid-contact-ss`});for(let[r,i]of[[`reset_ledger_ss`,Math.max(1,h)],[`count_contacts_ss`,t],[`contact_members_ss`,t],[`apply_fluid_dv_ss`,h],[`apply_impulses`,n]]){let t=M(e,{label:`ulg-solid-fluid-contact-ss-bg-${r}`,layout:u[r].bindGroupLayout,entries:l[r].map(e=>({binding:e,resource:{buffer:P[e]}}))});F.setPipeline(u[r].pipeline),F.setBindGroup(0,t),F.dispatchWorkgroups(Math.ceil(i/64))}return O||F.end(),!0},destroy(){m?.destroy();for(let e of[d,f,p,_])e.destroy()}})}const Mt=se,Nt=Object.freeze({STORAGE:128,UNIFORM:64,COPY_SRC:4,COPY_DST:8}),Pt=k.CANONICAL_SS_EPOCH;D.DIRECT_PAIR;const Ft=`
${S(Mt)}
${ie(Mt)}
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
`;function It(e){let t=new Float32Array(Math.max(1,e.length)*4);return e.forEach((e,n)=>t.set([e.materialId,e.phaseId,e.conductivityWPerMK,e.heatCapacityJPerKgK],n*4)),t}function Lt({device:e,memberCount:t,memberBuffer:n,memberWorldBuffer:r,fluidTable:i,solidBranch:a,liquidBranch:o,meltTemperatureK:s,solidConductivity:c,liquidConductivity:l,halfPitchM:u,slopM:d=5e-4,quantumJ:f=1e-9,limit:p=.125}={}){let m=[`uniform`,`read-only-storage`,`read-only-storage`,`storage`,`storage`,`read-only-storage`,`read-only-storage`,`storage`,`storage`,`read-only-storage`,`storage`],h={reset_ledger_ss:[0,7,8],couple_members_ss:[0,1,2,3,4,5,6,7,9],apply_fluid_heat_ss:[0,4,7,8,10]},g=Object.fromEntries(Object.entries(h).map(([t,n])=>[t,N(e,{cacheKey:`ulg-solid-fluid-thermal-ss-${t}.v4`,label:`ulg-solid-fluid-thermal-ss-${t}`,code:Ft,entryPoint:t,bindings:n.map(e=>P(e,m[e]))})])),_=e.createBuffer({label:`ulg-solid-fluid-thermal-table`,size:Math.max(16,i.byteLength),usage:Nt.STORAGE|Nt.COPY_DST});e.queue.writeBuffer(_,0,i);let v=null,y=0;function b(t){let n=Math.max(64,t);return v&&y>=n?v:(v?.destroy(),y=n,v=e.createBuffer({label:`ulg-solid-fluid-ss-heat`,size:(n+4)*4,usage:Nt.STORAGE|Nt.COPY_DST}),v)}let x=e.createBuffer({label:`ulg-solid-fluid-thermal-ledger`,size:16,usage:Nt.STORAGE|Nt.COPY_SRC|Nt.COPY_DST}),S=e.createBuffer({label:`ulg-solid-fluid-thermal-dir-placeholder`,size:16,usage:Nt.STORAGE}),C=e.createBuffer({label:`ulg-solid-fluid-thermal-exact-placeholder`,size:16,usage:Nt.STORAGE}),w=e.createBuffer({label:`ulg-solid-fluid-thermal-params`,size:112,usage:Nt.UNIFORM|Nt.COPY_DST}),T=new ArrayBuffer(112),E=new Uint32Array(T),D=new Float32Array(T);return D.set([a.referenceTemperatureK,a.referenceInternalEnergyJPerKg,a.cvJPerKgK,a.energyMaxJPerKg],4),D.set([o.referenceTemperatureK,o.referenceInternalEnergyJPerKg,o.cvJPerKgK,o.energyMinJPerKg],8),D.set([s,c,l,0],12),D.set([u,d,f,p],16),Object.freeze({ledgerBuffer:x,quantumJ:f,slopM:d,spatialAuthority:Pt,prepare(n,r,{particleCount:a=0,exactEnergyBuffer:o=null,exactEnergyRowCount:s=0,fluidDirectoryBuffer:c=null,fluidBaseGridSpacingM:l=0,fluidChartId:u=0,fluidMinLevel:d=0,fluidMaxLevel:f=0,fluidOriginM:p=null,fluidCellBias:m=0}={}){if(!(a>0))return!1;b(a);let h=!!(c&&Number(l)>0),g=o&&s>0?s:0,_=Array.isArray(p)&&Number(p[0])||0,v=Array.isArray(p)&&Number(p[1])||0,y=Array.isArray(p)&&Number(p[2])||0;return E.set([t,a,i.length/4,g],0),D[15]=r,D.set([h?Number(l):0,Number(u)||0,Number(d)||0,Number(f)||0],20),D.set([_,v,y,Number(m)||0],24),e.queue.writeBuffer(w,0,T),!0},encode(a,o,{memberThermoBuffer:s,fluidStateBuffer:c,fluidThermoBuffer:l,particleCount:u,exactEnergyBuffer:d=null,exactEnergyRowCount:f=0,fluidDirectoryBuffer:p=null,fluidBaseGridSpacingM:m=0,fluidChartId:v=0,fluidMinLevel:y=0,fluidMaxLevel:O=0,fluidOriginM:k=null,fluidCellBias:A=0,pass:j=null,prepared:N=!1}){if(!(u>0))return!1;let P=!!(p&&Number(m)>0),F=d&&f>0?f:0,ee=F>0?d:C,I=P?p:S,te=b(u);if(!N){let n=Array.isArray(k)&&Number(k[0])||0,r=Array.isArray(k)&&Number(k[1])||0,a=Array.isArray(k)&&Number(k[2])||0;E.set([t,u,i.length/4,F],0),D[15]=o,D.set([P?Number(m):0,Number(v)||0,Number(y)||0,Number(O)||0],20),D.set([n,r,a,Number(A)||0],24),e.queue.writeBuffer(w,0,T)}let L=[w,r,n,s,c,l,_,te,x,I,ee],ne=j??a.beginComputePass({label:`ulg-solid-fluid-thermal-ss`});for(let[n,r]of[[`reset_ledger_ss`,Math.max(1,u)],[`couple_members_ss`,t],[`apply_fluid_heat_ss`,u]]){let t=M(e,{label:`ulg-solid-fluid-thermal-ss-bg-${n}`,layout:g[n].bindGroupLayout,entries:h[n].map(e=>({binding:e,resource:{buffer:L[e]}}))});ne.setPipeline(g[n].pipeline),ne.setBindGroup(0,t),ne.dispatchWorkgroups(Math.ceil(r/64))}return j||ne.end(),!0},destroy(){v?.destroy();for(let e of[_,x,S,C,w])e.destroy()}})}const Rt=se,zt=4*Rt.wordCount,B=Object.freeze({STORAGE:128,UNIFORM:64,COPY_SRC:4,COPY_DST:8});function Bt({workgroupSize:e=64}={}){if(![16,32,64,128,256].includes(e))throw RangeError(`Unsupported rigid workgroup size`);return`
${S(Rt)}
${ie(Rt)}
${le(Rt,{prefix:`rr`,counters:`reduction_counters`})}
${le(Rt,{prefix:`cc`,counters:`contact_counters`})}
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
fn contact_count_word(body: u32) -> u32 { return params.counts.x * CROWS * ${zt}u + body; }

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
  if (error != 0u) { atomicOr(&reduction_counters[params.counts.x * ROWS * ${zt}u], error); }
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
`}function Vt(e){let[t,n,r,i,a,o,s,c,l]=[e[0][0],e[0][1],e[0][2],e[1][0],e[1][1],e[1][2],e[2][0],e[2][1],e[2][2]],u=t+a+l,d,f,p,m;if(u>0){let e=.5/Math.sqrt(u+1);m=.25/e,d=(c-o)*e,f=(r-s)*e,p=(i-n)*e}else if(t>a&&t>l){let e=2*Math.sqrt(1+t-a-l);m=(c-o)/e,d=.25*e,f=(n+i)/e,p=(r+s)/e}else if(a>l){let e=2*Math.sqrt(1+a-t-l);m=(r-s)/e,d=(n+i)/e,f=.25*e,p=(o+c)/e}else{let e=2*Math.sqrt(1+l-t-a);m=(i-n)/e,d=(r+s)/e,f=(o+c)/e,p=.25*e}let h=Math.hypot(d,f,p,m);return[d/h,f/h,p/h,m/h]}function Ht(e){let t=e.map(e=>[...e]),n=[[1,0,0],[0,1,0],[0,0,1]];for(let e=0;e<50&&!(Math.abs(t[0][1])+Math.abs(t[0][2])+Math.abs(t[1][2])<1e-300);e++)for(let[e,r]of[[0,1],[0,2],[1,2]]){if(t[e][r]===0)continue;let i=(t[r][r]-t[e][e])/(2*t[e][r]),a=Math.sign(i||1)/(Math.abs(i)+Math.sqrt(i*i+1)),o=1/Math.sqrt(a*a+1),s=a*o;for(let n=0;n<3;n++){let i=t[n][e],a=t[n][r];t[n][e]=o*i-s*a,t[n][r]=s*i+o*a}for(let n=0;n<3;n++){let i=t[e][n],a=t[r][n];t[e][n]=o*i-s*a,t[r][n]=s*i+o*a}for(let t=0;t<3;t++){let i=n[t][e],a=n[t][r];n[t][e]=o*i-s*a,n[t][r]=s*i+o*a}}return{values:[t[0][0],t[1][1],t[2][2]],vectors:n}}function Ut({bodyId:e,members:t,velocity:n=[0,0,0],angularVelocity:r=[0,0,0]}){if(!Number.isSafeInteger(e)||e<0||!t?.length)throw TypeError(`A rigid body seed needs a bodyId and members`);let i=0,a=[0,0,0];for(let e of t){if(!(e.massKg>0)||e.x.some(e=>!Number.isFinite(e)))throw TypeError(`Rigid members need positive mass and finite positions`);i+=e.massKg;for(let t=0;t<3;t++)a[t]+=e.massKg*e.x[t]}for(let e=0;e<3;e++)a[e]/=i;let o=[[0,0,0],[0,0,0],[0,0,0]];for(let e of t){let t=e.x.map((e,t)=>e-a[t]),n=t[0]*t[0]+t[1]*t[1]+t[2]*t[2];for(let r=0;r<3;r++)for(let i=0;i<3;i++)o[r][i]+=e.massKg*((r===i?n:0)-t[r]*t[i])}let{values:s,vectors:c}=Ht(o),l=[0,1,2].sort((e,t)=>s[e]-s[t]),u=l.map(e=>[c[0][e],c[1][e],c[2][e]]),d=[u[0][1]*u[1][2]-u[0][2]*u[1][1],u[0][2]*u[1][0]-u[0][0]*u[1][2],u[0][0]*u[1][1]-u[0][1]*u[1][0]];d[0]*u[2][0]+d[1]*u[2][1]+d[2]*u[2][2]<0&&(u[2]=u[2].map(e=>-e));let f=l.map(e=>s[e]);if(!(f[0]>0))throw TypeError(`A rigid body needs a non-degenerate inertia tensor`);let p=Vt([[u[0][0],u[1][0],u[2][0]],[u[0][1],u[1][1],u[2][1]],[u[0][2],u[1][2],u[2][2]]]),m=t.map(e=>{let t=e.x.map((e,t)=>e-a[t]);return[0,1,2].map(e=>u[e][0]*t[0]+u[e][1]*t[1]+u[e][2]*t[2])}),h=[0,1,2].map(e=>u[e][0]*r[0]+u[e][1]*r[1]+u[e][2]*r[2]).map((e,t)=>f[t]*e),g=[0,1,2].map(e=>u[0][e]*h[0]+u[1][e]*h[1]+u[2][e]*h[2]);return Object.freeze({schema:`peercompute.ulg.schroeder-solid-frame.v0`,bodyId:e,massKg:i,centerOfMass:a,quaternion:p,principalMoments:f,linearMomentum:n.map(e=>i*e),angularMomentum:g,members:t.map((e,t)=>({rest:m[t],massKg:e.massKg}))})}function Wt(e){let t=e.reduce((e,t)=>e+t.members.length,0),n=new ArrayBuffer(e.length*32*4),r=new Float32Array(n),i=new Uint32Array(n),a=new ArrayBuffer(t*8*4),o=new Float32Array(a),s=new Uint32Array(a),c=0;return e.forEach((e,t)=>{let n=t*32;r.set([...e.centerOfMass,e.massKg,...e.quaternion,...e.linearMomentum,0,...e.angularMomentum,0,...e.principalMoments,0],n),i.set([e.bodyId,0,c,e.members.length,0,0,0,1],n+20),e.members.forEach((e,n)=>{let r=(c+n)*8;o.set([...e.rest,e.massKg],r),s.set([t,c+n,0,0],r+4)}),c+=e.members.length}),{frames:n,members:a,bodyCount:e.length,memberCount:t}}const Gt=Object.freeze({restitution:.3,friction:.3,baumgarte:.2,slopM:5e-4,restitutionThresholdMPerS:.05,iterations:8,source:`benchmark-fallback`});function Kt({bulkModulusPa:e=null,shearModulusPa:t=null,temperatureK:n=null,meltTemperatureK:r=null,baumgarte:i=Gt.baumgarte,slopM:a=Gt.slopM,restitutionThresholdMPerS:o=Gt.restitutionThresholdMPerS,iterations:s=Gt.iterations}={}){let c=Number(e),l=Number(t),u=Number(n),d=Number(r),f=Number.isFinite(c)&&c>0,p=Number.isFinite(u)&&u>0&&Number.isFinite(d)&&d>0;if(!f&&!p)return Gt;let m=f?Math.max(0,Math.log10(Math.max(c,1e8)/1e8)):1,h=Math.min(.78,Math.max(.16,.2+.14*m)),g=p?Math.min(1.15,Math.max(0,u/d)):.3,_=Math.max(.25,1-.65*g*g),v=Math.min(.85,Math.max(.05,h*_)),y=f&&Number.isFinite(l)&&l>0?Math.min(.75,Math.max(.05,l/c)):.38,b=Math.min(.65,Math.max(.12,.16+.32*(1-y)+.12*Math.min(1,g)));return Object.freeze({restitution:v,friction:b,baumgarte:i,slopM:a,restitutionThresholdMPerS:o,iterations:s,source:`derived-material-mechanics`})}function qt(e,t){let n=new Float32Array(e.length*16);return e.forEach((e,r)=>{let[i,a,o,s]=e.quaternion,c=e=>{let t=-i,n=-a,r=-o,c=[2*(n*e[2]-r*e[1]),2*(r*e[0]-t*e[2]),2*(t*e[1]-n*e[0])];return[e[0]+s*c[0]+(n*c[2]-r*c[1]),e[1]+s*c[1]+(r*c[0]-t*c[2]),e[2]+s*c[2]+(t*c[1]-n*c[0])]};[[1,0,0],[0,1,0],[0,0,1]].forEach((e,t)=>n.set([...c(e),0],r*16+t*4)),n.set([...t[r],0],r*16+12)}),n}function Jt(e,{radiusM:t,memberFilter:n=null}={}){if(!(t>0))throw TypeError(`Contact proxies need a positive radius`);let r=[];e.forEach((e,t)=>e.members.forEach((i,a)=>{(!n||n(i,a,e))&&r.push([t,a,i.rest])}));let i=new ArrayBuffer(Math.max(1,r.length)*8*4),a=new Float32Array(i),o=new Uint32Array(i);return r.forEach(([e,n,r],i)=>{a.set([...r,t],i*8),o.set([e,n,0,0],i*8+4)}),{proxies:i,proxyCount:r.length}}function Yt({device:e,bodyCount:t,memberCount:n,frameBuffer:r,memberBuffer:i,gravity:a=[0,0,0],torque:o=[0,0,0],workgroupSize:s=64,proxyBuffer:c=null,proxyCount:l=0,boxM:u=[5,5,5],contactLaw:d=Gt,latticeBuffer:f=null}={}){if(!(t>0)||!(n>0)||!r||!i)throw TypeError(`The rigid stage needs bodies, members and their buffers`);if(l>0&&!c)throw TypeError(`Contact proxies need their buffer`);if(!(Number(e.limits?.maxStorageBuffersPerShaderStage)>=7))throw RangeError(`The rigid lane requires at least 7 storage buffers per compute stage`);let p=Bt({workgroupSize:s}),m=[`uniform`,`storage`,`storage`,`storage`,`storage`,`storage`,`storage`,`storage`,`storage`,`storage`,`storage`,`storage`,`storage`],h={integrate_bodies:[0,1],kick_bodies:[0,1],warm_start_proxies:[0,1,2,6,7,8],contact_proxies:[0,1,2,6,7,8],clear_body_bounds:[0,12],measure_body_bounds:[0,2,6,12],warm_start_pairs:[0,1,2,6,7,8,12],contact_pairs:[0,1,2,6,7,8],apply_contact:[0,1,8,9],drift_bodies:[0,1,5],regenerate_members:[0,1,2,3,4],drain_reductions:[0,4,5],rebase_prepare:[0,1,5,11],rebase_members:[0,1,2,11],rebase_proxies:[0,1,6,7,11],rebase_commit:[0,1,5,10,11]},g=Object.fromEntries(Object.entries(h).map(([t,n])=>[t,N(e,{cacheKey:`ulg-solid-rigid-${t}-wg${s}.v4`,label:`ulg-solid-rigid-${t}`,code:p,entryPoint:t,bindings:n.map(e=>P(e,m[e]))})])),_=e.createBuffer({label:`ulg-solid-rigid-params`,size:96,usage:B.UNIFORM|B.COPY_DST}),v=e.createBuffer({label:`ulg-solid-member-world`,size:n*32,usage:B.STORAGE|B.COPY_SRC}),y=t*16,b=e.createBuffer({label:`ulg-solid-rigid-reduction-counters`,size:(y*zt+4)*4,usage:B.STORAGE|B.COPY_SRC}),x=e.createBuffer({label:`ulg-solid-rigid-reductions`,size:(y*Rt.wordCount+4)*4,usage:B.STORAGE|B.COPY_SRC|B.COPY_DST}),S=l>0?null:e.createBuffer({label:`ulg-solid-proxy-placeholder`,size:32,usage:B.STORAGE}),C=f?null:e.createBuffer({label:`ulg-solid-lattice`,size:t*16*4,usage:B.STORAGE|B.COPY_SRC}),w=e.createBuffer({label:`ulg-solid-rebase`,size:t*32*4,usage:B.STORAGE}),T=+(t>=2&&l>0),E=e.createBuffer({label:T?`ulg-solid-body-bounds`:`ulg-solid-body-bounds-placeholder`,size:T?t*4*4:16,usage:B.STORAGE}),D=e.createBuffer({label:`ulg-solid-proxy-state`,size:Math.max(1,l)*64,usage:B.STORAGE|B.COPY_SRC}),O=e.createBuffer({label:`ulg-solid-contact-counters`,size:(t*6*zt+t+2)*4,usage:B.STORAGE|B.COPY_SRC}),k=e.createBuffer({label:`ulg-solid-impulse-ledger`,size:t*3*Rt.wordCount*4,usage:B.STORAGE|B.COPY_SRC}),A=new ArrayBuffer(96),j=new Uint32Array(A),M=new Float32Array(A);j.set([t,n,l,T],0),M.set([...a,0],4),M.set([...o,0],8),M.set([...u,0],12),M.set([d.restitution,d.friction,d.baumgarte,d.slopM],16),M.set([d.restitutionThresholdMPerS,d.pairReachSpeedMPerS??5,0,0],20);let F=[_,r,i,v,b,x,c??S,D,O,k,f??C,w,E],ee=Object.fromEntries(Object.entries(h).map(([t,n])=>[t,e.createBindGroup({layout:g[t].bindGroupLayout,entries:n.map(e=>({binding:e,resource:{buffer:F[e]}}))})]));return Object.freeze({memberWorldBuffer:v,reductionBuffer:x,counterBuffer:b,reductionRows:y,impulseLedgerBuffer:k,proxyStateBuffer:D,prepare(t){M[7]=t,e.queue.writeBuffer(_,0,A)},encode(r,i,{pass:a=null,prepared:o=!1}={}){o||(M[7]=i,e.queue.writeBuffer(_,0,A));let c=Math.ceil(t/64),u=a??r.beginComputePass({label:`ulg-solid-rigid`}),f=(e,t)=>{u.setPipeline(g[e].pipeline),u.setBindGroup(0,ee[e]),u.dispatchWorkgroups(t)};if(i>0&&(f(`regenerate_members`,Math.ceil(n/s)),f(`drain_reductions`,c),f(`rebase_prepare`,c),f(`rebase_members`,Math.ceil(n/64)),l>0&&f(`rebase_proxies`,Math.ceil(l/64)),f(`rebase_commit`,c)),i>0&&l>0){let e=Math.ceil(l/64),n=t>=2;f(`kick_bodies`,c),f(`warm_start_proxies`,e),n&&T&&(f(`clear_body_bounds`,c),f(`measure_body_bounds`,e),f(`warm_start_pairs`,e)),f(`apply_contact`,c);for(let t=0;t<d.iterations;t++)f(`contact_proxies`,e),n&&f(`contact_pairs`,e),f(`apply_contact`,c);f(`drift_bodies`,c)}else i>0&&f(`integrate_bodies`,c);f(`regenerate_members`,Math.ceil(n/s)),f(`drain_reductions`,c),a||u.end()},destroy(){for(let e of[_,v,b,x,D,O,k,S,C,w,E])e?.destroy()}})}const Xt=se,V=Object.freeze({STORAGE:128,UNIFORM:64,COPY_SRC:4,COPY_DST:8}),Zt=`
${S(Xt)}
${ie(Xt)}
${le(Xt,{prefix:`wh`,counters:`heat_counters`})}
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
${re(`finite_wall_state`)}

const NONE: u32 = 0xffffffffu;

fn solid_pending_wall_energy_add(face: u32, energy_j: f32) {
  if (face >= 6u || energy_j == 0.0 || energy_j != energy_j) { return; }
  let word = params.counts.y * ${4*Xt.wordCount}u + 4u + face;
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
    if (error != 0u) { atomicOr(&heat_counters[params.counts.y * ${4*Xt.wordCount}u], error); }
  }
}

// One thread per body: accumulate the drained wall heat into its exact ledger row
// and forward pending finite-wall face energies from heat_counters into finite_wall_state.
@compute @workgroup_size(64)
fn drain_wall_heat(@builtin(global_invocation_id) id: vec3<u32>) {
  let body = id.x;
  if (body >= params.counts.y) { return; }
  if (body == 0u) {
    let wall_base = params.counts.y * ${4*Xt.wordCount}u + 4u;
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
`;function Qt({seeds:e,pitchByAxisM:t,temperaturesK:n,solidBranch:r}){let i=e.reduce((e,t)=>e+t.members.length,0),a=new Float32Array(i*4),o=new Uint32Array(i*8).fill(4294967295),s=0;return e.forEach((e,i)=>{let c=t[i],[l,u,d,f]=e.quaternion,p=e=>{let t=[2*(u*e[2]-d*e[1]),2*(d*e[0]-l*e[2]),2*(l*e[1]-u*e[0])];return[e[0]+f*t[0]+(u*t[2]-d*t[1]),e[1]+f*t[1]+(d*t[0]-l*t[2]),e[2]+f*t[2]+(l*t[1]-u*t[0])]},m=p(e.members[0].rest),h=e.members.map(e=>p(e.rest).map((e,t)=>Math.round((e-m[t])/c[t]))),g=new Map(h.map((e,t)=>[e.join(`,`),t])),_=r.referenceInternalEnergyJPerKg+r.cvJPerKgK*(n[i]-r.referenceTemperatureK);e.members.forEach((e,t)=>{a.set([_,n[i],0,1],(s+t)*4),[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].forEach((e,n)=>{let r=g.get(h[t].map((t,n)=>t+e[n]).join(`,`));r!==void 0&&(o[(s+t)*8+n]=s+r)})}),s+=e.members.length}),{thermo:a,neighbors:o,memberCount:i}}function $t({device:e,memberCount:t,bodyCount:n,memberBuffer:r,memberWorldBuffer:i,thermo:a,neighbors:o,solidBranch:s,liquidBranch:c,meltTemperatureK:l,solidConductivity:u,liquidConductivity:d,pitchM:f,memberRadiusM:p,slopM:m=5e-4,wallTemperaturesK:h,boxM:g,neighborBuffer:_=null,finiteWallState:v=null,ambientTemperatureK:y=0,emissivity:b=0}={}){let x=[`uniform`,`storage`,`read-only-storage`,`read-only-storage`,`storage`,`read-only-storage`,`storage`,`storage`,`storage`,`storage`,`storage`],S={conduct_members:[0,1,2,3,4,5,6,8,9],drain_wall_heat:[0,6,7,10]},C=Object.fromEntries(Object.entries(S).map(([t,n])=>[t,N(e,{cacheKey:`ulg-solid-thermal-${t}.v5`,label:`ulg-solid-thermal-${t}`,code:Zt,entryPoint:t,bindings:n.map(e=>P(e,x[e]))})])),w=(t,n)=>{let r=e.createBuffer({label:t,size:Math.max(16,n.byteLength),usage:V.STORAGE|V.COPY_SRC|V.COPY_DST});return e.queue.writeBuffer(r,0,n),r},T=w(`ulg-solid-member-thermo-a`,a),E=w(`ulg-solid-member-thermo-b`,a),D=_??w(`ulg-solid-member-neighbors`,o),O=e.createBuffer({label:`ulg-solid-wall-heat-counters`,size:(n*4*Xt.wordCount+12)*4,usage:V.STORAGE|V.COPY_SRC}),k=e.createBuffer({label:`ulg-solid-wall-heat-ledger`,size:n*Xt.wordCount*4,usage:V.STORAGE|V.COPY_SRC}),A=e.createBuffer({label:`ulg-solid-release-events`,size:Math.max(1,t)*48,usage:V.STORAGE|V.COPY_SRC}),j=e.createBuffer({label:`ulg-solid-release-count`,size:16,usage:V.STORAGE|V.COPY_SRC|V.COPY_DST}),M=e.createBuffer({label:`ulg-solid-thermal-params`,size:128,usage:V.UNIFORM|V.COPY_DST}),F=new ArrayBuffer(128),ee=new Uint32Array(F),I=new Float32Array(F);ee.set([t,n,0,0],0),I.set([s.referenceTemperatureK,s.referenceInternalEnergyJPerKg,s.cvJPerKgK,s.energyMaxJPerKg],4),I.set([c.referenceTemperatureK,c.referenceInternalEnergyJPerKg,c.cvJPerKgK,c.energyMinJPerKg],8),I.set([l,u,d,0],12),I.set([...f,m],16),I.set([h[0],h[1],h[2],h[3]],20),I.set([h[4],h[5],g[0],g[1]],24),I.set([g[2],p,Number(y)>0?Number(y):0,Number(b)>0?Math.min(1,Number(b)):0],28);let te=v?null:e.createBuffer({label:`ulg-solid-finite-wall-placeholder`,size:16,usage:V.STORAGE}),L=(t,n)=>{let a=[M,r,i,t,n,D,O,k,A,j,v?.buffer??te];return{conduct_members:e.createBindGroup({layout:C.conduct_members.bindGroupLayout,entries:S.conduct_members.map(e=>({binding:e,resource:{buffer:a[e]}}))}),drain_wall_heat:e.createBindGroup({layout:C.drain_wall_heat.bindGroupLayout,entries:S.drain_wall_heat.map(e=>({binding:e,resource:{buffer:a[e]}}))})}},ne=[L(T,E),L(E,T)],re=0;return Object.freeze({get thermoBuffer(){return re===0?T:E},heatLedgerBuffer:k,releaseEventBuffer:A,releaseCountBuffer:j,prepare(t,n,{releaseEnabled:r=!1}={}){I[15]=n,ee[2]=+!!r,e.queue.writeBuffer(M,0,F),v&&(v.encodeTemperatureCopy(t,M,80,4,0),v.encodeTemperatureCopy(t,M,96,2,4))},encode(r,i,{releaseEnabled:a=!1,pass:o=null,prepared:s=!1}={}){s||(I[15]=i,ee[2]=+!!a,e.queue.writeBuffer(M,0,F),v&&(v.encodeTemperatureCopy(r,M,80,4,0),v.encodeTemperatureCopy(r,M,96,2,4)));let c=o??r.beginComputePass({label:`ulg-solid-thermal`});for(let[e,r]of[[`conduct_members`,t],[`drain_wall_heat`,n]])c.setPipeline(C[e].pipeline),c.setBindGroup(0,ne[re][e]),c.dispatchWorkgroups(Math.ceil(r/64));o||c.end(),re=1-re},destroy(){for(let e of[T,E,O,k,M,A,j])e.destroy();te?.destroy(),_||D.destroy()}})}const en=se,tn=Object.freeze({STORAGE:128,UNIFORM:64,COPY_DST:8}),nn=`
${S(en)}
${ie(en)}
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
`;function rn({device:e,memberCount:t,releaseRows:n,liquidMaterialId:r,liquidDensityKgPerM3:i,liquidPhaseId:a=2,liquidEntitiesPerKg:o=0,releaseEventBuffer:s,releaseCountBuffer:c}={}){let l=[`uniform`,`read-only-storage`,`storage`,`read-only-storage`,`storage`,`storage`,`storage`,`storage`,`storage`].map((e,t)=>P(t,e)),u=Object.fromEntries([`activate_releases`,`clear_releases`].map(t=>[t,N(e,{cacheKey:`ulg-solid-release-${t}.v2`,label:`ulg-solid-release-${t}`,code:nn,entryPoint:t,bindings:l})])),d=e.createBuffer({label:`ulg-solid-release-params`,size:32,usage:tn.UNIFORM|tn.COPY_DST}),f=new ArrayBuffer(32),p=new Uint32Array(f),m=new Float32Array(f);p.set([t,0,0,0],0),m.set([r,i,a,Number.isFinite(o)&&o>0?o:0],4),e.queue.writeBuffer(d,0,f);let h=e.createBuffer({label:`ulg-solid-release-rows`,size:Math.max(16,n.byteLength),usage:128|tn.COPY_DST});e.queue.writeBuffer(h,0,n);let g=e.createBuffer({label:`ulg-solid-release-exact-energy-placeholder`,size:16,usage:tn.STORAGE}),_=e.createBuffer({label:`ulg-solid-release-exact-mass-placeholder`,size:16,usage:tn.STORAGE}),v=new Map;return Object.freeze({prepare({exactEnergyBuffer:t=null,exactEnergyRowCount:n=0,exactMassBuffer:r=null}={}){let i=t&&n>0?n:0,a=+!!r;(p[1]!==i||p[2]!==a)&&(p[1]=i,p[2]=a,e.queue.writeBuffer(d,0,f))},encode(n,{stateBuffer:r,thermoBuffer:i,mechanicsBuffer:a,exactEnergyBuffer:o=null,exactEnergyRowCount:l=0,exactMassBuffer:m=null,pass:y=null,prepared:b=!1}){let x=o&&l>0?l:0,S=+!!m,C=x>0?o:g,w=S?m:_;!b&&(p[1]!==x||p[2]!==S)&&(p[1]=x,p[2]=S,e.queue.writeBuffer(d,0,f));let T=[r,i,a,C,w],E=[...v.entries()].find(([e])=>e.every((e,t)=>e===T[t]))?.[1];E||(E=e.createBindGroup({layout:u.activate_releases.bindGroupLayout,entries:[d,s,c,h,r,i,a,C,w].map((e,t)=>({binding:t,resource:{buffer:e}}))}),v.size>8&&v.clear(),v.set(T,E));let D=y??n.beginComputePass({label:`ulg-solid-release`});D.setBindGroup(0,E);for(let[e,n]of[[`activate_releases`,Math.ceil(t/64)],[`clear_releases`,1]])D.setPipeline(u[e].pipeline),D.dispatchWorkgroups(n);y||D.end()},destroy(){d.destroy(),h.destroy(),g.destroy(),_.destroy()}})}const H=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128});function an({device:e,memberCount:t,proxyCount:n=0,initialBodyCount:r=1,maxBodyCapacity:i,frameBuffer:a,memberBuffer:o,memberWorldBuffer:s,proxyBuffer:c=null,neighborBuffer:l,latticeBuffer:u,thermoBuffer:d=null,pitchM:f,tensileStrengthPa:p=1e5,shearStrengthPa:m=1e5,fractureEnergyJPerM2:h=1,solidBranch:g={referenceTemperatureK:250,referenceInternalEnergyJPerKg:0,cvJPerKgK:2050,energyMaxJPerKg:0},materialId:_=0,propagationRounds:v=12}){let y=Array.isArray(f)?f.map(Number):[Number(f),Number(f),Number(f)],b=Number(a?.size)>0?Math.floor(a.size/128):i,x=Number(u?.size)>0?Math.floor(u.size/64):i,S=Math.max(r,Math.min(i,b,x)),C=[`uniform`,`storage`,`storage`,`read-only-storage`,`storage`,`storage`,`storage`,`storage`,`read-only-storage`,`storage`],w={cleave_overstressed_bonds:[0,1,2,5,6,8,9],init_components:[0,2,5,7,9],propagate_components:[0,2,5,9],elect_primary_roots:[0,2,9],allocate_split_bodies:[0,1,2,6,9],remap_members_and_proxies:[0,2,4,9]},T=Object.fromEntries(Object.entries(w).map(([t,n])=>[t,N(e,{cacheKey:`ulg-sol5-fracture-${t}.v3`,label:`ulg-sol5-fracture-${t}`,code:`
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
`,entryPoint:t,bindings:n.map(e=>P(e,C[e]))})])),E=e.createBuffer({label:`ulg-sol5-fracture-params`,size:64,usage:H.UNIFORM|H.COPY_DST}),D=new ArrayBuffer(64),O=new Uint32Array(D),k=new Float32Array(D);O.set([t,n,S,0],0),k.set([p,m,h,0],4),k.set([y[0],y[1],y[2],g.energyMaxJPerKg],8),k.set([g.referenceTemperatureK,g.referenceInternalEnergyJPerKg,g.cvJPerKgK,_],12),e.queue.writeBuffer(E,0,D);let A=e.createBuffer({label:`ulg-sol5-member-loads`,size:Math.max(16,t*16),usage:H.STORAGE|H.COPY_DST}),j=4+2*t+S,M=e.createBuffer({label:`ulg-sol5-topo-state`,size:j*4,usage:H.STORAGE|H.COPY_DST|H.COPY_SRC}),F=new Uint32Array(4);F[0]=r,e.queue.writeBuffer(M,0,F);let ee=c?null:e.createBuffer({size:32,usage:H.STORAGE}),I=d?null:e.createBuffer({size:Math.max(16,t*16),usage:H.STORAGE}),te=[E,a,o,s,c??ee,l,u,d??I,A,M],L=Object.fromEntries(Object.entries(w).map(([t,n])=>[t,e.createBindGroup({layout:T[t].bindGroupLayout,entries:n.map(e=>({binding:e,resource:{buffer:te[e]}}))})])),ne=!1;return Object.freeze({memberLoadBuffer:A,topoStateBuffer:M,maxBodyCapacity:S,hasActiveLoads(){return ne},setMemberLoads(t){ne=!!(t&&t.length>0),e.queue.writeBuffer(A,0,t)},prepare(t=.001){k[7]=t,e.queue.writeBuffer(E,0,D)},encode(r,i=.001,{pass:a=null,prepared:o=!1,skipIfNoLoads:s=!1}={}){if(s&&!ne)return!1;o||(k[7]=i,e.queue.writeBuffer(E,0,D));let c=a??r.beginComputePass({label:`ulg-sol5-fracture`}),l=Math.ceil(t/64),u=Math.ceil(Math.max(t,S)/64),d=Math.ceil(Math.max(t,n,1)/64);c.setPipeline(T.cleave_overstressed_bonds.pipeline),c.setBindGroup(0,L.cleave_overstressed_bonds),c.dispatchWorkgroups(l),c.setPipeline(T.init_components.pipeline),c.setBindGroup(0,L.init_components),c.dispatchWorkgroups(u),c.setPipeline(T.propagate_components.pipeline),c.setBindGroup(0,L.propagate_components);for(let e=0;e<v;e+=1)c.dispatchWorkgroups(l);return c.setPipeline(T.elect_primary_roots.pipeline),c.setBindGroup(0,L.elect_primary_roots),c.dispatchWorkgroups(l),c.setPipeline(T.allocate_split_bodies.pipeline),c.setBindGroup(0,L.allocate_split_bodies),c.dispatchWorkgroups(l),c.setPipeline(T.remap_members_and_proxies.pipeline),c.setBindGroup(0,L.remap_members_and_proxies),c.dispatchWorkgroups(d),a||c.end(),!0},async solidifyReleasedRows({releaseRows:r,fluidStateBuffer:i,fluidThermoBuffer:s,thermoBuffer:f=d}){let p=async(t,n)=>{let r=e.createBuffer({size:n*4,usage:H.MAP_READ|H.COPY_DST}),i=e.createCommandEncoder();i.copyBufferToBuffer(t,0,r,0,n*4),e.queue.submit([i.finish()]),await r.mapAsync(H.MAP_READ);let a=new Float32Array(r.getMappedRange().slice(0));return r.unmap(),r.destroy(),a},m=await p(i,Math.floor(i.size/4)),h=await p(o,t*8),_=new Uint32Array(h.buffer),v=await p(a,S*32),b=f?await p(f,t*4):null,x=u?await p(u,S*16):null,C=c&&n>0?await p(c,n*8):null,w=C?new Uint32Array(C.buffer):null,T=l?await p(l,t*8):null,E=T?new Uint32Array(T.buffer):null,D=(e,t)=>{let[n,r,i,a]=e,o=[2*(r*t[2]-i*t[1]),2*(i*t[0]-n*t[2]),2*(n*t[1]-r*t[0])];return[t[0]+a*o[0]+(r*o[2]-i*o[1]),t[1]+a*o[1]+(i*o[0]-n*o[2]),t[2]+a*o[2]+(n*o[1]-r*o[0])]},O=(e,t)=>D([-e[0],-e[1],-e[2],e[3]],t),k=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],A=(e,t,n)=>{let r=e[0]+t[1]+n[2],i,a,o,s;if(r>0){let c=.5/Math.sqrt(r+1);s=.25/c,i=(t[2]-n[1])*c,a=(n[0]-e[2])*c,o=(e[1]-t[0])*c}else if(e[0]>t[1]&&e[0]>n[2]){let r=2*Math.sqrt(1+e[0]-t[1]-n[2]);s=(t[2]-n[1])/r,i=.25*r,a=(t[0]+e[1])/r,o=(n[0]+e[2])/r}else if(t[1]>n[2]){let r=2*Math.sqrt(1+t[1]-e[0]-n[2]);s=(n[0]-e[2])/r,i=(t[0]+e[1])/r,a=.25*r,o=(n[1]+t[2])/r}else{let r=2*Math.sqrt(1+n[2]-e[0]-t[1]);s=(e[1]-t[0])/r,i=(n[0]+e[2])/r,a=(n[1]+t[2])/r,o=.25*r}let c=Math.hypot(i,a,o,s)||1;return[i/c,a/c,o/c,s/c]},j=e=>{let t=e.map(e=>[...e]),n=[[1,0,0],[0,1,0],[0,0,1]];for(let e=0;e<32;e+=1)for(let[e,r]of[[0,1],[0,2],[1,2]]){if(Math.abs(t[e][r])<1e-30)continue;let i=(t[r][r]-t[e][e])/(2*t[e][r]),a=Math.sign(i||1)/(Math.abs(i)+Math.sqrt(i*i+1)),o=1/Math.sqrt(a*a+1),s=a*o;for(let n=0;n<3;n+=1){let i=t[n][e],a=t[n][r];t[n][e]=o*i-s*a,t[n][r]=s*i+o*a}for(let n=0;n<3;n+=1){let i=t[e][n],a=t[r][n];t[e][n]=o*i-s*a,t[r][n]=s*i+o*a}for(let t=0;t<3;t+=1){let i=n[t][e],a=n[t][r];n[t][e]=o*i-s*a,n[t][r]=s*i+o*a}}let r=[0,1,2].sort((e,n)=>t[e][e]-t[n][n]),i=r.map(e=>[n[0][e],n[1][e],n[2][e]]),a=k(i[0],i[1]);return a[0]*i[2][0]+a[1]*i[2][1]+a[2]*i[2][2]<0&&(i[2]=i[2].map(e=>-e)),{moments:r.map(e=>Math.max(t[e][e],1e-30)),quat:A(i[0],i[1],i[2])}},N=Array(t).fill(null);for(let e=0;e<t;e+=1)if(h[e*8+3]>0){let t=_[e*8+4],n=[v[t*32+0],v[t*32+1],v[t*32+2]],r=D([v[t*32+4],v[t*32+5],v[t*32+6],v[t*32+7]],[h[e*8+0],h[e*8+1],h[e*8+2]]);N[e]=[n[0]+r[0],n[1]+r[1],n[2]+r[2]]}let P=0,F=new Map;for(let e=0;e<t;e+=1){if(h[e*8+3]>0)continue;let t=r[e];if(t===4294967295||t*8+7>=m.length)continue;let n=m[t*8+3],i=m[t*8+7];if(!(n>0)||i>g.energyMaxJPerKg)continue;let a=_[e*8+4];if(a>=S||!(v[a*32+3]>0))continue;let o=[m[t*8+0],m[t*8+1],m[t*8+2]],s=[m[t*8+4],m[t*8+5],m[t*8+6]];if(N[e]=o,h[e*8+3]=n,F.has(a)||F.set(a,[]),F.get(a).push({m:e,mass:n,px:o,pv:s}),b){let t=g.referenceTemperatureK+(i-g.referenceInternalEnergyJPerKg)/g.cvJPerKgK;b[e*4+0]=i,b[e*4+1]=t,b[e*4+2]=0,b[e*4+3]=1}m[t*8+3]=0,m[t*8+4]=0,m[t*8+5]=0,m[t*8+6]=0,m[t*8+7]=0,P+=1}for(let[e,r]of F.entries()){let i=e*32;v[i+3];let a=[v[i+0],v[i+1],v[i+2]],o=[v[i+4],v[i+5],v[i+6],v[i+7]],s=[v[i+8],v[i+9],v[i+10]],c=[v[i+12],v[i+13],v[i+14]],l=0,u=[0,0,0];for(let n=0;n<t;n+=1)if(_[n*8+4]===e&&h[n*8+3]>0&&N[n]){let e=h[n*8+3];l+=e,u[0]+=e*N[n][0],u[1]+=e*N[n][1],u[2]+=e*N[n][2]}let d=u.map(e=>e/l),f=[...s];for(let e of r)for(let t=0;t<3;t+=1)f[t]+=e.mass*e.pv[t];let p=k([a[0]-d[0],a[1]-d[1],a[2]-d[2]],s),m=[c[0]+p[0],c[1]+p[1],c[2]+p[2]];for(let e of r){let t=k([e.px[0]-d[0],e.px[1]-d[1],e.px[2]-d[2]],e.pv.map(t=>e.mass*t));for(let e=0;e<3;e+=1)m[e]+=t[e]}let g=[[0,0,0],[0,0,0],[0,0,0]];for(let n=0;n<t;n+=1)if(_[n*8+4]===e&&h[n*8+3]>0&&N[n]){let e=h[n*8+3],t=N[n].map((e,t)=>e-d[t]),r=t[0]*t[0]+t[1]*t[1]+t[2]*t[2];for(let n=0;n<3;n+=1)for(let i=0;i<3;i+=1)g[n][i]+=e*((n===i?r:0)-t[n]*t[i])}let{moments:b,quat:S}=j(g);v.set([...d,l,...S,...f,0,...m,0,...b,0],i);for(let n=0;n<t;n+=1)if(_[n*8+4]===e&&h[n*8+3]>0&&N[n]){let e=O(S,N[n].map((e,t)=>e-d[t]));h[n*8+0]=e[0],h[n*8+1]=e[1],h[n*8+2]=e[2]}if(x)for(let t=0;t<3;t+=1){let n=O(S,D(o,[x[e*16+t*4+0],x[e*16+t*4+1],x[e*16+t*4+2]]));x.set([n[0],n[1],n[2],0],e*16+t*4)}if(C&&w){for(let t=0;t<n;t+=1)if(w[t*8+4]===e){let e=O(S,D(o,[C[t*8+0],C[t*8+1],C[t*8+2]]).map((e,t)=>e+a[t]-d[t]));C[t*8+0]=e[0],C[t*8+1]=e[1],C[t*8+2]=e[2]}}if(E&&x){let n=[0,1,2].map(t=>D(S,[x[e*16+t*4+0],x[e*16+t*4+1],x[e*16+t*4+2]]));for(let r=0;r<t;r+=1)if(!(_[r*8+4]!==e||!(h[r*8+3]>0)||!N[r]))for(let i=r+1;i<t;i+=1){if(_[i*8+4]!==e||!(h[i*8+3]>0)||!N[i])continue;let t=N[i].map((e,t)=>e-N[r][t]);for(let e=0;e<3;e+=1){let a=t[0]*n[e][0]+t[1]*n[e][1]+t[2]*n[e][2],o=t[0]*t[0]+t[1]*t[1]+t[2]*t[2]-a*a;if(Math.abs(Math.abs(a)-y[e])<.2*y[e]&&o<(.2*y[e])**2){let t=a>0?e*2:e*2+1,n=t^1;E[r*8+t]=i,E[i*8+n]=r}}}}}if(P>0){e.queue.writeBuffer(o,0,h),e.queue.writeBuffer(a,0,v),e.queue.writeBuffer(i,0,m),x&&u&&e.queue.writeBuffer(u,0,x),C&&c&&e.queue.writeBuffer(c,0,C),E&&l&&e.queue.writeBuffer(l,0,E),b&&f&&e.queue.writeBuffer(f,0,b),b&&d&&d!==f&&e.queue.writeBuffer(d,0,b);let n=await p(M,4),g=new Uint32Array(n.buffer);if(g[3]+=P,e.queue.writeBuffer(M,0,g),s){let n=await p(s,Math.floor(s.size/4));for(let e=0;e<t;e+=1){let t=r[e];t!==4294967295&&m[t*8+3]===0&&t*12+9<n.length&&(n[t*12+9]=0)}e.queue.writeBuffer(s,0,n)}}return P},async readTopologySummary(){let t=e.createBuffer({size:16,usage:H.MAP_READ|H.COPY_DST}),n=e.createCommandEncoder();n.copyBufferToBuffer(M,0,t,0,16),e.queue.submit([n.finish()]),await t.mapAsync(H.MAP_READ);let r=new Uint32Array(t.getMappedRange().slice(0));return t.unmap(),t.destroy(),{activeBodyCount:r[0],cleavedBonds:r[1],splitEvents:r[2],solidifiedCount:r[3]}},destroy(){E.destroy(),A.destroy(),M.destroy(),ee?.destroy(),I?.destroy()}})}const on=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128});function sn(e){let t=Math.fround(Number(e));return[t,Math.fround(Number(e)-t)]}function cn({bodyIndex:e=0,halfExtentsM:t,finePitchM:n,padToMultipleOf4:r=!1}){let i=t.map(Number),a=Number(n);if(!i.every(e=>e>0)||!(a>0))throw TypeError(`Multilevel proxy catalog requires positive halfExtentsM and finePitchM`);let o=i.map(e=>{let t=Math.max(1,Math.round(2*e/a));return r?Math.max(4,Math.ceil(t/4)*4):Math.max(4,t)});for(let e=0;e<3;e+=1)if(o[e]%4!=0)throw RangeError(`Axis ${e} fine tile count (${o[e]}) must be a multiple of 4 for L=0/1/2 2:1 hierarchy`);let s=[[1,0,0],[0,1,0],[0,0,1]],c=[],l=[],u=0,d=0;for(let t=0;t<3;t+=1){let n=(t+1)%3,r=(t+2)%3,a=2*i[n]/o[n],f=2*i[r]/o[r],p=o[n]/4,m=o[r]/4;for(let o of[-1,1])for(let h=0;h<p;h+=1)for(let p=0;p<m;p+=1){let m=-i[n]+(h*4+2)*a,g=-i[r]+(p*4+2)*f,_=[0,0,0];_[t]=o*i[t],_[n]=m,_[r]=g;let v=s[t].map(e=>o*e);c.push(_[0],_[1],_[2],a,v[0],v[1],v[2],f),l.push(e,n,r,0),u+=16,d+=16*a*f}}return Object.freeze({schema:`peercompute.ulg.schroeder-solid-multilevel.v1`,macroCount:c.length/8,leafCount:u,maxActiveProxies:u,exactAreaM2:d,macroPatches:new Float32Array(c),macroMeta:new Uint32Array(l)})}function ln({device:e,bodyCount:t=1,frameBuffer:n,catalog:r,orbitalBodies:i=[],patchGridDim:a=8}){let o=r?.macroCount??1,s=Math.max(1,i.length),c=[`uniform`,`storage`,`storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`storage`,`storage`,`storage`,`storage`],l={clear_lod_stats:[8],build_multilevel_proxies:[0,1,2,4,5,6,7,8],consume_active_proxy_quadrature:[0,7,8],reflux_proxy_impulses:[6,7,8],rebase_body_chart:[0,1,2,3],orbital_kick_drift:[0,1,2,9],orbital_forces_and_kick:[0,1,9],materialize_local_patch:[0,1,9,10]},u=Object.fromEntries(Object.entries(l).map(([t,n])=>[t,N(e,{cacheKey:`ulg-sol6-multilevel-${t}.v3`,label:`ulg-sol6-multilevel-${t}`,code:`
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
`,entryPoint:t,bindings:n.map(e=>P(e,c[e]))})])),d=e.createBuffer({label:`ulg-sol6-params`,size:80,usage:on.UNIFORM|on.COPY_DST}),f=new ArrayBuffer(80),p=new Uint32Array(f),m=new Float32Array(f);p.set([o,t,i.length,a],0),m.set([0,0,0,.15],4),m.set([.45,0,66743e-15,.001],8),m.set([1,0,0,.05],12),m.set([0,0,1e3,1],16),e.queue.writeBuffer(d,0,f);let h=(t,n)=>{let r=typeof n==`number`?n:n.byteLength,i=e.createBuffer({label:t,size:Math.max(16,r),usage:on.STORAGE|on.COPY_SRC|on.COPY_DST});return typeof n!=`number`&&e.queue.writeBuffer(i,0,n),i},g=new Float32Array(Math.max(1,t)*8);for(let e=0;e<t;e+=1)g[e*8+3]=1;let _=h(`ulg-sol6-body-charts`,g),v=h(`ulg-sol6-next-charts`,g),y=h(`ulg-sol6-macro-patches`,r?r.macroPatches:new Float32Array(8)),b=h(`ulg-sol6-macro-meta`,r?r.macroMeta:new Uint32Array(4)),x=h(`ulg-sol6-leaf-impulse`,Math.max(16,(r?.leafCount??16)*4)),S=h(`ulg-sol6-active-proxies`,Math.max(64,(r?.maxActiveProxies??16)*64)),C=h(`ulg-sol6-lod-stats`,48),w=new Float32Array(s*16);i.forEach((e,t)=>{let[n,r]=sn(e.x[0]),[i,a]=sn(e.x[1]),[o,s]=sn(e.x[2]);w.set([n,i,o,e.massKg],t*16+0),w.set([r,a,s,e.radiusM??1],t*16+4),w.set([e.v[0],e.v[1],e.v[2],e.spinRadPerS??0],t*16+8)});let T=h(`ulg-sol6-orbital-state`,w),E=h(`ulg-sol6-local-patch`,(2+a*a*2)*16),D=[d,n,_,v,y,b,x,S,C,T,E],O=Object.fromEntries(Object.entries(l).map(([t,n])=>[t,e.createBindGroup({layout:u[t].bindGroupLayout,entries:n.map(e=>({binding:e,resource:{buffer:D[e]}}))})]));if(i.length>0){m[9]=0,e.queue.writeBuffer(d,0,f);let t=e.createCommandEncoder(),n=t.beginComputePass({label:`ulg-sol6-orbital-prime`});n.setPipeline(u.orbital_forces_and_kick.pipeline),n.setBindGroup(0,O.orbital_forces_and_kick),n.dispatchWorkgroups(Math.ceil(i.length/64)),n.end(),e.queue.submit([t.finish()])}let k=async(t,n=t.size/4)=>{let r=e.createBuffer({size:n*4,usage:on.MAP_READ|on.COPY_DST}),i=e.createCommandEncoder();i.copyBufferToBuffer(t,0,r,0,n*4),e.queue.submit([i.finish()]),await r.mapAsync(on.MAP_READ);let a=new Float32Array(r.getMappedRange().slice(0));return r.unmap(),r.destroy(),a};return Object.freeze({macroCount:o,bodyCount:t,bodyChartsBuffer:_,activeProxiesBuffer:S,lodStatsBuffer:C,orbitalStateBuffer:T,localPatchBuffer:E,leafImpulseBuffer:x,setLeafImpulses(t){e.queue.writeBuffer(x,0,t)},prepareMultilevelProxies({focusWorldM:t=[0,0,0],fineRadiusM:n=.15,mediumRadiusM:r=.45}={}){m.set([t[0],t[1],t[2],n],4),m[8]=r,e.queue.writeBuffer(d,0,f)},encodeMultilevelProxies(t,{focusWorldM:n=[0,0,0],fineRadiusM:i=.15,mediumRadiusM:a=.45,reflux:s=!0,pass:c=null,prepared:l=!1}={}){if(!(o>0))return;l||(m.set([n[0],n[1],n[2],i],4),m[8]=a,e.queue.writeBuffer(d,0,f));let p=c??t.beginComputePass({label:`ulg-sol6-multilevel-proxies`});p.setPipeline(u.clear_lod_stats.pipeline),p.setBindGroup(0,O.clear_lod_stats),p.dispatchWorkgroups(1),p.setPipeline(u.build_multilevel_proxies.pipeline),p.setBindGroup(0,O.build_multilevel_proxies),p.dispatchWorkgroups(Math.ceil(o/64)),p.setPipeline(u.consume_active_proxy_quadrature.pipeline),p.setBindGroup(0,O.consume_active_proxy_quadrature),p.dispatchWorkgroups(Math.ceil((r?.maxActiveProxies??16)/64)),s&&(p.setPipeline(u.reflux_proxy_impulses.pipeline),p.setBindGroup(0,O.reflux_proxy_impulses),p.dispatchWorkgroups(Math.ceil((r?.maxActiveProxies??16)/64))),c||p.end()},encodeChartRebase(n,r){let i=new Float32Array(Math.max(1,t)*8);r.forEach((e,t)=>{let[n,r]=sn(e.originM[0]),[a,o]=sn(e.originM[1]),[s,c]=sn(e.originM[2]);i.set([n,a,s,e.scale??1],t*8+0),i.set([r,o,c,e.chartId??0],t*8+4)}),e.queue.writeBuffer(v,0,i);let a=n.beginComputePass({label:`ulg-sol6-chart-rebase`});a.setPipeline(u.rebase_body_chart.pipeline),a.setBindGroup(0,O.rebase_body_chart),a.dispatchWorkgroups(Math.ceil(t/64)),a.end()},encodeOrbitalStep(t,n,{gravitationalConstant:r=1,softeningM:o=0,substeps:s=1,patch:c=null}={}){m[9]=n,m[10]=r,m[11]=o,c?(m.set([c.focusBodyDir?.[0]??1,c.focusBodyDir?.[1]??0,c.focusBodyDir?.[2]??0,c.halfAngleRad??.02],12),m.set([c.planetIndex??0,+!!c.enabled,c.planetRadiusM??1e3,c.sampleMassKg??1],16)):m[17]=0,e.queue.writeBuffer(d,0,f);let l=t.beginComputePass({label:`ulg-sol6-orbital-step`}),p=Math.ceil(Math.max(1,i.length)/64);for(let e=0;e<s;e+=1)l.setPipeline(u.orbital_kick_drift.pipeline),l.setBindGroup(0,O.orbital_kick_drift),l.dispatchWorkgroups(p),l.setPipeline(u.orbital_forces_and_kick.pipeline),l.setBindGroup(0,O.orbital_forces_and_kick),l.dispatchWorkgroups(p);c&&(l.setPipeline(u.materialize_local_patch.pipeline),l.setBindGroup(0,O.materialize_local_patch),l.dispatchWorkgroups(Math.ceil(a*a/64))),l.end()},async readLodSummary(){let e=await k(C,12),t=new Uint32Array(e.buffer);return{activeProxies:t[0],level0Fine:t[1],level1Medium:t[2],level2Coarse:t[3],coveredLeaves:t[4],overlapViolations:t[5],totalAreaM2:t[6]/1048576,totalImpulseNs:t[7]/1048576,consumedProxies:t[8],nearFocusProxies:t[9],consumedAreaM2:t[10]/1048576,consumedImpulseNs:t[11]/1048576}},async readOrbitalSummary(){let e=await k(T,i.length*16),t=[],n=0,r=[0,0,0],o=[0,0,0],s=0,c=0;for(let a=0;a<i.length;a+=1){let i=a*16,l=[e[i+0]+e[i+4],e[i+1]+e[i+5],e[i+2]+e[i+6]],u=e[i+3],d=[e[i+8],e[i+9],e[i+10]],f=e[i+15];n+=u;for(let e=0;e<3;e+=1)r[e]+=u*d[e];o[0]+=u*(l[1]*d[2]-l[2]*d[1]),o[1]+=u*(l[2]*d[0]-l[0]*d[2]),o[2]+=u*(l[0]*d[1]-l[1]*d[0]),s+=.5*u*(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]),c+=f,t.push({x:l,v:d,massKg:u})}let l=await k(E,(2+a*a*2)*4),u=[l[0]+l[4],l[1]+l[5],l[2]+l[6]];return{bodies:t,totalMassKg:n,linearMomentum:r,angularMomentum:o,kineticEnergyJ:s,potentialEnergyJ:c,totalEnergyJ:s+c,patch:{activeSampleCount:Math.round(l[3]),areaM2:l[7],originM:u,firstSampleLocalM:[l[8],l[9],l[10]],firstSampleVelMPerS:[l[12],l[13],l[14]]}}},destroy(){for(let e of[d,_,v,y,b,x,S,C,T,E])e.destroy()}})}const un=`peercompute.ulg.schroeder-deformable-solid-surface.v1`,U=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,INDEX:16,VERTEX:32,UNIFORM:64,STORAGE:128});function dn(e,{pitchM:t}){let n=Array.isArray(t)?t.map(Number):[Number(t),Number(t),Number(t)];if(!n.every(e=>e>0)||!Array.isArray(e)||e.length===0)throw TypeError(`Deformable solid surface mesh requires positive pitchM and particles`);let r=e.length,i=new Float32Array(r*4);for(let t=0;t<r;t+=1)i[t*4+0]=e[t].x[0],i[t*4+1]=e[t].x[1],i[t*4+2]=e[t].x[2],i[t*4+3]=e[t].massKg??1;let a=e[0].x,o=e.map(e=>[Math.round((e.x[0]-a[0])/n[0]),Math.round((e.x[1]-a[1])/n[1]),Math.round((e.x[2]-a[2])/n[2])]),s=new Map(o.map((e,t)=>[e.join(`,`),t])),c=n.map(e=>.5*e),l=[],u=new Map,d=[],f=[];function p(e,t,r){let i=`${e},${t},${r}`,o=u.get(i);return o===void 0&&(o=l.length/3,u.set(i,o),l.push(a[0]+.5*e*n[0],a[1]+.5*t*n[1],a[2]+.5*r*n[2])),o}let m=[[1,0,0],[0,1,0],[0,0,1]];for(let e=0;e<r;e+=1){let[t,n,r]=o[e];for(let e=0;e<3;e+=1)for(let i of[-1,1]){let a=[t,n,r];if(a[e]+=i,s.has(a.join(`,`)))continue;let o=(e+1)%3,c=(e+2)%3,u=(a,s)=>{let l=[2*t,2*n,2*r];return l[e]+=i,l[o]+=a,l[c]+=s,p(l[0],l[1],l[2])},h=[u(-1,-1),u(1,-1),u(1,1),u(-1,1)],g=l.slice(h[0]*3,h[0]*3+3),_=l.slice(h[1]*3,h[1]*3+3),v=l.slice(h[2]*3,h[2]*3+3),y=[_[0]-g[0],_[1]-g[1],_[2]-g[2]],b=[v[0]-g[0],v[1]-g[1],v[2]-g[2]],x=[y[1]*b[2]-y[2]*b[1],y[2]*b[0]-y[0]*b[2],y[0]*b[1]-y[1]*b[0]],S=m[e].map(e=>i*e);x[0]*S[0]+x[1]*S[1]+x[2]*S[2]<0&&(h=[h[0],h[3],h[2],h[1]]),f.push(h[0],h[1],h[2],h[0],h[2],h[3]),d.push(h[0],h[1],h[2],h[0],h[2],h[3])}}let h=l.length/3,g=f.length/3,_=new Float32Array(h*4),v=new Uint32Array(h*8),y=new Float32Array(h*8),b=1.75*Math.max(...n);for(let t=0;t<h;t+=1){let n=l[t*3+0],i=l[t*3+1],a=l[t*3+2];_[t*4+0]=n,_[t*4+1]=i,_[t*4+2]=a,_[t*4+3]=1;let o=[];for(let t=0;t<r;t+=1){let r=n-e[t].x[0],s=i-e[t].x[1],c=a-e[t].x[2],l=r*r+s*s+c*c;o.push({p:t,d2:l})}o.sort((e,t)=>e.d2-t.d2||e.p-t.p);let s=o.slice(0,Math.min(8,o.length)),c=0,u=s.map(({d2:e})=>{let t=Math.sqrt(e)/b,n=t<1.5?Math.exp(-2*t*t):1e-6/(1+t*t);return c+=n,n}),d=0;for(let e=0;e<8;e+=1)if(e<s.length)if(v[t*8+e]=s[e].p,e===s.length-1)y[t*8+e]=Math.max(0,1-d);else{let n=Math.fround(u[e]/c);y[t*8+e]=n,d=Math.fround(d+n)}else v[t*8+e]=s[0].p,y[t*8+e]=0}return Object.freeze({schema:un,particleCount:r,vertexCount:h,triangleCount:g,pitchM:Object.freeze([...n]),halfM:Object.freeze(c),restParticlePositions:i,vertexRestPositions:_,vertexEmbedIndices:v,vertexEmbedWeights:y,triangleIndices:new Uint32Array(f)})}function fn({device:e,mesh:t,mechanicsStrideFloats:n=32,particleRowOffset:r=0}){let i=[P(0,`uniform`),P(1,`read-only-storage`),P(2,`read-only-storage`),P(3,`read-only-storage`),P(4,`read-only-storage`),P(5,`read-only-storage`),P(6,`read-only-storage`),P(7,`read-only-storage`),P(8,`storage`),P(9,`storage`),P(10,`storage`)],a=Object.fromEntries([`clear_summary`,`advect_vertices`,`build_render_triangles`].map(t=>[t,N(e,{cacheKey:`ulg-sol4-surface-${t}.v2`,label:`ulg-sol4-surface-${t}`,code:`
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
`,entryPoint:t,bindings:i})])),o=(t,n)=>{let r=e.createBuffer({label:t,size:Math.max(16,n.byteLength),usage:U.STORAGE|U.COPY_DST|U.COPY_SRC});return e.queue.writeBuffer(r,0,n),r},s=e.createBuffer({label:`ulg-sol4-surface-params`,size:32,usage:U.UNIFORM|U.COPY_DST});e.queue.writeBuffer(s,0,new Uint32Array([t.vertexCount,t.triangleCount,t.particleCount,n,Math.max(0,Math.trunc(Number(r)||0)),0,0,0]));let c=o(`ulg-sol4-rest-particles`,t.restParticlePositions),l=o(`ulg-sol4-vert-rest`,t.vertexRestPositions),u=o(`ulg-sol4-vert-indices`,t.vertexEmbedIndices),d=o(`ulg-sol4-vert-weights`,t.vertexEmbedWeights),f=o(`ulg-sol4-triangles`,t.triangleIndices),p=e.createBuffer({label:`ulg-sol4-deformed-verts`,size:Math.max(16,t.vertexCount*16),usage:U.STORAGE|U.COPY_SRC}),m=e.createBuffer({label:`ulg-sol4-render-tris`,size:Math.max(32,t.triangleCount*3*32),usage:U.STORAGE|U.COPY_SRC}),h=e.createBuffer({label:`ulg-sol4-mesh-summary`,size:32,usage:U.STORAGE|U.COPY_SRC}),g=new Map;return Object.freeze({mesh:t,deformedVertsBuffer:p,renderTrisBuffer:m,summaryBuffer:h,renderVertexCount:t.triangleCount*3,encode(n,{stateBuffer:r,mechanicsBuffer:i,pass:o=null}){let _=null;for(let[e,t]of g)e[0]===r&&e[1]===i&&(_=t);_||(_=e.createBindGroup({layout:a.advect_vertices.bindGroupLayout,entries:[s,r,i,c,l,u,d,f,p,m,h].map((e,t)=>({binding:t,resource:{buffer:e}}))}),g.size>4&&g.clear(),g.set([r,i],_));let v=o??n.beginComputePass({label:`ulg-sol4-surface-advect`});v.setBindGroup(0,_),v.setPipeline(a.clear_summary.pipeline),v.dispatchWorkgroups(1),v.setPipeline(a.advect_vertices.pipeline),v.dispatchWorkgroups(Math.ceil(t.vertexCount/64)),v.setPipeline(a.build_render_triangles.pipeline),v.dispatchWorkgroups(Math.ceil(t.triangleCount/64)),o||v.end()},async readSummary(){let t=e.createBuffer({size:32,usage:U.MAP_READ|U.COPY_DST}),n=e.createCommandEncoder();n.copyBufferToBuffer(h,0,t,0,32),e.queue.submit([n.finish()]),await t.mapAsync(U.MAP_READ);let r=new Int32Array(t.getMappedRange().slice(0));t.unmap(),t.destroy();let i=1048576,a=r[0]/(i*64),o=a/6,s=.5*(r[1]/i),c=Math.abs(a)>1e-12?1/a:0;return{volumeM3:o,areaM2:s,centroidM:[r[2]/(i*64)*c,r[3]/(i*64)*c,r[4]/(i*64)*c],minYM:r[5]/i,maxYM:r[6]/i,degenerateTriangles:r[7]}},destroy(){for(let e of[s,c,l,u,d,f,p,m,h])e.destroy()}})}const pn=`peercompute.ulg.schroeder-solid-bodies.v0`,mn=Object.freeze({STORAGE:128,COPY_SRC:4,COPY_DST:8}),hn=new WeakMap,gn=typeof FinalizationRegistry==`function`?new FinalizationRegistry(e=>{try{e()}catch{}}):null;function _n(e,t,n){let r=e.createBuffer({label:t,size:Math.max(16,n.byteLength),usage:mn.STORAGE|mn.COPY_SRC|mn.COPY_DST});return e.queue.writeBuffer(r,0,n),r}function vn(e,t){if(t?.schema!==`peercompute.ulg.schroeder-solid-bodies.v0`||!t.bodies?.length)throw TypeError(`Rigid bodies require the schroeder-solid-bodies declaration`);let n=t.bodies.map(e=>e.seed),r=globalThis.__ulgSolidRigidLane??={steps:0,bodies:0,noFamily:0,families:0};r.families+=1;let i=Wt(n),a=Math.max(i.bodyCount,Math.trunc(Number(t.maxBodyCapacity)||i.bodyCount)),{proxies:o,proxyCount:s}=Jt(n,{radiusM:.5*Math.min(...t.bodies.flatMap(e=>e.pitchByAxisM))}),c=new Uint8Array(a*32*4);c.set(new Uint8Array(i.frames),0);let l=qt(n,t.bodies.map(e=>e.pitchByAxisM)),u=new Float32Array(a*16);u.set(l,0);let d=_n(e,`ulg-solid-frames`,c),f=_n(e,`ulg-solid-members`,i.members),p=_n(e,`ulg-solid-proxies`,o),m=_n(e,`ulg-solid-lattice`,u),h=t.bodies[0].thermal??null,g=t.bodies.map(e=>e.thermal&&e.material===t.bodies[0].material?e.temperatureK:0),_=h?.solidBranch??{referenceTemperatureK:1,referenceInternalEnergyJPerKg:0,cvJPerKgK:1,energyMaxJPerKg:34e37},v=Qt({seeds:n,pitchByAxisM:t.bodies.map(e=>e.pitchByAxisM),temperaturesK:g.map(e=>e||_.referenceTemperatureK),solidBranch:_}),y=_n(e,`ulg-solid-member-neighbors`,v.neighbors),b=new Uint32Array(i.memberCount).fill(4294967295),x=0;t.bodies.forEach(e=>{e.seed.members.forEach((t,n)=>{Number.isSafeInteger(e.releaseRowStart)&&e.thermal&&(b[x+n]=e.releaseRowStart+n)}),x+=e.seed.members.length});let S={schema:pn,device:e,bodyCount:i.bodyCount,memberCount:i.memberCount,frameBuffer:d,memberBuffer:f,proxyBuffer:p,latticeBuffer:m,neighborBuffer:y,proxyCount:s,materials:t.bodies.map(e=>e.material),sourceBodyIds:t.bodies.map(e=>e.sourceBodyId??e.bodyId??null),bodySizesM:t.bodies.map(e=>Array.isArray(e.sizeM)?[...e.sizeM]:null),fractureOptions:t.bodies[0].fracture??null,mechanicsOptions:t.bodies[0].mechanics??null,fractureEnabled:t.fractureEnabled!==!1,multilevelEnabled:t.multilevelEnabled!==!1,maxBodyCapacity:a,bodyTemperaturesK:t.bodies.map(e=>Number(e.temperatureK)||293.15),thermal:h,seededThermal:v,releaseRows:b,pitchByAxisM:t.bodies[0].pitchByAxisM,fluidThermalRows:Array.isArray(t.fluidThermal)?t.fluidThermal:[],stage:null,thermalStage:null,releaseStage:null,couplingStage:null,contactStage:null,fractureStage:null,multilevelStage:null,multilevelCatalog:null,stageKey:null,destroyed:!1,steps:0,releases:0,destroy(){if(!S.destroyed){S.destroyed=!0,globalThis.__ulgSolidRigidLane?.family===S&&(globalThis.__ulgSolidRigidLane.family=null),S.stage?.destroy(),S.thermalStage?.destroy(),S.releaseStage?.destroy(),S.couplingStage?.destroy(),S.contactStage?.destroy(),S.fractureStage?.destroy(),S.multilevelStage?.destroy();for(let e of[d,f,p,m,y])e.destroy()}}};return S}function yn(e,t){if(!Array.isArray(e)||e.length!==3||!Array.isArray(t)||t.length!==3)return null;let n=Math.min(...t.map(Number));if(!(n>0))return null;let r=e.map(e=>.5*Number(e));if(!r.every(e=>Number.isFinite(e)&&e>0))return null;try{return cn({bodyIndex:0,halfExtentsM:r,finePitchM:n,padToMultipleOf4:!0})}catch{return null}}function bn(e,t){if(!e||!t)return null;let n=hn.get(e);return n&&!n.destroyed?n:(hn.set(e,t),gn?.register(e,t.destroy),t)}function xn(e){let t=e?.identityBuffer?hn.get(e.identityBuffer):null;return t&&!t.destroyed?t:null}function Sn(e,t,n){let r=xn(e);return r||!t||!e?.identityBuffer||!n?r:bn(e.identityBuffer,vn(n,t))}function Cn(e,{device:t,dtSeconds:n,gravity:r,boxM:i,fluid:a=null,encoder:o=null,skipPrepareWrite:s=!1}={}){let c=globalThis.__ulgSolidRigidLane??={steps:0,bodies:0,noFamily:0,families:0};if(!e||e.destroyed||!(n>0))return c.noFamily+=1,!1;let l=globalThis.__ulgDisableSolidLane??``;if(l===`all`)return c.disabled=(c.disabled??0)+1,!1;if(l===`coupling`&&(a&&={...a,particleCount:0}),t!==e.device)throw TypeError(`The rigid lane must run on its family device`);let u=[...r,...i].join(`,`);if(e.stageKey!==u){e.stage?.destroy(),e.thermalStage?.destroy(),e.releaseStage?.destroy(),e.couplingStage?.destroy(),e.contactStage?.destroy(),e.fractureStage?.destroy(),e.multilevelStage?.destroy(),e.couplingStage=null,e.fractureStage=null,e.multilevelStage=null,e.multilevelCatalog=null;let n=Kt({bulkModulusPa:e.mechanicsOptions?.bulkModulusPa,shearModulusPa:e.mechanicsOptions?.shearModulusPa,temperatureK:e.bodyTemperaturesK?.[0],meltTemperatureK:e.thermal?.meltTemperatureK});e.contactLaw=n,e.stage=Yt({device:t,bodyCount:e.bodyCount,memberCount:e.memberCount,frameBuffer:e.frameBuffer,memberBuffer:e.memberBuffer,proxyBuffer:e.proxyBuffer,proxyCount:e.proxyCount,gravity:r,boxM:i,contactLaw:n,latticeBuffer:e.latticeBuffer}),e.thermalStage=null,e.releaseStage=null,e.contactStage=jt({device:t,memberCount:e.memberCount,bodyCount:e.bodyCount,memberBuffer:e.memberBuffer,memberWorldBuffer:e.stage.memberWorldBuffer,frameBuffer:e.frameBuffer,memberRadiusM:.5*Math.min(...e.pitchByAxisM)});let a=e.thermal;if(a&&(e.thermalStage=$t({device:t,memberCount:e.memberCount,bodyCount:e.bodyCount,memberBuffer:e.memberBuffer,memberWorldBuffer:e.stage.memberWorldBuffer,thermo:e.seededThermal.thermo,neighbors:e.seededThermal.neighbors,neighborBuffer:e.neighborBuffer,solidBranch:a.solidBranch,liquidBranch:a.liquidBranch,meltTemperatureK:a.meltTemperatureK,solidConductivity:a.solidConductivityWPerMK,liquidConductivity:a.liquidConductivityWPerMK,pitchM:e.pitchByAxisM,memberRadiusM:.5*Math.min(...e.pitchByAxisM),wallTemperaturesK:a.wallTemperaturesK,boxM:i,finiteWallState:oe(t,a.wallReservoirAuthority??null)}),e.releaseStage=rn({device:t,memberCount:e.memberCount,releaseRows:e.releaseRows,liquidMaterialId:a.materialId,liquidDensityKgPerM3:a.liquidDensityKgPerM3,liquidEntitiesPerKg:a.liquidEntitiesPerKg??0,releaseEventBuffer:e.thermalStage.releaseEventBuffer,releaseCountBuffer:e.thermalStage.releaseCountBuffer}),e.fluidThermalRows.length&&(e.couplingStage=Lt({device:t,memberCount:e.memberCount,memberBuffer:e.memberBuffer,memberWorldBuffer:e.stage.memberWorldBuffer,fluidTable:It(e.fluidThermalRows),solidBranch:a.solidBranch,liquidBranch:a.liquidBranch,meltTemperatureK:a.meltTemperatureK,solidConductivity:a.solidConductivityWPerMK,liquidConductivity:a.liquidConductivityWPerMK,halfPitchM:.5*Math.min(...e.pitchByAxisM)}))),e.fractureEnabled!==!1&&globalThis.__ulgDisableSol5Fracture!==!0){let n=e.fractureOptions??{};e.fractureStage=an({device:t,memberCount:e.memberCount,proxyCount:e.proxyCount,initialBodyCount:e.bodyCount,maxBodyCapacity:e.maxBodyCapacity,frameBuffer:e.frameBuffer,memberBuffer:e.memberBuffer,memberWorldBuffer:e.stage.memberWorldBuffer,proxyBuffer:e.proxyBuffer,neighborBuffer:e.neighborBuffer,latticeBuffer:e.latticeBuffer,thermoBuffer:e.thermalStage?.thermoBuffer??null,pitchM:e.pitchByAxisM,tensileStrengthPa:Number(n.tensileStrengthPa)>0?Number(n.tensileStrengthPa):1e6,shearStrengthPa:Number(n.shearStrengthPa)>0?Number(n.shearStrengthPa):1e6,fractureEnergyJPerM2:Number(n.fractureEnergyJPerM2)>0?Number(n.fractureEnergyJPerM2):1,solidBranch:a?.solidBranch??{referenceTemperatureK:250,referenceInternalEnergyJPerKg:0,cvJPerKgK:2050,energyMaxJPerKg:0},materialId:a?.materialId??0})}e.multilevelEnabled!==!1&&globalThis.__ulgDisableSol6Multilevel!==!0&&(e.multilevelCatalog=yn(e.bodySizesM?.[0],e.pitchByAxisM),e.multilevelStage=ln({device:t,bodyCount:e.bodyCount,frameBuffer:e.frameBuffer,catalog:e.multilevelCatalog})),e.stageKey=u}let d=o??t.createCommandEncoder({label:`ulg-solid-rigid-lane`}),f=!!(a?.stateBuffer&&a?.thermoBuffer&&a?.mechanicsBuffer&&e.releaseStage),p=!!(f&&e.couplingStage&&a.particleCount>0),m=!!(a?.stateBuffer&&a?.thermoBuffer&&a.particleCount>0),h=!!(e.multilevelStage&&e.multilevelCatalog?.macroCount>0),g=Array.isArray(i)&&i.length===3?i.map(e=>.5*Number(e)):[0,0,0],_=Array.isArray(i)&&i.length===3?Math.max(...i.map(Number)):1,v=a?.fluidDirectoryBuffer&&Number(a?.fluidBaseGridSpacingM)>0?{fluidDirectoryBuffer:a.fluidDirectoryBuffer,fluidBaseGridSpacingM:a.fluidBaseGridSpacingM,fluidChartId:a.fluidChartId??0,fluidMinLevel:a.fluidMinLevel??0,fluidMaxLevel:a.fluidMaxLevel??0,fluidOriginM:a.fluidOriginM??null,fluidCellBias:a.fluidCellBias??0}:{},y=!!v.fluidDirectoryBuffer;s||(e.stage.prepare?.(n),e.thermalStage?.prepare?.(d,n,{releaseEnabled:f}),p&&e.couplingStage.prepare?.(d,n,{particleCount:a.particleCount,exactEnergyBuffer:a.exactEnergyBuffer??null,exactEnergyRowCount:a.exactEnergyRowCount??0,...v}),m&&e.contactStage.prepare?.(n,{particleCount:a.particleCount,...v}),f&&e.releaseStage.prepare?.(a),e.fractureStage?.prepare?.(n),h&&e.multilevelStage.prepareMultilevelProxies({focusWorldM:g,fineRadiusM:.25*_,mediumRadiusM:.65*_}));let b=d.beginComputePass({label:`ulg-solid-rigid-lane`});e.stage.encode(d,n,{pass:b,prepared:!0}),e.thermalStage?.encode(d,n,{releaseEnabled:f,pass:b,prepared:!0}),e.lastReleaseEnabled=f,e.lastCouplingEnabled=p&&e.couplingStage.encode(d,n,{memberThermoBuffer:e.thermalStage.thermoBuffer,fluidStateBuffer:a.stateBuffer,fluidThermoBuffer:a.thermoBuffer,particleCount:a.particleCount,exactEnergyBuffer:a.exactEnergyBuffer??null,exactEnergyRowCount:a.exactEnergyRowCount??0,...v,pass:b,prepared:!0}),e.lastContactEnabled=m&&e.contactStage.encode(d,n,{fluidStateBuffer:a.stateBuffer,fluidThermoBuffer:a.thermoBuffer,particleCount:a.particleCount,...v,pass:b,prepared:!0}),f&&e.releaseStage.encode(d,{...a,pass:b,prepared:!0}),e.fractureStage?.encode(d,n,{pass:b,prepared:!0,skipIfNoLoads:!0}),h&&e.multilevelStage.encodeMultilevelProxies(d,{focusWorldM:g,fineRadiusM:.25*_,mediumRadiusM:.65*_,reflux:!0,pass:b,prepared:!0}),b.end();let x=globalThis.__ulgFingerprintStep;if(Number.isInteger(x)&&e.steps+1===x&&!c.fingerprint){let n=e=>{if(!e)return null;let n=t.createBuffer({size:e.size,usage:9});return d.copyBufferToBuffer(e,0,n,0,e.size),n};c.fingerprint={step:x,particleCount:a?.particleCount??null,state:n(a?.stateBuffer),thermo:n(a?.thermoBuffer),frames:n(e.frameBuffer)}}return o||t.queue.submit([d.finish()]),e.steps+=1,c.steps+=1,c.bodies=e.bodyCount,c.lastFluid=a?.stateBuffer?{state:new WeakRef(a.stateBuffer),thermo:a.thermoBuffer?new WeakRef(a.thermoBuffer):null,particleCount:a.particleCount,step:e.steps}:null,c.readFingerprint??=async()=>{let e=c.fingerprint;if(!e)return null;let t=async e=>{if(!e)return null;await e.mapAsync(1);let t=new Uint32Array(e.getMappedRange().slice(0));e.unmap();let n=2166136261;for(let e of t)for(let t=0;t<4;t++)n^=e>>>8*t&255,n=Math.imul(n,16777619)>>>0;return{bytes:t.byteLength,hash:n.toString(16)}};return e.result||={step:e.step,particleCount:e.particleCount,state:await t(e.state),thermo:await t(e.thermo),frames:await t(e.frames)},e.result},c.readFluidHash??=async()=>{let e=c.lastFluid,t=c.family,n=async e=>{if(!e||!t||t.destroyed)return null;let n=t.device.createBuffer({size:e.size,usage:9}),r=t.device.createCommandEncoder();r.copyBufferToBuffer(e,0,n,0,e.size),t.device.queue.submit([r.finish()]),await n.mapAsync(1);let i=new Uint32Array(n.getMappedRange().slice(0));n.unmap(),n.destroy();let a=2166136261;for(let e of i)for(let t=0;t<4;t++)a^=e>>>8*t&255,a=Math.imul(a,16777619)>>>0;return{bytes:e.size,hash:a.toString(16)}};if(!e)return null;try{return{step:e.step,particleCount:e.particleCount,state:await n(e.state.deref()),thermo:await n(e.thermo?.deref())}}catch(t){return{step:e.step,error:String(t?.message||t)}}},c.readFrames??=async()=>{let e=c.family;if(!e||e.destroyed)return null;let t=e.device.createBuffer({size:e.frameBuffer.size,usage:9}),n=e.device.createCommandEncoder();n.copyBufferToBuffer(e.frameBuffer,0,t,0,e.frameBuffer.size),e.device.queue.submit([n.finish()]),await t.mapAsync(1);let r=Array.from(new Float32Array(t.getMappedRange().slice(0)));t.unmap(),t.destroy();let i=e.device.createBuffer({size:e.memberBuffer.size,usage:9}),a=e.device.createCommandEncoder();a.copyBufferToBuffer(e.memberBuffer,0,i,0,e.memberBuffer.size),e.device.queue.submit([a.finish()]),await i.mapAsync(1);let o=new Float32Array(i.getMappedRange().slice(0));i.unmap(),i.destroy();let s=0,l=0;for(let t=0;t<e.memberCount;t++)o[t*8+3]>0&&(s++,l+=o[t*8+3]);return{steps:e.steps,frames:r,alive:s,aliveMass:l,memberCount:e.memberCount,thermal:e.thermal?{solidK:e.thermal.solidConductivityWPerMK,liquidK:e.thermal.liquidConductivityWPerMK,walls:e.thermal.wallTemperaturesK}:null,releaseEnabled:e.lastReleaseEnabled??null,couplingEnabled:e.lastCouplingEnabled??null,contactEnabled:e.lastContactEnabled??null,fluidThermalRows:e.fluidThermalRows.length}},c.family=e,c.canonicalSsFluidDirectoryActive=y,globalThis.__ulgA5SolidStatus=Object.freeze({active:!0,rigidBodyCount:e.bodyCount,memberCount:e.memberCount,steps:e.steps,canonicalSsFluidDirectoryActive:y,sol4DeformableSurfaceCount:globalThis.__ulgA5SolidStatus?.sol4DeformableSurfaceCount??0,sol4Steps:globalThis.__ulgA5SolidStatus?.sol4Steps??0,sol5FractureActive:!!e.fractureStage,sol6MultilevelActive:!!e.multilevelStage,sol6MultilevelProxiesActive:h,sol6MacroCount:e.multilevelCatalog?.macroCount??0}),!0}const wn=new WeakMap;function Tn(e,t){if(t?.schema!==`peercompute.ulg.schroeder-deformable-solid-surface.v1`||!Array.isArray(t.surfaces)||!t.surfaces.length)throw TypeError(`Deformable solid surfaces require the schroeder-deformable-solid-surface declaration`);let n=t.surfaces.map(t=>({bodyId:t.bodyId,domainId:Number.isFinite(Number(t.domainId))?Number(t.domainId):null,material:t.material,particleRowOffset:Math.max(0,Math.trunc(Number(t.particleRowOffset)||0)),stage:fn({device:e,mesh:t.mesh,particleRowOffset:t.particleRowOffset??0})})),r={schema:un,device:e,entries:n,steps:0,destroyed:!1,destroy(){if(!r.destroyed){r.destroyed=!0,globalThis.__ulgSolidDeformableLane?.family===r&&(globalThis.__ulgSolidDeformableLane.family=null);for(let e of n)e.stage.destroy()}}};return r}function En(e,t){if(!e||!t)return null;let n=wn.get(e);return n&&!n.destroyed?n:(wn.set(e,t),gn?.register(e,t.destroy),t)}function Dn(e){let t=e?.identityBuffer?wn.get(e.identityBuffer):null;return t&&!t.destroyed?t:null}function On(e,t,n){let r=Dn(e);return r||!t||!e?.identityBuffer||!n?r:En(e.identityBuffer,Tn(n,t))}function kn(e,{device:t,stateBuffer:n,mechanicsBuffer:r,encoder:i=null}={}){if(!e||e.destroyed||!n||!r)return!1;if(t!==e.device)throw TypeError(`The deformable solid surface lane must run on its family device`);let a=i??t.createCommandEncoder({label:`ulg-sol4-deformable-surface-lane`}),o=a.beginComputePass({label:`ulg-sol4-deformable-surface-advect`});for(let t of e.entries)t.stage.encode(a,{stateBuffer:n,mechanicsBuffer:r,pass:o});o.end(),i||t.queue.submit([a.finish()]),e.steps+=1;let s=globalThis.__ulgSolidDeformableLane??={steps:0,surfaces:0,family:null};return s.steps+=1,s.surfaces=e.entries.length,s.family=e,globalThis.__ulgA5SolidStatus=Object.freeze({...globalThis.__ulgA5SolidStatus??{},active:!0,sol4DeformableSurfaceCount:e.entries.length,sol4Steps:e.steps}),!0}const An=t.length,jn=r.length,Mn=l.length,Nn=a.length,Pn=`peercompute.ulg.algorithm-material-particle-initialization-rows.v0`,Fn=`peercompute.ulg.algorithm-material-particle-initialization-row.v0`,In=`peercompute.ulg.algorithm-material-mls-mpm-mechanics-rows.v0`,Ln=`peercompute.ulg.algorithm-material-mls-mpm-mechanics-row.v0`,Rn=`peercompute.ulg.algorithm-material-contact-rows.v0`,zn=`peercompute.ulg.algorithm-material-contact-row.v0`;function W(e,t=0){let n=Number(e);if(Number.isFinite(n))return n;let r=Number(t);return Number.isFinite(r)?r:0}function Bn(e,t){let n=W(e,0),r=W(t,0);return!(n>0)||!(r>0)?0:n*Math.cbrt(3*r/(4*Math.PI))}function Vn(e,t){return e?.roles?.[t]||null}function Hn(e,t){return e?.roles?.[t]||null}function Un({initialParticleSpacing:e=null,dropMaterial:t=null,baseMaterial:n=null,dropTemperatureK:r=null,baseTemperatureK:i=null}={}){let a=e||{},o=a.materialPropertyBankWarmInputs||null,s=a.materialPropertyCrystalStructureWarmInputs||null,c=[{role:`drop`,requestedMaterial:t,temperatureK:r},{role:`base`,requestedMaterial:n,temperatureK:i}],l=[];for(let e of c){let t=a[e.role];if(!t)continue;let n=Vn(o,e.role),r=Hn(s,e.role),i=r?.unitCell||{},c=W(i.packingFraction,0),u=Bn(t.spacingM,c);l.push({schema:Fn,status:`algorithm-derived-particle-initialization-row-ready`,role:e.role,requestedMaterial:e.requestedMaterial,material:n?.material??e.requestedMaterial??null,materialId:W(n?.atomicNumber,0),temperatureK:W(n?.temperatureK,e.temperatureK),pressurePa:W(n?.pressurePa??t.pressurePa,0),densityKgPerM3:W(t.densityKgPerM3,0),particlesPerEdge:W(t.particlesPerEdge,0),spacingM:W(t.spacingM,0),restVolumeM3:W(t.restVolumeM3,0),mechanicsRestVolumeM3:W(t.mechanicsRestVolumeM3,t.continuumCellVolumeM3),volumeEquivalentParticleRadiusM:W(t.volumeEquivalentParticleRadiusM,0),pressureAdjustedParticleRadiusM:W(t.pressureAdjustedParticleRadiusM,0),targetSmoothingLengthM:W(t.targetSmoothingLengthM,0),globalSmoothingLengthM:W(t.globalSmoothingLengthM,0),targetNeighborCount:W(t.targetNeighborCount??a.targetNeighborCount,0),estimatedNeighborCount:W(t.estimatedNeighborCount,0),crystalStructureKey:r?.structureKey??null,crystalStructureStatus:r?.status??null,crystalPackingFraction:c,crystalCoordinationNumber:W(i.coordinationNumber,0),crystalAtomsPerConventionalCell:W(i.atomsPerConventionalCell,0),crystalPackingParticleRadiusM:u,particleRadiusPolicy:r?`global-particle-volume-authoritative-crystal-packing-diagnostic`:`global-particle-volume-authoritative`,appliedParticleRadiusM:W(t.volumeEquivalentParticleRadiusM,0),strictSourceOfTruth:!1,provenance:{source:`algorithm-derived-material-row`,materialBankGeneratorFingerprint:o?.generatorFingerprint??null,crystalBankGeneratorFingerprint:s?.generatorFingerprint??null,materialWarmInputStatus:n?.status??null,crystalWarmInputStatus:r?.status??null}})}return{schema:Pn,status:l.length>0?`algorithm-derived-particle-initialization-rows-ready`:`algorithm-derived-particle-initialization-rows-empty`,sourceSchema:a.schema??null,rowCount:l.length,rows:l,strictSourceOfTruth:!1,derivationAuthority:`fundamental-closures-with-versioned-warm-inputs`,cacheKeyParts:{sourceSchema:a.schema??null,targetNeighborCount:W(a.targetNeighborCount,0),materialBankGeneratorFingerprint:o?.generatorFingerprint??null,crystalBankGeneratorFingerprint:s?.generatorFingerprint??null,roles:l.map(e=>({role:e.role,material:e.material,temperatureK:e.temperatureK,pressurePa:e.pressurePa,crystalStructureKey:e.crystalStructureKey}))}}}function Wn(e,t=null){let n=Array.isArray(e)?e:Array.isArray(e?.bodies)?e.bodies:Array.isArray(t?.bodies)?t.bodies:[],r=new Set,i=new Set;return n.map((e,t)=>{let n=String(e?.id??e?.bodyId??``).trim();if(!n)throw TypeError(`initial body at index ${t} has no stable id`);if(r.has(n))throw Error(`initial body id '${n}' is duplicated`);r.add(n);let a=Math.round(W(e?.domainId,0));if(!(a>0))throw RangeError(`initial body '${n}' has no positive domain id`);if(i.has(a))throw Error(`initial body domain id '${a}' is duplicated`);return i.add(a),{...e,id:n,domainId:a,bodyOrder:t}})}function Gn(e,t){if(e instanceof Map)return e;let n=e??t?.byBodyId??t?.bodies??null;return n instanceof Map?n:Array.isArray(n)?new Map(n.map(e=>[String(e?.bodyId??e?.id??``).trim(),e])):n&&typeof n==`object`?new Map(Object.entries(n)):new Map}function Kn(e,t){let n=e?.byBodyId;if(n instanceof Map&&n.has(t.id))return n.get(t.id);if(n&&typeof n==`object`&&n[t.id])return n[t.id];if(Array.isArray(e?.bodies)){let n=e.bodies.find(e=>String(e?.bodyId??e?.id??``).trim()===t.id);if(n)return n.warmInput??n}let r=e?.roles;return r&&typeof r==`object`?r[t.id]??r[`body:${t.id}`]??(t.legacyRole?r[t.legacyRole]:null)??null:null}function qn(e,t,n){return n?.materialPropertyBankWarmInput??Kn(e,t)??null}function Jn(e,t,n){return n?.materialPropertyCrystalStructureWarmInput??Kn(e,t)??null}function Yn(e){return e.legacyRole||e.id}function Xn({initialBodies:e=null,bodyPlans:t=null,initialParticleSpacing:n=null}={}){let r=n||{},i=Wn(e,r),a=Gn(t,r),o=r.materialPropertyBankWarmInputs||null,s=r.materialPropertyCrystalStructureWarmInputs||null,c=i.map(e=>{let t=a.get(e.id);if(!t)throw Error(`initial body '${e.id}' has no particle plan`);let n=String(t.bodyId??t.id??e.id).trim();if(n!==e.id)throw Error(`particle plan '${n}' does not match initial body '${e.id}'`);let i=qn(o,e,t),c=Jn(s,e,t),l=c?.unitCell||{},u=W(l.packingFraction,0),d=W(t.representativeCellPitchM??t.spacingM,0),f=Array.isArray(t.particlesPerEdge)?t.particlesPerEdge.map(e=>Math.max(0,Math.round(W(e,0)))):[],p=Array.isArray(t.spacingByAxisM)?t.spacingByAxisM.map(e=>W(e,0)):[],m=W(t.volumeEquivalentParticleRadiusM??t.visualParticleRadiusM,0),h=W(t.targetSmoothingLengthM??r.smoothingLengthM,0);return{schema:Fn,status:`algorithm-derived-particle-initialization-row-ready`,role:Yn(e),bodyId:e.id,domainId:e.domainId,bodyOrder:e.bodyOrder,requestedMaterial:e.material??t.material??null,material:i?.material??t.material??e.material??null,materialId:W(i?.atomicNumber,0),phase:t.phase??null,temperatureK:W(i?.temperatureK,t.temperatureK??e.temperatureK),pressurePa:W(i?.pressurePa,t.pressurePa),densityKgPerM3:W(t.densityKgPerM3,0),particlesPerEdge:f,particlesPerAxis:f,particleCount:W(t.particleCount,f.length===3?f[0]*f[1]*f[2]:0),spacingM:d,spacingByAxisM:p,restVolumeM3:W(t.restVolumeM3??t.visualRestVolumeM3,0),mechanicsRestVolumeM3:W(t.mechanicsRestVolumeM3,t.continuumCellVolumeM3),volumeEquivalentParticleRadiusM:m,pressureAdjustedParticleRadiusM:W(t.pressureAdjustedParticleRadiusM,m),targetSmoothingLengthM:h,globalSmoothingLengthM:W(r.smoothingLengthM,h),targetNeighborCount:W(t.targetNeighborCount??r.targetNeighborCount??i?.targetNeighborCount,0),estimatedNeighborCount:W(t.estimatedNeighborCount,0),crystalStructureKey:c?.structureKey??null,crystalStructureStatus:c?.status??null,crystalPackingFraction:u,crystalCoordinationNumber:W(l.coordinationNumber,0),crystalAtomsPerConventionalCell:W(l.atomsPerConventionalCell,0),crystalPackingParticleRadiusM:Bn(d,u),particleRadiusPolicy:c?`global-particle-volume-authoritative-crystal-packing-diagnostic`:`global-particle-volume-authoritative`,appliedParticleRadiusM:m,strictSourceOfTruth:!1,provenance:{source:`algorithm-derived-initial-body-material-row`,materialBankGeneratorFingerprint:o?.generatorFingerprint??null,crystalBankGeneratorFingerprint:s?.generatorFingerprint??null,materialWarmInputStatus:i?.status??null,crystalWarmInputStatus:c?.status??null}}});return{schema:Pn,status:c.length>0?`algorithm-derived-particle-initialization-rows-ready`:`algorithm-derived-particle-initialization-rows-empty`,sourceSchema:r.schema??null,rowCount:c.length,rows:c,identityMode:`initial-bodies`,strictSourceOfTruth:!1,derivationAuthority:`fundamental-closures-with-versioned-warm-inputs`,cacheKeyParts:{sourceSchema:r.schema??null,targetNeighborCount:W(r.targetNeighborCount,0),materialBankGeneratorFingerprint:o?.generatorFingerprint??null,crystalBankGeneratorFingerprint:s?.generatorFingerprint??null,bodies:c.map(e=>({bodyId:e.bodyId,domainId:e.domainId,bodyOrder:e.bodyOrder,role:e.role,material:e.material,temperatureK:e.temperatureK,pressurePa:e.pressurePa,particlesPerAxis:[...e.particlesPerAxis],spacingByAxisM:[...e.spacingByAxisM],crystalStructureKey:e.crystalStructureKey}))}}}function Zn(e){let t=new Map;for(let n of e?.rows||[])n?.role&&t.set(n.role,n);return t}function Qn(e){let t=new Map;for(let n of e?.rows||[])n?.bodyId!=null&&t.set(String(n.bodyId),n);return t}function $n({role:e,material:t,phase:n,initializationRow:r}){return{role:e,material:t,phase:n,initializationRow:r,particleCount:0,solidParticleCount:0,restVolumeM3Sum:0,effectiveBulkModulusPaSum:0,shearModulusPaSum:0,lameLambdaPaSum:0,soundSpeedMPerSSum:0,dynamicViscosityPaSSum:0,surfaceTensionNPerMSum:0,maxHydrostaticPressurePa:0}}function er({role:e,bodyId:t,domainId:n,bodyOrder:r,material:i,phase:a,initializationRow:o}){return{...$n({role:e,material:i,phase:a,initializationRow:o}),bodyId:t,domainId:n,bodyOrder:r}}function tr(e,{particle:t,meta:n,mechanics:r,offset:i}){e.particleCount+=1,e.solidParticleCount+=+(W(r?.[i+20],+!!n.solid)>.5),e.restVolumeM3Sum+=W(r?.[i+19],0),e.effectiveBulkModulusPaSum+=W(r?.[i+22],n.effectiveBulkModulusPa),e.shearModulusPaSum+=W(r?.[i+23],n.shearModulusPa),e.lameLambdaPaSum+=W(r?.[i+24],n.lameLambdaPa),e.soundSpeedMPerSSum+=W(r?.[i+25],n.soundSpeedMPerS),e.dynamicViscosityPaSSum+=W(r?.[i+29],n.dynamicViscosityPaS),e.surfaceTensionNPerMSum+=W(r?.[i+30],n.surfaceTensionNPerM),e.maxHydrostaticPressurePa=Math.max(e.maxHydrostaticPressurePa,W(r?.[i+28],n.hydrostaticPressurePa))}function nr(e){let t=Math.max(1,e.particleCount),n=e.initializationRow;return{schema:Ln,status:`algorithm-derived-mls-mpm-mechanics-row-ready`,role:e.role,bodyId:e.bodyId,domainId:e.domainId,bodyOrder:e.bodyOrder,material:e.material,phase:e.phase,particleCount:e.particleCount,solidParticleCount:e.solidParticleCount,restVolumeM3Mean:e.restVolumeM3Sum/t,effectiveBulkModulusPaMean:e.effectiveBulkModulusPaSum/t,shearModulusPaMean:e.shearModulusPaSum/t,lameLambdaPaMean:e.lameLambdaPaSum/t,soundSpeedMPerSMean:e.soundSpeedMPerSSum/t,dynamicViscosityPaSMean:e.dynamicViscosityPaSSum/t,surfaceTensionNPerMMean:e.surfaceTensionNPerMSum/t,maxHydrostaticPressurePa:e.maxHydrostaticPressurePa,crystalStructureKey:n?.crystalStructureKey??null,crystalPackingFraction:W(n?.crystalPackingFraction,0),initializationSpacingM:W(n?.spacingM,0),initializationSpacingByAxisM:Array.isArray(n?.spacingByAxisM)?[...n.spacingByAxisM]:[],initializationAppliedParticleRadiusM:W(n?.appliedParticleRadiusM,0),initializationTargetSmoothingLengthM:W(n?.targetSmoothingLengthM,0),particleInitializationRowStatus:n?.status??null,particleRadiusPolicy:n?.particleRadiusPolicy??null,strictSourceOfTruth:!1,provenance:{source:`algorithm-derived-initial-body-mls-mpm-mechanics-row`,particleInitializationRowSchema:n?.schema??null}}}function rr({particles:e=[],metadata:t=[],mechanics:n=null,mechanicsStrideFloats:r=32,particleInitializationRows:i=null}={}){let a=Qn(i),o=new Map,s=Array.isArray(e)?e.length:0;for(let i=0;i<s;i+=1){let s=e[i]||{},c=t[i]||{};if(s.spareProductSlot===!0||c.spareProductSlot===!0||s.spareSplitSlot===!0||c.spareSplitSlot===!0||s.phaseCompanionSlot===!0||c.phaseCompanionSlot===!0)continue;let l=s.initialBodyId??c.initialBodyId??null,u=l==null?null:String(l),d=u==null?null:a.get(u)||null,f=Math.max(0,Math.round(W(s.initialBodyDomainId??s.renderDomainId??c.initialBodyDomainId??c.renderDomainId??d?.domainId,0)));if(d&&f>0&&f!==d.domainId)throw Error(`initial body '${u}' maps to domain ${f}, expected ${d.domainId}`);let p=d?.role??u??s.role??c.role??`unassigned`,m=c.material||s.material||`unknown`,h=c.phase||s.phase||`unknown`,g=`${u==null?`unassigned:${p}`:`body:${u}`}|${m}|${h}`,_=o.get(g);if(!_)_=er({role:p,bodyId:u,domainId:d?.domainId??f,bodyOrder:d?.bodyOrder??2**53-1,material:m,phase:h,initializationRow:d}),o.set(g,_);else if(u!=null&&f>0&&_.domainId!==f)throw Error(`initial body '${u}' maps to multiple domain ids`);tr(_,{particle:s,meta:c,mechanics:n,offset:i*r})}let c=[...o.values()].sort((e,t)=>e.bodyOrder-t.bodyOrder||String(e.bodyId??e.role).localeCompare(String(t.bodyId??t.role))||String(e.material).localeCompare(String(t.material))||String(e.phase).localeCompare(String(t.phase))).map(nr);return{schema:In,status:c.length>0?`algorithm-derived-mls-mpm-mechanics-rows-ready`:`algorithm-derived-mls-mpm-mechanics-rows-empty`,rowCount:c.length,rows:c,particleCount:s,identityMode:`initial-bodies`,strictSourceOfTruth:!1,derivationAuthority:`packed-mls-mpm-mechanics-buffer-with-particle-initialization-rows`}}function ir({particles:e=[],metadata:t=[],mechanics:n=null,mechanicsStrideFloats:r=32,particleInitializationRows:i=null}={}){if(i?.identityMode===`initial-bodies`||(i?.rows||[]).some(e=>e?.bodyId!=null))return rr({particles:e,metadata:t,mechanics:n,mechanicsStrideFloats:r,particleInitializationRows:i});let a=Zn(i),o=new Map,s=Array.isArray(e)?e.length:0;for(let i=0;i<s;i+=1){let s=e[i]||{},c=t[i]||{};if(s.spareProductSlot===!0||c.spareProductSlot===!0||s.spareSplitSlot===!0||c.spareSplitSlot===!0||s.phaseCompanionSlot===!0||c.phaseCompanionSlot===!0)continue;let l=s.role||c.role||(s.material===`h2o`?`base`:`drop`),u=c.material||s.material||`unknown`,d=c.phase||s.phase||`unknown`,f=`${l}|${u}|${d}`,p=o.get(f);p||(p=$n({role:l,material:u,phase:d,initializationRow:a.get(l)||null}),o.set(f,p));let m=i*r;p.particleCount+=1,p.solidParticleCount+=+(W(n?.[m+20],+!!c.solid)>.5),p.restVolumeM3Sum+=W(n?.[m+19],0),p.effectiveBulkModulusPaSum+=W(n?.[m+22],c.effectiveBulkModulusPa),p.shearModulusPaSum+=W(n?.[m+23],c.shearModulusPa),p.lameLambdaPaSum+=W(n?.[m+24],c.lameLambdaPa),p.soundSpeedMPerSSum+=W(n?.[m+25],c.soundSpeedMPerS),p.dynamicViscosityPaSSum+=W(n?.[m+29],c.dynamicViscosityPaS),p.surfaceTensionNPerMSum+=W(n?.[m+30],c.surfaceTensionNPerM),p.maxHydrostaticPressurePa=Math.max(p.maxHydrostaticPressurePa,W(n?.[m+28],c.hydrostaticPressurePa))}let c=[...o.values()].sort((e,t)=>String(e.role).localeCompare(String(t.role))||String(e.material).localeCompare(String(t.material))).map(e=>{let t=Math.max(1,e.particleCount),n=e.initializationRow;return{schema:Ln,status:`algorithm-derived-mls-mpm-mechanics-row-ready`,role:e.role,material:e.material,phase:e.phase,particleCount:e.particleCount,solidParticleCount:e.solidParticleCount,restVolumeM3Mean:e.restVolumeM3Sum/t,effectiveBulkModulusPaMean:e.effectiveBulkModulusPaSum/t,shearModulusPaMean:e.shearModulusPaSum/t,lameLambdaPaMean:e.lameLambdaPaSum/t,soundSpeedMPerSMean:e.soundSpeedMPerSSum/t,dynamicViscosityPaSMean:e.dynamicViscosityPaSSum/t,surfaceTensionNPerMMean:e.surfaceTensionNPerMSum/t,maxHydrostaticPressurePa:e.maxHydrostaticPressurePa,crystalStructureKey:n?.crystalStructureKey??null,crystalPackingFraction:W(n?.crystalPackingFraction,0),initializationSpacingM:W(n?.spacingM,0),initializationAppliedParticleRadiusM:W(n?.appliedParticleRadiusM,0),initializationTargetSmoothingLengthM:W(n?.targetSmoothingLengthM,0),particleInitializationRowStatus:n?.status??null,particleRadiusPolicy:n?.particleRadiusPolicy??null,strictSourceOfTruth:!1,provenance:{source:`algorithm-derived-mls-mpm-mechanics-row`,particleInitializationRowSchema:n?.schema??null}}});return{schema:In,status:c.length>0?`algorithm-derived-mls-mpm-mechanics-rows-ready`:`algorithm-derived-mls-mpm-mechanics-rows-empty`,rowCount:c.length,rows:c,particleCount:s,strictSourceOfTruth:!1,derivationAuthority:`packed-mls-mpm-mechanics-buffer-with-particle-initialization-rows`}}function ar(e){let t=e.map(e=>W(e,0)).filter(e=>e>0);return t.length>0?Math.min(...t):0}function or(e){let t=e.filter(e=>e.role===`drop`),n=e.filter(e=>e.role===`base`),r=[];for(let e of t)for(let t of n)r.push([e,t]);return r}function sr(e){let t=new Map;for(let n of e){if(n?.bodyId==null)continue;let e=String(n.bodyId),r=t.get(e);if(!r)r={bodyId:e,domainId:Math.max(0,Math.round(W(n.domainId,0))),bodyOrder:W(n.bodyOrder,2**53-1),rows:[]},t.set(e,r);else if(W(n.domainId,r.domainId)>0&&r.domainId!==Math.round(W(n.domainId,0)))throw Error(`initial body '${e}' has inconsistent mechanics-row domain ids`);r.rows.push(n)}return[...t.values()].sort((e,t)=>e.bodyOrder-t.bodyOrder||e.bodyId.localeCompare(t.bodyId))}function cr({mlsMpmMechanicsRows:e=null}={}){let t=sr(Array.isArray(e?.rows)?e.rows:[]),n=[];for(let r=0;r<t.length;r+=1){let i=t[r];for(let a=r+1;a<t.length;a+=1){let r=t[a];for(let t of i.rows)for(let a of r.rows){let o=W(t.effectiveBulkModulusPaMean,0)+4/3*W(t.shearModulusPaMean,0),s=W(a.effectiveBulkModulusPaMean,0)+4/3*W(a.shearModulusPaMean,0),c=Math.max(W(t.initializationTargetSmoothingLengthM,0),W(a.initializationTargetSmoothingLengthM,0),W(t.initializationAppliedParticleRadiusM,0)+W(a.initializationAppliedParticleRadiusM,0));n.push({schema:zn,status:`algorithm-derived-contact-row-ready`,pairKey:`${i.bodyId}:${t.material}:${t.phase}|${r.bodyId}:${a.material}:${a.phase}`,roles:[t.role,a.role],bodyIds:[i.bodyId,r.bodyId],domainIds:[i.domainId,r.domainId],bodyOrders:[i.bodyOrder,r.bodyOrder],materials:[t.material,a.material],phases:[t.phase,a.phase],normalStiffnessPa:ar([o,s]),dampingViscosityPaS:Math.max(W(t.dynamicViscosityPaSMean,0),W(a.dynamicViscosityPaSMean,0)),supportRadiusM:c,softerMaterial:o>0&&s>0&&o<=s?t.material:a.material,softerBodyId:o>0&&s>0&&o<=s?i.bodyId:r.bodyId,crystalStructureKeys:[t.crystalStructureKey,a.crystalStructureKey],impulsePolicy:`bounded-by-softer-constituent-and-initial-support-radius`,strictSourceOfTruth:!1,forceMutationAuthority:`not-authoritative-contact-policy-row`,provenance:{source:`algorithm-derived-initial-body-contact-row`,mechanicsRowsSchema:e?.schema??null}})}}}return{schema:Rn,status:n.length>0?`algorithm-derived-contact-rows-ready`:`algorithm-derived-contact-rows-empty`,rowCount:n.length,rows:n,bodyCount:t.length,bodyPairCount:t.length*(t.length-1)/2,identityMode:`initial-bodies`,strictSourceOfTruth:!1,derivationAuthority:`mls-mpm-mechanics-rows-contact-policy-view`}}function lr({mlsMpmMechanicsRows:e=null}={}){let t=Array.isArray(e?.rows)?e.rows:[];if(e?.identityMode===`initial-bodies`||t.some(e=>e?.bodyId!=null))return cr({mlsMpmMechanicsRows:e});let n=or(t).map(([t,n])=>{let r=W(t.effectiveBulkModulusPaMean,0)+4/3*W(t.shearModulusPaMean,0),i=W(n.effectiveBulkModulusPaMean,0)+4/3*W(n.shearModulusPaMean,0),a=Math.max(W(t.initializationTargetSmoothingLengthM,0),W(n.initializationTargetSmoothingLengthM,0),W(t.initializationAppliedParticleRadiusM,0)+W(n.initializationAppliedParticleRadiusM,0));return{schema:zn,status:`algorithm-derived-contact-row-ready`,pairKey:`${t.role}:${t.material}|${n.role}:${n.material}`,roles:[t.role,n.role],materials:[t.material,n.material],phases:[t.phase,n.phase],normalStiffnessPa:ar([r,i]),dampingViscosityPaS:Math.max(W(t.dynamicViscosityPaSMean,0),W(n.dynamicViscosityPaSMean,0)),supportRadiusM:a,softerMaterial:r>0&&i>0&&r<=i?t.material:n.material,crystalStructureKeys:[t.crystalStructureKey,n.crystalStructureKey],impulsePolicy:`bounded-by-softer-constituent-and-initial-support-radius`,strictSourceOfTruth:!1,forceMutationAuthority:`not-authoritative-contact-policy-row`,provenance:{source:`algorithm-derived-contact-row`,mechanicsRowsSchema:e?.schema??null}}});return{schema:Rn,status:n.length>0?`algorithm-derived-contact-rows-ready`:`algorithm-derived-contact-rows-empty`,rowCount:n.length,rows:n,strictSourceOfTruth:!1,derivationAuthority:`mls-mpm-mechanics-rows-contact-policy-view`}}function ur({particleInitializationRows:e=null,mlsMpmMechanicsRows:t=null,contactRows:n=null}={}){let r=Array.isArray(t?.rows)?t.rows:[],i=new Map,a=new Map;for(let e of n?.rows||[]){for(let t of e.roles||[])i.set(t,Math.max(W(i.get(t),0),W(e.supportRadiusM,0)));for(let t of e.bodyIds||[])a.set(t,Math.max(W(a.get(t),0),W(e.supportRadiusM,0)))}let o=(e?.rows||[]).map(e=>{let o=e.bodyId==null?r.find(t=>t.role===e.role)||null:r.find(t=>t.bodyId===e.bodyId)||null,s=e.bodyId==null?i.get(e.role):a.get(e.bodyId),c=Math.max(W(e.targetSmoothingLengthM,0),W(o?.initializationTargetSmoothingLengthM,0),W(s,0)),l=c>0?c/2:W(e.spacingM,0);return{schema:`peercompute.ulg.algorithm-material-surface-extraction-row.v0`,status:`algorithm-derived-surface-extraction-row-ready`,role:e.role,...e.bodyId==null?{}:{bodyId:e.bodyId,domainId:e.domainId,bodyOrder:e.bodyOrder},material:e.material,materialId:W(e.materialId,0),phase:o?.phase??null,isovalue:.5,isovaluePolicy:`density-kernel-half-occupancy`,smoothingRadiusM:c,voxelSizeM:l,normalScaleM:c,supportRadiusM:W(s,c),particleRadiusM:W(e.appliedParticleRadiusM,0),crystalStructureKey:e.crystalStructureKey??null,crystalPackingFraction:W(e.crystalPackingFraction,0),drawPolicy:`material-phase-surface-row`,strictSourceOfTruth:!1,rendererAuthority:`not-renderer-authoritative-surface-policy-row`,provenance:{source:`algorithm-derived-surface-extraction-row`,particleInitializationRowSchema:e.schema??null,mechanicsRowsSchema:t?.schema??null,contactRowsSchema:n?.schema??null}}});return{schema:`peercompute.ulg.algorithm-material-surface-extraction-rows.v0`,status:o.length>0?`algorithm-derived-surface-extraction-rows-ready`:`algorithm-derived-surface-extraction-rows-empty`,rowCount:o.length,rows:o,strictSourceOfTruth:!1,derivationAuthority:`particle-initialization-mechanics-contact-surface-policy-view`}}const dr=new WeakMap,fr=new WeakMap,pr=new WeakSet,mr=[`id`,`material`,`materialId`,`phaseId`,`renderDomainId`,`molarMassBits`,`initialPhaseReferenceMatchesMass`,`spareProductSlot`,`spareSplitSlot`,`phaseCompanionSlot`,`phaseCarrierPrimaryIndex`,`phaseCarrierCompanionIndex`,`phaseCarrierLineageIndex`,`phaseCarrierLane`,`phaseCarrierTargetPhaseId`],hr=[`particleCount`,`step`,`time`,`topologyEpoch`,`identityRevision`,`stateStrideBytes`,`thermoStrideBytes`,`identityStrideBytes`,`positionEpoch`,`storageGeneration`,`physicsTick`,`physicsSubstep`,`chartEpoch`,`levelEpoch`,`supportEpoch`,`dimension`,`status`];function gr(e){if(!Object.hasOwn(e,`exactMassInitialization`))return null;let t=e.exactMassInitialization;if(!t||t.schema!==`peercompute.ulg.sph-exact-mass-initialization.v1`||Object.keys(t).some(e=>![`schema`,`wordCount`,`quantumExponent`,`reference`,`massWords`,`initialQuantities`,`energyLedger`].includes(e))||!Object.hasOwn(t,`wordCount`)||!Object.hasOwn(t,`quantumExponent`)||Object.hasOwn(t,`initialQuantities`)&&typeof t.initialQuantities!=`boolean`||Object.hasOwn(t,`energyLedger`)&&typeof t.energyLedger!=`boolean`||t.energyLedger===!0&&t.initialQuantities===!0||typeof t.reference!=`string`||!t.reference.trim())throw TypeError(`Explicit exact mass cold initialization declaration required`);return{format:b(t),reference:t.reference,initialQuantities:t.initialQuantities??!1,energyLedger:t.energyLedger===!0,...Object.hasOwn(t,`massWords`)?{massWords:t.massWords}:{}}}function _r(e){return new Uint8Array(e.buffer,e.byteOffset,e.byteLength)}function vr(e,t){return!ArrayBuffer.isView(e)||e.byteLength!==t.length?!1:_r(e).every((e,n)=>e===t[n])}function yr(e,t){if(t==null)return null;let n=t.format;if(v(n),t.initialQuantities!==void 0&&typeof t.initialQuantities!=`boolean`)throw TypeError(`Cold initial quantities declaration must be boolean`);if(t.energyLedger!==void 0&&typeof t.energyLedger!=`boolean`)throw TypeError(`Cold energy ledger declaration must be boolean`);if(t.energyLedger===!0&&t.initialQuantities===!0)throw TypeError(`The integer energy ledger carries no rational initial quantities`);if(typeof t.reference!=`string`||!t.reference.trim()||!Array.isArray(e?.particles)||!e.particles.length||(e.step??0)!==0||(e.time??0)!==0||e.cpuStateStale===!0||e.cpuThermoStale===!0||e.cpuIdentityStale===!0)throw TypeError(`Exact particle mass requires explicit cold initial conditions and a reference`);let r=[],i=[],a=t.massWords;if(a!==void 0&&(!Array.isArray(a)||a.length!==e.particles.length*n.wordCount||Array.from(a).some(e=>!Number.isInteger(e)||e<0||e>4294967295)))throw TypeError(`Cold exact mass requires one complete explicit unsigned word array`);let o=a===void 0?null:Uint32Array.from(a);for(let t=0;t<e.particles.length;t++){let a=Object.getOwnPropertyDescriptor(e.particles,String(t)),s=a&&Object.hasOwn(a,`value`)&&a.value&&Object.getOwnPropertyDescriptor(a.value,`massKg`);if(!s||!Object.hasOwn(s,`value`))throw TypeError(`Exact particle mass requires an explicit own-data mass for every row`);let c=x(o?o.slice(t*n.wordCount,(t+1)*n.wordCount):_(s.value,n),n);if(c.error||c.bits!==0&&!(c.bits&2139095040))throw RangeError(`Exact particle mass is outside the normal-f32 carrier projection domain`);let l=new Uint32Array(new Float32Array([s.value]).buffer)[0];if(o&&(typeof s.value!=`number`||!Number.isFinite(s.value)||s.value<0||l!==c.bits))throw TypeError(`Cold mass projection disagrees with its exact word inventory`);r.push(s.value),i.push(c.bits)}let s=Object.freeze({format:n,reference:t.reference.trim(),rowCount:r.length,initialQuantities:t.initialQuantities===!0,energyLedger:t.energyLedger===!0});return dr.set(s,{massesKg:Object.freeze(r),massWords:o,projections:i}),s}function br(e,t){if(t==null)return e;let n=dr.get(t);if(!n||fr.has(e)||e.particleCount!==t.rowCount||!(e.state instanceof Float32Array)||!(e.thermo instanceof Float32Array)||!(e.identity instanceof Uint32Array)||!Array.isArray(e.metadata)||[`state`,`thermo`,`identity`].some(t=>!(e[t].buffer instanceof ArrayBuffer)))throw TypeError(`Exact particle seed requires the original packed initial family`);let r=new Uint32Array(e.state.buffer,e.state.byteOffset,e.state.length);for(let e=0;e<t.rowCount;e++)if(r[e*8+3]!==n.projections[e])throw TypeError(`Initial particle mass projection disagrees with exact inventory`);let i=t.format.wordCount===se.wordCount&&t.format.quantumExponent===se.quantumExponent,a=i?new Uint32Array(t.rowCount*t.format.wordCount):null,o=i?`exact`:`run-format-is-not-the-energy-ledger-format`;for(let n=0;n<t.rowCount&&a;n++){let r=Math.fround(e.state[n*8+3]*e.state[n*8+7]);try{a.set(ae(r,t.format),n*t.format.wordCount)}catch{a=null,o=`row-${n}-not-exact-in-run-format`}}Object.defineProperty(e,"exactMass",{value:t,enumerable:!0});let s=[`state`,`thermo`,`identity`].map(t=>(pr.add(e[t]),pr.add(e[t].buffer),[t,e[t],_r(e[t]).slice()]));return fr.set(e,{seed:t,...n,energyWords:a,energyRowsStatus:o,arrays:s,packedSnapshot:{...e,metadata:e.metadata.map(e=>({...e}))},fields:hr.map(t=>[t,e[t]]),rows:e.metadata.map(e=>mr.map(t=>[t,e[t]]))}),e}function xr(e,t){let n=dr.get(e);if(!n)throw TypeError(`Unknown initial exact particle seed`);return n.massesKg[t]}function Sr(e){return!!(e&&(fr.has(e)||`exactMass`in e||[`state`,`thermo`,`identity`].some(t=>pr.has(e[t])||pr.has(e[t]?.buffer))))}function Cr(e){let t=fr.get(e);if(!t){if(Sr(e))throw TypeError(`Exact particle mass seed was copied or lost its private initial binding`);return null}if(e.exactMass!==t.seed||e.cpuStateStale===!0||e.cpuThermoStale===!0||e.cpuIdentityStale===!0||t.fields.some(([t,n])=>e[t]!==n)||t.arrays.some(([t,n,r])=>e[t]!==n||!vr(n,r))||e.metadata?.length!==t.rows.length||t.rows.some((t,n)=>t.some(([t,r])=>e.metadata[n]?.[t]!==r)))throw TypeError(`Exact particle mass initial family changed or became a stale CPU mirror`);let n={...t.packedSnapshot};n.metadata=t.packedSnapshot.metadata.map(e=>({...e}));for(let[e,,r]of t.arrays)n[e]=e===`identity`?new Uint32Array(r.slice().buffer):new Float32Array(r.slice().buffer);return Object.freeze({...t.seed,massesKg:t.massesKg,massWords:t.massWords?.slice()??null,energyWords:t.energyWords?.slice()??null,energyRowsStatus:t.energyRowsStatus,packed:Object.freeze(n)})}function wr(e){let t=Cr(e);return t?{schema:`peercompute.ulg.sph-exact-mass-cold-input.v1`,wordCount:t.format.wordCount,quantumExponent:t.format.quantumExponent,reference:t.reference,initialQuantities:t.initialQuantities,energyLedger:t.energyLedger,massesKg:[...t.massesKg],massWords:t.massWords?Array.from(t.massWords):null,fields:Object.fromEntries(hr.map(t=>[t,e[t]])),rows:e.metadata.map(e=>Object.fromEntries(mr.map(t=>[t,e[t]]))),arrays:Object.fromEntries([`state`,`thermo`,`identity`].map(t=>[t,_r(e[t]).slice()]))}:null}const Tr=e=>new Uint32Array(e.buffer,e.byteOffset,e.length);function Er(e,t=0){if(e===0n)return{n:e,e:0};for(;(e&1n)==0n;)e>>=1n,t++;return{n:e,e:t}}function Dr(e){let t=e>>>23&255;if(t===255)throw RangeError(`Nonfinite initial particle quantity`);let n=BigInt(e&8388607|(t?8388608:0));return Er(e>>>31?-n:n,t?t-150:-149)}const Or=(e,t)=>Er(e.n*t.n,e.e+t.e);function kr(e,t){let n=Math.min(e.e,t.e);return Er((e.n<<BigInt(e.e-n))+(t.n<<BigInt(t.e-n)),n)}function Ar(e,t,n,r){if(!Number.isInteger(r.e)||r.e<-2147483648||r.e>2147483647)throw RangeError(`Initial particle quantity exponent overflow`);let i=r.n<0n?-r.n:r.n;e[t]=Number(r.n<0n),e[t+2]=r.e>>>0,e[t+4+n.wordCount]=1;for(let r=0;r<n.wordCount;r++,i>>=32n)e[t+4+r]=Number(i&4294967295n);if(i)throw RangeError(`Initial particle quantity capacity exceeded`)}function jr(e,t){let{format:n,packed:r,massesKg:i,massWords:a}=e,o=r.particleCount;if(!(t instanceof Float32Array)||t.length!==o*32)throw TypeError(`Complete original cold mechanics rows required`);let s=Tr(r.state),c=Tr(t),l=Array.from({length:o},(e,t)=>a?a.slice(t*n.wordCount,(t+1)*n.wordCount):_(i[t],n));for(let e=0;e<o;e++){if(!l[e].some(Boolean))continue;let n=r.metadata[e],i=e*32;if(!n?.initialPhaseReferenceMatchesMass||!(n.molarMassBits>=8388608&&n.molarMassBits<2139095040)||!(c[i+19]>0&&c[i+19]<2139095040)||!(c[i+18]>0&&c[i+18]<2139095040)||c[i+31]!==s[e*8+3]||!t.subarray(i,i+20).every(Number.isFinite))return null}let u=ge(n,{particleCount:o,eventCapacity:1}),d=Object.freeze({...u,rowCount:o,wordLength:o*u.recordWords}),f=new Uint32Array(d.wordLength);for(let e=0;e<o;e++){let t=e*d.recordWords,i=l[e].some(Boolean);f.set([1,0,r.thermo[e*12],r.thermo[e*12+1],r.metadata[e].molarMassBits??0,1,e,4294967295,4294967295,n.wordCount,d.scalar.wordCount,Number(i)],t),f.set(l[e],t+d.massOffsetWords);let a=Array(7).fill(Er(0n));if(i){let{coefficient:t,exponent:r}=y(l[e],n),i=Er(t,r),o=[4,5,6].map(t=>Dr(s[e*8+t])),u=o.reduce((e,t)=>kr(e,Or(Or(t,t),Er(1n,-1))),Dr(s[e*8+7])),d=Dr(c[e*32+19]);a=[...o.map(e=>Or(i,e)),Or(i,u),d,Or(d,Dr(c[e*32+18])),i]}a.forEach((e,n)=>Ar(f,t+d.scalarOffsetWords+n*d.scalar.recordWords,d.scalar,e))}return Object.freeze({words:f,layout:d,format:n})}const Mr=new Map,Nr=Object.freeze({consumeSphDispersedMediumOpticsProducerAdoptionClaim:`src/runtime/sph/sphDispersedMediumOpticsProducerGpu.js`,resolveSphSpatialGasHistoryVolumeInput:`src/runtime/sph/sphSpatialGasLedgerEosGpu.js`,resolveSphSpatialGasChainPressureInput:`src/runtime/sph/sphSpatialGasLedgerEosGpu.js`,deriveSphReactionStrictGateStaticBlockerFlags:`src/runtime/sph/sphReactionGpuSummary.js`,validateLocallySubmittedMlsMpmMechanicsFieldP2g:`src/runtime/sph/sphGridGpuKernel.js`,validateLocallySubmittedMlsMpmMechanicsFieldGridUpdate:`src/runtime/sph/sphGridUpdateGpuKernel.js`,claimLocallySubmittedMlsMpmFusedCoarseTerminalG2pOutput:`src/runtime/sph/sphG2pGpuKernel.js`,claimLocallySubmittedMlsMpmFusedG2pOutputForContinuation:`src/runtime/sph/sphG2pGpuKernel.js`,releaseClaimedMlsMpmFusedCoarseTerminalOutputBorrow:`src/runtime/sph/sphG2pGpuKernel.js`,retainClaimedMlsMpmFusedCoarseTerminalOutputBorrow:`src/runtime/sph/sphG2pGpuKernel.js`,retireLocallySubmittedMlsMpmFusedCoarseTerminalG2pOutputAfter:`src/runtime/sph/sphG2pGpuKernel.js`,validateClaimedLocallySubmittedMlsMpmFusedCoarseTerminalG2pOutput:`src/runtime/sph/sphG2pGpuKernel.js`,validateLocallySubmittedMlsMpmFusedG2p:`src/runtime/sph/sphG2pGpuKernel.js`,validateMlsMpmFusedExactMassPrivateAdvance:`src/runtime/sph/sphG2pGpuKernel.js`,validateLocallyOwnedSchroederCrossLevelRefluxLedgerGpu:`src/runtime/sph/schroederSpatialParentFieldMechanicsWorkspaceGpu.js`,validateLocallySubmittedSchroederSpatialParentFieldCoarseTerminalGpu:`src/runtime/sph/schroederSpatialParentFieldMechanicsWorkspaceGpu.js`,validateLocallySubmittedSchroederSpatialParentFieldFineCorrectionGpu:`src/runtime/sph/schroederSpatialParentFieldMechanicsWorkspaceGpu.js`,acquireSchroederPrivateParticleExactMassAssociation:`src/runtime/sph/schroederFusedFineSubstepGpu.js`,acquireSchroederPublicParticleExactMassAssociation:`src/runtime/sph/schroederFusedFineSubstepGpu.js`,acquireSchroederSpatialSuccessorExactMassRead:`src/runtime/sph/schroederSpatialSuccessorSourceFamily.js`,acquireSchroederSpatialSuccessorAerosolRead:`src/runtime/sph/schroederSpatialSuccessorSourceFamily.js`,validateSchroederSpatialAerosolPublicationWindow:`src/runtime/sph/schroederSpatialSuccessorSourceFamily.js`,captureSphAerosolSpatialGeneration:`src/runtime/sph/sphAerosolSpatialBinding.js`,assertSphAerosolSpatialContinuation:`src/runtime/sph/sphAerosolSpatialBinding.js`,releaseSphAerosolSpatialTransaction:`src/runtime/sph/sphAerosolSpatialBinding.js`,sphAerosolSourceFamily:`src/runtime/sph/sphAerosolSpatialBinding.js`,sphAerosolCondensateTransitionForUploads:`src/runtime/sph/sphAerosolSpatialBinding.js`,validateMlsMpmPostMechanicsContinuationClaim:`src/runtime/sph/sphMlsMpmPostMechanicsClosure.js`,acquireSphAerosolParcelRead:`src/runtime/sph/sphAerosolParcelGpu.js`,forkSphAerosolParcelRead:`src/runtime/sph/sphAerosolParcelGpu.js`,releaseSphAerosolParcelRead:`src/runtime/sph/sphAerosolParcelGpu.js`,validateSphAerosolParcelRead:`src/runtime/sph/sphAerosolParcelGpu.js`,sphAerosolParcelFamilyMatchesDevice:`src/runtime/sph/sphAerosolParcelGpu.js`,validateSphAerosolCondensateTransition:`src/runtime/sph/sphAerosolParcelGpu.js`});function Pr(e){return typeof Mr.get(e)==`function`}function Fr(e,t){if(typeof e!=`string`||!e||typeof t!=`function`)throw TypeError(`registerSphAuthorityContract requires (string name, function impl)`);Mr.set(e,t)}function Ir(e){for(let[t,n]of Object.entries(e))Fr(t,n)}function G(e,...t){let n=Mr.get(e);if(typeof n!=`function`){let t=Nr[e],n=t?`import producer module "${t}" before invoking "${e}"`:`import its producer module before invoking this contract`;throw TypeError(`SPH authority contract "${e}" is not registered (${n})`)}return n(...t)}function K(e,t,...n){let r=Mr.get(e);return typeof r==`function`?r(...n):t}function Lr(...e){return G(`consumeSphDispersedMediumOpticsProducerAdoptionClaim`,...e)}function Rr(e,...t){return e==null&&!Pr(`resolveSphSpatialGasHistoryVolumeInput`)?null:G(`resolveSphSpatialGasHistoryVolumeInput`,e,...t)}function zr(...e){return G(`resolveSphSpatialGasChainPressureInput`,...e)}function Br(...e){return G(`deriveSphReactionStrictGateStaticBlockerFlags`,...e)}function Vr(...e){return G(`validateLocallySubmittedMlsMpmMechanicsFieldP2g`,...e)}function Hr(...e){return G(`validateLocallySubmittedMlsMpmMechanicsFieldGridUpdate`,...e)}function Ur(...e){return G(`claimLocallySubmittedMlsMpmFusedCoarseTerminalG2pOutput`,...e)}function Wr(...e){return G(`claimLocallySubmittedMlsMpmFusedG2pOutputForContinuation`,...e)}function Gr(...e){return G(`releaseClaimedMlsMpmFusedCoarseTerminalOutputBorrow`,...e)}function Kr(...e){return G(`retainClaimedMlsMpmFusedCoarseTerminalOutputBorrow`,...e)}function qr(...e){return G(`retireLocallySubmittedMlsMpmFusedCoarseTerminalG2pOutputAfter`,...e)}function Jr(...e){return G(`validateClaimedLocallySubmittedMlsMpmFusedCoarseTerminalG2pOutput`,...e)}function Yr(...e){return G(`validateLocallySubmittedMlsMpmFusedG2p`,...e)}function Xr(...e){return G(`validateLocallyOwnedSchroederCrossLevelRefluxLedgerGpu`,...e)}function Zr(...e){return G(`validateLocallySubmittedSchroederSpatialParentFieldCoarseTerminalGpu`,...e)}function Qr(...e){return G(`validateLocallySubmittedSchroederSpatialParentFieldFineCorrectionGpu`,...e)}function $r(...e){return K(`acquireSchroederPrivateParticleExactMassAssociation`,null,...e)}function ei(...e){return K(`acquireSchroederPublicParticleExactMassAssociation`,null,...e)}function ti(...e){return K(`validateMlsMpmFusedExactMassPrivateAdvance`,!1,...e)}function ni(...e){return K(`acquireSchroederSpatialSuccessorExactMassRead`,null,...e)}function ri(...e){return K(`captureSphAerosolSpatialGeneration`,null,...e)}function ii(...e){return K(`assertSphAerosolSpatialContinuation`,void 0,...e)}function ai(...e){return K(`releaseSphAerosolSpatialTransaction`,void 0,...e)}function oi(...e){return K(`sphAerosolSourceFamily`,null,...e)}function si(...e){return K(`sphAerosolCondensateTransitionForUploads`,null,...e)}function ci(...e){return K(`validateMlsMpmPostMechanicsContinuationClaim`,!1,...e)}function li(...e){return G(`acquireSphAerosolParcelRead`,...e)}function ui(...e){return G(`forkSphAerosolParcelRead`,...e)}function di(...e){return G(`releaseSphAerosolParcelRead`,...e)}function fi(...e){return K(`validateSphAerosolParcelRead`,!1,...e)}function pi(...e){return K(`sphAerosolParcelFamilyMatchesDevice`,!1,...e)}function mi(...e){return K(`validateSphAerosolCondensateTransition`,!1,...e)}function hi(...e){return K(`acquireSchroederSpatialSuccessorAerosolRead`,null,...e)}function gi(...e){return K(`validateSchroederSpatialAerosolPublicationWindow`,!1,...e)}const _i={STORAGE:globalThis.GPUBufferUsage?.STORAGE??128},vi=`static-row-prefixes-v0`,yi=`gpu-dynamic-route-catalog-v0`,bi=new WeakMap,q=new WeakMap,xi=new WeakMap,Si=new WeakMap,Ci=new WeakSet;function wi(){return Object.freeze({})}function Ti(e,t){if(e==null)return null;let n=e.particleCount,r=e.topologyEpoch,i=typeof e.identityRevision==`string`?e.identityRevision:``,a=e.identityBuffer??null;if(!Number.isSafeInteger(n)||n<=0||n!==t||!Number.isSafeInteger(r)||r<0||r>4294967295||i.length===0||typeof a!=`object`&&typeof a!=`function`||a===null)throw TypeError(`dispersed-medium particle lineage requires exact count, topology epoch, identity revision, and identity buffer`);return Object.freeze({particleCount:n,topologyEpoch:r,identityRevision:i,identityBuffer:a})}function Ei(e){return e!==null&&(typeof e==`object`||typeof e==`function`)}function Di(e,{particleCount:t,device:n,particleLineage:r}){if(e==null)return null;let i=e.stateBuffer??null,a=e.thermoBuffer??null,o=Ti(e,t);if(!r||o.particleCount!==r.particleCount||o.topologyEpoch!==r.topologyEpoch||o.identityRevision!==r.identityRevision||o.identityBuffer!==r.identityBuffer||!Ei(i)||!Ei(a)||L(i)!==n||L(a)!==n||L(o.identityBuffer)!==n)throw TypeError(`dispersed-medium particle source family requires exact same-device state, thermo, identity, and lineage`);return Object.freeze({particleCount:o.particleCount,topologyEpoch:o.topologyEpoch,identityRevision:o.identityRevision,stateBuffer:i,thermoBuffer:a,identityBuffer:o.identityBuffer,device:n})}function Oi(e,t){return((e?.particleSourceFamilies?.get(t?.stateBuffer))?.get(t?.thermoBuffer))?.get(t?.identityBuffer)??null}function ki(e,t){let n=Oi(e,t);return!!(n&&n.device===t.device&&n.particleCount===t.particleCount&&n.topologyEpoch===t.topologyEpoch&&n.identityRevision===t.identityRevision&&n.stateBuffer===t.stateBuffer&&n.thermoBuffer===t.thermoBuffer&&n.identityBuffer===t.identityBuffer)}function Ai(e,t){return!!(e&&t&&e.device===t.device&&e.particleCount===t.particleCount&&e.topologyEpoch===t.topologyEpoch&&e.identityRevision===t.identityRevision&&e.stateBuffer===t.stateBuffer&&e.thermoBuffer===t.thermoBuffer&&e.identityBuffer===t.identityBuffer)}function ji(e,t){let n=e.particleSourceFamilies.get(t.stateBuffer);n||(n=new WeakMap,e.particleSourceFamilies.set(t.stateBuffer,n));let r=n.get(t.thermoBuffer);if(r||(r=new WeakMap,n.set(t.thermoBuffer,r)),r.get(t.identityBuffer)??null){if(!ki(e,t))throw TypeError(`dispersed-medium particle source family conflicts with an existing exact buffer family`);return Object.freeze({inserted:!1,rollback(){return!0}})}r.set(t.identityBuffer,t);let i=!0;return Object.freeze({inserted:!0,rollback(){return i?(i=!1,r.get(t.identityBuffer)===t&&r.delete(t.identityBuffer),!0):!1}})}function Mi(e,t,{positive:n=!1}={}){let r=Number(e);if(!Number.isSafeInteger(r)||r<+!!n||r>16777215||Math.fround(r)!==r)throw RangeError(`${t} must be a ${n?`positive`:`non-negative`} integer exactly representable as f32`);return r}function Ni(e,t){let n=Math.fround(Number(e));if(!Number.isFinite(n)||n<0)throw RangeError(`${t} must be a finite non-negative f32`);return n}function Pi(e,t){let n=Math.fround(Number(e));if(!Number.isFinite(n))throw RangeError(`${t} must be a finite f32`);return n}function Fi(e,t){let n=e==null?d.ready:Number(e);if(n!==d.ready&&n!==d.blocked)throw RangeError(`${t} must be ready (${d.ready}) or blocked (${d.blocked})`);return n}function Ii(e,t){e.fill(0,t,t+8),e[t+3]=d.blocked}function Li(e,t,n,r){let i=`particles[${r}].dispersedMediumOptics`,a=Fi(n.status,`${i}.status`);if(a===d.blocked)return Ii(e,t),a;let o=Ni(n.scatteringCrossSectionM2,`${i}.scatteringCrossSectionM2`),s=Pi(n.scatteringAsymmetryCrossSectionM2,`${i}.scatteringAsymmetryCrossSectionM2`);if(Math.abs(s)>o)throw RangeError(`${i}.scatteringAsymmetryCrossSectionM2 magnitude must not exceed ${i}.scatteringCrossSectionM2`);return e.set([Mi(n.dispersedMaterialId,`${i}.dispersedMaterialId`),Mi(n.dispersedPhaseId,`${i}.dispersedPhaseId`),Mi(n.opticalStateId,`${i}.opticalStateId`,{positive:!0}),a,Ni(n.dispersedMassKg,`${i}.dispersedMassKg`),o,Ni(n.absorptionCrossSectionM2,`${i}.absorptionCrossSectionM2`),s],t),a}function Ri(e){if(e?.schema!==`peercompute.ulg.sph-dispersed-medium-optics.v0`)throw TypeError(`dispersed-medium upload requires a packed dispersed-medium optics sidecar`);if(!(e.rows instanceof Float32Array))throw TypeError(`dispersed-medium optics rows must be a Float32Array`);if(!Number.isSafeInteger(e.rowCount)||e.rowCount<1)throw RangeError(`dispersed-medium optics rowCount must be positive`);if(e.particleCount!==e.rowCount||e.rowCapacity!==e.rowCount||e.rowStrideFloats!==8||e.rowStrideBytes!==f||e.rows.length!==e.rowCount*8||e.bufferByteLength!==e.rows.byteLength)throw RangeError(`dispersed-medium optics rows must exactly fill the canonical particle-aligned layout`);let t=0,n=0,r=new Set;for(let i=0;i<e.rowCount;i+=1){let a=i*8,o=e.rows[a+3];if(o===d.blocked){for(let t=0;t<8;t+=1)if(t!==3&&e.rows[a+t]!==0)throw RangeError(`dispersed-medium blocked row ${i} must have zero data lanes`);n+=1;continue}if(o!==d.ready)throw RangeError(`dispersed-medium row ${i} has an invalid status`);for(let t of[0,1,2])Mi(e.rows[a+t],`dispersed-medium row ${i} identifier lane ${t}`,{positive:t===2});r.add(e.rows[a+2]);let s=e.rows[a+4],c=e.rows[a+5],l=e.rows[a+6],u=e.rows[a+7];if(Ni(s,`dispersed-medium row ${i} dispersed mass`),Ni(c,`dispersed-medium row ${i} scattering`),Ni(l,`dispersed-medium row ${i} absorption`),Pi(u,`dispersed-medium row ${i} scattering asymmetry`),Math.abs(u)>c)throw RangeError(`dispersed-medium row ${i} scattering asymmetry exceeds scattering`);t+=1}let i=[...r].sort((e,t)=>e-t);if(e.declarationMode===yi){if(e.readyRowCount!==null||e.blockedRowCount!==null||e.initialReadyRowCount!==t||e.initialBlockedRowCount!==n||t+n!==e.rowCount||!Array.isArray(e.initialReadyOpticalStateIds)||e.initialReadyOpticalStateIds.length!==i.length||e.initialReadyOpticalStateIds.some((e,t)=>e!==i[t]))throw RangeError(`dispersed-medium dynamic route catalog initial row metadata is inconsistent`);let r=e.eligibleOpticalStateIds;if(!Array.isArray(r)||r.some((e,t)=>Mi(e,`eligibleOpticalStateIds[${t}]`,{positive:!0})!==e||t>0&&r[t-1]>=e)||i.some(e=>!r.includes(e))||!Array.isArray(e.readyOpticalStateIds)||e.readyOpticalStateIds.length!==r.length||e.readyOpticalStateIds.some((e,t)=>e!==r[t])||e.readyOpticalStateRouteCount!==r.length||e.eligibleOpticalStateRouteCount!==r.length||!Number.isSafeInteger(e.routeCatalogRowCount)||e.routeCatalogRowCount<r.length||typeof e.routeCatalogSignature!=`string`||!e.routeCatalogSignature.startsWith(`f32-bits-v0:`)||e.activeRouteCountAuthority!==`gpu-resident-unobserved-no-host-readback`)throw RangeError(`dispersed-medium dynamic route catalog authority is inconsistent`)}else{if(e.declarationMode!=null&&e.declarationMode!==vi)throw RangeError(`dispersed-medium optics declaration mode is unsupported`);if(e.readyRowCount!==t||e.blockedRowCount!==n||t+n!==e.rowCount)throw RangeError(`dispersed-medium optics row status counts are inconsistent`);if(!Array.isArray(e.readyOpticalStateIds)||e.readyOpticalStateIds.length!==i.length||e.readyOpticalStateIds.some((e,t)=>e!==i[t]))throw RangeError(`dispersed-medium optics ready route identifiers are inconsistent`)}}function zi(e,{allowDynamic:t=!1}={}){if(Ri(e),e.declarationMode===yi&&!t)throw TypeError(`dispersed-medium dynamic route catalogs require an authenticated producer adoption`);let n=Object.freeze({...e,readyOpticalStateIds:Object.freeze([...e.readyOpticalStateIds]),...Array.isArray(e.initialReadyOpticalStateIds)?{initialReadyOpticalStateIds:Object.freeze([...e.initialReadyOpticalStateIds])}:{},...Array.isArray(e.eligibleOpticalStateIds)?{eligibleOpticalStateIds:Object.freeze([...e.eligibleOpticalStateIds])}:{},rowLayout:Object.freeze([...g]),rows:e.rows.slice()});return Ri(n),n}function Bi(e){if(!Array.isArray(e))throw TypeError(`buildSphDispersedMediumGpuBuffers requires a particles array`);if(e.length===0||!e.some(e=>e?.dispersedMediumOptics!=null))return null;let t=new Float32Array(e.length*8),n=0,r=0,i=new Set;for(let a=0;a<e.length;a+=1){let o=e[a]?.dispersedMediumOptics,s=a*8;if(o==null){Ii(t,s),r+=1;continue}if(typeof o!=`object`||Array.isArray(o))throw TypeError(`particles[${a}].dispersedMediumOptics must be an object`);Li(t,s,o,a)===d.ready?(n+=1,i.add(t[s+2])):r+=1}let a=Object.freeze([...i].sort((e,t)=>e-t));return Object.freeze({schema:m,status:`cpu-derived-dispersed-medium-optics-ready`,particleCount:e.length,rowCount:e.length,rowCapacity:e.length,readyRowCount:n,blockedRowCount:r,readyOpticalStateIds:a,readyOpticalStateRouteCount:a.length,rowLayout:g,rowStrideFloats:8,rowStrideBytes:f,bufferByteLength:t.byteLength,rows:t,hostHotLoopReadback:!1})}function Vi(e){return!e||e.destroyed?!1:e.activeBorrowCount>0?e.destroyRequested?!1:(e.destroyRequested=!0,e.upload.destroyPending=!0,!0):Hi(e)}function Hi(e){return!e||e.destroyed?!1:(e.ownsBuffer&&j(e.buffer,{allowPool:!e.deviceLost})&&xi.get(e.buffer)===e&&xi.delete(e.buffer),e.active=!1,e.destroyed=!0,e.destroyRequested=!1,e.upload.destroyPending=!1,e.upload.destroyed=!0,!0)}function J(e,t,{requireParticleLineage:n=!1}={}){return!!(e&&t===e.upload&&t.schema===`peercompute.ulg.sph-dispersed-medium-optics-buffer-set.v0`&&t.status===`webgpu-uploaded`&&t.sourceSchema===`peercompute.ulg.sph-dispersed-medium-optics.v0`&&t.particleCount===e.particleCount&&t.rowCount===e.rowCount&&t.rowCapacity===e.rowCapacity&&t.readyRowCount===e.readyRowCount&&t.blockedRowCount===e.blockedRowCount&&t.readyOpticalStateIds===e.readyOpticalStateIds&&t.readyOpticalStateRouteCount===e.readyOpticalStateRouteCount&&t.declarationMode===e.declarationMode&&t.initialReadyRowCount===e.initialReadyRowCount&&t.initialBlockedRowCount===e.initialBlockedRowCount&&t.initialReadyOpticalStateIds===e.initialReadyOpticalStateIds&&t.eligibleOpticalStateIds===e.eligibleOpticalStateIds&&t.eligibleOpticalStateRouteCount===e.eligibleOpticalStateRouteCount&&t.routeCatalogRowCount===e.routeCatalogRowCount&&t.routeCatalogSignature===e.routeCatalogSignature&&t.activeRouteCountAuthority===e.activeRouteCountAuthority&&t.rowStrideFloats===e.rowStrideFloats&&t.rowStrideBytes===e.rowStrideBytes&&t.bufferByteLength===e.bufferByteLength&&t.buffer===e.buffer&&t.authority===e.authority&&t.ownsBuffer===!0&&t.destroyed!==!0&&(!n||e.particleLineage!=null))}function Ui(e,t=e?.device){return!!(e&&e.active===!0&&e.destroyed!==!0&&e.destroyRequested!==!0&&e.deviceLost!==!0&&e.ownsBuffer===!0&&e.device===t&&q.get(e.upload)===e&&bi.get(e.authority)===e&&xi.get(e.buffer)===e&&L(e.buffer)===t)}function Wi(e,t){if(!e?.particleLineage||t==null)return!1;let n;try{n=Ti(t,e.particleCount)}catch{return!1}return e.particleLineage.particleCount===n.particleCount&&e.particleLineage.topologyEpoch===n.topologyEpoch&&e.particleLineage.identityRevision===n.identityRevision&&e.particleLineage.identityBuffer===n.identityBuffer}function Gi(e,t,{label:n=`ulg-sph-dispersed-medium-optics`,particleLineage:r=null,particleSourceFamily:i=null,particleSourceFamilyRegistrar:a=null}={}){if(t==null)return null;if(!e?.createBuffer)throw TypeError(`uploadSphDispersedMediumGpuBuffers requires a WebGPU-like device`);let o=zi(t),s=null;try{if(s=e.createBuffer({label:n,size:o.bufferByteLength,usage:_i.STORAGE,mappedAtCreation:!0}),typeof s?.getMappedRange!=`function`||typeof s?.unmap!=`function`)throw TypeError(`dispersed-medium upload requires mapped-at-creation buffer initialization`);let t=s.getMappedRange(0,o.bufferByteLength);if(!(t instanceof ArrayBuffer)||t.byteLength<o.bufferByteLength)throw TypeError(`dispersed-medium mapped-at-creation range must cover the exact packed rows`);return new Uint8Array(t,0,o.bufferByteLength).set(new Uint8Array(o.rows.buffer,o.rows.byteOffset,o.rows.byteLength)),s.unmap(),Ki(e,o,s,{particleLineage:r,particleSourceFamily:i,particleSourceFamilyRegistrar:a})}catch(e){try{s?.destroy?.()}catch{}throw e}}function Ki(e,t,n,{particleLineage:r=null,particleSourceFamily:i=null,particleSourceFamilyRegistrar:a=null,producerAdoptionDeclaration:o=null}={}){Ri(t);let s=t.declarationMode??vi;if(s===yi&&(o?.schema!==`peercompute.ulg.sph-dispersed-medium-optics.v0`||o.declarationMode!==yi||o.routeCatalogSignature!==t.routeCatalogSignature||o.routeCatalogRowCount!==t.routeCatalogRowCount||o.eligibleOpticalStateRouteCount!==t.eligibleOpticalStateRouteCount||!Array.isArray(o.eligibleOpticalStateIds)||o.eligibleOpticalStateIds.length!==t.eligibleOpticalStateIds.length||o.eligibleOpticalStateIds.some((e,n)=>e!==t.eligibleOpticalStateIds[n])))throw TypeError(`dispersed-medium dynamic route catalogs require the exact authenticated producer declaration`);if(!Ei(n))throw TypeError(`dispersed-medium buffer registration requires one exact GPU buffer`);if(xi.has(n))throw TypeError(`dispersed-medium buffer registration refuses an already registered allocation`);if(Number(n.size)!==t.bufferByteLength||!Number.isInteger(Number(n.usage))||(Number(n.usage)&_i.STORAGE)===0)throw RangeError(`dispersed-medium buffer registration requires exact byte length and STORAGE usage`);let c=Ti(r,t.particleCount),l=Di(i,{particleCount:t.particleCount,device:e,particleLineage:c});if(l&&!Ei(a))throw TypeError(`dispersed-medium particle source family requires an opaque continuation registrar`);let u=te(n,e);if(L(u)!==e)throw TypeError(`dispersed-medium buffer registration requires an exact same-device allocation`);let d=null,f=null,m=null;try{let n=Object.freeze([...t.initialReadyOpticalStateIds??t.readyOpticalStateIds]),r=Object.freeze([...t.eligibleOpticalStateIds??t.readyOpticalStateIds]),i=t.initialReadyRowCount??t.readyRowCount,g=t.initialBlockedRowCount??t.blockedRowCount,_=t.eligibleOpticalStateRouteCount??r.length,v=t.routeCatalogRowCount??null,y=t.routeCatalogSignature??null,b=t.activeRouteCountAuthority??`exact-static-row-prefix-counts`;return d=Object.freeze({schema:h,status:`sph-dispersed-medium-optics-authority-ready`,deviceId:I(e),particleCount:t.particleCount,rowCount:t.rowCount,rowCapacity:t.rowCapacity,readyRowCount:t.readyRowCount,blockedRowCount:t.blockedRowCount,readyOpticalStateIds:Object.freeze([...t.readyOpticalStateIds]),readyOpticalStateRouteCount:t.readyOpticalStateRouteCount,declarationMode:s,initialReadyRowCount:i,initialBlockedRowCount:g,initialReadyOpticalStateIds:n,eligibleOpticalStateIds:r,eligibleOpticalStateRouteCount:_,routeCatalogRowCount:v,routeCatalogSignature:y,activeRouteCountAuthority:b,rowStrideFloats:t.rowStrideFloats,rowStrideBytes:t.rowStrideBytes,bufferByteLength:t.bufferByteLength}),f={schema:p,status:`webgpu-uploaded`,sourceSchema:t.schema,particleCount:t.particleCount,rowCount:t.rowCount,rowCapacity:t.rowCapacity,readyRowCount:t.readyRowCount,blockedRowCount:t.blockedRowCount,readyOpticalStateIds:d.readyOpticalStateIds,readyOpticalStateRouteCount:d.readyOpticalStateRouteCount,declarationMode:d.declarationMode,initialReadyRowCount:d.initialReadyRowCount,initialBlockedRowCount:d.initialBlockedRowCount,initialReadyOpticalStateIds:d.initialReadyOpticalStateIds,eligibleOpticalStateIds:d.eligibleOpticalStateIds,eligibleOpticalStateRouteCount:d.eligibleOpticalStateRouteCount,routeCatalogRowCount:d.routeCatalogRowCount,routeCatalogSignature:d.routeCatalogSignature,activeRouteCountAuthority:d.activeRouteCountAuthority,rowStrideFloats:t.rowStrideFloats,rowStrideBytes:t.rowStrideBytes,bufferByteLength:t.bufferByteLength,buffer:u,authority:d,ownsBuffer:!0,hostHotLoopReadback:!1},m={authority:d,upload:f,device:e,buffer:u,packed:t,ownsBuffer:!0,particleCount:t.particleCount,rowCount:t.rowCount,rowCapacity:t.rowCapacity,readyRowCount:t.readyRowCount,blockedRowCount:t.blockedRowCount,readyOpticalStateIds:d.readyOpticalStateIds,readyOpticalStateRouteCount:d.readyOpticalStateRouteCount,declarationMode:d.declarationMode,initialReadyRowCount:d.initialReadyRowCount,initialBlockedRowCount:d.initialBlockedRowCount,initialReadyOpticalStateIds:d.initialReadyOpticalStateIds,eligibleOpticalStateIds:d.eligibleOpticalStateIds,eligibleOpticalStateRouteCount:d.eligibleOpticalStateRouteCount,routeCatalogRowCount:d.routeCatalogRowCount,routeCatalogSignature:d.routeCatalogSignature,activeRouteCountAuthority:d.activeRouteCountAuthority,rowStrideFloats:t.rowStrideFloats,rowStrideBytes:t.rowStrideBytes,bufferByteLength:t.bufferByteLength,active:!0,destroyed:!1,destroyRequested:!1,activeBorrowCount:0,particleLineage:c,particleTopologyEpochTransitionGeneration:wi(),particleSourceFamilies:new WeakMap,particleSourceFamilyRegistrar:l?a:null,producerAdoptionDeclaration:o,deviceLost:!1},l&&ji(m,l),bi.set(d,m),q.set(f,m),xi.set(u,m),T(e,m,aa),f}catch(e){throw d&&bi.delete(d),f&&q.delete(f),xi.delete(u),e}}function qi(e,t){let n=q.get(e);return!n||n.upload!==e||n.buffer!==t||n.activeBorrowCount!==0||n.destroyRequested||n.destroyed||n.deviceLost||n.ownsBuffer!==!0||!J(n,e,{requireParticleLineage:!0})||!Ui(n)?!1:(bi.delete(n.authority),q.delete(e),xi.delete(n.buffer),n.active=!1,n.destroyed=!0,n.destroyRequested=!1,n.ownsBuffer=!1,e.ownsBuffer=!1,e.destroyPending=!1,e.destroyed=!0,!0)}function Ji(e,t=null){let n=Object.create(null);return Object.defineProperties(n,{device:{enumerable:!0,get:()=>t?.device},outputBuffer:{enumerable:!0,get:()=>t?.outputBuffer},particleSourceFamily:{enumerable:!0,get:()=>t?.particleSourceFamily??null},adopt:{enumerable:!0,value(e){let n=e.particleSourceFamily,r=Ti(t?.particleLineage,n?.particleCount);if(!r||r.particleCount!==n.particleCount||r.topologyEpoch!==n.topologyEpoch||r.identityRevision!==n.identityRevision||r.identityBuffer!==n.identityBuffer)throw TypeError(`dispersed-medium producer adoption requires the exact post-transfer particle lineage`);let i=n,a=t?.particleSourceFamilyRegistrar??null,o=t?.publish??null;if(o!=null&&typeof o!=`function`)throw TypeError(`dispersed-medium producer adoption publish hook must be a function`);let s=zi(e.adoptionDeclaration,{allowDynamic:!0}),c=Ki(e.device,s,e.outputBuffer,{particleLineage:i,particleSourceFamily:n,particleSourceFamilyRegistrar:a,producerAdoptionDeclaration:e.adoptionDeclaration}),l=[],u=!1,d=!0,f=()=>{if(u)return!0;let t=!0;for(let e=l.length-1;e>=0;--e)try{l[e]()!==!0&&(t=!1)}catch{t=!1}return qi(c,e.outputBuffer)||(t=!1),u=t,t};e.registerRollback(f);let p=o?o(Object.freeze({upload:c,registerPublicationRollback:e=>{if(!d||typeof e!=`function`)throw TypeError(`dispersed-medium parent publication rollback must be registered while publication is open`);return l.push(e),!0}})):c;if(d=!1,p!==c)throw TypeError(`dispersed-medium producer adoption must publish the exact registered child`);return{adoptedOutput:c,rollback:f}}}}),Lr(e,n)}function Yi(e,t=null){let n=q.get(e)??null;if(!n||n.upload!==e||n.destroyed||n.destroyRequested||n.deviceLost||n.activeBorrowCount!==0||!n.particleLineage||!n.particleSourceFamilyRegistrar||Ci.has(e)||!J(n,e,{requireParticleLineage:!0})||!Ui(n))throw TypeError(`dispersed-medium topology-epoch transition requires one unborrowed live exact child`);Ci.add(e);try{let r=t?.registrar??null;if(r!==n.particleSourceFamilyRegistrar)throw TypeError(`dispersed-medium topology-epoch transition requires the private child registrar`);let i=n.particleLineage,a=Di(t?.sourceFamily??null,{particleCount:n.particleCount,device:n.device,particleLineage:i});if(!ki(n,a))throw TypeError(`dispersed-medium topology-epoch transition requires the exact registered source family`);let o=Oi(n,a);if(!Ai(o,a))throw TypeError(`dispersed-medium topology-epoch transition source registry changed during preflight`);let s=t?.targetTopologyEpoch;if(!Number.isSafeInteger(s)||s<1||s>4294967295||i.topologyEpoch>=4294967295||s!==i.topologyEpoch+1)throw RangeError(`dispersed-medium topology epoch must advance by exactly one`);let c=Ti({...i,topologyEpoch:s},n.particleCount),l=Di({...o,topologyEpoch:s},{particleCount:n.particleCount,device:n.device,particleLineage:c}),u=n.particleSourceFamilies.get(o.stateBuffer)?.get(o.thermoBuffer)??null;if(!u||u.get(o.identityBuffer)!==o||o.device!==l.device||o.particleCount!==l.particleCount||o.identityRevision!==l.identityRevision||o.stateBuffer!==l.stateBuffer||o.thermoBuffer!==l.thermoBuffer||o.identityBuffer!==l.identityBuffer)throw TypeError(`dispersed-medium topology-epoch transition source registry changed during preflight`);let d=wi(),f=Object.freeze({schema:`peercompute.ulg.sph-dispersed-medium-optics-topology-epoch-transition.v0`,status:`sph-dispersed-medium-optics-topology-epoch-advanced`,particleCount:n.particleCount,identityRevision:i.identityRevision,sourceTopologyEpoch:i.topologyEpoch,targetTopologyEpoch:s}),p={active:!0,witness:f,upload:e,record:n,registrar:r,sourceLineage:i,targetLineage:c,sourceFamily:o,targetFamily:l,byIdentity:u,targetGeneration:d},m=()=>!!(p.active&&q.get(e)===n&&n.upload===e&&n.destroyed!==!0&&n.destroyRequested!==!0&&n.deviceLost!==!0&&n.activeBorrowCount===0&&n.particleSourceFamilyRegistrar===r&&n.particleLineage===c&&n.particleTopologyEpochTransitionGeneration===d&&u.get(l.identityBuffer)===l&&J(n,e,{requireParticleLineage:!0})&&Ui(n));p.exactTargetStateStillLive=m,u.set(l.identityBuffer,l),n.particleLineage=c,n.particleTopologyEpochTransitionGeneration=d,Si.set(f,p);let h=!1;return Object.freeze({witness:f,rollback:()=>h?!0:m()?(u.set(o.identityBuffer,o),n.particleLineage=i,n.particleTopologyEpochTransitionGeneration=wi(),p.active=!1,h=!0,!0):!1})}finally{Ci.delete(e)}}function Xi(e,{upload:t=null,sourceFamily:n=null,targetFamily:r=null}={}){let i=Si.get(e)??null;if(!i||i.witness!==e||i.upload!==t||!Object.isFrozen(e)||e.schema!==`peercompute.ulg.sph-dispersed-medium-optics-topology-epoch-transition.v0`||e.status!==`sph-dispersed-medium-optics-topology-epoch-advanced`||e.particleCount!==i.record.particleCount||e.identityRevision!==i.sourceLineage.identityRevision||e.sourceTopologyEpoch!==i.sourceLineage.topologyEpoch||e.targetTopologyEpoch!==i.targetLineage.topologyEpoch||!i.exactTargetStateStillLive?.())return!1;try{let e=Di(n,{particleCount:i.record.particleCount,device:i.record.device,particleLineage:i.sourceLineage}),t=Di(r,{particleCount:i.record.particleCount,device:i.record.device,particleLineage:i.targetLineage});return!!(Ai(e,i.sourceFamily)&&Ai(t,i.targetFamily))}catch{return!1}}function Zi(e,t){let n=q.get(e);return!n||!J(n,e,{requireParticleLineage:!0})||!Ui(n)?!1:!!(Wi(n,t)&&J(n,e,{requireParticleLineage:!0})&&Ui(n))}function Qi(e,t){let n=q.get(e);if(!n||!J(n,e,{requireParticleLineage:!0})||!n.active||n.destroyed||n.deviceLost)return!1;let r;try{r=Di(t,{particleCount:n.particleCount,device:n.device,particleLineage:n.particleLineage})}catch{return!1}return!!(ki(n,r)&&J(n,e,{requireParticleLineage:!0})&&Ui(n))}function $i(e,{registrar:t,sourceFamily:n,targetFamily:r}={}){let i=q.get(e);if(!i||!J(i,e,{requireParticleLineage:!0})||!i.active||i.destroyed||i.destroyRequested||i.deviceLost||!i.particleSourceFamilyRegistrar||t!==i.particleSourceFamilyRegistrar)throw TypeError(`dispersed-medium source-family continuation requires one live child eligible for a new owner`);let a=Di(n,{particleCount:i.particleCount,device:i.device,particleLineage:i.particleLineage}),o=Di(r,{particleCount:i.particleCount,device:i.device,particleLineage:i.particleLineage});if(!ki(i,a))throw TypeError(`dispersed-medium source-family continuation requires an authenticated predecessor family`);if(!J(i,e,{requireParticleLineage:!0})||!Ui(i))throw TypeError(`dispersed-medium source-family continuation requires one live child eligible for a new owner`);let s=ji(i,o);return s.inserted===!0&&(i.particleTopologyEpochTransitionGeneration=wi()),s}function ea(e){let t=q.get(e);return!!(t&&J(t,e,{requireParticleLineage:!0})&&Ui(t))}function ta(e,t){let n=q.get(t);if(!n||n.upload!==t||n.device!==e||n.destroyed||n.deviceLost||n.destroyRequested||!na(e,t?.authority,{upload:t,buffer:t?.buffer,particleCount:t?.particleCount,rowCount:t?.rowCount,rowStrideFloats:t?.rowStrideFloats,bufferByteLength:t?.bufferByteLength,requireParticleLineage:!0})||!J(n,t,{requireParticleLineage:!0})||!Ui(n,e))throw TypeError(`dispersed-medium borrow requires one live exact same-device sidecar`);n.particleTopologyEpochTransitionGeneration=wi(),n.activeBorrowCount+=1;let r=!1;return()=>r?!1:(r=!0,n.activeBorrowCount=Math.max(0,n.activeBorrowCount-1),n.activeBorrowCount===0&&n.destroyRequested&&Hi(n),!0)}function na(e,t,n={}){let r=bi.get(t),i=e=>Object.prototype.hasOwnProperty.call(n,e);try{return!!(r&&r.authority===t&&Object.isFrozen(t)&&t.schema===`peercompute.ulg.sph-dispersed-medium-optics-authority.v0`&&t.status===`sph-dispersed-medium-optics-authority-ready`&&Array.isArray(t.readyOpticalStateIds)&&Object.isFrozen(t.readyOpticalStateIds)&&t.readyOpticalStateRouteCount===t.readyOpticalStateIds.length&&t.readyOpticalStateIds.length===r.packed.readyOpticalStateIds.length&&t.readyOpticalStateIds.every((e,t)=>e===r.packed.readyOpticalStateIds[t])&&t.declarationMode===r.declarationMode&&t.initialReadyRowCount===r.initialReadyRowCount&&t.initialBlockedRowCount===r.initialBlockedRowCount&&t.initialReadyOpticalStateIds===r.initialReadyOpticalStateIds&&Array.isArray(t.initialReadyOpticalStateIds)&&Object.isFrozen(t.initialReadyOpticalStateIds)&&t.eligibleOpticalStateIds===r.eligibleOpticalStateIds&&Array.isArray(t.eligibleOpticalStateIds)&&Object.isFrozen(t.eligibleOpticalStateIds)&&t.eligibleOpticalStateRouteCount===r.eligibleOpticalStateRouteCount&&t.routeCatalogRowCount===r.routeCatalogRowCount&&t.routeCatalogSignature===r.routeCatalogSignature&&t.activeRouteCountAuthority===r.activeRouteCountAuthority&&r.active&&!r.destroyed&&!r.deviceLost&&r.upload.destroyed!==!0&&r.device===e&&L(r.buffer)===e&&J(r,r.upload,{requireParticleLineage:n.requireParticleLineage===!0})&&(!i(`upload`)||n.upload===r.upload)&&(!i(`buffer`)||n.buffer===r.buffer)&&(!i(`particleCount`)||n.particleCount===t.particleCount)&&(!i(`rowCount`)||n.rowCount===t.rowCount)&&(!i(`rowStrideFloats`)||n.rowStrideFloats===t.rowStrideFloats)&&(!i(`bufferByteLength`)||n.bufferByteLength===t.bufferByteLength)&&(!i(`particleLineage`)||Wi(r,n.particleLineage))&&(!i(`producerAdoptionDeclaration`)||n.producerAdoptionDeclaration===r.producerAdoptionDeclaration)&&J(r,r.upload,{requireParticleLineage:n.requireParticleLineage===!0})&&Ui(r,e))}catch{return!1}}function ra(e,{device:t,particleSourceFamily:n}={}){let r=q.get(e);if(!r||r.upload!==e||!t||!n||!na(t,r.authority,{upload:e,buffer:r.buffer,particleCount:r.particleCount,rowCount:r.rowCount,rowStrideFloats:r.rowStrideFloats,bufferByteLength:r.bufferByteLength,particleLineage:n,requireParticleLineage:!0})||!Qi(e,n)||!J(r,e,{requireParticleLineage:!0})||!Ui(r,t))throw TypeError(`dispersed-medium declaration snapshot requires one exact live sidecar and source family`);return Object.freeze({...zi(r.packed,{allowDynamic:!0}),buffer:r.buffer})}function ia(e){let t=q.get(e);return!t||t.upload!==e?!1:Vi(t)}function aa(e){e.deviceLost=!0,Hi(e)}const oa=`ulg.gas-constitutive.constant-cp.v1`;Object.freeze([`gammaRSpecificM2PerS2K`,`soundSpeedScale`,`cflMaxSoundSpeedMPerS`,`minGasSoundSpeedMPerS`]);function sa(e,t,{soundSpeedScale:n=1,cflMaxSoundSpeedMPerS:r=0,minGasSoundSpeedMPerS:i=40}={}){if(String(t?.name).toLowerCase()!==`gas`)return[0,0,0,0];let a=Number(e?.molarMassKgPerMol);if(!(a>0)||!Number.isFinite(a))throw RangeError(`Gas constitutive data requires a positive finite molar mass`);let o=8.314462618/a,s=Number(t?.cpJPerKgK),c=[(Number.isFinite(s)&&s>o?s/(s-o):1.33)*o,n,r,i].map(Math.fround);if(!ca(c))throw RangeError(`Invalid packed gas constitutive parameters`);return c}function ca(e){return e?.length===4&&Array.from(e).every(Number.isFinite)&&e[0]>0&&e[1]>=0&&e[2]>=0&&e[3]>=0&&(e[1]>0||e[2]>0||e[3]>0)}function la(e,t){if(!ca(e)||!(t>0)||!Number.isFinite(t))return-1;let n=Math.fround(e[0]*Math.fround(t));if(!(n>0)||!Number.isFinite(n))return-1;let r=Math.sqrt(n),i=Math.fround(Math.max(e[2]>0?Math.min(r,e[2]):r*e[1],e[3]));return Number.isFinite(i)&&i>0?i:-1}function ua(e,t,n){if(!(e instanceof Float32Array)||!(t instanceof Float32Array)||!Number.isSafeInteger(n)||n<0||e.length<n*12||t.length!==n*4||typeof SharedArrayBuffer<`u`&&(e.buffer instanceof SharedArrayBuffer||t.buffer instanceof SharedArrayBuffer))throw TypeError(`Invalid gas constitutive phase/tail layout`);for(let r=0;r<n;r++){let n=t.subarray(r*4,r*4+4);if(e[r*12+7]===2?!ca(n):n.some(e=>e!==0))throw RangeError(`Invalid gas constitutive row ${r}`)}}function da(e){let t=e?.phaseRecordCount,n=e?.records;if(!Number.isSafeInteger(t)||t<0||!(n instanceof Float32Array))throw TypeError(`Invalid mechanics phase layout`);if(e.gasConstitutiveSchema==null){if(n.length!==t*12||e.gasConstitutiveOffsetVec4!=null)throw RangeError(`Legacy mechanics table has an unrecognized tail`);return 0}if(e.gasConstitutiveSchema!==`ulg.gas-constitutive.constant-cp.v1`||n.length!==t*16||e.gasConstitutiveOffsetVec4!==t*3)throw RangeError(`Invalid mechanics gas constitutive tail`);return ua(n,n.subarray(t*12),t),e.gasConstitutiveOffsetVec4}function fa(e,{authenticatedCombinedLength:t=null}={}){let n=[`records`,`productPhaseRecords`,`reactionHeaders`,`reactantTermRecords`,`productTermRecords`,`gasProductRecords`,`atomTermRecords`,`spectatorTermRecords`],r=n.reduce((t,n)=>t+(e?.[n]?.length??0),0);if(e?.gasConstitutiveSchema==null){if(e?.gasConstitutiveRecords!=null||e?.gasConstitutiveOffsetVec4!=null)throw RangeError(`Unrecognized reaction gas constitutive tail`);if(e?.combinedRecords!=null&&(!(e.combinedRecords instanceof Float32Array)||e.combinedRecords.length!==r||e.combinedRecordCount!=null&&e.combinedRecordCount!==r/4))throw RangeError(`Legacy reaction table has an unrecognized tail`);return 0}let i=e.gasConstitutiveRecords;for(let t of n)if(!(t===`spectatorTermRecords`&&e[t]==null)&&!(e[t]instanceof Float32Array))throw TypeError(`Invalid reaction gas prefix`);let a=r+e.productPhaseCount*4,o=t??a;if(e.gasConstitutiveSchema!==`ulg.gas-constitutive.constant-cp.v1`||e.gasConstitutiveOffsetVec4!==r/4||!(e.combinedRecords instanceof Float32Array)||o<a||e.combinedRecords.length!==o||e.combinedRecordCount!==o/4||typeof SharedArrayBuffer<`u`&&e.combinedRecords.buffer instanceof SharedArrayBuffer)throw RangeError(`Invalid reaction gas constitutive tail`);ua(e.productPhaseRecords,i,e.productPhaseCount);for(let t=0;t<i.length;t++)if(!Object.is(i[t],e.combinedRecords[r+t]))throw RangeError(`Reaction gas constitutive tail differs from combined upload`);return e.gasConstitutiveOffsetVec4}Object.freeze([`density`,`soundSpeed`,`dynamicViscosity`,`thermalConductivity`,`acousticImpedance`,`volumetricHeatCapacity`]),Object.freeze([200,1200]),Object.freeze([2e4,5e5]);const pa=`peercompute.ulg.mls-mpm-mechanics-material-table.v0`,ma=`peercompute.ulg.mls-mpm-mechanics-material-bank-warm-input-consumer.v0`,ha=u.length,ga=Object.freeze({disabled:0,taitCondensed:1,gasLinearized:2,mieGruneisenShock:3}),_a=Object.freeze({ready:1,missingPhase:255});function va(e,t=0){let n=Number(e);return Number.isFinite(n)?n:t}function ya(e){if(Number.isFinite(e?.temperatureK))return e.temperatureK;if(Array.isArray(e?.temperatureRange)&&e.temperatureRange.length>=2){let t=va(e.temperatureRange[0],293.15);return(t+va(e.temperatureRange[1],t))/2}return 293.15}function ba(e,t){let n=String(t?.name||``).toLowerCase();if(n===`gas`){let n=va(e?.molarMassKgPerMol,0);if(!(n>0))return 0;let r=8.314462618/n,i=va(t?.cpJPerKgK,0),a=i>r?i/(i-r):1.33;return Math.sqrt(Math.max(a*r*ya(t),0))}let r=va(t?.bulkModulusPa,0),i=n===`solid`?va(t?.shearModulusPa,0):0,a=va(t?.densityKgPerM3,0);return r>0&&a>0?Math.sqrt((r+4/3*i)/a):0}function xa(e,t,{soundSpeedScale:n=1,cflMaxSoundSpeedMPerS:r=0,liquidCflMaxSoundSpeedMPerS:i=0}={}){let a=String(t?.name||``).toLowerCase(),o=va(i,0),s=o>0&&a!==`solid`&&a!==`gas`?o:va(r,0);if(!(s>0))return va(n,1);let c=ba(e,t);return c>0?Math.min(1,s/c):1}function Sa(e,t,n,r=null){if(e?.schema!==`peercompute.ulg.mls-mpm-mechanics-material-table.v0`)throw TypeError(`Expected an MLS-MPM mechanics material table`);for(let i=0;i<e.phaseRecordCount;i+=1){let a=i*ha;if(e.records[a]===t&&e.records[a+1]===n)return{restDensityKgPerM3:e.records[a+2],effectiveBulkModulusPa:e.records[a+3],shearModulusPa:e.records[a+4],lameLambdaPa:e.records[a+5],soundSpeedMPerS:r!==null&&e.records[a+7]===2&&e.gasConstitutiveSchema===`ulg.gas-constitutive.constant-cp.v1`?la(e.records.subarray(e.gasConstitutiveOffsetVec4*4+i*4,e.gasConstitutiveOffsetVec4*4+i*4+4),r):e.records[a+6],eosModelId:e.records[a+7],solidFlag:e.records[a+8],status:e.records[a+9],dynamicViscosityPaS:e.records[a+10],surfaceTensionNPerM:e.records[a+11]}}return{restDensityKgPerM3:0,effectiveBulkModulusPa:0,shearModulusPa:0,lameLambdaPa:0,soundSpeedMPerS:0,eosModelId:ga.disabled,solidFlag:0,status:_a.missingPhase,dynamicViscosityPaS:0,surfaceTensionNPerM:0}}var Ca=e({MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS:()=>Nn,MLS_MPM_GPU_PARTICLE_MECHANICS_ROW_LAYOUT:()=>a,MLS_MPM_PARTICLE_SEPARATION_RELAXATION_DEFAULT:()=>wa,MLS_MPM_PARTICLE_SEPARATION_VELOCITY_DAMPING_DEFAULT:()=>0,SPH_EXACT_ENERGY_ROWS_SCHEMA:()=>Yo,SPH_GPU_PARTICLE_IDENTITY_ROW_LAYOUT:()=>l,SPH_GPU_PARTICLE_IDENTITY_UINTS:()=>Mn,SPH_GPU_PARTICLE_STATE_FLOATS:()=>An,SPH_GPU_PARTICLE_STATE_ROW_LAYOUT:()=>t,SPH_GPU_PARTICLE_STATUS:()=>Ea,SPH_GPU_PARTICLE_THERMO_FLOATS:()=>jn,SPH_GPU_PARTICLE_THERMO_ROW_LAYOUT:()=>r,SPH_GPU_RENDER_DOMAIN_ID_MAX:()=>Ka,SPH_LEDGER_PARCEL_FAMILY_SCHEMA:()=>Uo,ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SCHEMA:()=>n,ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SET_SCHEMA:()=>c,ULG_SPH_GPU_PARTICLE_BUFFER_SCHEMA:()=>s,ULG_SPH_GPU_PARTICLE_BUFFER_SET_SCHEMA:()=>o,ULG_SPH_GPU_PARTICLE_DISPERSED_MEDIUM_OPTICS_TOPOLOGY_EPOCH_TRANSITION_SCHEMA:()=>Ba,ULG_SPH_GPU_PARTICLE_IDENTITY_BUFFER_SCHEMA:()=>i,abandonSphExactMassSpatialContinuation:()=>Es,acquireSphParticleExactMassRead:()=>es,activateSphExactMassSpatialContinuation:()=>Ts,adoptSphGpuParticleDispersedMediumOpticsSidecar:()=>No,advanceExactParentSphDispersedMediumOpticsTopologyEpoch:()=>Io,assertSphLegacyMassPathAllowed:()=>Ds,beginSphGpuParticleUploadLedgerParcelsBorrow:()=>Ho,bindSphExactMassChainPrivateContinuation:()=>us,bindSphExactMassChainPublication:()=>ds,bindSphExactMassFusedSequenceContinuation:()=>vs,bindSphExactMassFusedTerminalContinuation:()=>_s,bindSphExactMassPostMechanicsContinuation:()=>ls,bindSphExactMassResidualMechanicsSource:()=>is,buildMlsMpmGpuParticleBuffers:()=>ks,buildSphGpuParticleBuffers:()=>ho,canRetireSphExactMassContinuationInsideBurst:()=>ps,cloneSphGpuParticleUploadWithoutDispersedMediumOptics:()=>Ga,decodeMlsMpmGpuParticleRows:()=>zs,decodeSphGpuParticleRows:()=>Ls,destroyMlsMpmGpuParticleBuffers:()=>Ns,destroySphGpuParticleBuffers:()=>Fs,ensureSphGpuParticleBufferSetBorrowLifecycle:()=>Po,exactParentSphDispersedMediumOpticsTopologyEpochTransitionMatches:()=>Lo,forkSphParticleExactMassRead:()=>ts,markSphExactMassDerivedBuffers:()=>os,markSphExactMassHistoryDerivedBuffers:()=>cs,markSphExactMassPlacementDerivedBuffers:()=>ss,mlsMpmGpuParticleUploadMatchesDevice:()=>js,registerTopologyStableSphDispersedMediumOpticsSourceFamilyContinuation:()=>Fo,releaseOrDestroyPooledParticleBuffer:()=>Ms,releaseSphExactMassChainImmediatePredecessor:()=>fs,releaseSphParticleExactMassRead:()=>ns,renderDomainIdentityForSphParticle:()=>Xa,resolveSphResidualMechanicsSourceRead:()=>as,retireSphExactMassChainPrivateContinuation:()=>ms,retireSphGpuParticleBufferSetDispersedMediumOptics:()=>To,runMlsMpmGpuParticleBufferSetCleanupAfterBorrows:()=>xs,runSphGpuParticleBufferSetCleanupAfterBorrows:()=>zo,sphGpuIdentityValueMaxForBuffer:()=>qa,sphGpuParticleStateHasGasCandidateIndication:()=>Rs,sphGpuParticleUploadAdvertisesDispersedMediumOptics:()=>Wa,sphGpuParticleUploadAdvertisesExactMass:()=>qo,sphGpuParticleUploadDispersedMediumOpticsMatchesSourceBuffers:()=>wo,sphGpuParticleUploadExactEnergyRows:()=>Go,sphGpuParticleUploadExactMassBuffer:()=>Ko,sphGpuParticleUploadLedgerParcels:()=>Vo,sphGpuParticleUploadMatchesDevice:()=>Os,sphParticleStateRequiresExplicitIdentity:()=>Za,transferMlsMpmGpuAuxiliaryRetirementOwnership:()=>Ss,transferSphGpuParticleBufferSetDispersedMediumOpticsOwnership:()=>Ro,uploadMlsMpmGpuParticleBuffers:()=>As,uploadSphGpuParticleBuffers:()=>Bo,uploadSphGpuParticleDispersedMediumOpticsSidecar:()=>Mo,validateSphExactMassSpatialCommit:()=>ws,validateSphParticleExactMassRead:()=>rs});const wa=.22,Ta=0,Ea=Object.freeze({ready:1,energyClampedLow:2,energyClampedHigh:3,splitSpareReserved:252,reactionProductReserved:253,phaseCompanionReserved:254,missingMaterialProperties:255}),Da=[`solid`,`liquid`,`gas`,`plasma`],Oa=Object.freeze({disabled:0,taitCondensed:1,gasLinearized:2}),ka={COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128},Aa=new WeakMap,Y=new WeakMap,X=new WeakSet,ja=new WeakMap,Ma=new WeakMap,Na=new WeakSet,Pa=[`status`,`sourceSchema`,`particleCount`,`phaseCarrierPlan`,`storageGeneration`,`physicsTick`,`physicsSubstep`,`positionEpoch`,`topologyEpoch`,`chartEpoch`,`levelEpoch`,`supportEpoch`,`stateStrideBytes`,`thermoStrideBytes`,`identityStrideBytes`,`identitySchema`,`identityRevision`,`stateBufferByteLength`,`thermoBufferByteLength`,`identityBufferByteLength`],Fa=new WeakMap,Z=new WeakMap;function Ia(e){let t=Math.max(0,Math.round(Number(e.step)||0)),n=(t,n)=>Number.isInteger(Number(e[t]))?Number(e[t]):n;return{...e.storageGeneration==null?{}:{storageGeneration:e.storageGeneration},physicsTick:n(`physicsTick`,t),physicsSubstep:n(`physicsSubstep`,0),positionEpoch:n(`positionEpoch`,t),topologyEpoch:n(`topologyEpoch`,0),chartEpoch:n(`chartEpoch`,0),levelEpoch:n(`levelEpoch`,t),supportEpoch:n(`supportEpoch`,t)}}const La=new WeakSet,Ra=new WeakMap,za=Object.freeze([`dispersedMediumOptics`,`dispersedMediumOpticsAuthority`,`dispersedMediumOpticsBuffer`,`dispersedMediumOpticsRowCount`,`dispersedMediumOpticsRowStrideFloats`,`dispersedMediumOpticsBufferByteLength`,`ownsDispersedMediumOpticsBuffer`]),Ba=`peercompute.ulg.sph-particle-dispersed-medium-optics-topology-epoch-transition.v0`;function Va(){return Object.freeze({})}function Ha(e,t){if(!t||t.ownsBuffer!==!0)return!0;let n=Z.get(t.upload);return n?n.owner===e:(Z.set(t.upload,{owner:e,generation:Va()}),!0)}function Ua(e,t){let n=t&&Z.get(t.upload);return!n||n.owner!==e?!1:(n.owner=null,n.generation=Va(),!0)}function Wa(e){let t=e=>e!=null&&!(typeof e==`number`&&e===0);return!!(e?.dispersedMediumOptics!=null||e?.dispersedMediumOpticsAuthority!=null||e?.dispersedMediumOpticsBuffer!=null||t(e?.dispersedMediumOpticsRowCount)||t(e?.dispersedMediumOpticsRowStrideFloats)||t(e?.dispersedMediumOpticsBufferByteLength)||e?.ownsDispersedMediumOpticsBuffer===!0)}function Ga(e){if(!e||typeof e!=`object`)throw TypeError(`Core SPH particle upload cloning requires one source upload object`);let t={...e};for(let e of za)delete t[e];return t}const Ka=16777215;function qa(e){let t=e&&Aa.get(e);return Number.isInteger(t)&&t>=0&&t<=4294967295?t:null}function Q(e,t=0){let n=Number(e);return Number.isFinite(n)?n:t}function Ja(e,{particleIndex:t=null}={}){let n=Number(e);if(!Number.isFinite(n)||n<=0)return 0;let r=Math.round(n);if(r>16777215){let e=t==null?``:` for particle ${t}`;throw RangeError(`render domain id${e} exceeds the exact GPU render range (${Ka})`)}return r}function Ya(e){let t=String(e?.role??e?.legacyRole??``).trim().toLowerCase();return t===`base`?{renderDomainId:1,renderDomainKey:`base`}:t===`drop`?{renderDomainId:2,renderDomainKey:`drop`}:{renderDomainId:0,renderDomainKey:null}}function Xa(e,t=null){let n=e?.initialBodyDomainId??e?.renderDomainId;if(n!=null){let r=Ja(n,{particleIndex:t});return{renderDomainId:r,renderDomainKey:r>0?e?.initialBodyId??e?.renderDomainKey??null:null,source:e?.initialBodyDomainId==null?`particle-render-domain-id`:`initial-body-domain-id`}}let r=Ya(e);return{...r,source:r.renderDomainId>0?`legacy-particle-role`:`unassigned`}}function Za(e=null){if(e?.identityRequired===!0)return!0;let t=Math.max(0,Math.round(Q(e?.particleCount,0))),n=e?.identity;if(n instanceof Uint32Array){let e=Math.min(t,n.length);for(let t=0;t<e;t+=1)if(n[t]>2)return!0}if((Array.isArray(e?.metadata)?e.metadata:[]).some(e=>e?.renderDomainId>0&&e?.renderDomainIdentitySource!==`legacy-particle-role`&&e?.renderDomainIdentitySource!==`unassigned`))return!0;let r=e?.renderDomainKeys;return r&&typeof r==`object`?Object.entries(r).some(([e,t])=>String(e)===`1`&&String(t)===`base`||String(e)===`2`&&String(t)===`drop`?!1:Number(e)>0):!1}function Qa(e,t={}){let n=2166136261,r=e=>{n^=e&255,n=Math.imul(n,16777619)>>>0};if(e instanceof Uint32Array)for(let t of e)r(t),r(t>>>8),r(t>>>16),r(t>>>24);for(let[e,n]of Object.entries(t).sort((e,t)=>Number(e[0])-Number(t[0]))){let t=`${e}:${n};`;for(let e=0;e<t.length;e+=1){let n=t.charCodeAt(e);r(n),r(n>>>8)}}return`fnv1a32:${e?.length??0}:${n.toString(16).padStart(8,`0`)}`}function $a(e,t){return!t||!e?null:t[e]??t[String(e).toLowerCase()]??t[String(e).toUpperCase()]??null}function eo(e,t,n,r=null){if(r?.phaseCaloric===!0)return r.restDensityKgPerM3;let i=Q(n.restDensityKgPerM3,0);if(i>0)return i;let a=e?.phases?.find(e=>e.name===t),o=e?.phases?.find(e=>e.densityKgPerM3>0);return Q(a?.densityKgPerM3??o?.densityKgPerM3,0)}function to(e,t){let n=Q(e.massKg,0),r=Q(t?.molarMassKgPerMol,0);return n>0&&r>0?n/r*602214076e15:0}function no(){return[1,0,0,0,1,0,0,0,1]}function ro(){return[0,0,0,0,0,0,0,0,0]}function io(e,t){return(e&&e.length===9?Array.from(e):t).map(e=>Q(e,0))}function ao(e,t,n=null){return n?+!!n.solid:e.mpmSolid===!0?1:e.mpmSolid===!1?0:+(t?.stablePhase===`solid`)}function oo(e,t){return t?e?.clamped===`low`?Ea.energyClampedLow:e?.clamped===`high`?Ea.energyClampedHigh:Ea.ready:Ea.missingMaterialProperties}function so(e,t,n){return e?.phaseCompanionSlot===!0?Ea.phaseCompanionReserved:e?.spareProductSlot===!0&&!(Q(e?.massKg,0)>0)?Ea.reactionProductReserved:e?.spareSplitSlot===!0&&!(Q(e?.massKg,0)>0)?Ea.splitSpareReserved:oo(t,n)}function co(e){return Da.map(t=>Q(e?.phaseFractions?.[t],0))}function lo(e,t){return t?it(t,Q(e.specificInternalEnergyJPerKg,0)):{temperatureK:0,stablePhase:`unknown`,phaseFractions:{},clamped:null}}function uo(e,t){return e?.phases?.length?e.phases.find(e=>e.name===t)||e.phases[0]:null}function fo(e,{soundSpeedScale:t,cflMaxSoundSpeedMPerS:n,minGasSoundSpeedMPerS:r,viscosityEnabled:i,mlsMpmArtificialViscosityAlpha:a,viscosityLengthM:o,liquidWallDampingAlpha:s,liquidWallDampingDistanceM:c}={}){let l=e?.gpuMechanics||{},u=e?.physicalLawGroups||l.physicalLawGroups||{},d=!!(i??u.viscosity);return{soundSpeedScale:Q(t??l.soundSpeedScale,1),cflMaxSoundSpeedMPerS:Q(n??l.cflMaxSoundSpeedMPerS,0),liquidCflMaxSoundSpeedMPerS:Q(l.liquidCflMaxSoundSpeedMPerS,0),minGasSoundSpeedMPerS:Q(r??l.minGasSoundSpeedMPerS,40),viscosityEnabled:d,mlsMpmArtificialViscosityAlpha:Q(a??l.mlsMpmArtificialViscosityAlpha,.04),viscosityLengthM:Q(o??l.gridSpacingM??e?.smoothingLengthM,0),liquidWallDampingAlpha:d?Q(s??l.mlsMpmLiquidWallDampingAlpha,0):0,liquidWallDampingDistanceM:Q(c??l.mlsMpmLiquidWallDampingDistanceM,0),particleSeparationRelaxation:Q(l.mlsMpmParticleSeparationRelaxation,wa),particleSeparationVelocityDamping:Math.min(Math.max(Q(l.mlsMpmParticleSeparationVelocityDamping,0),0),1)}}function po(e,t,{restDensityKgPerM3:n,soundSpeedMPerS:r,viscosityEnabled:i,mlsMpmArtificialViscosityAlpha:a,viscosityLengthM:o}={}){return i?Math.max(Q(t?.dynamicViscosityPaS,0),0):0}function mo(e,t,n,r){if(!t)return{solid:!1,effectiveBulkModulusPa:0,shearModulusPa:0,lameLambdaPa:0,soundSpeedMPerS:0,eosModelId:Oa.disabled,constitutiveStatus:Ea.missingMaterialProperties,dynamicViscosityPaS:0,surfaceTensionNPerM:0};let i=n?.stablePhase||`liquid`,a=uo(t,i),o=xa(t,a,{soundSpeedScale:Q(r.soundSpeedScale,1),cflMaxSoundSpeedMPerS:Q(r.cflMaxSoundSpeedMPerS,0),liquidCflMaxSoundSpeedMPerS:Q(r.liquidCflMaxSoundSpeedMPerS,0)}),s=o*o,c=Q(a?.densityKgPerM3??e.restDensityKgPerM3,0),l=Q(a?.bulkModulusPa,0),u=i===`solid`?Q(a?.shearModulusPa,0):0;if(i===`gas`){let e=la(sa(t,a,r),n?.temperatureK);if(!(e>0))throw RangeError(`Invalid initial gas constitutive temperature`);return{solid:!1,effectiveBulkModulusPa:0,shearModulusPa:0,lameLambdaPa:0,soundSpeedMPerS:e,eosModelId:Oa.gasLinearized,constitutiveStatus:Ea.ready,dynamicViscosityPaS:po(i,a,{restDensityKgPerM3:c,soundSpeedMPerS:e,viscosityEnabled:r.viscosityEnabled,mlsMpmArtificialViscosityAlpha:r.mlsMpmArtificialViscosityAlpha,viscosityLengthM:r.viscosityLengthM}),surfaceTensionNPerM:0}}let d=l*s,f=u*s,p=c>0&&d>0?Math.sqrt(d/c):0;return{solid:i===`solid`&&f>0,effectiveBulkModulusPa:d,shearModulusPa:f,lameLambdaPa:i===`solid`?Math.max((l-2/3*u)*s,0):0,soundSpeedMPerS:p,eosModelId:d>0?Oa.taitCondensed:Oa.disabled,constitutiveStatus:Ea.ready,dynamicViscosityPaS:po(i,a,{restDensityKgPerM3:c,soundSpeedMPerS:p,viscosityEnabled:r.viscosityEnabled,mlsMpmArtificialViscosityAlpha:r.mlsMpmArtificialViscosityAlpha,viscosityLengthM:r.viscosityLengthM}),surfaceTensionNPerM:r.surfaceTensionEnabled?Math.max(Q(a?.surfaceTensionNPerM,0),0):0}}function ho(e,{materialProperties:n={},initialParticleSpacing:a=null,condensableThermodynamicsByMaterial:o={},exactMass:c=null}={}){if(!e?.particles||!Array.isArray(e.particles))throw TypeError(`buildSphGpuParticleBuffers requires a SPH state with particles`);let u=e.particles.length,d=st(e.phaseCarrierPlan,u),f=gr(e);if(c&&f&&(c.format.wordCount!==f.format.wordCount||c.format.quantumExponent!==f.format.quantumExponent||(c.initialQuantities??!1)!==f.initialQuantities||(c.energyLedger??!1)!==f.energyLedger||c.reference!==f.reference))throw TypeError(`Exact mass options conflict with the cold scene declaration`);if(c?.massWords!==void 0&&f?.massWords!==void 0&&(c.massWords.length!==f.massWords.length||Array.from(c.massWords).some((e,t)=>e!==f.massWords[t])))throw TypeError(`Exact mass options conflict with the cold scene word inventory`);let p=yr(e,f?.massWords===void 0?c??f:{...c??f,massWords:f.massWords}),m=new Float32Array(u*An),h=new Float32Array(u*jn),g=new Uint32Array(u*Mn),_={},v=[],y=Q(e.smoothingLengthM,0),b=wt(n,o);for(let t=0;t<u;t+=1){let r=p?{...e.particles[t],massKg:xr(p,t)}:e.particles[t],i=r.material||`unknown`,a=$a(i,n),o=b(r)??lo(r,a),s=o.stablePhase||`unknown`,c=co(o),l=t*An,u=t*jn,d=t*Mn,f=Xa(r,t);m.set([Q(r.x?.[0]),Q(r.x?.[1]),Q(r.x?.[2]),p?xr(p,t):Q(r.massKg),Q(r.v?.[0]),Q(r.v?.[1]),Q(r.v?.[2]),Q(r.specificInternalEnergyJPerKg)],l);let x=so(r,o,a);if(h.set([a?A(i):0,E(s),Q(o.temperatureK),eo(a,s,r,o),c[0],c[1],c[2],c[3],y,to(r,a),x,Q(r.visualRestParticleRadiusM??r.visualParticleRadiusM??r.restParticleRadiusM??r.particleRadiusM,0)],u),g[d]=f.renderDomainId,f.renderDomainId>0&&f.renderDomainKey!=null){let e=String(f.renderDomainKey),t=_[f.renderDomainId];if(t!=null&&t!==e)throw RangeError(`render domain id ${f.renderDomainId} maps to both "${t}" and "${e}"`);_[f.renderDomainId]=e}v.push({id:r.id??`p${t}`,material:i,materialId:a?A(i):0,...p?.initialQuantities?{molarMassBits:new Uint32Array(new Float32Array([a?.molarMassKgPerMol??0]).buffer)[0],initialPhaseReferenceMatchesMass:r.phaseVolumeReferenceMassKg==null||r.phaseVolumeReferenceMassKg===r.massKg}:{},phase:s,phaseId:E(s),status:x,spareProductSlot:r.spareProductSlot===!0,...r.spareSplitSlot===!0?{spareSplitSlot:!0}:{},phaseCompanionSlot:r.phaseCompanionSlot===!0,phaseCarrierPrimaryIndex:Number.isSafeInteger(r.phaseCarrierPrimaryIndex)?r.phaseCarrierPrimaryIndex:null,phaseCarrierCompanionIndex:Number.isSafeInteger(r.phaseCarrierCompanionIndex)?r.phaseCarrierCompanionIndex:null,phaseCarrierLineageIndex:Number.isSafeInteger(r.phaseCarrierLineageIndex)?r.phaseCarrierLineageIndex:null,phaseCarrierLane:Number.isSafeInteger(r.phaseCarrierLane)?r.phaseCarrierLane:null,phaseCarrierTargetPhaseId:Number.isSafeInteger(r.phaseCarrierTargetPhaseId)?r.phaseCarrierTargetPhaseId:null,initialBodyId:r.initialBodyId??null,initialBodyDomainId:Ja(r.initialBodyDomainId,{particleIndex:t}),renderDomainId:f.renderDomainId,renderDomainKey:f.renderDomainKey,renderDomainIdentitySource:f.source})}let x=C(a?.materialPropertyBankWarmInputs),S=w(a),T=Bi(e.particles);return br({schema:s,status:`cpu-derived-gpu-buffer-ready`,...Ia(e),...b.signature?{phaseCaloricInitializationSignature:b.signature}:{},particleCount:u,dimension:e.dimension??3,step:e.step??0,time:e.time??0,smoothingLengthM:y,phaseIds:{...O},stateLayout:[...t],thermoLayout:[...r],identitySchema:i,identityLayout:[...l],stateStrideFloats:An,thermoStrideFloats:jn,identityStrideUints:Mn,stateStrideBytes:An*Float32Array.BYTES_PER_ELEMENT,thermoStrideBytes:jn*Float32Array.BYTES_PER_ELEMENT,identityStrideBytes:Mn*Uint32Array.BYTES_PER_ELEMENT,identityBufferByteLength:Math.max(Uint32Array.BYTES_PER_ELEMENT,u*Mn*Uint32Array.BYTES_PER_ELEMENT),state:m,thermo:h,identity:g,identityRequired:v.some(e=>e.renderDomainId>0&&e.renderDomainIdentitySource!==`legacy-particle-role`&&e.renderDomainIdentitySource!==`unassigned`),renderDomainKeys:_,identityRevision:Qa(g,_),cpuIdentityStale:!1,metadata:v,phaseCarrierPlan:d,dispersedMediumOptics:T,materialPropertyBankWarmInputTable:x,materialPropertyBankParticleSizeTable:S,scientificValidation:!1,sphValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1,...e.ledgerParcels&&p?.energyLedger?{ledgerParcels:e.ledgerParcels}:{},...e.rigidBodies?{rigidBodies:e.rigidBodies}:{},...e.deformableSolidSurfaces?{deformableSolidSurfaces:e.deformableSolidSurfaces}:{},...e.thermalDormancy?{thermalDormancy:e.thermalDormancy}:{},...e.reactionDormancy?{reactionDormancy:e.reactionDormancy}:{},...e.thermalPotentialEnabled===!0?{thermalPotentialEnabled:!0}:{}},p)}function go(e,t,n,{copySource:r=!1}={}){let i=Math.max(4,n.byteLength),a=e.createBuffer({label:t,size:i,usage:ka.STORAGE|ka.COPY_DST|(r?ka.COPY_SRC:0)});return n.byteLength>0&&e.queue.writeBuffer(a,0,n),te(a,e)}function _o(e,t,n){return n?.byteLength>0?go(e,t,n):null}function vo(e){let t=e?.particleCount,n=e?.topologyEpoch,r=typeof e?.identityRevision==`string`?e.identityRevision:``,i=e?.identityBuffer??null;return!Number.isSafeInteger(t)||t<=0||!Number.isSafeInteger(n)||n<0||n>4294967295||r.length===0||typeof i!=`object`&&typeof i!=`function`||i===null?null:{particleCount:t,topologyEpoch:n,identityRevision:r,identityBuffer:i}}function yo(e,t=null){let n=vo(e),r=e?.stateBuffer??null,i=e?.thermoBuffer??null,a=t??L(r);return e?.status!==`webgpu-uploaded`||e.destroyed===!0||!n||!r||!i||!a||L(r)!==a||L(i)!==a||L(n.identityBuffer)!==a?null:{device:a,stateBuffer:r,thermoBuffer:i,identityBuffer:n.identityBuffer,particleCount:n.particleCount,topologyEpoch:n.topologyEpoch,identityRevision:n.identityRevision}}function bo(e,t,{label:n,particleLineage:r,stateBuffer:i,thermoBuffer:a}){let o=Object.freeze(Object.create(null)),s=Gi(e,t,{...n==null?{}:{label:n},particleLineage:r,particleSourceFamily:{...r,stateBuffer:i,thermoBuffer:a},particleSourceFamilyRegistrar:o});return Fa.set(s,o),s}function xo(e,t=null,{requireNewOwnerEligible:n=!1}={}){if(!Wa(e))return null;let r=e?.dispersedMediumOptics??null,i=vo(e),a=e?.stateBuffer??null,o=e?.thermoBuffer??null,s=t??L(r?.buffer);return!r||!i||!a||!o||!s||typeof e.ownsDispersedMediumOpticsBuffer!=`boolean`||e.dispersedMediumOpticsAuthority!==r.authority||e.dispersedMediumOpticsBuffer!==r.buffer||e.dispersedMediumOpticsRowCount!==r.rowCount||e.dispersedMediumOpticsRowStrideFloats!==r.rowStrideFloats||e.dispersedMediumOpticsBufferByteLength!==r.bufferByteLength||n&&!ea(r)||!Zi(r,i)||!na(s,r.authority,{upload:r,buffer:r.buffer,particleCount:i.particleCount,rowCount:r.rowCount,rowStrideFloats:r.rowStrideFloats,bufferByteLength:r.bufferByteLength,particleLineage:i,requireParticleLineage:!0})?!1:{upload:r,authority:r.authority,buffer:r.buffer,rowCount:r.rowCount,rowStrideFloats:r.rowStrideFloats,bufferByteLength:r.bufferByteLength,stateBuffer:a,thermoBuffer:o,identityBuffer:i.identityBuffer,particleCount:i.particleCount,topologyEpoch:i.topologyEpoch,identityRevision:i.identityRevision,ownsBuffer:e.ownsDispersedMediumOpticsBuffer}}function So(e,t=null,n={}){let r=xo(e,t,n);return r&&(Qi(r.upload,r)?r:!1)}function $(e,t,n=null){let r=yo(e,n??t?.device??null);if(!r||r.device!==t?.device||r.stateBuffer!==t.stateBuffer||r.thermoBuffer!==t.thermoBuffer||r.identityBuffer!==t.identityBuffer||r.particleCount!==t.particleCount||r.topologyEpoch!==t.topologyEpoch||r.identityRevision!==t.identityRevision)return!1;let i=t?.dispersedMediumOptics??null,a=Wa(e);if(!i)return a===!1;let o=So(e,n);return!!(o&&o.upload===i.upload&&o.authority===i.authority&&o.buffer===i.buffer&&o.rowCount===i.rowCount&&o.rowStrideFloats===i.rowStrideFloats&&o.bufferByteLength===i.bufferByteLength&&o.stateBuffer===i.stateBuffer&&o.thermoBuffer===i.thermoBuffer&&o.identityBuffer===i.identityBuffer&&o.particleCount===i.particleCount&&o.topologyEpoch===i.topologyEpoch&&o.identityRevision===i.identityRevision&&o.ownsBuffer===i.ownsBuffer)}function Co(e,t,n=null){let r=yo(e,n??t?.device??null),i=t?.dispersedMediumOptics??null;return!r||!i||r.device!==t?.device||r.stateBuffer!==t.stateBuffer||r.thermoBuffer!==t.thermoBuffer||r.identityBuffer!==t.identityBuffer||r.particleCount!==t.particleCount||r.identityRevision!==t.identityRevision||i.stateBuffer!==t.stateBuffer||i.thermoBuffer!==t.thermoBuffer||i.identityBuffer!==t.identityBuffer||i.particleCount!==t.particleCount||i.identityRevision!==t.identityRevision||e.dispersedMediumOptics!==i.upload||e.dispersedMediumOpticsAuthority!==i.authority||e.dispersedMediumOpticsBuffer!==i.buffer||e.dispersedMediumOpticsRowCount!==i.rowCount||e.dispersedMediumOpticsRowStrideFloats!==i.rowStrideFloats||e.dispersedMediumOpticsBufferByteLength!==i.bufferByteLength||e.ownsDispersedMediumOpticsBuffer!==i.ownsBuffer?!1:Qi(i.upload,i)}function wo(e,{device:t=null,stateBuffer:n=null,thermoBuffer:r=null,identityBuffer:i=null}={}){let a=Y.get(e)||null,o=a?.dispersedMediumOptics??null;return!!(o&&$(e,a,t)&&n===o.stateBuffer&&r===o.thermoBuffer&&i===o.identityBuffer)}function To(e,{shouldRetire:t=null}={}){let n=Y.get(e)||null;if(!n)return Object.freeze({handled:!1,status:`unregistered-parent`,buffer:null,retirementRequested:!1});let r=n.dispersedMediumOptics??null;if(!r)return Object.freeze({handled:!0,status:`private-sidecar-absent`,buffer:null,retirementRequested:!1});let i=r.buffer;if(r.ownsBuffer!==!0)return Object.freeze({handled:!0,status:`private-sidecar-borrowed`,buffer:i,retirementRequested:!1});if(typeof t==`function`&&t(i)!==!0)return Object.freeze({handled:!0,status:`private-sidecar-preserved`,buffer:i,retirementRequested:!1});if(!ia(r.upload))return Object.freeze({handled:!0,status:`private-sidecar-retirement-rejected`,buffer:i,retirementRequested:!1});r.ownsBuffer=!1,Ua(e,r);try{e.ownsDispersedMediumOpticsBuffer=!1}catch{}return Object.freeze({handled:!0,status:`private-sidecar-retirement-requested`,buffer:i,retirementRequested:!0})}function Eo(e,t=null){if(!e||(t?t.destroyed:e.destroyed))return!1;if(t?.dispersedMediumOptics){if(t.dispersedMediumOptics.ownsBuffer){if(ia(t.dispersedMediumOptics.upload)!==!0)return!1;t.dispersedMediumOptics.ownsBuffer=!1,Ua(e,t.dispersedMediumOptics)}}else if(!t&&e.ownsDispersedMediumOpticsBuffer!==!1)if(e.dispersedMediumOptics){if(ia(e.dispersedMediumOptics)!==!0)return!1}else e.dispersedMediumOpticsBuffer?.destroy?.();if($o(t),e.ownsStateBuffer!==!1&&!t?.exactMass?.retainedFamilies?.buffers.has(t.stateBuffer)){let n=t?.stateBuffer??e.stateBuffer;j(n)&&X.delete(n)}if(e.ownsThermoBuffer!==!1&&!t?.exactMass?.retainedFamilies?.buffers.has(t.thermoBuffer)){let n=t?.thermoBuffer??e.thermoBuffer;j(n)&&X.delete(n)}return e.ownsIdentityBuffer!==!1&&!t?.exactMass&&(t?.identityBuffer??e.identityBuffer)?.destroy?.(),e.ownsMaterialPropertyBankWarmInputBuffer!==!1&&e.materialPropertyBankWarmInputBuffer?.destroy?.(),e.ownsMaterialPropertyBankParticleSizeBuffer!==!1&&e.materialPropertyBankParticleSizeBuffer?.destroy?.(),e.destroyed=!0,t&&(t.destroyRequested=!1,t.destroyed=!0),!0}function Do(e,t){if(Object.getOwnPropertyDescriptor(e,`__ulgActiveBorrowCount`)||!Object.isExtensible(e))return null;let n=yo(e);if(!n||t&&(t.stateBuffer!==n.stateBuffer||t.thermoBuffer!==n.thermoBuffer||t.identityBuffer!==n.identityBuffer||t.particleCount!==n.particleCount||t.topologyEpoch!==n.topologyEpoch||t.identityRevision!==n.identityRevision))return null;let r={activeBorrowCount:0,exactMassActiveReadCount:0,admissionClosed:!1,destroyRequested:!1,destroyed:!1,dispersedMediumOptics:t,exactMass:null,...n};return Object.defineProperty(e,"__ulgActiveBorrowCount",{configurable:!0,enumerable:!1,get(){return r.activeBorrowCount+r.exactMassActiveReadCount},set(t){let n=Math.max(0,Math.floor(Number(t)||0)-r.exactMassActiveReadCount);if(r.admissionClosed&&n>r.activeBorrowCount)throw Error(`SPH particle source borrow admission is closed`);r.activeBorrowCount=n,Oo(e,r)}}),r.borrowAccessors=Object.getOwnPropertyDescriptor(e,`__ulgActiveBorrowCount`),Y.set(e,r),r}function Oo(e,t){if(!(t.activeBorrowCount+t.exactMassActiveReadCount!==0||t.destroyed)&&!(t.destroyRequested&&Eo(e,t)!==!0)&&t.deferredCleanups?.size>0){let e=[...t.deferredCleanups];t.deferredCleanups.clear();for(let n of e)try{n()}catch(e){t.deferredCleanupError=e}}}function ko(e,t){if(!Ao(e,t))return!1;Y.delete(e);try{return delete e.__ulgActiveBorrowCount}catch{return!1}}function Ao(e,t){return!!(t&&Y.get(e)===t&&t.activeBorrowCount===0&&t.exactMassActiveReadCount===0&&!t.destroyRequested&&!t.destroyed&&!(t.deferredCleanups?.size>0))}function jo(e,t,{sourceSphUpload:n,createSidecar:r,registerParentRollback:i=null,destroySidecarOnFailure:a=!0}={}){let o=vo(n),s=yo(n,e),c=Y.get(n)??null,l=()=>{let t=yo(n,e);return!!(s&&t&&t.device===s.device&&t.stateBuffer===s.stateBuffer&&t.thermoBuffer===s.thermoBuffer&&t.identityBuffer===s.identityBuffer&&t.particleCount===s.particleCount&&t.topologyEpoch===s.topologyEpoch&&t.identityRevision===s.identityRevision)},u=({requirePublicAbsence:e=!1}={})=>{let t=Y.get(n)??null;return!!(t===c&&l()&&(!t||t.destroyed!==!0&&t.destroyRequested!==!0&&t.dispersedMediumOptics==null)&&(!e||!Wa(n)))},d=!!(c&&c.destroyed!==!0&&c.destroyRequested!==!0&&c.dispersedMediumOptics==null&&$(n,c,e));if(!o||!s||!n?.stateBuffer||!n?.thermoBuffer||c&&!d||Wa(n))throw TypeError(`SPH dispersed-medium initial attachment requires one live exact sidecar-free particle source`);let f=new Map(za.map(e=>[e,Object.getOwnPropertyDescriptor(n,e)??null])),p=null,m=null,h=!1,g=!1,_=!1,v=!1,y=()=>{if(v)return!0;let e=!0;_&&p&&(Z.get(p)?.owner===n?Z.delete(p):e=!1),g&&m?m.dispersedMediumOptics?.upload===p?m.dispersedMediumOptics=null:m.dispersedMediumOptics!=null&&(e=!1):h&&m&&!ko(n,m)&&(e=!1);for(let t of za){let r=f.get(t);try{r?Object.defineProperty(n,t,r):delete n[t]}catch{e=!1}}return v=e,e};try{if(p=r({particleLineage:o,stateBuffer:n.stateBuffer,thermoBuffer:n.thermoBuffer}),i!=null){if(typeof i!=`function`)throw TypeError(`SPH dispersed-medium parent rollback registrar must be a function`);i(y)}if(!u({requirePublicAbsence:!0}))throw TypeError(`SPH dispersed-medium attachment source changed while its child was being created`);Object.assign(n,{dispersedMediumOptics:p,dispersedMediumOpticsAuthority:p.authority,dispersedMediumOpticsBuffer:p.buffer,dispersedMediumOpticsRowCount:p.rowCount,dispersedMediumOpticsRowStrideFloats:p.rowStrideFloats,dispersedMediumOpticsBufferByteLength:p.bufferByteLength,ownsDispersedMediumOpticsBuffer:!0});let t=So(n,e,{requireNewOwnerEligible:!0});if(!t)throw TypeError(`SPH dispersed-medium initial attachment did not authenticate its exact source family`);if(!u())throw TypeError(`SPH dispersed-medium attachment source changed before private publication`);if(d?(m=c,m.dispersedMediumOptics=t,g=!0):(m=Do(n,t),h=!!m),!m)throw TypeError(`SPH dispersed-medium initial attachment could not seed its private parent record`);let a=Z.get(p);if(!Ha(n,t))throw TypeError(`SPH dispersed-medium initial attachment conflicts with its private owner state`);return _=!a&&Z.get(p)?.owner===n,p}catch(e){try{y()}catch{}if(a)try{ia(p)}catch{}throw e}}function Mo(e,t,{sourceSphUpload:n,label:r=null}={}){return jo(e,t,{sourceSphUpload:n,createSidecar:({particleLineage:n,stateBuffer:i,thermoBuffer:a})=>bo(e,t,{label:r,particleLineage:n,stateBuffer:i,thermoBuffer:a})})}function No(e,t,n,r=null){let i=Object.freeze(Object.create(null)),a=null,o=null,s=!1,c=()=>{if(s)return a;let t=r?.sourceSphUpload??null,n=yo(t,e);return o=t,a=n?Object.freeze({particleCount:n.particleCount,topologyEpoch:n.topologyEpoch,identityRevision:n.identityRevision,identityBuffer:n.identityBuffer,stateBuffer:n.stateBuffer,thermoBuffer:n.thermoBuffer}):null,s=!0,a},l=Object.create(null);return Object.defineProperties(l,{device:{enumerable:!0,value:e},outputBuffer:{enumerable:!0,value:n},particleLineage:{enumerable:!0,get:c},particleSourceFamily:{enumerable:!0,get:c},particleSourceFamilyRegistrar:{enumerable:!0,value:i},publish:{enumerable:!0,value({upload:t,registerPublicationRollback:n}){let r=o;if(!s||!a)throw TypeError(`SPH dispersed-medium producer adoption requires one exact live particle source`);let c=!1;return n(()=>c?Fa.get(t)===i?(Fa.delete(t),c=!1,!0):!1:!0),Fa.set(t,i),c=!0,jo(e,null,{sourceSphUpload:r,createSidecar:()=>t,registerParentRollback:n,destroySidecarOnFailure:!1})}}}),Ji(t,l).adoptedOutput}function Po(e){if(!e||typeof e!=`object`||e.destroyed===!0)return!1;let t=Y.get(e);if(t)return!!(t.destroyed!==!0&&t.admissionClosed!==!0&&Jo(e,t)&&$(e,t));if(qo(e)||Wa(e))return!1;let n=So(e,null,{requireNewOwnerEligible:!0});return n===!1?!1:!!Do(e,n)}function Fo(e=null){let t=e?.sourceSphUpload??null,n=Y.get(t)??null,r=n?.dispersedMediumOptics??null,i=r?.upload??null,a=i?Fa.get(i)??null:null,o=i?Z.get(i)??null:null;if(!n||n.destroyed||n.destroyRequested||!r||!i||!a||!o||La.has(i))throw TypeError(`SPH dispersed-medium topology-stable continuation requires one exact live private parent, child, and registrar`);let s=o.owner,c=o.generation,l=r.ownsBuffer;La.add(i);let u=()=>!!(Y.get(t)===n&&n.destroyed!==!0&&n.destroyRequested!==!0&&n.dispersedMediumOptics===r&&Fa.get(i)===a&&Z.get(i)===o&&o.owner===s&&o.generation===c&&r.ownsBuffer===l&&$(t,n,n.device)&&ea(i));try{if(!u())throw TypeError(`SPH dispersed-medium topology-stable continuation authority is no longer live`);let t=e?.device??null,r=e?.sourceStateBuffer??null,o=e?.sourceThermoBuffer??null,s=e?.targetStateBuffer??null,c=e?.targetThermoBuffer??null;if(t!==n.device||!u())throw TypeError(`SPH dispersed-medium topology-stable continuation requires the exact live parent device`);let l=Object.freeze({particleCount:n.particleCount,topologyEpoch:n.topologyEpoch,identityRevision:n.identityRevision,identityBuffer:n.identityBuffer}),d=Object.freeze({...l,stateBuffer:r,thermoBuffer:o}),f=Object.freeze({...l,stateBuffer:s,thermoBuffer:c});return $i(i,Object.freeze({registrar:a,sourceFamily:d,targetFamily:f}))}finally{La.delete(i)}}function Io(e=null){let t=e?.sourceSphUpload??null,n=Y.get(t)??null,r=n?.dispersedMediumOptics??null,i=r?.upload??null,a=i?Fa.get(i)??null:null,o=i?Z.get(i)??null:null;if(!n||n.destroyed||n.destroyRequested||n.activeBorrowCount!==0||!r||!i||!a||!o||o.owner!==t||r.ownsBuffer!==!0||La.has(i))throw TypeError(`SPH dispersed-medium topology-epoch transition requires one exact unborrowed owning parent and child`);let s=o.generation;La.add(i);let c=null,l=!1,u=!1,d=null,f=n.topologyEpoch,p=Object.freeze({particleCount:n.particleCount,topologyEpoch:f,identityRevision:n.identityRevision,identityBuffer:n.identityBuffer,stateBuffer:n.stateBuffer,thermoBuffer:n.thermoBuffer});try{let m=e?.device??null,h=e?.targetTopologyEpoch,g=t?.topologyEpoch;if(d=Object.getOwnPropertyDescriptor(t,`topologyEpoch`)??null,m!==n.device||!Number.isSafeInteger(f)||f<0||f>=4294967295||!Number.isSafeInteger(h)||h!==f+1||g!==f&&g!==h||!d||!Object.prototype.hasOwnProperty.call(d,`value`)||d.writable!==!0||Y.get(t)!==n||n.activeBorrowCount!==0||n.dispersedMediumOptics!==r||Fa.get(i)!==a||Z.get(i)!==o||o.owner!==t||o.generation!==s||r.ownsBuffer!==!0||!Co(t,n,m)||!ea(i))throw TypeError(`SPH dispersed-medium topology-epoch transition requires exact source or target stamp observation with no other parent drift`);u=!0,c=Yi(i,{registrar:a,sourceFamily:p,targetTopologyEpoch:h}),Object.defineProperty(t,"topologyEpoch",{...d,value:h}),n.topologyEpoch=h,r.topologyEpoch=h,l=!0;let _=Object.freeze({...p,topologyEpoch:h});if(!$(t,n,m)||!Xi(c.witness,{upload:i,sourceFamily:p,targetFamily:_}))throw TypeError(`SPH dispersed-medium topology-epoch transition failed exact post-publication authentication`);let v=Object.freeze({schema:Ba,status:`sph-particle-dispersed-medium-optics-topology-epoch-advanced`,particleCount:n.particleCount,identityRevision:n.identityRevision,sourceTopologyEpoch:f,targetTopologyEpoch:h,childTransitionWitness:c.witness,rollback:null}),y={active:!0,receipt:v,sourceSphUpload:t,sourceRecord:n,privateSidecar:r,childUpload:i,device:m,registrar:a,ownershipState:o,sourceOwnershipGeneration:s,sourceFamily:p,targetFamily:_,sourceTopologyEpoch:f,targetTopologyEpoch:h,topologyDescriptor:d,childTransition:c},b=()=>!!(y.active&&Y.get(t)===n&&n.destroyed!==!0&&n.destroyRequested!==!0&&n.activeBorrowCount===0&&n.dispersedMediumOptics===r&&Fa.get(i)===a&&Z.get(i)===o&&o.owner===t&&o.generation===s&&r.ownsBuffer===!0&&t.topologyEpoch===h&&$(t,n,m)&&Xi(c.witness,{upload:i,sourceFamily:p,targetFamily:_}));y.exactTargetStateStillLive=b;let x=!1,S=()=>x?!0:b()?(Object.defineProperty(t,"topologyEpoch",{...d,value:f}),n.topologyEpoch=f,r.topologyEpoch=f,c.rollback()===!0?(y.active=!1,x=!0,$(t,n,m)):(Object.defineProperty(t,"topologyEpoch",{...d,value:h}),n.topologyEpoch=h,r.topologyEpoch=h,!1)):!1,C=Object.freeze({...v,rollback:S});return y.receipt=C,Ra.set(C,y),C}catch(e){if(l){try{Object.defineProperty(t,"topologyEpoch",{...d,value:f})}catch{}n.topologyEpoch=f,r.topologyEpoch=f}else if(u&&t?.topologyEpoch!==f)try{Object.defineProperty(t,"topologyEpoch",{...d,value:f})}catch{}try{c?.rollback?.()}catch{}throw e}finally{La.delete(i)}}function Lo(e,{sourceSphUpload:t=null,device:n=null,targetTopologyEpoch:r=null}={}){let i=Ra.get(e)??null;try{return!!(i&&i.receipt===e&&i.sourceSphUpload===t&&i.device===n&&i.targetTopologyEpoch===r&&Object.isFrozen(e)&&e.schema===`peercompute.ulg.sph-particle-dispersed-medium-optics-topology-epoch-transition.v0`&&e.status===`sph-particle-dispersed-medium-optics-topology-epoch-advanced`&&e.particleCount===i.sourceRecord.particleCount&&e.identityRevision===i.sourceRecord.identityRevision&&e.sourceTopologyEpoch===i.sourceTopologyEpoch&&e.targetTopologyEpoch===i.targetTopologyEpoch&&e.childTransitionWitness===i.childTransition.witness&&e.rollback===i.receipt.rollback&&i.exactTargetStateStillLive?.())}catch{return!1}}function Ro({sourceSphUpload:e,targetSphUpload:t}={}){let n=Y.get(e),r=Y.get(t),i=n?.dispersedMediumOptics??null,a=i&&Z.get(i.upload);if(!n||n.destroyed||n.destroyRequested||!$(e,n)||!i||!a||!ea(i.upload))throw TypeError(`SPH dispersed-medium ownership transfer requires an exact live private source parent/child record`);let o=i.ownsBuffer,s=a.owner&&Y.get(a.owner);if(!s||s.destroyed||s.destroyRequested||s.dispersedMediumOptics?.upload!==i.upload||s.dispersedMediumOptics?.ownsBuffer!==!0||!$(a.owner,s)||o===!0!=(a.owner===e))throw TypeError(`SPH dispersed-medium ownership transfer requires one exact current private owner`);let c=null,l=null;try{if(!r){let e=xo(t,L(i.buffer),{requireNewOwnerEligible:!0});if(!e||e.upload!==i.upload||e.authority!==i.authority||e.buffer!==i.buffer||e.rowCount!==i.rowCount||e.rowStrideFloats!==i.rowStrideFloats||e.bufferByteLength!==i.bufferByteLength||e.identityBuffer!==i.identityBuffer||e.particleCount!==i.particleCount||e.topologyEpoch!==i.topologyEpoch||e.identityRevision!==i.identityRevision||e.ownsBuffer!==!1)throw TypeError(`SPH dispersed-medium ownership transfer requires an exact borrowed topology-stable target family`);c=$i(i.upload,{registrar:Fa.get(i.upload),sourceFamily:i,targetFamily:e});let n=So(t,L(i.buffer),{requireNewOwnerEligible:!0});if(!n)throw TypeError(`SPH dispersed-medium continuation source-family registration did not authenticate the target parent`);if(r=Do(t,n),!r)throw TypeError(`SPH dispersed-medium continuation could not seed its private target parent record`);l=r}if(r.destroyed||r.destroyRequested||!$(t,r)||!r.dispersedMediumOptics||i.upload!==r.dispersedMediumOptics.upload||r.dispersedMediumOptics.ownsBuffer!==!1||!ea(i.upload))throw TypeError(`SPH dispersed-medium ownership transfer requires exact private parent/child records`)}catch(e){l&&ko(t,l);try{c?.rollback?.()}catch{}throw e}let u=r.dispersedMediumOptics,d=u.ownsBuffer,f=o===!0,p=a.owner,m=a.generation,h=f?t:p,g=Va(),_=f?!1:o,v=f?!0:d,y=!1,b=()=>{let n=!0;if(f){i.ownsBuffer=o,u.ownsBuffer=d;try{e.ownsDispersedMediumOpticsBuffer=o,t.ownsDispersedMediumOpticsBuffer=d}catch{n=!1}}l&&!ko(t,l)&&(n=!1);try{c?.rollback?.()===!1&&(n=!1)}catch{n=!1}return n},x=()=>{if(y)return!0;if(Z.get(i.upload)!==a||a.owner!==h||a.generation!==g||Y.get(e)!==n||Y.get(t)!==r||n.destroyed||n.destroyRequested||r.destroyed||r.destroyRequested||i.ownsBuffer!==_||u.ownsBuffer!==v||!$(e,n)||!$(t,r)||!ea(i.upload)||l&&!Ao(t,l))return!1;let s=!0;if(f){i.ownsBuffer=o,u.ownsBuffer=d;try{e.ownsDispersedMediumOpticsBuffer=o,t.ownsDispersedMediumOpticsBuffer=d}catch{s=!1}}a.owner=p,a.generation=m,l&&!ko(t,l)&&(s=!1);try{c?.rollback?.()===!1&&(s=!1)}catch{s=!1}return y=s,s};try{if(f&&(i.ownsBuffer=!1,u.ownsBuffer=!0,e.ownsDispersedMediumOpticsBuffer=!1,t.ownsDispersedMediumOpticsBuffer=!0),!$(e,n)||!$(t,r))throw TypeError(`SPH dispersed-medium ownership transfer publication drifted from its private records`);a.owner=h,a.generation=g}catch(e){try{b()}catch{}throw e}return Object.freeze({transferredOwnedBufferCount:+!!f,rollback:x})}function zo(e,t,{terminalSourceRetirement:n=!1}={}){if(typeof t!=`function`)return!1;let r=e&&Y.get(e);if(!r||r.destroyed||e.destroyed===!0)return!1;if(n===!0){r.admissionClosed=!0;let e=t;t=()=>{e(),$o(r)}}return r.activeBorrowCount+r.exactMassActiveReadCount===0?(t(),!0):(r.deferredCleanups??=new Set,r.deferredCleanups.add(t),!0)}function Bo(e,t,{initialStorageGeneration:n=null}={}){if(!e?.createBuffer||!e.queue?.writeBuffer)throw TypeError(`uploadSphGpuParticleBuffers requires a WebGPU-like device with queue.writeBuffer`);if(t?.schema!==`peercompute.ulg.sph-gpu-particle-buffer.v0`)throw TypeError(`uploadSphGpuParticleBuffers requires a packed SPH GPU particle buffer`);let r=Cr(t);r&&(t=r.packed);let i=st(t.phaseCarrierPlan,t.particleCount);if(r&&i&&Object.freeze(i),n!==null&&(!Number.isInteger(n)||n<1||n>4294967295||t.storageGeneration!=null&&t.storageGeneration!==n))throw TypeError(`Initial upload generation must agree with the cold source when declared`);let a=t.topologyEpoch;if(!Number.isSafeInteger(a)||a<0||a>4294967295)throw TypeError(`uploadSphGpuParticleBuffers requires an exact u32 topologyEpoch`);if(t.cpuIdentityStale===!0&&Za(t))throw TypeError(`uploadSphGpuParticleBuffers refuses a stale CPU identity mirror for arbitrary render domains`);let s=_o(e,`ulg-sph-material-bank-warm-input-rows`,t.materialPropertyBankWarmInputTable?.rows),c=_o(e,`ulg-sph-material-bank-particle-size-rows`,t.materialPropertyBankParticleSizeTable?.rows),l=go(e,`ulg-sph-particle-state`,t.state,{copySource:!0}),u=go(e,`ulg-sph-particle-thermo`,t.thermo,{copySource:!0}),d=t.identity instanceof Uint32Array?t.identity:new Uint32Array(t.particleCount*Mn),f=0;for(let e of d)f=Math.max(f,e);let p=go(e,`ulg-sph-particle-identity`,d,{copySource:!0});Aa.set(p,f);let m=null;try{if(t.dispersedMediumOptics!=null){if(t.dispersedMediumOptics.particleCount!==t.particleCount)throw RangeError(`dispersed-medium optics particle count must match the SPH particle buffer`);m=bo(e,t.dispersedMediumOptics,{particleLineage:{particleCount:t.particleCount,topologyEpoch:a,identityRevision:t.identityRevision,identityBuffer:p},stateBuffer:l,thermoBuffer:u})}}catch(e){throw l.destroy?.(),u.destroy?.(),p.destroy?.(),s?.destroy?.(),c?.destroy?.(),e}let h={schema:o,status:`webgpu-uploaded`,sourceSchema:t.schema,particleCount:t.particleCount,storageGeneration:n??(Number.isInteger(Number(t.storageGeneration))&&Number(t.storageGeneration)>0?Number(t.storageGeneration):null),physicsTick:t.physicsTick??null,physicsSubstep:t.physicsSubstep??null,positionEpoch:t.positionEpoch??null,topologyEpoch:a,chartEpoch:t.chartEpoch??null,levelEpoch:t.levelEpoch??null,supportEpoch:t.supportEpoch??null,stateStrideBytes:t.stateStrideBytes,thermoStrideBytes:t.thermoStrideBytes,stateBufferByteLength:Math.max(4,t.state.byteLength),thermoBufferByteLength:Math.max(4,t.thermo.byteLength),identitySchema:t.identitySchema??`peercompute.ulg.sph-gpu-particle-identity-buffer.v0`,identityStrideBytes:t.identityStrideBytes??Mn*Uint32Array.BYTES_PER_ELEMENT,identityRequired:Za(t),identityRevision:t.identityRevision??null,identityBufferByteLength:Math.max(Uint32Array.BYTES_PER_ELEMENT,t.particleCount*Mn*Uint32Array.BYTES_PER_ELEMENT),stateBuffer:l,thermoBuffer:u,identityBuffer:p,identityValueMax:f,renderDomainKeys:{...t.renderDomainKeys||{}},phaseCarrierPlan:i,dispersedMediumOptics:m,dispersedMediumOpticsAuthority:m?.authority??null,dispersedMediumOpticsBuffer:m?.buffer??null,dispersedMediumOpticsRowCount:m?.rowCount??0,dispersedMediumOpticsRowStrideFloats:m?.rowStrideFloats??0,dispersedMediumOpticsBufferByteLength:m?.bufferByteLength??0,materialPropertyBankWarmInputBuffer:s,materialPropertyBankParticleSizeBuffer:c,materialPropertyBankWarmInputRowCount:t.materialPropertyBankWarmInputTable?.rowCount??0,materialPropertyBankParticleSizeRowCount:t.materialPropertyBankParticleSizeTable?.rowCount??0,ownsStateBuffer:!0,ownsThermoBuffer:!0,ownsIdentityBuffer:!0,ownsDispersedMediumOpticsBuffer:!!m,ownsMaterialPropertyBankWarmInputBuffer:!!s,ownsMaterialPropertyBankParticleSizeBuffer:!!c,scientificValidation:!1,sphValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1},g=So(h,e,{requireNewOwnerEligible:!0}),_=g===!1?null:Do(h,g);if(!_)throw Eo(h),TypeError(`SPH particle upload could not bind its exact dispersed-medium child authority`);if(!Ha(h,g))throw Eo(h,_),TypeError(`SPH particle upload could not bind its private dispersed-medium owner state`);if(r){let n=null,i=null;try{n=pe({device:e,format:r.format,...r.massWords?{massWords:r.massWords}:{massesKg:r.massesKg},provenance:{kind:`initial-conditions`,reference:r.reference}});let a=he({family:n,device:e}),o=Object.freeze({rowOffset:a.rowOffset,rowCount:a.rowCount});i=r.energyWords?Xo(e,r.energyWords):null;let s=i&&t.ledgerParcels?Wo(e,t.ledgerParcels,r.format):null;_.exactMass={family:n,read:a,range:o,identityOwners:{count:1,identityBuffer:p},retired:!1,energy:i?{owners:1,value:Zo(i,r.format,a.rowCount)}:null,parcels:s?{owners:1,value:s}:null,energyRowsStatus:r.energyRowsStatus,coldQuantitySeed:r.initialQuantities?r:null,sourceFields:Pa.map(e=>[e,h[e]])},Object.defineProperty(h,"exactMassInventory",{value:n,enumerable:!0}),Object.defineProperty(h,"exactMassInventoryRange",{value:o,enumerable:!0});for(let e of[l,u,p])X.add(e)}catch(e){throw n&&ue(n),i&&!_.exactMass&&i.destroy(),Eo(h,_),e}}return t.rigidBodies&&bn(p,vn(e,t.rigidBodies)),t.deformableSolidSurfaces&&En(p,Tn(e,t.deformableSolidSurfaces)),h}function Vo(e){let t=Y.get(e)?.exactMass;return t&&t.active!==!1&&!t.retired?t.parcels?.value??null:null}function Ho(e){let t=Y.get(e)?.exactMass,n=t&&t.active!==!1&&!t.retired?t.parcels:null;if(!n?.value)return null;n.owners++;let r=!1;return Object.freeze({parcels:n.value,release(){r||(r=!0,--n.owners===0&&(n.destroy??n.value.destroy)())}})}const Uo=`peercompute.ulg.sph-ledger-parcel-family.v1`;function Wo(e,t,n){let r=n.wordCount,i=t.parcels,a=i.length;if(t.schema!==`peercompute.ulg.sph-ledger-parcels.v1`||!a)throw TypeError(`Ledger parcels require the cold parcel declaration`);let o=new Float32Array(a*8),s=new Uint32Array(a*3*r);i.forEach((e,t)=>{if(o.set([...e.x,e.multiplicity,e.densityKgPerM3,e.hygroscopicity,0,e.dryRadiusM],t*8),e.dryMassWords?.length!==r)throw TypeError(`Ledger parcel dry mass words do not match the run format`);s.set(e.dryMassWords,t*3*r)});let c=(t,n)=>{let r=te(e.createBuffer({label:t,size:Math.max(16,n.byteLength),usage:ka.STORAGE|ka.COPY_SRC|ka.COPY_DST}),e);return e.queue.writeBuffer(r,0,n),r},l=c(`ulg-ledger-parcel-params`,o),u=c(`ulg-ledger-parcel-rows`,s),d=c(`ulg-ledger-parcel-sinks`,new Uint32Array(3*r));for(let e of[`vaporMaterialId`,`pressurePa`,`waterReferenceU0`])if(!Number.isFinite(t[e]))throw TypeError(`Ledger parcels require a finite ${e}`);return Object.freeze({schema:Uo,device:e,count:a,format:n,cellsPerAxis:t.cellsPerAxis,boxDimensionsM:Object.freeze([...t.boxDimensionsM]),vaporMaterialId:t.vaporMaterialId,pressurePa:t.pressurePa,waterReferenceU0:t.waterReferenceU0,paramsBuffer:l,ledgerBuffer:u,sinkBuffer:d,destroy(){l.destroy(),u.destroy(),d.destroy()}})}function Go(e){let t=Y.get(e)?.exactMass;return t&&t.active!==!1&&!t.retired?t.energy?.value??null:null}function Ko(e){let t=Y.get(e)?.exactMass;return t&&t.active!==!1&&!t.retired&&t.energy?.value?t.read?.buffer??null:null}function qo(e){return!!(e&&(Y.get(e)?.exactMass||`exactMassInventory`in e||`exactMassInventoryRange`in e||[`stateBuffer`,`thermoBuffer`,`identityBuffer`].some(t=>X.has(e[t]))))}function Jo(e,t){let n=t?.exactMass;if(!n)return!qo(e);let r=Object.getOwnPropertyDescriptor(e,`__ulgActiveBorrowCount`);return!n.retired&&e.exactMassInventory===n.family&&e.exactMassInventoryRange===n.range&&r?.get===t.borrowAccessors.get&&r?.set===t.borrowAccessors.set&&n.sourceFields.every(([t,n])=>e[t]===n)&&e.stateBuffer===t.stateBuffer&&e.thermoBuffer===t.thermoBuffer&&e.identityBuffer===t.identityBuffer&&e.particleCount===t.particleCount&&e.topologyEpoch===t.topologyEpoch&&e.identityRevision===t.identityRevision&&Qo(n.energy,{device:t.device,format:n.family.format,rowCount:t.particleCount})&&fe(n.read,{device:t.device,family:n.family,format:n.family.format,expectedGeneration:n.family.generation,rowOffset:n.range.rowOffset,rowCount:t.particleCount})}const Yo=`peercompute.ulg.exact-signed-energy-rows.v1`;function Xo(e,t){let n=t instanceof Uint32Array?t.length/ce:0,r=Number.isSafeInteger(n)&&n>0?ne(n)*Uint32Array.BYTES_PER_ELEMENT:0;if(r===0||r>(e.limits?.maxBufferSize??1/0)||r>(e.limits?.maxStorageBufferBindingSize??1/0))throw RangeError(`Initial exact energy rows exceed device capacity`);let i=te(e.createBuffer({label:`ulg-exact-energy-initial`,size:r,usage:ka.STORAGE|ka.COPY_DST|ka.COPY_SRC}),e);try{e.queue.writeBuffer(i,0,t)}catch(e){throw i.destroy(),e}return X.add(i),i}function Zo(e,t,n){return Object.freeze({schema:Yo,energyBuffer:e,format:t,rowCount:n})}function Qo(e,{device:t,format:n,rowCount:r}){let i=e?.value;return!e||i?.schema===`peercompute.ulg.exact-signed-energy-rows.v1`&&i.format===n&&i.rowCount===r&&n.wordCount===ce&&i.energyBuffer?.size===ne(r)*4&&L(i.energyBuffer)===t}function $o(e){let t=e?.exactMass;if(!t||t.retired)return;if(t.retired=!0,t.publicationBorrow){t.physicalRetirement=ns(t.publicationBorrow,{deferInBurst:!0}),t.physicalRetirement.catch(t=>{e.cleanupError=t});return}let n=t.privateRootSource&&--t.privateRootSource.owners===0?ns(t.privateRootSource.read,{deferInBurst:!0}):null;ue(t.family),me(t.read,t.queueOrderedRetirement===!0?{confirmed:!0}:{deferInBurst:!0}),t.quantities&&--t.quantities.owners===0&&t.quantities.value.quantityBuffer.destroy(),t.energy&&--t.energy.owners===0&&(X.delete(t.energy.value.energyBuffer),j(t.energy.value.energyBuffer)),t.parcels&&--t.parcels.owners===0&&(t.parcels.destroy??t.parcels.value.destroy)(),t.residentClock?.destroy(),t.finiteWall?.destroy(),t.reactionLineage&&--t.reactionLineage.owners===0&&t.reactionLineage.destroy(),t.residualHistory&&--t.residualHistory.owners===0&&t.residualHistory.destroy(),t.residentHistory&&--t.residentHistory.owners===0&&(t.residentHistory.read.release(),Promise.resolve(t.residentHistory.handle.destroyResidentProductMassBuffers()).catch(t=>{e.cleanupError=t})),--t.identityOwners.count===0&&t.identityOwners.borrowed!==!0&&t.identityOwners.identityBuffer.destroy(),t.releasePrivateSource?.(),t.retainedFamilies?(t.physicalRetirement=Promise.all([t.retainedFamilies.retire(),n]).then(()=>!0),t.physicalRetirement.catch(t=>{e.cleanupError=t})):n&&(t.physicalRetirement=n,n.catch(t=>{e.cleanupError=t}))}function es(e,t,{mlsMpmParticleUpload:n=null}={}){let r=Y.get(e);if(!r?.exactMass||r.exactMass.active===!1||r.device!==t||r.destroyRequested||!Po(e))throw TypeError(`Exact particle inventory requires its original live upload and row association`);let i=n==null?null:hs.get(n);if(n!=null&&(!i||i.closed||i.device!==t||i.target&&i.target!==e||i.particleCount!==r.particleCount||!bs(n,i)))throw TypeError(`Exact particle mechanics read requires its original live MLS owner`);let a=r.exactMass;if(!a.quantities&&a.coldQuantitySeed&&i?.coldMechanics){let e=jr(a.coldQuantitySeed,i.coldMechanics);if(e){if(e.words.byteLength>(t.limits?.maxBufferSize??1/0)||e.words.byteLength>(t.limits?.maxStorageBufferBindingSize??1/0))throw RangeError(`Initial exact particle quantities exceed device capacity`);let n=te(t.createBuffer({label:`ulg-exact-particle-initial-quantities`,size:e.words.byteLength,usage:ka.STORAGE|ka.COPY_DST|ka.COPY_SRC}),t);try{t.queue.writeBuffer(n,0,e.words)}catch(e){throw n.destroy(),e}a.quantities={owners:1,value:Object.freeze({quantityBuffer:n,quantityLayout:e.layout,format:e.format})},X.add(n),a.coldQuantitySeed=null}}let o=de(r.exactMass.read,{device:t});r.exactMassActiveReadCount++,i&&(i.readCount++,gs.add(i.physical.mechanicsBuffer));let s=Object.freeze({read:o,sourceSphUpload:e,particleCount:r.particleCount,topologyEpoch:r.topologyEpoch,identityRevision:r.identityRevision,quantities:r.exactMass.quantities?.value??null,energy:r.exactMass.energy?.value??null,residentClock:r.exactMass.residentClock?.clock??null,finiteWallState:r.exactMass.finiteWall?.state??null,reactionLineage:r.exactMass.reactionLineage?.value??null,residualHistory:r.exactMass.residualHistory?.value??null,residualMechanicsSource:r.exactMass.mechanicsSourceRead?.source??null,residentProductMass:r.exactMass.residentHistory?.handle??null,residentProductHistoryRead:r.exactMass.residentHistory?.read??null});return ja.set(s,{record:r,upload:e,mlsOwner:i,released:!1}),s}function ts(e,{device:t,sourceSphUpload:n}={}){if(!rs(e,{device:t,sourceSphUpload:n}))throw TypeError(`Exact particle read fork requires its original held physical source`);let r=ja.get(e),i=de(e.read,{device:t});r.record.exactMassActiveReadCount++,r.mlsOwner&&r.mlsOwner.readCount++;let a=Object.freeze({...e,read:i});return ja.set(a,{record:r.record,upload:r.upload,mlsOwner:r.mlsOwner,released:!1}),a}async function ns(e,t=void 0){let n=ja.get(e);if(!n)throw TypeError(`Exact particle read retirement requires the original handle`);return n.released?n.completion:(n.released=!0,n.completion=me(e.read,t).then(async()=>{if(n.record.exactMassActiveReadCount--,n.mlsOwner&&--n.mlsOwner.readCount===0){let e=[...n.mlsOwner.cleanups];n.mlsOwner.cleanups.clear();for(let t of e)try{t()}catch(e){n.mlsOwner.cleanupError=e}}return Oo(n.upload,n.record),await n.record.exactMass?.physicalRetirement,!0}),n.completion)}function rs(e,{device:t,sourceSphUpload:n}={}){let r=ja.get(e);try{r?.record.exactMass?.mechanicsSourceRead?.validate()}catch{return!1}try{r?.record.exactMass?.residentHistory?.read.validate()}catch{return!1}try{r?.record.exactMass?.residualHistory?.read.validate()}catch{return!1}return!!(r&&!r.released&&r.record.device===t&&r.upload===n&&!r.record.destroyed&&Jo(r.upload,r.record)&&(!r.mlsOwner||bs(r.mlsOwner.upload,r.mlsOwner))&&fe(e.read,{device:t,family:r.record.exactMass.family,format:e.read.format,expectedGeneration:e.read.generation,rowOffset:r.record.exactMass.read.rowOffset,rowCount:r.record.particleCount}))}async function is({device:e,source:t,includeEnergy:n=!1}={}){if(typeof n!=`boolean`)throw TypeError(`Residual energy enrollment must be an explicit boolean`);let{borrowSchroederResidualMechanicsSource:r}=await import(`./schroederResidualMechanicsSourceGpu-DgnvxbEP.js`),{createSphExactMassInventoryFromResidualMechanicsWebGpu:i}=await import(`./sphExactMassInventoryGpu-BpmFc0xl.js`).then(e=>e.c);if(Na.has(t))throw TypeError(`Residual mechanics source already has a physical owner`);let a=r(t,{device:e});Na.add(t);let o=null,s=null,c=null;try{if(a.carrier.quantities)throw TypeError(`Residual mechanics requires canonical ledger quantities`);if(o=await i({device:e,sourceRead:a}),a.validate(),s=he({family:o,device:e}),n){let{createSphResidualMechanicsEnergyBuffer:t}=await import(`./sphResidualMechanicsEnergyGpu-BYb0vxWC.js`);c=t({device:e,sourceRead:a}),X.add(c)}let r=Object.freeze({rowOffset:s.rowOffset,rowCount:s.rowCount}),l={...t.sphParticleUpload,ownsStateBuffer:!1,ownsThermoBuffer:!1,ownsIdentityBuffer:!1},u={...t.mlsMpmParticleUpload,ownsMechanicsBuffer:!1},d=Do(l,null);if(!d)throw TypeError(`Residual mechanics source could not bind its particle lifecycle`);return Object.defineProperty(l,"exactMassInventory",{value:o,enumerable:!0}),Object.defineProperty(l,"exactMassInventoryRange",{value:r,enumerable:!0}),d.exactMass={family:o,read:s,range:r,retired:!1,mechanicsOnly:!0,mechanicsSourceRead:a,energy:c?{owners:1,value:Zo(c,s.format,t.particleCount)}:null,identityOwners:{count:1,identityBuffer:l.identityBuffer,borrowed:!0},releasePrivateSource:()=>a.release(),sourceFields:Pa.map(e=>[e,l[e]])},ys(u,l,e),Object.freeze({sphParticleUpload:l,mlsMpmParticleUpload:u,sphParticleState:t.sphParticleState,mlsMpmParticleState:t.mlsMpmParticleState,source:t,physicalPublicationAdmitted:!1,destroy(){Ns(u),Fs(l)}})}catch(n){throw c?.destroy(),s&&await me(s),o&&ue(o),await e.queue.onSubmittedWorkDone(),a.release(),Na.delete(t),n}}function as(e,{device:t}={}){let n=ja.get(e)?.record.exactMass;if(!n?.mechanicsOnly||!rs(e,{device:t,sourceSphUpload:e.sourceSphUpload}))throw TypeError(`Residual transport requires its original combined mechanics source`);return n.mechanicsSourceRead.validate(),n.mechanicsSourceRead}function os(e,t,{mechanicsBuffers:n=[]}={}){if(!rs(e,{device:e?.read?.device,sourceSphUpload:e?.sourceSphUpload}))throw TypeError(`Invalid exact particle read`);for(let n of t){if(L(n)!==e.read.device)throw TypeError(`Exact derived buffer has a foreign device`);X.add(n)}for(let t of n){if(L(t)!==e.read.device)throw TypeError(`Exact derived mechanics has a foreign device`);gs.add(t)}}async function ss(e,t,{device:n}={}){let{resolveSchroederSpatialReactionPlacementDestinationRead:r}=await import(`./schroederSpatialReactionPlacementEpochGpu-D4V2paiO.js`).then(e=>e.v);r(e,{device:n});for(let e of t)if(L(e)!==n)throw TypeError(`Exact placement derived buffer has a foreign device`);for(let e of t)X.add(e)}async function cs(e,t,{device:n}={}){let{resolveResidentProductExactHistoryLayout:r}=await import(`./sphMlsMpmGpuStep-DVMGO4CH.js`).then(e=>e.d);if(!r(e,{device:n}))throw TypeError(`Exact history derivation requires its original live owner`);for(let e of t)if(L(e)!==n)throw TypeError(`Exact history derived buffer has a foreign device`);for(let e of t)X.add(e)}async function ls({closure:e,claim:t,nextParticleUploads:n,spatialPublicationPlan:r=null}={}){let i=await import(`./sphMlsMpmPostMechanicsClosure-Oe-neFlS.js`).then(e=>e.w);if(!i.validateMlsMpmPostMechanicsContinuationClaim(e,t,{nextParticleUploads:n}))throw TypeError(`Exact inventory continuation requires the original closure claim and envelope`);let a=n.sphParticleUpload,o=Y.get(a);if(o?.exactMass){let n=Ma.get(e);if(n?.target!==a||n?.claim!==t||(o.exactMass.spatialPublicationPlan??null)!==r||!Jo(a,o))throw TypeError(`Exact continuation was replaced`);return a.exactMassInventory}let s=i.resolveMlsMpmPostMechanicsExactMassContinuation(e,t,n),c=r==null?null:await import(`./schroederSpatialSuccessorSourceFamily-CXrcoMaS.js`).then(e=>e.d);if(s.transaction!=null&&r==null)throw TypeError(`Exact spatial continuation requires its original publication plan`);if(c&&!c.validateSchroederSpatialExactMassPreparation(r,{closure:e,claim:t,nextParticleUploads:n,transaction:s.transaction,generation:s.generation}))throw TypeError(`Exact spatial continuation has no authenticated final epoch transition`);let l=Cs({target:a,existing:o,capture:s,stateBuffer:t.stateBuffer,thermoBuffer:t.thermoBuffer,spatial:c,spatialPublicationPlan:r});return ys(n.mlsMpmParticleUpload,a,s.sourceRead.read.device),Ma.set(e,{target:a,claim:t}),i.releaseMlsMpmPostMechanicsExactMassCapture(e),l}async function us({closure:e,claim:t,nextParticleUploads:n,retireOwner:r}){let i=await import(`./sphMlsMpmPostMechanicsClosure-Oe-neFlS.js`).then(e=>e.w),a=i.resolveMlsMpmChainPrivateExactMassContinuation(e,t,n);if(typeof r!=`function`||!a.residentClock)throw TypeError(`Private chain requires its clock and retirement owner`);let o=n.sphParticleUpload;if(Ma.has(e))throw TypeError(`Private chain already has an owner`);let s=ja.get(a.sourceRead),c=s?.record,l=s?.mlsOwner;if(!c||!l)throw TypeError(`Private chain lost its original auxiliary owners`);let u=null,d=null;a.residentProductMass&&(c.exactMass.residentHistory?.handle===a.residentProductMass?u=c.exactMass.residentHistory:(d=(await import(`./sphMlsMpmGpuStep-DVMGO4CH.js`).then(e=>e.d)).acquireResidentProductHistoryRead(a.residentProductMass,{device:c.device}),u={owners:0,handle:a.residentProductMass,read:d})),a={...a,residentHistoryHolder:u};let f,p;try{p=c.exactMass.privateRootSource??{read:ts(a.sourceRead,{device:c.device,sourceSphUpload:s.upload}),owners:0},f=Cs({target:o,existing:Y.get(o),capture:a,stateBuffer:t.stateBuffer,thermoBuffer:t.thermoBuffer,privateChain:!0})}catch(e){throw d?.release(),p?.owners===0&&await ns(p.read),e}ys(n.mlsMpmParticleUpload,o,c.device),c.activeBorrowCount++,l.readCount++;let m=Y.get(o).exactMass;m.privateRootSource=p,p.owners++,m.retainedFamilies=i.transferMlsMpmChainPrivatePhysicalFamilies(e,t,n),m.retireOwner=r;let h=!1;return m.releasePrivateSource=()=>{if(!h){if(h=!0,c.activeBorrowCount--,--l.readCount===0){let e=[...l.cleanups];l.cleanups.clear();for(let t of e)try{t()}catch(e){l.cleanupError=e}}Oo(s.upload,c)}},Ma.set(e,{target:o,claim:t}),f}async function ds({closure:e,claim:t,nextParticleUploads:n,spatialPublicationPlan:r}){let i=await import(`./schroederSpatialChainPublicationGpu-twiulYME.js`).then(e=>e.t),a=await import(`./schroederSpatialSuccessorSourceFamily-CXrcoMaS.js`).then(e=>e.d),o=i.resolveSchroederSpatialChainPublication(t,{closure:e,nextParticleUploads:n});if(!a.validateSchroederSpatialExactMassPreparation(r,{closure:e,claim:t,nextParticleUploads:n,transaction:o.transaction,generation:o.generation}))throw TypeError(`Chain publication requires its original spatial preparation`);let s=ja.get(o.publicationRead),c=s?.record,l=c?.exactMass,u=n.sphParticleUpload,d=n.mlsMpmParticleUpload;if(!l||Y.has(u)||u.stateBuffer!==c.stateBuffer||u.thermoBuffer!==c.thermoBuffer||u.identityBuffer!==c.identityBuffer||u.particleCount!==c.particleCount||u.phaseCarrierPlan!==s.upload.phaseCarrierPlan||d.mechanicsBuffer!==s.mlsOwner?.physical.mechanicsBuffer||u.ownsStateBuffer!==!1||u.ownsThermoBuffer!==!1||u.ownsIdentityBuffer!==!1||d.ownsMechanicsBuffer!==!1||Wa(u))throw TypeError(`Chain publication changed its retained physical family`);let f=Do(u,null);if(!f)throw TypeError(`Chain publication has no compatible particle lifecycle`);return Object.defineProperty(u,"exactMassInventory",{value:l.family,enumerable:!0}),Object.defineProperty(u,"exactMassInventoryRange",{value:l.range,enumerable:!0}),f.exactMass={family:l.family,read:o.publicationRead.read,range:l.range,quantities:l.quantities,energy:l.energy,parcels:l.parcels,residentClock:l.residentClock,finiteWall:l.finiteWall,reactionLineage:l.reactionLineage,residualHistory:l.residualHistory,residentHistory:l.residentHistory,identityOwners:l.identityOwners,mechanicsOnly:l.mechanicsOnly,mechanicsSourceRead:l.mechanicsSourceRead,privateRootSource:l.privateRootSource,publicationBorrow:o.takePublicationRead(),retired:!1,active:!1,sourceFields:Pa.map(e=>[e,u[e]]),spatialPublicationPlan:r,validateSpatialCommit:a.validateSchroederSpatialExactMassCommitPlan,validateSpatialPublication:a.validateSchroederSpatialExactMassPublicationWindow},ys(d,u,c.device),l.family}async function fs({closure:e,claim:t,nextParticleUploads:n}){if(!(await import(`./sphMlsMpmPostMechanicsClosure-Oe-neFlS.js`).then(e=>e.w)).validateMlsMpmChainPrivateContinuationClaim(e,t,{nextParticleUploads:n})||Ma.get(e)?.claim!==t)throw TypeError(`Private predecessor release requires its original claim`);let r=Y.get(n.sphParticleUpload)?.exactMass;if(!r)throw TypeError(`Private continuation lost its particle owner`);return r.releasePrivateSource?.(),!0}function ps(e){let t=Y.get(e)?.exactMass;return!(!t||t.publicationBorrow||t.privateRootSource&&t.privateRootSource.owners<=1)}async function ms({closure:e,claim:t,nextParticleUploads:n,queueOrdered:r=!1}){if(!(await import(`./sphMlsMpmPostMechanicsClosure-Oe-neFlS.js`).then(e=>e.w)).validateMlsMpmChainPrivateRetirement(e,t,n)||Ma.get(e)?.claim!==t)throw TypeError(`Private retirement requires its original claim`);let i=Y.get(n.sphParticleUpload)?.exactMass;if(!i)throw TypeError(`Private continuation lost its particle owner`);r===!0&&(i.queueOrderedRetirement=!0),i.retireOwner=null,Ns(n.mlsMpmParticleUpload),Fs(n.sphParticleUpload),i.releasePrivateSource?.(),i.retired&&i.retainedFamilies&&(i.physicalRetirement??=i.retainedFamilies.retire()),await i.physicalRetirement}const hs=new WeakMap,gs=new WeakSet;async function _s(e){let t=(await import(`./schroederFusedFineSubstepGpu-JOzZQKDQ.js`).then(e=>e.L)).resolveSchroederFusedTerminalExactMassContinuation(e),n=t.nextParticleUploads.sphParticleUpload,r=Y.get(n);if(r?.exactMass){if(Ma.get(e)?.target!==n||!Jo(n,r))throw TypeError(`Exact private terminal owner was replaced`);return r.exactMass.family}let i=Cs({target:n,existing:r,capture:t,stateBuffer:t.stateBuffer,thermoBuffer:t.thermoBuffer,preserveEnergy:!0});return ys(t.nextParticleUploads.mlsMpmParticleUpload,n,t.sourceRead.read.device),Y.get(n).exactMass.retireOwner=t.retireOwner,Ma.set(e,{target:n}),ns(es(n,t.sourceRead.read.device),{deferInBurst:!0}),i}async function vs(e){let t=(await import(`./sphMlsMpmGpuStep-DVMGO4CH.js`).then(e=>e.d)).resolveMlsMpmFusedSequenceExactMassContinuation(e),n=t.nextParticleUploads.sphParticleUpload,r=Cs({target:n,existing:Y.get(n),capture:t,stateBuffer:t.stateBuffer,thermoBuffer:t.thermoBuffer}),i=t.nextParticleUploads.mlsMpmParticleUpload;ys(i,n,t.sourceRead.read.device);let a=es(n,t.sourceRead.read.device);return t.completion.then(()=>ns(a,{deferInBurst:!0})),r}function ys(e,t,n){let r=[`schema`,`status`,`particleCount`,`mechanicsBuffer`,`mechanicsStrideBytes`,`storageGeneration`,`bufferFamilyGeneration`,`physicsTick`,`physicsSubstep`,`positionEpoch`,`topologyEpoch`,`chartEpoch`,`levelEpoch`,`supportEpoch`].map(t=>[t,e[t]]);hs.set(e,{upload:e,fields:r,target:t,device:n,particleCount:e.particleCount,closed:!1,readCount:0,cleanups:new Set,transferredAuxiliaries:new Set,physical:Object.freeze({mechanicsBuffer:e.mechanicsBuffer,materialPropertyBankWarmInputBuffer:e.materialPropertyBankWarmInputBuffer,materialPropertyBankParticleSizeBuffer:e.materialPropertyBankParticleSizeBuffer})}),t&&gs.add(e.mechanicsBuffer)}function bs(e,t){return t.fields.every(([t,n])=>{let r=Object.getOwnPropertyDescriptor(e,t);return(!r||Object.hasOwn(r,`value`))&&r?.value===n})}function xs(e,t){let n=hs.get(e);if(!n){if(gs.has(e?.mechanicsBuffer))throw TypeError(`Exact mechanics retirement requires its original upload`);return!1}if(e.mechanicsBuffer!==n.physical.mechanicsBuffer)throw TypeError(`Exact mechanics owner was replaced`);let r=Y.get(n.target);if(Is(r))return!0;let i=Object.freeze({...n.physical,ownsMechanicsBuffer:e.ownsMechanicsBuffer!==!1&&!r?.exactMass?.retainedFamilies?.buffers.has(n.physical.mechanicsBuffer),ownsMaterialPropertyBankWarmInputBuffer:e.ownsMaterialPropertyBankWarmInputBuffer,ownsMaterialPropertyBankParticleSizeBuffer:e.ownsMaterialPropertyBankParticleSizeBuffer}),a=()=>(n.retirementStarted=!0,t({...i,ownsMaterialPropertyBankWarmInputBuffer:i.ownsMaterialPropertyBankWarmInputBuffer!==!1&&!n.transferredAuxiliaries.has(i.materialPropertyBankWarmInputBuffer),ownsMaterialPropertyBankParticleSizeBuffer:i.ownsMaterialPropertyBankParticleSizeBuffer!==!1&&!n.transferredAuxiliaries.has(i.materialPropertyBankParticleSizeBuffer)}));return n.closed=!0,n.target?zo(n.target,a,{terminalSourceRetirement:!0})||a():n.readCount?n.cleanups.add(a):a(),!0}function Ss(e,t){let n=hs.get(e),r=hs.get(t);if(!n||!r){if(n?.closed)throw TypeError(`Retiring exact mechanics auxiliaries require an authenticated successor`);return null}if(n.device!==r.device||r.closed||n.retirementStarted)throw TypeError(`Exact mechanics auxiliary ownership cannot transfer from a retired owner`);let i=[];for(let[a,o]of[[`materialPropertyBankWarmInputBuffer`,`ownsMaterialPropertyBankWarmInputBuffer`],[`materialPropertyBankParticleSizeBuffer`,`ownsMaterialPropertyBankParticleSizeBuffer`]]){let s=n.physical[a];if(e[a]!==s||t[a]!==s||r.physical[a]!==s)throw TypeError(`Exact mechanics auxiliary transfer changed its physical allocation`);if(s&&e[o]!==!1){if(n.transferredAuxiliaries.has(s))throw TypeError(`Exact mechanics auxiliary allocation already transferred`);i.push(s)}}for(let e of i)n.transferredAuxiliaries.add(e);let a=!1;return Object.freeze({rollback(){if(a)return!0;if(n.retirementStarted||r.closed||i.some(e=>r.transferredAuxiliaries.has(e)))throw TypeError(`Exact mechanics auxiliary transfer can no longer roll back`);for(let e of i)n.transferredAuxiliaries.delete(e);return a=!0,!0}})}function Cs({target:e,existing:t,capture:n,stateBuffer:r,thermoBuffer:i,spatial:a=null,spatialPublicationPlan:o=null,privateChain:s=!1,preserveEnergy:c=!1}){let l=ja.get(n.sourceRead),u=l?.record,d=u?.exactMass?.mechanicsSourceRead?.source??null;if(u?.exactMass?.mechanicsOnly){let t=d?.phaseLayout,r=ja.get(u.exactMass.mechanicsSourceRead.carrier)?.record.exactMass;if(!s||!t||n.residualPhasePlan!==t.plan||!n.residualPhaseValidationBuffer||!n.residentClock||!n.exactEnergy||!n.carrierMassRead||e.particleCount!==t.particleCount||e.phaseCarrierPlan?.phaseLaneCount!==4||e.phaseCarrierPlan?.phaseLaneStride!==t.lineageCount||e.phaseCarrierPlan?.lineageCapacity!==t.lineageCount||!r||r.parcels||r.finiteWall||r.residentClock||r.reactionLineage||r.residentHistory)throw TypeError(`Residual mechanics projection requires a complete private phase closure and represented auxiliary state`)}if(!u||!rs(n.sourceRead,{device:u.device,sourceSphUpload:l.upload})||e.particleCount!==u.particleCount||e.identityBuffer!==u.identityBuffer||e.identityRevision!==u.identityRevision||!a&&!s&&e.topologyEpoch!==u.topologyEpoch||e.stateStrideBytes!==l.upload.stateStrideBytes||e.thermoStrideBytes!==l.upload.thermoStrideBytes||e.identityStrideBytes!==l.upload.identityStrideBytes||t&&!$(e,t,u.device)||!t&&Wa(e)){let t=[`particleCount`,`identityBuffer`,`identityRevision`].filter(t=>e[t]!==u?.[t]),n=[`stateStrideBytes`,`thermoStrideBytes`,`identityStrideBytes`].filter(t=>e[t]!==l?.upload[t]);throw TypeError(`Exact inventory continuation changed its retained row association (${[...t,...n].join(`,`)||`source ownership or optics`})`)}let f=n.carrierMassRead??n.sourceRead.read,p=f.family,m=n.carrierMassRead?Object.freeze({rowOffset:f.rowOffset,rowCount:f.rowCount}):u.exactMass.range,h=n.exactQuantities;if(f.rowCount!==e.particleCount||h&&(typeof n.transferExactQuantities!=`function`||h.quantityLayout.rowCount!==e.particleCount||h.format!==f.format||h.quantityBuffer.size!==h.quantityLayout.wordLength*4||L(h.quantityBuffer)!==u.device))throw TypeError(`Exact continuation requires complete carrier-only mass and quantity records`);let g=h?{owners:0,value:Object.freeze({quantityBuffer:h.quantityBuffer,quantityLayout:h.quantityLayout,format:h.format})}:u.exactMass.quantities,_=n.exactEnergy??null;if(_&&typeof n.transferExactEnergy!=`function`)throw TypeError(`Exact energy continuation requires its producer hand-over`);let v=_?{owners:0,value:Zo(_.energyBuffer,_.format,_.rowCount)}:c?u.exactMass.energy??null:null;if(!Qo(v,{device:u.device,format:f.format,rowCount:e.particleCount}))throw TypeError(`Exact continuation requires complete carrier energy rows`);if(n.parcels&&(!v||typeof n.transferParcels!=`function`||n.parcels.device!==u.device||n.parcels.format!==f.format||n.parcels.count!==u.exactMass.parcels?.value.count))throw TypeError(`Parcel continuation requires its genuine aligned successor`);if(u.exactMass.residentClock&&!n.residentClock)throw TypeError(`A private chain continuation cannot drop its resident clock`);if(n.residentClock&&(!s||typeof n.transferResidentClock!=`function`))throw TypeError(`Resident clock requires private chain ownership until batch admission`);if(u.exactMass.finiteWall&&!n.finiteWall)throw TypeError(`A private chain continuation cannot drop its finite wall state`);if(n.finiteWall&&(!s||n.finiteWall.device!==u.device||typeof n.transferFiniteWall!=`function`))throw TypeError(`Finite wall requires private chain ownership until batch admission`);if(n.reactionLineage&&(!s||n.reactionLineage.device!==u.device||typeof n.transferReactionLineage!=`function`))throw TypeError(`Reaction lineage requires its private producer handover`);if(u.exactMass.residualHistory&&!n.residualHistory)throw TypeError(`Private continuation cannot drop its canonical residual history`);if(n.residualHistory){if(!s||typeof n.transferResidualHistory!=`function`)throw TypeError(`Canonical residual history requires private chain handover`);ee(n.residualHistory,u.device)}if(s&&(u.exactMass.residentHistory&&!n.residentProductMass||(n.residentProductMass??null)!==(n.residentHistoryHolder?.handle??null)))throw TypeError(`Private chain cannot drop or replace its retained product history`);n.residentHistoryHolder?.read.validate();let y=de(f,{device:u.device}),b=t;try{if(b||=Do(e,null),!b||b.destroyed||b.admissionClosed||b.destroyRequested||b.stateBuffer!==r||b.thermoBuffer!==i||`exactMassInventory`in e&&e.exactMassInventory!==p||`exactMassInventoryRange`in e&&e.exactMassInventoryRange!==m)throw TypeError(`Exact inventory successor has no compatible private particle lifecycle`);e.phaseCarrierPlan&&Object.freeze(e.phaseCarrierPlan);let t=Pa.map(t=>[t,e[t]]);os(n.sourceRead,[e.stateBuffer,e.thermoBuffer,e.identityBuffer]),Object.defineProperty(e,"exactMassInventory",{value:p,enumerable:!0}),Object.defineProperty(e,"exactMassInventoryRange",{value:m,enumerable:!0}),h&&n.transferExactQuantities(),_&&n.transferExactEnergy();let s=n.parcels?n.transferParcels():null,c=s?{owners:0,value:s.parcels,destroy:s.destroy}:v?u.exactMass.parcels??null:null,l=n.residentClock?n.transferResidentClock():null,d=n.finiteWall?n.transferFiniteWall():null,f=n.reactionLineage?n.transferReactionLineage():null,x=f?{owners:0,value:f.lineage,destroy:f.destroy}:u.exactMass.reactionLineage??null,S=n.residualHistory?n.transferResidualHistory():null,C=null;if(S){let e;try{e=F(S.history,{device:u.device})}catch(e){throw S.destroy(),e}C={owners:0,value:S.history,read:e,destroy(){e.release(),S.destroy()}}}let w=n.residentHistoryHolder??null;return b.exactMass={family:p,read:y,range:m,quantities:g,energy:v,parcels:c,residentClock:l,finiteWall:d,reactionLineage:x,residentHistory:w,residualHistory:C,...u.exactMass.mechanicsOnly?{mechanicsOnly:!0,mechanicsSourceRead:u.exactMass.mechanicsSourceRead}:{},identityOwners:u.exactMass.identityOwners,retired:!1,sourceFields:t,active:!a,spatialPublicationPlan:o,validateSpatialCommit:a?.validateSchroederSpatialExactMassCommitPlan,validateSpatialPublication:a?.validateSchroederSpatialExactMassPublicationWindow},b.exactMass.identityOwners.count++,g&&g.owners++,v&&v.owners++,c&&c.owners++,x&&x.owners++,C&&C.owners++,w&&w.owners++,p}catch(e){throw b?.exactMass?.read===y&&(b.exactMass.identityOwners.count--,b.exactMass=null),me(y,{deferInBurst:!0}),e}}function ws(e,{transaction:t,generation:n,nextParticleUploads:r}={}){let i=Y.get(e),a=i?.exactMass;return!!(a&&a.active===!1&&!i.destroyRequested&&!i.admissionClosed&&Jo(e,i)&&a.validateSpatialCommit?.(a.spatialPublicationPlan,{transaction:t,generation:n,nextParticleUploads:r}))}function Ts({plan:e,commitReceipt:t,nextParticleUploads:n}={}){let r=n?.sphParticleUpload,i=Y.get(r),a=i?.exactMass;if(!a||a.active!==!1||a.spatialPublicationPlan!==e||i.destroyRequested||i.admissionClosed||!Jo(r,i)||!a.validateSpatialPublication?.(e,{commitReceipt:t,nextParticleUploads:n}))throw TypeError(`Exact particle activation requires its genuine SS publication window`);a.active=!0;try{let e=es(r,i.device,{mlsMpmParticleUpload:n.mlsMpmParticleUpload});return a.spatialPublicationPlan=null,a.validateSpatialCommit=null,a.validateSpatialPublication=null,e}catch(e){throw a.active=!1,e}}function Es(e,t){let n=Y.get(t),r=n?.exactMass;return!r||r.active!==!1||r.spatialPublicationPlan!==e||r.retired?!1:(n.admissionClosed=!0,$o(n),r.spatialPublicationPlan=null,r.validateSpatialCommit=null,r.validateSpatialPublication=null,!0)}function Ds(e,t){if(Sr(e?.sphParticleState)||qo(e?.sphParticleUpload)||[`sourceStateBuffer`,`sourceThermoBuffer`,`stateBuffer`,`thermoBuffer`,`identityBuffer`,`productEventBuffer`].some(t=>X.has(e?.[t])))throw TypeError(`${t} requires an authenticated exact-inventory continuation; legacy mass path is not admitted`)}function Os(e,t){if(e?.status!==`webgpu-uploaded`||e.destroyed||!t||!e.stateBuffer||!e.thermoBuffer||L(e.stateBuffer)!==t||L(e.thermoBuffer)!==t||![e.identityBuffer,e.materialPropertyBankWarmInputBuffer,e.materialPropertyBankParticleSizeBuffer].filter(Boolean).every(e=>L(e)===t))return!1;let n=Y.get(e)||null;return Jo(e,n)?Wa(e)?!!(n&&$(e,n,t)):!!(n&&n.dispersedMediumOptics==null&&$(e,n,t)):!1}function ks(e,t={}){let{materialProperties:r={},initialParticleSpacing:i=null,condensableThermodynamicsByMaterial:o={}}=t;if(!e?.particles||!Array.isArray(e.particles))throw TypeError(`buildMlsMpmGpuParticleBuffers requires a SPH state with particles`);let s=fo(e,t),c=e.particles.length,l=st(e.phaseCarrierPlan,c),u=new Float32Array(c*Nn),d=[],f=wt(r,o);for(let t=0;t<c;t+=1){let n=e.particles[t],i=n.material||`unknown`,a=$a(i,r),o=f(n)??lo(n,a),c=mo(n,a,o,s),l=io(n.mpmF,no()),p=io(n.mpmC,ro()),m=eo(a,o.stablePhase,n,o),h=o.phaseCaloric===!0?o.referenceVolumeM3:Q(n.mpmVolume0,m>0?Q(n.massKg)/m:0),g=Q(n.mpmJ,1),_=so(n,o,a),v=Q(n.phaseVolumeReferenceMassKg,Q(n.massKg,0)),y=t*Nn;u.set([l[0],l[1],l[2],l[3],l[4],l[5],l[6],l[7],l[8],p[0],p[1],p[2],p[3],p[4],p[5],p[6],p[7],p[8],g,h,ao(n,o,c),_,c.effectiveBulkModulusPa,c.shearModulusPa,c.lameLambdaPa,c.soundSpeedMPerS,c.eosModelId,n.phaseCompanionSlot===!0?_:c.constitutiveStatus,Math.max(Q(n.hydrostaticPressurePa,0),0),c.dynamicViscosityPaS,c.surfaceTensionNPerM,v],y),d.push({id:n.id??`p${t}`,material:i,phase:o.stablePhase,solid:c.solid,status:_,spareProductSlot:n.spareProductSlot===!0,...n.spareSplitSlot===!0?{spareSplitSlot:!0}:{},phaseCompanionSlot:n.phaseCompanionSlot===!0,effectiveBulkModulusPa:c.effectiveBulkModulusPa,shearModulusPa:c.shearModulusPa,lameLambdaPa:c.lameLambdaPa,soundSpeedMPerS:c.soundSpeedMPerS,eosModelId:c.eosModelId,resolvedAbsolutePressurePa:Math.max(Q(n.hydrostaticPressurePa,0),0),hydrostaticPressurePa:Math.max(Q(n.hydrostaticPressurePa,0),0),dynamicViscosityPaS:c.dynamicViscosityPaS,surfaceTensionNPerM:c.surfaceTensionNPerM,phaseVolumeReferenceMassKg:v})}let p=C(i?.materialPropertyBankWarmInputs),m=w(i),h=ir({particles:e.particles,metadata:d,mechanics:u,mechanicsStrideFloats:Nn,particleInitializationRows:i?.algorithmMaterialParticleInitializationRows??null}),g=lr({mlsMpmMechanicsRows:h}),_=ur({particleInitializationRows:i?.algorithmMaterialParticleInitializationRows??null,mlsMpmMechanicsRows:h,contactRows:g});return{schema:n,status:`cpu-derived-gpu-buffer-ready`,...Ia(e),...f.signature?{phaseCaloricInitializationSignature:f.signature}:{},particleCount:c,step:e.step??0,time:e.time??0,mechanicsLayout:[...a],mechanicsStrideFloats:Nn,mechanicsStrideBytes:Nn*Float32Array.BYTES_PER_ELEMENT,soundSpeedScale:s.soundSpeedScale,cflMaxSoundSpeedMPerS:s.cflMaxSoundSpeedMPerS,liquidCflMaxSoundSpeedMPerS:s.liquidCflMaxSoundSpeedMPerS,implicitPressure:e.gpuMechanics?.implicitPressure??null,minGasSoundSpeedMPerS:s.minGasSoundSpeedMPerS,viscosityEnabled:s.viscosityEnabled,mlsMpmArtificialViscosityAlpha:s.mlsMpmArtificialViscosityAlpha,viscosityLengthM:s.viscosityLengthM,liquidWallDampingAlpha:s.liquidWallDampingAlpha,liquidWallDampingDistanceM:s.liquidWallDampingDistanceM,particleSeparationRelaxation:s.particleSeparationRelaxation,particleSeparationVelocityDamping:s.particleSeparationVelocityDamping,mechanicsDtS:Q(e.gpuMechanics?.dt,0),mechanicalSubsteps:Math.max(1,Math.round(Q(e.gpuMechanics?.mechanicalSubsteps,1))),gridCflFactor:Q(e.gpuMechanics?.gridCflFactor,0),gravityMPerS2:Array.isArray(e.gpuMechanics?.gravityMPerS2)?e.gpuMechanics.gravityMPerS2.map(e=>Q(e,0)):[0,-9.80665,0],mechanics:u,metadata:d,phaseCarrierPlan:l,materialPropertyBankWarmInputTable:p,materialPropertyBankParticleSizeTable:m,algorithmMaterialMlsMpmMechanicsRows:h,algorithmMaterialContactRows:g,algorithmMaterialSurfaceExtractionRows:_,scientificValidation:!1,sphValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1}}function As(e,t,{initialStorageGeneration:n=null}={}){if(!e?.createBuffer||!e.queue?.writeBuffer)throw TypeError(`uploadMlsMpmGpuParticleBuffers requires a WebGPU-like device with queue.writeBuffer`);if(t?.schema!==`peercompute.ulg.mls-mpm-gpu-particle-buffer.v0`)throw TypeError(`uploadMlsMpmGpuParticleBuffers requires a packed MLS-MPM GPU particle buffer`);if(n!==null&&(!Number.isInteger(n)||n<1||n>4294967295||t.storageGeneration!=null&&t.storageGeneration!==n))throw TypeError(`Initial upload generation must agree with the cold source when declared`);let r=st(t.phaseCarrierPlan,t.particleCount),i=(t.step??0)===0&&(t.time??0)===0?t.mechanics.slice():null,a=_o(e,`ulg-mls-mpm-material-bank-warm-input-rows`,t.materialPropertyBankWarmInputTable?.rows),o=_o(e,`ulg-mls-mpm-material-bank-particle-size-rows`,t.materialPropertyBankParticleSizeTable?.rows),s={schema:c,status:`webgpu-uploaded`,sourceSchema:t.schema,particleCount:t.particleCount,physicsTick:t.physicsTick??null,physicsSubstep:t.physicsSubstep??null,positionEpoch:t.positionEpoch??null,topologyEpoch:t.topologyEpoch??null,chartEpoch:t.chartEpoch??null,levelEpoch:t.levelEpoch??null,supportEpoch:t.supportEpoch??null,storageGeneration:n??(Number.isInteger(Number(t.storageGeneration))&&Number(t.storageGeneration)>0?Number(t.storageGeneration):null),bufferFamilyGeneration:n??t.storageGeneration??null,mechanicsStrideBytes:t.mechanicsStrideBytes,mechanicsBufferByteLength:Math.max(4,t.mechanics.byteLength),mechanicsBuffer:go(e,`ulg-mls-mpm-particle-mechanics`,i??t.mechanics,{copySource:!0}),phaseCarrierPlan:r,materialPropertyBankWarmInputBuffer:a,materialPropertyBankParticleSizeBuffer:o,materialPropertyBankWarmInputRowCount:t.materialPropertyBankWarmInputTable?.rowCount??0,materialPropertyBankParticleSizeRowCount:t.materialPropertyBankParticleSizeTable?.rowCount??0,ownsMechanicsBuffer:!0,ownsMaterialPropertyBankWarmInputBuffer:!!a,ownsMaterialPropertyBankParticleSizeBuffer:!!o,scientificValidation:!1,sphValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1};return ys(s,null,e),hs.get(s).coldMechanics=i,s}function js(e,t){return e?.status!==`webgpu-uploaded`||e.destroyed||!t||!e.mechanicsBuffer||L(e.mechanicsBuffer)!==t?!1:[e.materialPropertyBankWarmInputBuffer,e.materialPropertyBankParticleSizeBuffer].filter(Boolean).every(e=>L(e)===t)}function Ms(e,t){if(!e)return!1;let n=j(e,t);return n&&(X.delete(e),gs.delete(e)),n}function Ns(e){!e||e.destroyed||xs(e,t=>Ps(e,t))||Ps(e)}function Ps(e,t=e){t===e&&e.destroyed||(t.ownsMechanicsBuffer!==!1&&j(t.mechanicsBuffer)&&gs.delete(t.mechanicsBuffer),t.ownsMaterialPropertyBankWarmInputBuffer!==!1&&t.materialPropertyBankWarmInputBuffer?.destroy?.(),t.ownsMaterialPropertyBankParticleSizeBuffer!==!1&&t.materialPropertyBankParticleSizeBuffer?.destroy?.(),e.destroyed=!0)}function Fs(e){if(!e)return!1;let t=Y.get(e)||null;if(!t&&qo(e))throw TypeError(`Exact particle retirement requires the original private upload owner`);if((t?t.destroyed:e.destroyed)||Is(t))return!1;let n=t?t.activeBorrowCount+t.exactMassActiveReadCount:0;if(!t)try{n=Math.max(0,Math.floor(Number(e.__ulgActiveBorrowCount)||0))}catch{n=0}return n>0?(t&&(t.destroyRequested=!0),!1):Eo(e,t)}function Is(e){let t=e?.exactMass;if(!t?.retireOwner)return!1;let n=t.retireOwner();return e.admissionClosed=!0,n.catch(e=>{t.retirementError=e}),!0}function Ls(e){if(e?.schema!==`peercompute.ulg.sph-gpu-particle-buffer.v0`)throw TypeError(`decodeSphGpuParticleRows requires a packed SPH GPU particle buffer`);let t=[];for(let n=0;n<e.particleCount;n+=1){let r=n*An,i=n*jn,a=n*Mn;t.push({index:n,metadata:e.metadata[n],positionM:[e.state[r],e.state[r+1],e.state[r+2]],massKg:e.state[r+3],velocityMPerS:[e.state[r+4],e.state[r+5],e.state[r+6]],specificInternalEnergyJPerKg:e.state[r+7],materialId:e.thermo[i],phaseId:e.thermo[i+1],temperatureK:e.thermo[i+2],restDensityKgPerM3:e.thermo[i+3],phaseFractions:{solid:e.thermo[i+4],liquid:e.thermo[i+5],gas:e.thermo[i+6],plasma:e.thermo[i+7]},smoothingLengthM:e.thermo[i+8],representedEntityCount:e.thermo[i+9],status:e.thermo[i+10],visualParticleRadiusM:e.thermo[i+11],renderDomainId:e.identity instanceof Uint32Array?e.identity[a]:0,renderDomainKey:e.metadata?.[n]?.renderDomainKey??null})}return t}function Rs(e){if(e?.schema!==`peercompute.ulg.sph-gpu-particle-buffer.v0`)throw TypeError(`sphGpuParticleStateHasGasCandidateIndication requires a packed SPH GPU particle buffer`);let t=Number(e.particleCount);if(!Number.isSafeInteger(t)||Object.is(t,-0)||t<0||!(e.state instanceof Float32Array)||!(e.thermo instanceof Float32Array)||e.state.length<t*An||e.thermo.length<t*jn)throw RangeError(`packed SPH GPU particle rows do not cover an exact live particle prefix`);let n=Math.fround(1e-5);for(let r=0;r<t;r+=1){let t=r*An,i=r*jn,a=e.state[t+3];if(Number.isFinite(a)&&a===0)continue;let o=e.thermo[i+1],s=e.thermo[i+4],c=e.thermo[i+5],l=e.thermo[i+6],u=e.thermo[i+7],d=Number.isFinite(o)&&o>O.gas-.5&&o<O.gas+.5,f=Number.isFinite(s)&&Math.abs(s)<=n&&Number.isFinite(c)&&Math.abs(c)<=n&&Number.isFinite(l)&&Math.abs(l-1)<=n&&Number.isFinite(u)&&Math.abs(u)<=n;if(!(!d&&!f))return!0}return!1}function zs(e){if(e?.schema!==`peercompute.ulg.mls-mpm-gpu-particle-buffer.v0`)throw TypeError(`decodeMlsMpmGpuParticleRows requires a packed MLS-MPM GPU particle buffer`);let t=[];for(let n=0;n<e.particleCount;n+=1){let r=n*Nn;t.push({index:n,metadata:e.metadata[n],deformationF:[e.mechanics[r],e.mechanics[r+1],e.mechanics[r+2],e.mechanics[r+3],e.mechanics[r+4],e.mechanics[r+5],e.mechanics[r+6],e.mechanics[r+7],e.mechanics[r+8]],affineC:[e.mechanics[r+9],e.mechanics[r+10],e.mechanics[r+11],e.mechanics[r+12],e.mechanics[r+13],e.mechanics[r+14],e.mechanics[r+15],e.mechanics[r+16],e.mechanics[r+17]],volumeRatioJ:e.mechanics[r+18],restVolumeM3:e.mechanics[r+19],solidFlag:e.mechanics[r+20],status:e.mechanics[r+21],effectiveBulkModulusPa:e.mechanics[r+22],shearModulusPa:e.mechanics[r+23],lameLambdaPa:e.mechanics[r+24],soundSpeedMPerS:e.mechanics[r+25],eosModelId:e.mechanics[r+26],constitutiveStatus:e.mechanics[r+27],resolvedAbsolutePressurePa:e.mechanics[r+28],hydrostaticPressurePa:e.mechanics[r+28],dynamicViscosityPaS:e.mechanics[r+29],surfaceTensionNPerM:e.mechanics[r+30],phaseVolumeReferenceMassKg:e.mechanics[r+31]})}return t}export{ta as $,Dn as $t,xs as A,_e as An,Xr as At,Ss as B,fi as Bt,cs as C,He as Cn,Rr as Ct,ns as D,Re as Dn,pi as Dt,Ms as E,Ie as En,si as Et,qo as F,Te as Fn,Qr as Ft,pa as G,Mn as Gt,ws as H,Xn as Ht,Go as I,Oe as In,ti as It,oa as J,pn as Jt,Sa as K,An as Kt,Ko as L,De as Ln,ci as Lt,Ca as M,ye as Mn,Hr as Mt,qa as N,Ce as Nn,Vr as Nt,Xa as O,Fe as On,oi as Ot,Wa as P,je as Pn,Zr as Pt,la as Q,Cn as Qt,Vo as R,ke as Rn,gi as Rt,os as S,Ge as Sn,zr as St,Fo as T,et as Tn,qr as Tt,rs as U,Un as Ut,Ro as V,wr as Vt,ma as W,Nn as Wt,fa as X,Sn as Xt,da as Y,On as Yt,sa as Z,kn as Zt,ps as _,ot as _n,ui as _t,es as a,yt as an,Xi as at,Lo as b,it as bn,di as bt,Io as c,_t as cn,ei as ct,ds as d,pt as dn,li as dt,xn as en,Ji as et,vs as f,ft as fn,ii as ft,ho as g,st as gn,Br as gt,ks as h,at as hn,Wr as ht,Es as i,St as in,Zi as it,zo as j,ve as jn,Yr as jt,To as k,Pe as kn,Jr as kt,Ds as l,lt as ln,hi as lt,ls as m,mt as mn,Ur as mt,Ta as n,dn as nn,$i as nt,Ts as o,vt as on,na as ot,_s as p,dt as pn,ri as pt,xa as q,jn as qt,Ka as r,Ut as rn,ra as rt,No as s,wt as sn,$r as st,wa as t,un as tn,ia as tt,Ho as u,ht as un,ni as ut,Ga as v,ct as vn,Ir as vt,ss as w,Ue as wn,Kr as wt,ts as x,tt as xn,ai as xt,Po as y,rt as yn,Gr as yt,Za as z,mi as zt};