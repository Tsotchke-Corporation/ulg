import{Ua as e}from"./src-BbyaNRh5.js";import{n as t,t as n}from"./ulgExoWebTuiBridge-hXqvbaNg.js";import{Ht as r,J as i,L as a,N as o,P as s,Q as c,T as l,Ut as u,Vt as d,Wn as f,en as p,ft as m,k as h,qn as g,u as _,zn as v}from"./canonicalMaterialLookup-CC1WRVag.js";import{c as y,l as b,o as x}from"./materialDynamicsBank-C53pM5yh.js";import{i as S,n as C,r as w,t as T}from"./schroederSpatialDirectoryGpu-DzcgW0oH.js";import{t as E}from"./ppfCoreWgsl-1HbUnO74.js";import{i as D,n as O,r as k,t as A}from"./webgpuCompat-Cd24itW3.js";import{n as j}from"./simulationModuleRegistry-Dcv-vy-4.js";/* empty css                      */import{B as M,F as N,I as P,L as F,M as I,P as ee,R as L,S as R,T as z,_ as te,c as ne,d as re,g as ie,h as ae,i as oe,l as se,m as ce,n as le,p as ue,s as de,t as fe,v as pe,w as me}from"./unifiedWorldRenderer-DZKa6428.js";import{i as he,o as ge}from"./multigroupNeutronicsGpu-Dnzgxl2y.js";var _e=`ulg.workshop.material-physics-bank.v1`,ve=602214076e15,ye=1e-28,be=1602176634e-22,xe=4*Math.PI*1e-7,Se=92740100783e-34,Ce=Object.freeze([Object.freeze({key:`Cu`,label:`Copper (Cu)`,category:`conductor`}),Object.freeze({key:`Al`,label:`Aluminum (Al)`,category:`conductor`}),Object.freeze({key:`Fe`,label:`Iron (Fe)`,category:`structural`}),Object.freeze({key:`Ag`,label:`Silver (Ag)`,category:`conductor`}),Object.freeze({key:`Au`,label:`Gold (Au)`,category:`conductor`}),Object.freeze({key:`W`,label:`Tungsten (W)`,category:`structural`}),Object.freeze({key:`Ti`,label:`Titanium (Ti)`,category:`structural`}),Object.freeze({key:`Sn`,label:`Tin (Sn · Low Tm)`,category:`conductor`}),Object.freeze({key:`Pb`,label:`Lead (Pb · Dense)`,category:`structural`}),Object.freeze({key:`Zn`,label:`Zinc (Zn)`,category:`electrochem`}),Object.freeze({key:`Nd2Fe14B`,label:`Nd₂Fe₁₄B (Rare-Earth Hard Magnet)`,category:`magnetic`}),Object.freeze({key:`Co`,label:`Cobalt (Co · Ferromagnet)`,category:`magnetic`}),Object.freeze({key:`Ni`,label:`Nickel (Ni · Ferromagnet)`,category:`magnetic`}),Object.freeze({key:`Nb`,label:`Niobium (Nb · Superconductor)`,category:`magnetic`}),Object.freeze({key:`Nb3Sn`,label:`Nb₃Sn (High-Field SC)`,category:`magnetic`}),Object.freeze({key:`Li`,label:`Lithium (Li · Low χ Anode)`,category:`electrochem`}),Object.freeze({key:`Na`,label:`Sodium (Na · Low χ)`,category:`electrochem`}),Object.freeze({key:`CoO2`,label:`Cobalt Oxide (CoO₂ · High χ Cathode)`,category:`electrochem`}),Object.freeze({key:`Fe2O3`,label:`Hematite (Fe₂O₃)`,category:`electrochem`}),Object.freeze({key:`LiF`,label:`Lithium Fluoride (LiF · Electrolyte)`,category:`electrolyte`}),Object.freeze({key:`FLiBe`,label:`FLiBe Salt (Li₂BeF₄ · Molten Electrolyte)`,category:`electrolyte`}),Object.freeze({key:`NaCl`,label:`Halite Salt (NaCl · Ionic)`,category:`electrolyte`}),Object.freeze({key:`H2O`,label:`Water / Ice (H₂O)`,category:`fluid-media`}),Object.freeze({key:`SiO2`,label:`Silica Glass (SiO₂ · Insulator)`,category:`insulator`}),Object.freeze({key:`Al2O3`,label:`Alumina Ceramic (Al₂O₃ · Insulator)`,category:`insulator`}),Object.freeze({key:`C`,label:`Carbon / Graphite (C)`,category:`nuclear-carbon`}),Object.freeze({key:`UO2`,label:`Uranium Dioxide (UO₂ · Fissile)`,category:`nuclear-carbon`}),Object.freeze({key:`U`,label:`Uranium Metal (U · Fissile)`,category:`nuclear-carbon`}),Object.freeze({key:`Pu`,label:`Plutonium (Pu · Fissile)`,category:`nuclear-carbon`}),Object.freeze({key:`Th`,label:`Thorium (Th · Fertile)`,category:`nuclear-carbon`}),Object.freeze({key:`B4C`,label:`Boron Carbide (B₄C · Absorber)`,category:`nuclear-carbon`}),Object.freeze({key:`B`,label:`Boron (B · Absorber)`,category:`nuclear-carbon`}),Object.freeze({key:`Cd`,label:`Cadmium (Cd · Absorber)`,category:`nuclear-carbon`}),Object.freeze({key:`Be`,label:`Beryllium (Be · Moderator)`,category:`nuclear-carbon`}),Object.freeze({key:`Zr`,label:`Zirconium (Zr · Low-σ Cladding)`,category:`nuclear-carbon`})]),we=`
struct WorkshopMatRow {
  mech: vec4<f32>,    // x = rho_solid (kg/m^3), y = youngs_eff_norm, z = pugh_ratio, w = yield_stress_norm
  thermo: vec4<f32>,  // x = T_melt (K), y = T_boil (K), z = cp (J/kg/K), w = k_th (W/m/K)
  phase: vec4<f32>,   // x = dh_fus (J/kg), y = fracture_stress_norm, z = restitution, w = friction_mu
  pbr0: vec4<f32>,    // xyz = albedo_linear, w = metallic
  pbr1: vec4<f32>,    // xyz = f0_rgb, w = roughness
  optics: vec4<f32>,  // x = ior, y = transmission, z = is_metal (0/1), w = is_electrolyte (0/1)
  em0: vec4<f32>,     // x = sigma_e (S/m), y = std_potential_v (E0 vs SHE), z = seebeck_v_k, w = tc_sc_k
  em1: vec4<f32>,     // x = m_sat_t (remanent B_r max in T), y = curie_t_k, z = rel_mu, w = chi_mag
  nuc0: vec4<f32>,    // x = macro_sig_f1 (1/m), y = macro_sig_f2 (1/m), z = macro_sig_a1 (1/m), w = macro_sig_a2 (1/m)
  nuc1: vec4<f32>,    // x = macro_sig_s12 (1/m), y = nu_fiss, z = e_fiss_j, w = inv_3d_transport (1/m)
};
`;function B(e,t,n){return Math.max(t,Math.min(n,Number.isFinite(e)?e:t))}var Te=Object.freeze(Object.assign(Object.create(null),{FLiBe:`Li2BeF4`,Nb3Sn:`Nb3Sn`,B4C:`B4C`,UO2:`UO2`,CoO2:`CoO2`,Nd2Fe14B:`Nd2Fe14B`,"316LN":`Fe70Cr19Ni11`,Steel:`Fe97Ni3`,Brass:`Cu70Zn30`,Graphite:`C`,C_graphite:`C`,LiPF6:`LiPF6`})),Ee=Object.freeze(Object.assign(Object.create(null),{C:`C_graphite`,Graphite:`C_graphite`,Brass:`Cu70Zn30`,Steel:`Fe97Ni3`,FLiBe:`FLiBe`,"316LN":`316LN`,Nb3Sn:`Nb3Sn`,B4C:`B4C`,UO2:`UO2`,H2O:`H2O`,W:`W`,Cu:`Cu`,Nb:`Nb`}));function De(e){if(typeof e==`number`&&Number.isFinite(e))return[{Z:Math.max(1,Math.min(118,Math.trunc(e))),count:1}];let t=String(e||`Fe`).trim();if(/^\d+$/.test(t))return[{Z:Math.max(1,Math.min(118,Math.trunc(Number(t)))),count:1}];let n=Object.hasOwn(Te,t)?Te[t]:t;try{let e=i(n);if(e?.elements?.length>0)return e.elements}catch{}return[{Z:26,count:1}]}function Oe(e){let t=0,n=0;for(let r of e){let e=Math.max(1,Number(r.count)||1),i=2.86*f(r.Z)+.19;t+=e*Math.log(Math.max(.5,i)),n+=e}return B(Math.exp(t/Math.max(1,n))-4.44,-3.5,3.5)}function ke(e,t,n){if(t||e.length<2)return{isElectrolyte:!1,ionicSigmaSPerM:0};let r=1/0,i=-1/0,a=!1,o=!1,s=!1,c=!1,l=!1;for(let t of e){let e=f(t.Z);e<r&&(r=e),e>i&&(i=e),[9,17,35,53].includes(t.Z)&&(a=!0),[3,4,11,12,19,20,37,55].includes(t.Z)&&(o=!0),t.Z===1&&(s=!0),t.Z===8&&(c=!0),(t.Z===13||t.Z===14)&&(l=!0)}let u=Math.max(0,i-r),d=1-Math.exp(-.25*u*u),p=!l&&a&&o&&d>.55,m=e.length===2&&s&&c;return p?{isElectrolyte:!0,ionicSigmaSPerM:B(18+45*d,5,120)}:m?{isElectrolyte:!0,ionicSigmaSPerM:Math.max(8,n)}:{isElectrolyte:!1,ionicSigmaSPerM:0}}function Ae(e,t,n){let r=0;for(let t of e){let e=v[t.Z-1]||t.Z*2.1;r+=(Number(t.count)||1)*e*.001}r=Math.max(.001,r);let i=Math.max(10,t)/r*ve;if(n&&Number.isFinite(n.nAtom0)&&n.nAtom0>0){let t=n.nAtom0,r=t*(n.sigA1||0)*ye,a=t*(n.sigF1||0)*ye,o=t*(n.sigA2||0)*ye,s=t*(n.sigF2||0)*ye,c=t*(n.sigS12||0)*ye,l=0;for(let t of e){let e=Math.max(1,v[t.Z-1]||t.Z*2.1),n=1.25*Math.cbrt(e),r=t.Z===1?20.4:.04*Math.PI*n*n;l+=i*Math.max(1,Number(t.count)||1)*r*(1-2/(3*e))*ye}return{macroSigF1:B(a,0,120),macroSigF2:B(s,0,200),macroSigA1:B(r,0,150),macroSigA2:B(o,0,4e3),macroSigS12:B(c,0,250),nuFiss:B(n.nuFiss||0,0,4),eFissJ:(n.eFissMeV>0?n.eFissMeV:200)*be,macroSigTr:B(Math.max(.5,l),.5,400)}}let a=0,o=0,s=0,l=0,u=0,d=0,f=200*be,p=0;for(let t of e){let n=t.Z,r=i*Math.max(1,Number(t.count)||1),m=Math.max(1,v[n-1]||n*2.1),h=Math.max(1,Math.round(m)),g=((m-1)/(m+1))**2,_=m<=1.05?1:1+g*Math.log(Math.max(1e-9,g))/Math.max(1e-9,1-g),y=1.25*Math.cbrt(m),b=n===1?20.4:.04*Math.PI*y*y,x=b*_/9.5;if(u+=r*x*ye,p+=r*b*(1-2/(3*m))*ye,n>=90){let t=n===92?235:n===94?239:h,i=c(n,t)?.bindingEnergyMeV||0,u=c(n,t+1)?.bindingEnergyMeV||0,p=Math.max(0,u-i),m=n*n/(t*50.88),g=p-Math.max(4.5,6.2-14*Math.max(0,m-.68));if(f=z(n,t)*be,g>-.8){let t=e.some(e=>e.Z===8),i=n===94?.18:t?.045:.08,c=(n===94?748:585)*i,u=1.25*i+.3*(1-i),f=c*1.18+2.7*(1-i),p=u*1.6+.85*(1-i);a+=r*u*ye,o+=r*c*ye,s+=r*p*ye,l+=r*f*ye,d=Math.max(d,n===94?2.88:2.43)}else a+=r*.08*ye,s+=r*.45*ye,l+=r*7.4*ye}else{let e=B((c(n,h)?.bindingEnergyPerNucleonMeV||7.5)/8.5,.4,1.2),t=(.04+.035*Math.sqrt(n))*e,i=.005+5e-4*n;n===5?(t=760,i=1.2):n===48?(t=2520,i=1.8):n===64?(t=49e3,i=3.5):n===72&&(t=104,i=.9),s+=r*i*ye,l+=r*t*ye}}let m=Math.max(0,o),h=Math.max(0,l);if(m>200){let e=200/m;m=200,h*=e}return{macroSigF1:B(a,0,120),macroSigF2:B(m,0,200),macroSigA1:B(s,0,150),macroSigA2:B(h,0,4e3),macroSigS12:B(u,0,250),nuFiss:B(d,0,4),eFissJ:f,macroSigTr:B(Math.max(.5,p),.5,400)}}function V(e,t,n,r){if(!t)return{mSatT:0,curieTK:0};let i=e.some(e=>e.Z===26),a=e.some(e=>e.Z===24),o=e.some(e=>e.Z===28);if(i&&a&&o)return{mSatT:0,curieTK:0};let s=0;for(let t of e)s+=(Number(t.count)||1)*(v[t.Z-1]||t.Z*2.1)*.001;let c=Math.max(100,r)/Math.max(.001,s)*ve,u=i&&e.some(e=>e.Z>=58&&e.Z<=66),d=0,f=0,p=0;for(let t of e){let e=c*Math.max(1,Number(t.count)||1),n=l({Z:t.Z,isMetal:!0});if(n.groundPhase===`ferromagnetic`&&n.curieOrNeelTempK>250){let t=u?.78:.48,r=xe*e*n.magneticMomentMuB*Se*t;d+=r,f+=n.curieOrNeelTempK*r,p+=r}else if(u&&t.Z>=58&&t.Z<=66&&n.unpaired>0){let t=Math.max(1,n.unpaired*.82),r=xe*e*t*Se*.78;d+=r,f+=585*r,p+=r}}if(d<=1e-4)return{mSatT:0,curieTK:0};let m=p>0?u?Math.min(585,f/p):n.curieOrNeelTempK||f/p:0;return{mSatT:B(d,0,1.55),curieTK:m}}var je=new Map,Me=256;function Ne(t){let n=(typeof t==`number`&&Number.isFinite(t)?g(Math.max(1,Math.min(118,Math.trunc(t))))||`Fe`:String(t||`Fe`).trim())||`Fe`;if(je.has(n))return je.get(n);let r=me(),i=De(n),a=Object.hasOwn(Ee,n)?Ee[n]:n,o=Object.hasOwn(r.ids,a)?r.ids[a]:void 0,s=Number.isInteger(o)?r.rows[o]:null,c=x(n===`FLiBe`?`LiF`:n===`316LN`||n===`Steel`||n===`Nd2Fe14B`?`Fe`:n===`Brass`?`Cu`:n===`Graphite`?`C`:n),l=_(i.length===1?i[0].Z:n===`Brass`?29:n===`Steel`||n===`316LN`||n===`Nd2Fe14B`?26:n,{freqHz:60,temperatureK:298.15}),u=n===`Nd2Fe14B`||n===`Brass`||n===`Steel`,d=!!(c.isMetal||l.isMetal||u||s&&s.sigmaE>1e4&&a!==`C_graphite`),f=Oe(i),p=ke(i,d,l.electricalConductivitySPerM),m=a===`C_graphite`,h=!d&&!p.isElectrolyte&&i.length===2&&i.some(e=>e.Z===8&&e.count===2)&&i.some(e=>(e.Z===25||e.Z===27||e.Z===28)&&e.count===1),y=s?.sigmaE>1e3?s.sigmaE:p.isElectrolyte?p.ionicSigmaSPerM:m?s?.sigmaE||12e4:h?2500:d?Math.max(1e4,c.electricalConductivitySPerM||l.electricalConductivitySPerM):Math.min(.01,l.electricalConductivitySPerM),b=d||m||h?B((f-.25)*18e-6,-12e-5,12e-5):0,S=s?.TcSc>0?s.TcSc:l.superconductingTcK||0,C=s?.rho0||(n===`Nd2Fe14B`?7500:c.rhoSolid),{mSatT:w,curieTK:T}=V(i,d,l,C),E=Ae(i,C,s),D=s?.albedoLinear||c.albedoLinear,O=s?.f0Rgb||c.f0Rgb,k=Number.isFinite(s?.metallic)?s.metallic:c.metallic,A=Number.isFinite(s?.roughness)?s.roughness:c.roughness,j=d||m||h||k>.25||!p.isElectrolyte&&y>10?0:c.transmission,M=d&&w<=1e-4&&T<=0&&(l.relativePermeability||1)>10,N=d&&w>.05?Math.max(80,l.relativePermeability||80):M?1.003:l.relativePermeability,P=M?.003:l.magneticSusceptibilitySi,F=n===`Nd2Fe14B`?`Nd₂Fe₁₄B Magnet`:n===`Brass`?`Brass (Cu70Zn30)`:n===`Steel`?`Carbon Steel`:n===`316LN`?`316LN Austenitic Steel`:n===`FLiBe`?`FLiBe Molten Salt (Li₂BeF₄)`:c.name||n,I=Math.max(.001,i.reduce((e,t)=>e+(Number(t.count)||1)*(v[t.Z-1]||t.Z*2.1)*.001,0)),ee=Math.max(10,C)/I*ve,L=Math.max(1e8,s?.K||c.bulkModulusPa||4e10),R=Math.max(0,s?.G??c.shearModulusPa??L/Math.max(.5,c.pughRatio||1.8)),z=Math.max(1e6,s?.yieldSigma||c.yieldStressNorm*25e7||15e7),te=Math.max(2e5,s?.dhVap||(s?.dhFus||c.latentHeatFusionJKg||15e4)*12),ne=Number.isFinite(s?.alphaTh)&&s.alphaTh>0?s.alphaTh:12e-6,re=Number.isFinite(s?.Bc2)&&s.Bc2>0?s.Bc2:S>0?Math.max(2,S*1.4):0,ie=Number.isFinite(s?.Jc0)&&s.Jc0>0?s.Jc0:S>0?3e9:0,ae=Object.freeze({schema:_e,key:n,symbol:c.key||n,name:F,species:Object.freeze(i.map(e=>Object.freeze({...e}))),rhoSolid:C,bulkModulusPa:L,shearModulusPa:R,yieldPa:z,youngsModulusPa:c.youngsModulusPa,youngsEffNorm:c.youngsEffNorm,pughRatio:c.pughRatio,yieldStressNorm:c.yieldStressNorm,fractureStressNorm:c.fractureStressNorm,meltTempK:s?.Tm||c.meltTempK,boilTempK:s?.Tb||c.boilTempK,cpJKgK:s?.cp||c.cpJKgK,thermalCondWMK:s?.kTh||c.thermalCondWMK,latentHeatFusionJKg:s?.dhFus||c.latentHeatFusionJKg,latentHeatVapJKg:te,thermalExpK1:ne,molarMassKgMol:I,nAtomM3:ee,restitution:c.restitution,frictionMu:c.frictionMu,albedoLinear:Object.freeze([...D]),f0Rgb:Object.freeze([...O]),metallic:k,roughness:A,ior:c.ior,transmission:j,isMetal:d,isElectrolyte:p.isElectrolyte,sigmaSPerM:y,stdPotentialV:Number(f.toFixed(4)),seebeckVK:b,tcScK:S,bCrit2T:re,jc0AM2:ie,mSatT:Number(w.toFixed(4)),curieTK:T,relativePermeability:N,chiMag:P,nuclear:Object.freeze(E),accuracyTier:c.accuracyTier||e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1});if(je.size>=Me){let e=je.keys().next().value;e!==void 0&&je.delete(e)}return je.set(n,ae),ae}function Pe(e=[]){let t=new Set([`Fe`]);if(Array.isArray(e))for(let n of e){let e=String(n?.material||`Fe`).trim()||`Fe`;t.add(e)}return t.size}function Fe(e=[]){let t=[],n=new Map,r=e=>{let r=String(e||`Fe`).trim()||`Fe`;if(n.has(r))return n.get(r);if(t.length>=64)throw RangeError(`Workshop material bank exceeded limit (64 unique materials; cannot add "${r}")`);let i=t.length;return t.push(r),n.set(r,i),i};r(`Fe`);for(let t of e)r(t);let i=t.length,a=new Float32Array(i*40),o=[];for(let e=0;e<i;e+=1){let n=Ne(t[e]);o.push(n);let r=e*40;a[r+0]=n.rhoSolid,a[r+1]=n.youngsEffNorm,a[r+2]=n.pughRatio,a[r+3]=n.yieldStressNorm,a[r+4]=n.meltTempK,a[r+5]=n.boilTempK,a[r+6]=n.cpJKgK,a[r+7]=n.thermalCondWMK,a[r+8]=n.latentHeatFusionJKg,a[r+9]=n.fractureStressNorm,a[r+10]=n.restitution,a[r+11]=n.frictionMu,a[r+12]=n.albedoLinear[0],a[r+13]=n.albedoLinear[1],a[r+14]=n.albedoLinear[2],a[r+15]=n.metallic,a[r+16]=n.f0Rgb[0],a[r+17]=n.f0Rgb[1],a[r+18]=n.f0Rgb[2],a[r+19]=n.roughness,a[r+20]=n.ior,a[r+21]=n.transmission,a[r+22]=+!!n.isMetal,a[r+23]=+!!n.isElectrolyte,a[r+24]=n.sigmaSPerM,a[r+25]=n.stdPotentialV,a[r+26]=n.seebeckVK,a[r+27]=n.tcScK,a[r+28]=n.mSatT,a[r+29]=n.curieTK,a[r+30]=n.relativePermeability,a[r+31]=n.chiMag,a[r+32]=n.nuclear.macroSigF1,a[r+33]=n.nuclear.macroSigF2,a[r+34]=n.nuclear.macroSigA1,a[r+35]=n.nuclear.macroSigA2,a[r+36]=n.nuclear.macroSigS12,a[r+37]=n.nuclear.nuFiss,a[r+38]=n.nuclear.eFissJ,a[r+39]=n.nuclear.macroSigTr}return Object.freeze({schema:_e,count:i,keys:Object.freeze(t),keyToIndex:n,materials:Object.freeze(o),packed:a})}function Ie(e){let t=e?.materials||[],n=Math.max(1,t.length),r=new Float32Array(n*32);for(let e=0;e<t.length;e+=1){let n=t[e],i=e*32,a=1/Math.max(0x56bc75e2d63100000,n.nAtomM3||5e28);r[i+0]=n.rhoSolid,r[i+1]=n.bulkModulusPa,r[i+2]=n.shearModulusPa,r[i+3]=n.yieldPa,r[i+4]=n.meltTempK,r[i+5]=n.boilTempK,r[i+6]=n.cpJKgK,r[i+7]=n.thermalCondWMK,r[i+8]=n.latentHeatFusionJKg,r[i+9]=n.latentHeatVapJKg,r[i+10]=n.thermalExpK1,r[i+11]=n.molarMassKgMol,r[i+12]=n.sigmaSPerM,r[i+13]=n.tcScK,r[i+14]=n.bCrit2T,r[i+15]=n.jc0AM2,r[i+16]=(n.nuclear?.macroSigA1||0)*a,r[i+17]=(n.nuclear?.macroSigF1||0)*a,r[i+18]=(n.nuclear?.macroSigA2||0)*a,r[i+19]=(n.nuclear?.macroSigF2||0)*a,r[i+20]=(n.nuclear?.macroSigS12||0)*a,r[i+21]=n.nuclear?.nuFiss||0,r[i+22]=n.nuclear?.eFissJ||0,r[i+23]=n.nAtomM3||5e28,r[i+24]=n.albedoLinear[0],r[i+25]=n.albedoLinear[1],r[i+26]=n.albedoLinear[2],r[i+27]=n.metallic,r[i+28]=n.f0Rgb[0],r[i+29]=n.f0Rgb[1],r[i+30]=n.f0Rgb[2],r[i+31]=n.roughness}return r}Object.freeze(Object.assign(Object.create(null),{CH4:Object.freeze({reactants:Object.freeze([Object.freeze({formula:`CH4`,coefficient:1}),Object.freeze({formula:`O2`,coefficient:2})]),products:Object.freeze([Object.freeze({formula:`CO2`,coefficient:1}),Object.freeze({formula:`H2O`,coefficient:2,phase:`gas`})])}),H2:Object.freeze({reactants:Object.freeze([Object.freeze({formula:`H2`,coefficient:2}),Object.freeze({formula:`O2`,coefficient:1})]),products:Object.freeze([Object.freeze({formula:`H2O`,coefficient:2,phase:`gas`})])}),C:Object.freeze({reactants:Object.freeze([Object.freeze({formula:`C`,coefficient:1}),Object.freeze({formula:`O2`,coefficient:1})]),products:Object.freeze([Object.freeze({formula:`CO2`,coefficient:1})])})}));var Le=`ulg.workshop.emergent-assembly.v1`,Re=`ulg_workshop_emergent_templates_v1`,ze=`ulg.workshop.eshkol-distilled-closure.v1`,Be=512e3,Ve=.004,He=Object.freeze({Box:0,Cylinder:1,Sphere:2,Tube:3,Cone:4,Torus:5,Gear:6,Blade:7}),Ue=Object.freeze([`Box`,`Cylinder`,`Sphere`,`Tube`,`Cone`,`Torus`,`Gear`,`Blade`]),We=Object.freeze({none:0,h2o:1,fuel_air:2,dt_plasma:3}),Ge=Object.freeze({earth_lab:Object.freeze({id:`earth_lab`,label:`Earth Lab (1 atm Air, 9.81 m/s²)`,gravityY:-9.81,ambientPressurePa:101325,ambientTempK:300,floorMuScale:1}),moon_vac:Object.freeze({id:`moon_vac`,label:`Lunar Vacuum (0 Pa, 1.62 m/s²)`,gravityY:-1.62,ambientPressurePa:100,ambientTempK:250,floorMuScale:1}),mars_atmo:Object.freeze({id:`mars_atmo`,label:`Mars Bench (610 Pa, 3.72 m/s²)`,gravityY:-3.72,ambientPressurePa:610,ambientTempK:240,floorMuScale:1}),zero_g:Object.freeze({id:`zero_g`,label:`Orbital Micro-G (1 atm, 0 m/s²)`,gravityY:0,ambientPressurePa:101325,ambientTempK:300,floorMuScale:1}),high_grip:Object.freeze({id:`high_grip`,label:`High-Traction Test Track (9.81 m/s²)`,gravityY:-9.81,ambientPressurePa:101325,ambientTempK:300,floorMuScale:1.65})});function H(e){if(typeof e==`number`)return Number.isFinite(e)?e:null;if(typeof e==`string`){let t=e.trim();if(!t)return null;let n=Number(t);return Number.isFinite(n)?n:null}return null}function U(e,t){let n=H(e);return n===null?t:n}function W(e,t,n){return Math.max(t,Math.min(n,Number.isFinite(e)?e:t))}function Ke(e=[0,0,0]){let t=U(e[0],0)*Math.PI/180,n=U(e[1],0)*Math.PI/180,r=U(e[2],0)*Math.PI/180,i=Math.cos(t*.5),a=Math.sin(t*.5),o=Math.cos(n*.5),s=Math.sin(n*.5),c=Math.cos(r*.5),l=Math.sin(r*.5),u=c*o*a-l*s*i,d=c*s*i+l*o*a,f=l*o*i-c*s*a,p=c*o*i+l*s*a,m=Math.hypot(u,d,f,p)||1;return[u/m,d/m,f/m,p/m]}function qe(e,t){return[e[3]*t[0]+t[3]*e[0]+e[1]*t[2]-e[2]*t[1],e[3]*t[1]+t[3]*e[1]+e[2]*t[0]-e[0]*t[2],e[3]*t[2]+t[3]*e[2]+e[0]*t[1]-e[1]*t[0],e[3]*t[3]-e[0]*t[0]-e[1]*t[1]-e[2]*t[2]]}function Je(e){return[-e[0],-e[1],-e[2],e[3]]}function Ye(e){let t=Math.hypot(e[0],e[1],e[2],e[3]);return t>1e-8?[e[0]/t,e[1]/t,e[2]/t,e[3]/t]:[0,0,0,1]}function Xe(e,t){let n=2*(e[1]*t[2]-e[2]*t[1]),r=2*(e[2]*t[0]-e[0]*t[2]),i=2*(e[0]*t[1]-e[1]*t[0]);return[t[0]+e[3]*n+(e[1]*i-e[2]*r),t[1]+e[3]*r+(e[2]*n-e[0]*i),t[2]+e[3]*i+(e[0]*r-e[1]*n)]}function Ze(e){let[t,n,r,i]=e,a=t+t,o=n+n,s=r+r,c=t*a,l=t*o,u=t*s,d=n*o,f=n*s,p=r*s,m=i*a,h=i*o,g=i*s;return[1-(d+p),l-g,u+h,l+g,1-(c+p),f-m,u-h,f+m,1-(c+d)]}function Qe(e){let t=e[0]*(e[4]*e[8]-e[5]*e[7])-e[1]*(e[3]*e[8]-e[5]*e[6])+e[2]*(e[3]*e[7]-e[4]*e[6])<0?-1:1,n=e[0],r=e[1],i=e[2]*t,a=e[3],o=e[4],s=e[5]*t,c=e[6],l=e[7],u=e[8]*t,d=n+o+u,f,p,m,h;if(d>0){let e=Math.sqrt(d+1)*2;h=.25*e,f=(l-s)/e,p=(i-c)/e,m=(a-r)/e}else if(n>o&&n>u){let e=Math.sqrt(1+n-o-u)*2;h=(l-s)/e,f=.25*e,p=(r+a)/e,m=(i+c)/e}else if(o>u){let e=Math.sqrt(1+o-n-u)*2;h=(i-c)/e,f=(r+a)/e,p=.25*e,m=(s+l)/e}else{let e=Math.sqrt(1+u-n-o)*2;h=(a-r)/e,f=(i+c)/e,p=(s+l)/e,m=.25*e}return Ye([f,p,m,h])}function $e(e){let t=[e[0],e[1],e[2],e[3],e[4],e[5],e[6],e[7],e[8]],n=[1,0,0,0,1,0,0,0,1],r=[[0,1],[0,2],[1,2]];for(let e=0;e<8;e+=1)for(let[e,i]of r){let r=t[e*3+i];if(Math.abs(r)<1e-12)continue;let a=t[e*3+e],o=t[i*3+i],s=(o-a)/(2*r),c=s>=0?1/(s+Math.sqrt(1+s*s)):-1/(-s+Math.sqrt(1+s*s)),l=1/Math.sqrt(1+c*c),u=c*l;t[e*3+e]=a-c*r,t[i*3+i]=o+c*r,t[e*3+i]=0,t[i*3+e]=0;let d=3-e-i,f=t[d*3+e],p=t[d*3+i];t[d*3+e]=l*f-u*p,t[e*3+d]=t[d*3+e],t[d*3+i]=u*f+l*p,t[i*3+d]=t[d*3+i];for(let t=0;t<3;t+=1){let r=n[t*3+e],a=n[t*3+i];n[t*3+e]=l*r-u*a,n[t*3+i]=u*r+l*a}}return{diag:[Math.max(1e-5,t[0]),Math.max(1e-5,t[4]),Math.max(1e-5,t[8])],quat:Qe(n)}}function et(e,t){let n=e.shape||`Box`,r=Math.max(.015,U(e.scale?.[0],.12)),i=Math.max(.015,U(e.scale?.[1],.12)),a=Math.max(.015,U(e.scale?.[2],.12)),o=W(U(e.innerRadiusRatio,.65),.15,.92),s=0,c=0,l=0,u=0;if(n===`Sphere`){let e=Math.max(.015,(r+i+a)/3);s=4/3*Math.PI*e*e*e;let n=Math.max(1e-4,s*t);return c=.4*n*e*e,l=c,u=c,{vol:s,mass:n,inertiaLocal:[c,l,u],boundR:e}}if(n===`Cylinder`||n===`Gear`){let e=.5*(r+a),o=2*i;s=Math.PI*e*e*o*(n===`Gear`?.92:1);let d=Math.max(1e-4,s*t);return l=.5*d*e*e,c=1/12*d*(3*e*e+o*o),u=c,{vol:s,mass:d,inertiaLocal:[c,l,u],boundR:Math.hypot(e,i)}}if(n===`Tube`){let e=.5*(r+a),n=e*o,d=2*i;s=Math.max(1e-6,Math.PI*(e*e-n*n)*d);let f=Math.max(1e-4,s*t);return l=.5*f*(e*e+n*n),c=1/12*f*(3*(e*e+n*n)+d*d),u=c,{vol:s,mass:f,inertiaLocal:[c,l,u],boundR:Math.hypot(e,i)}}if(n===`Torus`){let e=Math.max(.02,.5*(r+a)*.72),n=Math.max(.012,Math.min(i,.5*(r+a)*.28));s=2*Math.PI*Math.PI*e*n*n;let o=Math.max(1e-4,s*t);return l=o*(e*e+.75*n*n),c=o*(.5*e*e+.625*n*n),u=c,{vol:s,mass:o,inertiaLocal:[c,l,u],boundR:Math.hypot(e+n,n)}}if(n===`Cone`){let e=.5*(r+a),n=2*i;s=1/3*Math.PI*e*e*n;let o=Math.max(1e-4,s*t);return l=.3*o*e*e,c=.15*o*e*e+.0375*o*n*n,u=c,{vol:s,mass:o,inertiaLocal:[c,l,u],comLocal:[0,-.5*i,0],boundR:Math.hypot(e,1.5*i)}}s=8*r*i*a;let d=Math.max(1e-4,s*t);return c=1/3*d*(i*i+a*a),l=1/3*d*(r*r+a*a),u=1/3*d*(r*r+i*i),{vol:s,mass:d,inertiaLocal:[c,l,u],comLocal:[0,0,0],boundR:Math.hypot(r,i,a)}}function tt(e,t,n=``){return typeof e==`string`&&e.trim().slice(0,t).trim()||n}function nt(e){if(!e||typeof e!=`object`||Array.isArray(e)||e.schema!==`ulg.workshop.eshkol-distilled-closure.v1`||!Array.isArray(e.validityBox)||e.validityBox.length<2)return null;let t=H(e.validityBox[0]),n=H(e.validityBox[1]);if(t===null||n===null||!(n>t)||!Array.isArray(e.coefficients)||e.coefficients.length===0||e.coefficients.length>64)return null;let r=[];for(let t=0;t<e.coefficients.length;t+=1){let n=H(e.coefficients[t]);if(n===null)return null;r.push(n)}let i=H(e.degree),a=H(e.maxRelError),o=H(e.maxAbsError);if(i===null||a===null||a<0)return null;let s=tt(e.axisName,48,`temperatureK`),c=tt(e.axisUnit,16,``),l=tt(e.observable,48,`observable`),u=tt(e.outputUnit,16,``),d=tt(e.geometryFingerprint,128,``),f=Array.isArray(e.packedGpuTable)&&e.packedGpuTable.length<=256?e.packedGpuTable.map(e=>U(e,0)):[];return Object.freeze({schema:ze,lawId:tt(e.lawId,128,`workshop-distilled:${l}`),sourceHash:tt(e.sourceHash,128,``),domainHash:tt(e.domainHash,128,``),invalidationKey:tt(e.invalidationKey,128,``),geometryFingerprint:d,axisName:s,axisUnit:c,observable:l,outputUnit:u,validityBox:Object.freeze([t,n]),degree:Math.max(1,Math.min(32,Math.trunc(i))),coefficients:Object.freeze(r),packedGpuTable:Object.freeze(f),maxAbsError:o===null?0:Math.max(0,o),maxRelError:Math.max(0,a),certifiedWithinTolerance:!!(e.certifiedWithinTolerance&&a<=.25),fallbackPolicy:`strict`,scientificValidation:!1,distilledAtIso:tt(e.distilledAtIso,40,``)})}function rt(e={},t=0){let n=e&&typeof e==`object`&&!Array.isArray(e)?e:{},r=Ue.includes(n.shape)?n.shape:`Box`,i=String(n.cavityFill||`none`).trim().toLowerCase(),a=Object.prototype.hasOwnProperty.call(We,i)?i:`none`,o=(typeof n.id==`string`?n.id.trim().slice(0,64).trim():``)||`part-${t+1}`,s=(typeof n.material==`string`?n.material.trim().slice(0,24).trim():``)||`Fe`,c=(typeof n.name==`string`?n.name.trim().slice(0,64).trim():``)||`${s} ${r} ${t+1}`,l=(typeof n.weldGroupId==`string`?n.weldGroupId.trim().slice(0,48).trim():``)||null,u=Array.isArray(n.pos)?n.pos:[],d=Array.isArray(n.rotDeg)?n.rotDeg:[],f=Array.isArray(n.scale)?n.scale:[],p=Array.isArray(n.magnetizationT)?n.magnetizationT:[0,0,0],m=Array.isArray(n.initVel)?n.initVel:[0,0,0],h=Array.isArray(n.initAngVel)?n.initAngVel:[0,0,0];return{id:o,name:c,shape:r,material:s,pos:[W(U(u[0],0),-12,12),W(U(u[1],.3),.02,12),W(U(u[2],0),-12,12)],rotDeg:[W(U(d[0],0),-360,360),W(U(d[1],0),-360,360),W(U(d[2],0),-360,360)],scale:[W(U(f[0],.14),.015,4),W(U(f[1],.14),.015,4),W(U(f[2],.14),.015,4)],innerRadiusRatio:W(U(n.innerRadiusRatio,.68),.18,.9),teeth:Math.max(6,Math.min(24,Math.round(U(n.teeth,12)))),weldGroupId:l,isStatic:!!n.isStatic,tempK:W(U(n.tempK,300),1.8,18e7),initVel:[W(U(m[0],0),-50,50),W(U(m[1],0),-50,50),W(U(m[2],0),-50,50)],initAngVel:[W(U(h[0],0),-120,120),W(U(h[1],0),-120,120),W(U(h[2],0),-120,120)],magnetizationT:[W(U(p[0],0),-2.5,2.5),W(U(p[1],0),-2.5,2.5),W(U(p[2],0),-2.5,2.5)],coilCurrentA:W(U(n.coilCurrentA,0),-5e6,5e6),cavityFill:a,continuum:!!n.continuum}}function G(e={}){let t=e&&typeof e==`object`&&!Array.isArray(e)?e:{},n=Array.isArray(t.parts)?t.parts.filter(e=>e&&typeof e==`object`&&!Array.isArray(e)).slice(0,384):[],r=new Set,i=n.map((e,t)=>{let n=rt(e,t),i=n.id,a=1;for(;r.has(i);)i=`${n.id.slice(0,56)}-${a}`,a+=1;return r.add(i),{...n,id:i}}),a=typeof t.environment==`string`&&Object.prototype.hasOwnProperty.call(Ge,t.environment)?t.environment:`earth_lab`,o=tt(t.id,64,``),s=tt(t.name,80,``);return{schema:Le,id:o||`custom-assembly`,name:s||`Untitled Assembly`,description:tt(t.description,320,``),environment:a,parts:i,eshkolClosure:nt(t.eshkolClosure)}}function it(e){let t=G(e),n=new Map,r=0;return{schema:Le,id:`anon`,name:`anon`,description:``,environment:t.environment,eshkolClosure:null,parts:t.parts.map((e,t)=>{let i=null;return e.weldGroupId&&(n.has(e.weldGroupId)||(n.set(e.weldGroupId,`g${r}`),r+=1),i=n.get(e.weldGroupId)),{...e,id:`p${t}`,name:`p${t}`,weldGroupId:i}})}}var at=Math.cos(-.45),ot=Math.sin(-.45),st=Math.cos(.45),ct=Math.sin(.45);function lt(e,t){let n=t[0],r=t[1],i=t[2],a=e.scale,o=Math.max(.015,a[0]),s=Math.max(.015,a[1]),c=Math.max(.015,a[2]),l=e.shape;if(l===`Sphere`){let e=Math.max(.015,(o+s+c)/3);return Math.hypot(n,r,i)-e}if(l===`Cylinder`||l===`Gear`){let e=.5*(o+c),t=Math.hypot(n,i)-e,a=Math.abs(r)-s;return Math.hypot(Math.max(t,0),Math.max(a,0))+Math.min(Math.max(t,a),0)}if(l===`Tube`){let t=.5*(o+c),a=t*W(e.innerRadiusRatio||.65,.15,.92),l=Math.hypot(n,i),u=Math.max(l-t,a-l),d=Math.abs(r)-s;return Math.hypot(Math.max(u,0),Math.max(d,0))+Math.min(Math.max(u,d),0)}if(l===`Torus`){let e=.5*(o+c),t=Math.max(.02,e*.72),a=Math.max(.012,Math.min(s,e*.28));return Math.hypot(Math.hypot(n,i)-t,r)-a}if(l===`Cone`){let e=.5*(o+c),t=2*s,a=Math.hypot(n,i),l=r-s,u=e,d=-t,f=u*u+d*d,p=W((a*u+l*d)/Math.max(1e-12,f),0,1),m=a-u*p,h=l-d*p,g=a-e*W(a/Math.max(1e-12,e),0,1),_=l+t,v=Math.min(m*m+h*h,g*g+_*_),y=Math.max(d*(a-e)-u*(l+t),-(l+t),l);return Math.sqrt(v)*(y<=0?-1:1)}if(l===`Blade`){let e=n*at-i*ot,t=n*ot+i*at;n=e,i=t}let u=Math.abs(n)-o,d=Math.abs(r)-s,f=Math.abs(i)-c;return Math.hypot(Math.max(u,0),Math.max(d,0),Math.max(f,0))+Math.min(Math.max(u,d,f),0)}function ut(e){let t=Ke(e.rotDeg),n=Je(t),r=e.pos,i=e.scale,a=Math.max(.015,i[0]),o=Math.max(.015,i[1]),s=Math.max(.015,i[2]),c=e.shape,l=[];if(c===`Sphere`){let e=Math.max(.015,(a+o+s)/3);l.push([0,0,0],[e,0,0],[-e,0,0],[0,e,0],[0,-e,0],[0,0,e],[0,0,-e]);let t=e/Math.sqrt(3);for(let e of[-t,t])for(let n of[-t,t])for(let r of[-t,t])l.push([e,n,r])}else if(c===`Tube`){let t=.5*(a+s),n=t*W(e.innerRadiusRatio||.65,.15,.92),r=.5*(t+n);for(let e of[-o,0,o])for(let i=0;i<12;i+=1){let a=i/12*Math.PI*2,o=Math.cos(a),s=Math.sin(a);l.push([t*o,e,t*s]),l.push([r*o,e,r*s]),l.push([n*o,e,n*s])}}else if(c===`Cylinder`||c===`Gear`){let e=.5*(a+s);l.push([0,0,0],[0,-o,0],[0,o,0]);for(let t of[-o,0,o])for(let n=0;n<12;n+=1){let r=n/12*Math.PI*2;l.push([e*Math.cos(r),t,e*Math.sin(r)])}}else if(c===`Cone`){let e=.5*(a+s);l.push([0,o,0],[0,-o,0],[0,0,0]);for(let t=0;t<12;t+=1){let n=t/12*Math.PI*2,r=Math.cos(n),i=Math.sin(n);l.push([e*r,-o,e*i],[.5*e*r,0,.5*e*i])}}else if(c===`Torus`){let e=.5*(a+s),t=Math.max(.02,e*.72),n=Math.max(.012,Math.min(o,e*.28));for(let e=0;e<16;e+=1){let r=e/16*Math.PI*2,i=Math.cos(r),a=Math.sin(r);l.push([t*i,0,t*a],[(t+n)*i,0,(t+n)*a],[(t-n)*i,0,(t-n)*a],[t*i,n,t*a],[t*i,-n,t*a])}}else for(let e of[-1,0,1])for(let t of[-1,0,1])for(let n of[-1,0,1]){let r=e*a,i=t*o,u=n*s;if(c===`Blade`){let e=r*st-u*ct,t=r*ct+u*st;r=e,u=t}l.push([r,i,u])}let u=1/0,d=1/0,f=1/0,p=-1/0,m=-1/0,h=-1/0,g=Array(l.length);for(let e=0;e<l.length;e+=1){let n=Xe(t,l[e]),i=n[0]+r[0],a=n[1]+r[1],o=n[2]+r[2];g[e]=[i,a,o],i<u&&(u=i),i>p&&(p=i),a<d&&(d=a),a>m&&(m=a),o<f&&(f=o),o>h&&(h=o)}return{part:e,pos:r,invQ:n,worldPts:g,min:[u,d,f],max:[p,m,h]}}function dt(e,t){let n=[t[0]-e.pos[0],t[1]-e.pos[1],t[2]-e.pos[2]];return lt(e.part,Xe(e.invQ,n))}function ft(e,t,n=Ve,r=null,i=null){let a=r||ut(e),o=i||ut(t),s=Math.max(0,a.min[0]-o.max[0],o.min[0]-a.max[0]),c=Math.max(0,a.min[1]-o.max[1],o.min[1]-a.max[1]),l=Math.max(0,a.min[2]-o.max[2],o.min[2]-a.max[2]);if(s*s+c*c+l*l>n*n)return!1;for(let e=0;e<a.worldPts.length;e+=1)if(dt(o,a.worldPts[e])<=n)return!0;for(let e=0;e<o.worldPts.length;e+=1)if(dt(a,o.worldPts[e])<=n)return!0;let u=.5*n,d=Math.max(a.min[0],o.min[0])-u,f=Math.min(a.max[0],o.max[0])+u,p=Math.max(a.min[1],o.min[1])-u,m=Math.min(a.max[1],o.max[1])+u,h=Math.max(a.min[2],o.min[2])-u,g=Math.min(a.max[2],o.max[2])+u;if(d<=f&&p<=m&&h<=g)for(let e=0;e<3;e+=1){let t=d+(f-d)*(e*.5);for(let e=0;e<3;e+=1){let n=p+(m-p)*(e*.5);for(let e=0;e<3;e+=1){let r=[t,n,h+(g-h)*(e*.5)];if(dt(a,r)<=u&&dt(o,r)<=u)return!0}}}return!1}function pt(e=[],t=Ve){let n=Array.isArray(e)?e:[],r=n.map(e=>ut(rt(e))),i=new Map,a=[];for(let e=0;e<n.length;e+=1){let t=r[e].part;if(t.weldGroupId){let n=i.get(t.weldGroupId);n||(n={weldGroupId:t.weldGroupId,partIndices:[]},i.set(t.weldGroupId,n),a.push({kind:`weld`,bucket:n})),n.partIndices.push(e)}else a.push({kind:`single`,partIndex:e,key:t.id})}let o=[],s=[];for(let e of a){if(e.kind===`single`){o.push({key:e.key,weldGroupId:null,partIndices:[e.partIndex]});continue}let{weldGroupId:n,partIndices:i}=e.bucket;if(i.length<=1){o.push({key:n,weldGroupId:n,partIndices:[...i]});continue}let a=new Uint8Array(i.length),c=[];for(let e=0;e<i.length;e+=1){if(a[e])continue;a[e]=1;let n=[e],o=[];for(;n.length>0;){let e=i[n.shift()];o.push(e);for(let o=0;o<i.length;o+=1){if(a[o])continue;let s=i[o];ft(r[e].part,r[s].part,t,r[e],r[s])&&(a[o]=1,n.push(o))}}c.push(o)}if(c.length===1)o.push({key:n,weldGroupId:n,partIndices:c[0]});else{s.push({weldGroupId:n,componentCount:c.length,components:c.map(e=>e.map(e=>r[e].part.id))});for(let e=0;e<c.length;e+=1)o.push({key:`${n}#${e}`,weldGroupId:n,partIndices:c[e]})}}return{groups:o,disconnectedWeldSplits:s,probes:r}}function mt(e,{gridDims:t=[24,18,24],domainPaddingM:n=.55}={}){let r=G(e),i=Ge[r.environment]||Ge.earth_lab,a=Fe(r.parts.map(e=>e.material)),o=[],s=[];for(let e=0;e<r.parts.length;e+=1){let t=r.parts[e];t.continuum?s.push({...t,matIdx:a.keyToIndex.get(t.material)??0}):o.push(t)}let{groups:c,disconnectedWeldSplits:l}=pt(o,Ve);if(c.length>96)throw RangeError(`Assembly exceeds 96 rigid body limit (${c.length} physical bodies)`);let u=[],d=[],f=1/0,p=0,m=1/0,h=-1/0,g=1.6,_=-1/0;for(let e=0;e<s.length;e+=1){let t=s[e],n=Math.hypot(t.scale[0],t.scale[1],t.scale[2]);f=Math.min(f,t.pos[0]-n),h=Math.max(h,t.pos[0]+n),p=Math.min(p,Math.max(0,t.pos[1]-n)),g=Math.max(g,t.pos[1]+n),m=Math.min(m,t.pos[2]-n),_=Math.max(_,t.pos[2]+n)}let v=!1,y=!1,b=!1,x=!1,S=!1,C=!1,w=1/0,T=-1/0;for(let e=0;e<c.length;e+=1){let t=c[e],n=t.partIndices.map(e=>{let t=o[e],n=a.keyToIndex.get(t.material)??0,r=a.materials[n];return{partIndex:e,part:t,matIdx:n,mat:r,geom:et(t,r.rhoSolid),qWorld:Ke(t.rotDeg)}}),r=n.some(e=>e.part.isStatic),i=0,s=0,l=0,p=0,E=0,D=0,O=0,k=0,A=0,j=0,M=0;for(let e of n){let t=e.geom.comLocal?Xe(e.qWorld,e.geom.comLocal):[0,0,0];e.posCm=[e.part.pos[0]+t[0],e.part.pos[1]+t[1],e.part.pos[2]+t[2]],i+=e.geom.mass,s+=e.geom.mass*e.posCm[0],l+=e.geom.mass*e.posCm[1],p+=e.geom.mass*e.posCm[2],E+=e.geom.mass*e.part.tempK,D+=e.geom.mass*e.part.initVel[0],O+=e.geom.mass*e.part.initVel[1],k+=e.geom.mass*e.part.initVel[2],A+=e.geom.mass*e.part.initAngVel[0],j+=e.geom.mass*e.part.initAngVel[1],M+=e.geom.mass*e.part.initAngVel[2];let n=Math.hypot(e.part.magnetizationT[0],e.part.magnetizationT[1],e.part.magnetizationT[2]);(e.mat.nuclear.macroSigF2>1e-4||e.mat.nuclear.macroSigF1>1e-4)&&(v=!0),(e.mat.isElectrolyte||e.mat.mSatT>.05&&n>1e-4||Math.abs(e.part.coilCurrentA)>1)&&(y=!0),!e.mat.isElectrolyte&&e.mat.sigmaSPerM>10&&(e.part.tempK<w&&(w=e.part.tempK),e.part.tempK>T&&(T=e.part.tempK)),e.part.cavityFill===`h2o`&&(b=!0,C=!0),e.part.cavityFill===`fuel_air`&&(b=!0,S=!0),e.part.cavityFill===`dt_plasma`&&(y=!0,x=!0)}let N=1/Math.max(1e-6,i);s*=N,l*=N,p*=N,E*=N,D*=N,O*=N,k*=N,A*=N,j*=N,M*=N;let P=[0,Math.sin(-.225),0,Math.cos(-.225)],F=[0,0,0,0,0,0,0,0,0];for(let e of n){let t=e.part.shape===`Blade`?Ye(qe(e.qWorld,P)):e.qWorld;e.qInertia=t;let n=Ze(t),[r,i,a]=e.geom.inertiaLocal;for(let e=0;e<3;e+=1)for(let t=0;t<3;t+=1)F[e*3+t]+=n[e*3+0]*r*n[t*3+0]+n[e*3+1]*i*n[t*3+1]+n[e*3+2]*a*n[t*3+2];let o=e.posCm[0]-s,c=e.posCm[1]-l,u=e.posCm[2]-p,d=o*o+c*c+u*u;F[0]+=e.geom.mass*(d-o*o),F[1]+=e.geom.mass*(-o*c),F[2]+=e.geom.mass*(-o*u),F[3]+=e.geom.mass*(-c*o),F[4]+=e.geom.mass*(d-c*c),F[5]+=e.geom.mass*(-c*u),F[6]+=e.geom.mass*(-u*o),F[7]+=e.geom.mass*(-u*c),F[8]+=e.geom.mass*(d-u*u)}let{diag:I,quat:ee}=n.length===1?{diag:n[0].geom.inertiaLocal,quat:n[0].qInertia}:$e(F),L=Je(ee),R=d.length,z=.05;for(let t of n){let n=Xe(L,[t.part.pos[0]-s,t.part.pos[1]-l,t.part.pos[2]-p]),r=Ye(qe(L,t.qWorld)),i=Math.hypot(n[0],n[1],n[2])+t.geom.boundR;i>z&&(z=i),f=Math.min(f,t.part.pos[0]-t.geom.boundR),h=Math.max(h,t.part.pos[0]+t.geom.boundR),g=Math.max(g,t.part.pos[1]+t.geom.boundR),m=Math.min(m,t.part.pos[2]-t.geom.boundR),_=Math.max(_,t.part.pos[2]+t.geom.boundR);let a=t.part.magnetizationT,o=Math.hypot(a[0],a[1],a[2]),c=t.mat.mSatT>1e-4&&o>1e-6?Math.min(o,t.mat.mSatT)/o:0,u=[a[0]*c,a[1]*c,a[2]*c],v=Xe(Je(t.qWorld),u);d.push({partIndex:t.partIndex,partId:t.part.id,bodyIdx:e,shapeId:He[t.part.shape]??0,matIdx:t.matIdx,localPos:n,localQuat:r,scale:[...t.part.scale],innerRadiusRatio:t.part.innerRadiusRatio,teeth:t.part.teeth,cavityFillId:We[t.part.cavityFill]??0,magLocal:v,coilCurrentA:t.part.coilCurrentA,tempK:t.part.tempK})}let te=Xe(L,[A,j,M]),ne=Xe(ee,[I[0]*te[0],I[1]*te[1],I[2]*te[2]]);u.push({bodyIdx:e,key:t.key,isStatic:r,pos:[s,l,p],quat:ee,mass:r?0:i,initMass:i,linMom:r?[0,0,0]:[i*D,i*O,i*k],angMom:r?[0,0,0]:ne,inertiaPrin:[Math.max(1e-5,I[0]),Math.max(1e-5,I[1]),Math.max(1e-5,I[2])],boundR:z,subOff:R,subCnt:n.length,primaryMatIdx:n[0].matIdx,avgTempK:E})}let E=u.length,D=d.length,O=new Float32Array(Math.max(1,E)*32);for(let e=0;e<E;e+=1){let t=u[e],n=e*32;O[n+0]=t.pos[0],O[n+1]=t.pos[1],O[n+2]=t.pos[2],O[n+3]=t.mass,O[n+4]=t.quat[0],O[n+5]=t.quat[1],O[n+6]=t.quat[2],O[n+7]=t.quat[3],O[n+8]=t.linMom[0],O[n+9]=t.linMom[1],O[n+10]=t.linMom[2],O[n+11]=.015,O[n+12]=t.angMom[0],O[n+13]=t.angMom[1],O[n+14]=t.angMom[2],O[n+15]=.012,O[n+16]=t.inertiaPrin[0],O[n+17]=t.inertiaPrin[1],O[n+18]=t.inertiaPrin[2],O[n+19]=t.boundR,O[n+20]=t.subOff,O[n+21]=t.subCnt,O[n+22]=t.primaryMatIdx,O[n+23]=+!!t.isStatic,O[n+24]=t.avgTempK,O[n+25]=1,O[n+26]=t.initMass,O[n+27]=0,O[n+28]=0,O[n+29]=0,O[n+30]=0,O[n+31]=0}let k=new Float32Array(Math.max(1,D)*24);for(let e=0;e<D;e+=1){let t=d[e],n=e*24;k[n+0]=t.localPos[0],k[n+1]=t.localPos[1],k[n+2]=t.localPos[2],k[n+3]=t.shapeId,k[n+4]=t.localQuat[0],k[n+5]=t.localQuat[1],k[n+6]=t.localQuat[2],k[n+7]=t.localQuat[3],k[n+8]=t.scale[0],k[n+9]=t.scale[1],k[n+10]=t.scale[2],k[n+11]=t.innerRadiusRatio,k[n+12]=t.bodyIdx,k[n+13]=t.matIdx,k[n+14]=t.teeth,k[n+15]=t.cavityFillId,k[n+16]=t.magLocal[0],k[n+17]=t.magLocal[1],k[n+18]=t.magLocal[2],k[n+19]=t.coilCurrentA,k[n+20]=t.tempK,k[n+21]=u[t.bodyIdx]?.avgTempK??t.tempK,k[n+22]=0,k[n+23]=0}Number.isFinite(f)||(f=-1.2,h=1.2,m=-1.2,_=1.2,g=1.8);let A=Math.ceil(Math.max(2.2,h-f+2*n)*2)*.5,j=Math.ceil(Math.max(1.8,g+n)*2)*.5,M=Math.ceil(Math.max(2.2,_-m+2*n)*2)*.5,N=.5*(f+h),P=.5*(m+_),F=[N-.5*A-.25,0,P-.5*M],I=[N+.5*A+.75,j,P+.5*M],ee=C?0:+!!S;return Number.isFinite(w)&&Number.isFinite(T)&&T-w>10&&(y=!0),{schema:Le,assembly:r,environment:i,materialBank:a,bodies:u,subPrims:d,continuumParts:s,bodyCount:E,subCount:D,bodiesPacked:O,subsPacked:k,gridDims:[...t],domainMinM:F,domainMaxM:I,eosMode:ee,disconnectedWeldSplits:l,activePhysics:Object.freeze({mechanics:E>0,continuum:s.length>0,em:y,neutronics:v,fluid:b||v,plasma:x,fuelAir:S,h2o:C})}}function ht(){let e={id:`gear-bearing-bench`,name:`1. Emergent Bearing & Gear Bench`,description:`Zero abstract joints: Cu cylinder shafts spin smoothly inside bolted straddle-mounted Fe Tube journal bearings with tooth-on-tooth meshing W/Ti gears.`,environment:`earth_lab`,parts:[{id:`base`,name:`Fe Base Plate`,shape:`Box`,material:`Fe`,pos:[0,.04,0],scale:[.88,.04,.45],weldGroupId:`frame`,isStatic:!0},{id:`bear-lf`,name:`Left Front Tube Bearing`,shape:`Tube`,material:`Fe`,pos:[-.34,.48,.125],rotDeg:[90,0,0],scale:[.09,.055,.09],innerRadiusRatio:.615,weldGroupId:`frame`,isStatic:!0},{id:`bear-lr`,name:`Left Rear Tube Bearing`,shape:`Tube`,material:`Fe`,pos:[-.34,.48,-.125],rotDeg:[90,0,0],scale:[.09,.055,.09],innerRadiusRatio:.615,weldGroupId:`frame`,isStatic:!0},{id:`bear-rf`,name:`Right Front Tube Bearing`,shape:`Tube`,material:`Fe`,pos:[.34,.48,.125],rotDeg:[90,0,0],scale:[.09,.055,.09],innerRadiusRatio:.615,weldGroupId:`frame`,isStatic:!0},{id:`bear-rr`,name:`Right Rear Tube Bearing`,shape:`Tube`,material:`Fe`,pos:[.34,.48,-.125],rotDeg:[90,0,0],scale:[.09,.055,.09],innerRadiusRatio:.615,weldGroupId:`frame`,isStatic:!0},{id:`post-lf`,name:`Left Front Stanchion`,shape:`Box`,material:`Fe`,pos:[-.34,.2375,.125],scale:[.072,.1625,.05],weldGroupId:`frame`,isStatic:!0},{id:`post-lr`,name:`Left Rear Stanchion`,shape:`Box`,material:`Fe`,pos:[-.34,.2375,-.125],scale:[.072,.1625,.05],weldGroupId:`frame`,isStatic:!0},{id:`post-rf`,name:`Right Front Stanchion`,shape:`Box`,material:`Fe`,pos:[.34,.2375,.125],scale:[.072,.1625,.05],weldGroupId:`frame`,isStatic:!0},{id:`post-rr`,name:`Right Rear Stanchion`,shape:`Box`,material:`Fe`,pos:[.34,.2375,-.125],scale:[.072,.1625,.05],weldGroupId:`frame`,isStatic:!0},{id:`shaft-l`,name:`Left Cu Shaft`,shape:`Cylinder`,material:`Cu`,pos:[-.34,.48,0],rotDeg:[90,0,0],scale:[.05,.235,.05],weldGroupId:`rotor-l`,initAngVel:[0,0,9]},{id:`gear-l`,name:`Drive Gear (12T W)`,shape:`Gear`,material:`W`,pos:[-.34,.48,0],rotDeg:[90,0,0],scale:[.365,.055,.365],teeth:12,weldGroupId:`rotor-l`,initAngVel:[0,0,9]},{id:`shaft-r`,name:`Right Cu Shaft`,shape:`Cylinder`,material:`Cu`,pos:[.34,.48,0],rotDeg:[90,0,0],scale:[.05,.235,.05],weldGroupId:`rotor-r`},{id:`gear-r`,name:`Driven Gear (12T)`,shape:`Gear`,material:`Ti`,pos:[.34,.48,0],rotDeg:[90,0,15],scale:[.365,.055,.365],teeth:12,weldGroupId:`rotor-r`}]},t={id:`electric-motor-cart`,name:`2. Electric Motor Cart (Li-Ion + Faraday Rotor)`,description:`100% emergent: Li|LiF|CoO₂ galvanic stack creates real Mulliken voltage on an insulating Al₂O₃ chassis; touching Cu bus bars & C brushes conduct 3D current J radially through a Cu Faraday disk between permanent Nd stator magnets; J×B Lorentz torque spins the rear axle inside Tube bearings and drives the cart across the floor.`,environment:`high_grip`,parts:[{id:`chassis`,name:`Al₂O₃ Ceramic Chassis`,shape:`Box`,material:`Al2O3`,pos:[.22,.578,0],scale:[.46,.022,.28],weldGroupId:`cart-frame`},{id:`rail-l`,name:`Al₂O₃ Left Frame Rail`,shape:`Box`,material:`Al2O3`,pos:[.03,.578,.24],scale:[.58,.022,.04],weldGroupId:`cart-frame`},{id:`rail-r`,name:`Al₂O₃ Right Frame Rail`,shape:`Box`,material:`Al2O3`,pos:[.03,.578,-.24],scale:[.58,.022,.04],weldGroupId:`cart-frame`},{id:`hang-rl`,name:`Rear-L Bearing Hanger`,shape:`Box`,material:`Al2O3`,pos:[-.46,.459,.24],scale:[.038,.102,.032],weldGroupId:`cart-frame`},{id:`hang-rr`,name:`Rear-R Bearing Hanger`,shape:`Box`,material:`Al2O3`,pos:[-.46,.459,-.24],scale:[.038,.102,.032],weldGroupId:`cart-frame`},{id:`hang-fl`,name:`Front-L Bearing Hanger`,shape:`Box`,material:`Al2O3`,pos:[.52,.459,.24],scale:[.038,.102,.032],weldGroupId:`cart-frame`},{id:`hang-fr`,name:`Front-R Bearing Hanger`,shape:`Box`,material:`Al2O3`,pos:[.52,.459,-.24],scale:[.038,.102,.032],weldGroupId:`cart-frame`},{id:`bear-rl`,name:`Rear-L Tube Bearing`,shape:`Tube`,material:`Al2O3`,pos:[-.46,.28,.24],rotDeg:[90,0,0],scale:[.082,.048,.082],innerRadiusRatio:.61,weldGroupId:`cart-frame`},{id:`bear-rr`,name:`Rear-R Tube Bearing`,shape:`Tube`,material:`Al2O3`,pos:[-.46,.28,-.24],rotDeg:[90,0,0],scale:[.082,.048,.082],innerRadiusRatio:.61,weldGroupId:`cart-frame`},{id:`bear-fl`,name:`Front-L Tube Bearing`,shape:`Tube`,material:`Al2O3`,pos:[.52,.28,.24],rotDeg:[90,0,0],scale:[.082,.048,.082],innerRadiusRatio:.61,weldGroupId:`cart-frame`},{id:`bear-fr`,name:`Front-R Tube Bearing`,shape:`Tube`,material:`Al2O3`,pos:[.52,.28,-.24],rotDeg:[90,0,0],scale:[.082,.048,.082],innerRadiusRatio:.61,weldGroupId:`cart-frame`},{id:`bat-anode`,name:`Li Anode Block`,shape:`Box`,material:`Li`,pos:[.025,.72,0],scale:[.12,.12,.1],weldGroupId:`cart-frame`},{id:`bat-elec`,name:`LiF Electrolyte Layer`,shape:`Box`,material:`LiF`,pos:[.24,.72,0],scale:[.095,.12,.1],weldGroupId:`cart-frame`},{id:`bat-cath`,name:`CoO₂ Cathode Block`,shape:`Box`,material:`CoO2`,pos:[.455,.72,0],scale:[.12,.12,.1],weldGroupId:`cart-frame`},{id:`bus-neg`,name:`Cu Bus Bar (-)`,shape:`Box`,material:`Cu`,pos:[-.24,.72,0],scale:[.22,.07,.068],weldGroupId:`cart-frame`},{id:`brush-rim`,name:`Graphite Rim Brush`,shape:`Box`,material:`C`,pos:[-.46,.6,0],scale:[.095,.082,.062],weldGroupId:`cart-frame`},{id:`bus-pos-stub`,name:`Cu Cathode Crossbar (+)`,shape:`Box`,material:`Cu`,pos:[.54,.72,0],scale:[.085,.062,.39],weldGroupId:`cart-frame`},{id:`bus-pos-l`,name:`Cu Return Rail (+Z)`,shape:`Box`,material:`Cu`,pos:[.04,.72,.34],scale:[.56,.056,.052],weldGroupId:`cart-frame`},{id:`bus-pos-r`,name:`Cu Return Rail (-Z)`,shape:`Box`,material:`Cu`,pos:[.04,.72,-.34],scale:[.56,.056,.052],weldGroupId:`cart-frame`},{id:`brush-hub-l`,name:`Graphite Shaft Brush (+Z)`,shape:`Box`,material:`C`,pos:[-.46,.53,.34],scale:[.095,.19,.052],weldGroupId:`cart-frame`},{id:`brush-hub-r`,name:`Graphite Shaft Brush (-Z)`,shape:`Box`,material:`C`,pos:[-.46,.53,-.34],scale:[.095,.19,.052],weldGroupId:`cart-frame`},{id:`mag-hang-n`,name:`Stator Yoke (+Z)`,shape:`Box`,material:`Al2O3`,pos:[-.46,.52,.175],scale:[.06,.045,.068],weldGroupId:`cart-frame`},{id:`mag-hang-s`,name:`Stator Yoke (-Z)`,shape:`Box`,material:`Al2O3`,pos:[-.46,.52,-.175],scale:[.06,.045,.068],weldGroupId:`cart-frame`},{id:`mag-n`,name:`Nd₂Fe₁₄B Stator Magnet (+Z)`,shape:`Box`,material:`Nd2Fe14B`,pos:[-.46,.42,.112],scale:[.18,.075,.048],magnetizationT:[0,0,1.38],weldGroupId:`cart-frame`},{id:`mag-s`,name:`Nd₂Fe₁₄B Stator Magnet (-Z)`,shape:`Box`,material:`Nd2Fe14B`,pos:[-.46,.42,-.112],scale:[.18,.075,.048],magnetizationT:[0,0,1.38],weldGroupId:`cart-frame`},{id:`axle-rear`,name:`Rear Cu Drive Axle`,shape:`Cylinder`,material:`Cu`,pos:[-.46,.28,0],rotDeg:[90,0,0],scale:[.0435,.5,.0435],weldGroupId:`rear-wheels`},{id:`col-rl`,name:`Rear-L Thrust Collar`,shape:`Cylinder`,material:`Cu`,pos:[-.46,.28,.172],rotDeg:[90,0,0],scale:[.068,.012,.068],weldGroupId:`rear-wheels`},{id:`col-rr`,name:`Rear-R Thrust Collar`,shape:`Cylinder`,material:`Cu`,pos:[-.46,.28,-.172],rotDeg:[90,0,0],scale:[.068,.012,.068],weldGroupId:`rear-wheels`},{id:`rotor-disk`,name:`Cu Faraday Rotor Disk`,shape:`Cylinder`,material:`Cu`,pos:[-.46,.28,0],rotDeg:[90,0,0],scale:[.22,.042,.22],weldGroupId:`rear-wheels`},{id:`wheel-rl`,name:`Rear Left Wheel`,shape:`Cylinder`,material:`Al`,pos:[-.46,.28,.47],rotDeg:[90,0,0],scale:[.28,.022,.28],weldGroupId:`rear-wheels`},{id:`wheel-rr`,name:`Rear Right Wheel`,shape:`Cylinder`,material:`Al`,pos:[-.46,.28,-.47],rotDeg:[90,0,0],scale:[.28,.022,.28],weldGroupId:`rear-wheels`},{id:`axle-front`,name:`Front Fe Axle`,shape:`Cylinder`,material:`Fe`,pos:[.52,.28,0],rotDeg:[90,0,0],scale:[.0435,.5,.0435],weldGroupId:`front-wheels`},{id:`col-fl`,name:`Front-L Thrust Collar`,shape:`Cylinder`,material:`Fe`,pos:[.52,.28,.172],rotDeg:[90,0,0],scale:[.068,.012,.068],weldGroupId:`front-wheels`},{id:`col-fr`,name:`Front-R Thrust Collar`,shape:`Cylinder`,material:`Fe`,pos:[.52,.28,-.172],rotDeg:[90,0,0],scale:[.068,.012,.068],weldGroupId:`front-wheels`},{id:`wheel-fl`,name:`Front Left Wheel`,shape:`Cylinder`,material:`Al`,pos:[.52,.28,.47],rotDeg:[90,0,0],scale:[.28,.022,.28],weldGroupId:`front-wheels`},{id:`wheel-fr`,name:`Front Right Wheel`,shape:`Cylinder`,material:`Al`,pos:[.52,.28,-.47],rotDeg:[90,0,0],scale:[.28,.022,.28],weldGroupId:`front-wheels`}]},n={id:`fission-reactor-turbine`,name:`3. Nuclear Fission Reactor & Steam Turbine`,description:`UO₂ fuel rods + C graphite moderator inside a water-filled 316LN pressure vessel go critical via GPU 2-group neutronics; drag the physical B₄C control rod down to SCRAM! Fission heat boils H₂O (Eshkol IAPWS-97 FVM) and steam drives a bladed Fe turbine + Cu/Nd generator.`,environment:`earth_lab`,parts:[{id:`rx-base`,name:`316LN Reactor Base`,shape:`Cylinder`,material:`316LN`,pos:[-.45,.08,0],scale:[.58,.08,.58],weldGroupId:`reactor-vessel`,isStatic:!0},{id:`rx-wall`,name:`316LN Pressure Vessel`,shape:`Tube`,material:`316LN`,pos:[-.45,.62,0],scale:[.56,.48,.56],innerRadiusRatio:.8,cavityFill:`h2o`,tempK:560,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`rx-lid`,name:`316LN Vessel Head Lid`,shape:`Tube`,material:`316LN`,pos:[-.45,1.13,0],scale:[.58,.04,.58],innerRadiusRatio:.26,tempK:540,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`mod-1`,name:`C Graphite Moderator 1`,shape:`Cylinder`,material:`C`,pos:[-.45,.535,.305],scale:[.095,.385,.095],tempK:560,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`mod-2`,name:`C Graphite Moderator 2`,shape:`Cylinder`,material:`C`,pos:[-.714,.535,-.153],scale:[.095,.385,.095],tempK:560,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`mod-3`,name:`C Graphite Moderator 3`,shape:`Cylinder`,material:`C`,pos:[-.186,.535,-.153],scale:[.095,.385,.095],tempK:560,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`fuel-1`,name:`UO₂ Fuel Bundle A`,shape:`Cylinder`,material:`UO2`,pos:[-.238,.535,.123],scale:[.115,.385,.115],tempK:640,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`fuel-2`,name:`UO₂ Fuel Bundle B`,shape:`Cylinder`,material:`UO2`,pos:[-.662,.535,.123],scale:[.115,.385,.115],tempK:640,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`fuel-3`,name:`UO₂ Fuel Bundle C`,shape:`Cylinder`,material:`UO2`,pos:[-.45,.535,-.245],scale:[.115,.385,.115],tempK:640,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`rod-guide`,name:`316LN Rod Guide Tube`,shape:`Tube`,material:`316LN`,pos:[-.45,1.3,0],scale:[.165,.2,.165],innerRadiusRatio:.72,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`b4c-rod`,name:`B₄C Control Rod Cluster`,shape:`Cylinder`,material:`B4C`,pos:[-.45,1.5,0],scale:[.095,.34,.095],tempK:340,isStatic:!0},{id:`steam-duct`,name:`316LN Steam Nozzle`,shape:`Tube`,material:`316LN`,pos:[.265,.98,0],rotDeg:[0,0,90],scale:[.095,.275,.095],innerRadiusRatio:.78,cavityFill:`h2o`,tempK:580,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`turb-base`,name:`Fe Turbine Skid Plate`,shape:`Box`,material:`Fe`,pos:[.98,.03,0],scale:[.36,.03,.2],weldGroupId:`turb-frame`,isStatic:!0},{id:`turb-stand-f`,name:`Fe Front Bearing Pedestal`,shape:`Box`,material:`Fe`,pos:[.78,.37,0],scale:[.048,.32,.12],weldGroupId:`turb-frame`,isStatic:!0},{id:`turb-stand-r`,name:`Fe Rear Bearing Pedestal`,shape:`Box`,material:`Fe`,pos:[.98,.37,0],scale:[.048,.32,.12],weldGroupId:`turb-frame`,isStatic:!0},{id:`turb-bear-f`,name:`Fe Front Turbine Bearing`,shape:`Tube`,material:`Fe`,pos:[.78,.78,0],rotDeg:[0,0,90],scale:[.105,.052,.105],innerRadiusRatio:.64,weldGroupId:`turb-frame`,isStatic:!0},{id:`turb-bear-r`,name:`Fe Rear Turbine Bearing`,shape:`Tube`,material:`Fe`,pos:[.98,.78,0],rotDeg:[0,0,90],scale:[.105,.052,.105],innerRadiusRatio:.64,weldGroupId:`turb-frame`,isStatic:!0},{id:`gen-stand`,name:`Fe Generator Stator Pedestal`,shape:`Box`,material:`Fe`,pos:[1.26,.31,0],scale:[.05,.27,.14],weldGroupId:`turb-frame`,isStatic:!0},{id:`gen-mag`,name:`Nd₂Fe₁₄B Generator Stator`,shape:`Box`,material:`Nd2Fe14B`,pos:[1.26,.78,0],scale:[.05,.22,.22],magnetizationT:[1.3,0,0],weldGroupId:`turb-frame`,isStatic:!0},{id:`turb-shaft`,name:`Fe Turbine Shaft`,shape:`Cylinder`,material:`Fe`,pos:[.87,.78,0],rotDeg:[0,0,90],scale:[.0615,.27,.0615],weldGroupId:`turbine-rotor`},{id:`turb-hub`,name:`Fe Turbine Rotor Hub`,shape:`Cylinder`,material:`Fe`,pos:[.66,.78,0],rotDeg:[0,0,90],scale:[.095,.06,.095],weldGroupId:`turbine-rotor`},...[0,1,2,3,4,5].map(e=>{let t=e*60,n=t*Math.PI/180,r=.205;return{id:`blade-${e+1}`,name:`Turbine Blade ${e+1}`,shape:`Blade`,material:`Ti`,pos:[.65,Number((.78+r*Math.cos(n)).toFixed(4)),Number((r*Math.sin(n)).toFixed(4))],rotDeg:[t,0,0],scale:[.024,.155,.052],weldGroupId:`turbine-rotor`}}),{id:`gen-disk`,name:`Cu Generator Disk`,shape:`Cylinder`,material:`Cu`,pos:[1.075,.78,0],rotDeg:[0,0,90],scale:[.24,.035,.24],weldGroupId:`turbine-rotor`}]},r=[{id:`cryo-base`,name:`316LN Cryostat Base`,shape:`Cylinder`,material:`316LN`,pos:[0,.07,0],scale:[.68,.07,.68],tempK:4.2,weldGroupId:`tokamak-cryo`,isStatic:!0},{id:`solenoid`,name:`Nb₃Sn Central Solenoid`,shape:`Cylinder`,material:`Nb3Sn`,pos:[0,.82,0],scale:[.25,.69,.25],tempK:4.2,coilCurrentA:45e4,weldGroupId:`tokamak-cryo`,isStatic:!0},...[0,1,2,3].map(e=>{let t=22.5+e*90,n=t*Math.PI/180,r=.885;return{id:`vessel-leg-${e+1}`,name:`316LN Vessel Pier ${e+1}`,shape:`Box`,material:`316LN`,pos:[Number((Math.cos(n)*r).toFixed(3)),.34,Number((Math.sin(n)*r).toFixed(3))],rotDeg:[0,-t,0],scale:[.045,.34,.045],tempK:450,weldGroupId:`tokamak-vessel`,isStatic:!0}}),{id:`plasma-vessel`,name:`W/316LN Plasma Torus Chamber`,shape:`Torus`,material:`W`,pos:[0,.82,0],scale:[.9,.22,.9],innerRadiusRatio:.68,tempK:900,cavityFill:`dt_plasma`,weldGroupId:`tokamak-vessel`,isStatic:!0},{id:`blanket-outer`,name:`Li Breeding Blanket Ring`,shape:`Tube`,material:`Li`,pos:[0,.82,0],scale:[.92,.16,.92],innerRadiusRatio:.92,tempK:650,weldGroupId:`tokamak-vessel`,isStatic:!0}];for(let e=0;e<8;e+=1){let t=e/8*Math.PI*2,n=e/8*360,i=.68;r.push({id:`tf-coil-${e+1}`,name:`Nb₃Sn TF Coil ${e+1}`,shape:`Torus`,material:`Nb3Sn`,pos:[Math.cos(t)*i,.82,Math.sin(t)*i],rotDeg:[90,-n,0],scale:[.58,.085,.58],tempK:4.2,coilCurrentA:85e4,weldGroupId:`tokamak-cryo`,isStatic:!0})}let i={id:`fusion-tokamak`,name:`4. Magnetic Fusion Tokamak (Nb₃Sn + D-T)`,description:`8 cryogenic Nb₃Sn superconducting Torus coils (4.2 K < Tc) generate a real 3D toroidal B-field via GPU Ampere PDE; live 1/B² Braginskii confinement sustains Eshkol Chebyshev Bosch-Hale D-T fusion inside the W/Li torus. Heat a coil above Tc with the Torch to trigger a real quench!`,environment:`earth_lab`,parts:r};function a({prefix:e,cylMat:t=`Fe`,pistonMat:n=`Al`,cavityFill:r=`fuel_air`,cylTempK:i=380,pistonY:a=.96,crankY:o=.38,crankR:s=.16,flywheelR:c=.3,initOmega:l=5.5,crankPinSign:u=1,initPistonVy:d=0,headInnerRadiusRatio:f=0,extraParts:p=[]}){let m=u*s,h=o,g=Math.hypot(m,a-h),_=.5*m,v=.5*(h+a),y=Math.atan2(m,a-h)*180/Math.PI;return[{id:`${e}-base-l`,name:`${t} Bed Rail L`,shape:`Box`,material:t,pos:[-.4,.06,.02],scale:[.18,.06,.28],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-base-r`,name:`${t} Bed Rail R`,shape:`Box`,material:t,pos:[.4,.06,.02],scale:[.18,.06,.28],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-tie-f`,name:`Front Cross-Tie`,shape:`Box`,material:t,pos:[0,.055,.215],scale:[.24,.055,.06],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-tie-r`,name:`Rear Cross-Tie`,shape:`Box`,material:t,pos:[0,.055,-.215],scale:[.24,.055,.06],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-mb-f`,name:`Front Main Bearing`,shape:`Tube`,material:t,pos:[0,o,.215],rotDeg:[90,0,0],scale:[.125,.065,.125],innerRadiusRatio:.632,tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-mb-r`,name:`Rear Main Bearing`,shape:`Tube`,material:t,pos:[0,o,-.215],rotDeg:[90,0,0],scale:[.125,.065,.125],innerRadiusRatio:.632,tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-col-f`,name:`Front Block Post`,shape:`Box`,material:t,pos:[0,.185,.215],scale:[.1,.08,.06],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-col-r`,name:`Rear Block Post`,shape:`Box`,material:t,pos:[0,.185,-.215],scale:[.1,.08,.06],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-riser-f`,name:`Front Cylinder Support Column`,shape:`Box`,material:t,pos:[0,.58,.238],scale:[.1,.085,.034],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-riser-r`,name:`Rear Cylinder Support Column`,shape:`Box`,material:t,pos:[0,.58,-.238],scale:[.1,.085,.034],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-cyl`,name:`${t} Cylinder Bore`,shape:`Tube`,material:t,pos:[0,1.04,0],scale:[.27,.4,.27],innerRadiusRatio:.74,cavityFill:r,tempK:i,weldGroupId:`${e}-block`,isStatic:!0},f>0?{id:`${e}-head`,name:`${t} Cylinder Head`,shape:`Tube`,material:t,pos:[0,1.56,0],scale:[.3,.12,.3],innerRadiusRatio:f,tempK:i,weldGroupId:`${e}-block`,isStatic:!0}:{id:`${e}-head`,name:`${t} Cylinder Head`,shape:`Cylinder`,material:t,pos:[0,1.56,0],scale:[.3,.12,.3],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-cj-f`,name:`Crankshaft Journal F`,shape:`Cylinder`,material:`Fe`,pos:[0,o,.22],rotDeg:[90,0,0],scale:[.0725,.135,.0725],tempK:i,weldGroupId:`${e}-crank`,initAngVel:[0,0,l]},{id:`${e}-cj-r`,name:`Crankshaft Journal R`,shape:`Cylinder`,material:`Fe`,pos:[0,o,-.25],rotDeg:[90,0,0],scale:[.0725,.165,.0725],tempK:i,weldGroupId:`${e}-crank`,initAngVel:[0,0,l]},{id:`${e}-web-f`,name:`Crank Web Front`,shape:`Box`,material:`Fe`,pos:[.5*m,o,.112],scale:[.55*s+.05,.065,.03],tempK:i,weldGroupId:`${e}-crank`,initAngVel:[0,0,l]},{id:`${e}-web-r`,name:`Crank Web Rear`,shape:`Box`,material:`Fe`,pos:[.5*m,o,-.112],scale:[.55*s+.05,.065,.03],tempK:i,weldGroupId:`${e}-crank`,initAngVel:[0,0,l]},{id:`${e}-cpin`,name:`Crankpin`,shape:`Cylinder`,material:`Fe`,pos:[m,h,0],rotDeg:[90,0,0],scale:[.051,.125,.051],tempK:i,weldGroupId:`${e}-crank`,initAngVel:[0,0,l]},{id:`${e}-fly`,name:`W Heavy Flywheel`,shape:`Cylinder`,material:`W`,pos:[0,o,-.35],rotDeg:[90,0,0],scale:[c,.06,c],tempK:i,weldGroupId:`${e}-crank`,initAngVel:[0,0,l]},{id:`${e}-rod-big`,name:`Con-Rod Big-End Eyelet`,shape:`Tube`,material:`Fe`,pos:[m,h,0],rotDeg:[90,0,0],scale:[.104,.068,.104],innerRadiusRatio:.553,tempK:i,weldGroupId:`${e}-conrod`,initVel:[0,d*.65,0]},{id:`${e}-rod-arm`,name:`Con-Rod Beam`,shape:`Box`,material:`Fe`,pos:[_,v,0],rotDeg:[0,0,y],scale:[.036,Math.max(.06,.5*g-.085),.04],tempK:i,weldGroupId:`${e}-conrod`,initVel:[0,d*.65,0]},{id:`${e}-rod-sm`,name:`Con-Rod Small-End Eyelet`,shape:`Tube`,material:`Fe`,pos:[0,a,0],rotDeg:[90,0,0],scale:[.088,.052,.088],innerRadiusRatio:.551,tempK:i,weldGroupId:`${e}-conrod`,initVel:[0,d*.65,0]},{id:`${e}-piston`,name:`${n} Piston Crown`,shape:`Cylinder`,material:n,pos:[0,a+.185,0],scale:[.193,.075,.193],tempK:i,weldGroupId:`${e}-piston`,initVel:[0,d,0]},{id:`${e}-wpin`,name:`Piston Wrist Pin`,shape:`Cylinder`,material:`Fe`,pos:[0,a,0],rotDeg:[90,0,0],scale:[.042,.115,.042],tempK:i,weldGroupId:`${e}-piston`,initVel:[0,d,0]},{id:`${e}-skirt-f`,name:`Piston Boss F`,shape:`Box`,material:n,pos:[0,a+.095,.088],scale:[.062,.105,.024],tempK:i,weldGroupId:`${e}-piston`,initVel:[0,d,0]},{id:`${e}-skirt-r`,name:`Piston Boss R`,shape:`Box`,material:n,pos:[0,a+.095,-.088],scale:[.062,.105,.024],tempK:i,weldGroupId:`${e}-piston`,initVel:[0,d,0]},...p]}let o={id:`steam-piston-engine`,name:`5. Reciprocating Steam Engine`,description:`Glowing C firebox heats a Cu H₂O boiler (~435 K, 4–10 bar steam); steam enters the upper expansion chamber above the Fe piston (power-stroke crank phase), venting through the lower uniflow exhaust port near BDC.`,environment:`earth_lab`,parts:a({prefix:`stm`,cylMat:`Fe`,pistonMat:`Fe`,cavityFill:`h2o`,cylTempK:420,initOmega:10,crankPinSign:-1,extraParts:[{id:`stm-firebox`,name:`Hot Carbon Firebox`,shape:`Box`,material:`C`,pos:[-.78,.235,0],scale:[.28,.235,.26],tempK:760,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-boiler`,name:`Cu Steam Boiler Vessel`,shape:`Tube`,material:`Cu`,pos:[-.78,.96,0],scale:[.32,.5,.32],innerRadiusRatio:.78,cavityFill:`h2o`,tempK:436,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-boiler-lid`,name:`Cu Boiler Pressure Cap`,shape:`Cylinder`,material:`Cu`,pos:[-.78,1.49,0],scale:[.33,.04,.33],tempK:430,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-pipe`,name:`Cu Top Steam Inlet Pipe`,shape:`Tube`,material:`Cu`,pos:[-.41,1.34,0],rotDeg:[0,0,90],scale:[.095,.19,.095],innerRadiusRatio:.76,cavityFill:`h2o`,tempK:430,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-exhaust`,name:`Fe Uniflow Exhaust Port`,shape:`Tube`,material:`Fe`,pos:[.35,.9,0],rotDeg:[0,0,90],scale:[.09,.12,.09],innerRadiusRatio:.74,weldGroupId:`stm-block`,isStatic:!0}]})},s={id:`two-stroke-engine`,name:`6. 2-Stroke Combustion Engine`,description:`Al cylinder bore with fuel-air charge, an onboard Li|LiF|CoO₂ galvanic ignition stack wired via Cu bus to a hot W electrode inside a SiO₂ insulator, open Fe exhaust port, and GPU Arrhenius combustion driving piston, con-rod, and crankshaft on the power stroke.`,environment:`earth_lab`,parts:a({prefix:`ic2`,cylMat:`Al`,pistonMat:`Al`,cavityFill:`fuel_air`,cylTempK:520,pistonY:.88,initOmega:11,crankPinSign:-1,headInnerRadiusRatio:.3,extraParts:[{id:`ic2-ign-pad`,name:`Al₂O₃ Battery Pedestal`,shape:`Box`,material:`Al2O3`,pos:[-.7,.41,0],scale:[.36,.289,.14],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-an`,name:`Li Ignition Anode`,shape:`Box`,material:`Li`,pos:[-.46,.82,0],scale:[.12,.12,.12],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-el`,name:`LiF Ignition Electrolyte`,shape:`Box`,material:`LiF`,pos:[-.7,.82,0],scale:[.119,.119,.119],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-ca`,name:`CoO₂ Ignition Cathode`,shape:`Box`,material:`CoO2`,pos:[-.94,.82,0],scale:[.12,.12,.12],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-gnd`,name:`Cu Ground Return Strap`,shape:`Box`,material:`Cu`,pos:[-.295,.82,0],scale:[.055,.08,.08],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-riser`,name:`Cu HT Ignition Riser`,shape:`Box`,material:`Cu`,pos:[-.94,1.455,0],scale:[.055,.515,.055],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-bus`,name:`Cu Ignition Lead`,shape:`Box`,material:`Cu`,pos:[-.52,2.02,0],scale:[.475,.05,.055],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-plug-iso`,name:`SiO₂ Spark Insulator`,shape:`Tube`,material:`SiO2`,pos:[0,1.77,0],scale:[.088,.15,.088],innerRadiusRatio:.57,weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-plug-gnd`,name:`W Spark Ground Electrode`,shape:`Box`,material:`W`,pos:[.069,1.49,0],scale:[.021,.07,.045],tempK:520,weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-plug-tip`,name:`W Spark Electrode`,shape:`Cylinder`,material:`W`,pos:[0,1.74,0],scale:[.048,.32,.048],tempK:300,weldGroupId:`ic2-plug`,isStatic:!0},{id:`ic2-exhaust`,name:`Fe Side Exhaust Port`,shape:`Tube`,material:`Fe`,pos:[.36,1.02,0],rotDeg:[0,0,90],scale:[.09,.12,.09],innerRadiusRatio:.72,tempK:520,weldGroupId:`ic2-block`,isStatic:!0}]})},c={id:`four-stroke-engine`,name:`7. 4-Stroke Combustion Engine (2:1 Timing Gears)`,description:`Physical piston-conrod-crankshaft mechanically coupled via tooth-meshing 2:1 (8T→16T) timing Gears to a half-speed Fe camshaft in a Tube bearing, with Ti intake/exhaust valve seats and W spark electrode igniting GPU Arrhenius fuel-air combustion.`,environment:`earth_lab`,parts:a({prefix:`ic4`,cylMat:`Al`,pistonMat:`Al`,cavityFill:`fuel_air`,cylTempK:520,initOmega:11,crankPinSign:-1,headInnerRadiusRatio:.3,extraParts:[{id:`ic4-gear-crank`,name:`Crank Timing Gear (8T)`,shape:`Gear`,material:`Fe`,pos:[0,.38,.335],rotDeg:[90,0,0],scale:[.16,.045,.16],teeth:8,tempK:520,weldGroupId:`ic4-crank`,initAngVel:[0,0,11]},{id:`ic4-cam-post-f`,name:`Front Cam Bearing Pedestal`,shape:`Box`,material:`Al`,pos:[.41,.27,.23],scale:[.072,.16,.045],tempK:520,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-cam-post-r`,name:`Rear Cam Bearing Pedestal`,shape:`Box`,material:`Al`,pos:[.41,.27,.02],scale:[.072,.16,.045],tempK:520,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-cam-bear-f`,name:`Front Cam Tube Bearing`,shape:`Tube`,material:`Al`,pos:[.41,.51,.23],rotDeg:[90,0,0],scale:[.095,.05,.095],innerRadiusRatio:.635,tempK:520,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-cam-bear-r`,name:`Rear Cam Tube Bearing`,shape:`Tube`,material:`Al`,pos:[.41,.51,.02],rotDeg:[90,0,0],scale:[.095,.05,.095],innerRadiusRatio:.635,tempK:520,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-cam-shaft`,name:`Fe Camshaft`,shape:`Cylinder`,material:`Fe`,pos:[.41,.51,.14],rotDeg:[90,0,0],scale:[.054,.24,.054],tempK:520,weldGroupId:`ic4-cam`,initAngVel:[0,0,-5.5]},{id:`ic4-cam-collar`,name:`Fe Cam Thrust Collar`,shape:`Cylinder`,material:`Fe`,pos:[.41,.51,-.062],rotDeg:[90,0,0],scale:[.082,.022,.082],tempK:520,weldGroupId:`ic4-cam`,initAngVel:[0,0,-5.5]},{id:`ic4-gear-cam`,name:`Cam Timing Gear (16T)`,shape:`Gear`,material:`Cu`,pos:[.41,.51,.335],rotDeg:[90,0,15],scale:[.3,.045,.3],teeth:16,tempK:520,weldGroupId:`ic4-cam`,initAngVel:[0,0,-5.5]},{id:`ic4-valve-in`,name:`Ti Intake Poppet Valve Seat`,shape:`Cone`,material:`Ti`,pos:[-.12,1.52,0],rotDeg:[180,0,0],scale:[.045,.09,.045],tempK:520,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-valve-ex`,name:`Ti Exhaust Poppet Valve Seat`,shape:`Cone`,material:`Ti`,pos:[.12,1.52,0],rotDeg:[180,0,0],scale:[.045,.09,.045],tempK:520,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-exhaust`,name:`Fe Side Exhaust Port`,shape:`Tube`,material:`Fe`,pos:[-.35,.9,0],rotDeg:[0,0,90],scale:[.085,.12,.085],innerRadiusRatio:.72,tempK:520,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-pad`,name:`Al₂O₃ Ignition Pedestal`,shape:`Box`,material:`Al2O3`,pos:[-.7,.41,0],scale:[.36,.289,.14],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-an`,name:`Li Ignition Anode`,shape:`Box`,material:`Li`,pos:[-.46,.82,0],scale:[.12,.12,.12],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-el`,name:`LiF Ignition Electrolyte`,shape:`Box`,material:`LiF`,pos:[-.7,.82,0],scale:[.119,.119,.119],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-ca`,name:`CoO₂ Ignition Cathode`,shape:`Box`,material:`CoO2`,pos:[-.94,.82,0],scale:[.12,.12,.12],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-gnd`,name:`Cu Ground Strap`,shape:`Box`,material:`Cu`,pos:[-.295,.82,0],scale:[.055,.08,.08],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-riser`,name:`Cu HT Ignition Riser`,shape:`Box`,material:`Cu`,pos:[-.94,1.455,0],scale:[.055,.515,.055],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-bus`,name:`Cu Ignition Lead`,shape:`Box`,material:`Cu`,pos:[-.52,2.02,0],scale:[.475,.05,.055],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-plug-iso`,name:`SiO₂ Spark Insulator`,shape:`Tube`,material:`SiO2`,pos:[0,1.77,0],scale:[.088,.15,.088],innerRadiusRatio:.57,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-plug-gnd`,name:`W Spark Ground Electrode`,shape:`Box`,material:`W`,pos:[.069,1.49,0],scale:[.021,.07,.045],tempK:520,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-spark`,name:`W Spark Electrode`,shape:`Cylinder`,material:`W`,pos:[0,1.74,0],scale:[.048,.32,.048],tempK:300,weldGroupId:`ic4-plug`,isStatic:!0}]})},l={id:`diesel-engine`,name:`8. Diesel Compression-Ignition Engine`,description:`Zero spark plug! Warm 395 K fuel-air charge inside a high-compression Fe cylinder is compressed adiabatically by an upward-stroking heavy Fe piston & flywheel until GPU FVM compression heating crosses Arrhenius auto-ignition (~490 K).`,environment:`earth_lab`,parts:a({prefix:`dsl`,cylMat:`Fe`,pistonMat:`Fe`,cavityFill:`fuel_air`,cylTempK:395,pistonY:.9,crankR:.18,flywheelR:.34,initOmega:23,crankPinSign:1,initPistonVy:4.14,extraParts:[{id:`dsl-fly-ring`,name:`Fe Heavy Flywheel Rim`,shape:`Cylinder`,material:`Fe`,pos:[0,.38,-.44],rotDeg:[90,0,0],scale:[.34,.06,.34],tempK:395,weldGroupId:`dsl-crank`,initAngVel:[0,0,23]},{id:`dsl-exhaust`,name:`Fe BDC Exhaust Port`,shape:`Tube`,material:`Fe`,pos:[.35,.88,0],rotDeg:[0,0,90],scale:[.085,.12,.085],innerRadiusRatio:.72,tempK:395,weldGroupId:`dsl-block`,isStatic:!0},{id:`dsl-inj`,name:`W High-Pressure Injector`,shape:`Cone`,material:`W`,pos:[0,1.7,0],rotDeg:[180,0,0],scale:[.055,.1,.055],tempK:395,weldGroupId:`dsl-block`,isStatic:!0}]})};return Object.freeze([e,t,n,i,o,s,c,l].map(e=>G(e)))}function K(){try{return typeof globalThis<`u`?globalThis.localStorage:null}catch{return null}}function gt(e=void 0){let t=e===void 0?K():e;if(!t||typeof t.getItem!=`function`)return[];try{let e=t.getItem(Re);if(!e||e.length>512e3*8)return[];let n=JSON.parse(e);if(!Array.isArray(n))return[];let r=[];for(let e=0;e<n.length&&r.length<32;e+=1){let t=n[e];if(!(!t||typeof t!=`object`||Array.isArray(t)))try{let e=G(t);if(pt(e.parts).groups.length>96||Pe(e.parts)>64)continue;r.push(e)}catch{}}return r}catch{return[]}}function _t(e,t=void 0,n=null){let r=t===void 0?K():t,i=G(e),a=[],o=new Set,s=Array.isArray(n)?n.filter(e=>e&&typeof e==`object`&&!Array.isArray(e)):r?gt(r):[];for(let e=0;e<s.length;e+=1){let t=G(s[e]);t.id===i.id||o.has(t.id)||(o.add(t.id),a.push(t))}a.unshift(i);let c=a.slice(0,32),l=!1;if(r&&typeof r.setItem==`function`)try{r.setItem(Re,JSON.stringify(c)),l=!0}catch{l=!1}return{templates:c,persisted:l}}function vt(e,t=void 0,n=null){let r=t===void 0?K():t,i=tt(e,64,``),a=(Array.isArray(n)?n.filter(e=>e&&typeof e==`object`&&!Array.isArray(e)).map(e=>G(e)):r?gt(r):[]).filter(t=>t.id!==i&&t.id!==e),o=!1;if(r&&typeof r.setItem==`function`)try{r.setItem(Re,JSON.stringify(a)),o=!0}catch{o=!1}return{templates:a,persisted:o}}function yt(e,t,{offset:n=[.8,0,0],tagPrefix:r=null}={}){let i=G(e),a=G(t),o=String(r||`drop${Date.now().toString(36).slice(-4)}`).trim().slice(0,12).trim()||`drop`,s=new Set(i.parts.map(e=>e.id)),c=new Set(i.parts.map(e=>e.weldGroupId).filter(Boolean)),l=new Map;for(let e of a.parts){if(!e.weldGroupId||l.has(e.weldGroupId))continue;let t=e.weldGroupId,n=Math.max(1,48-o.length-1),r=`${o}-${t.slice(0,n).trim()}`.slice(0,48).trim(),i=1;for(;c.has(r);){let e=`-${i}`,n=Math.max(1,48-o.length-1-e.length);r=`${o}-${t.slice(0,n).trim()}${e}`.slice(0,48).trim(),i+=1}c.add(r),l.set(t,r)}let u=U(n[0],0),d=U(n[1],0),f=U(n[2],0),p=a.parts.map(e=>{let t=Math.max(1,64-o.length-1),n=`${o}-${e.id.slice(0,t).trim()}`.slice(0,64).trim(),r=1;for(;s.has(n);){let t=`-${r}`,i=Math.max(1,64-o.length-1-t.length);n=`${o}-${e.id.slice(0,i).trim()}${t}`.slice(0,64).trim(),r+=1}return s.add(n),{...e,id:n,pos:[Number((e.pos[0]+u).toFixed(4)),Math.max(.03,Number((e.pos[1]+d).toFixed(4))),Number((e.pos[2]+f).toFixed(4))],weldGroupId:e.weldGroupId?l.get(e.weldGroupId):null}});return G({...i,eshkolClosure:p.length>0?null:i.eshkolClosure,parts:[...i.parts,...p]})}function bt(e){return JSON.stringify(G(e),null,2)}function xt(e){let t=String(e||``);if(t.length>512e3)throw Error(`Workshop assembly JSON exceeds ${Be} byte limit`);let n=JSON.parse(t||`{}`);if(!n||typeof n!=`object`||Array.isArray(n)||!Array.isArray(n.parts))throw Error(`Invalid Workshop assembly JSON: expected object with parts[]`);if(n.parts.length>384)throw Error(`Workshop assembly exceeds 384 primitive limit (got ${n.parts.length})`);let r=G(n),i=new Set;for(let e=0;e<r.parts.length;e+=1){let t=r.parts[e];i.add(t.weldGroupId?`w:${t.weldGroupId}`:`s:${e}`)}if(i.size>96)throw Error(`Workshop assembly exceeds 96 rigid body limit (got ${i.size})`);let a=Pe(r.parts);if(a>64)throw Error(`Workshop assembly exceeds 64 unique material limit (got ${a})`);return r}var St=`unified-solid-world-rasterizer`,Ct=`
${we}
${M}

struct SolidBodyState {
  pos_m: vec4<f32>,        // xyz = COM (m), w = mass (kg; <=0 static)
  quat: vec4<f32>,         // principal -> world unit quaternion
  lin_mom_drag: vec4<f32>, // xyz = linear momentum P (kg*m/s), w = linear drag
  ang_mom_drag: vec4<f32>, // xyz = angular momentum L (kg*m^2/s), w = angular drag
  inertia_r: vec4<f32>,    // xyz = principal moments I1,I2,I3, w = bound radius
  info: vec4<f32>,         // x = subOff, y = subCnt, z = primaryMatIdx, w = flags
  thermo: vec4<f32>,       // x = avgTempK, y = intactFrac, z = initMass, w = reserved
  diag: vec4<f32>,         // x = emTorqueMag, y = fsiForceMag, z = powerW, w = contactCount
};

struct SolidSubPrimState {
  lpos_shape: vec4<f32>,   // xyz = local pos in body frame, w = shapeId (0..7)
  lquat: vec4<f32>,        // local quat in body frame
  scale_inner: vec4<f32>,  // xyz = half-extents (m), w = innerRadiusRatio
  sub_meta: vec4<f32>,     // x = bodyIdx, y = matIdx, z = teeth, w = cavityFillId (0..3)
  mag_curr: vec4<f32>,     // xyz = remanent magnetization local (T), w = coilCurrentA
  state: vec4<f32>,        // x = tempK, y = initBodyAvgTempK, z = reserved, w = liveJMag
};

struct RasterUniforms {
  counts: vec4<u32>,     // x = body_count, y = sub_count, z = mat_count, w = wrench_words
  grid_dims: vec4<u32>,  // x = nx, y = ny, z = nz, w = cell_count
  domain_min: vec4<f32>, // xyz = domain_min (m), w = t_amb (K)
  spacing: vec4<f32>,    // xyz = dx, dy, dz (m), w = reserved
};

const RASTER_PI: f32 = 3.14159265359;

fn q_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {
  return vec4<f32>(
    a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz),
    a.w * b.w - dot(a.xyz, b.xyz)
  );
}

fn q_norm(q: vec4<f32>) -> vec4<f32> {
  let l = length(q);
  return select(vec4<f32>(0.0, 0.0, 0.0, 1.0), q / l, l > 1.0e-7);
}

fn q_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

fn q_rot_inv(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  return q_rot(vec4<f32>(-q.xyz, q.w), v);
}

fn safe_norm3(v: vec3<f32>, fb: vec3<f32>) -> vec3<f32> {
  let l = length(v);
  return select(fb, v / l, l > 1.0e-6);
}

fn apply_inv_I_world(q: vec4<f32>, inv_I: vec3<f32>, v_w: vec3<f32>) -> vec3<f32> {
  return q_rot(q, q_rot_inv(q, v_w) * inv_I);
}

fn rot_y_blade_fwd(v: vec3<f32>) -> vec3<f32> {
  let c = cos(0.45);
  let s = sin(0.45);
  return vec3<f32>(v.x * c - v.z * s, v.y, v.x * s + v.z * c);
}

fn rot_y_blade_inv(v: vec3<f32>) -> vec3<f32> {
  let c = cos(-0.45);
  let s = sin(-0.45);
  return vec3<f32>(v.x * c - v.z * s, v.y, v.x * s + v.z * c);
}

fn sub_solid_sdf_local(lp: vec3<f32>, shape_id: u32, sc: vec3<f32>, inner_ratio: f32) -> f32 {
  if (shape_id == 2u) {
    let r = max(0.015, (sc.x + sc.y + sc.z) * 0.333333);
    return length(lp) - r;
  }
  if (shape_id == 1u || shape_id == 6u) {
    let r = 0.5 * (sc.x + sc.z);
    let d_rad = length(lp.xz) - r;
    let d_y = abs(lp.y) - sc.y;
    return length(max(vec2<f32>(d_rad, d_y), vec2<f32>(0.0))) + min(max(d_rad, d_y), 0.0);
  }
  if (shape_id == 3u) {
    let r_out = 0.5 * (sc.x + sc.z);
    let r_in = r_out * clamp(inner_ratio, 0.15, 0.92);
    let r = length(lp.xz);
    let d_rad = max(r - r_out, r_in - r);
    let d_y = abs(lp.y) - sc.y;
    return length(max(vec2<f32>(d_rad, d_y), vec2<f32>(0.0))) + min(max(d_rad, d_y), 0.0);
  }
  if (shape_id == 4u) {
    let r = 0.5 * (sc.x + sc.z);
    let h = max(0.02, 2.0 * sc.y);
    let qx = length(lp.xz);
    let qy = lp.y - sc.y;
    let k1 = vec2<f32>(r, -h);
    let t_side = clamp(dot(vec2<f32>(qx, qy), k1) / max(1.0e-12, dot(k1, k1)), 0.0, 1.0);
    let a = vec2<f32>(qx, qy) - k1 * t_side;
    let b = vec2<f32>(qx - r * clamp(qx / max(1.0e-12, r), 0.0, 1.0), qy + h);
    let d = sqrt(min(dot(a, a), dot(b, b)));
    let s = max(k1.y * (qx - r) - k1.x * (qy + h), max(-(qy + h), qy));
    return select(d, -d, s <= 0.0);
  }
  if (shape_id == 5u) {
    let r_out = 0.5 * (sc.x + sc.z);
    let R = max(0.02, r_out * 0.72);
    let r_min = max(0.012, min(sc.y, r_out * 0.28));
    let q = vec2<f32>(length(lp.xz) - R, lp.y);
    return length(q) - r_min;
  }
  var p_box = lp;
  if (shape_id == 7u) {
    p_box = rot_y_blade_inv(lp);
  }
  let q = abs(p_box) - sc;
  return length(max(q, vec3<f32>(0.0))) + min(max(q.x, max(q.y, q.z)), 0.0);
}

fn sub_solid_normal_local(lp: vec3<f32>, shape_id: u32, sc: vec3<f32>, inner_ratio: f32) -> vec3<f32> {
  if (shape_id == 7u) {
    let p_rot = rot_y_blade_inv(lp);
    let d_ax = abs(p_rot) - sc;
    var n_rot = vec3<f32>(select(-1.0, 1.0, p_rot.x >= 0.0), 0.0, 0.0);
    if (d_ax.y > d_ax.x && d_ax.y > d_ax.z && abs(p_rot.y) > sc.y * 0.85) {
      n_rot = vec3<f32>(0.0, select(-1.0, 1.0, p_rot.y >= 0.0), 0.0);
    } else if (sc.x >= 0.65 * sc.z && d_ax.z > d_ax.x && d_ax.z > d_ax.y) {
      n_rot = vec3<f32>(0.0, 0.0, select(-1.0, 1.0, p_rot.z >= 0.0));
    }
    return safe_norm3(rot_y_blade_fwd(n_rot), vec3<f32>(1.0, 0.0, 0.0));
  }
  let eps = 0.002;
  var g = vec3<f32>(
    sub_solid_sdf_local(lp + vec3<f32>(eps, 0.0, 0.0), shape_id, sc, inner_ratio) - sub_solid_sdf_local(lp - vec3<f32>(eps, 0.0, 0.0), shape_id, sc, inner_ratio),
    sub_solid_sdf_local(lp + vec3<f32>(0.0, eps, 0.0), shape_id, sc, inner_ratio) - sub_solid_sdf_local(lp - vec3<f32>(0.0, eps, 0.0), shape_id, sc, inner_ratio),
    sub_solid_sdf_local(lp + vec3<f32>(0.0, 0.0, eps), shape_id, sc, inner_ratio) - sub_solid_sdf_local(lp - vec3<f32>(0.0, 0.0, eps), shape_id, sc, inner_ratio)
  );
  if (length(g) < 1.0e-5) {
    let lp2 = lp + vec3<f32>(0.0037, 0.0023, 0.0019);
    g = vec3<f32>(
      sub_solid_sdf_local(lp2 + vec3<f32>(eps, 0.0, 0.0), shape_id, sc, inner_ratio) - sub_solid_sdf_local(lp2 - vec3<f32>(eps, 0.0, 0.0), shape_id, sc, inner_ratio),
      sub_solid_sdf_local(lp2 + vec3<f32>(0.0, eps, 0.0), shape_id, sc, inner_ratio) - sub_solid_sdf_local(lp2 - vec3<f32>(0.0, eps, 0.0), shape_id, sc, inner_ratio),
      sub_solid_sdf_local(lp2 + vec3<f32>(0.0, 0.0, eps), shape_id, sc, inner_ratio) - sub_solid_sdf_local(lp2 - vec3<f32>(0.0, 0.0, eps), shape_id, sc, inner_ratio)
    );
  }
  return safe_norm3(g, vec3<f32>(0.0, 1.0, 0.0));
}

fn sub_inside_cavity_local(lp: vec3<f32>, shape_id: u32, sc: vec3<f32>, inner_ratio: f32) -> bool {
  if (shape_id == 3u) {
    let r_out = 0.5 * (sc.x + sc.z);
    let r_in = r_out * clamp(inner_ratio, 0.15, 0.92);
    return length(lp.xz) < r_in && abs(lp.y) < sc.y;
  }
  if (shape_id == 5u) {
    let r_out = 0.5 * (sc.x + sc.z);
    let R = max(0.02, r_out * 0.72);
    let r_min = max(0.012, min(sc.y, r_out * 0.28));
    return length(vec2<f32>(length(lp.xz) - R, lp.y)) < (r_min * 0.95);
  }
  return false;
}

@group(0) @binding(0) var<uniform> ru: RasterUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<SolidBodyState>;
@group(0) @binding(2) var<storage, read> subs: array<SolidSubPrimState>;
@group(0) @binding(3) var<storage, read> mats: array<WorkshopMatRow>;
@group(0) @binding(4) var<storage, read_write> vox: array<UnifiedSolidVoxel>;
@group(0) @binding(5) var<storage, read_write> wrenches: array<atomic<u32>>;

@compute @workgroup_size(64)
fn clear_world_wrenches(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  let total_words = ru.counts.x * ru.counts.w;
  if (idx < total_words) {
    atomicStore(&wrenches[idx], 0u);
  }
}

@compute @workgroup_size(4, 4, 4)
fn rasterize_solid_components(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= ru.grid_dims.x || gid.y >= ru.grid_dims.y || gid.z >= ru.grid_dims.z) { return; }
  let idx = (gid.z * ru.grid_dims.y + gid.y) * ru.grid_dims.x + gid.x;
  let p = ru.domain_min.xyz + (vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) + 0.5) * ru.spacing.xyz;
  let half_cell = 0.48 * min(ru.spacing.x, min(ru.spacing.y, ru.spacing.z));

  var best_d = 1.0e9;
  var best_body = -1;
  var best_sub = -1;
  var best_mat = 0u;
  var best_shape = 0u;
  var cav_fill = 0.0;
  var carved_by_port = false;
  var port_body_idx = -1;
  var mag_sum = vec3<f32>(0.0);
  var coil_j_sum = vec3<f32>(0.0);

  let scnt = ru.counts.y;
  // Pass A: Small-bore hollow pipe/nozzle Tubes (r_out <= 0.22 m) carve open fluid passages through
  // intersecting outer vessel walls on the SAME welded static body (never erasing independent bodies!).
  for (var si = 0u; si < scnt; si = si + 1u) {
    let s = subs[si];
    let sid = u32(round(s.lpos_shape.w));
    if (sid != 3u) { continue; }
    let bi = u32(round(s.sub_meta.x));
    if (bi >= ru.counts.x) { continue; }
    let b = bodies[bi];
    if (b.pos_m.w > 0.0 || b.thermo.y < 0.05) { continue; }
    let wp = b.pos_m.xyz + q_rot(b.quat, s.lpos_shape.xyz);
    let dp = p - wp;
    let r_bound = length(s.scale_inner.xyz) + half_cell + 0.08;
    if (dot(dp, dp) > r_bound * r_bound) { continue; }
    let wq = q_norm(q_mul(b.quat, s.lquat));
    let lp = q_rot_inv(wq, dp);
    let r_out = 0.5 * (s.scale_inner.x + s.scale_inner.z);
    let r_in = r_out * clamp(s.scale_inner.w, 0.15, 0.92);
    if (r_out <= 0.22 && length(lp.xz) < r_in + half_cell * 0.25 && abs(lp.y) <= s.scale_inner.y + half_cell) {
      carved_by_port = true;
      port_body_idx = i32(bi);
    }
  }

  for (var si = 0u; si < scnt; si = si + 1u) {
    let s = subs[si];
    let bi = u32(round(s.sub_meta.x));
    if (bi >= ru.counts.x) { continue; }
    let b = bodies[bi];
    // Fully melted rigid body whose mass transferred to MLS-MPM continuum no longer occupies rigid solid voxels!
    if (b.thermo.y < 0.05) { continue; }
    let wp = b.pos_m.xyz + q_rot(b.quat, s.lpos_shape.xyz);
    let dp = p - wp;
    let r_bound = length(s.scale_inner.xyz) + half_cell + 0.08;
    if (dot(dp, dp) > r_bound * r_bound) { continue; }

    let wq = q_norm(q_mul(b.quat, s.lquat));
    let lp = q_rot_inv(wq, dp);
    let sid = u32(round(s.lpos_shape.w));
    let d = sub_solid_sdf_local(lp, sid, s.scale_inner.xyz, s.scale_inner.w);

    let in_cav_here = s.sub_meta.w > 0.5 && sub_inside_cavity_local(lp, sid, s.scale_inner.xyz, s.scale_inner.w);
    if (in_cav_here) {
      cav_fill = max(cav_fill, s.sub_meta.w);
    }

    // Never inflate hollow Tube inner bore walls inward with +half_cell (keeps bores open while walls stay watertight!),
    // and keep hollow non-plasma Torus interior cavities open for compressible FVM evolution!
    let r_out_s = 0.5 * (s.scale_inner.x + s.scale_inner.z);
    let r_in_s = r_out_s * clamp(s.scale_inner.w, 0.15, 0.92);
    let in_tube_bore = (sid == 3u) && (length(lp.xz) < r_in_s) && (abs(lp.y) <= s.scale_inner.y + half_cell);
    let in_torus_fluid_bore = (sid == 5u) && (s.sub_meta.w > 0.5 && s.sub_meta.w < 2.5) && in_cav_here;
    let is_own_pipe_wall = (sid == 3u) && (r_out_s <= 0.22) && !in_tube_bore;
    let carved_out = in_tube_bore || in_torus_fluid_bore || (carved_by_port && i32(bi) == port_body_idx && b.pos_m.w <= 0.0 && !is_own_pipe_wall);

    // Exact anisotropic conservative rasterization: project voxel (dx, dy, dz) onto the local outward surface normal
    // so walls stay 100% watertight on ALL 3 axes regardless of grid aspect ratio without over-inflating fine axes!
    let max_half = 0.50 * max(ru.spacing.x, max(ru.spacing.y, ru.spacing.z));
    var wall_pad = half_cell;
    if (!carved_out && d > half_cell && d <= max_half) {
      let n_w = abs(q_rot(wq, sub_solid_normal_local(lp, sid, s.scale_inner.xyz, s.scale_inner.w)));
      wall_pad = 0.48 * dot(n_w, ru.spacing.xyz);
    }
    if (!carved_out && d <= wall_pad) {
      let mid = min(ru.counts.z - 1u, u32(round(s.sub_meta.y)));
      let mrow = mats[mid];
      let t_loc = max(1.8, s.state.x + (b.thermo.x - s.state.y));
      let tc_mag = mrow.em1.y;
      if (mrow.em1.x > 1.0e-4 && tc_mag > 1.0 && t_loc < tc_mag) {
        let curie_fac = sqrt(max(0.0, 1.0 - (t_loc / tc_mag) * (t_loc / tc_mag)));
        mag_sum = mag_sum + q_rot(wq, s.mag_curr.xyz) * curie_fac;
      }
      if (abs(s.mag_curr.w) > 1.0 && mrow.em0.x > 1.0) {
        let tc_sc = mrow.em0.w;
        let coil_alive = select(1.0, select(0.02, 1.0, t_loc < tc_sc), tc_sc > 1.0);
        let r_xz = length(lp.xz);
        if (r_xz > 1.0e-4) {
          let tan_local = vec3<f32>(-lp.z / r_xz, 0.0, lp.x / r_xz);
          let area_eff = max(0.004, 2.0 * s.scale_inner.y * s.scale_inner.x * 0.25);
          let j_amp = (s.mag_curr.w * coil_alive * clamp(b.thermo.y, 0.0, 1.0)) / area_eff;
          coil_j_sum = coil_j_sum + q_rot(wq, tan_local) * j_amp;
        }
      }
      if (d < best_d) {
        best_d = d;
        best_body = i32(bi);
        best_sub = i32(si);
        best_mat = mid;
        best_shape = sid;
      }
    }
  }

  var out_v: UnifiedSolidVoxel;
  if (best_body >= 0) {
    let b = bodies[u32(best_body)];
    let s_best = subs[u32(best_sub)];
    let mrow = mats[best_mat];
    var v_body = vec3<f32>(0.0);
    if (b.pos_m.w > 0.0) {
      let v_cm = b.lin_mom_drag.xyz / b.pos_m.w;
      let inv_I = vec3<f32>(1.0) / max(b.inertia_r.xyz, vec3<f32>(1.0e-5));
      let w_b = apply_inv_I_world(b.quat, inv_I, b.ang_mom_drag.xyz);
      v_body = v_cm + cross(w_b, p - b.pos_m.xyz);
    }
    let t_s = clamp(s_best.state.x + (b.thermo.x - s_best.state.y), 1.8, 8000.0);
    let tc_sc = mrow.em0.w;
    var sig = mrow.em0.x;
    var em_flag = mrow.optics.w;
    if (tc_sc > 1.0 && t_s < tc_sc) {
      sig = 1.0e8;
      em_flag = -1.0;
    } else if (mrow.optics.z > 0.5) {
      sig = sig * (298.15 / max(20.0, t_s));
    }
    sig = sig * clamp(b.thermo.y, 0.0, 1.0);
    let wp_best = b.pos_m.xyz + q_rot(b.quat, s_best.lpos_shape.xyz);
    let wq_best = q_norm(q_mul(b.quat, s_best.lquat));
    let lp_best = q_rot_inv(wq_best, p - wp_best);
    let n_world_best = safe_norm3(
      q_rot(wq_best, sub_solid_normal_local(lp_best, best_shape, s_best.scale_inner.xyz, s_best.scale_inner.w)),
      vec3<f32>(0.0, 1.0, 0.0)
    );
    out_v.occ_ids = vec4<f32>(1.0, f32(best_body), f32(best_sub), f32(best_mat));
    out_v.vel_t = vec4<f32>(v_body, t_s);
    out_v.em_prop = vec4<f32>(sig, mrow.em0.y, em_flag, cav_fill);
    out_v.mag_coil = vec4<f32>(mag_sum, max(1.0, mrow.em1.z));
    out_v.coil_sb = vec4<f32>(coil_j_sum, mrow.em0.z);
    out_v.surf_n = vec4<f32>(n_world_best, 1.0);
  } else {
    out_v.occ_ids = vec4<f32>(0.0, -1.0, -1.0, 0.0);
    out_v.vel_t = vec4<f32>(0.0, 0.0, 0.0, ru.domain_min.w);
    out_v.em_prop = vec4<f32>(0.0, 0.0, 0.0, cav_fill);
    out_v.mag_coil = vec4<f32>(0.0, 0.0, 0.0, 1.0);
    out_v.coil_sb = vec4<f32>(0.0, 0.0, 0.0, 0.0);
    out_v.surf_n = vec4<f32>(0.0, 0.0, 0.0, 0.0);
  }
  vox[idx] = out_v;
}
`;function wt(e,{bodiesBuf:t,subsBuf:n,workshopMatBuf:r,bodyCount:i=0,subCount:a=0,matCount:o=1,after:s=[]}={}){if(!e||!e.hasSolidVoxels)throw TypeError(`createSolidWorldRasterizerOperator requires a SpatialWorld with enableSolidVoxels: true`);let{device:c,grid:l}=e,d=c.createBuffer({label:`${e.label}-solid-raster-params`,size:64,usage:I.UNIFORM|I.COPY_DST}),f=c.createShaderModule({label:`${e.label}-solid-raster-wgsl`,code:Ct}),p=c.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),m=c.createPipelineLayout({bindGroupLayouts:[p]}),h=c.createComputePipeline({label:`${e.label}-clear-wrenches`,layout:m,compute:{module:f,entryPoint:`clear_world_wrenches`}}),g=c.createComputePipeline({label:`${e.label}-raster-solids`,layout:m,compute:{module:f,entryPoint:`rasterize_solid_components`}}),_=c.createBindGroup({layout:p,entries:[{binding:0,resource:{buffer:d}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:r}},{binding:4,resource:{buffer:e.solidVoxelBuf}},{binding:5,resource:{buffer:e.wrenchBuf}}]}),v=new ArrayBuffer(64),y=new Uint32Array(v,0,8),b=new Float32Array(v,32,8);y[0]=Math.max(0,i),y[1]=Math.max(0,a),y[2]=Math.max(1,o),y[3]=8,y[4]=l.nx,y[5]=l.ny,y[6]=l.nz,y[7]=l.cellCount,b[0]=l.domainMinM[0],b[1]=l.domainMinM[1],b[2]=l.domainMinM[2],b[3]=e.ambientTempK,b[4]=l.dx,b[5]=l.dy,b[6]=l.dz,b[7]=0,c.queue.writeBuffer(d,0,v);let x=!1;return Object.freeze({id:St,spatialAuthority:u.CANONICAL_SS_EPOCH,after:Object.freeze([...s]),isActive:e=>!!(e.hasSolidVoxels&&i>0&&a>0),encodeStep(t){if(x||i<=0||a<=0)return null;let n=t.beginComputePass({label:`${e.label}-solid-raster`});return n.setBindGroup(0,_),n.setPipeline(h),n.dispatchWorkgroups(Math.max(1,Math.ceil(i*8/64))),n.setPipeline(g),n.dispatchWorkgroups(Math.ceil(l.nx/4),Math.ceil(l.ny/4),Math.ceil(l.nz/4)),n.end(),null},dispose(){if(!x){x=!0;try{d.destroy()}catch{}}}})}var Tt=`unified-gate2-chemistry`,Et=`ulg.unified.gate2-chemistry-gpu.v1`,q=new Set([`H2`,`O2`,`N2`,`CO`,`CO2`,`SO2`,`NO`,`NO2`,`CH4`,`H2S`,`HCl`,`HF`,`Cl2`,`F2`]),Dt=Object.freeze({"active-metal-water-hydroxide":Object.freeze({eaOverRK:2100,preExpS1:600}),"acid-base-neutralization":Object.freeze({eaOverRK:2200,preExpS1:500}),"metal-acid-displacement":Object.freeze({eaOverRK:2400,preExpS1:400}),"fuel-and-hydrocarbon-combustion":Object.freeze({eaOverRK:9400,preExpS1:1e8}),"binary-covalent-synthesis":Object.freeze({eaOverRK:7800,preExpS1:4e5}),"metal-oxide-redox-displacement":Object.freeze({eaOverRK:9800,preExpS1:18e5}),"high-temp-gasification-and-nox":Object.freeze({eaOverRK:13200,preExpS1:1e6}),"binary-ionic-synthesis":Object.freeze({eaOverRK:16500,preExpS1:2e5})}),Ot=Object.freeze(Object.assign(Object.create(null),{FLiBe:`Li2BeF4`,Graphite:`C`,C_graphite:`C`,"316LN":`Fe`,Steel:`Fe`,Brass:`Cu`}));function kt(e){let t=String(e||``).trim();return t?Object.hasOwn(Ot,t)?Ot[t]:t:``}function At(e){let t=kt(e);if(!t)return null;try{let e=i(t);if(e&&e.elementCount>0)return e}catch{}return null}function jt(e){let t=b({equation:e.equation,reactants:e.reactants,products:e.products});if(t&&Number.isFinite(t.reactionEnthalpyJPerBalancedEquation))return{dHJPerEq:t.reactionEnthalpyJPerBalancedEquation,source:t.model};if(e.familyId===`fuel-and-hydrocarbon-combustion`&&e.reactants?.length===2){let t=e.reactants.find(e=>e.formula!==`O2`),n=t?At(t.formula):null,r=Number(n?.atomCounts?.[6])||0,i=Number(n?.atomCounts?.[1])||0,a=y(`CO2`),o=y(`H2O`,`gas`),s=y(`CH4`);if(n?.elementCount===2&&r>=1&&i===2*r+2&&a&&o&&s){let e=s.standardFormationEnthalpyJPerMol+(r-1)*-20630,n=r*a.standardFormationEnthalpyJPerMol+.5*i*o.standardFormationEnthalpyJPerMol-e;if(Number.isFinite(n)&&n<0)return{dHJPerEq:n*t.coefficient,source:`nist-janaf-alkane-homologous-series`}}}let n=Number(e?.energetics?.reactionEnthalpyJPerBalancedEquation);return Number.isFinite(n)?{dHJPerEq:n,source:e?.energetics?.model||`gate2-candidate-energetics`}:null}function Mt(e,t,n){let r=e.reactants.find(e=>e.formula===t),i=e.reactants.find(e=>e.formula===n);if(!r||!i)return null;let a=r.coefficient*Math.max(1e-4,m(r.atomCounts)),o=i.coefficient*Math.max(1e-4,m(i.atomCounts)),s=jt(e);if(!s||!Number.isFinite(s.dHJPerEq))return null;let c=-s.dHJPerEq/a,l=0,u=null;for(let t of e.products){let n=t.coefficient*Math.max(1e-4,m(t.atomCounts));q.has(t.formula)||t.formula===`H2O`&&e.familyId===`fuel-and-hydrocarbon-combustion`?l+=n:u||=t.formula}let d=Dt[e.familyId]||{eaOverRK:12e3,preExpS1:1e5};return{stoichRatioBPerA:o/a,qRxnJKgA:c,gasYieldPerA:Math.min(4,l/a),eaOverRK:d.eaOverRK,preExpS1:d.preExpS1,solidProductFormula:u,enthalpySource:s.source}}function Nt(e=[],{includeFuelCombustion:t=!0,includeAmbientO2:n=!0,includeAmbientH2O:r=!0}={}){let i=Array.isArray(e)?e:[],a=new Map,o=[];for(let e=0;e<i.length;e+=1){let t=At(i[e]);o.push(t?t.formula:null),t&&!a.has(t.formula)&&a.set(t.formula,e)}let s=[],c=new Set,l=e=>{if(s.length>=64)return;let t=`${e.kind}:${e.matA}:${e.matB}:${e.equation}`;c.has(t)||(c.add(t),s.push(e))};if(t){let e=h(`C8H18`,`O2`,{includeHighTempGasification:!1}).candidates.find(e=>e.atomBalance?.balanced);if(e){let t=Mt(e,`C8H18`,`O2`);t&&t.qRxnJKgA>1e5&&l({kind:0,matA:0,matB:1,prodMatId:-1,equation:e.equation,familyId:e.familyId,...t})}}let u=[];r&&u.push({formula:`H2O`,specId:0}),n&&u.push({formula:`O2`,specId:1});for(let e=0;e<o.length;e+=1){let t=o[e];if(t)for(let n of u){if(t===n.formula)continue;let r=h(t,n.formula,{includeHighTempGasification:!0}).candidates.find(e=>e.atomBalance?.balanced);if(!r)continue;let i=Mt(r,t,n.formula);if(!i||i.qRxnJKgA<=0)continue;let o=i.solidProductFormula&&a.has(i.solidProductFormula)?a.get(i.solidProductFormula):-1;l({kind:1,matA:e,matB:n.specId,prodMatId:o,equation:r.equation,familyId:r.familyId,...i})}}for(let e=0;e<o.length;e+=1){let t=o[e];if(t)for(let n=e+1;n<o.length;n+=1){let r=o[n];if(!r||t===r)continue;let i=h(t,r,{includeHighTempGasification:!1}).candidates.find(e=>e.atomBalance?.balanced);if(!i)continue;let s=Mt(i,t,r);if(!s||s.qRxnJKgA<=1e5)continue;let c=-1;for(let e of i.products)if(a.has(e.formula)){c=a.get(e.formula);break}l({kind:2,matA:e,matB:n,prodMatId:c,equation:i.equation,familyId:i.familyId,...s})}}let d=new Float32Array(Math.max(1,s.length)*12);for(let e=0;e<s.length;e+=1){let t=s[e],n=e*12;d[n+0]=t.kind,d[n+1]=t.matA,d[n+2]=t.matB,d[n+3]=t.prodMatId,d[n+4]=t.eaOverRK,d[n+5]=t.preExpS1,d[n+6]=t.stoichRatioBPerA,d[n+7]=t.gasYieldPerA,d[n+8]=t.qRxnJKgA,d[n+9]=.25,d[n+10]=+(t.qRxnJKgA<0),d[n+11]=0}return Object.freeze({schema:Et,ruleCount:s.length,rules:Object.freeze(s),packed:d})}var J=`
struct Gate2ReactionRule {
  ids: vec4<f32>,    // x = kind (0=fluid, 1=solid-fluid, 2=solid-solid), y = matA, z = matB/fluidSpec, w = prodMatId (<0 none)
  kin: vec4<f32>,    // x = ea_over_r_k, y = pre_exp_s1, z = stoich_b_per_a, w = gas_yield_per_a
  thermo: vec4<f32>, // x = q_rxn_j_per_kg_a, y = max_frac_step, z = is_endo, w = reserved
};

struct Gate2ChemParams {
  counts: vec4<u32>,  // x = rule_count, y = mpm_cap, z = body_count, w = has_solid_voxels
  timing: vec4<f32>,  // x = dt_s, y = mpm_grid_flag, z = fluid_flag, w = sim_time_s
};

fn atomic_add_f32_chem(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
  if (delta == 0.0 || !(abs(delta) < 1.0e28)) { return; }
  var old_u = atomicLoad(ptr);
  loop {
    let next_f = bitcast<f32>(old_u) + delta;
    if (!(abs(next_f) < 1.0e32)) { break; }
    let next_u = bitcast<u32>(next_f);
    let res = atomicCompareExchangeWeak(ptr, old_u, next_u);
    if (res.exchanged) { break; }
    old_u = res.old_value;
  }
}

fn cidx_chem(ix: u32, iy: u32, iz: u32, dims: vec4<u32>) -> u32 {
  return (iz * dims.y + iy) * dims.x + ix;
}
`,Pt=`
${N}
${M}
${R}
${J}

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> cp: Gate2ChemParams;
@group(0) @binding(2) var<storage, read> rules: array<Gate2ReactionRule>;
@group(0) @binding(3) var<storage, read> vox: array<UnifiedSolidVoxel>;
@group(0) @binding(4) var<storage, read_write> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(5) var<storage, read_write> wrenches: array<atomic<u32>>;
@group(0) @binding(6) var<storage, read_write> stats_accum: array<atomic<u32>>; // 8 u32 (f32 CAS): 0=reacted_kg, 1=heat_j, 2=gas_kg, 3=peak_q_wm3, 4=comb_w

@compute @workgroup_size(4, 4, 4)
fn chem_fluid_and_voxel_iface(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  if (cp.timing.z < 0.5 || cp.counts.x == 0u) { return; }

  let idx = cidx_chem(gid.x, gid.y, gid.z, grid.dims);
  var fc = fluid_cells[idx];
  if (fc.prim.w < 0.5) { return; }
  if (cp.counts.w > 0u && idx < arrayLength(&vox) && vox[idx].occ_ids.x > 0.5) { return; }

  let dt = max(1.0e-5, cp.timing.x);
  let dvol = max(1.0e-7, grid.spacing_g.x * grid.spacing_g.y * grid.spacing_g.z);
  let rho = max(0.05, fc.cons0.x);
  let t_c = clamp(fc.prim.y, 200.0, 4500.0);
  let r_count = min(cp.counts.x, arrayLength(&rules));
  let eos_mode = u32(round(grid.mode_p.x));

  var d_e_vol = 0.0;
  var d_rho_gas = 0.0;
  var d_fuel = 0.0;
  var d_ox = 0.0;
  var d_prod = 0.0;
  var q_vol_rate = 0.0;

  // 1. Kind 0: Homogeneous Fluid-Fluid Gate 2 Combustion (fuel in cons1.y, air/O2 in cons1.z -> products in cons1.w)
  if (fc.cons1.y > 1.0e-4 && fc.cons1.z > 0.05) {
    for (var ri = 0u; ri < r_count; ri = ri + 1u) {
      let rl = rules[ri];
      if (u32(round(rl.ids.x)) != 0u) { continue; }
      let rate = rl.kin.y * exp(-rl.kin.x / max(260.0, t_c));
      if (rate * dt < 1.0e-7) { continue; }
      let fuel_avail = clamp(fc.cons1.y, 0.0, rho * 0.25);
      // Stoichiometric air/O2 mass ratio (O2 mass ratio / 0.232 air mass frac -> ~3.5 for pure O2-enriched or exact stoich_b_per_a)
      let afr = max(1.0, rl.kin.z);
      let burn_rho = min(fuel_avail * rl.thermo.y, min(fc.cons1.z / afr, fuel_avail * (1.0 - exp(-rate * dt))));
      if (burn_rho > 1.0e-7) {
        let q_sub = burn_rho * rl.thermo.x;
        d_e_vol += q_sub;
        d_fuel -= burn_rho;
        d_ox -= burn_rho * afr;
        d_prod += burn_rho * (1.0 + afr);
        q_vol_rate += q_sub / dt;
        atomic_add_f32_chem(&stats_accum[0u], burn_rho * dvol);
        atomic_add_f32_chem(&stats_accum[1u], q_sub * dvol);
        atomic_add_f32_chem(&stats_accum[2u], burn_rho * rl.kin.w * dvol);
        atomic_add_f32_chem(&stats_accum[4u], (q_sub / dt) * dvol);
      }
      break;
    }
  }

  // 2. Kind 1: Solid-Voxel <-> Fluid Interface Gate 2 Reactions (6 face neighbors in world.solidVoxelBuf)
  if (cp.counts.w > 0u && arrayLength(&vox) >= grid.dims.w) {
    let rho_nc = max(0.0, fc.cons1.z);
    let rho_h2o = select(0.0, max(0.0, rho - rho_nc - max(0.0, fc.cons1.w)), eos_mode == 0u);
    let rho_o2 = select(max(0.0, fc.cons1.z) * 0.232, max(0.0, fc.cons1.z) * 0.232, eos_mode == 0u);
    let dirs = array<vec3<i32>, 6>(
      vec3<i32>(-1, 0, 0), vec3<i32>(1, 0, 0),
      vec3<i32>(0, -1, 0), vec3<i32>(0, 1, 0),
      vec3<i32>(0, 0, -1), vec3<i32>(0, 0, 1)
    );
    let face_areas = array<f32, 6>(
      grid.spacing_g.y * grid.spacing_g.z, grid.spacing_g.y * grid.spacing_g.z,
      grid.spacing_g.x * grid.spacing_g.z, grid.spacing_g.x * grid.spacing_g.z,
      grid.spacing_g.x * grid.spacing_g.y, grid.spacing_g.x * grid.spacing_g.y
    );
    for (var f = 0u; f < 6u; f = f + 1u) {
      let sx = i32(gid.x) + dirs[f].x;
      let sy = i32(gid.y) + dirs[f].y;
      let sz = i32(gid.z) + dirs[f].z;
      if (sx < 0 || sy < 0 || sz < 0 || sx >= i32(nx) || sy >= i32(ny) || sz >= i32(nz)) { continue; }
      let vn = vox[cidx_chem(u32(sx), u32(sy), u32(sz), grid.dims)];
      if (vn.occ_ids.x < 0.5 || vn.occ_ids.y < 0.0) { continue; }
      let mat_s = u32(round(vn.occ_ids.w));
      let t_if = max(t_c, vn.vel_t.w);
      for (var ri = 0u; ri < r_count; ri = ri + 1u) {
        let rl = rules[ri];
        if (u32(round(rl.ids.x)) != 1u || u32(round(rl.ids.y)) != mat_s) { continue; }
        let fl_spec = u32(round(rl.ids.z));
        let fl_avail = select(rho_o2, rho_h2o, fl_spec == 0u);
        if (fl_avail < 0.05) { continue; }
        let rate = rl.kin.y * exp(-rl.kin.x / max(260.0, t_if));
        if (rate * dt < 1.0e-6) { continue; }
        // Surface-area-limited solid-fluid heterogeneous consumption (kg/m^2*s -> kg/m^3 in fluid cell)
        let surf_flux_kg_m2s = min(4.0, 0.25 * rate * min(1.0, fl_avail / 1.0));
        let dm_solid_kg = min(fl_avail * dvol * 0.15 / max(0.05, rl.kin.z), surf_flux_kg_m2s * face_areas[f] * dt);
        if (dm_solid_kg <= 1.0e-7) { continue; }
        let q_tot_j = dm_solid_kg * rl.thermo.x;
        let gas_kg = dm_solid_kg * rl.kin.w;
        d_e_vol += (0.65 * q_tot_j) / dvol;
        d_rho_gas += gas_kg / dvol;
        if (fl_spec == 1u) {
          d_ox -= (dm_solid_kg * rl.kin.z) / dvol;
        }
        q_vol_rate += (0.65 * q_tot_j) / (dvol * dt);
        let bi = u32(round(vn.occ_ids.y));
        if (bi < cp.counts.z) {
          atomic_add_f32_chem(&wrenches[bi * 8u + 6u], clamp((0.35 * q_tot_j) / dt, 0.0, 5.0e6));
        }
        atomic_add_f32_chem(&stats_accum[0u], dm_solid_kg);
        atomic_add_f32_chem(&stats_accum[1u], q_tot_j);
        atomic_add_f32_chem(&stats_accum[2u], gas_kg);
      }
    }
  }

  if (abs(d_e_vol) > 1.0e-5 || abs(d_rho_gas) > 1.0e-7 || abs(d_fuel) > 1.0e-7) {
    fc.cons0.x = clamp(fc.cons0.x + d_rho_gas, 0.05, 1100.0);
    fc.cons1.x = max(1.0e3, fc.cons1.x + d_e_vol);
    fc.cons1.y = clamp(fc.cons1.y + d_fuel, 0.0, fc.cons0.x * 0.25);
    fc.cons1.z = clamp(fc.cons1.z + d_ox, 0.0, max(0.0, fc.cons0.x - fc.cons1.y));
    fc.cons1.w = clamp(fc.cons1.w + d_prod + d_rho_gas, 0.0, max(0.0, fc.cons0.x - fc.cons1.y - fc.cons1.z));
    fc.aux.w = max(fc.aux.w, q_vol_rate);

    let rho_new = max(0.05, fc.cons0.x);
    let vel = fc.cons0.yzw / rho_new;
    let e_int = max(2.0e4, (fc.cons1.x - 0.5 * rho_new * dot(vel, vel)) / rho_new);
    let is_hc = (fc.cons1.y > 1.0e-4 || fc.cons1.w > 1.0e-4) && eos_mode != 0u;
    if (eos_mode == 0u && !is_hc) {
      let r_nc = max(0.0, fc.cons1.z);
      let r_h2 = max(0.0, fc.cons1.w);
      let r_h2o = max(0.0, rho_new - r_nc - r_h2);
      let prim = eval_unified_h2o_dalton_eos(r_h2o, r_nc, r_h2, 0.0, max(500.0, rho_new * e_int));
      fc.prim = vec4<f32>(prim.x, prim.y, prim.z, 1.0);
    } else {
      let r_gas = 287.0;
      let cv = r_gas / 0.34;
      let t_new = clamp(e_int / cv, 220.0, 4000.0);
      let p_new = clamp(rho_new * r_gas * t_new, 1.0e4, 3.5e7);
      fc.prim = vec4<f32>(p_new, t_new, clamp(fc.cons1.w / rho_new, 0.0, 1.0), 1.0);
    }
    fluid_cells[idx] = fc;
  }
}
`,Y=`
${P}
${N}
${F}
${R}
${J}

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> cp: Gate2ChemParams;
@group(0) @binding(2) var<storage, read> rules: array<Gate2ReactionRule>;
@group(0) @binding(3) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(4) var<storage, read_write> particles: array<UnifiedMpmParticle>;
@group(0) @binding(5) var<storage, read_write> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(6) var<storage, read_write> cell_scratch: array<atomic<u32>>;
@group(0) @binding(7) var<storage, read_write> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(8) var<storage, read_write> stats_accum: array<atomic<u32>>;

fn atomic_max_pos_f32(ptr: ptr<storage, atomic<u32>, read_write>, val: f32) {
  if (!(val > 0.0 && val < 1.0e28)) { return; }
  // Positive IEEE-754 f32 values are strictly order-preserving under unsigned u32 max!
  atomicMax(ptr, bitcast<u32>(val));
}

fn particle_cell_coords(pos: vec3<f32>) -> vec3<i32> {
  let fx = i32(floor((pos.x - grid.origin_dt.x) / max(1.0e-4, grid.spacing_g.x)));
  let fy = i32(floor((pos.y - grid.origin_dt.y) / max(1.0e-4, grid.spacing_g.y)));
  let fz = i32(floor((pos.z - grid.origin_dt.z) / max(1.0e-4, grid.spacing_g.z)));
  return vec3<i32>(
    clamp(fx, 0, i32(grid.dims.x) - 1),
    clamp(fy, 0, i32(grid.dims.y) - 1),
    clamp(fz, 0, i32(grid.dims.z) - 1)
  );
}

@compute @workgroup_size(64)
fn chem_clear_scratch(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ci = gid.x;
  if (ci >= grid.dims.w) { return; }
  let b = ci * 8u;
  for (var k = 0u; k < 8u; k = k + 1u) {
    atomicStore(&cell_scratch[b + k], 0u);
  }
}

@compute @workgroup_size(64)
fn chem_splat_mpm(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= cp.counts.y || pi >= arrayLength(&particles)) { return; }
  let p = particles[pi];
  if (p.pos_m.w <= 1.0e-5) { return; }
  let mt = mpm_meta[pi];
  let m_tag = mt.mat_id + 1u;
  let cc = particle_cell_coords(p.pos_m.xyz);
  let ci = cidx_chem(u32(cc.x), u32(cc.y), u32(cc.z), grid.dims);
  let b = ci * 8u;

  // Claim slot 0 or slot 1 for this material ID (up to 2 reacting solid species per grid cell)
  let r0 = atomicCompareExchangeWeak(&cell_scratch[b + 0u], 0u, m_tag);
  if (r0.exchanged || r0.old_value == m_tag) {
    atomic_add_f32_chem(&cell_scratch[b + 1u], p.pos_m.w);
    atomic_max_pos_f32(&cell_scratch[b + 2u], max(1.9, p.c2_t.w));
    return;
  }
  let r1 = atomicCompareExchangeWeak(&cell_scratch[b + 3u], 0u, m_tag);
  if (r1.exchanged || r1.old_value == m_tag) {
    atomic_add_f32_chem(&cell_scratch[b + 4u], p.pos_m.w);
    atomic_max_pos_f32(&cell_scratch[b + 5u], max(1.9, p.c2_t.w));
  }
}

fn find_partner_in_neighborhood(cc: vec3<i32>, partner_mat: u32) -> vec2<f32> {
  // Returns (total_partner_mass_kg, max_partner_temp_k) across own cell + 6 face neighbors
  let p_tag = partner_mat + 1u;
  let nx = i32(grid.dims.x); let ny = i32(grid.dims.y); let nz = i32(grid.dims.z);
  let offs = array<vec3<i32>, 7>(
    vec3<i32>(0, 0, 0),
    vec3<i32>(-1, 0, 0), vec3<i32>(1, 0, 0),
    vec3<i32>(0, -1, 0), vec3<i32>(0, 1, 0),
    vec3<i32>(0, 0, -1), vec3<i32>(0, 0, 1)
  );
  var m_sum = 0.0;
  var t_max = 0.0;
  for (var k = 0u; k < 7u; k = k + 1u) {
    let q = cc + offs[k];
    if (q.x < 0 || q.y < 0 || q.z < 0 || q.x >= nx || q.y >= ny || q.z >= nz) { continue; }
    let ci = cidx_chem(u32(q.x), u32(q.y), u32(q.z), grid.dims);
    let b = ci * 8u;
    if (atomicLoad(&cell_scratch[b + 0u]) == p_tag) {
      m_sum += bitcast<f32>(atomicLoad(&cell_scratch[b + 1u]));
      t_max = max(t_max, bitcast<f32>(atomicLoad(&cell_scratch[b + 2u])));
    }
    if (atomicLoad(&cell_scratch[b + 3u]) == p_tag) {
      m_sum += bitcast<f32>(atomicLoad(&cell_scratch[b + 4u]));
      t_max = max(t_max, bitcast<f32>(atomicLoad(&cell_scratch[b + 5u])));
    }
  }
  return vec2<f32>(m_sum, t_max);
}

@compute @workgroup_size(64)
fn chem_react_mpm(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= cp.counts.y || pi >= arrayLength(&particles)) { return; }
  var p = particles[pi];
  if (p.pos_m.w <= 1.0e-5) { return; }
  var mt = mpm_meta[pi];
  let r_count = min(cp.counts.x, arrayLength(&rules));
  if (r_count == 0u) { return; }

  let dt = max(1.0e-5, cp.timing.x);
  let dvol = max(1.0e-7, grid.spacing_g.x * grid.spacing_g.y * grid.spacing_g.z);
  let cc = particle_cell_coords(p.pos_m.xyz);
  let ci = cidx_chem(u32(cc.x), u32(cc.y), u32(cc.z), grid.dims);
  let eos_mode = u32(round(grid.mode_p.x));

  var dh_particle = 0.0;
  var dm_consumed_total = 0.0;
  var new_prod_mat = -1;

  for (var ri = 0u; ri < r_count; ri = ri + 1u) {
    let rl = rules[ri];
    let kind = u32(round(rl.ids.x));
    let mat_a = u32(round(rl.ids.y));
    let mat_b = u32(round(rl.ids.z));

    // Kind 1: MPM Solid <-> Fluid cell reaction (e.g., Na + H2O -> NaOH + H2, C + O2 -> CO2)
    if (kind == 1u && mt.mat_id == mat_a && cp.timing.z > 0.5) {
      let fc = fluid_cells[ci];
      let rho_f = max(0.05, fc.cons0.x);
      let rho_nc = max(0.0, fc.cons1.z);
      let rho_h2o = select(0.0, max(0.0, rho_f - rho_nc - max(0.0, fc.cons1.w)), eos_mode == 0u);
      let rho_o2 = max(0.0, fc.cons1.z) * 0.232;
      let fl_avail = select(rho_o2, rho_h2o, mat_b == 0u);
      if (fl_avail < 0.05) { continue; }
      let t_if = max(max(200.0, p.c2_t.w), clamp(fc.prim.y, 200.0, 4500.0));
      let rate = rl.kin.y * exp(-rl.kin.x / t_if);
      let frac = min(rl.thermo.y, 1.0 - exp(-rate * dt));
      if (frac < 1.0e-6) { continue; }
      let dm = min(p.pos_m.w * frac, (fl_avail * dvol * 0.20) / max(0.05, rl.kin.z));
      if (dm <= 1.0e-7) { continue; }
      let q_j = dm * rl.thermo.x;
      let gas_kg = dm * rl.kin.w;
      dm_consumed_total += dm;
      dh_particle += (0.45 * q_j) / max(1.0e-4, p.pos_m.w);
      let b = ci * 8u;
      atomic_add_f32_chem(&cell_scratch[b + 6u], gas_kg / dvol);
      atomic_add_f32_chem(&cell_scratch[b + 7u], (0.55 * q_j) / dvol);
      atomic_add_f32_chem(&stats_accum[0u], dm);
      atomic_add_f32_chem(&stats_accum[1u], q_j);
      atomic_add_f32_chem(&stats_accum[2u], gas_kg);
      if (rl.ids.w >= 0.0) { new_prod_mat = i32(round(rl.ids.w)); }
    }

    // Kind 2: MPM Solid-Solid Contact Reaction (e.g., 2 Al + Fe2O3 -> Al2O3 + 2 Fe thermite!)
    if (kind == 2u && (mt.mat_id == mat_a || mt.mat_id == mat_b)) {
      let is_a = (mt.mat_id == mat_a);
      let partner_mat = select(mat_a, mat_b, is_a);
      let pt_info = find_partner_in_neighborhood(cc, partner_mat);
      if (pt_info.x <= 1.0e-5) { continue; }
      let t_if = max(max(200.0, p.c2_t.w), pt_info.y);
      let rate = rl.kin.y * exp(-rl.kin.x / t_if);
      let frac = min(rl.thermo.y, 1.0 - exp(-rate * dt));
      if (frac < 1.0e-6) { continue; }
      // Stoichiometric limiting reactant mass for this particle
      let max_partner_equiv = select(pt_info.x * rl.kin.z, pt_info.x / max(0.05, rl.kin.z), is_a);
      let dm = min(p.pos_m.w * frac, max_partner_equiv * 0.25);
      if (dm <= 1.0e-7) { continue; }
      // Split exothermic heat proportionally across A and B so total Q_released === dm_A * q_rxn_A!
      let q_per_kg_this = select(rl.thermo.x / max(0.05, rl.kin.z), rl.thermo.x, is_a) * 0.5;
      let q_j = dm * q_per_kg_this;
      dm_consumed_total += dm;
      dh_particle += q_j / max(1.0e-4, p.pos_m.w);
      atomic_add_f32_chem(&stats_accum[0u], dm);
      atomic_add_f32_chem(&stats_accum[1u], q_j);
      if (rl.ids.w >= 0.0) { new_prod_mat = i32(round(rl.ids.w)); }
    }
  }

  if (dm_consumed_total > 0.0 || dh_particle > 0.0) {
    // Apply exact Stefan enthalpy heating to the particle (naturally melts produced iron/metals past T_melt!)
    let mat_idx = min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u);
    let mat = materials[mat_idx];
    let t_melt = max(250.0, mat.thermo.x);
    let cp_mat = max(120.0, mat.thermo.z);
    let dh_fus = max(2.0e4, mat.phase.x);
    let h_sol = cp_mat * t_melt;
    let h_liq = h_sol + dh_fus;
    let h_new = clamp(cp_mat * max(1.9, p.c2_t.w) + clamp(p.c0_mf.w, 0.0, 1.0) * dh_fus + dh_particle, cp_mat * 1.9, h_liq + cp_mat * 5500.0);
    if (h_new <= h_sol) {
      p.c2_t.w = max(1.9, h_new / cp_mat);
      p.c0_mf.w = 0.0;
    } else if (h_new >= h_liq) {
      p.c2_t.w = min(6500.0, t_melt + (h_new - h_liq) / cp_mat);
      p.c0_mf.w = 1.0;
    } else {
      p.c2_t.w = t_melt;
      p.c0_mf.w = clamp((h_new - h_sol) / dh_fus, 0.0, 1.0);
    }

    // Deplete reactant mass honestly: gas-evolving solid-fluid reactions shed reacted mass into gas/fluid;
    // solid-solid reactions transmute depleted reactant particle into solid/molten product material when converted!
    if (new_prod_mat >= 0 && dm_consumed_total > 0.05 * p.pos_m.w) {
      mt.mat_id = u32(new_prod_mat);
      mpm_meta[pi] = mt;
    } else {
      let m_rem = max(0.0, p.pos_m.w - dm_consumed_total);
      let ratio = m_rem / max(1.0e-6, p.pos_m.w);
      p.pos_m.w = select(m_rem, 0.0, m_rem < 1.0e-4);
      p.vel_v0.w = p.vel_v0.w * ratio;
    }
    particles[pi] = p;
  }
}

@compute @workgroup_size(64)
fn chem_commit_mpm_to_fluid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ci = gid.x;
  if (ci >= grid.dims.w || cp.timing.z < 0.5) { return; }
  let b = ci * 8u;
  let d_rho_gas = bitcast<f32>(atomicLoad(&cell_scratch[b + 6u]));
  let d_e_fl = bitcast<f32>(atomicLoad(&cell_scratch[b + 7u]));
  if (d_rho_gas <= 1.0e-7 && d_e_fl <= 1.0e-5) { return; }
  var fc = fluid_cells[ci];
  fc.cons0.x = clamp(fc.cons0.x + d_rho_gas, 0.05, 1100.0);
  fc.cons1.x = max(1.0e3, fc.cons1.x + d_e_fl);
  fc.cons1.w = clamp(fc.cons1.w + d_rho_gas, 0.0, max(0.0, fc.cons0.x));
  fc.aux.w = fc.aux.w + d_e_fl / max(1.0e-5, cp.timing.x);
  let eos_mode = u32(round(grid.mode_p.x));
  let rho_new = max(0.05, fc.cons0.x);
  let vel = fc.cons0.yzw / rho_new;
  let e_int = max(2.0e4, (fc.cons1.x - 0.5 * rho_new * dot(vel, vel)) / rho_new);
  if (eos_mode == 0u) {
    let r_nc = max(0.0, fc.cons1.z);
    let r_h2 = max(0.0, fc.cons1.w);
    let r_h2o = max(0.0, rho_new - r_nc - r_h2);
    let prim = eval_unified_h2o_dalton_eos(r_h2o, r_nc, r_h2, 0.0, max(500.0, rho_new * e_int));
    fc.prim = vec4<f32>(prim.x, prim.y, prim.z, 1.0);
  } else {
    let t_new = clamp(e_int / (287.0 / 0.34), 220.0, 4000.0);
    let p_new = clamp(rho_new * 287.0 * t_new, 1.0e4, 3.5e7);
    fc.prim = vec4<f32>(p_new, t_new, clamp(fc.cons1.w / rho_new, 0.0, 1.0), 1.0);
  }
  fluid_cells[ci] = fc;
}
`;function Ft(e,{id:t=Tt,materialKeys:n=null,includeFuelCombustion:r=!0,includeAmbientO2:i=!0,includeAmbientH2O:a=!0,after:o=[]}={}){if(!e||!e.device)throw TypeError(`createGate2ChemistryOperator requires a live SpatialWorld`);let{device:s,grid:c}=e,l=Nt(Array.isArray(n)?n:Array.isArray(e.materialBank?.keys)?e.materialBank.keys:[],{includeFuelCombustion:r,includeAmbientO2:i,includeAmbientH2O:a}),d=I.STORAGE|I.COPY_DST|I.COPY_SRC,f=s.createBuffer({label:`${e.label}-gate2-chem-params`,size:32,usage:I.UNIFORM|I.COPY_DST}),p=s.createBuffer({label:`${e.label}-gate2-chem-rules`,size:Math.max(64,l.packed.byteLength),usage:d});s.queue.writeBuffer(p,0,l.packed);let m=Math.max(64,c.cellCount*32),h=s.createBuffer({label:`${e.label}-gate2-chem-scratch`,size:m,usage:d}),g=s.createBuffer({label:`${e.label}-gate2-chem-stats`,size:32,usage:d}),_=s.createBuffer({label:`${e.label}-gate2-chem-stats-read`,size:32,usage:I.MAP_READ|I.COPY_DST});s.queue.writeBuffer(g,0,new Uint32Array(8));let v=s.createShaderModule({label:`${e.label}-gate2-fluid-chem`,code:Pt}),y=s.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),b=s.createComputePipeline({label:`${e.label}-gate2-fluid-chem-pipe`,layout:s.createPipelineLayout({bindGroupLayouts:[y]}),compute:{module:v,entryPoint:`chem_fluid_and_voxel_iface`}}),x=t=>s.createBindGroup({layout:y,entries:[{binding:0,resource:{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:f}},{binding:2,resource:{buffer:p}},{binding:3,resource:{buffer:e.solidVoxelBuf}},{binding:4,resource:{buffer:t}},{binding:5,resource:{buffer:e.wrenchBuf}},{binding:6,resource:{buffer:g}}]}),S=x(e.fluidBufA),C=x(e.fluidBufB),w=s.createShaderModule({label:`${e.label}-gate2-mpm-chem`,code:Y}),T=s.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:8,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),E=s.createPipelineLayout({bindGroupLayouts:[T]}),D=s.createComputePipeline({label:`${e.label}-gate2-mpm-clear`,layout:E,compute:{module:w,entryPoint:`chem_clear_scratch`}}),O=s.createComputePipeline({label:`${e.label}-gate2-mpm-splat`,layout:E,compute:{module:w,entryPoint:`chem_splat_mpm`}}),k=s.createComputePipeline({label:`${e.label}-gate2-mpm-react`,layout:E,compute:{module:w,entryPoint:`chem_react_mpm`}}),A=s.createComputePipeline({label:`${e.label}-gate2-mpm-commit`,layout:E,compute:{module:w,entryPoint:`chem_commit_mpm_to_fluid`}}),j=t=>s.createBindGroup({layout:T,entries:[{binding:0,resource:{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:f}},{binding:2,resource:{buffer:p}},{binding:3,resource:{buffer:e.materialBuf}},{binding:4,resource:{buffer:e.mpmParticlesBuf}},{binding:5,resource:{buffer:e.mpmMetaBuf}},{binding:6,resource:{buffer:h}},{binding:7,resource:{buffer:t}},{binding:8,resource:{buffer:g}}]}),M=j(e.fluidBufA),N=j(e.fluidBufB),P=new ArrayBuffer(32),F=new Uint32Array(P,0,4),ee=new Float32Array(P,16,4),L=!1,R=!1,z={schema:Et,hasReadback:!1,ruleCount:l.ruleCount,rules:l.rules,reactedMassKg:0,heatReleasedJ:0,gasEvolvedKg:0,combustionPowerW:0},te=new Uint32Array(1);function ne(e,t){R||(F[0]=l.ruleCount,F[1]=e.hasMpm?e.mpmCapacity:0,F[2]=e.solidBodyCount||0,F[3]=+!!e.hasSolidVoxels,ee[0]=Math.max(1e-5,Number(t)||.001),ee[1]=+!!e.hasMpm,ee[2]=+!!e.hasFluid,ee[3]=e.simTimeS,s.queue.writeBuffer(f,0,P),s.queue.writeBuffer(g,16,te))}function re(e,t,n,{readTelemetry:r=!1}={}){if(R||l.ruleCount===0)return null;let i=t.fluidPing===0?S:C,a=t.fluidPing===0?M:N,o=e.beginComputePass({label:`${t.label}-gate2-chem`});if(t.hasFluid&&(o.setPipeline(b),o.setBindGroup(0,i),o.dispatchWorkgroups(Math.ceil(c.nx/4),Math.ceil(c.ny/4),Math.ceil(c.nz/4))),t.hasMpm&&t.mpmCapacity>0){let e=Math.max(1,Math.ceil(c.cellCount/64)),n=Math.max(1,Math.ceil(t.mpmCapacity/64));o.setBindGroup(0,a),o.setPipeline(D),o.dispatchWorkgroups(e),o.setPipeline(O),o.dispatchWorkgroups(n),o.setPipeline(k),o.dispatchWorkgroups(n),t.hasFluid&&(o.setPipeline(A),o.dispatchWorkgroups(e))}return o.end(),r&&!L&&_.mapState===`unmapped`?(L=!0,e.copyBufferToBuffer(g,0,_,0,32),async()=>{try{if(R)return z;await _.mapAsync(GPUMapMode.READ);let e=new Float32Array(_.getMappedRange().slice(0));_.unmap(),z={schema:Et,hasReadback:!0,ruleCount:l.ruleCount,rules:l.rules,reactedMassKg:e[0],heatReleasedJ:e[1],gasEvolvedKg:e[2],combustionPowerW:e[4]}}catch{try{_.mapState===`mapped`&&_.unmap()}catch{}}finally{L=!1}return z}):null}return Object.freeze({id:t,schema:Et,spatialAuthority:u.CANONICAL_SS_EPOCH,after:Object.freeze([...o]),compiled:l,isActive:e=>!!((e.hasFluid||e.hasMpm)&&l.ruleCount>0),prepareStep:ne,encodeStep:re,resetStats(){s.queue.writeBuffer(g,0,new Uint32Array(8)),z={...z,hasReadback:!1,reactedMassKg:0,heatReleasedJ:0,gasEvolvedKg:0,combustionPowerW:0}},getTelemetry:()=>({...z}),dispose(){if(!R){R=!0;for(let e of[f,p,h,g,_])try{e.destroy()}catch{}}}})}var X=`ulg.unified.workshop-mesh-ppf-gpu.v1`,Z=.8;function It(e,t,n,r=0,i=1,a=0){let o=Math.hypot(e,t,n);return o>1e-8?[e/o,t/o,n/o]:[r,i,a]}function Lt(e,t,n,r,i,a){return[t*a-n*i,n*r-e*a,e*i-t*r]}function Rt(e,t,n){let r=Math.cos(.45),i=Math.sin(.45);return[e*r-n*i,t,e*i+n*r]}function zt(e=12,t=1){let n=Math.max(6,Math.min(24,Math.round(Number(e)||12))),r=Z*t,i=t,a=Math.PI*2/n,o=[];for(let e=0;e<n;e+=1){let t=e*a,n=[[-.28*a,r],[-.14*a,i],[.14*a,i],[.28*a,r]];for(let e=0;e<4;e+=1){let r=t+n[e][0],i=n[e][1];o.push([Math.sin(r)*i,Math.cos(r)*i])}}return o}function Bt(e,t,n,r=!1){let i=[[-e,-t,-n],[e,-t,-n],[e,t,-n],[-e,t,-n],[-e,-t,n],[e,-t,n],[e,t,n],[-e,t,n]];return{verts:r?i.map(([e,t,n])=>Rt(e,t,n)):i,tris:[[4,5,6],[4,6,7],[1,0,3],[1,3,2],[7,6,2],[7,2,3],[0,1,5],[0,5,4],[5,1,2],[5,2,6],[0,4,7],[0,7,3]]}}function Vt(e,t){let n=e.length,r=[[0,t,0],[0,-t,0]];for(let i=0;i<n;i+=1)r.push([e[i][0],t,e[i][1]]);for(let i=0;i<n;i+=1)r.push([e[i][0],-t,e[i][1]]);let i=2+n,a=[];for(let e=0;e<n;e+=1){let t=(e+1)%n;a.push([0,2+e,2+t]),a.push([1,i+t,i+e]),a.push([2+e,i+e,i+t]),a.push([2+e,i+t,2+t])}return{verts:r,tris:a}}function Ht(e,t,n=24){let r=[];for(let t=0;t<n;t+=1){let i=t/n*Math.PI*2;r.push([Math.sin(i)*e,Math.cos(i)*e])}return Vt(r,t)}function Q(e,t,n=12){return Vt(zt(n,e),t)}function Ut(e){let t=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],n=[[2,4,0],[2,0,5],[2,5,1],[2,1,4],[3,0,4],[3,5,0],[3,1,5],[3,4,1]];for(let e=0;e<2;e+=1){let e=new Map,r=(n,r)=>{let i=Math.min(n,r),a=Math.max(n,r),o=`${i}_${a}`;if(e.has(o))return e.get(o);let s=t[i],c=t[a],l=t.length;return t.push(It(s[0]+c[0],s[1]+c[1],s[2]+c[2])),e.set(o,l),l},i=[];for(let e=0;e<n.length;e+=1){let[t,a,o]=n[e],s=r(t,a),c=r(a,o),l=r(o,t);i.push([t,s,l],[a,c,s],[o,l,c],[s,c,l])}n=i}let r=t.map(([t,n,r])=>[t*e,n*e,r*e]);for(let e=0;e<n.length;e+=1){let[t,i,a]=n[e],o=r[t],s=r[i],c=r[a],l=Lt(s[0]-o[0],s[1]-o[1],s[2]-o[2],c[0]-o[0],c[1]-o[1],c[2]-o[2]);l[0]*(o[0]+s[0]+c[0])+l[1]*(o[1]+s[1]+c[1])+l[2]*(o[2]+s[2]+c[2])<0&&(n[e]=[t,a,i])}return{verts:r,tris:n}}function Wt(e,t,n,r=24){let i=[];for(let t=0;t<r;t+=1){let a=t/r*Math.PI*2;i.push([Math.sin(a)*e,n,Math.cos(a)*e])}for(let t=0;t<r;t+=1){let a=t/r*Math.PI*2;i.push([Math.sin(a)*e,-n,Math.cos(a)*e])}for(let e=0;e<r;e+=1){let a=e/r*Math.PI*2;i.push([Math.sin(a)*t,n,Math.cos(a)*t])}for(let e=0;e<r;e+=1){let a=e/r*Math.PI*2;i.push([Math.sin(a)*t,-n,Math.cos(a)*t])}let a=r,o=r*2,s=r*3,c=[];for(let e=0;e<r;e+=1){let t=(e+1)%r;c.push([0+e,a+e,a+t],[0+e,a+t,0+t]),c.push([o+e,s+t,s+e],[o+e,o+t,s+t]),c.push([0+e,0+t,o+t],[0+e,o+t,o+e]),c.push([a+e,s+t,a+t],[a+e,s+e,s+t])}return{verts:i,tris:c}}function Gt(e,t,n=24){let r=[[0,t,0],[0,-t,0]];for(let i=0;i<n;i+=1){let a=i/n*Math.PI*2;r.push([Math.sin(a)*e,-t,Math.cos(a)*e])}let i=[];for(let e=0;e<n;e+=1){let t=(e+1)%n;i.push([0,2+e,2+t]),i.push([1,2+t,2+e])}return{verts:r,tris:i}}function Kt(e,t,n=20,r=10){let i=[];for(let a=0;a<n;a+=1){let o=a/n*Math.PI*2,s=Math.cos(o),c=Math.sin(o);for(let n=0;n<r;n+=1){let a=n/r*Math.PI*2,o=Math.cos(a),l=Math.sin(a),u=e+t*o;i.push([u*s,t*l,u*c])}}let a=[];for(let e=0;e<n;e+=1){let t=(e+1)%n;for(let n=0;n<r;n+=1){let i=(n+1)%r,o=e*r+n,s=e*r+i,c=t*r+i,l=t*r+n;a.push([o,s,c],[o,c,l])}}return{verts:i,tris:a}}function $(e){let t=Math.round(Number(e.shapeId)||0),n=Math.max(.015,Number(e.scale?.[0])||.1),r=Math.max(.015,Number(e.scale?.[1])||.1),i=Math.max(.015,Number(e.scale?.[2])||.1),a=.5*(n+i);if(t===1)return Ht(a,r,32);if(t===2)return Ut(Math.max(.015,(n+r+i)/3));if(t===3){let t=Math.max(.15,Math.min(.92,Number(e.innerRadiusRatio)||.65));return Wt(a,Math.max(.002,Math.min(a-1e-4,a*t)),r,32)}return t===4?Gt(a,r,32):t===5?Kt(Math.max(.02,a*.72),Math.max(.012,Math.min(r,a*.28)),20,10):t===6?Q(a,r,Math.round(Number(e.teeth)||12)):t===7?Bt(n,r,i,!0):Bt(n,r,i,!1)}function qt(e){let t=e.subPrims||[],n=e.materialBank?.packed||new Float32Array(40),r=Math.max(1,e.materialBank?.count||1),i=[],a=[],o=[],s=[];for(let e=0;e<t.length;e+=1){let c=t[e],l=c.bodyIdx|0,u=Math.max(0,Math.min(r-1,c.matIdx|0)),d=u*40,f=n[d+1],p=n[d+11],m=n[d+10],h=n[d+7],g=Number.isFinite(f)?f:1,_=Number.isFinite(p)?p:.35,v=Number.isFinite(m)?m:.2,y=Number.isFinite(h)?h:1,b=$(c),x=c.localPos||[0,0,0],S=c.localQuat||[0,0,0,1],C=b.verts.length,w=a.length,T=Array(C),E=1/0,D=1/0,O=1/0,k=-1/0,A=-1/0,j=-1/0;for(let e=0;e<C;e+=1){let t=Xe(S,b.verts[e]),n=x[0]+t[0],r=x[1]+t[1],i=x[2]+t[2];T[e]=[n,r,i],n<E&&(E=n),r<D&&(D=r),i<O&&(O=i),n>k&&(k=n),r>A&&(A=r),i>j&&(j=i)}let M=.5*(E+k),N=.5*(D+A),P=.5*(O+j),F=0;for(let e=0;e<C;e+=1){let t=T[e][0]-M,n=T[e][1]-N,r=T[e][2]-P,i=t*t+n*n+r*r;i>F&&(F=i)}let I=Math.max(.01,Math.sqrt(F)),ee=b.tris.length,L=Array(ee),R=Array.from({length:C},()=>[0,0,0]),z=new Map,te=(e,t,n)=>{let r=e<t?e:t,i=e<t?t:e,a=r*C+i,o=z.get(a);return o?(o.nx+=n[0],o.ny+=n[1],o.nz+=n[2],o.n1=n,o.count+=1):(o={lo:r,hi:i,nx:n[0],ny:n[1],nz:n[2],n0:n,n1:null,count:1},z.set(a,o)),a},ne=Array(ee);for(let e=0;e<ee;e+=1){let[t,n,r]=b.tris[e],i=T[t],a=T[n],o=T[r],s=a[0]-i[0],c=a[1]-i[1],l=a[2]-i[2],u=o[0]-i[0],d=o[1]-i[1],f=o[2]-i[2],p=o[0]-a[0],m=o[1]-a[1],h=o[2]-a[2],g=Lt(s,c,l,u,d,f),_=It(g[0],g[1],g[2]);L[e]=_;let v=Math.max(1e-8,Math.hypot(s,c,l)),y=Math.max(1e-8,Math.hypot(u,d,f)),x=Math.max(1e-8,Math.hypot(p,m,h)),S=Math.acos(Math.max(-1,Math.min(1,(s*u+c*d+l*f)/(v*y)))),C=Math.acos(Math.max(-1,Math.min(1,(-s*p-c*m-l*h)/(v*x)))),w=Math.max(0,Math.PI-S-C);R[t][0]+=_[0]*S,R[t][1]+=_[1]*S,R[t][2]+=_[2]*S,R[n][0]+=_[0]*C,R[n][1]+=_[1]*C,R[n][2]+=_[2]*C,R[r][0]+=_[0]*w,R[r][1]+=_[1]*w,R[r][2]+=_[2]*w,ne[e]=[te(t,n,_),te(n,r,_),te(r,t,_)]}for(let t=0;t<C;t+=1){let n=It(R[t][0],R[t][1],R[t][2]);a.push({p:T[t],n,subIdx:e,bodyIdx:l})}let re=o.length;for(let t=0;t<ee;t+=1){let[n,r,i]=b.tris[t],[a,s,c]=ne[t],l=z.get(a),u=z.get(s),d=z.get(c),f=L[t];o.push({i0:w+n,i1:w+r,i2:w+i,subIdx:e,nF:f,nE01:It(l.nx,l.ny,l.nz,f[0],f[1],f[2]),nE12:It(u.nx,u.ny,u.nz,f[0],f[1],f[2]),nE20:It(d.nx,d.ny,d.nz,f[0],f[1],f[2])})}let ie=s.length;for(let t of z.values()){let n=!0;if(t.n0&&t.n1&&t.n0[0]*t.n1[0]+t.n0[1]*t.n1[1]+t.n0[2]*t.n1[2]>.999&&(n=!1),!n)continue;let r=T[t.lo],i=T[t.hi],a=Math.hypot(i[0]-r[0],i[1]-r[1],i[2]-r[2]);if(a<1e-6)continue;let o=It(t.nx,t.ny,t.nz,t.n0[0],t.n0[1],t.n0[2]);s.push({i0:w+t.lo,i1:w+t.hi,subIdx:e,bodyIdx:l,nE:o,len:a})}let ae=s.length-ie;i.push({vOff:w,vCount:C,tOff:re,tCount:ee,eOff:ie,eCount:ae,bodyIdx:l,matIdx:u,centerB:[M,N,P],boundR:I,matProps:[g,_,v,y]})}let c=Math.max(1,i.length),l=Math.max(1,a.length),u=Math.max(1,o.length),d=Math.max(1,s.length),f=new ArrayBuffer(c*64),p=new Uint32Array(f),m=new Float32Array(f);for(let e=0;e<i.length;e+=1){let t=i[e],n=e*16;p[n+0]=t.vOff>>>0,p[n+1]=t.vCount>>>0,p[n+2]=t.tOff>>>0,p[n+3]=t.tCount>>>0,p[n+4]=t.eOff>>>0,p[n+5]=t.eCount>>>0,p[n+6]=t.bodyIdx>>>0,p[n+7]=t.matIdx>>>0,m[n+8]=t.centerB[0],m[n+9]=t.centerB[1],m[n+10]=t.centerB[2],m[n+11]=t.boundR,m[n+12]=t.matProps[0],m[n+13]=t.matProps[1],m[n+14]=t.matProps[2],m[n+15]=t.matProps[3]}let h=new Float32Array(l*8);for(let e=0;e<a.length;e+=1){let t=a[e],n=e*8;h[n+0]=t.p[0],h[n+1]=t.p[1],h[n+2]=t.p[2],h[n+3]=t.subIdx,h[n+4]=t.n[0],h[n+5]=t.n[1],h[n+6]=t.n[2],h[n+7]=t.bodyIdx}let g=new ArrayBuffer(u*80),_=new Uint32Array(g),v=new Float32Array(g);for(let e=0;e<o.length;e+=1){let t=o[e],n=e*20;_[n+0]=t.i0>>>0,_[n+1]=t.i1>>>0,_[n+2]=t.i2>>>0,_[n+3]=t.subIdx>>>0,v[n+4]=t.nF[0],v[n+5]=t.nF[1],v[n+6]=t.nF[2],v[n+7]=0,v[n+8]=t.nE01[0],v[n+9]=t.nE01[1],v[n+10]=t.nE01[2],v[n+11]=0,v[n+12]=t.nE12[0],v[n+13]=t.nE12[1],v[n+14]=t.nE12[2],v[n+15]=0,v[n+16]=t.nE20[0],v[n+17]=t.nE20[1],v[n+18]=t.nE20[2],v[n+19]=0}let y=new ArrayBuffer(d*32),b=new Uint32Array(y),x=new Float32Array(y);for(let e=0;e<s.length;e+=1){let t=s[e],n=e*8;b[n+0]=t.i0>>>0,b[n+1]=t.i1>>>0,b[n+2]=t.subIdx>>>0,b[n+3]=t.bodyIdx>>>0,x[n+4]=t.nE[0],x[n+5]=t.nE[1],x[n+6]=t.nE[2],x[n+7]=t.len}let S=.05;for(let e=0;e<i.length;e+=1)S=Math.max(S,Number(i[e].boundR)||.05);let C=.02;for(let e=0;e<s.length;e+=1)C=Math.max(C,.5*(Number(s[e].len)||0));return{schema:X,subCount:i.length,vertCount:a.length,triCount:o.length,edgeCount:s.length,maxSubBoundR:S,maxEdgeHalfLen:C,subDescs:i,subDescBytes:new Uint8Array(f),vertsF32:h,trisBytes:new Uint8Array(g),edgesBytes:new Uint8Array(y)}}function Jt(e){let t=`
struct ContactRow {
  cinfo: vec4<f32>,    // x = body_a, y = body_b (<0 floor), z = e_pair, w = mu_pair
  ra_rest: vec4<f32>,  // xyz = local contact pt on A, w = restit_pair
  rb_kind: vec4<f32>,  // xyz = local contact pt on B (or world floor pt), w = kind (0=body, 1=floor)
  n_ref: vec4<f32>,    // xyz = unit normal B->A, w = k_cond_pair (W/m/K)
};

struct ContactStream {
  count: atomic<u32>,
  pad0: u32,
  pad1: u32,
  pad2: u32,
  rows: array<ContactRow>,
};

struct ContactStreamRead {
  count: u32,
  pad0: u32,
  pad1: u32,
  pad2: u32,
  rows: array<ContactRow>,
};

struct MeshSubDesc {
  counts: vec4<u32>,    // x = v_off, y = v_cnt, z = t_off, w = t_cnt
  edge_meta: vec4<u32>, // x = e_off, y = e_cnt, z = body_idx, w = mat_idx
  sphere_b: vec4<f32>,  // xyz = center in body frame, w = bound_r
  mat_props: vec4<f32>, // x = youngs_norm, y = mu, z = restitution, w = k_cond
};

struct MeshVert {
  pos_sub: vec4<f32>,   // xyz = pos in body frame, w = f32(sub_idx)
  nrm_body: vec4<f32>,  // xyz = Baerentzen-Aanaes angle-weighted vertex pseudonormal (body frame), w = f32(body_idx)
};

struct MeshTri {
  idx: vec4<u32>,       // x = i0, y = i1, z = i2, w = sub_idx
  n_face: vec4<f32>,    // xyz = outward unit face normal
  n_e01: vec4<f32>,     // xyz = edge (i0,i1) pseudonormal
  n_e12: vec4<f32>,     // xyz = edge (i1,i2) pseudonormal
  n_e20: vec4<f32>,     // xyz = edge (i2,i0) pseudonormal
};

struct MeshEdge {
  idx: vec4<u32>,       // x = i0, y = i1, z = sub_idx, w = body_idx
  n_edge: vec4<f32>,    // xyz = edge pseudonormal (body frame), w = edge_len
};

struct TriClosest {
  q: vec3<f32>,
  n_pseudo: vec3<f32>,
  dist2: f32,
};

struct MeshSignedHit {
  valid: bool,
  is_inside: bool,
  q_surf: vec3<f32>,
  n_out: vec3<f32>,
  signed_d: f32,
};

// Exact Ericson RTCD 5.1.5 closest point on triangle (a, b, c) with exact Baerentzen & Aanaes (2005)
// Voronoi-feature pseudonormal (vertex, edge, or face — zero ambiguity at shared edges/vertices!).
fn closest_pt_triangle(
  p: vec3<f32>,
  a: vec3<f32>, b: vec3<f32>, c: vec3<f32>,
  n_face: vec3<f32>, n_e01: vec3<f32>, n_e12: vec3<f32>, n_e20: vec3<f32>,
  nv0: vec3<f32>, nv1: vec3<f32>, nv2: vec3<f32>
) -> TriClosest {
  let ab = b - a;
  let ac = c - a;
  let ap = p - a;
  let d1 = dot(ab, ap);
  let d2 = dot(ac, ap);
  if (d1 <= 0.0 && d2 <= 0.0) {
    let d = p - a;
    return TriClosest(a, nv0, dot(d, d));
  }
  let bp = p - b;
  let d3 = dot(ab, bp);
  let d4 = dot(ac, bp);
  if (d3 >= 0.0 && d4 <= d3) {
    let d = p - b;
    return TriClosest(b, nv1, dot(d, d));
  }
  let vc = d1 * d4 - d3 * d2;
  if (vc <= 0.0 && d1 >= 0.0 && d3 <= 0.0) {
    let v = d1 / max(1.0e-12, d1 - d3);
    let q = a + ab * v;
    let d = p - q;
    return TriClosest(q, n_e01, dot(d, d));
  }
  let cp = p - c;
  let d5 = dot(ab, cp);
  let d6 = dot(ac, cp);
  if (d6 >= 0.0 && d5 <= d6) {
    let d = p - c;
    return TriClosest(c, nv2, dot(d, d));
  }
  let vb = d5 * d2 - d1 * d6;
  if (vb <= 0.0 && d2 >= 0.0 && d6 <= 0.0) {
    let w = d2 / max(1.0e-12, d2 - d6);
    let q = a + ac * w;
    let d = p - q;
    return TriClosest(q, n_e20, dot(d, d));
  }
  let va = d3 * d6 - d5 * d4;
  if (va <= 0.0 && (d4 - d3) >= 0.0 && (d5 - d6) >= 0.0) {
    let w = (d4 - d3) / max(1.0e-12, (d4 - d3) + (d5 - d6));
    let q = b + (c - b) * w;
    let d = p - q;
    return TriClosest(q, n_e12, dot(d, d));
  }
  let denom = 1.0 / max(1.0e-12, va + vb + vc);
  let v = vb * denom;
  let w = vc * denom;
  let q = a + ab * v + ac * w;
  let d = p - q;
  return TriClosest(q, n_face, dot(d, d));
}

// Exact Moller-Trumbore segment-vs-triangle crossing with 1e-5 barycentric crack guard.
// Returns crossing parameter u in (0.002, 0.998), or -1.0 if no interior crossing.
fn seg_tri_cross(p0: vec3<f32>, seg_d: vec3<f32>, a: vec3<f32>, b: vec3<f32>, c: vec3<f32>) -> f32 {
  let e1 = b - a;
  let e2 = c - a;
  let h = cross(seg_d, e2);
  let det = dot(e1, h);
  if (abs(det) < 1.0e-9) { return -1.0; }
  let inv_det = 1.0 / det;
  let s = p0 - a;
  let u_b = inv_det * dot(s, h);
  if (u_b < -2.0e-4 || u_b > 1.0 + 2.0e-4) { return -1.0; }
  let q = cross(s, e1);
  let v_b = inv_det * dot(seg_d, q);
  if (v_b < -2.0e-4 || u_b + v_b > 1.0 + 2.0e-4) { return -1.0; }
  let t = inv_det * dot(e2, q);
  if (t > 0.002 && t < 0.998) { return t; }
  return -1.0;
}

// Exact Ericson RTCD 5.1.9 closest-point parameters (s, t) in [0,1]^2 for two finite segments.
fn closest_pt_segments(p1: vec3<f32>, q1: vec3<f32>, p2: vec3<f32>, q2: vec3<f32>) -> vec2<f32> {
  let d1 = q1 - p1;
  let d2 = q2 - p2;
  let r = p1 - p2;
  let a = dot(d1, d1);
  let e = dot(d2, d2);
  let f = dot(d2, r);
  if (a <= 1.0e-12 && e <= 1.0e-12) { return vec2<f32>(0.0, 0.0); }
  var s = 0.0;
  var t = 0.0;
  if (a <= 1.0e-12) {
    t = clamp(f / e, 0.0, 1.0);
  } else {
    let c = dot(d1, r);
    if (e <= 1.0e-12) {
      s = clamp(-c / a, 0.0, 1.0);
    } else {
      let b = dot(d1, d2);
      let denom = a * e - b * b;
      if (denom > 1.0e-12) {
        s = clamp((b * f - c * e) / denom, 0.0, 1.0);
      } else {
        s = 0.0;
      }
      t = (b * s + f) / e;
      if (t < 0.0) {
        t = 0.0;
        s = clamp(-c / a, 0.0, 1.0);
      } else if (t > 1.0) {
        t = 1.0;
        s = clamp((b - c) / a, 0.0, 1.0);
      }
    }
  }
  return vec2<f32>(s, t);
}
`,n=`
${e}
${t}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> mesh_subs: array<MeshSubDesc>;
@group(0) @binding(3) var<storage, read> mesh_verts: array<MeshVert>;
@group(0) @binding(4) var<storage, read_write> contact_stream: ContactStream;

fn emit_c(ba: f32, bb: f32, e_pair: f32, mu_pair: f32, restit: f32, ra_loc: vec3<f32>, rb_loc: vec3<f32>, kind: f32, n_ba: vec3<f32>, k_cond: f32) {
  let ci = atomicAdd(&contact_stream.count, 1u);
  if (ci >= u.counts.w) { return; }
  contact_stream.rows[ci] = ContactRow(
    vec4<f32>(ba, bb, e_pair, mu_pair),
    vec4<f32>(ra_loc, restit),
    vec4<f32>(rb_loc, kind),
    vec4<f32>(n_ba, k_cond)
  );
}

@compute @workgroup_size(64)
fn mesh_ppf_floor_verts(@builtin(global_invocation_id) gid: vec3<u32>) {
  let vi = gid.x;
  if (vi >= arrayLength(&mesh_verts)) { return; }
  let v = mesh_verts[vi];
  let bi = u32(round(v.nrm_body.w));
  if (bi >= u.counts.x) { return; }
  let ba = bodies[bi];
  if (ba.pos_m.w <= 0.0 || ba.info.w > 0.5 || ba.thermo.y < 0.05) { return; }
  let pw = ba.pos_m.xyz + q_rot(ba.quat, v.pos_sub.xyz);
  let ghat = u.env_p.w;
  if (pw.y >= ghat) { return; }
  // Front-facing guard: only downward-facing vertices contact the floor (prevents thin-plate top-face hover!)
  let nv_w = q_rot(ba.quat, v.nrm_body.xyz);
  if (pw.y >= 0.0 && nv_w.y > 0.25) { return; }
  let si = u32(round(v.pos_sub.w));
  if (si >= u.counts.y) { return; }
  let sd = mesh_subs[si];
  let mu_f = clamp(sd.mat_props.y * u.env_p.z, 0.08, 1.4);
  emit_c(f32(bi), -1.0, sd.mat_props.x, mu_f, sd.mat_props.z, v.pos_sub.xyz, vec3<f32>(pw.x, 0.0, pw.z), 1.0, vec3<f32>(0.0, 1.0, 0.0), 0.0);
}
`,r=w({bufferName:`ss_dir`});return{floorWgsl:n,vertMeshWgsl:`
${e}
${t}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> mesh_subs: array<MeshSubDesc>;
@group(0) @binding(3) var<storage, read> mesh_verts: array<MeshVert>;
@group(0) @binding(4) var<storage, read> mesh_tris: array<MeshTri>;
@group(0) @binding(5) var<storage, read_write> contact_stream: ContactStream;
@group(0) @binding(6) var<storage, read> ss_dir: array<u32>;
${r}

fn emit_c(ba: f32, bb: f32, e_pair: f32, mu_pair: f32, restit: f32, ra_loc: vec3<f32>, rb_loc: vec3<f32>, kind: f32, n_ba: vec3<f32>, k_cond: f32) {
  let ci = atomicAdd(&contact_stream.count, 1u);
  if (ci >= u.counts.w) { return; }
  contact_stream.rows[ci] = ContactRow(
    vec4<f32>(ba, bb, e_pair, mu_pair),
    vec4<f32>(ra_loc, restit),
    vec4<f32>(rb_loc, kind),
    vec4<f32>(n_ba, k_cond)
  );
}

fn better_anti_normal(n_new: vec3<f32>, n_old: vec3<f32>, n_ref_b: vec3<f32>, c_rel_b: vec3<f32>) -> bool {
  let d_new = dot(n_ref_b, n_new);
  let d_old = dot(n_ref_b, n_old);
  if (abs(d_new - d_old) > 0.05) {
    return d_new < d_old;
  }
  return dot(c_rel_b, n_new) > dot(c_rel_b, n_old);
}

fn eval_point_vs_sub_mesh(p_loc_b: vec3<f32>, n_ref_b: vec3<f32>, c_rel_b: vec3<f32>, t_off: u32, t_cnt: u32, ghat: f32) -> MeshSignedHit {
  var best_d2 = 1.0e20;
  var best_q_sum = vec3<f32>(0.0);
  var best_n_sum = vec3<f32>(0.0, 1.0, 0.0);
  var best_n_first = vec3<f32>(0.0, 1.0, 0.0);
  var best_cnt = 0u;
  var front_d2 = 1.0e20;
  var front_q_sum = vec3<f32>(0.0);
  var front_n_sum = vec3<f32>(0.0, 1.0, 0.0);
  var front_n_first = vec3<f32>(0.0, 1.0, 0.0);
  var front_cnt = 0u;
  var opp_d2 = 1.0e20;
  var opp_q_sum = vec3<f32>(0.0);
  var opp_n_sum = vec3<f32>(0.0, 1.0, 0.0);
  var opp_n_first = vec3<f32>(0.0, 1.0, 0.0);
  var opp_cnt = 0u;

  for (var ti = 0u; ti < t_cnt; ti = ti + 1u) {
    let tr = mesh_tris[t_off + ti];
    let v0 = mesh_verts[tr.idx.x];
    let v1 = mesh_verts[tr.idx.y];
    let v2 = mesh_verts[tr.idx.z];
    let tc = closest_pt_triangle(
      p_loc_b,
      v0.pos_sub.xyz, v1.pos_sub.xyz, v2.pos_sub.xyz,
      tr.n_face.xyz, tr.n_e01.xyz, tr.n_e12.xyz, tr.n_e20.xyz,
      v0.nrm_body.xyz, v1.nrm_body.xyz, v2.nrm_body.xyz
    );
    // Equidistant-facet averaging eliminates triangle-order symmetry bias on curved/symmetric meshes
    // and guarantees smooth translation invariance across +/-1e-7 f32 world-offset rounding.
    let b_eps = max(1.0e-9, best_d2 * 1.0e-4);
    if (tc.dist2 < best_d2 - b_eps) {
      best_d2 = tc.dist2;
      best_q_sum = tc.q;
      best_n_sum = tc.n_pseudo;
      best_n_first = tc.n_pseudo;
      best_cnt = 1u;
    } else if (abs(tc.dist2 - best_d2) <= b_eps) {
      if (dot(tc.n_pseudo, best_n_first) > -0.5) {
        best_q_sum = best_q_sum + tc.q;
        best_n_sum = best_n_sum + tc.n_pseudo;
        best_cnt = best_cnt + 1u;
        best_d2 = min(best_d2, tc.dist2);
      } else if (better_anti_normal(tc.n_pseudo, best_n_first, n_ref_b, c_rel_b)) {
        best_d2 = tc.dist2;
        best_q_sum = tc.q;
        best_n_sum = tc.n_pseudo;
        best_n_first = tc.n_pseudo;
        best_cnt = 1u;
      }
    }
    let dnf = dot(n_ref_b, tr.n_face.xyz);
    if (dnf < 0.20) {
      let f_eps = max(1.0e-9, front_d2 * 1.0e-4);
      if (tc.dist2 < front_d2 - f_eps) {
        front_d2 = tc.dist2;
        front_q_sum = tc.q;
        front_n_sum = tr.n_face.xyz;
        front_n_first = tr.n_face.xyz;
        front_cnt = 1u;
      } else if (abs(tc.dist2 - front_d2) <= f_eps) {
        if (dot(tr.n_face.xyz, front_n_first) > -0.5) {
          front_q_sum = front_q_sum + tc.q;
          front_n_sum = front_n_sum + tr.n_face.xyz;
          front_cnt = front_cnt + 1u;
          front_d2 = min(front_d2, tc.dist2);
        } else if (better_anti_normal(tr.n_face.xyz, front_n_first, n_ref_b, c_rel_b)) {
          front_d2 = tc.dist2;
          front_q_sum = tc.q;
          front_n_sum = tr.n_face.xyz;
          front_n_first = tr.n_face.xyz;
          front_cnt = 1u;
        }
      }
    }
    if (dnf < -0.05) {
      let o_eps = max(1.0e-9, opp_d2 * 1.0e-4);
      if (tc.dist2 < opp_d2 - o_eps) {
        opp_d2 = tc.dist2;
        opp_q_sum = tc.q;
        opp_n_sum = tr.n_face.xyz;
        opp_n_first = tr.n_face.xyz;
        opp_cnt = 1u;
      } else if (abs(tc.dist2 - opp_d2) <= o_eps) {
        if (dot(tr.n_face.xyz, opp_n_first) > -0.5) {
          opp_q_sum = opp_q_sum + tc.q;
          opp_n_sum = opp_n_sum + tr.n_face.xyz;
          opp_cnt = opp_cnt + 1u;
          opp_d2 = min(opp_d2, tc.dist2);
        } else if (better_anti_normal(tr.n_face.xyz, opp_n_first, n_ref_b, c_rel_b)) {
          opp_d2 = tc.dist2;
          opp_q_sum = tc.q;
          opp_n_sum = tr.n_face.xyz;
          opp_n_first = tr.n_face.xyz;
          opp_cnt = 1u;
        }
      }
    }
  }

  let best_q = best_q_sum / max(1.0, f32(best_cnt));
  let bn_len = length(best_n_sum);
  let best_n = select(best_n_first, best_n_sum / max(1.0e-7, bn_len), bn_len > 1.0e-5);
  let has_front = front_cnt > 0u;
  let front_q = front_q_sum / max(1.0, f32(front_cnt));
  let fn_len = length(front_n_sum);
  let front_n = select(front_n_first, front_n_sum / max(1.0e-7, fn_len), fn_len > 1.0e-5);
  let has_opp = opp_cnt > 0u;
  let opp_q = opp_q_sum / max(1.0, f32(opp_cnt));
  let on_len = length(opp_n_sum);
  let opp_n = select(opp_n_first, opp_n_sum / max(1.0e-7, on_len), on_len > 1.0e-5);

  let delta_all = p_loc_b - best_q;
  let dist_all = sqrt(max(0.0, best_d2));
  let delta_len = length(delta_all);
  // Symmetric 10-micron coplanar boundary gate: never let +/-1e-16 f32 rounding on a coplanar
  // surface plane (dist_all <= 1e-5) flip is_inside between mirror faces (+Z vs -Z) or world offsets!
  let is_inside = (dist_all > 1.0e-5) && (dot(delta_all, best_n) < 0.0);
  let coplanar_in = (!is_inside) && (dist_all <= 1.0e-5) && has_front
    && (dot(n_ref_b, best_n) >= 0.25)
    && (front_d2 < 0.03 * 0.03)
    && (dot(p_loc_b - front_q, front_n) < -1.0e-5);
  if (!is_inside && !coplanar_in) {
    if (dist_all >= ghat) {
      return MeshSignedHit(false, false, best_q, best_n, dist_all);
    }
    let n_out = select(best_n, delta_all / max(1.0e-7, delta_len), (delta_len > 1.0e-5));
    // Universal front-face guard: reject back-face vertices on thin sheets/walls facing away from contact
    if (dot(n_ref_b, n_out) > 0.25) {
      return MeshSignedHit(false, false, best_q, n_out, dist_all);
    }
    return MeshSignedHit(true, false, best_q, n_out, dist_all);
  }
  // Inside solid volume (or coplanar cap boundary): if closest point crossed a thin wall's medial
  // axis onto an exit face (dot(n_ref_b, best_n) > 0.05), recover the true opposing local entry face
  // (up to 65 mm when separating bodies, 35 mm unconditionally when strongly inverted >= 0.25).
  let d_nb = dot(n_ref_b, best_n);
  if (has_opp && d_nb > 0.05) {
    let opp_is_sep = dot(c_rel_b, opp_n) > dot(c_rel_b, best_n);
    if ((opp_is_sep && opp_d2 < 0.065 * 0.065) || (d_nb >= 0.25 && opp_d2 < 0.035 * 0.035)) {
      let d_f = sqrt(max(0.0, opp_d2));
      return MeshSignedHit(true, true, opp_q, opp_n, -d_f);
    }
  }
  if (has_front && d_nb >= 0.25 && front_d2 < 0.035 * 0.035) {
    let d_f = sqrt(max(0.0, front_d2));
    return MeshSignedHit(true, true, front_q, front_n, -d_f);
  }
  let n_out = select(best_n, -delta_all / max(1.0e-7, delta_len), (delta_len > 1.0e-5));
  return MeshSignedHit(true, true, best_q, n_out, -dist_all);
}

@compute @workgroup_size(64)
fn mesh_ppf_vertex_mesh(@builtin(global_invocation_id) gid: vec3<u32>) {
  let vi = gid.x;
  if (vi >= arrayLength(&mesh_verts)) { return; }
  let v = mesh_verts[vi];
  let bi = u32(round(v.nrm_body.w));
  let si_a = u32(round(v.pos_sub.w));
  let scnt = u.counts.y;
  if (bi >= u.counts.x || si_a >= scnt) { return; }
  let ba = bodies[bi];
  if (ba.thermo.y < 0.05) { return; }
  let sd_a = mesh_subs[si_a];
  let rv_w = q_rot(ba.quat, v.pos_sub.xyz);
  let nv_w = q_rot(ba.quat, v.nrm_body.xyz);
  let ca_w = q_rot(ba.quat, sd_a.sphere_b.xyz);
  let ghat = u.env_p.w;
  let p_w = ba.pos_m.xyz + rv_w;
  if (!ss_dir_is_valid()) { return; }
  let compact_cell = ss_dir_lookup_cell(ss_dir_pos_to_cell_clamped(p_w));
  if (compact_cell == SS_DIR_INVALID_CELL) { return; }
  let cell_rng = ss_dir_cell_member_range(compact_cell);

  for (var mi = cell_rng.x; mi < cell_rng.y; mi = mi + 1u) {
    let si_b = ss_dir_member_at(mi);
    if (si_b >= scnt) { continue; }
    let sd_b = mesh_subs[si_b];
    let bj = sd_b.edge_meta.z;
    if (bj == bi || bj >= u.counts.x) { continue; }
    let bb = bodies[bj];
    if (bb.thermo.y < 0.05) { continue; }
    if ((ba.pos_m.w <= 0.0 || ba.info.w > 0.5) && (bb.pos_m.w <= 0.0 || bb.info.w > 0.5)) { continue; }
    // Subtract body centers FIRST for bit-exact translation invariance at arbitrary world coordinates!
    let d_pos = ba.pos_m.xyz - bb.pos_m.xyz;
    let p_rel = d_pos + rv_w;
    let c_b_rel = q_rot(bb.quat, sd_b.sphere_b.xyz);
    let r_lim = sd_b.sphere_b.w + ghat + 1.0e-3;
    let d_cb = p_rel - c_b_rel;
    if (dot(d_cb, d_cb) > r_lim * r_lim) { continue; }

    let p_loc_b = q_rot_inv(bb.quat, p_rel);
    let nv_loc_b = q_rot_inv(bb.quat, nv_w);
    let c_rel_b = q_rot_inv(bb.quat, d_pos + ca_w - c_b_rel);
    let hit = eval_point_vs_sub_mesh(p_loc_b, nv_loc_b, c_rel_b, sd_b.counts.z, sd_b.counts.w, ghat);
    if (hit.valid) {
      let n_w = q_rot(bb.quat, hit.n_out);
      let e_pair = 2.0 * sd_a.mat_props.x * sd_b.mat_props.x / max(1.0e-4, sd_a.mat_props.x + sd_b.mat_props.x);
      let mu_pair = sqrt(max(1.0e-4, sd_a.mat_props.y * sd_b.mat_props.y));
      let rest_pair = 0.5 * (sd_a.mat_props.z + sd_b.mat_props.z);
      let k_cond = 2.0 * sd_a.mat_props.w * sd_b.mat_props.w / max(1.0e-4, sd_a.mat_props.w + sd_b.mat_props.w);
      emit_c(f32(bi), f32(bj), e_pair, mu_pair, rest_pair, v.pos_sub.xyz, hit.q_surf, 0.0, n_w, k_cond);
    }
  }
}
`,edgeEdgeWgsl:`
${e}
${t}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> mesh_subs: array<MeshSubDesc>;
@group(0) @binding(3) var<storage, read> mesh_verts: array<MeshVert>;
@group(0) @binding(4) var<storage, read> mesh_edges: array<MeshEdge>;
@group(0) @binding(5) var<storage, read_write> contact_stream: ContactStream;
@group(0) @binding(6) var<storage, read> ss_dir: array<u32>;
${r}

fn emit_c(ba: f32, bb: f32, e_pair: f32, mu_pair: f32, restit: f32, ra_loc: vec3<f32>, rb_loc: vec3<f32>, kind: f32, n_ba: vec3<f32>, k_cond: f32) {
  let ci = atomicAdd(&contact_stream.count, 1u);
  if (ci >= u.counts.w) { return; }
  contact_stream.rows[ci] = ContactRow(
    vec4<f32>(ba, bb, e_pair, mu_pair),
    vec4<f32>(ra_loc, restit),
    vec4<f32>(rb_loc, kind),
    vec4<f32>(n_ba, k_cond)
  );
}

@compute @workgroup_size(64)
fn mesh_ppf_edge_edge(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ei_a = gid.x;
  if (ei_a >= arrayLength(&mesh_edges)) { return; }
  let ea = mesh_edges[ei_a];
  let bi = ea.idx.w;
  let si_a = ea.idx.z;
  let scnt = u.counts.y;
  if (bi >= u.counts.x || si_a >= scnt) { return; }
  let ba = bodies[bi];
  if (ba.thermo.y < 0.05) { return; }
  let sd_a = mesh_subs[si_a];
  let va0_b = mesh_verts[ea.idx.x].pos_sub.xyz;
  let va1_b = mesh_verts[ea.idx.y].pos_sub.xyz;
  let ra0_w = q_rot(ba.quat, va0_b);
  let ra1_w = q_rot(ba.quat, va1_b);
  let a_half = 0.5 * ea.n_edge.w;
  let da = ra1_w - ra0_w;
  let nea_w = q_rot(ba.quat, ea.n_edge.xyz);
  let ghat = u.env_p.w;
  let a_mid_w = ba.pos_m.xyz + 0.5 * (ra0_w + ra1_w);
  if (!ss_dir_is_valid()) { return; }
  let compact_cell = ss_dir_lookup_cell(ss_dir_pos_to_cell_clamped(a_mid_w));
  if (compact_cell == SS_DIR_INVALID_CELL) { return; }
  let cell_rng = ss_dir_cell_member_range(compact_cell);

  for (var mi = cell_rng.x; mi < cell_rng.y; mi = mi + 1u) {
    let si_b = ss_dir_member_at(mi);
    if (si_b >= scnt) { continue; }
    let sd_b = mesh_subs[si_b];
    let bj = sd_b.edge_meta.z;
    if (bj <= bi || bj >= u.counts.x) { continue; }
    let bb = bodies[bj];
    if (bb.thermo.y < 0.05) { continue; }
    if ((ba.pos_m.w <= 0.0 || ba.info.w > 0.5) && (bb.pos_m.w <= 0.0 || bb.info.w > 0.5)) { continue; }
    // Work in B-centered relative coordinates (d_pos = pos_a - pos_b) for bit-exact translation invariance!
    let d_pos = ba.pos_m.xyz - bb.pos_m.xyz;
    let a0 = d_pos + ra0_w;
    let a1 = d_pos + ra1_w;
    let a_mid = 0.5 * (a0 + a1);
    let c_b_rel = q_rot(bb.quat, sd_b.sphere_b.xyz);
    let r_lim = a_half + sd_b.sphere_b.w + ghat + 1.0e-3;
    let d_cb = a_mid - c_b_rel;
    if (dot(d_cb, d_cb) > r_lim * r_lim) { continue; }

    let e_pair = 2.0 * sd_a.mat_props.x * sd_b.mat_props.x / max(1.0e-4, sd_a.mat_props.x + sd_b.mat_props.x);
    let mu_pair = sqrt(max(1.0e-4, sd_a.mat_props.y * sd_b.mat_props.y));
    let rest_pair = 0.5 * (sd_a.mat_props.z + sd_b.mat_props.z);
    let k_cond = 2.0 * sd_a.mat_props.w * sd_b.mat_props.w / max(1.0e-4, sd_a.mat_props.w + sd_b.mat_props.w);

    let e_off_b = sd_b.edge_meta.x;
    let e_cnt_b = sd_b.edge_meta.y;
    for (var k = 0u; k < e_cnt_b; k = k + 1u) {
      let eb = mesh_edges[e_off_b + k];
      let vb0_b = mesh_verts[eb.idx.x].pos_sub.xyz;
      let vb1_b = mesh_verts[eb.idx.y].pos_sub.xyz;
      let b0 = q_rot(bb.quat, vb0_b);
      let b1 = q_rot(bb.quat, vb1_b);
      let b_mid = 0.5 * (b0 + b1);
      let r_ee = a_half + 0.5 * eb.n_edge.w + ghat + 1.0e-3;
      let d_mid = a_mid - b_mid;
      if (dot(d_mid, d_mid) > r_ee * r_ee) { continue; }

      let db = b1 - b0;
      let cr = cross(da, db);
      let cr2 = dot(cr, cr);
      let len_prod = max(1.0e-8, ea.n_edge.w * eb.n_edge.w);
      if (cr2 < 1.0e-6 * len_prod * len_prod) { continue; }

      let st = closest_pt_segments(a0, a1, b0, b1);
      if (st.x <= 0.02 || st.x >= 0.98 || st.y <= 0.02 || st.y >= 0.98) { continue; }
      let pa = mix(a0, a1, st.x);
      let pb = mix(b0, b1, st.y);
      let diff = pa - pb;
      let dist = length(diff);
      if (dist >= ghat || dist < 1.0e-6) { continue; }
      let n_ba = diff / dist;
      let neb_w = q_rot(bb.quat, eb.n_edge.xyz);
      if (dot(n_ba, neb_w) <= 0.05 || dot(-n_ba, nea_w) <= 0.05) { continue; }

      let ra_loc = mix(va0_b, va1_b, st.x);
      let rb_loc = mix(vb0_b, vb1_b, st.y);
      emit_c(f32(bi), f32(bj), e_pair, mu_pair, rest_pair, ra_loc, rb_loc, 0.0, n_ba, k_cond);
    }
  }
}
`,edgeTriWgsl:`
${e}
${t}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> mesh_subs: array<MeshSubDesc>;
@group(0) @binding(3) var<storage, read> mesh_verts: array<MeshVert>;
@group(0) @binding(4) var<storage, read> mesh_tris: array<MeshTri>;
@group(0) @binding(5) var<storage, read> mesh_edges: array<MeshEdge>;
@group(0) @binding(6) var<storage, read_write> contact_stream: ContactStream;
@group(0) @binding(7) var<storage, read> ss_dir: array<u32>;
${r}

fn emit_c(ba: f32, bb: f32, e_pair: f32, mu_pair: f32, restit: f32, ra_loc: vec3<f32>, rb_loc: vec3<f32>, kind: f32, n_ba: vec3<f32>, k_cond: f32) {
  let ci = atomicAdd(&contact_stream.count, 1u);
  if (ci >= u.counts.w) { return; }
  contact_stream.rows[ci] = ContactRow(
    vec4<f32>(ba, bb, e_pair, mu_pair),
    vec4<f32>(ra_loc, restit),
    vec4<f32>(rb_loc, kind),
    vec4<f32>(n_ba, k_cond)
  );
}

fn better_anti_normal(n_new: vec3<f32>, n_old: vec3<f32>, n_ref_b: vec3<f32>, c_rel_b: vec3<f32>) -> bool {
  let d_new = dot(n_ref_b, n_new);
  let d_old = dot(n_ref_b, n_old);
  if (abs(d_new - d_old) > 0.05) {
    return d_new < d_old;
  }
  return dot(c_rel_b, n_new) > dot(c_rel_b, n_old);
}

fn eval_pierce_pt_vs_sub(p_loc_b: vec3<f32>, n_ref_b: vec3<f32>, c_rel_b: vec3<f32>, t_off: u32, t_cnt: u32) -> MeshSignedHit {
  var best_d2 = 1.0e20;
  var best_q_sum = vec3<f32>(0.0);
  var best_n_sum = vec3<f32>(0.0, 1.0, 0.0);
  var best_n_first = vec3<f32>(0.0, 1.0, 0.0);
  var best_cnt = 0u;
  var front_d2 = 1.0e20;
  var front_q_sum = vec3<f32>(0.0);
  var front_n_sum = vec3<f32>(0.0, 1.0, 0.0);
  var front_n_first = vec3<f32>(0.0, 1.0, 0.0);
  var front_cnt = 0u;
  var opp_d2 = 1.0e20;
  var opp_q_sum = vec3<f32>(0.0);
  var opp_n_sum = vec3<f32>(0.0, 1.0, 0.0);
  var opp_n_first = vec3<f32>(0.0, 1.0, 0.0);
  var opp_cnt = 0u;

  for (var ti = 0u; ti < t_cnt; ti = ti + 1u) {
    let tr = mesh_tris[t_off + ti];
    let v0 = mesh_verts[tr.idx.x];
    let v1 = mesh_verts[tr.idx.y];
    let v2 = mesh_verts[tr.idx.z];
    let tc = closest_pt_triangle(
      p_loc_b,
      v0.pos_sub.xyz, v1.pos_sub.xyz, v2.pos_sub.xyz,
      tr.n_face.xyz, tr.n_e01.xyz, tr.n_e12.xyz, tr.n_e20.xyz,
      v0.nrm_body.xyz, v1.nrm_body.xyz, v2.nrm_body.xyz
    );
    let b_eps = max(1.0e-9, best_d2 * 1.0e-4);
    if (tc.dist2 < best_d2 - b_eps) {
      best_d2 = tc.dist2;
      best_q_sum = tc.q;
      best_n_sum = tc.n_pseudo;
      best_n_first = tc.n_pseudo;
      best_cnt = 1u;
    } else if (abs(tc.dist2 - best_d2) <= b_eps) {
      if (dot(tc.n_pseudo, best_n_first) > -0.5) {
        best_q_sum = best_q_sum + tc.q;
        best_n_sum = best_n_sum + tc.n_pseudo;
        best_cnt = best_cnt + 1u;
        best_d2 = min(best_d2, tc.dist2);
      } else if (better_anti_normal(tc.n_pseudo, best_n_first, n_ref_b, c_rel_b)) {
        best_d2 = tc.dist2;
        best_q_sum = tc.q;
        best_n_sum = tc.n_pseudo;
        best_n_first = tc.n_pseudo;
        best_cnt = 1u;
      }
    }
    let dnf = dot(n_ref_b, tr.n_face.xyz);
    if (dnf < -0.25) {
      let f_eps = max(1.0e-9, front_d2 * 1.0e-4);
      if (tc.dist2 < front_d2 - f_eps) {
        front_d2 = tc.dist2;
        front_q_sum = tc.q;
        front_n_sum = tr.n_face.xyz;
        front_n_first = tr.n_face.xyz;
        front_cnt = 1u;
      } else if (abs(tc.dist2 - front_d2) <= f_eps) {
        if (dot(tr.n_face.xyz, front_n_first) > -0.5) {
          front_q_sum = front_q_sum + tc.q;
          front_n_sum = front_n_sum + tr.n_face.xyz;
          front_cnt = front_cnt + 1u;
          front_d2 = min(front_d2, tc.dist2);
        } else if (better_anti_normal(tr.n_face.xyz, front_n_first, n_ref_b, c_rel_b)) {
          front_d2 = tc.dist2;
          front_q_sum = tc.q;
          front_n_sum = tr.n_face.xyz;
          front_n_first = tr.n_face.xyz;
          front_cnt = 1u;
        }
      }
    }
    if (dnf < -0.05) {
      let o_eps = max(1.0e-9, opp_d2 * 1.0e-4);
      if (tc.dist2 < opp_d2 - o_eps) {
        opp_d2 = tc.dist2;
        opp_q_sum = tc.q;
        opp_n_sum = tr.n_face.xyz;
        opp_n_first = tr.n_face.xyz;
        opp_cnt = 1u;
      } else if (abs(tc.dist2 - opp_d2) <= o_eps) {
        if (dot(tr.n_face.xyz, opp_n_first) > -0.5) {
          opp_q_sum = opp_q_sum + tc.q;
          opp_n_sum = opp_n_sum + tr.n_face.xyz;
          opp_cnt = opp_cnt + 1u;
          opp_d2 = min(opp_d2, tc.dist2);
        } else if (better_anti_normal(tr.n_face.xyz, opp_n_first, n_ref_b, c_rel_b)) {
          opp_d2 = tc.dist2;
          opp_q_sum = tc.q;
          opp_n_sum = tr.n_face.xyz;
          opp_n_first = tr.n_face.xyz;
          opp_cnt = 1u;
        }
      }
    }
  }
  let best_q = best_q_sum / max(1.0, f32(best_cnt));
  let bn_len = length(best_n_sum);
  let best_n = select(best_n_first, best_n_sum / max(1.0e-7, bn_len), bn_len > 1.0e-5);
  let has_front = front_cnt > 0u;
  let front_q = front_q_sum / max(1.0, f32(front_cnt));
  let fn_len = length(front_n_sum);
  let front_n = select(front_n_first, front_n_sum / max(1.0e-7, fn_len), fn_len > 1.0e-5);
  let has_opp = opp_cnt > 0u;
  let opp_q = opp_q_sum / max(1.0, f32(opp_cnt));
  let on_len = length(opp_n_sum);
  let opp_n = select(opp_n_first, opp_n_sum / max(1.0e-7, on_len), on_len > 1.0e-5);

  let delta_all = p_loc_b - best_q;
  let dist_all = sqrt(max(0.0, best_d2));
  let delta_len = length(delta_all);
  // Symmetric 10-micron coplanar boundary gate: matches eval_point_vs_sub_mesh so equal-thickness
  // meshing gears & flush sleeves never flip is_inside on +/-1e-16 plane rounding or +/-1e-7 offsets!
  let is_inside = (dist_all > 1.0e-5) && (dot(delta_all, best_n) < 0.0);
  let coplanar_in = (!is_inside) && (dist_all <= 1.0e-5) && has_opp
    && (dot(n_ref_b, best_n) >= 0.25)
    && (opp_d2 < 0.03 * 0.03)
    && (dot(p_loc_b - opp_q, opp_n) < -1.0e-5);
  if (!is_inside && !coplanar_in) {
    let n_out = select(best_n, delta_all / max(1.0e-7, delta_len), (delta_len > 1.0e-5));
    return MeshSignedHit(dist_all < u.env_p.w && dot(n_ref_b, n_out) <= 0.25, false, best_q, n_out, dist_all);
  }
  let d_nb = dot(n_ref_b, best_n);
  // Thin-wall exit-face recovery: when closest face is an inverted exit wall (d_nb > 0.05),
  // recover the local opposing entry face (65 mm when separating, 35 mm unconditionally when >= 0.25).
  if (has_opp && d_nb > 0.05) {
    let opp_is_sep = dot(c_rel_b, opp_n) > dot(c_rel_b, best_n);
    if ((opp_is_sep && opp_d2 < 0.065 * 0.065) || (d_nb >= 0.25 && opp_d2 < 0.035 * 0.035)) {
      let d_f = sqrt(max(0.0, opp_d2));
      return MeshSignedHit(true, true, opp_q, opp_n, -d_f);
    }
  }
  // Prefer local strongly-opposing entry face (dot < -0.25 within 25 mm) when closest face is orthogonal
  // (prevents grazing mouth-rim end-cap axial ejection on sleeves & side-grazing pipes!).
  if (has_front && d_nb > -0.20 && front_d2 < 0.025 * 0.025) {
    let d_f = sqrt(max(0.0, front_d2));
    return MeshSignedHit(true, true, front_q, front_n, -d_f);
  }
  let n_out = select(best_n, -delta_all / max(1.0e-7, delta_len), (delta_len > 1.0e-5));
  return MeshSignedHit(true, true, best_q, n_out, -dist_all);
}

@compute @workgroup_size(64)
fn mesh_ppf_edge_tri_pierce(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ei_a = gid.x;
  if (ei_a >= arrayLength(&mesh_edges)) { return; }
  let ea = mesh_edges[ei_a];
  let bi = ea.idx.w;
  let si_a = ea.idx.z;
  let scnt = u.counts.y;
  if (bi >= u.counts.x || si_a >= scnt) { return; }
  let ba = bodies[bi];
  if (ba.thermo.y < 0.05) { return; }
  let sd_a = mesh_subs[si_a];
  let va0_b = mesh_verts[ea.idx.x].pos_sub.xyz;
  let va1_b = mesh_verts[ea.idx.y].pos_sub.xyz;
  let ra0_w = q_rot(ba.quat, va0_b);
  let ra1_w = q_rot(ba.quat, va1_b);
  let a_half = 0.5 * ea.n_edge.w;
  let nea_w = q_rot(ba.quat, ea.n_edge.xyz);
  let ca_w = q_rot(ba.quat, sd_a.sphere_b.xyz);
  let a_mid_w = ba.pos_m.xyz + 0.5 * (ra0_w + ra1_w);
  if (!ss_dir_is_valid()) { return; }
  let compact_cell = ss_dir_lookup_cell(ss_dir_pos_to_cell_clamped(a_mid_w));
  if (compact_cell == SS_DIR_INVALID_CELL) { return; }
  let cell_rng = ss_dir_cell_member_range(compact_cell);

  for (var mi = cell_rng.x; mi < cell_rng.y; mi = mi + 1u) {
    let si_b = ss_dir_member_at(mi);
    if (si_b >= scnt) { continue; }
    let sd_b = mesh_subs[si_b];
    let bj = sd_b.edge_meta.z;
    if (bj == bi || bj >= u.counts.x) { continue; }
    let bb = bodies[bj];
    if (bb.thermo.y < 0.05) { continue; }
    if ((ba.pos_m.w <= 0.0 || ba.info.w > 0.5) && (bb.pos_m.w <= 0.0 || bb.info.w > 0.5)) { continue; }
    let d_pos = ba.pos_m.xyz - bb.pos_m.xyz;
    let a0_rel = d_pos + ra0_w;
    let a1_rel = d_pos + ra1_w;
    let a_mid_rel = 0.5 * (a0_rel + a1_rel);
    let c_b_rel = q_rot(bb.quat, sd_b.sphere_b.xyz);
    let r_lim = a_half + sd_b.sphere_b.w + 1.0e-3;
    let d_cb = a_mid_rel - c_b_rel;
    if (dot(d_cb, d_cb) > r_lim * r_lim) { continue; }

    let p0 = q_rot_inv(bb.quat, a0_rel);
    let p1 = q_rot_inv(bb.quat, a1_rel);
    let seg_d = p1 - p0;
    let t_off = sd_b.counts.z;
    let t_cnt = sd_b.counts.w;

    // Collect up to 4 distinct sorted crossings (deduplicates shared quad diagonals AND resolves
    // both solid walls of hollow/concave genus-1 meshes like Tubes, Tori & Gears).
    // Uses exact Baerentzen-Aanaes is_inside verification on candidate interval midpoints so
    // results are 100% invariant to edge reversal (p0 <-> p1) and triangle ordering at sharp rims!
    var hits = vec4<f32>(2.0, 2.0, 2.0, 2.0);
    var hit_cnt = 0u;
    for (var ti = 0u; ti < t_cnt; ti = ti + 1u) {
      let tr = mesh_tris[t_off + ti];
      let v0 = mesh_verts[tr.idx.x].pos_sub.xyz;
      let v1 = mesh_verts[tr.idx.y].pos_sub.xyz;
      let v2 = mesh_verts[tr.idx.z].pos_sub.xyz;
      let tc = seg_tri_cross(p0, seg_d, v0, v1, v2);
      if (tc > 0.0) {
        var dup = false;
        if (hit_cnt >= 1u && abs(tc - hits.x) < 2.0e-3) { dup = true; }
        if (hit_cnt >= 2u && abs(tc - hits.y) < 2.0e-3) { dup = true; }
        if (hit_cnt >= 3u && abs(tc - hits.z) < 2.0e-3) { dup = true; }
        if (hit_cnt >= 4u && abs(tc - hits.w) < 2.0e-3) { dup = true; }
        if (!dup) {
          if (tc < hits.x) {
            hits.w = hits.z; hits.z = hits.y; hits.y = hits.x; hits.x = tc;
            hit_cnt = min(hit_cnt + 1u, 4u);
          } else if (tc < hits.y) {
            hits.w = hits.z; hits.z = hits.y; hits.y = tc;
            hit_cnt = min(hit_cnt + 1u, 4u);
          } else if (tc < hits.z) {
            hits.w = hits.z; hits.z = tc;
            hit_cnt = min(hit_cnt + 1u, 4u);
          } else if (tc < hits.w) {
            hits.w = tc;
            hit_cnt = min(hit_cnt + 1u, 4u);
          }
        }
      }
    }
    if (hit_cnt == 0u) { continue; }

    let nea_loc_b = q_rot_inv(bb.quat, nea_w);
    let c_rel_b = q_rot_inv(bb.quat, d_pos + ca_w - c_b_rel);
    let e_pair = 2.0 * sd_a.mat_props.x * sd_b.mat_props.x / max(1.0e-4, sd_a.mat_props.x + sd_b.mat_props.x);
    let mu_pair = sqrt(max(1.0e-4, sd_a.mat_props.y * sd_b.mat_props.y));
    let rest_pair = 0.5 * (sd_a.mat_props.z + sd_b.mat_props.z);
    let k_cond = 2.0 * sd_a.mat_props.w * sd_b.mat_props.w / max(1.0e-4, sd_a.mat_props.w + sd_b.mat_props.w);

    // Evaluate each candidate interval midpoint between consecutive crossings; emit strictly those
    // verified inside B's solid volume (symmetric under p0 <-> p1 and handles hollow bores!).
    var seg_u0 = 0.0;
    for (var seg_i = 0u; seg_i <= hit_cnt; seg_i = seg_i + 1u) {
      var seg_u1 = 1.0;
      if (seg_i == 0u) { seg_u1 = hits.x; }
      else if (seg_i == 1u) { seg_u1 = select(1.0, hits.y, hit_cnt >= 2u); }
      else if (seg_i == 2u) { seg_u1 = select(1.0, hits.z, hit_cnt >= 3u); }
      else if (seg_i == 3u) { seg_u1 = select(1.0, hits.w, hit_cnt >= 4u); }
      if (seg_u1 - seg_u0 > 2.0e-3) {
        let u_mid = 0.5 * (seg_u0 + seg_u1);
        let hit = eval_pierce_pt_vs_sub(mix(p0, p1, u_mid), nea_loc_b, c_rel_b, t_off, t_cnt);
        if (hit.valid && hit.is_inside) {
          emit_c(f32(bi), f32(bj), e_pair, mu_pair, rest_pair, mix(va0_b, va1_b, u_mid), hit.q_surf, 0.0, q_rot(bb.quat, hit.n_out), k_cond);
        }
      }
      seg_u0 = seg_u1;
    }
  }
}
`,prepIndirectWgsl:`
${e}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> contact_stream_words: array<u32>;
@group(0) @binding(2) var<storage, read_write> indirect_args: array<u32>;

@compute @workgroup_size(64)
fn ppf_prepare_indirect(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x == 0u) {
    let total = min(u.counts.w, contact_stream_words[0u]);
    indirect_args[0u] = (total + 63u) / 64u;
    indirect_args[1u] = 1u;
    indirect_args[2u] = 1u;
  }
}
`,contactHeatWgsl:`
${e}
${t}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> contact_stream: ContactStreamRead;
@group(0) @binding(3) var<storage, read_write> wrenches: array<atomic<u32>>;

@compute @workgroup_size(64)
fn ppf_contact_heat(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ci = gid.x;
  let total = min(u.counts.w, contact_stream.count);
  if (ci >= total) { return; }
  let row = contact_stream.rows[ci];
  let ba_i = i32(round(row.cinfo.x));
  let bb_i = i32(round(row.cinfo.y));
  let k_cond = row.n_ref.w;
  if (ba_i < 0 || bb_i < 0 || k_cond <= 0.05) { return; }
  if (u32(ba_i) >= u.counts.x || u32(bb_i) >= u.counts.x) { return; }
  let ba = bodies[u32(ba_i)];
  let bb = bodies[u32(bb_i)];
  let q_c = clamp(k_cond * 0.004 * (bb.thermo.x - ba.thermo.x), -2.0e4, 2.0e4);
  atomic_add_f32(&wrenches[u32(ba_i) * 8u + 7u], q_c);
  atomic_add_f32(&wrenches[u32(bb_i) * 8u + 7u], -q_c);
}
`}}var Yt=`ulg.unified.workshop-multiphysics-gpu.v1`,Xt=`workshop-emergent-multiphysics@1`,Zt=16384,Qt=8,$t=112,en=128;Object.freeze({id:`workshop-emergent-multiphysics`,lawNodeId:`law:workshop-emergent-multiphysics`,orderConstraint:`root:workshop-step`,adapterMode:d.COUPLED_CONTINUUM_SOLID,spatialAuthority:u.CANONICAL_SS_EPOCH,reads:Object.freeze([`workshop-bodies`,`workshop-sub-prims`,`workshop-material-lut`,`canonical-ss-epoch`]),writes:Object.freeze([`workshop-bodies`,`workshop-sub-prims`,`canonical-ss-epoch`]),accumulates:Object.freeze([`ppf-contact-manifolds`,`body-em-fsi-wrenches`,`mpm-continuum`,`gate2-chemistry`,`workshop-telemetry`]),pairedVolumeState:Object.freeze({v0Lane:`workshop-sub-prims.scale_inner`,jLane:`workshop-bodies.thermo.y`}),conservedQuantities:Object.freeze([`linear-momentum`,`angular-momentum`,`charge-continuity`,`mass`,`energy`]),validityDomain:Object.freeze({maxBodies:96,maxSubPrims:384,maxContacts:Zt}),fallbackPolicy:r.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.01,20]),fundamentalLaws:Object.freeze([`ando-2024-cubic-barrier-unified-triangle-mesh-ppf`,`baerentzen-aanaes-closed-mesh-signed-distance`,`quasistatic-maxwell-double-single-pcg-kelvin-lorentz`,`two-group-implicit-neutron-diffusion-doppler`,`compressible-multiphase-fvm-iapws97-exact-cfl-fsi`,`gate2-reaction-candidates-nist-arrhenius-stoichiometry`,`mls-mpm-j2-plasticity-pugh-fracture-stefan-melting`,`eshkol-chebyshev-bosch-hale-dt-fusion`])});var tn=`
${we}

struct WorkshopBody {
  pos_m: vec4<f32>,        // xyz = COM (m), w = mass (kg; <=0 static or melted-transferred)
  quat: vec4<f32>,         // principal -> world unit quaternion
  lin_mom_drag: vec4<f32>, // xyz = linear momentum P (kg*m/s), w = linear drag
  ang_mom_drag: vec4<f32>, // xyz = angular momentum L (kg*m^2/s), w = angular drag
  inertia_r: vec4<f32>,    // xyz = principal moments I1,I2,I3, w = bound radius
  info: vec4<f32>,         // x = subOff, y = subCnt, z = primaryMatIdx, w = flags (bit0=static)
  thermo: vec4<f32>,       // x = avgTempK, y = intactFrac (0 once transferred to MPM liquid), z = initMass, w = reserved
  diag: vec4<f32>,         // x = emTorqueMag, y = fsiForceMag, z = powerW, w = contactCount
};

struct WorkshopSubPrim {
  lpos_shape: vec4<f32>,   // xyz = local pos in body frame, w = shapeId (0..7)
  lquat: vec4<f32>,        // local quat in body frame
  scale_inner: vec4<f32>,  // xyz = half-extents (m), w = innerRadiusRatio
  sub_meta: vec4<f32>,     // x = bodyIdx, y = matIdx, z = teeth, w = cavityFillId (0..3)
  mag_curr: vec4<f32>,     // xyz = remanent magnetization local (T), w = coilCurrentA
  state: vec4<f32>,        // x = tempK, y = initBodyAvgTempK, z = reserved, w = liveJMag
};

struct WorkshopSimUniforms {
  counts: vec4<u32>,       // x = body_count, y = sub_count, z = mat_count, w = max_contacts
  grid_dims: vec4<u32>,    // x = nx, y = ny, z = nz, w = cell_count
  domain_min: vec4<f32>,   // xyz = domain_min (m), w = dt_sub (s)
  spacing_g: vec4<f32>,    // xyz = dx, dy, dz (m), w = gravity_y (m/s^2)
  domain_max: vec4<f32>,   // xyz = domain_max (m), w = sim_time (s)
  env_p: vec4<f32>,        // x = p_amb (Pa), y = t_amb (K), z = floor_mu_scale, w = ghat (m)
  flags: vec4<f32>,        // x = iter_flag (0 first iter, 1 subsequent), y = reserved, z = eos_mode, w = substeps_per_frame
  interact0: vec4<f32>,    // xyz = target world pos (m), w = mode (0=off, 1=grab/pull, 2=heat_torch, 3=cryo_jet)
  interact1: vec4<f32>,    // x = target_body_idx (-1 none), y = grab_stiffness_or_power, z = radius_m, w = eshkol_on (1/0)
};

const WS_PI: f32 = 3.14159265359;
const WS_SIGMA_SB: f32 = 5.670374419e-8;

fn atomic_add_f32(dst: ptr<storage, atomic<u32>, read_write>, delta: f32) {
  if (abs(delta) <= 1.0e-20 || !(delta == delta)) { return; }
  var old_bits = atomicLoad(dst);
  for (var tries = 0u; tries < 1024u; tries = tries + 1u) {
    let old_val = bitcast<f32>(old_bits);
    let next_val = clamp(old_val + delta, -1.0e14, 1.0e14);
    let res = atomicCompareExchangeWeak(dst, old_bits, bitcast<u32>(next_val));
    if (res.exchanged) { break; }
    old_bits = res.old_value;
  }
}

fn atomic_load_f32(dst: ptr<storage, atomic<u32>, read_write>) -> f32 {
  return bitcast<f32>(atomicLoad(dst));
}

fn q_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {
  return vec4<f32>(
    a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz),
    a.w * b.w - dot(a.xyz, b.xyz)
  );
}

fn q_conj(q: vec4<f32>) -> vec4<f32> {
  return vec4<f32>(-q.xyz, q.w);
}

fn q_norm(q: vec4<f32>) -> vec4<f32> {
  let l = length(q);
  return select(vec4<f32>(0.0, 0.0, 0.0, 1.0), q / l, l > 1.0e-7);
}

fn q_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

fn q_rot_inv(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  return q_rot(vec4<f32>(-q.xyz, q.w), v);
}

fn safe_norm3(v: vec3<f32>, fb: vec3<f32>) -> vec3<f32> {
  let l = length(v);
  return select(fb, v / l, l > 1.0e-6);
}

fn apply_inv_I_world(q: vec4<f32>, inv_I: vec3<f32>, v_w: vec3<f32>) -> vec3<f32> {
  return q_rot(q, q_rot_inv(q, v_w) * inv_I);
}
`,nn=`
${tn}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read_write> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> mats: array<WorkshopMatRow>;
@group(0) @binding(3) var<storage, read_write> prev_bodies: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> wrenches: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read_write> contact_stream_words: array<atomic<u32>>;

@compute @workgroup_size(64)
fn predict_bodies_se3(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi == 0u) { atomicStore(&contact_stream_words[0u], 0u); }
  if (bi >= u.counts.x) { return; }
  var b = bodies[bi];
  prev_bodies[bi * 4u + 0u] = vec4<f32>(b.pos_m.xyz, 1.0);
  prev_bodies[bi * 4u + 1u] = b.quat;

  let woff = bi * 8u;
  let q_contact_w = atomic_load_f32(&wrenches[woff + 7u]);
  atomicStore(&wrenches[woff + 7u], 0u);

  // Already melted & transferred to flowing MLS-MPM liquid continuum: stay inert in rigid pass!
  if (b.thermo.y < 0.05) {
    b.diag.w = 0.0;
    prev_bodies[bi * 4u + 2u] = vec4<f32>(0.0);
    prev_bodies[bi * 4u + 3u] = vec4<f32>(0.0);
    bodies[bi] = b;
    return;
  }

  let f_ext = vec3<f32>(
    atomic_load_f32(&wrenches[woff + 0u]),
    atomic_load_f32(&wrenches[woff + 1u]),
    atomic_load_f32(&wrenches[woff + 2u])
  );
  let tau_ext = vec3<f32>(
    atomic_load_f32(&wrenches[woff + 3u]),
    atomic_load_f32(&wrenches[woff + 4u]),
    atomic_load_f32(&wrenches[woff + 5u])
  );
  let q_field_w = atomic_load_f32(&wrenches[woff + 6u]);
  let q_heat_w = q_field_w + q_contact_w;

  let dt = max(1.0e-5, u.domain_min.w);
  let mid = min(u.counts.z - 1u, u32(round(b.info.z)));
  let mrow = mats[mid];

  // 1st-Law Thermal Balance with Stefan apparent heat capacity over [T_melt - dT_mush, T_melt)
  // so the full latent heat of fusion dh_fus is absorbed BEFORE reaching T_melt and handing off
  // to mpm_spawn_melted_rigid in unifiedMlsMpmContinuumGpu.js!
  var t_k = b.thermo.x;
  let area_est = max(0.02, 4.0 * WS_PI * b.inertia_r.w * b.inertia_r.w * 0.35);
  let dh_fus = max(1.0e4, mrow.phase.x);
  let t_melt = max(250.0, mrow.thermo.x);
  let dT_mush = max(20.0, 0.06 * t_melt);
  let in_fusion_band = (t_k >= t_melt - dT_mush) && (t_k < t_melt);
  let cp_eff = max(120.0, mrow.thermo.z) + select(0.0, dh_fus / dT_mush, in_fusion_band);
  let cap_j_k = max(50.0, b.thermo.z * cp_eff);

  var q_inter = 0.0;
  let imode = u32(round(u.interact0.w));
  let target_bi = i32(round(u.interact1.x));
  if ((imode == 2u || imode == 3u) && (target_bi == i32(bi) || length(b.pos_m.xyz - u.interact0.xyz) < max(0.25, u.interact1.z))) {
    q_inter = select(-u.interact1.y, u.interact1.y, imode == 2u);
  }
  let p_atm_ratio = clamp(u.env_p.x / 101325.0, 0.0, 10.0);
  let cryoshield = select(1.0, 0.002, t_k < 50.0);
  let q_conv = (8.0 * p_atm_ratio * area_est * cryoshield) * (t_k - u.env_p.y);
  let t4 = t_k * t_k * t_k * t_k;
  let ta4 = u.env_p.y * u.env_p.y * u.env_p.y * u.env_p.y;
  let q_rad = 0.65 * WS_SIGMA_SB * area_est * cryoshield * (t4 - ta4);
  t_k = clamp(t_k + ((q_heat_w + q_inter - q_conv - q_rad) / cap_j_k) * dt, 1.8, 12000.0);
  b.thermo.x = t_k;
  b.thermo.w = 0.0;
  b.diag.x = length(tau_ext);
  b.diag.y = length(f_ext);
  b.diag.z = q_heat_w;
  b.diag.w = 0.0;

  if (b.pos_m.w <= 0.0 || b.info.w > 0.5) {
    if (imode == 1u && target_bi == i32(bi)) {
      let dp = clamp(u.interact0.xyz - b.pos_m.xyz, vec3<f32>(-0.25), vec3<f32>(0.25));
      b.pos_m = vec4<f32>(b.pos_m.xyz + dp * clamp(dt * 12.0, 0.0, 0.5), b.pos_m.w);
      b.pos_m.y = max(0.05, b.pos_m.y);
    }
    prev_bodies[bi * 4u + 2u] = vec4<f32>(0.0);
    prev_bodies[bi * 4u + 3u] = vec4<f32>(0.0);
    bodies[bi] = b;
    return;
  }

  let m = b.pos_m.w;
  var f_tot = f_ext + vec3<f32>(0.0, m * u.spacing_g.w, 0.0);
  var tau_tot = tau_ext;

  if (imode == 1u && target_bi == i32(bi)) {
    let v_cur = b.lin_mom_drag.xyz / m;
    let k_grab = max(20.0, u.interact1.y) * m;
    let c_grab = 2.0 * sqrt(k_grab * m);
    f_tot = f_tot + (u.interact0.xyz - b.pos_m.xyz) * k_grab - v_cur * c_grab;
  }

  let lin_damp = exp(-b.lin_mom_drag.w * dt);
  let ang_damp = exp(-b.ang_mom_drag.w * dt);
  var P = (b.lin_mom_drag.xyz + f_tot * dt) * lin_damp;
  var L = (b.ang_mom_drag.xyz + tau_tot * dt) * ang_damp;

  var v = P / m;
  let v_spd = length(v);
  if (v_spd > 28.0) { v = v * (28.0 / v_spd); P = v * m; }

  let inv_I = vec3<f32>(1.0) / max(b.inertia_r.xyz, vec3<f32>(1.0e-5));
  var w = apply_inv_I_world(b.quat, inv_I, L);
  let w_spd = length(w);
  if (w_spd > 45.0) {
    w = w * (45.0 / w_spd);
    L = q_rot(b.quat, q_rot_inv(b.quat, w) * max(b.inertia_r.xyz, vec3<f32>(1.0e-5)));
  }

  let pos_new = b.pos_m.xyz + v * dt;
  let dq = 0.5 * q_mul(vec4<f32>(w, 0.0), b.quat) * dt;
  let q_new = q_norm(b.quat + dq);

  b.pos_m = vec4<f32>(pos_new, m);
  b.quat = q_new;
  b.lin_mom_drag = vec4<f32>(P, b.lin_mom_drag.w);
  b.ang_mom_drag = vec4<f32>(L, b.ang_mom_drag.w);
  prev_bodies[bi * 4u + 2u] = vec4<f32>(v, 0.0);
  prev_bodies[bi * 4u + 3u] = vec4<f32>(w, 0.0);
  bodies[bi] = b;
}
`,rn=`
${tn}
${E}

struct ContactRow {
  cinfo: vec4<f32>,
  ra_rest: vec4<f32>,
  rb_kind: vec4<f32>,
  n_ref: vec4<f32>,
};

struct ContactStreamRead {
  count: u32,
  pad0: u32,
  pad1: u32,
  pad2: u32,
  rows: array<ContactRow>,
};

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read_write> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> prev_bodies: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> contact_stream: ContactStreamRead;
@group(0) @binding(4) var<storage, read_write> gram_accum: array<atomic<i32>>;

const GRAM_DP_SCALE: f32 = 1.0e5;
const GRAM_DW_SCALE: f32 = 6.0e4;
const GRAM_M_SCALE: f32  = 3.2768e4;
const GRAM_DV_SCALE: f32 = 5.0e3;

fn gram_add(dst: ptr<storage, atomic<i32>, read_write>, val: f32, scale: f32, lim: f32) {
  if (!(val == val)) { return; }
  let q = i32(round(clamp(val, -lim, lim) * scale));
  if (q != 0i) { atomicAdd(dst, q); }
}

fn gram_load(dst: ptr<storage, atomic<i32>, read_write>, inv_scale: f32) -> f32 {
  return f32(atomicLoad(dst)) * inv_scale;
}

fn ppf_barrier_step(g: f32, ghat: f32, e_pair: f32) -> f32 {
  if (!(g < ghat)) { return 0.0; }
  let g_safe = max(1.0e-4, ghat);
  let alpha = clamp(e_pair, 0.35, 2.5) * 0.0028;
  let gn_min = 0.064;
  let c_sat = 20.0;
  let phi_zero = alpha * 2.0 / (gn_min * gn_min);
  let zero_cush = g_safe * (phi_zero / (1.0 + c_sat * phi_zero));
  if (g > 0.0) {
    let gn = g / g_safe;
    let gn_c = max(gn, gn_min);
    // Consumes canonical shared Ando (2024) C^2 cubic-barrier weight from ppfCoreWgsl.js
    let grad_pos = 2.0 * g_safe * ppf_cubic_barrier_weight(g, g_safe);
    let phi = alpha * (grad_pos / g_safe) / (gn_c * gn_c);
    return g_safe * (phi / (1.0 + c_sat * phi));
  }
  return (-g) + zero_cush;
}

fn solve_spd3(m00: f32, m11: f32, m22: f32, m01: f32, m02: f32, m12: f32, b: vec3<f32>) -> vec3<f32> {
  // Consumes canonical SO(3)-invariant 3x3 symmetric Contact Gram Jacobi solver from ppfCoreWgsl.js
  return ppf_solve_sym3_gram_jacobi(b, 1.0 + m00, 1.0 + m11, 1.0 + m22, m01, m02, m12, 1.0);
}

@compute @workgroup_size(64)
fn ppf_clear_substep_rest(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  let off = bi * 28u;
  for (var k = 13u; k < 17u; k = k + 1u) {
    atomicStore(&gram_accum[off + k], 0i);
  }
}

@compute @workgroup_size(64)
fn ppf_clear_gram(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  let off = bi * 28u;
  for (var k = 0u; k < 13u; k = k + 1u) {
    atomicStore(&gram_accum[off + k], 0i);
  }
  for (var k = 17u; k < 23u; k = k + 1u) {
    atomicStore(&gram_accum[off + k], 0i);
  }
}

@compute @workgroup_size(64)
fn ppf_accumulate_contacts(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ci = gid.x;
  let total = min(u.counts.w, contact_stream.count);
  if (ci >= total) { return; }
  let row = contact_stream.rows[ci];
  let ba_i = i32(round(row.cinfo.x));
  let bb_i = i32(round(row.cinfo.y));
  if (ba_i < 0 || u32(ba_i) >= u.counts.x) { return; }

  let ba = bodies[u32(ba_i)];
  if (ba.thermo.y < 0.05) { return; }
  let ra_w = q_rot(ba.quat, row.ra_rest.xyz);
  let inv_ma = select(0.0, 1.0 / ba.pos_m.w, ba.pos_m.w > 0.0);
  let inv_Ia = select(vec3<f32>(0.0), vec3<f32>(1.0) / max(ba.inertia_r.xyz, vec3<f32>(1.0e-5)), ba.pos_m.w > 0.0);

  var rb_w = vec3<f32>(0.0);
  var inv_mb = 0.0;
  var inv_Ib = vec3<f32>(0.0);
  var qb = vec4<f32>(0.0, 0.0, 0.0, 1.0);
  var pa_minus_pb = vec3<f32>(0.0, ba.pos_m.y + ra_w.y, 0.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    let bb = bodies[u32(bb_i)];
    if (bb.thermo.y < 0.05) { return; }
    qb = bb.quat;
    rb_w = q_rot(bb.quat, row.rb_kind.xyz);
    pa_minus_pb = (ba.pos_m.xyz - bb.pos_m.xyz) + (ra_w - rb_w);
    if (bb.pos_m.w > 0.0) {
      inv_mb = 1.0 / bb.pos_m.w;
      inv_Ib = vec3<f32>(1.0) / max(bb.inertia_r.xyz, vec3<f32>(1.0e-5));
    }
  }
  if (inv_ma + inv_mb <= 0.0) { return; }

  let n = safe_norm3(row.n_ref.xyz, vec3<f32>(0.0, 1.0, 0.0));
  let g = dot(pa_minus_pb, n);
  let delta_n = ppf_barrier_step(g, u.env_p.w, row.cinfo.z);
  if (delta_n <= 1.0e-7) { return; }

  let rxa_n = cross(ra_w, n);
  let rxb_n = cross(rb_w, n);
  let k_rot_a = dot(rxa_n, apply_inv_I_world(ba.quat, inv_Ia, rxa_n));
  let k_rot_b = dot(rxb_n, apply_inv_I_world(qb, inv_Ib, rxb_n));
  let k_a = inv_ma + k_rot_a;
  let k_b = inv_mb + k_rot_b;
  let j_n = delta_n / max(1.0e-6, k_a + k_b);
  let imp_n = n * j_n;
  let w_n = 1.0;

  let prev_a_p = prev_bodies[u32(ba_i) * 4u + 0u].xyz;
  let prev_a_q = prev_bodies[u32(ba_i) * 4u + 1u];
  let da_move = (ba.pos_m.xyz - prev_a_p) + (ra_w - q_rot(prev_a_q, row.ra_rest.xyz));
  var db_move = vec3<f32>(0.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    let bb = bodies[u32(bb_i)];
    let prev_b_p = prev_bodies[u32(bb_i) * 4u + 0u].xyz;
    let prev_b_q = prev_bodies[u32(bb_i) * 4u + 1u];
    db_move = (bb.pos_m.xyz - prev_b_p) + (rb_w - q_rot(prev_b_q, row.rb_kind.xyz));
  }
  let slip = da_move - db_move;
  let slip_t = slip - n * dot(slip, n);
  let slip_len = length(slip_t);
  var imp_t = vec3<f32>(0.0);
  var t_hat = vec3<f32>(0.0);
  var w_t = 0.0;
  let fric_gate = clamp(1.0 - max(0.0, g) / max(1.0e-4, 0.35 * u.env_p.w), 0.0, 1.0);
  let mu_active = row.cinfo.w * fric_gate;
  if (slip_len > 1.0e-6 && mu_active > 1.0e-4) {
    t_hat = slip_t / slip_len;
    let rxa_t = cross(ra_w, t_hat);
    let rxb_t = cross(rb_w, t_hat);
    let kt_a = inv_ma + dot(rxa_t, apply_inv_I_world(ba.quat, inv_Ia, rxa_t));
    let kt_b = inv_mb + dot(rxb_t, apply_inv_I_world(qb, inv_Ib, rxb_t));
    let reg = slip_len / max(0.0015, slip_len);
    let j_t_max = mu_active * j_n * reg;
    let j_t = min(j_t_max, slip_len / max(1.0e-6, kt_a + kt_b));
    imp_t = -t_hat * j_t;
    w_t = 1.0;
  }

  let va_pre = prev_bodies[u32(ba_i) * 4u + 2u].xyz;
  let wa_pre = prev_bodies[u32(ba_i) * 4u + 3u].xyz;
  var vb_pre = vec3<f32>(0.0);
  var wb_pre = vec3<f32>(0.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    vb_pre = prev_bodies[u32(bb_i) * 4u + 2u].xyz;
    wb_pre = prev_bodies[u32(bb_i) * 4u + 3u].xyz;
  }
  let v_rel_n = dot((va_pre + cross(wa_pre, ra_w)) - (vb_pre + cross(wb_pre, rb_w)), n);
  let rest_val = clamp(row.ra_rest.w, 0.0, 0.92);
  let v_excess = max(0.0, (-v_rel_n) - 0.35);
  let g_rest = clamp(1.0 - max(0.0, g) / max(1.0e-4, 0.5 * u.env_p.w), 0.0, 1.0);
  let dv_bounce = select(0.0, (rest_val * v_excess * g_rest) / max(1.0e-5, k_a + k_b), u.flags.x < 0.5 && v_excess > 1.0e-4 && rest_val > 0.05 && g_rest > 0.0);

  let imp_tot = imp_n + imp_t;
  var m_diag = (n * n) * w_n;
  var m_off = vec3<f32>(n.x * n.y, n.x * n.z, n.y * n.z) * w_n;
  if (w_t > 0.0) {
    m_diag = m_diag + (t_hat * t_hat) * w_t;
    m_off = m_off + vec3<f32>(t_hat.x * t_hat.y, t_hat.x * t_hat.z, t_hat.y * t_hat.z) * w_t;
  }

  if (inv_ma > 0.0) {
    let off = u32(ba_i) * 28u;
    let dp = imp_tot * inv_ma;
    let dw_n = apply_inv_I_world(ba.quat, inv_Ia, cross(ra_w, imp_n));
    let dw_t = select(vec3<f32>(0.0), apply_inv_I_world(ba.quat, inv_Ia, cross(ra_w, imp_t)), w_t > 0.0);
    let dw = dw_n + dw_t;
    gram_add(&gram_accum[off + 0u], dp.x, GRAM_DP_SCALE, 1.0);
    gram_add(&gram_accum[off + 1u], dp.y, GRAM_DP_SCALE, 1.0);
    gram_add(&gram_accum[off + 2u], dp.z, GRAM_DP_SCALE, 1.0);
    gram_add(&gram_accum[off + 3u], dw.x, GRAM_DW_SCALE, 2.0);
    gram_add(&gram_accum[off + 4u], dw.y, GRAM_DW_SCALE, 2.0);
    gram_add(&gram_accum[off + 5u], dw.z, GRAM_DW_SCALE, 2.0);
    gram_add(&gram_accum[off + 6u], m_diag.x, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 7u], m_diag.y, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 8u], m_diag.z, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 9u], m_off.x, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 10u], m_off.y, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 11u], m_off.z, GRAM_M_SCALE, 2.0);
    atomicAdd(&gram_accum[off + 12u], 1i);
    var mr_diag = vec3<f32>(0.0);
    var mr_off = vec3<f32>(0.0);
    let dwn_len = length(dw_n);
    if (dwn_len > 1.0e-9 && w_n > 0.0) {
      let urn = dw_n / dwn_len;
      mr_diag = mr_diag + (urn * urn) * w_n;
      mr_off = mr_off + vec3<f32>(urn.x * urn.y, urn.x * urn.z, urn.y * urn.z) * w_n;
    }
    let dwt_len = length(dw_t);
    if (dwt_len > 1.0e-9 && w_t > 0.0) {
      let urt = dw_t / dwt_len;
      mr_diag = mr_diag + (urt * urt) * w_t;
      mr_off = mr_off + vec3<f32>(urt.x * urt.y, urt.x * urt.z, urt.y * urt.z) * w_t;
    }
    if (dwn_len > 1.0e-9 || dwt_len > 1.0e-9) {
      gram_add(&gram_accum[off + 17u], mr_diag.x, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 18u], mr_diag.y, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 19u], mr_diag.z, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 20u], mr_off.x, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 21u], mr_off.y, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 22u], mr_off.z, GRAM_M_SCALE, 2.0);
    }
    if (dv_bounce > 1.0e-4) {
      let dv_a = n * (dv_bounce * inv_ma);
      gram_add(&gram_accum[off + 13u], dv_a.x, GRAM_DV_SCALE, 20.0);
      gram_add(&gram_accum[off + 14u], dv_a.y, GRAM_DV_SCALE, 20.0);
      gram_add(&gram_accum[off + 15u], dv_a.z, GRAM_DV_SCALE, 20.0);
      atomicAdd(&gram_accum[off + 16u], 1i);
    }
  }
  if (bb_i >= 0 && inv_mb > 0.0) {
    let off = u32(bb_i) * 28u;
    let dp = -imp_tot * inv_mb;
    let dw_n = apply_inv_I_world(qb, inv_Ib, cross(rb_w, -imp_n));
    let dw_t = select(vec3<f32>(0.0), apply_inv_I_world(qb, inv_Ib, cross(rb_w, -imp_t)), w_t > 0.0);
    let dw = dw_n + dw_t;
    gram_add(&gram_accum[off + 0u], dp.x, GRAM_DP_SCALE, 1.0);
    gram_add(&gram_accum[off + 1u], dp.y, GRAM_DP_SCALE, 1.0);
    gram_add(&gram_accum[off + 2u], dp.z, GRAM_DP_SCALE, 1.0);
    gram_add(&gram_accum[off + 3u], dw.x, GRAM_DW_SCALE, 2.0);
    gram_add(&gram_accum[off + 4u], dw.y, GRAM_DW_SCALE, 2.0);
    gram_add(&gram_accum[off + 5u], dw.z, GRAM_DW_SCALE, 2.0);
    gram_add(&gram_accum[off + 6u], m_diag.x, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 7u], m_diag.y, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 8u], m_diag.z, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 9u], m_off.x, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 10u], m_off.y, GRAM_M_SCALE, 2.0);
    gram_add(&gram_accum[off + 11u], m_off.z, GRAM_M_SCALE, 2.0);
    atomicAdd(&gram_accum[off + 12u], 1i);
    var mr_diag = vec3<f32>(0.0);
    var mr_off = vec3<f32>(0.0);
    let dwn_len = length(dw_n);
    if (dwn_len > 1.0e-9 && w_n > 0.0) {
      let urn = dw_n / dwn_len;
      mr_diag = mr_diag + (urn * urn) * w_n;
      mr_off = mr_off + vec3<f32>(urn.x * urn.y, urn.x * urn.z, urn.y * urn.z) * w_n;
    }
    let dwt_len = length(dw_t);
    if (dwt_len > 1.0e-9 && w_t > 0.0) {
      let urt = dw_t / dwt_len;
      mr_diag = mr_diag + (urt * urt) * w_t;
      mr_off = mr_off + vec3<f32>(urt.x * urt.y, urt.x * urt.z, urt.y * urt.z) * w_t;
    }
    if (dwn_len > 1.0e-9 || dwt_len > 1.0e-9) {
      gram_add(&gram_accum[off + 17u], mr_diag.x, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 18u], mr_diag.y, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 19u], mr_diag.z, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 20u], mr_off.x, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 21u], mr_off.y, GRAM_M_SCALE, 2.0);
      gram_add(&gram_accum[off + 22u], mr_off.z, GRAM_M_SCALE, 2.0);
    }
    if (dv_bounce > 1.0e-4) {
      let dv_b = -n * (dv_bounce * inv_mb);
      gram_add(&gram_accum[off + 13u], dv_b.x, GRAM_DV_SCALE, 20.0);
      gram_add(&gram_accum[off + 14u], dv_b.y, GRAM_DV_SCALE, 20.0);
      gram_add(&gram_accum[off + 15u], dv_b.z, GRAM_DV_SCALE, 20.0);
      atomicAdd(&gram_accum[off + 16u], 1i);
    }
  }
}

@compute @workgroup_size(64)
fn ppf_apply_deltas(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  var b = bodies[bi];
  if (b.pos_m.w <= 0.0 || b.thermo.y < 0.05) { return; }
  let off = bi * 28u;
  let cnt = atomicLoad(&gram_accum[off + 12u]);
  if (cnt <= 0i) { return; }

  let inv_dp = 1.0 / GRAM_DP_SCALE;
  let inv_dw = 1.0 / GRAM_DW_SCALE;
  let inv_m = 1.0 / GRAM_M_SCALE;

  let dp = vec3<f32>(
    gram_load(&gram_accum[off + 0u], inv_dp),
    gram_load(&gram_accum[off + 1u], inv_dp),
    gram_load(&gram_accum[off + 2u], inv_dp)
  );
  let dw = vec3<f32>(
    gram_load(&gram_accum[off + 3u], inv_dw),
    gram_load(&gram_accum[off + 4u], inv_dw),
    gram_load(&gram_accum[off + 5u], inv_dw)
  );
  let dp_eff = solve_spd3(
    gram_load(&gram_accum[off + 6u], inv_m),
    gram_load(&gram_accum[off + 7u], inv_m),
    gram_load(&gram_accum[off + 8u], inv_m),
    gram_load(&gram_accum[off + 9u], inv_m),
    gram_load(&gram_accum[off + 10u], inv_m),
    gram_load(&gram_accum[off + 11u], inv_m),
    dp
  );
  let dw_eff = solve_spd3(
    gram_load(&gram_accum[off + 17u], inv_m),
    gram_load(&gram_accum[off + 18u], inv_m),
    gram_load(&gram_accum[off + 19u], inv_m),
    gram_load(&gram_accum[off + 20u], inv_m),
    gram_load(&gram_accum[off + 21u], inv_m),
    gram_load(&gram_accum[off + 22u], inv_m),
    dw
  );

  let dp_s = clamp(dp_eff * 0.72, vec3<f32>(-0.04), vec3<f32>(0.04));
  let dw_s = clamp(dw_eff * 0.48, vec3<f32>(-0.18), vec3<f32>(0.18));

  b.pos_m = vec4<f32>(b.pos_m.xyz + dp_s, b.pos_m.w);
  b.quat = q_norm(b.quat + 0.5 * q_mul(vec4<f32>(dw_s, 0.0), b.quat));
  b.diag.w = f32(cnt);
  bodies[bi] = b;
}

@compute @workgroup_size(64)
fn ppf_recover_velocities(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  var b = bodies[bi];
  if (b.pos_m.w <= 0.0 || b.thermo.y < 0.05) { return; }
  let dt = max(1.0e-5, u.domain_min.w);
  let p_prev = prev_bodies[bi * 4u + 0u].xyz;
  let q_prev = prev_bodies[bi * 4u + 1u];

  var v = (b.pos_m.xyz - p_prev) / dt;
  let off = bi * 28u;
  let bounce_cnt = atomicLoad(&gram_accum[off + 16u]);
  if (bounce_cnt > 0i) {
    let inv_dv = 1.0 / (GRAM_DV_SCALE * f32(bounce_cnt));
    let dv_rest = vec3<f32>(
      gram_load(&gram_accum[off + 13u], inv_dv),
      gram_load(&gram_accum[off + 14u], inv_dv),
      gram_load(&gram_accum[off + 15u], inv_dv)
    );
    v = v + clamp(dv_rest, vec3<f32>(-12.0), vec3<f32>(12.0));
  }
  let dq = q_mul(b.quat, q_conj(q_prev));
  let sgn = select(-1.0, 1.0, dq.w >= 0.0);
  var w = (2.0 * sgn * dq.xyz) / dt;

  let v_spd = length(v);
  if (v_spd > 28.0) { v = v * (28.0 / v_spd); }
  let w_spd = length(w);
  if (w_spd > 45.0) { w = w * (45.0 / w_spd); }

  b.lin_mom_drag = vec4<f32>(v * b.pos_m.w, b.lin_mom_drag.w);
  let L_loc = q_rot_inv(b.quat, w) * max(b.inertia_r.xyz, vec3<f32>(1.0e-5));
  b.ang_mom_drag = vec4<f32>(q_rot(b.quat, L_loc), b.ang_mom_drag.w);
  bodies[bi] = b;
}
`,an=`
${tn}
${N}
${ee}
${L}
${R}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(3) var<storage, read> em_cells: array<UnifiedEmCell>;
@group(0) @binding(4) var<storage, read> n_cells: array<UnifiedNeutronCell>;
@group(0) @binding(5) var<storage, read> contact_stream_words: array<u32>;
@group(0) @binding(6) var<storage, read_write> metrics: array<vec4<f32>>;

var<workgroup> sh_ke: array<f32, 64>;
var<workgroup> sh_v: array<f32, 64>;
var<workgroup> sh_w: array<f32, 64>;
var<workgroup> sh_t: array<f32, 64>;
var<workgroup> sh_emj: array<f32, 64>;
var<workgroup> sh_emb: array<f32, 64>;
var<workgroup> sh_pfus: array<f32, 64>;
var<workgroup> sh_pmax: array<f32, 64>;
var<workgroup> sh_tfl: array<f32, 64>;
var<workgroup> sh_comb: array<f32, 64>;
var<workgroup> sh_phi2: array<f32, 64>;
var<workgroup> sh_qfiss: array<f32, 64>;
var<workgroup> sh_keff: array<f32, 64>;
var<workgroup> sh_tau: array<f32, 64>;
var<workgroup> sh_fsi: array<f32, 64>;
var<workgroup> sh_pow: array<f32, 64>;

@compute @workgroup_size(64)
fn reduce_workshop_metrics(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let bcnt = u.counts.x;
  let ccnt = u.grid_dims.w;
  let dvol = u.spacing_g.x * u.spacing_g.y * u.spacing_g.z;

  var ke = 0.0; var max_v = 0.0; var max_w = 0.0; var max_t = 0.0;
  var sum_tau = 0.0; var sum_fsi = 0.0; var sum_pow = 0.0;
  for (var bi = tid; bi < bcnt; bi = bi + 64u) {
    let b = bodies[bi];
    max_t = max(max_t, b.thermo.x);
    sum_tau += b.diag.x;
    sum_fsi += b.diag.y;
    sum_pow += b.diag.z;
    if (b.pos_m.w > 0.0 && b.thermo.y >= 0.05) {
      let v = b.lin_mom_drag.xyz / b.pos_m.w;
      let inv_I = vec3<f32>(1.0) / max(b.inertia_r.xyz, vec3<f32>(1.0e-5));
      let w = apply_inv_I_world(b.quat, inv_I, b.ang_mom_drag.xyz);
      ke += 0.5 * b.pos_m.w * dot(v, v) + 0.5 * dot(b.ang_mom_drag.xyz, w);
      max_v = max(max_v, length(v));
      max_w = max(max_w, length(w));
    }
  }

  var max_j = 0.0; var max_b = 0.0; var sum_fus = 0.0;
  var max_p = 0.0; var max_tfl = 0.0; var sum_comb = 0.0;
  var max_phi2 = 0.0; var sum_fiss = 0.0; var max_keff = 0.0;
  for (var ci = tid; ci < ccnt; ci = ci + 64u) {
    let ec = em_cells[ci];
    max_j = max(max_j, length(ec.j_eta.xyz));
    max_b = max(max_b, length(ec.b_psi.xyz));
    if (ec.te_ti.z > 1.0e18 && ec.te_ti.z < 1.0e24 && ec.te_ti.y > 200.0 && ec.te_ti.y < 2.0e5) {
      let ne20 = clamp(ec.te_ti.z * 1.0e-20, 0.01, 1.0e3);
      let sv_dt = bosch_hale_dt_m3s(ec.te_ti.y * 1.0e-3);
      let sv22 = clamp(sv_dt * 1.0e22, 0.0, 1.0e5);
      sum_fus += 0.25 * (ne20 * ne20) * sv22 * 2.81983e6 * dvol;
    }

    let fc = fluid_cells[ci];
    if (fc.prim.w > 0.5) {
      max_p = max(max_p, fc.prim.x);
      max_tfl = max(max_tfl, fc.prim.y);
      sum_comb += max(0.0, fc.aux.w) * dvol;
    }

    let nc = n_cells[ci];
    max_phi2 = max(max_phi2, nc.phi_p.y);
    sum_fiss += max(0.0, nc.phi_p.z) * dvol;
    max_keff = max(max_keff, nc.phi_p.w);
  }

  sh_ke[tid] = ke; sh_v[tid] = max_v; sh_w[tid] = max_w; sh_t[tid] = max_t;
  sh_emj[tid] = max_j; sh_emb[tid] = max_b; sh_pfus[tid] = sum_fus;
  sh_pmax[tid] = max_p; sh_tfl[tid] = max_tfl; sh_comb[tid] = sum_comb;
  sh_phi2[tid] = max_phi2; sh_qfiss[tid] = sum_fiss; sh_keff[tid] = max_keff;
  sh_tau[tid] = sum_tau; sh_fsi[tid] = sum_fsi; sh_pow[tid] = sum_pow;
  workgroupBarrier();

  for (var stride = 32u; stride > 0u; stride = stride >> 1u) {
    if (tid < stride) {
      sh_ke[tid] += sh_ke[tid + stride];
      sh_v[tid] = max(sh_v[tid], sh_v[tid + stride]);
      sh_w[tid] = max(sh_w[tid], sh_w[tid + stride]);
      sh_t[tid] = max(sh_t[tid], sh_t[tid + stride]);
      sh_emj[tid] = max(sh_emj[tid], sh_emj[tid + stride]);
      sh_emb[tid] = max(sh_emb[tid], sh_emb[tid + stride]);
      sh_pfus[tid] += sh_pfus[tid + stride];
      sh_pmax[tid] = max(sh_pmax[tid], sh_pmax[tid + stride]);
      sh_tfl[tid] = max(sh_tfl[tid], sh_tfl[tid + stride]);
      sh_comb[tid] += sh_comb[tid + stride];
      sh_phi2[tid] = max(sh_phi2[tid], sh_phi2[tid + stride]);
      sh_qfiss[tid] += sh_qfiss[tid + stride];
      sh_keff[tid] = max(sh_keff[tid], sh_keff[tid + stride]);
      sh_tau[tid] += sh_tau[tid + stride];
      sh_fsi[tid] += sh_fsi[tid + stride];
      sh_pow[tid] += sh_pow[tid + stride];
    }
    workgroupBarrier();
  }

  if (tid == 0u) {
    metrics[0u] = vec4<f32>(sh_ke[0u], sh_v[0u], sh_w[0u], sh_t[0u]);
    metrics[1u] = vec4<f32>(sh_emj[0u], sh_emb[0u], sh_tau[0u], sh_pfus[0u]);
    metrics[2u] = vec4<f32>(sh_pmax[0u], sh_tfl[0u], sh_comb[0u], sh_fsi[0u]);
    metrics[3u] = vec4<f32>(sh_phi2[0u], sh_qfiss[0u], sh_keff[0u], f32(contact_stream_words[0u]));
    metrics[4u] = vec4<f32>(sh_pow[0u], f32(bcnt), f32(u.counts.y), u.domain_max.w);
  }
}
`,on=new WeakMap;function sn(e){let t=on.get(e);if(t)return t;let n=Jt(tn),r=(t,n)=>e.createShaderModule({label:t,code:n}),i=r(`ulg-ws-ppf-pred`,nn),a=r(`ulg-ws-mesh-floor`,n.floorWgsl),o=r(`ulg-ws-mesh-vert`,n.vertMeshWgsl),s=r(`ulg-ws-mesh-ee`,n.edgeEdgeWgsl),c=r(`ulg-ws-mesh-et`,n.edgeTriWgsl),l=r(`ulg-ws-prep-ind`,n.prepIndirectWgsl),u=r(`ulg-ws-contact-heat`,n.contactHeatWgsl),d=r(`ulg-ws-ppf-solve`,rn),f=r(`ulg-ws-reduce`,an),p=t=>e.createBindGroupLayout({entries:t.map((e,t)=>({binding:t,visibility:GPUShaderStage.COMPUTE,buffer:{type:e}}))}),m=(t,n,r)=>e.createComputePipeline({label:`ulg-ws-${n}`,layout:e.createPipelineLayout({bindGroupLayouts:[r]}),compute:{module:t,entryPoint:n}}),h=p([`uniform`,`storage`,`read-only-storage`,`storage`,`storage`,`storage`]),g=p([`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`]),_=p([`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`read-only-storage`]),v=p([`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`read-only-storage`]),y=p([`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`read-only-storage`]),b=p([`uniform`,`read-only-storage`,`storage`]),x=p([`uniform`,`read-only-storage`,`read-only-storage`,`storage`]),S=p([`uniform`,`storage`,`read-only-storage`,`read-only-storage`,`storage`]),C=p([`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`]);return t={bgls:{bglPpfPred:h,bglMeshFloor:g,bglMeshVert:_,bglMeshEE:v,bglMeshET:y,bglPrepInd:b,bglContactHeat:x,bglPpfSolve:S,bglReduce:C},predictSe3:m(i,`predict_bodies_se3`,h),meshFloor:m(a,`mesh_ppf_floor_verts`,g),meshVertMesh:m(o,`mesh_ppf_vertex_mesh`,_),meshEdgeEdge:m(s,`mesh_ppf_edge_edge`,v),meshEdgeTri:m(c,`mesh_ppf_edge_tri_pierce`,y),ppfPrepIndirect:m(l,`ppf_prepare_indirect`,b),ppfContactHeat:m(u,`ppf_contact_heat`,x),ppfClearSubstepRest:m(d,`ppf_clear_substep_rest`,S),ppfClearGram:m(d,`ppf_clear_gram`,S),ppfAccum:m(d,`ppf_accumulate_contacts`,S),ppfApply:m(d,`ppf_apply_deltas`,S),ppfRecover:m(d,`ppf_recover_velocities`,S),reduce:m(f,`reduce_workshop_metrics`,C)},on.set(e,t),t}function cn(e){let t={count:e.materialBank.count,ids:Object.fromEntries(e.materialBank.keys.map((e,t)=>[e,t])),rows:e.materialBank.materials.map(e=>({rho0:e.rhoSolid,Tm:e.meltTempK}))},n=[];for(let r=0;r<e.continuumParts.length;r+=1){let i=e.continuumParts[r],a=Math.max(.03,i.scale[0]),o=Math.max(.03,i.scale[1]),s=Math.max(.03,i.scale[2]),c=Math.max(.035,Math.min(.18,Math.max(a,o,s)*.42)),l=i.isStatic?oe.PINNED:oe.NONE,u=[];u=i.shape===`Cylinder`||i.shape===`Sphere`?re({centerM:[0,0,0],radiusM:.5*(a+s),heightM:2*o,spacingM:c,matId:i.matIdx,bodyId:r,tempK:i.tempK,flagsFn:()=>l,materialBank:t}):se({minM:[-a,-o,-s],maxM:[a,o,s],spacingM:c,matId:i.matIdx,bodyId:r,tempK:i.tempK,flagsFn:()=>l,materialBank:t});let d=Ke(i.rotDeg),f=i.initVel||[0,0,0];for(let e=0;e<u.length;e+=1){let t=u[e],r=Xe(d,t.pos);t.pos=[i.pos[0]+r[0],Math.max(.02,i.pos[1]+r[1]),i.pos[2]+r[2]],t.vel=[f[0],f[1],f[2]],n.push(t)}}return ne(n,{spareCapacity:Math.max(64,e.bodyCount*27+(n.length>0?128:32)),materialBank:t,enableBonds:n.length>0})}function ln(e){let[t,n,r]=e.gridDims,i=t*n*r,[a,o,s]=e.domainMinM,c=(e.domainMaxM[0]-a)/t,l=(e.domainMaxM[1]-o)/n,u=(e.domainMaxM[2]-s)/r,d=e.environment.ambientPressurePa,f=e.environment.ambientTempK,p=Math.max(.05,d/(287*Math.max(200,f))),m=(e.eosMode===0?717.5:287/.34)*f,h=new Float32Array(i*16),g=new Float32Array(i*12),_=new Float32Array(i*16),v=e.subPrims.map(t=>{let n=e.bodies[t.bodyIdx],[r,i,a,o]=n.quat,[s,c,l]=t.localPos,u=2*(i*l-a*c),d=2*(a*s-r*l),f=2*(r*c-i*s),p=[n.pos[0]+s+o*u+(i*f-a*d),n.pos[1]+c+o*d+(a*u-r*f),n.pos[2]+l+o*f+(r*d-i*u)],[m,h,g,_]=n.quat,[v,y,b,x]=t.localQuat,S=[_*v+x*m+h*b-g*y,_*y+x*h+g*v-m*b,_*b+x*g+m*y-h*v,_*x-m*v-h*y-g*b];return{...t,wp:p,wq:S}}),y=(e,t)=>{let n=-e[0],r=-e[1],i=-e[2],a=e[3],o=2*(r*t[2]-i*t[1]),s=2*(i*t[0]-n*t[2]),c=2*(n*t[1]-r*t[0]);return[t[0]+a*o+(r*c-i*s),t[1]+a*s+(i*o-n*c),t[2]+a*c+(n*s-r*o)]};for(let i=0;i<r;i+=1){let r=s+(i+.5)*u;for(let s=0;s<n;s+=1){let u=o+(s+.5)*l;for(let o=0;o<t;o+=1){let l=a+(o+.5)*c,b=(i*n+s)*t+o,x=0,S=f;for(let e=0;e<v.length;e+=1){let t=v[e];if(t.cavityFillId===0)continue;let n=y(t.wq,[l-t.wp[0],u-t.wp[1],r-t.wp[2]]),i=.5*(t.scale[0]+t.scale[2]);if(t.shapeId===3){let e=i*t.innerRadiusRatio;if(Math.hypot(n[0],n[2])<e&&Math.abs(n[1])<t.scale[1]){x=t.cavityFillId,S=Math.max(f,t.tempK);break}}else if(t.shapeId===5){let e=Math.max(.02,i*.72),r=Math.max(.012,Math.min(t.scale[1],i*.28));if(Math.hypot(Math.hypot(n[0],n[2])-e,n[1])<r*t.innerRadiusRatio){x=t.cavityFillId,S=Math.max(f,t.tempK);break}}}let C=b*16;if(x===1){let e=S>450?220:880,t=4186*Math.max(10,S-273.15)+(S>450?35e4:0);h[C+0]=e,h[C+4]=e*t,h[C+8]=S>450?16e5:d,h[C+9]=S,h[C+10]=S>450?.25:0,h[C+11]=1}else if(x===2){let e=Math.max(320,S),t=Math.max(.75,d/(287*e)),n=287/.34*e;h[C+0]=t,h[C+4]=t*n,h[C+5]=.085*t,h[C+6]=.915*t,h[C+8]=d,h[C+9]=e,h[C+11]=1}else h[C+0]=p,h[C+4]=p*m,h[C+6]=p,h[C+8]=d,h[C+9]=f,h[C+11]=1;if(x===3){let e=b*12;g[e+8]=12e3,g[e+9]=12e3,g[e+10]=0x68155a43676e00000,g[e+11]=0}if(e.activePhysics.neutronics){let e=b*16;_[e+0]=0x2386f26fc10000,_[e+1]=0x2386f26fc10000}}}}return{fluidInit:h,emInit:g,nucInit:_}}function un(e,t,{gridDims:n=[24,18,24],substepsPerFrame:r=3,ppfIterations:i=12,eshkolClosuresEnabled:a=!0,label:o=`ulg-workshop-emergent`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createWorkshopMultiphysicsSessionWebGpu requires a live WebGPU GPUDevice`);let s=mt(t,{gridDims:n}),c=qt(s),l=sn(e),{fluidInit:f,emInit:p,nucInit:m}=ln(s),h=cn(s),g=Ie(s.materialBank),_=Math.max(1,s.domainMaxM[0]-s.domainMinM[0]),v=Math.max(1,s.domainMaxM[1]-s.domainMinM[1]),y=Math.max(1,s.domainMaxM[2]-s.domainMinM[2]),b=Math.max(.4,_*.16),x=Math.max(.4,v*.16),w=Math.max(.4,y*.16),E=ae(e,{label:`${o}-world`,gridDims:s.gridDims,domainMinM:s.domainMinM,domainMaxM:s.domainMaxM,mpmDomainMinM:[s.domainMinM[0]-b,s.domainMinM[1]-x,s.domainMinM[2]-w],mpmDomainMaxM:[s.domainMaxM[0]+b,s.domainMaxM[1]+x,s.domainMaxM[2]+w],eosMode:s.eosMode,ambientPressurePa:s.environment.ambientPressurePa,ambientTempK:s.environment.ambientTempK,gravityY:s.environment.gravityY,customMaterialPacked:g,customMaterialBank:s.materialBank,enableSolidVoxels:!0,solidBodyCount:s.bodyCount,enableFluid:!0,enableEm:!0,enableNeutrons:!0,enableMpm:!0,fluidCellsInit:f,emCellsInit:p,neutronCellsInit:m,mpmParticlesInit:h.particlesInit,mpmMetaInit:h.metaInit,mpmGeomInit:h.geomInit,mpmBondsInit:h.bondsInit,mpmBondCount:h.bondCount,mpmCapacity:h.capacity,mpmGridDims:[20,18,20],mpmMeltGridDims:[32,32,32]}),D=E.grid.cellCount,O=Number(e.limits?.maxStorageBufferBindingSize)||128*1024*1024,k=(t,n,r)=>{let i=Math.max(64,Math.ceil(Math.max(16,n)/16)*16);if(r&I.STORAGE&&i>O)throw RangeError(`Buffer ${t} (${i} B) exceeds device maxStorageBufferBindingSize (${O} B)`);return e.createBuffer({label:`${o}-${t}`,size:i,usage:r})},A=I.STORAGE|I.COPY_DST|I.COPY_SRC,j=k(`uniform-c0`,144,I.UNIFORM|I.COPY_DST),M=k(`uniform-c1`,144,I.UNIFORM|I.COPY_DST),N=k(`workshop-materials`,s.materialBank.packed.byteLength,A),P=k(`bodies`,Math.max(1,s.bodyCount)*128,A),F=k(`subs`,Math.max(1,s.subCount)*96,A),ee=k(`prev-bodies`,Math.max(1,s.bodyCount)*64,A),L=k(`contacts`,1048592,A),R=k(`indirect-args`,16,A|(typeof GPUBufferUsage<`u`?GPUBufferUsage.INDIRECT:256)),z=k(`mesh-subs`,c.subDescBytes.byteLength,A),ne=k(`mesh-verts`,c.vertsF32.byteLength,A),re=k(`mesh-tris`,c.trisBytes.byteLength,A),oe=k(`mesh-edges`,c.edgesBytes.byteLength,A),se=k(`gram`,Math.max(1,s.bodyCount)*$t,A),le=k(`metrics`,en,A),fe=k(`metrics-read`,en,I.MAP_READ|I.COPY_DST),me=k(`bodies-read`,Math.max(1,s.bodyCount)*128,I.MAP_READ|I.COPY_DST),_e=k(`eshkol-receipt`,ie,A),ve=k(`eshkol-receipt-read`,ie,I.MAP_READ|I.COPY_DST);e.queue.writeBuffer(N,0,s.materialBank.packed),e.queue.writeBuffer(P,0,s.bodiesPacked),e.queue.writeBuffer(F,0,s.subsPacked),e.queue.writeBuffer(L,0,new Uint32Array(4)),c.subDescBytes.byteLength>0&&e.queue.writeBuffer(z,0,c.subDescBytes),c.vertsF32.byteLength>0&&e.queue.writeBuffer(ne,0,c.vertsF32),c.trisBytes.byteLength>0&&e.queue.writeBuffer(re,0,c.trisBytes),c.edgesBytes.byteLength>0&&e.queue.writeBuffer(oe,0,c.edgesBytes),e.queue.writeBuffer(_e,0,new Uint32Array(te));let ye=c.maxEdgeHalfLen+.025,be=Math.max(.5,2.08*(c.maxSubBoundR+ye)+.04),xe=S(e,{label:`${o}-mesh-subs-ss`,chart:E.scaleChart,level:1,domainMinM:s.domainMinM,domainMaxM:s.domainMaxM,cellSizeM:be,entityBuf:z,auxBodiesBuf:P,entityCount:c.subCount,entityCapacity:Math.max(1,c.subCount),entityStrideFloats:16,ingestionMode:C.AABB_SUBS,activeFilter:T.WORKSHOP_SUB_INTACT,aabbPadM:ye,radiusScale:1,bodyStrideFloats:32}),Se=(t,n)=>e.createBindGroup({layout:t,entries:n.map((e,t)=>({binding:t,resource:{buffer:e}}))}),{bglPpfPred:Ce,bglMeshFloor:we,bglMeshVert:B,bglMeshEE:Te,bglMeshET:Ee,bglPrepInd:De,bglContactHeat:Oe,bglPpfSolve:ke,bglReduce:Ae}=l.bgls,V=Se(Ce,[j,P,N,ee,E.wrenchBuf,L]),je=Se(we,[j,P,z,ne,L]),Me=Se(B,[j,P,z,ne,re,L,xe.directoryBuf]),Ne=Se(Te,[j,P,z,ne,oe,L,xe.directoryBuf]),Pe=Se(Ee,[j,P,z,ne,re,oe,L,xe.directoryBuf]),Fe=Se(De,[j,L,R]),Le=Se(Oe,[j,P,L,E.wrenchBuf]),Re=Se(ke,[j,P,ee,L,se]),ze=Se(ke,[M,P,ee,L,se]),Be=Se(Ae,[j,P,E.fluidBufA,E.emBufA,E.neutronBufA,L,le]),Ve=Se(Ae,[j,P,E.fluidBufB,E.emBufA,E.neutronBufA,L,le]),He=new ArrayBuffer(144),Ue=new ArrayBuffer(144),We=(e,{dtSub:t,nSub:n,simTime:r,iterFlag:i,interact:o})=>{let c=new Uint32Array(e,0,8),l=new Float32Array(e,32,28);c[0]=s.bodyCount>>>0,c[1]=s.subCount>>>0,c[2]=s.materialBank.count>>>0,c[3]=Zt>>>0,c[4]=E.grid.nx>>>0,c[5]=E.grid.ny>>>0,c[6]=E.grid.nz>>>0,c[7]=D>>>0,l[0]=E.grid.domainMinM[0],l[1]=E.grid.domainMinM[1],l[2]=E.grid.domainMinM[2],l[3]=t,l[4]=E.grid.dx,l[5]=E.grid.dy,l[6]=E.grid.dz,l[7]=s.environment.gravityY,l[8]=E.grid.domainMaxM[0],l[9]=E.grid.domainMaxM[1],l[10]=E.grid.domainMaxM[2],l[11]=r,l[12]=s.environment.ambientPressurePa,l[13]=s.environment.ambientTempK,l[14]=s.environment.floorMuScale,l[15]=.004,l[16]=i,l[17]=0,l[18]=s.eosMode,l[19]=n,l[20]=o?.pos?.[0]??0,l[21]=o?.pos?.[1]??0,l[22]=o?.pos?.[2]??0,l[23]=o?.mode??0,l[24]=o?.bodyIdx??-1,l[25]=o?.strength??60,l[26]=o?.radius??.35,l[27]=+!!a},Ge=0,H=0,U=0,W=!1,Ke=!1,qe={mode:0,bodyIdx:-1,pos:[0,0,0],strength:60,radius:.35},Je=Math.max(1,Math.ceil(Math.max(1,s.bodyCount)/64)),Ye=c.vertCount>0?Math.ceil(c.vertCount/64):0,Xe=c.edgeCount>0?Math.ceil(c.edgeCount/64):0,Ze=Math.max(1,Math.min(6,Math.trunc(Number(r)||3))),Qe=Math.max(4,Math.min(24,Math.trunc(Number(i)||12))),$e=ce(E,{label:`${o}-dag`}),et=$e.registerOperator(wt(E,{bodiesBuf:P,subsBuf:F,workshopMatBuf:N,bodyCount:s.bodyCount,subCount:s.subCount,matCount:s.materialBank.count})),tt=$e.registerOperator(ge(E,{useSolidVoxels:!0,bodiesBuf:P,eshkolReceiptBuf:_e,pcgIters:80,vecPotSweeps:14,enableEshkolClosures:a,active:s.activePhysics.em,after:[et.id]})),nt=$e.registerOperator(he(E,{useSolidVoxels:!0,sorSweeps:10,sorOmega:1.35,active:s.activePhysics.neutronics,after:[et.id]})),rt=$e.registerOperator(ue(E,{useSolidVoxels:!0,bodiesBuf:P,eshkolReceiptBuf:_e,cflAcousticCap:s.eosMode===0?480:450,enableEshkolClosures:a,active:s.activePhysics.fluid,after:[et.id,tt.id,nt.id]})),G=$e.registerOperator(Ft(E,{materialKeys:s.materialBank.keys,includeFuelCombustion:s.activePhysics.fuelAir,includeAmbientO2:!0,includeAmbientH2O:!0,after:[et.id,rt.id]})),it=$e.registerOperator(Object.freeze({id:`workshop-rigid-mesh-ppf`,spatialAuthority:u.CANONICAL_SS_EPOCH,adapterMode:d.SOLID_PROXY,after:Object.freeze([et.id,tt.id,nt.id,rt.id,G.id]),isActive:()=>s.bodyCount>0,prepareStep(t,n){let r=Math.max(1e-5,n/Ze);We(He,{dtSub:r,nSub:Ze,simTime:Ge,iterFlag:0,interact:qe}),We(Ue,{dtSub:r,nSub:Ze,simTime:Ge,iterFlag:1,interact:qe}),e.queue.writeBuffer(j,0,He),e.queue.writeBuffer(M,0,Ue),xe.writeParams()},encodeStep(e){if(s.bodyCount<=0)return null;let t=e.beginComputePass({label:`${o}-mesh-ppf`});for(let e=0;e<Ze;e+=1){t.setPipeline(l.predictSe3),t.setBindGroup(0,V),t.dispatchWorkgroups(Je),xe.encodeBuildInPass(t),Ye>0&&(t.setPipeline(l.meshFloor),t.setBindGroup(0,je),t.dispatchWorkgroups(Ye),t.setPipeline(l.meshVertMesh),t.setBindGroup(0,Me),t.dispatchWorkgroups(Ye)),Xe>0&&(t.setPipeline(l.meshEdgeEdge),t.setBindGroup(0,Ne),t.dispatchWorkgroups(Xe),t.setPipeline(l.meshEdgeTri),t.setBindGroup(0,Pe),t.dispatchWorkgroups(Xe)),t.setPipeline(l.ppfPrepIndirect),t.setBindGroup(0,Fe),t.dispatchWorkgroups(1),t.setPipeline(l.ppfContactHeat),t.setBindGroup(0,Le),t.dispatchWorkgroupsIndirect(R,0),t.setPipeline(l.ppfClearSubstepRest),t.setBindGroup(0,Re),t.dispatchWorkgroups(Je);for(let e=0;e<Qe;e+=1)t.setPipeline(l.ppfClearGram),t.setBindGroup(0,Re),t.dispatchWorkgroups(Je),t.setPipeline(l.ppfAccum),t.setBindGroup(0,e===0?Re:ze),t.dispatchWorkgroupsIndirect(R,0),t.setPipeline(l.ppfApply),t.setBindGroup(0,Re),t.dispatchWorkgroups(Je);t.setPipeline(l.ppfRecover),t.setBindGroup(0,Re),t.dispatchWorkgroups(Je)}return t.end(),null}})),at=$e.registerOperator(de(E,{after:[it.id,G.id],substeps:s.continuumParts.length>0?12:4,xpbdIters:s.continuumParts.length>0?4:0,floorYM:0,muFriction:.45*s.environment.floorMuScale,velDragS1:.08,ambientTempK:s.environment.ambientTempK,enableShellSpawning:!1,rigidBodiesBuf:s.bodyCount>0?P:null,rigidSubsBuf:s.subCount>0?F:null,rigidBodyCount:s.bodyCount,rigidSubCount:s.subCount})),ot=$e.registerOperator(Object.freeze({id:`workshop-telemetry-reduce`,spatialAuthority:u.CANONICAL_SS_EPOCH,adapterMode:d.GLOBAL_REDUCTION,after:Object.freeze([it.id,at.id,G.id]),isActive:()=>!0,prepareStep(t,n){s.bodyCount===0&&(We(He,{dtSub:Math.max(1e-5,n/Ze),nSub:Ze,simTime:Ge,iterFlag:0,interact:qe}),e.queue.writeBuffer(j,0,He))},encodeStep(e,t,n,{readTelemetry:r=!1}={}){if(!(r&&!Ke))return null;let i=U,a=e.beginComputePass({label:`${o}-reduce`});return a.setPipeline(l.reduce),a.setBindGroup(0,t.fluidPing===0?Be:Ve),a.dispatchWorkgroups(1),a.end(),e.copyBufferToBuffer(le,0,fe,0,en),e.copyBufferToBuffer(P,0,me,0,Math.max(1,s.bodyCount)*128),e.copyBufferToBuffer(_e,0,ve,0,ie),Ke=!0,async()=>{let e=typeof GPUMapMode<`u`?GPUMapMode.READ:1;try{await Promise.all([fe.mapAsync(e),me.mapAsync(e),ve.mapAsync(e)]);let t=new Float32Array(fe.getMappedRange().slice(0)),n=new Float32Array(me.getMappedRange().slice(0)),r=new Uint32Array(ve.getMappedRange().slice(0));return fe.unmap(),me.unmap(),ve.unmap(),W||i!==U?null:{mArr:t,bArr:n,rArr:r}}catch{try{fe.mapState===`mapped`&&fe.unmap()}catch{}try{me.mapState===`mapped`&&me.unmap()}catch{}try{ve.mapState===`mapped`&&ve.unmap()}catch{}return null}finally{Ke=!1}}}})),st=()=>{let e=s.environment.ambientTempK;for(let t of s.bodies)e=Math.max(e,t.avgTempK);for(let t of s.continuumParts)e=Math.max(e,t.tempK);return{schema:Yt,simTimeS:0,stepCount:0,bodyCount:s.bodyCount,subCount:s.subCount,totalKeJ:0,maxSpeedMS:0,maxOmegaRadS:0,maxSolidTempK:e,emPeakJ:0,emPeakBT:0,emLorentzTorqueNm:0,fusionPowerW:0,fvmPeakPressurePa:s.environment.ambientPressurePa,fvmPeakTempK:s.environment.ambientTempK,fvmCombustionPowerW:0,fvmFsiForceN:0,nucPeakPhi2:0,nucFissionPowerW:0,nucPeakKInf:0,contactCount:0,totalHeatPowerW:0,activePhysics:s.activePhysics,eshkolReceipt:null,mpm:at.getTelemetry(),chemistry:G.getTelemetry(),bodies:s.bodies.map(e=>({bodyIdx:e.bodyIdx,pos:[...e.pos],quat:[...e.quat],vel:[0,0,0],omega:[0,0,0],tempK:e.avgTempK,intactFrac:1,meltFrac:0,emTorqueNm:0,fsiForceN:0}))}},ct=st();function lt(e=null){if(!e){qe={mode:0,bodyIdx:-1,pos:[0,0,0],strength:60,radius:.35},at.setParams({interactMode:0,interactPosX:0,interactPosY:0,interactPosZ:0,interactPowerW:0,interactRadiusM:.45});return}qe={mode:Math.max(0,Math.min(3,Math.trunc(Number(e.mode)||0))),bodyIdx:Number.isInteger(e.bodyIdx)?e.bodyIdx:-1,pos:Array.isArray(e.pos)?[Number(e.pos[0])||0,Number(e.pos[1])||0,Number(e.pos[2])||0]:[0,0,0],strength:Number.isFinite(Number(e.strength))?Number(e.strength):60,radius:Number.isFinite(Number(e.radius))?Number(e.radius):.35},at.setParams({interactMode:qe.mode,interactPosX:qe.pos[0],interactPosY:qe.pos[1],interactPosZ:qe.pos[2],interactPowerW:qe.strength,interactRadiusM:Math.max(.25,qe.radius)})}async function ut(e=1/60,{readTelemetry:t=!1}={}){if(W)return ct;let n=Math.max(1e-4,Math.min(.025,Number(e)||1/60)),r=U,i=await $e.executeStep(n,{readTelemetry:t});if(W||r!==U)return ct;Ge=E.simTimeS,H=E.stepIndex;let o=i.telemetry?.[ot.id],c=i.telemetry?.[at.id]||at.getTelemetry(),l=i.telemetry?.[G.id]||G.getTelemetry();if(t&&o&&o.mArr&&o.bArr){let{mArr:e,bArr:t,rArr:n}=o,r=[];for(let e=0;e<s.bodyCount;e+=1){let n=e*32,i=Math.max(0,Math.min(1,t[n+25])),a=i>=.05?t[n+3]:0,o=a>0?t[n+8]/a:0,s=a>0?t[n+9]/a:0,c=a>0?t[n+10]/a:0,l=t[n+4],u=t[n+5],d=t[n+6],f=t[n+7],p=t[n+12],m=t[n+13],h=t[n+14],g=Math.max(1e-5,t[n+16]),_=Math.max(1e-5,t[n+17]),v=Math.max(1e-5,t[n+18]),y=2*(-u*h+d*m),b=2*(-d*p+l*h),x=2*(-l*m+u*p),S=(p+f*y+(-u*x+d*b))/g,C=(m+f*b+(-d*y+l*x))/_,w=(h+f*x+(-l*b+u*y))/v,T=2*(u*w-d*C),E=2*(d*S-l*w),D=2*(l*C-u*S),O=S+f*T+(u*D-d*E),k=C+f*E+(d*T-l*D),A=w+f*D+(l*E-u*T);r.push({bodyIdx:e,pos:[t[n+0],t[n+1],t[n+2]],quat:[l,u,d,f],vel:[o,s,c],omega:a>0?[O,k,A]:[0,0,0],tempK:t[n+24],intactFrac:i,meltFrac:1-i,emTorqueNm:t[n+28],fsiForceN:t[n+29]})}ct={schema:Yt,simTimeS:Ge,stepCount:H,bodyCount:s.bodyCount,subCount:s.subCount,totalKeJ:e[0]+(c?.kineticEnergyJ||0),maxSpeedMS:e[1],maxOmegaRadS:e[2],maxSolidTempK:Math.max(e[3],c?.maxTempK||0),emPeakJ:e[4],emPeakBT:e[5],emLorentzTorqueNm:e[6],fusionPowerW:e[7],fvmPeakPressurePa:e[8],fvmPeakTempK:e[9],fvmCombustionPowerW:Math.max(e[10],l?.combustionPowerW||0),fvmFsiForceN:e[11],nucPeakPhi2:e[12],nucFissionPowerW:e[13],nucPeakKInf:e[14],contactCount:Math.round(e[15]),totalHeatPowerW:e[16],activePhysics:s.activePhysics,eshkolReceipt:pe(n,{enabled:a}),mpm:c,chemistry:l,bodies:r}}return ct}function dt(){if(W)return;U+=1,Ge=0,H=0,E.resetClock(),e.queue.writeBuffer(P,0,s.bodiesPacked),e.queue.writeBuffer(F,0,s.subsPacked),e.queue.writeBuffer(L,0,new Uint32Array(4)),e.queue.writeBuffer(E.fluidBufA,0,f),e.queue.writeBuffer(E.fluidBufB,0,f),e.queue.writeBuffer(E.emBufA,0,p),e.queue.writeBuffer(E.neutronBufA,0,m),e.queue.writeBuffer(E.neutronBufB,0,m),e.queue.writeBuffer(E.wrenchBuf,0,new Uint32Array(Math.max(1,s.bodyCount)*Qt)),e.queue.writeBuffer(_e,0,new Uint32Array(te)),typeof tt.resetPotentials==`function`&&tt.resetPotentials(),typeof G.resetStats==`function`&&G.resetStats();let t=E.mpmCapacity;E.hasMpm&&t>0&&(e.queue.writeBuffer(E.mpmHeaderBuf,0,new Uint32Array([h.initCount>>>0,t>>>0,0,0])),e.queue.writeBuffer(E.mpmParticlesBuf,0,new Float32Array(t*32)),e.queue.writeBuffer(E.mpmMetaBuf,0,new Uint32Array(t*4)),e.queue.writeBuffer(E.mpmGeomBuf,0,new Float32Array(t*8)),h.initCount>0&&(e.queue.writeBuffer(E.mpmParticlesBuf,0,h.particlesInit),e.queue.writeBuffer(E.mpmMetaBuf,0,h.metaInit),e.queue.writeBuffer(E.mpmGeomBuf,0,h.geomInit)),h.bondCount>0&&e.queue.writeBuffer(E.mpmBondsBuf,0,h.bondsInit)),ct=st()}let ft=[j,M,N,P,F,ee,L,R,z,ne,re,oe,se,le,fe,me,_e,ve];function pt(){if(!W){W=!0,xe.dispose(),$e.dispose(),E.dispose();for(let e of ft)try{e.destroy()}catch{}}}return{schema:Yt,moduleId:Xt,compiled:s,world:E,lawGraph:$e,get bodiesBuf(){return P},get subsBuf(){return F},get matBuf(){return N},get voxBuf(){return E.solidVoxelBuf},get emBuf(){return E.emBufA},get fluidBuf(){return E.fluidReadBuf},get neutronBuf(){return E.neutronBufA},get simTimeS(){return Ge},get stepCount(){return H},getTelemetry:()=>ct,setInteraction:lt,step:ut,reset:dt,dispose:pt}}function dn(e=j){return!e||typeof e.registerModule!=`function`?null:typeof e.hasModule==`function`&&e.hasModule(`workshop-emergent-multiphysics@1`)?e.resolveModule(`workshop-emergent-multiphysics@1`)?.descriptor||null:e.registerModule({methodId:Xt,scaleRangeM:[.01,20],kernel:{sourceModule:`src/runtime/unified/workshopMultiphysicsGpu.js`,entryPoint:`predict_bodies_se3`,workgroupSize:64},stateLayout:{tensorId:`workshop_bodies`,dtype:`f32`,layout:`interleaved`,strideElements:32,strideBytes:128,fields:[`pos_m`,`quat`,`lin_mom_drag`,`ang_mom_drag`,`inertia_r`,`info`,`thermo`,`diag`]},async stepCapsule(e,t={}){let n=e?.input?.assembly||{parts:[]},r=Number(e?.input?.dt)||1/60;if(!t.device){let e=mt(n);return{schema:Yt,compiledBodies:e.bodyCount,activePhysics:e.activePhysics,scientificValidation:!1}}let i=un(t.device,n);try{return await i.step(r,{readTelemetry:!0})}finally{i.dispose()}}})}var fn=`ulg.workshop.eshkol-distilled-closure.v1`,pn=Object.freeze([`temperatureK`,`initialOmegaRadS`]);function mn(e,t,n){let r=e.length;if(r===0)return 0;if(r===1)return t[0];let i=0,a=0;for(let o=0;o<r;o+=1){let s=n-e[o];if(Math.abs(s)<1e-12)return t[o];let c=(o===0||o===r-1?.5:1)*(o%2==0?1:-1)/s;i+=c*t[o],a+=c}return a===0?t[0]:i/a}async function hn(e,t,{axisName:n=`temperatureK`,axisUnit:r=`K`,range:i=[300,900],sampleCount:c=5,stepsPerSample:l=8,dtFrame:u=1/60,degree:d=4,observable:f=`auto`,signal:m=null}={}){let h=G(t);if(!pn.includes(n))throw RangeError(`Unsupported Eshkol distillation axis "${n}" (supported: ${pn.join(`, `)})`);let g=()=>{if(m?.aborted){let e=Error(`Eshkol distillation aborted`);throw e.name=`AbortError`,e}};g();let _=it(h),v=p(JSON.stringify({environment:_.environment,parts:_.parts}),`ws-geom`),y=Ge[h.environment]?.ambientPressurePa??101325,b=Array.isArray(i)?H(i[0]):null,x=Array.isArray(i)?H(i[1]):null,S=b===null?n===`temperatureK`?300:0:b,C=x===null?n===`temperatureK`?900:12:x,w=Math.min(S,C),T=Math.max(w+.001,Math.max(S,C)),E=Math.max(3,Math.min(9,Math.trunc(Number(c)||5)));async function D(t,r){g();let i=un(e,G({..._,parts:_.parts.map(e=>n===`temperatureK`?{...e,tempK:t}:e.isStatic?e:{...e,initAngVel:[0,0,t]})}),{gridDims:[20,14,20],substepsPerFrame:2,ppfIterations:8,label:`ulg-ws-distill-${r}`}),a=null;try{for(let e=0;e<l;e+=1)g(),a=await i.step(u,{readTelemetry:e===l-1})}finally{i.dispose()}return g(),a}let O=[];for(let e=0;e<E;e+=1){let t=Math.PI*(1-e/Math.max(1,E-1));O.push(.5*(w+T)+.5*(T-w)*Math.cos(t))}let k=[];for(let e=0;e<O.length;e+=1)k.push({x:O[e],tel:await D(O[e],`train-${e}`)});let A=[w+.31*(T-w),w+.69*(T-w)],j=[];for(let e=0;e<A.length;e+=1)j.push({x:A[e],tel:await D(A[e],`holdout-${e}`)});let M=f,N=`W`;if(M===`auto`){let e=Math.max(...k.map(e=>e.tel?.nucFissionPowerW||0)),t=Math.max(...k.map(e=>e.tel?.fusionPowerW||0)),n=Math.max(...k.map(e=>e.tel?.emLorentzTorqueNm||0)),r=Math.max(...k.map(e=>(e.tel?.fvmPeakPressurePa||0)-y));e>10?(M=`nucFissionPowerW`,N=`W`):t>10?(M=`fusionPowerW`,N=`W`):n>1e-4?(M=`emLorentzTorqueNm`,N=`N*m`):r>1e3?(M=`fvmPeakPressurePa`,N=`Pa`):(M=`totalKeJ`,N=`J`)}else N=M.endsWith(`Pa`)?`Pa`:M.endsWith(`Nm`)?`N*m`:M.endsWith(`J`)?`J`:`W`;let P=k.map(e=>Number(e.tel?.[M])||0),F=j.map(e=>Number(e.tel?.[M])||0),I=`workshop-distilled:${h.id}:${M}`,ee=a({id:I,version:`1.0.0`,inputs:[{name:n,unit:r}],output:{name:M,unit:N},parameters:{geometryFingerprint:v,stepsPerSample:l},envelope:{phase:`emergent-multiphysics`,ranges:{[n]:[w,T]},...n===`temperatureK`?{temperatureRangeK:[w,T]}:{}},fallbackPolicy:o.STRICT,sourceMethod:`gpu-first-principles-multiphysics-distillation`,eshkolBody:`(define (${I.replace(/[^a-zA-Z0-9_-]/g,`-`)} ${n}) (gpu-multiphysics-observed ${M} ${n}))`,evaluate(e){return mn(O,P,Number(e[n]))}}),L=Math.max(2,Math.min(E-1,Math.trunc(Number(d)||E-1))),R=s(ee,{representation:`chebyshev`,box:[[w,T]],degrees:[L],relativeTolerance:.25,heldOutPerAxis:4}),z=0,te=1e-6,ne=[...O.map((e,t)=>({x:e,y:P[t]})),...A.map((e,t)=>({x:e,y:F[t]}))];for(let e of ne){let t=R.evaluateHost([e.x]),n=t?.ok?Number(t.value):NaN,r=Number.isFinite(n)?Math.abs(n-e.y):1/0;r>z&&(z=r),Math.abs(e.y)>te&&(te=Math.abs(e.y))}let re=z/te;return Object.freeze({schema:fn,lawId:I,sourceHash:R.sourceHash,domainHash:R.domainHash,invalidationKey:R.invalidationKey,geometryFingerprint:v,axisName:n,axisUnit:r,observable:M,outputUnit:N,validityBox:Object.freeze([w,T]),degree:L,observedSamples:Object.freeze(O.map((e,t)=>Object.freeze({x:e,y:P[t]}))),heldOutSamples:Object.freeze(A.map((e,t)=>Object.freeze({x:e,y:F[t]}))),coefficients:Object.freeze(Array.from(R.responseFunction.coefficients||[])),packedGpuTable:Object.freeze(Array.from(R.packed?.data||[])),maxAbsError:z,maxRelError:re,certifiedWithinTolerance:Number.isFinite(re)&&re<=.25,fallbackPolicy:o.STRICT,scientificValidation:!1,distilledAtIso:new Date().toISOString()})}var gn=`ulg.workshop.webgpu-renderer.v1`;function _n(e){let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]}function vn(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function yn(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]}function bn(e){let t=new Float32Array(16),n=e[0],r=e[1],i=e[2],a=e[3],o=e[4],s=e[5],c=e[6],l=e[7],u=e[8],d=e[9],f=e[10],p=e[11],m=e[12],h=e[13],g=e[14],_=e[15],v=n*s-r*o,y=n*c-i*o,b=n*l-a*o,x=r*c-i*s,S=r*l-a*s,C=i*l-a*c,w=u*h-d*m,T=u*g-f*m,E=u*_-p*m,D=d*g-f*h,O=d*_-p*h,k=f*_-p*g,A=v*k-y*O+b*D+x*E-S*T+C*w;return Math.abs(A)<1e-12?t:(A=1/A,t[0]=(s*k-c*O+l*D)*A,t[1]=(i*O-r*k-a*D)*A,t[2]=(h*C-g*S+_*x)*A,t[3]=(f*S-d*C-p*x)*A,t[4]=(c*E-o*k-l*T)*A,t[5]=(n*k-i*E+a*T)*A,t[6]=(g*b-m*C-_*y)*A,t[7]=(u*C-f*b+p*y)*A,t[8]=(o*O-s*E+l*w)*A,t[9]=(r*E-n*O-a*w)*A,t[10]=(m*S-h*b+_*v)*A,t[11]=(d*b-u*S-p*v)*A,t[12]=(s*T-o*D-c*w)*A,t[13]=(n*D-r*T+i*w)*A,t[14]=(h*y-m*x-g*v)*A,t[15]=(u*x-d*y+f*v)*A,t)}function xn(e,t){let n=Math.max(-1.52,Math.min(1.52,Number.isFinite(e.pitch)?e.pitch:.42)),r=Number.isFinite(e.yaw)?e.yaw:.62,i=Math.max(.25,Number.isFinite(e.distance)?e.distance:2.65),a=Math.cos(r),o=Math.sin(r),s=Math.cos(n),c=Math.sin(n),l=[e.target[0]+i*s*o,e.target[1]+i*c,e.target[2]+i*s*a],u=_n([e.target[0]-l[0],e.target[1]-l[1],e.target[2]-l[2]]),d=vn(u,[0,1,0]),f=Math.hypot(d[0],d[1],d[2])>1e-5?_n(d):_n([a,0,-o]),p=vn(f,u),m=new Float32Array([f[0],p[0],-u[0],0,f[1],p[1],-u[1],0,f[2],p[2],-u[2],0,-yn(f,l),-yn(p,l),yn(u,l),1]),h=.04,g=1/Math.tan(.72*.5),_=1/(h-80),v=new Float32Array([g/Math.max(.2,t),0,0,0,0,g,0,0,0,0,80*_,-1,0,0,h*80*_,0]),y=new Float32Array(16);for(let e=0;e<4;e+=1)for(let t=0;t<4;t+=1)y[e*4+t]=v[0+t]*m[e*4+0]+v[4+t]*m[e*4+1]+v[8+t]*m[e*4+2]+v[12+t]*m[e*4+3];return{eye:l,vp:y,invVp:bn(y),right:f,up:p,forward:u}}function Sn(e,t,n,r){let{eye:i,invVp:a}=xn(e,t),o=e=>{let t=a[0]*n+a[4]*r+a[8]*e+a[12],i=a[1]*n+a[5]*r+a[9]*e+a[13],o=a[2]*n+a[6]*r+a[10]*e+a[14],s=a[3]*n+a[7]*r+a[11]*e+a[15]||1;return[t/s,i/s,o/s]},s=o(0),c=o(1);return{origin:i,dir:_n([c[0]-s[0],c[1]-s[1],c[2]-s[2]])}}function Cn(e){let t=e instanceof Uint16Array?e:new Uint16Array(e);if(t.length%2!=0){let e=new Uint16Array(t.length+1);return e.set(t),e[t.length]=t[t.length-1]||0,{indices:e,drawCount:t.length}}return{indices:t,drawCount:t.length}}function wn(){let e=[-1,-1,1,0,0,1,0,0,1,-1,1,0,0,1,0,0,1,1,1,0,0,1,0,0,-1,1,1,0,0,1,0,0,1,-1,-1,0,0,-1,0,0,-1,-1,-1,0,0,-1,0,0,-1,1,-1,0,0,-1,0,0,1,1,-1,0,0,-1,0,0,-1,1,1,0,1,0,0,0,1,1,1,0,1,0,0,0,1,1,-1,0,1,0,0,0,-1,1,-1,0,1,0,0,0,-1,-1,-1,0,-1,0,0,0,1,-1,-1,0,-1,0,0,0,1,-1,1,0,-1,0,0,0,-1,-1,1,0,-1,0,0,0,1,-1,1,1,0,0,0,0,1,-1,-1,1,0,0,0,0,1,1,-1,1,0,0,0,0,1,1,1,1,0,0,0,0,-1,-1,-1,-1,0,0,0,0,-1,-1,1,-1,0,0,0,0,-1,1,1,-1,0,0,0,0,-1,1,-1,-1,0,0,0,0],t=Cn([0,1,2,0,2,3,4,5,6,4,6,7,8,9,10,8,10,11,12,13,14,12,14,15,16,17,18,16,18,19,20,21,22,20,22,23]);return{vertices:new Float32Array(e),indices:t.indices,drawCount:t.drawCount}}function Tn(e=24){let t=[],n=[];t.push(0,1,0,0,1,0,0,0);for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2;t.push(Math.sin(r),1,Math.cos(r),0,1,0,0,0)}for(let t=0;t<e;t+=1)n.push(0,t+1,(t+1)%e+1);let r=t.length/8;t.push(0,-1,0,0,-1,0,0,0);for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2;t.push(Math.sin(r),-1,Math.cos(r),0,-1,0,0,0)}for(let t=0;t<e;t+=1)n.push(r,r+(t+1)%e+1,r+t+1);let i=t.length/8;for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,1,a,i,0,a,0,0,i,-1,a,i,0,a,0,0)}for(let t=0;t<e;t+=1){let e=i+t*2;n.push(e,e+1,e+3,e,e+3,e+2)}let a=Cn(n);return{vertices:new Float32Array(t),indices:a.indices,drawCount:a.drawCount}}function En(e=20,t=14){let n=[],r=[];for(let r=0;r<=t;r+=1){let i=r/t*Math.PI;for(let t=0;t<=e;t+=1){let r=t/e*Math.PI*2,a=-Math.sin(i)*Math.cos(r),o=Math.cos(i),s=Math.sin(i)*Math.sin(r);n.push(a,o,s,a,o,s,0,0)}}let i=e+1;for(let n=0;n<t;n+=1)for(let a=0;a<e;a+=1){let e=n*i+a,o=e+1,s=e+i,c=s+1;n!==0&&r.push(e,c,o),n!==t-1&&r.push(e,s,c)}let a=Cn(r);return{vertices:new Float32Array(n),indices:a.indices,drawCount:a.drawCount}}function Dn(e=28){let t=[],n=[];for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,1,a,i,0,a,0,0,i,-1,a,i,0,a,0,0)}for(let t=0;t<e;t+=1){let e=0+t*2;n.push(e,e+1,e+3,e,e+3,e+2)}let r=t.length/8;for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,1,a,-i,0,-a,1,0,i,-1,a,-i,0,-a,1,0)}for(let t=0;t<e;t+=1){let e=r+t*2;n.push(e,e+3,e+1,e,e+2,e+3)}let i=t.length/8;for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,1,a,0,1,0,0,0,i,1,a,0,1,0,1,0)}for(let t=0;t<e;t+=1){let e=i+t*2;n.push(e,e+2,e+3,e,e+3,e+1)}let a=t.length/8;for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,-1,a,0,-1,0,0,0,i,-1,a,0,-1,0,1,0)}for(let t=0;t<e;t+=1){let e=a+t*2;n.push(e,e+3,e+2,e,e+1,e+3)}let o=Cn(n);return{vertices:new Float32Array(t),indices:o.indices,drawCount:o.drawCount}}function On(e=24){let t=[],n=[];t.push(0,-1,0,0,-1,0,0,0);for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2;t.push(Math.sin(r),-1,Math.cos(r),0,-1,0,0,0)}for(let t=0;t<e;t+=1)n.push(0,(t+1)%e+1,t+1);let r=t.length/8,i=1/Math.sqrt(5),a=2/Math.sqrt(5);for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,o=Math.sin(r),s=Math.cos(r);t.push(0,1,0,o*a,i,s*a,0,0,o,-1,s,o*a,i,s*a,0,0)}for(let t=0;t<e;t+=1){let e=r+t*2;n.push(e,e+1,e+3)}let o=Cn(n);return{vertices:new Float32Array(t),indices:o.indices,drawCount:o.drawCount}}function kn(e=28,t=16){let n=[],r=[];for(let r=0;r<=e;r+=1){let i=r/e*Math.PI*2,a=Math.cos(i),o=Math.sin(i);for(let e=0;e<=t;e+=1){let r=e/t*Math.PI*2,i=Math.cos(r),s=Math.sin(r);n.push(a,0,o,i*a,s,i*o,0,0)}}let i=t+1;for(let n=0;n<e;n+=1)for(let e=0;e<t;e+=1){let t=n*i+e,a=t+1,o=t+i,s=o+1;r.push(t,o,a,a,o,s)}let a=Cn(r);return{vertices:new Float32Array(n),indices:a.indices,drawCount:a.drawCount}}function An(e=12){let t=zt(e,1),n=t.length,r=[],i=[];r.push(0,1,0,0,1,0,0,0);for(let e=0;e<n;e+=1)r.push(t[e][0],1,t[e][1],0,1,0,0,0);for(let e=0;e<n;e+=1)i.push(0,e+1,(e+1)%n+1);let a=r.length/8;r.push(0,-1,0,0,-1,0,0,0);for(let e=0;e<n;e+=1)r.push(t[e][0],-1,t[e][1],0,-1,0,0,0);for(let e=0;e<n;e+=1)i.push(a,a+(e+1)%n+1,a+e+1);for(let e=0;e<n;e+=1){let a=t[e][0],o=t[e][1],s=t[(e+1)%n][0],c=t[(e+1)%n][1],l=s-a,[u,d,f]=_n([-(c-o),0,l]),p=r.length/8;r.push(a,1,o,u,d,f,0,0),r.push(a,-1,o,u,d,f,0,0),r.push(s,-1,c,u,d,f,0,0),r.push(s,1,c,u,d,f,0,0),i.push(p,p+1,p+2,p,p+2,p+3)}let o=Cn(i);return{vertices:new Float32Array(r),indices:o.indices,drawCount:o.drawCount}}function jn(){return wn()}function Mn(){let e=[],t=[],n=(t,n,r,i,a,o,s,c)=>{let l=e.length/8;return e.push(t,n,r,i,a,o,s,c),l},r=(r,i,a,o)=>{let s=.015,c=.315,l=.46,u=.044,d=(e,t,n,r)=>[i[0]*e+(a[0]*n+o[0]*r)*t,i[1]*e+(a[1]*n+o[1]*r)*t,i[2]*e+(a[2]*n+o[2]*r)*t],f=e.length/8;for(let e=0;e<=12;e+=1){let t=e/12*Math.PI*2,i=Math.cos(t),c=Math.sin(t),l=[a[0]*i+o[0]*c,a[1]*i+o[1]*c,a[2]*i+o[2]*c],u=d(.028,s,i,c),f=d(.33,s,i,c);n(u[0],u[1],u[2],l[0],l[1],l[2],r,0),n(f[0],f[1],f[2],l[0],l[1],l[2],r,0)}for(let e=0;e<12;e+=1){let n=f+e*2;t.push(n,n+2,n+3,n,n+3,n+1)}let p=l-c,m=1/Math.hypot(p,u),h=[i[0]*l,i[1]*l,i[2]*l];for(let e=0;e<12;e+=1){let s=e/12*Math.PI*2,l=(e+1)/12*Math.PI*2,f=.5*(s+l),g=Math.cos(s),_=Math.sin(s),v=Math.cos(l),y=Math.sin(l),b=Math.cos(f),x=Math.sin(f),S=d(c,u,g,_),C=d(c,u,v,y),w=[((a[0]*g+o[0]*_)*p+i[0]*u)*m,((a[1]*g+o[1]*_)*p+i[1]*u)*m,((a[2]*g+o[2]*_)*p+i[2]*u)*m],T=[((a[0]*v+o[0]*y)*p+i[0]*u)*m,((a[1]*v+o[1]*y)*p+i[1]*u)*m,((a[2]*v+o[2]*y)*p+i[2]*u)*m],E=[((a[0]*b+o[0]*x)*p+i[0]*u)*m,((a[1]*b+o[1]*x)*p+i[1]*u)*m,((a[2]*b+o[2]*x)*p+i[2]*u)*m],D=n(S[0],S[1],S[2],w[0],w[1],w[2],r,1),O=n(C[0],C[1],C[2],T[0],T[1],T[2],r,1),k=n(h[0],h[1],h[2],E[0],E[1],E[2],r,1);t.push(D,O,k)}let g=n(i[0]*c,i[1]*c,i[2]*c,-i[0],-i[1],-i[2],r,1),_=e.length/8;for(let e=0;e<12;e+=1){let t=e/12*Math.PI*2,a=d(c,u,Math.cos(t),Math.sin(t));n(a[0],a[1],a[2],-i[0],-i[1],-i[2],r,1)}for(let e=0;e<12;e+=1)t.push(g,_+(e+1)%12,_+e)};r(0,[1,0,0],[0,1,0],[0,0,1]),r(1,[0,1,0],[0,0,1],[1,0,0]),r(2,[0,0,1],[1,0,0],[0,1,0]);let i=.03,a=wn(),o=e.length/8;for(let t=0;t<a.vertices.length;t+=8)e.push(a.vertices[t]*i,a.vertices[t+1]*i,a.vertices[t+2]*i,a.vertices[t+3],a.vertices[t+4],a.vertices[t+5],3,0);for(let e=0;e<a.drawCount;e+=1)t.push(o+a.indices[e]);let s=Cn(t);return{vertices:new Float32Array(e),indices:s.indices,drawCount:s.drawCount}}function Nn(){let e=[],t=[],n=n=>{let r=.013,i=e.length/8;for(let t=0;t<=24;t+=1){let i=t/24*Math.PI*2,a=Math.cos(i),o=Math.sin(i);for(let t=0;t<=8;t+=1){let i=t/8*Math.PI*2,s=Math.cos(i),c=Math.sin(i),l=.23+r*s,u=l*a,d=r*c,f=l*o,p=s*a,m=c,h=s*o;n?e.push(u,d,f,p,m,h,0,0):e.push(u,f,d,p,h,m,0,0)}}for(let e=0;e<24;e+=1)for(let n=0;n<8;n+=1){let r=i+e*9+n,a=r+9;t.push(r,a,a+1,r,a+1,r+1)}};n(!0),n(!1);let r=En(12,8),i=e.length/8,a=.052;for(let t=0;t<r.vertices.length;t+=8)e.push(r.vertices[t]*a,r.vertices[t+1]*a,r.vertices[t+2]*a,r.vertices[t+3],r.vertices[t+4],r.vertices[t+5],1,0);for(let e=0;e<r.drawCount;e+=1)t.push(i+r.indices[e]);let o=Cn(t);return{vertices:new Float32Array(e),indices:o.indices,drawCount:o.drawCount}}var Pn=`
struct FrameUniforms {
  vp: mat4x4<f32>,
  inv_vp: mat4x4<f32>,
  eye_time: vec4<f32>,     // xyz = eye, w = sim_time
  light_dir: vec4<f32>,    // xyz = sun dir, w = light_theme (0 dark, 1 paper light)
  grid_dims: vec4<u32>,    // xyz = nx, ny, nz, w = cell_count
  domain_min: vec4<f32>,   // xyz = minM, w = overlay_mode (0=auto, 1=em, 2=fluid, 3=neutron, 4=off)
  domain_max: vec4<f32>,   // xyz = maxM, w = selected_sub_idx (-1 none)
  gizmo_pos: vec4<f32>,    // xyz = selected part world pos, w = gizmo_visible (0/1)
  cam_target: vec4<f32>,   // xyz = camera target world pos (translation-invariant floor center), w = gizmo_hover_axis (-1 none, 0/1/2)
  tool_ind: vec4<f32>,     // xyz = interactive tool world pos, w = tool_code (0 none, 1 grab, 2 torch, 3 cryo)
};
`,Fn=`
${Pn}
${we}
${D}

struct WorkshopBody {
  pos_m: vec4<f32>,
  quat: vec4<f32>,
  lin_mom_drag: vec4<f32>,
  ang_mom_drag: vec4<f32>,
  inertia_r: vec4<f32>,
  info: vec4<f32>,
  thermo: vec4<f32>,
  diag: vec4<f32>,
};

struct WorkshopSubPrim {
  lpos_shape: vec4<f32>,
  lquat: vec4<f32>,
  scale_inner: vec4<f32>,
  sub_meta: vec4<f32>,
  mag_curr: vec4<f32>,
  state: vec4<f32>,
};

@group(0) @binding(0) var<uniform> fr: FrameUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> subs: array<WorkshopSubPrim>;
@group(0) @binding(3) var<storage, read> mats: array<WorkshopMatRow>;
@group(0) @binding(4) var<storage, read> draw_list: array<u32>;

fn q_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {
  return vec4<f32>(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz));
}
fn q_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

struct VsIn {
  @location(0) pos: vec3<f32>,
  @location(1) norm: vec3<f32>,
  @location(2) tag: vec2<f32>,
};

struct VsOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) wpos: vec3<f32>,
  @location(1) wnorm: vec3<f32>,
  @location(2) @interpolate(flat) mat_idx: u32,
  @location(3) @interpolate(flat) temp_k: f32,
  @location(4) @interpolate(flat) selected: f32,
};

@vertex
fn vs_solid(in: VsIn, @builtin(instance_index) inst: u32) -> VsOut {
  let dl_len = max(1u, arrayLength(&draw_list));
  let sub_idx = min(draw_list[min(inst, dl_len - 1u)], max(1u, arrayLength(&subs)) - 1u);
  let s = subs[sub_idx];
  let bi = min(u32(max(0.0, round(s.sub_meta.x))), max(1u, arrayLength(&bodies)) - 1u);
  let b = bodies[bi];
  // Rigid bodies whose mass transferred to MLS-MPM molten continuum (intactFrac < 0.05) render strictly via UNIFIED_MELT_ISO_RENDER_WGSL!
  if (b.thermo.y < 0.05) {
    var hidden: VsOut;
    hidden.clip = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    hidden.wpos = vec3<f32>(0.0);
    hidden.wnorm = vec3<f32>(0.0, 1.0, 0.0);
    hidden.mat_idx = 0u;
    hidden.temp_k = 300.0;
    hidden.selected = 0.0;
    return hidden;
  }
  let wp_sub = b.pos_m.xyz + q_rot(b.quat, s.lpos_shape.xyz);
  let wq_sub = normalize(q_mul(b.quat, s.lquat));
  let sid = u32(round(s.lpos_shape.w));

  var wpos = wp_sub;
  var wnorm = vec3<f32>(0.0, 1.0, 0.0);

  if (sid == 5u) {
    // Exact parametric Torus matching sub_solid_sdf_local (R = 0.72*r_out, r_min = min(sc.y, 0.28*r_out))
    let r_out = 0.5 * (s.scale_inner.x + s.scale_inner.z);
    let r_maj = max(0.02, r_out * 0.72);
    let r_min = max(0.012, min(s.scale_inner.y, r_out * 0.28));
    let torus_p = in.pos * r_maj + in.norm * r_min;
    wpos = wp_sub + q_rot(wq_sub, torus_p);
    wnorm = normalize(q_rot(wq_sub, in.norm));
  } else {
    var lp = in.pos;
    // Scale inner bore vertices of Tube cleanly to exact per-instance innerRadiusRatio!
    if (sid == 3u && in.tag.x > 0.5) {
      let ir = clamp(s.scale_inner.w, 0.15, 0.92);
      lp = vec3<f32>(lp.x * ir, lp.y, lp.z * ir);
    }
    // Match exact isotropic physics radii (Sphere mean r; Cylinder/Tube/Cone/Gear mean XZ r) so visuals === SDF/inertia!
    var eff_sc = s.scale_inner.xyz;
    if (sid == 2u) {
      let r_sph = max(0.015, (eff_sc.x + eff_sc.y + eff_sc.z) * 0.333333);
      eff_sc = vec3<f32>(r_sph, r_sph, r_sph);
    } else if (sid == 1u || sid == 3u || sid == 4u || sid == 6u) {
      let r_xz = 0.5 * (eff_sc.x + eff_sc.z);
      eff_sc = vec3<f32>(r_xz, eff_sc.y, r_xz);
    }
    var scaled = lp * eff_sc;
    let inv_s = vec3<f32>(1.0) / max(eff_sc, vec3<f32>(1.0e-4));
    var n_loc = normalize(in.norm * inv_s);
    if (sid == 7u) {
      let cb = cos(0.45);
      let sb = sin(0.45);
      scaled = vec3<f32>(scaled.x * cb - scaled.z * sb, scaled.y, scaled.x * sb + scaled.z * cb);
      n_loc = vec3<f32>(n_loc.x * cb - n_loc.z * sb, n_loc.y, n_loc.x * sb + n_loc.z * cb);
    }
    wpos = wp_sub + q_rot(wq_sub, scaled);
    wnorm = normalize(q_rot(wq_sub, n_loc));
  }

  var out: VsOut;
  out.clip = fr.vp * vec4<f32>(wpos, 1.0);
  out.wpos = wpos;
  out.wnorm = wnorm;
  out.mat_idx = u32(max(0.0, round(s.sub_meta.y)));
  // Honest per-sub temperature tracking (preserves cryo Nb3Sn 4.2 K vs hot W vessel on same welded body!)
  out.temp_k = max(1.8, s.state.x + (b.thermo.x - s.state.y));
  out.selected = select(0.0, 1.0, i32(sub_idx) == i32(round(fr.domain_max.w)));
  return out;
}

@fragment
fn fs_solid(in: VsOut) -> @location(0) vec4<f32> {
  let max_m = max(1u, arrayLength(&mats)) - 1u;
  let m = mats[min(in.mat_idx, max_m)];
  let n = normalize(in.wnorm);
  let v = normalize(fr.eye_time.xyz - in.wpos);
  let l1 = normalize(fr.light_dir.xyz);
  let l2 = normalize(vec3<f32>(-0.65, 0.55, -0.52));
  let is_light = fr.light_dir.w > 0.5;

  let sky_zen = select(vec3<f32>(0.16, 0.24, 0.36), vec3<f32>(0.34, 0.44, 0.58), is_light);
  let sky_hor = select(vec3<f32>(0.08, 0.11, 0.16), vec3<f32>(0.46, 0.48, 0.48), is_light);
  let ground = select(vec3<f32>(0.04, 0.05, 0.06), vec3<f32>(0.16, 0.16, 0.15), is_light);

  let direct1 = ulg_pbr_direct(n, v, l1, m.pbr0.xyz, m.pbr1.xyz, m.pbr0.w, m.pbr1.w, vec3<f32>(2.85, 2.75, 2.55));
  let direct2 = ulg_pbr_direct(n, v, l2, m.pbr0.xyz, m.pbr1.xyz, m.pbr0.w, m.pbr1.w, vec3<f32>(0.95, 1.05, 1.25));
  let env = ulg_pbr_env_hemi(n, v, m.pbr0.xyz, m.pbr1.xyz, m.pbr0.w, m.pbr1.w, sky_zen, sky_hor, ground);
  let thermal_em = ulg_thermal_emission_lin(in.temp_k, m.optics.y);

  var col = direct1 + direct2 + env + thermal_em;
  if (in.selected > 0.5) {
    let rim = pow(clamp(1.0 - max(0.0, dot(n, v)), 0.0, 1.0), 2.0);
    if (is_light) {
      col = mix(col, vec3<f32>(0.02, 0.36, 0.78), 0.28 + 0.52 * rim);
    } else {
      col = col + vec3<f32>(0.22, 0.65, 1.0) * (0.28 + 1.15 * rim);
    }
  }
  let mapped = ulg_linear_to_srgb(ulg_aces_filmic(col));
  let alpha = select(1.0, clamp(1.0 - m.optics.y * 0.48, 0.45, 0.96), m.optics.y > 0.05);
  return vec4<f32>(mapped, alpha);
}
`,In=`
${Pn}
${D}

@group(0) @binding(0) var<uniform> fr: FrameUniforms;

struct BgOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) ndc: vec2<f32>,
};

@vertex
fn vs_bg(@builtin(vertex_index) vid: u32) -> BgOut {
  let pts = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: BgOut;
  out.clip = vec4<f32>(pts[vid], 0.9999, 1.0);
  out.ndc = pts[vid];
  return out;
}

@fragment
fn fs_bg(in: BgOut) -> @location(0) vec4<f32> {
  let is_light = fr.light_dir.w > 0.5;
  let t = clamp(in.ndc.y * 0.5 + 0.5, 0.0, 1.0);
  let bot = select(vec3<f32>(0.035, 0.045, 0.065), vec3<f32>(0.86, 0.84, 0.80), is_light);
  let top = select(vec3<f32>(0.085, 0.12, 0.19), vec3<f32>(0.96, 0.95, 0.92), is_light);
  return vec4<f32>(mix(bot, top, t), 1.0);
}

struct FlOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) wpos: vec3<f32>,
};

@vertex
fn vs_floor(@builtin(vertex_index) vid: u32) -> FlOut {
  let pts = array<vec2<f32>, 6>(
    vec2<f32>(-18.0, -18.0), vec2<f32>(18.0, -18.0), vec2<f32>(18.0, 18.0),
    vec2<f32>(-18.0, -18.0), vec2<f32>(18.0, 18.0), vec2<f32>(-18.0, 18.0)
  );
  // Translation-invariant floor centered beneath active camera target!
  let p = vec3<f32>(pts[vid].x + fr.cam_target.x, 0.0, pts[vid].y + fr.cam_target.z);
  var out: FlOut;
  out.clip = fr.vp * vec4<f32>(p, 1.0);
  out.wpos = p;
  return out;
}

@fragment
fn fs_floor(in: FlOut) -> @location(0) vec4<f32> {
  let is_light = fr.light_dir.w > 0.5;
  let p = in.wpos.xz;
  let dist = length(p - fr.cam_target.xz);
  let fade = clamp(1.0 - dist / 16.0, 0.0, 1.0);
  // Crisp anti-aliased metric lab grid (0.20 m minor, 1.0 m major)
  let g_min = abs(fract(p * 5.0 - 0.5) - 0.5) / max(vec2<f32>(1e-4), fwidth(p * 5.0));
  let line_min = 1.0 - clamp(min(g_min.x, g_min.y), 0.0, 1.0);
  let g_maj = abs(fract(p - 0.5) - 0.5) / max(vec2<f32>(1e-4), fwidth(p));
  let line_maj = 1.0 - clamp(min(g_maj.x, g_maj.y), 0.0, 1.0);

  let base_lin = select(vec3<f32>(0.008, 0.011, 0.017), vec3<f32>(0.68, 0.66, 0.60), is_light);
  let minor_lin = select(vec3<f32>(0.022, 0.036, 0.058), vec3<f32>(0.48, 0.47, 0.42), is_light);
  let major_lin = select(vec3<f32>(0.065, 0.13, 0.24), vec3<f32>(0.22, 0.27, 0.34), is_light);
  var col_lin = mix(base_lin, minor_lin, line_min * 0.48 * fade);
  col_lin = mix(col_lin, major_lin, line_maj * 0.78 * fade);
  let ax_x = 1.0 - smoothstep(0.008, 0.025, abs(p.y));
  let ax_z = 1.0 - smoothstep(0.008, 0.025, abs(p.x));
  col_lin = mix(col_lin, vec3<f32>(0.45, 0.06, 0.06), ax_x * 0.45 * fade);
  col_lin = mix(col_lin, vec3<f32>(0.06, 0.18, 0.52), ax_z * 0.45 * fade);
  return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(col_lin)), 1.0);
}
`,Ln=`
${Pn}
${D}
${N}
${ee}
${L}

@group(0) @binding(0) var<uniform> fr: FrameUniforms;
@group(0) @binding(1) var<storage, read> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(2) var<storage, read> em_cells: array<UnifiedEmCell>;
@group(0) @binding(3) var<storage, read> n_cells: array<UnifiedNeutronCell>;
@group(0) @binding(4) var depth_tex: texture_depth_2d;

struct VolOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) ndc: vec2<f32>,
};

@vertex
fn vs_vol(@builtin(vertex_index) vid: u32) -> VolOut {
  let pts = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: VolOut;
  out.clip = vec4<f32>(pts[vid], 0.0, 1.0);
  out.ndc = pts[vid];
  return out;
}

fn unproj(ndc: vec2<f32>, z: f32) -> vec3<f32> {
  let h = fr.inv_vp * vec4<f32>(ndc, z, 1.0);
  return h.xyz / max(1.0e-6, abs(h.w)) * select(-1.0, 1.0, h.w >= 0.0);
}

@fragment
fn fs_vol(in: VolOut) -> @location(0) vec4<f32> {
  let mode = u32(round(fr.domain_min.w));
  if (mode >= 4u) { discard; }
  let ro = fr.eye_time.xyz;
  let p_near = unproj(in.ndc, 0.0);
  let p_far = unproj(in.ndc, 1.0);
  let rd = normalize(p_far - p_near);

  let bmin = fr.domain_min.xyz;
  let bmax = fr.domain_max.xyz;
  let inv_rd = vec3<f32>(1.0) / select(rd, vec3<f32>(1.0e-6), abs(rd) < vec3<f32>(1.0e-6));
  let t0 = (bmin - ro) * inv_rd;
  let t1 = (bmax - ro) * inv_rd;
  let tmin = max(max(min(t0.x, t1.x), min(t0.y, t1.y)), max(min(t0.z, t1.z), 0.02));
  var tmax = min(min(max(t0.x, t1.x), max(t0.y, t1.y)), max(t0.z, t1.z));

  // Clip ray against opaque solid & floor depth buffer so volumetric fields NEVER X-ray through opaque walls!
  let dims = textureDimensions(depth_tex);
  let pix = clamp(vec2<i32>(in.clip.xy), vec2<i32>(0), vec2<i32>(dims) - vec2<i32>(1));
  let scene_z = textureLoad(depth_tex, pix, 0);
  if (scene_z < 0.9998) {
    let p_hit = unproj(in.ndc, scene_z);
    let t_scene = dot(p_hit - ro, rd);
    tmax = min(tmax, t_scene + 0.015);
  }
  if (tmax <= tmin) { discard; }

  let nx = fr.grid_dims.x; let ny = fr.grid_dims.y; let nz = fr.grid_dims.z;
  let span = max(vec3<f32>(1.0e-4), bmax - bmin);
  let steps = 32u;
  let dt = (tmax - tmin) / f32(steps);
  var accum = vec3<f32>(0.0);
  var alpha_acc = 0.0;

  for (var s = 0u; s < steps; s = s + 1u) {
    let p = ro + rd * (tmin + (f32(s) + 0.5) * dt);
    let uvw = clamp((p - bmin) / span, vec3<f32>(0.0), vec3<f32>(0.999));
    let ix = u32(uvw.x * f32(nx));
    let iy = u32(uvw.y * f32(ny));
    let iz = u32(uvw.z * f32(nz));
    let idx = (iz * ny + iy) * nx + ix;

    var emit = vec3<f32>(0.0);
    var dens = 0.0;

    // 1. EM Current |J|, Magnetic |B|, & D-T Plasma Glow (linear radiance)
    if (mode == 0u || mode == 1u) {
      let ec = em_cells[idx];
      let j_mag = length(ec.j_eta.xyz);
      let b_mag = length(ec.b_psi.xyz);
      if (j_mag > 15.0) {
        let jf = clamp(log(1.0 + j_mag * 0.002) * 0.35, 0.0, 1.0);
        emit += vec3<f32>(0.06, 0.72, 1.35) * jf;
        dens += jf * 0.14;
      }
      if (mode == 1u && b_mag > 0.04) {
        let bf = clamp(b_mag * 0.45, 0.0, 1.0);
        emit += vec3<f32>(0.42, 0.14, 1.15) * bf;
        dens += bf * 0.09;
      }
      if (ec.te_ti.z > 1.0e18 && ec.te_ti.y > 500.0) {
        let pf = clamp(ec.te_ti.y / 12000.0, 0.05, 1.5);
        emit += vec3<f32>(1.65, 0.24, 1.15) * pf;
        dens += pf * 0.32;
      }
    }

    // 2. Fluid Steam & Exothermic Combustion Flame Plumes
    if (mode == 0u || mode == 2u) {
      let fc = fluid_cells[idx];
      if (fc.prim.w > 0.5) {
        if (fc.aux.w > 5.0e3 || fc.prim.y > 850.0) {
          let ff = clamp((fc.prim.y - 680.0) / 1400.0, 0.0, 1.2);
          emit += vec3<f32>(1.85, 0.46, 0.04) * ff;
          dens += ff * 0.28;
        } else if (fc.prim.z > 0.08 && fc.prim.y > 365.0) {
          let sf = clamp(fc.prim.z * 0.75, 0.0, 0.85);
          emit += vec3<f32>(0.72, 0.84, 0.96) * sf;
          dens += sf * 0.16;
        }
      }
    }

    // 3. Cherenkov / Thermal Neutron Flux Glow
    if (mode == 0u || mode == 3u) {
      let nc = n_cells[idx];
      if (nc.phi_p.y > 1.0e14) {
        let nf = clamp(log(nc.phi_p.y / 1.0e14) * 0.22, 0.0, 1.0);
        emit += vec3<f32>(0.04, 0.32, 1.65) * nf;
        dens += nf * 0.24;
      }
    }

    let step_a = clamp(dens * dt * 2.2, 0.0, 0.55);
    accum += (1.0 - alpha_acc) * emit * step_a;
    alpha_acc += (1.0 - alpha_acc) * step_a;
    if (alpha_acc > 0.92) { break; }
  }
  if (alpha_acc < 0.008) { discard; }
  // Tonemap linear volume radiance with canonical ACES + sRGB and output clean premultiplied alpha!
  let avg_lin = accum / max(1.0e-4, alpha_acc);
  let mapped = ulg_linear_to_srgb(ulg_aces_filmic(avg_lin));
  let a_out = clamp(alpha_acc, 0.0, 0.82);
  return vec4<f32>(mapped * a_out, a_out);
}
`,Rn=`
${Pn}

@group(0) @binding(0) var<uniform> fr: FrameUniforms;

struct GIn {
  @location(0) pos: vec3<f32>,
  @location(1) norm: vec3<f32>,
  @location(2) tag: vec2<f32>,
};

struct GOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) wnorm: vec3<f32>,
  @location(1) @interpolate(flat) tag_x: f32,
};

@vertex
fn vs_gizmo(in: GIn) -> GOut {
  var out: GOut;
  out.clip = fr.vp * vec4<f32>(fr.gizmo_pos.xyz + in.pos, 1.0);
  out.wnorm = in.norm;
  out.tag_x = in.tag.x;
  return out;
}

@fragment
fn fs_gizmo(in: GOut) -> @location(0) vec4<f32> {
  let is_light = fr.light_dir.w > 0.5;
  let aid = u32(round(in.tag_x));
  var base = select(vec3<f32>(0.94, 0.96, 1.0), vec3<f32>(0.18, 0.20, 0.24), is_light);
  if (aid == 0u) {
    base = select(vec3<f32>(1.0, 0.24, 0.24), vec3<f32>(0.86, 0.14, 0.14), is_light);
  } else if (aid == 1u) {
    base = select(vec3<f32>(0.22, 0.94, 0.42), vec3<f32>(0.08, 0.62, 0.24), is_light);
  } else if (aid == 2u) {
    base = select(vec3<f32>(0.26, 0.60, 1.0), vec3<f32>(0.10, 0.36, 0.86), is_light);
  }
  let hovered = (fr.cam_target.w >= -0.25) && (abs(in.tag_x - fr.cam_target.w) < 0.25);
  if (hovered) {
    base = mix(base, vec3<f32>(1.0, 0.95, 0.55), 0.55);
  }
  let n = normalize(in.wnorm);
  let l = normalize(fr.light_dir.xyz);
  let shade = 0.58 + 0.42 * max(0.0, dot(n, l));
  return vec4<f32>(clamp(base * shade, vec3<f32>(0.0), vec3<f32>(1.0)), 1.0);
}

@vertex
fn vs_reticle(in: GIn) -> GOut {
  let t = fr.eye_time.w;
  let is_core = in.tag.x > 0.5;
  let pulse = select(1.0 + 0.08 * sin(t * 14.0), 1.0 + 0.15 * sin(t * 18.0), is_core);
  var out: GOut;
  out.clip = fr.vp * vec4<f32>(fr.tool_ind.xyz + in.pos * pulse, 1.0);
  out.wnorm = in.norm;
  out.tag_x = in.tag.x;
  return out;
}

@fragment
fn fs_reticle(in: GOut) -> @location(0) vec4<f32> {
  let code = u32(round(fr.tool_ind.w));
  let is_core = in.tag_x > 0.5;
  var col = vec3<f32>(0.20, 0.96, 0.68);
  if (code == 2u) {
    col = select(vec3<f32>(1.0, 0.44, 0.06), vec3<f32>(1.0, 0.92, 0.55), is_core);
  } else if (code == 3u) {
    col = select(vec3<f32>(0.16, 0.84, 1.0), vec3<f32>(0.84, 0.97, 1.0), is_core);
  } else {
    col = select(vec3<f32>(0.18, 0.96, 0.64), vec3<f32>(0.76, 1.0, 0.90), is_core);
  }
  let n = normalize(in.wnorm);
  let l = normalize(fr.light_dir.xyz);
  let shade = 0.64 + 0.36 * max(0.0, dot(n, l));
  let alpha = select(0.84, 0.95, is_core);
  return vec4<f32>(clamp(col * shade, vec3<f32>(0.0), vec3<f32>(1.0)), alpha);
}
`;function zn(e,t){let n=t.getContext(`webgpu`),{format:r}=A(n,e,{preferCopySrc:!1}),i=t=>{let n=e.createBuffer({size:t.vertices.byteLength,usage:I.VERTEX|I.COPY_DST}),r=e.createBuffer({size:t.indices.byteLength,usage:I.INDEX|I.COPY_DST});return e.queue.writeBuffer(n,0,t.vertices),e.queue.writeBuffer(r,0,t.indices),{vb:n,ib:r,drawCount:t.drawCount}},a=[i(wn()),i(Tn()),i(En()),i(Dn()),i(On()),i(kn()),i(An(12)),i(jn())],o=new Map([[12,a[6]]]),s=i(Mn()),c=i(Nn());function l(e){let t=Math.max(6,Math.min(24,Math.round(Number(e)||12))),n=o.get(t);return n||(n=i(An(t)),o.set(t,n)),n}let u=e.createShaderModule({label:`ulg-ws-pbr-solid`,code:Fn}),d=e.createShaderModule({label:`ulg-ws-bg-floor`,code:In}),f=e.createShaderModule({label:`ulg-ws-vol`,code:Ln}),p=e.createShaderModule({label:`ulg-ws-gizmo`,code:Rn}),m=e.createShaderModule({label:`ulg-ws-mpm-solid`,code:le}),h=e.createShaderModule({label:`ulg-ws-melt-iso`,code:fe}),g=e.createBindGroupLayout({label:`ulg-ws-solid-bgl`,entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),_=e.createPipelineLayout({bindGroupLayouts:[g]}),v={module:u,entryPoint:`vs_solid`,buffers:[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`},{shaderLocation:2,offset:24,format:`float32x2`}]}]},y=e.createRenderPipeline({layout:`auto`,vertex:{module:d,entryPoint:`vs_bg`},fragment:{module:d,entryPoint:`fs_bg`,targets:[{format:r}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`always`}}),b=e.createRenderPipeline({layout:`auto`,vertex:{module:d,entryPoint:`vs_floor`},fragment:{module:d,entryPoint:`fs_floor`,targets:[{format:r}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),x=e.createRenderPipeline({layout:_,vertex:v,fragment:{module:u,entryPoint:`fs_solid`,targets:[{format:r}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),S=e.createRenderPipeline({layout:_,vertex:v,fragment:{module:u,entryPoint:`fs_solid`,targets:[{format:r,blend:{color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less`}}),C=e.createRenderPipeline({layout:`auto`,vertex:{module:f,entryPoint:`vs_vol`},fragment:{module:f,entryPoint:`fs_vol`,targets:[{format:r,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`}}),w=[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`},{shaderLocation:2,offset:24,format:`float32x2`}]}],T=e.createRenderPipeline({layout:`auto`,vertex:{module:p,entryPoint:`vs_gizmo`,buffers:w},fragment:{module:p,entryPoint:`fs_gizmo`,targets:[{format:r}]},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`always`}}),E=e.createRenderPipeline({layout:`auto`,vertex:{module:p,entryPoint:`vs_reticle`,buffers:w},fragment:{module:p,entryPoint:`fs_reticle`,targets:[{format:r,blend:{color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`always`}}),D=e.createRenderPipeline({layout:`auto`,vertex:{module:m,entryPoint:`vs_mpm_solid`,buffers:[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`}]}]},fragment:{module:m,entryPoint:`fs_mpm_solid`,targets:[{format:r}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),O=e.createRenderPipeline({layout:`auto`,vertex:{module:h,entryPoint:`vs_melt_iso`},fragment:{module:h,entryPoint:`fs_melt_iso`,targets:[{format:r}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),k=e.createBuffer({size:256,usage:I.UNIFORM|I.COPY_DST}),j=e.createBuffer({size:224,usage:I.UNIFORM|I.COPY_DST}),M=e.createBuffer({size:64,usage:I.UNIFORM|I.COPY_DST}),N=e.createBuffer({size:384*4,usage:I.STORAGE|I.COPY_DST}),P=new Uint32Array(384),F=e.createBuffer({size:12288,usage:I.STORAGE|I.COPY_DST}),ee=e.createBuffer({size:384*96,usage:I.STORAGE|I.COPY_DST}),L=e.createBuffer({size:10240,usage:I.STORAGE|I.COPY_DST}),R=e.createBindGroup({layout:y.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:k}}]}),z=e.createBindGroup({layout:b.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:k}}]}),te=e.createBindGroup({layout:T.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:k}}]}),ne=e.createBindGroup({layout:E.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:k}}]}),re=null,ie=0,ae=0,oe=!1,se=null,ce=null,ue=null,de=null,pe=null,me=null,he=null;function ge(t,n){if(re&&ie===t&&ae===n)return re;try{re?.destroy()}catch{}return ie=Math.max(1,t),ae=Math.max(1,n),re=e.createTexture({size:[ie,ae],format:`depth24plus`,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),de=null,ue=null,re}function _e({camera:r,compiled:i=null,session:o=null,selectedSubIdx:u=-1,gizmoPos:d=null,gizmoHoverAxis:f=-1,toolIndicator:p=null,overlayMode:m=0,lightTheme:h=!1}){if(oe)return;let _=Math.max(1,t.width||800),v=Math.max(1,t.height||600),w=ge(_,v),{eye:A,vp:I,invVp:re}=xn(r,_/v),ie=o?.compiled||i,ae=o?o.bodiesBuf:F,le=o?o.subsBuf:ee,fe=o?o.matBuf:L;if(!o&&i){let t=Math.min(i.bodiesPacked.byteLength,12288),n=Math.min(i.subsPacked.byteLength,384*96),r=Math.min(i.materialBank.packed.byteLength,10240);t>0&&e.queue.writeBuffer(F,0,i.bodiesPacked.buffer,i.bodiesPacked.byteOffset,t),n>0&&e.queue.writeBuffer(ee,0,i.subsPacked.buffer,i.subsPacked.byteOffset,n),r>0&&e.queue.writeBuffer(L,0,i.materialBank.packed.buffer,i.materialBank.packed.byteOffset,r)}let _e=new Map,ve=new Map,ye=Math.min(384,ie?.subCount||0),be=ie?.materialBank?.materials||[];for(let e=0;e<ye;e+=1){let t=ie.subPrims[e],n=Math.max(0,Math.min(a.length-1,t.shapeId)),r=n===6?`g:${Math.max(6,Math.min(24,Math.round(t.teeth||12)))}`:`s:${n}`,i=(be[t.matIdx]?.transmission||0)>.05?ve:_e,o=i.get(r);o||(o={sid:n,teeth:t.teeth||12,indices:[]},i.set(r,o)),o.indices.push(e)}let xe=0,Se=[];for(let e of _e.values()){let t=xe;for(let t of e.indices)P[xe++]=t;let n=e.sid===6?l(e.teeth):a[e.sid];Se.push({mesh:n,first:t,count:e.indices.length})}let Ce=[];for(let e of ve.values()){let t=xe;for(let t of e.indices)P[xe++]=t;let n=e.sid===6?l(e.teeth):a[e.sid];Ce.push({mesh:n,first:t,count:e.indices.length})}xe>0&&e.queue.writeBuffer(N,0,P.buffer,0,xe*4);let we=new ArrayBuffer(256),B=new Float32Array(we),Te=new Uint32Array(we);B.set(I,0),B.set(re,16),B[32]=A[0],B[33]=A[1],B[34]=A[2],B[35]=o?.simTimeS||0,B[36]=.58,B[37]=.78,B[38]=.42,B[39]=+!!h;let Ee=o?.world?.grid||{nx:24,ny:18,nz:24,cellCount:10368,domainMinM:[-1.5,0,-1.5],domainMaxM:[2.5,2,1.5]};Te[40]=Ee.nx>>>0,Te[41]=Ee.ny>>>0,Te[42]=Ee.nz>>>0,Te[43]=Ee.cellCount>>>0,B[44]=Ee.domainMinM[0],B[45]=Ee.domainMinM[1],B[46]=Ee.domainMinM[2],B[47]=o?m:4,B[48]=Ee.domainMaxM[0],B[49]=Ee.domainMaxM[1],B[50]=Ee.domainMaxM[2],B[51]=u,B[52]=d?d[0]:0,B[53]=d?d[1]:0,B[54]=d?d[2]:0,B[55]=+!!d,B[56]=r.target[0]||0,B[57]=r.target[1]||0,B[58]=r.target[2]||0,B[59]=Number.isInteger(f)?f:-1;let De=!!(o&&p&&p.code>0&&Array.isArray(p.pos));B[60]=De?p.pos[0]:0,B[61]=De?p.pos[1]:0,B[62]=De?p.pos[2]:0,B[63]=De?p.code:0,e.queue.writeBuffer(k,0,we),(!ce||se?.b!==ae||se?.s!==le||se?.m!==fe)&&(se={b:ae,s:le,m:fe},ce=e.createBindGroup({layout:g,entries:[{binding:0,resource:{buffer:k}},{binding:1,resource:{buffer:ae}},{binding:2,resource:{buffer:le}},{binding:3,resource:{buffer:fe}},{binding:4,resource:{buffer:N}}]}));let Oe=n.getCurrentTexture().createView(),ke=w.createView(),Ae=e.createCommandEncoder({label:`ulg-ws-render`}),V=Ae.beginRenderPass({colorAttachments:[{view:Oe,loadOp:`clear`,storeOp:`store`,clearValue:h?{r:.92,g:.91,b:.88,a:1}:{r:.04,g:.05,b:.07,a:1}}],depthStencilAttachment:{view:ke,depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});if(V.setPipeline(y),V.setBindGroup(0,R),V.draw(3),V.setPipeline(b),V.setBindGroup(0,z),V.draw(6),Se.length>0){V.setPipeline(x),V.setBindGroup(0,ce);for(let e of Se)V.setVertexBuffer(0,e.mesh.vb),V.setIndexBuffer(e.mesh.ib,`uint16`),V.drawIndexed(e.mesh.drawCount,e.count,0,0,e.first)}let je=o?.world;if(je?.hasMpm&&je.mpmCapacity>0){let t=new Float32Array(56);t.set(I,0),t.set(re,16),t[32]=A[0],t[33]=A[1],t[34]=A[2],t[35]=0,t[36]=0,t[37]=0,t[38]=0,t[39]=1;let n=h?[.34,.44,.58]:[.16,.24,.36],r=h?[.46,.48,.48]:[.08,.11,.16],i=h?[.16,.16,.15]:[.04,.05,.06];t[40]=n[0],t[41]=n[1],t[42]=n[2],t[43]=0,t[44]=r[0],t[45]=r[1],t[46]=r[2],t[47]=0,t[48]=i[0],t[49]=i[1],t[50]=i[2],t[51]=0,e.queue.writeBuffer(j,0,t);let o=je.mpmMeltGrid,s=new ArrayBuffer(64),c=new Uint32Array(s,0,4),l=new Float32Array(s,16,12);c[0]=o.nx,c[1]=o.ny,c[2]=o.nz,c[3]=o.voxelCount,l[0]=o.domainMinM[0],l[1]=o.domainMinM[1],l[2]=o.domainMinM[2],l[3]=.38,l[4]=o.domainMaxM[0],l[5]=o.domainMaxM[1],l[6]=o.domainMaxM[2],l[7]=0,l[8]=o.dx,l[9]=o.dy,l[10]=o.dz,l[11]=0,e.queue.writeBuffer(M,0,s),pe!==je&&(pe=je,me=e.createBindGroup({layout:D.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:j}},{binding:1,resource:{buffer:je.materialBuf}},{binding:2,resource:{buffer:je.mpmParticlesBuf}},{binding:3,resource:{buffer:je.mpmMetaBuf}},{binding:4,resource:{buffer:je.mpmGeomBuf}}]}),he=e.createBindGroup({layout:O.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:j}},{binding:1,resource:{buffer:M}},{binding:2,resource:{buffer:je.materialBuf}},{binding:3,resource:{buffer:je.mpmMeltFieldBuf}}]})),V.setPipeline(D),V.setBindGroup(0,me),V.setVertexBuffer(0,a[0].vb),V.setIndexBuffer(a[0].ib,`uint16`),V.drawIndexed(a[0].drawCount,je.mpmCapacity,0,0,0),V.setPipeline(O),V.setBindGroup(0,he),V.draw(3)}if(V.end(),o&&m<4){(!de||ue?.f!==o.fluidBuf||ue?.e!==o.emBuf||ue?.n!==o.neutronBuf||ue?.d!==w)&&(ue={f:o.fluidBuf,e:o.emBuf,n:o.neutronBuf,d:w},de=e.createBindGroup({layout:C.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:k}},{binding:1,resource:{buffer:o.fluidBuf}},{binding:2,resource:{buffer:o.emBuf}},{binding:3,resource:{buffer:o.neutronBuf}},{binding:4,resource:ke}]}));let t=Ae.beginRenderPass({colorAttachments:[{view:Oe,loadOp:`load`,storeOp:`store`}]});t.setPipeline(C),t.setBindGroup(0,de),t.draw(3),t.end()}if(Ce.length>0||!o&&d||De){let e=Ae.beginRenderPass({colorAttachments:[{view:Oe,loadOp:`load`,storeOp:`store`}],depthStencilAttachment:{view:ke,depthLoadOp:`load`,depthStoreOp:`store`}});if(Ce.length>0){e.setPipeline(S),e.setBindGroup(0,ce);for(let t of Ce)e.setVertexBuffer(0,t.mesh.vb),e.setIndexBuffer(t.mesh.ib,`uint16`),e.drawIndexed(t.mesh.drawCount,t.count,0,0,t.first)}!o&&d&&(e.setPipeline(T),e.setBindGroup(0,te),e.setVertexBuffer(0,s.vb),e.setIndexBuffer(s.ib,`uint16`),e.drawIndexed(s.drawCount)),De&&(e.setPipeline(E),e.setBindGroup(0,ne),e.setVertexBuffer(0,c.vb),e.setIndexBuffer(c.ib,`uint16`),e.drawIndexed(c.drawCount)),e.end()}e.queue.submit([Ae.finish()])}function ve(){if(oe)return;oe=!0,ce=null,se=null,de=null,ue=null,pe=null,me=null,he=null;try{re?.destroy()}catch{}re=null;let e=new Set;for(let t of[...a,...o.values(),s,c])if(!e.has(t)){e.add(t);try{t.vb.destroy()}catch{}try{t.ib.destroy()}catch{}}o.clear();for(let e of[N,k,j,M,F,ee,L])try{e.destroy()}catch{}}return{schema:gn,render:_e,dispose:ve}}function Bn(e,t,n=.08){if(!t)return null;let r=[{axis:0,dir:[1,0,0]},{axis:1,dir:[0,1,0]},{axis:2,dir:[0,0,1]}],i=null,a=n;for(let n of r){let r=[e.origin[0]-t[0],e.origin[1]-t[1],e.origin[2]-t[2]],o=yn(e.dir,n.dir),s=yn(e.dir,r),c=yn(n.dir,r),l=1-o*o;if(l<1e-6)continue;let u=Math.max(0,(o*c-s)/l),d=Math.max(.05,Math.min(.44,(c-o*s)/l)),f=[e.origin[0]+e.dir[0]*u,e.origin[1]+e.dir[1]*u,e.origin[2]+e.dir[2]*u],p=[t[0]+n.dir[0]*d,t[1]+n.dir[1]*d,t[2]+n.dir[2]*d],m=Math.hypot(f[0]-p[0],f[1]-p[1],f[2]-p[2]);m<a&&(a=m,i=n.axis)}return i}function Vn(e,t,n){let r=n===0?[1,0,0]:n===1?[0,1,0]:[0,0,1],i=[e.origin[0]-t[0],e.origin[1]-t[1],e.origin[2]-t[2]],a=yn(e.dir,r),o=yn(e.dir,i),s=yn(r,i),c=1-a*a;return Math.abs(c)<1e-6?0:(s-a*o)/c}function Hn(e,t,n,r){let i=.5*(n[0]+n[2]),a=i*Math.max(.15,Math.min(.92,r||.65)),o=n[1],s=1/0,c=n=>{let r=t[0]*t[0]+t[2]*t[2];if(r<1e-10)return;let i=2*(e[0]*t[0]+e[2]*t[2]),a=e[0]*e[0]+e[2]*e[2]-n*n,c=i*i-4*r*a;if(c<0)return;let l=Math.sqrt(c);for(let n of[(-i-l)/(2*r),(-i+l)/(2*r)])if(n>.01&&n<s){let r=e[1]+t[1]*n;Math.abs(r)<=o&&(s=n)}};if(c(i),c(a),Math.abs(t[1])>1e-6)for(let n of[-o,o]){let r=(n-e[1])/t[1];if(r>.01&&r<s){let n=e[0]+t[0]*r,o=e[2]+t[2]*r,c=Math.hypot(n,o);c>=a&&c<=i&&(s=r)}}return s}function Un(e,t=[]){let n=-1,r=1/0;for(let i=0;i<t.length;i+=1){let a=t[i],o=Ke(a.rotDeg),s=[-o[0],-o[1],-o[2],o[3]],c=Xe(s,[e.origin[0]-a.pos[0],e.origin[1]-a.pos[1],e.origin[2]-a.pos[2]]),l=Xe(s,e.dir),u=a.scale;if(a.shape===`Tube`){let e=Hn(c,l,u,a.innerRadiusRatio);e<r&&(r=e,n=i);continue}if(a.shape===`Blade`){let e=Math.cos(-.45),t=Math.sin(-.45);c=[c[0]*e-c[2]*t,c[1],c[0]*t+c[2]*e],l=[l[0]*e-l[2]*t,l[1],l[0]*t+l[2]*e]}let d=a.shape===`Sphere`?(()=>{let e=Math.max(.015,(u[0]+u[1]+u[2])/3);return[e,e,e]})():a.shape===`Torus`?(()=>{let e=.5*(u[0]+u[2]),t=Math.max(.02,e*.72),n=Math.max(.012,Math.min(u[1],e*.28));return[t+n,n,t+n]})():a.shape===`Cylinder`||a.shape===`Cone`||a.shape===`Gear`?[.5*(u[0]+u[2]),u[1],.5*(u[0]+u[2])]:u,f=.01,p=1e6;for(let e=0;e<3;e+=1)if(Math.abs(l[e])<1e-6){if(Math.abs(c[e])>d[e]){f=1/0;break}}else{let t=(-d[e]-c[e])/l[e],n=(d[e]-c[e])/l[e];if(t>n){let e=t;t=n,n=e}f=Math.max(f,t),p=Math.min(p,n)}f<=p&&f<r&&(r=f,n=i)}return n}var Wn=Object.freeze({id:`paper-light`,label:`Paper Light`,background:[236,234,227],surface:[244,242,236],surfaceStrong:[255,254,250],border:[148,160,152],text:[21,34,30],muted:[75,97,90],accent:[12,122,87],onAccent:[255,255,255],isLight:!0,success:[22,128,72],warning:[180,83,9],danger:[185,28,28]}),Gn=Object.freeze({id:`section9`,label:`Section 9`,background:[7,13,20],surface:[10,17,28],surfaceStrong:[16,26,42],border:[54,118,102],text:[230,244,240],muted:[143,178,170],accent:[86,240,184],onAccent:[4,16,13],isLight:!1,success:[75,232,154],warning:[245,158,11],danger:[248,113,113]});function Kn(e,t={},n=null){let r=document.createElement(e);for(let[e,n]of Object.entries(t))e===`className`?r.className=n:n!=null&&r.setAttribute(e,String(n));return n!=null&&(r.textContent=String(n)),r}function qn(e,t=2){return Number.isFinite(e)?Number(e).toFixed(t):`0`}function Jn(e,t){let n=Math.abs(e||0);return n>=1e9?`${(e/1e9).toFixed(2)} G${t}`:n>=1e6?`${(e/1e6).toFixed(2)} M${t}`:n>=1e3?`${(e/1e3).toFixed(2)} k${t}`:`${(e||0).toFixed(n<10?2:1)} ${t}`}function Yn(e){return pt(e).groups.length}async function Xn(){let e=t({labId:`workshop`});dn();let r=document.getElementById(`ws-canvas`);if(!r)throw Error(`Missing #ws-canvas`);function i(){let e=r.getBoundingClientRect(),t=Math.min(2,window.devicePixelRatio||1),n=Math.max(1,Math.round(e.width*t)),i=Math.max(1,Math.round(e.height*t));(r.width!==n||r.height!==i)&&(r.width=n,r.height=i)}i();let a=new AbortController,o=a.signal,{device:s}=await k({label:`ulg-workshop`});s.addEventListener(`uncapturederror`,e=>{console.error(`[ulg-workshop-gpu-error]`,e?.error?.message||e)},{signal:o});let c=zn(s,r),l=ht(),u=e=>document.getElementById(e),d=u(`btn-mode-build`),f=u(`btn-mode-sim`),p=u(`btn-sim-play`),m=u(`btn-sim-step`),h=u(`btn-sim-reset`),_=u(`btn-theme-toggle`),v=u(`btn-mobile-parts`),y=u(`btn-mobile-insp`),b=u(`btn-close-left`),x=u(`btn-close-right`),S=u(`mobile-backdrop`),C=u(`panel-left`),w=u(`panel-right`),T=u(`sel-preset`),E=u(`btn-load-preset`),D=u(`btn-empty-canvas`),A=u(`preset-desc`),j=u(`chk-grid-snap`),M=u(`btn-snap-concentric`),N=u(`btn-snap-flush`),P=u(`parts-list`),F=u(`parts-count-badge`),I=u(`btn-weld-selected`),ee=u(`btn-unweld-selected`),L=u(`btn-dup-part`),R=u(`btn-del-part`),z=u(`inp-tpl-name`),te=u(`btn-save-tpl`),ne=u(`btn-distill-eshkol`),re=u(`eshkol-status`),ie=u(`tpl-list`),ae=u(`btn-export-json`),oe=u(`btn-import-json`),se=u(`json-io-box`),ce=u(`txt-json-io`),le=u(`btn-apply-import`),ue=u(`btn-close-json`),de=u(`no-sel-msg`),fe=u(`part-form`),pe=u(`inp-part-name`),me=u(`sel-part-shape`),he=u(`sel-part-mat`),ge=u(`mat-physics-readout`),_e=u(`chk-part-static`),ve=u(`inp-part-weld`),ye=u(`inp-px`),be=u(`inp-py`),xe=u(`inp-pz`),Se=u(`inp-sx`),we=u(`inp-sy`),B=u(`inp-sz`),Te=u(`inp-rx`),Ee=u(`inp-ry`),De=u(`inp-rz`),Oe=u(`inp-inner`),ke=u(`inp-teeth`),Ae=u(`inp-temp`),V=u(`inp-wz`),je=u(`inp-mx`),Me=u(`inp-my`),Fe=u(`inp-mz`),Ie=u(`inp-coil`),Le=u(`sel-cavity`),Re=u(`row-shape-extras`),ze=u(`field-inner`),Be=u(`field-teeth`),Ve=u(`row-em-mag`),He=u(`row-em-coil-cavity`),We=u(`field-coil`),U=u(`field-cavity`),W=u(`sel-env`),Ke=u(`sel-overlay`),qe=u(`hud-mode`),Je=u(`hud-bodies`),Ye=u(`hud-physics`),Xe=u(`hud-fps`),Ze=u(`toast-msg`),Qe=u(`tel-ke`),$e=u(`tel-vel`),et=u(`tel-temp`),tt=u(`tel-contacts`),nt=u(`tel-em`),it=u(`tel-tau`),at=u(`tel-fvm`),ot=u(`tel-nuc`);T.replaceChildren();for(let e of l)T.appendChild(Kn(`option`,{value:e.id},e.name));me.replaceChildren();for(let e of Ue)me.appendChild(Kn(`option`,{value:e},e));he.replaceChildren();let st=Kn(`optgroup`,{label:`Curated Engineering & Physics Materials`}),ct=new Set;for(let e of Ce)ct.add(e.key),st.appendChild(Kn(`option`,{value:e.key},e.label));he.appendChild(st);let lt=Kn(`optgroup`,{label:`All Gate 1 Elements (Z = 1..118)`});for(let e=1;e<=118;e+=1){let t=g(e);!t||ct.has(t)||lt.appendChild(Kn(`option`,{value:t},`Z=${e} · ${t}`))}he.appendChild(lt),W.replaceChildren();for(let e of Object.values(Ge))W.appendChild(Kn(`option`,{value:e.id},e.label));let ut=new URLSearchParams(window.location.search),dt=ut.get(`preset`)||`electric-motor-cart`,ft=ut.get(`empty`)===`1`,K=`build`,St=!0,Ct=!1,wt=0,Tt=!1,Et=Promise.resolve(),q=!1,Dt=!1;function Ot(e){wt+=1,Ct=!0;let t=Et.catch(()=>{}).then(async()=>Dt||q?null:e());return Et=t.catch(()=>{}).finally(()=>{wt=Math.max(0,wt-1),Ct=wt>0}),t}let kt=`orbit`,At=0,jt=1,Mt=1,Nt=!1,J=null,Pt=-1,Y=G(ft?{id:`empty-workbench`,name:`Empty Workbench`,description:`Build from pure material primitives.`,environment:`earth_lab`,parts:[]}:l.find(e=>e.id===dt)||l[0]),Ft=mt(Y),X=null,Z=Y.parts.length>0?0:-1,It=-1,Lt=new Set(Z>=0?[Z]:[]),Rt=gt(),zt=null,Bt=performance.now(),Vt=60,Ht=0,Q={yaw:.62,pitch:.42,distance:2.65,target:[0,.55,0]};function Ut(){let e=document.documentElement,t=e.getAttribute(`data-ulg-theme`);return t===`paper-light`||t===`paper`||e.getAttribute(`data-ulg-theme-mode`)===`light`}function Wt(){let e=Ut();_.setAttribute(`aria-pressed`,e?`true`:`false`);let t=document.querySelector(`meta[name="theme-color"]`);t&&t.setAttribute(`content`,e?`#eceae3`:`#070d14`)}let Gt=new MutationObserver(()=>Wt());Gt.observe(document.documentElement,{attributes:!0,attributeFilter:[`data-ulg-theme`,`data-ulg-theme-mode`]}),Wt();let Kt=null;s.lost.then(e=>{Dt||(q=!0,Kt?.abort(),Kt=null,gn(!1),_n(),K===`simulate`&&yn(`build`),Xe.textContent=`GPU LOST`,$(`WebGPU device lost (${e?.reason||`unknown`}). Reload to recover.`,6e3))}).catch(()=>{});function $(e,t=2400){Ze.textContent=String(e),Ze.classList.remove(`hidden`),zt&&clearTimeout(zt),zt=setTimeout(()=>{Ze.classList.add(`hidden`)},t)}let qt=null;function Jt({restoreFocus:e=!0}={}){if(!se||se.classList.contains(`hidden`))return;let t=se.contains(document.activeElement);se.classList.add(`hidden`),e&&t&&qt&&typeof qt.focus==`function`&&qt.focus()}function Yt({restoreFocus:e=!0}={}){let t=C.classList.contains(`mobile-open`),n=w.classList.contains(`mobile-open`),r=document.activeElement,i=C.contains(r),a=w.contains(r),o=!r||r===document.body||r===document.documentElement;C.classList.remove(`mobile-open`),w.classList.remove(`mobile-open`),S?.classList.add(`hidden`),v.setAttribute(`aria-expanded`,`false`),y.setAttribute(`aria-expanded`,`false`),e&&window.innerWidth<=980&&(t||n)&&(i||a||o)&&((i||t)&&!a?v.focus?.():(a||n)&&y.focus?.())}function Xt(){let e=C.classList.contains(`mobile-open`),t=w.classList.contains(`mobile-open`);S?.classList.toggle(`hidden`,!e&&!t),v.setAttribute(`aria-expanded`,e?`true`:`false`),y.setAttribute(`aria-expanded`,t?`true`:`false`)}function Zt(){if(J){r.style.cursor=J.kind===`interact`?`crosshair`:`grabbing`;return}K===`simulate`&&kt!==`orbit`?r.style.cursor=`crosshair`:K===`build`&&Pt>=0?r.style.cursor=`pointer`:r.style.cursor=`grab`}function Qt(){if(J&&J.pointerId!==void 0)try{r.hasPointerCapture?.(J.pointerId)&&r.releasePointerCapture(J.pointerId)}catch{}J=null,X&&X.setInteraction(null),Zt()}function $t(){if(!Y.parts.length){Q.target=[0,.35,0],Q.distance=2.4;return}let e=1/0,t=-1/0,n=1/0,r=-1/0,i=1/0,a=-1/0;for(let o of Y.parts)e=Math.min(e,o.pos[0]-o.scale[0]),t=Math.max(t,o.pos[0]+o.scale[0]),n=Math.min(n,o.pos[1]-o.scale[1]),r=Math.max(r,o.pos[1]+o.scale[1]),i=Math.min(i,o.pos[2]-o.scale[2]),a=Math.max(a,o.pos[2]+o.scale[2]);Q.target=[.5*(e+t),Math.max(.25,.5*(n+r)),.5*(i+a)];let o=Math.max(.9,Math.hypot(t-e,r-n,a-i));Q.distance=Math.max(1.6,Math.min(6.5,o*1.48))}function en(){Ft=mt(Y);let e=Ft.disconnectedWeldSplits?.length||0;Je.textContent=e>0?`BODIES: ${Ft.bodyCount} · PRIMS: ${Ft.subCount} · ${e} UNTOUCHED SPLIT`:`BODIES: ${Ft.bodyCount} · PRIMS: ${Ft.subCount}`;let t=[`PPF`];if(Ft.activePhysics.em&&t.push(`EM/MHD`),Ft.activePhysics.neutronics&&t.push(`NUC-2G`),Ft.activePhysics.fluid&&t.push(`FVM-FSI`),Ft.activePhysics.plasma&&t.push(`BOSCH-HALE`),Ye.textContent=`LAWS: ${t.join(` + `)}`,A.textContent=Y.description||`Pure material primitives — zero role tags, zero abstract joints.`,Y.eshkolClosure){let e=Y.eshkolClosure,t=(e.maxRelError*100).toFixed(2);re.textContent=e.certifiedWithinTolerance===!0?`Eshkol Tier-1: ${e.observable}(${e.axisName} ∈ [${qn(e.validityBox[0],0)}, ${qn(e.validityBox[1],0)}]) deg ${e.degree}, err ${t}% (sciVal=false)`:`WARN: UNCERTIFIED Eshkol fit — ${e.observable} err ${t}% > 25% (fail-closed to GPU PDEs, sciVal=false)`}else re.textContent=`No distilled Tier-1 closure attached yet (runs full GPU PDEs).`;K===`build`&&pn()}function tn({restartIfSim:e=!1,refreshList:t=!1,refreshInspector:n=!0}={}){Y.eshkolClosure=null,jt+=1,en(),t&&an(),n&&sn(),e&&K===`simulate`&&vn()}function nn(e,{multi:t=!1}={}){e<0||e>=Y.parts.length||(ln(),t?Lt.has(e)?(Lt.delete(e),Z===e&&(Z=Lt.size>0?[...Lt][0]:-1)):(Lt.add(e),Z<0&&(Z=e)):(It=Z,Z=e,Lt.clear(),Lt.add(e)),an(),sn())}function rn(e,t,n){let r=n===Z,i=Lt.has(n),a=`list-item${r?` selected`:i?` multi-selected`:``}`;e.className!==a&&(e.className=a),e.setAttribute(`data-part-idx`,String(n)),e.setAttribute(`aria-selected`,r||i?`true`:`false`);let o=e.firstElementChild,s=o?.nextElementSibling;(!o||!s)&&(e.replaceChildren(),o=Kn(`span`),s=Kn(`span`,{className:`row`}),e.appendChild(o),e.appendChild(s)),o.textContent!==t.name&&(o.textContent=t.name);let c=s.firstElementChild;c||(c=Kn(`span`,{className:`badge`}),s.appendChild(c)),c.textContent!==t.material&&(c.textContent=t.material);let l=c.nextElementSibling;if(t.weldGroupId){let e=`W:${t.weldGroupId.slice(0,8)}`;l?l.textContent!==e&&(l.textContent=e):(l=Kn(`span`,{className:`badge`},e),s.appendChild(l))}else l&&l.remove()}function an(){if(F.textContent=String(Y.parts.length),P.children.length===Y.parts.length){for(let e=0;e<Y.parts.length;e+=1)rn(P.children[e],Y.parts[e],e);return}let e=document.activeElement,t=e&&P.contains(e)?e.closest(`[data-part-idx]`):null,n=t?Number(t.getAttribute(`data-part-idx`)):-1;if(P.replaceChildren(),Y.parts.forEach((e,t)=>{let n=Kn(`div`,{className:`list-item`,"data-part-idx":String(t),role:`option`,tabindex:`0`,"aria-selected":`false`});rn(n,e,t),P.appendChild(n)}),n>=0&&Y.parts.length>0){let e=Math.min(n,Y.parts.length-1);P.querySelector(`[data-part-idx="${e}"]`)?.focus?.({preventScroll:!0})}}P.addEventListener(`click`,e=>{let t=e.target?.closest?.(`[data-part-idx]`);if(!t||!P.contains(t))return;let n=Number(t.getAttribute(`data-part-idx`));Number.isInteger(n)&&nn(n,{multi:e.shiftKey})},{signal:o}),P.addEventListener(`keydown`,e=>{if(e.key!==`Enter`&&e.key!==` `)return;let t=e.target?.closest?.(`[data-part-idx]`);if(!t||!P.contains(t))return;e.preventDefault();let n=Number(t.getAttribute(`data-part-idx`));Number.isInteger(n)&&nn(n,{multi:e.shiftKey})},{signal:o});function on(){if(Z>=0&&It>=0&&It!==Z&&It<Y.parts.length){let e=Y.parts[It].name;M.title=`Align selected part concentrically with "${e}"`,N.title=`Snap selected part flush against "${e}" (+X face)`}else M.title=`Align selected part concentrically inside previous part bore`,N.title=`Snap selected part flush against previous part +X face`}function sn(){Nt=!1,on();let e=Z>=0&&Z<Y.parts.length?Y.parts[Z]:null;if(!e){de.classList.remove(`hidden`),fe.classList.add(`hidden`);return}de.classList.add(`hidden`),fe.classList.remove(`hidden`),pe.value=e.name,me.value=e.shape,Array.from(he.options).some(t=>t.value===e.material)||he.appendChild(Kn(`option`,{value:e.material},e.material)),he.value=e.material,_e.checked=!!e.isStatic,ve.value=e.weldGroupId||``,ye.value=String(Number(e.pos[0].toFixed(3))),be.value=String(Number(e.pos[1].toFixed(3))),xe.value=String(Number(e.pos[2].toFixed(3))),Se.value=String(Number(e.scale[0].toFixed(3))),we.value=String(Number(e.scale[1].toFixed(3))),B.value=String(Number(e.scale[2].toFixed(3))),Te.value=String(Number(e.rotDeg[0].toFixed(1))),Ee.value=String(Number(e.rotDeg[1].toFixed(1))),De.value=String(Number(e.rotDeg[2].toFixed(1))),Oe.value=String(Number(e.innerRadiusRatio.toFixed(2))),ke.value=String(e.teeth),Ae.value=String(Number(e.tempK.toFixed(1))),V.value=String(Number((e.initAngVel?.[2]||0).toFixed(2))),je.value=String(Number((e.magnetizationT?.[0]||0).toFixed(2))),Me.value=String(Number((e.magnetizationT?.[1]||0).toFixed(2))),Fe.value=String(Number((e.magnetizationT?.[2]||0).toFixed(2))),Ie.value=String(Math.round(e.coilCurrentA||0)),Le.value=e.cavityFill||`none`;let t=Ne(e.material),n=t.mSatT>.01,r=Math.hypot(e.magnetizationT?.[0]||0,e.magnetizationT?.[1]||0,e.magnetizationT?.[2]||0)>1e-4;je.disabled=!n,Me.disabled=!n,Fe.disabled=!n;let i=e.shape===`Tube`,a=e.shape===`Gear`;ze?.classList.toggle(`hidden`,!i),Be?.classList.toggle(`hidden`,!a),Re?.classList.toggle(`hidden`,!i&&!a),Re?.classList.toggle(`single-col`,i!==a),Ve?.classList.toggle(`hidden`,!n&&!r);let o=(t.sigmaSPerM>10||t.tcScK>1)&&(e.shape===`Torus`||e.shape===`Tube`||e.shape===`Cylinder`)||Math.abs(e.coilCurrentA||0)>0,s=e.shape===`Tube`||e.shape===`Torus`||e.cavityFill&&e.cavityFill!==`none`;We?.classList.toggle(`hidden`,!o),U?.classList.toggle(`hidden`,!s),He?.classList.toggle(`hidden`,!o&&!s),He?.classList.toggle(`single-col`,o!==s),ge.textContent=`ρ=${Math.round(t.rhoSolid)} kg/m³ · Tm=${Math.round(t.meltTempK)} K · σ=${Jn(t.sigmaSPerM,`S/m`)} · E°=${t.stdPotentialV>=0?`+`:``}${t.stdPotentialV.toFixed(2)}V`+(n?` · Ferromagnet B_r≤${t.mSatT.toFixed(2)}T (Tc=${Math.round(t.curieTK)}K)`:``)+(t.isElectrolyte?` · Ionic Electrolyte`:``)+(t.tcScK>1?` · SC Tc=${t.tcScK.toFixed(1)}K`:``)+(t.nuclear.macroSigF2>1e-4?` · Fissile Σf2=${t.nuclear.macroSigF2.toFixed(2)}/m`:``)+(t.nuclear.macroSigA2>50?` · Absorber Σa2=${t.nuclear.macroSigA2.toFixed(0)}/m`:``)}function cn(){if(Nt=!1,Z<0||Z>=Y.parts.length)return;let e=Y.parts[Z],t=rt({...e,name:pe.value.trim()||e.name,shape:me.value,material:he.value,isStatic:_e.checked,weldGroupId:ve.value.trim()||null,pos:[H(ye.value)??e.pos[0],Math.max(.02,H(be.value)??e.pos[1]),H(xe.value)??e.pos[2]],scale:[H(Se.value)??e.scale[0],H(we.value)??e.scale[1],H(B.value)??e.scale[2]],rotDeg:[H(Te.value)??e.rotDeg[0],H(Ee.value)??e.rotDeg[1],H(De.value)??e.rotDeg[2]],innerRadiusRatio:H(Oe.value)??e.innerRadiusRatio,teeth:H(ke.value)??e.teeth,tempK:H(Ae.value)??e.tempK,initAngVel:[e.initAngVel?.[0]||0,e.initAngVel?.[1]||0,H(V.value)??(e.initAngVel?.[2]||0)],magnetizationT:[H(je.value)??(e.magnetizationT?.[0]||0),H(Me.value)??(e.magnetizationT?.[1]||0),H(Fe.value)??(e.magnetizationT?.[2]||0)],coilCurrentA:H(Ie.value)??e.coilCurrentA,cavityFill:Le.value},Z),n=Y.parts.slice();if(n[Z]=t,Yn(n)>96){sn(),$(`Cannot change weld group: exceeds 96 rigid body limit.`);return}if(Pe(n)>64){sn(),$(`Cannot assign material "${t.material}": exceeds 64 unique material limit.`);return}Y.parts[Z]=t,tn({restartIfSim:!0,refreshList:!0,refreshInspector:!0})}function ln(){Nt&&Z>=0&&Z<Y.parts.length&&cn()}function fn(){if(ie.replaceChildren(),!Rt.length){ie.appendChild(Kn(`div`,{className:`note-muted`},`No saved templates yet. Build parts and click Save Template.`));return}for(let e of Rt){let t=Kn(`div`,{className:`list-item`,"data-tpl-id":e.id}),n=Kn(`span`,{},`${e.name} (${e.parts.length})`),r=Kn(`span`,{className:`row`});r.appendChild(Kn(`button`,{className:`btn`,type:`button`,"data-tpl-act":`load`,"data-tpl-id":e.id,style:`padding:2px 6px;min-height:22px;`,"aria-label":`Load template ${e.name}`},`Load`)),r.appendChild(Kn(`button`,{className:`btn cyan`,type:`button`,"data-tpl-act":`drop`,"data-tpl-id":e.id,style:`padding:2px 6px;min-height:22px;`,"aria-label":`Drop template ${e.name} into scene`},`+Drop`)),r.appendChild(Kn(`button`,{className:`btn danger`,type:`button`,"data-tpl-act":`del`,"data-tpl-id":e.id,style:`padding:2px 5px;min-height:22px;`,"aria-label":`Delete template ${e.name}`},`×`)),t.appendChild(n),t.appendChild(r),ie.appendChild(t)}}ie.addEventListener(`click`,e=>{let t=e.target?.closest?.(`[data-tpl-act]`);if(!t||!ie.contains(t))return;e.stopPropagation();let n=t.getAttribute(`data-tpl-act`),r=t.getAttribute(`data-tpl-id`),i=Rt.find(e=>e.id===r);if(!(!i&&n!==`del`)){if(n===`load`)try{bn(i),$(`Loaded template "${i.name}"`)}catch(e){$(`Cannot load template "${i.name}": ${e?.message||e}`)}else if(n===`drop`){if(ln(),!Array.isArray(i.parts)||i.parts.length===0){$(`Template "${i.name}" has 0 parts — nothing to drop.`);return}if(Y.parts.length+i.parts.length>384){$(`Cannot drop "${i.name}": exceeds 384 primitive limit.`);return}let e=yt(Y,i,{offset:[.65,0,0],tagPrefix:`drop${Mt++}`});if(Yn(e.parts)>96){$(`Cannot drop "${i.name}": exceeds 96 rigid body limit.`);return}if(Pe(e.parts)>64){$(`Cannot drop "${i.name}": exceeds 64 unique material limit.`);return}yn(`build`),Y=e,Z=Y.parts.length-1,Lt.clear(),Z>=0&&Lt.add(Z),tn({refreshList:!0,refreshInspector:!0}),Yt(),$(`Dropped "${i.name}" into scene (+${i.parts.length} parts)`)}else if(n===`del`){let{templates:e,persisted:t}=vt(r,void 0,Rt);Rt=e,fn(),$(t?`Deleted saved template`:`Deleted template in session only (browser storage unavailable or full)`)}}},{signal:o});function pn(){let e=Ge[Y.environment]||Ge.earth_lab,t=Number(e.ambientTempK)||300,n=(Number(e.ambientPressurePa)||101325)/1e5,r=Y.parts.length>0?0:t;for(let e of Y.parts)Number.isFinite(e.tempK)&&e.tempK>r&&(r=e.tempK);r<=0&&(r=t),Qe.textContent=`0.00 J`,$e.textContent=`0.0 r/s · 0.00 m/s`,et.textContent=`${Math.round(r)} K`,tt.textContent=`0`,nt.textContent=`0 A/m² · 0.00 T`,it.textContent=`0.00 N·m`,at.textContent=`${qn(n,2)} bar · 0 W`,ot.textContent=`0 W`}function mn(e){e&&(Qe.textContent=Jn(e.totalKeJ,`J`),$e.textContent=`${qn(e.maxOmegaRadS,1)} r/s · ${qn(e.maxSpeedMS,2)} m/s`,et.textContent=`${Math.round(e.maxSolidTempK)} K`,tt.textContent=String(e.contactCount||0),nt.textContent=`${Jn(e.emPeakJ,`A/m²`)} · ${qn(e.emPeakBT,2)} T`,it.textContent=`${qn(e.emLorentzTorqueNm,2)} N·m`,at.textContent=`${qn((e.fvmPeakPressurePa||101325)/1e5,2)} bar · ${Jn(e.fvmCombustionPowerW,`W`)}`,ot.textContent=`${Jn((e.nucFissionPowerW||0)+(e.fusionPowerW||0),`W`)}`)}function gn(e){St=!!e,p.textContent=St?`Pause`:`Play`,p.setAttribute(`aria-pressed`,St?`true`:`false`)}function _n(){Qt(),X&&=(X.dispose(),null),pn()}function vn(){if(_n(),q){gn(!1),yn(`build`),$(`WebGPU device lost — reload page to simulate.`);return}if(Y.parts.length===0){$(`Add at least one material primitive before simulating!`),yn(`build`);return}X=un(s,Y,{gridDims:[24,18,24],substepsPerFrame:3,ppfIterations:12}),gn(!0),mn(X.getTelemetry())}function yn(e){let t=e===`simulate`?`simulate`:`build`;ln(),!(t===K&&(t===`build`||X!==null))&&(Qt(),K=t,Pt=-1,w?.setAttribute(`data-mode`,K),w&&(w.scrollTop=0),d.classList.toggle(`active`,K===`build`),f.classList.toggle(`active`,K===`simulate`),d.setAttribute(`aria-selected`,K===`build`?`true`:`false`),f.setAttribute(`aria-selected`,K===`simulate`?`true`:`false`),p.classList.toggle(`hidden`,K!==`simulate`),m.classList.toggle(`hidden`,K!==`simulate`),h.classList.toggle(`hidden`,K!==`simulate`),qe.textContent=K===`simulate`?`MODE: LIVE GPU MULTIPHYSICS`:`MODE: BUILD CAD`,K===`simulate`?(Yt({restoreFocus:!1}),vn()):(_n(),en()),Zt())}function bn(e){let t=G(e);if(t.parts.length>384)throw RangeError(`Assembly exceeds 384 primitive limit`);if(Yn(t.parts)>96)throw RangeError(`Assembly exceeds 96 rigid body limit`);if(Pe(t.parts)>64)throw RangeError(`Assembly exceeds 64 unique material limit`);let n=mt(t);Nt=!1,Qt(),yn(`build`),Y=t,Ft=n,jt+=1,l.some(e=>e.id===Y.id)&&(T.value=Y.id),W.value=Y.environment,z.value=Y.name,Z=Y.parts.length>0?0:-1,It=-1,Lt.clear(),Z>=0&&Lt.add(Z),en(),an(),sn(),$t(),Yt()}function xn(e){if(ln(),Y.parts.length>=384){$(`Reached maximum of 384 primitives.`);return}if(Yn(Y.parts)>=96){$(`Reached maximum of 96 rigid bodies (weld parts together to add more).`);return}let t=Z>=0?Y.parts[Z]:null,n=e===`Tube`?`Fe`:e===`Torus`?`Cu`:`Al`;if(Pe([...Y.parts,{material:n}])>64){$(`Cannot add ${n} ${e}: exceeds 64 unique material limit.`);return}let r=K===`simulate`;yn(`build`);let i=e===`Tube`?[.16,.14,.16]:e===`Cylinder`?[.09,.24,.09]:e===`Gear`?[.24,.045,.24]:e===`Blade`?[.025,.16,.08]:[.14,.14,.14],a=t?[Math.max(-12,Math.min(12,Number((t.pos[0]+t.scale[0]+i[0]+.04).toFixed(3)))),t.pos[1],t.pos[2]]:[0,Math.max(i[1]+.02,.2),0],o=rt({id:`part-${Mt++}-${Date.now().toString(36).slice(-4)}`,name:`${n} ${e} ${Y.parts.length+1}`,shape:e,material:n,pos:a,scale:i},Y.parts.length);It=Z,Y.parts.push(o),Z=Y.parts.length-1,Lt.clear(),Lt.add(Z),tn({refreshList:!0,refreshInspector:!0}),Yt(),$(r?`Switched to Build CAD — added ${o.material} ${e}`:`Added ${o.material} ${e}`)}d.addEventListener(`click`,()=>yn(`build`),{signal:o}),f.addEventListener(`click`,()=>yn(`simulate`),{signal:o}),p.addEventListener(`click`,()=>{if(q){gn(!1),$(`WebGPU device lost — reload page to simulate.`);return}gn(!St)},{signal:o}),m.addEventListener(`click`,async()=>{!X||q||Tt||(gn(!1),await Ot(async()=>{if(Dt||q||Tt||!X)return;let e=X,t=await e.step(1/60,{readTelemetry:!0});!Dt&&!q&&X===e&&mn(t)}))},{signal:o}),h.addEventListener(`click`,()=>{!X||q||(X.reset(),mn(X.getTelemetry()),$(`Reset simulation state`))},{signal:o}),_.addEventListener(`click`,()=>{n(Ut()?Gn:Wn),Wt()},{signal:o}),v.addEventListener(`click`,()=>{w.classList.remove(`mobile-open`);let e=C.classList.toggle(`mobile-open`);Xt(),e&&b?.focus?.()},{signal:o}),y.addEventListener(`click`,()=>{C.classList.remove(`mobile-open`);let e=w.classList.toggle(`mobile-open`);Xt(),e&&x?.focus?.()},{signal:o}),b?.addEventListener(`click`,()=>Yt({restoreFocus:!0}),{signal:o}),x?.addEventListener(`click`,()=>Yt({restoreFocus:!0}),{signal:o}),S?.addEventListener(`click`,()=>Yt({restoreFocus:!0}),{signal:o}),E.addEventListener(`click`,()=>{let e=l.find(e=>e.id===T.value)||l[0];bn(e),$(`Loaded "${e.name}"`)},{signal:o}),D.addEventListener(`click`,()=>{bn({id:`custom-${Date.now().toString(36)}`,name:`Custom Machine`,description:`Built from scratch out of pure ULG Gate 1–2 material primitives.`,environment:`earth_lab`,parts:[]}),$(`Cleared workbench (0 parts) — add primitives to start building!`)},{signal:o});for(let e of document.querySelectorAll(`[data-add-shape]`))e.addEventListener(`click`,()=>xn(e.getAttribute(`data-add-shape`)),{signal:o});M.addEventListener(`click`,()=>{if(ln(),Z<0||It<0||It===Z||It>=Y.parts.length){$(`Select a second part after a Tube/reference part to align concentrically.`);return}let e=Y.parts[It],t=Y.parts[Z];t.pos=[...e.pos],t.rotDeg=[...e.rotDeg],tn({restartIfSim:!0,refreshInspector:!0}),$(`Aligned "${t.name}" concentrically with "${e.name}"`)},{signal:o}),N.addEventListener(`click`,()=>{if(ln(),Z<0||It<0||It===Z||It>=Y.parts.length){$(`Select a second part after a reference part to snap flush.`);return}let e=Y.parts[It],t=Y.parts[Z];t.pos=[Math.max(-12,Math.min(12,Number((e.pos[0]+e.scale[0]+t.scale[0]).toFixed(3)))),e.pos[1],e.pos[2]],tn({restartIfSim:!0,refreshInspector:!0}),$(`Snapped "${t.name}" flush against "${e.name}" (+X)`)},{signal:o}),I.addEventListener(`click`,()=>{ln();let e=[...Lt].filter(e=>e>=0&&e<Y.parts.length);if(e.length<2){$(`Shift-click at least 2 parts in the Parts list to weld them into one rigid body.`);return}let t=`w${Mt++}-${Date.now().toString(36).slice(-3)}`,n=pt(e.map(e=>({...Y.parts[e],weldGroupId:t})));if(n.groups.length>1){$(`Cannot weld: ${n.groups.length} disconnected pieces do not physically touch (move together or add a bracket).`,3600);return}for(let n of e)Y.parts[n].weldGroupId=t;tn({restartIfSim:!0,refreshList:!0,refreshInspector:!0}),$(`Welded ${e.length} touching primitives into solid group "${t}"`)},{signal:o}),ee.addEventListener(`click`,()=>{ln();let e=[...Lt].filter(e=>e>=0&&e<Y.parts.length);if(!e.length&&Z>=0&&e.push(Z),e.length){if(Yn(Y.parts.map((t,n)=>e.includes(n)?{...t,weldGroupId:null}:t))>96){$(`Cannot unweld: exceeds 96 rigid body limit.`);return}for(let t of e)Y.parts[t].weldGroupId=null;tn({restartIfSim:!0,refreshList:!0,refreshInspector:!0}),$(`Unwelded selected primitive(s)`)}},{signal:o}),L.addEventListener(`click`,()=>{if(ln(),Z<0||Z>=Y.parts.length)return;if(Y.parts.length>=384){$(`Reached maximum of 384 primitives.`);return}let e=Y.parts[Z];if(!e.weldGroupId&&Yn(Y.parts)>=96){$(`Reached maximum of 96 rigid bodies.`);return}let t=K===`simulate`;yn(`build`);let n=Mt++,r=rt({...e,id:`part-${n}-${Date.now().toString(36).slice(-4)}`,name:`${e.name} Copy`,pos:[Math.max(-12,Math.min(12,e.pos[0]+e.scale[0]*2+.04)),e.pos[1],e.pos[2]]},Y.parts.length);It=Z,Y.parts.push(r),Z=Y.parts.length-1,Lt.clear(),Lt.add(Z),tn({refreshList:!0,refreshInspector:!0}),$(t?`Switched to Build CAD — duplicated "${e.name}"`:`Duplicated "${e.name}"`)},{signal:o}),R.addEventListener(`click`,()=>{if(Z<0||Z>=Y.parts.length)return;let e=Y.parts[Z].name,t=K===`simulate`;Nt=!1,yn(`build`),Y.parts.splice(Z,1),Z=Math.min(Z,Y.parts.length-1),It=Z>0?Z-1:-1,Lt.clear(),Z>=0&&Lt.add(Z),tn({refreshList:!0,refreshInspector:!0}),$(t?`Switched to Build CAD — deleted "${e}"`:`Deleted "${e}"`)},{signal:o});let Cn=[pe,me,he,_e,ve,ye,be,xe,Se,we,B,Te,Ee,De,Oe,ke,Ae,V,je,Me,Fe,Ie,Le];for(let e of Cn)e.addEventListener(`input`,()=>{Nt=!0},{signal:o}),e.addEventListener(`change`,()=>cn(),{signal:o});W.addEventListener(`change`,()=>{ln(),Y.environment=W.value,tn({restartIfSim:!0,refreshInspector:!1})},{signal:o}),Ke.addEventListener(`change`,()=>{At=Math.max(0,Math.min(4,Math.trunc(Number(Ke.value)||0)))},{signal:o});for(let e of document.querySelectorAll(`[data-tool]`))e.addEventListener(`click`,()=>{Qt(),kt=e.getAttribute(`data-tool`)||`orbit`;for(let t of document.querySelectorAll(`[data-tool]`)){let n=t===e;t.classList.toggle(`active`,n),t.setAttribute(`aria-pressed`,n?`true`:`false`)}Zt()},{signal:o});te.addEventListener(`click`,()=>{ln();let e=z.value.trim()||Y.name||`Saved Assembly`,t=`tpl-${e.toLowerCase().replace(/[^a-z0-9]+/g,`-`).slice(0,32)}-${Mt++}-${Date.now().toString(36).slice(-4)}`,{templates:n,persisted:r}=_t({...Y,id:t,name:e},void 0,Rt);Rt=n,fn(),$(r?`Saved template "${e}" (${Y.parts.length} parts)`:`Saved "${e}" in session only (browser storage unavailable or full)`)},{signal:o}),ne.addEventListener(`click`,async()=>{if(ln(),Tt||q||Dt||Y.parts.length===0)return;Tt=!0,ne.disabled=!0;let e=jt,t=G(Y),n=new AbortController;Kt=n,$(`Running first-principles GPU sweep -> Eshkol Chebyshev distillation...`,4e3);try{await Ot(async()=>{if(Dt||q||n.signal.aborted)return;let r=await hn(s,t,{axisName:`temperatureK`,axisUnit:`K`,range:[300,900],sampleCount:5,stepsPerSample:6,degree:4,signal:n.signal});if(!Dt&&!q&&jt===e){Y.eshkolClosure=r,en();let e=(r.maxRelError*100).toFixed(2);$(r.certifiedWithinTolerance===!0?`Distilled Eshkol closure: ${r.observable}(T) · err ${e}%`:`WARN: Eshkol fit UNCERTIFIED (err ${e}% > 25%) — fail-closed to GPU PDEs`)}else !Dt&&!q&&$(`Assembly changed during distillation — discarded stale closure.`)})}catch(e){!Dt&&!q&&e?.name!==`AbortError`&&$(`Distillation error: ${e?.message||e}`)}finally{Kt===n&&(Kt=null),Tt=!1,ne.disabled=!1}},{signal:o}),ae.addEventListener(`click`,()=>{ln(),qt=ae,ce.value=bt(Y),ce.readOnly=!0,le?.classList.add(`hidden`),se?.classList.remove(`hidden`),ce.focus(),ce.select(),$(`Exported assembly JSON below`)},{signal:o}),oe.addEventListener(`click`,()=>{qt=oe,ce.value=``,ce.readOnly=!1,le?.classList.remove(`hidden`),se?.classList.remove(`hidden`),ce.focus(),$(`Paste JSON into box and click Apply Import`)},{signal:o}),le?.addEventListener(`click`,()=>{try{let e=xt(ce.value);bn(e),Jt({restoreFocus:!0}),$(`Imported "${e.name}" (${e.parts.length} parts)`)}catch(e){$(`Import failed: ${e?.message||e}`)}},{signal:o}),ue?.addEventListener(`click`,()=>{Jt({restoreFocus:!0})},{signal:o});function wn(e){let t=r.getBoundingClientRect();return{ndcX:(e.clientX-t.left)/Math.max(1,t.width)*2-1,ndcY:1-(e.clientY-t.top)/Math.max(1,t.height)*2,aspect:Math.max(.2,t.width/Math.max(1,t.height))}}function Tn(e,t,n,r){if(t===1)return 65;let i=e?.compiled?.bodies||[],a=e?.compiled?.materialBank?.materials||[],o=e?.getTelemetry?.()?.bodies||[],s=e=>{if(!e)return 1200;let t=a[e.primaryMatIdx],n=Math.max(120,Number(t?.heatCapacityJKgK)||450),r=Math.max(.05,Number(e.initMass)||Number(e.mass)||1);return Math.max(50,r*n)},c=n>=0&&i[n]?s(i[n]):i[0]?s(i[0]):1200;if(Array.isArray(r))for(let e of o)Math.hypot(e.pos[0]-r[0],e.pos[1]-r[1],e.pos[2]-r[2])<.45&&i[e.bodyIdx]&&(c=Math.min(c,s(i[e.bodyIdx])));return Math.max(45e3,Math.min(8e7,c*(t===2?480:420)))}r.addEventListener(`pointerdown`,e=>{if(J&&J.pointerId!==e.pointerId)return;ln(),document.activeElement&&typeof document.activeElement.blur==`function`&&document.activeElement!==document.body&&document.activeElement.blur();try{r.setPointerCapture(e.pointerId)}catch{}let{ndcX:t,ndcY:n,aspect:i}=wn(e),a=Sn(Q,i,t,n);if(K===`build`&&e.button===0&&!e.altKey){if(Z>=0&&Z<Y.parts.length){let t=Y.parts[Z],n=Bn(a,t.pos);if(n!==null){let r=Vn(a,t.pos,n);J={pointerId:e.pointerId,kind:`gizmo`,axis:n,partIdx:Z,startPos:[...t.pos],startProj:r};return}}let t=Un(a,Y.parts);if(t>=0){nn(t,{multi:!1}),J={pointerId:e.pointerId,kind:`orbit`,startX:e.clientX,startY:e.clientY,startYaw:Q.yaw,startPitch:Q.pitch};return}}if(K===`simulate`&&X&&kt!==`orbit`&&e.button===0){let t=X.getTelemetry(),n=-1,r=1/0;for(let e of t.bodies||[]){let t=X.compiled.bodies[e.bodyIdx],i=Math.max(.18,t?.boundR||.25),o=[a.origin[0]-e.pos[0],a.origin[1]-e.pos[1],a.origin[2]-e.pos[2]],s=o[0]*a.dir[0]+o[1]*a.dir[1]+o[2]*a.dir[2],c=o[0]*o[0]+o[1]*o[1]+o[2]*o[2]-i*i,l=s*s-c;if(l>=0){let t=-s-Math.sqrt(l);t>.05&&t<r&&(r=t,n=e.bodyIdx)}}let i=Number.isFinite(r)?r:Q.distance,o=[a.origin[0]+a.dir[0]*i,Math.max(.05,a.origin[1]+a.dir[1]*i),a.origin[2]+a.dir[2]*i];if(n<0&&Array.isArray(t.bodies)&&t.bodies.length>0){let e=.72;for(let r of t.bodies){let t=Math.hypot(r.pos[0]-o[0],r.pos[1]-o[1],r.pos[2]-o[2]);t<e&&(e=t,n=r.bodyIdx)}}let s=kt===`grab`?1:kt===`heat`?2:3,c=Tn(X,s,n,o);X.setInteraction({mode:s,bodyIdx:n,pos:o,strength:c,radius:.42}),J={pointerId:e.pointerId,kind:`interact`,bodyIdx:n,distT:i,toolCode:s,strength:c,pos:o},Zt();return}J={pointerId:e.pointerId,kind:e.button===2||e.shiftKey?`pan`:`orbit`,startX:e.clientX,startY:e.clientY,startYaw:Q.yaw,startPitch:Q.pitch,startTarget:[...Q.target]},Zt()},{signal:o}),r.addEventListener(`pointermove`,e=>{if(!J){if(K===`build`&&Z>=0&&Z<Y.parts.length){let{ndcX:t,ndcY:n,aspect:r}=wn(e),i=Bn(Sn(Q,r,t,n),Y.parts[Z].pos),a=i===null?-1:i;a!==Pt&&(Pt=a,Zt())}else Pt!==-1&&(Pt=-1,Zt());return}if(e.pointerId===J.pointerId){if(J.kind===`orbit`){let t=e.clientX-J.startX,n=e.clientY-J.startY;Q.yaw=J.startYaw-t*.007,Q.pitch=Math.max(.06,Math.min(1.48,J.startPitch+n*.007))}else if(J.kind===`pan`){let t=(e.clientX-J.startX)*.004*Q.distance,n=(e.clientY-J.startY)*.004*Q.distance,r=Math.cos(Q.yaw),i=Math.sin(Q.yaw);Q.target[0]=J.startTarget[0]-t*r,Q.target[2]=J.startTarget[2]+t*i,Q.target[1]=Math.max(.05,J.startTarget[1]+n)}else if(J.kind===`gizmo`){let{ndcX:t,ndcY:n,aspect:r}=wn(e),i=Vn(Sn(Q,r,t,n),J.startPos,J.axis)-J.startProj;j.checked&&(i=Math.round(i*20)/20);let a=Y.parts[J.partIdx];a&&(a.pos[J.axis]=J.axis===1?Math.max(.02,Math.min(12,Number((J.startPos[1]+i).toFixed(3)))):Math.max(-12,Math.min(12,Number((J.startPos[J.axis]+i).toFixed(3)))),tn({refreshInspector:!0}))}else if(J.kind===`interact`&&X){let{ndcX:t,ndcY:n,aspect:r}=wn(e),i=Sn(Q,r,t,n),a=[i.origin[0]+i.dir[0]*J.distT,Math.max(.05,i.origin[1]+i.dir[1]*J.distT),i.origin[2]+i.dir[2]*J.distT];J.pos=a,X.setInteraction({mode:J.toolCode,bodyIdx:J.bodyIdx,pos:a,strength:J.strength,radius:.42})}}},{signal:o}),r.addEventListener(`pointerleave`,()=>{!J&&Pt!==-1&&(Pt=-1,Zt())},{signal:o});let En=e=>{(!J||e.pointerId===J.pointerId)&&Qt()};r.addEventListener(`pointerup`,En,{signal:o}),r.addEventListener(`pointercancel`,En,{signal:o}),r.addEventListener(`lostpointercapture`,En,{signal:o}),window.addEventListener(`blur`,Qt,{signal:o}),r.addEventListener(`contextmenu`,e=>e.preventDefault(),{signal:o}),r.addEventListener(`wheel`,e=>{e.preventDefault();let t=O(e),n=Math.exp(Math.max(-.4,Math.min(.4,t*.0014)));Q.distance=Math.max(.8,Math.min(12,Q.distance*n))},{passive:!1,signal:o}),window.addEventListener(`keydown`,e=>{if(e.key===`Escape`){if(se&&!se.classList.contains(`hidden`)&&se.contains(document.activeElement)){Jt({restoreFocus:!0});return}Yt({restoreFocus:!0}),Jt({restoreFocus:!0});return}if(e.code!==`Space`||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;let t=document.activeElement,n=String(t?.tagName||``).toUpperCase(),r=String(t?.getAttribute?.(`role`)||``).toLowerCase(),i=new Set([`button`,`tab`,`checkbox`,`switch`,`link`,`option`,`menuitem`]);if(!(t?.isContentEditable||n===`INPUT`||n===`TEXTAREA`||n===`SELECT`||n===`BUTTON`||n===`A`||i.has(r))){if(e.preventDefault(),q){gn(!1),$(`WebGPU device lost — reload page to simulate.`);return}K===`build`?yn(`simulate`):gn(!St)}},{signal:o});let Dn=new ResizeObserver(()=>{i(),window.innerWidth>980&&Yt({restoreFocus:!1})});Dn.observe(r),i(),T.value=l.some(e=>e.id===Y.id)?Y.id:l[0].id,W.value=Y.environment,z.value=Y.name,en(),an(),sn(),fn(),$t();function On(){if(Dt||q)return;let e=K===`build`&&Z>=0?Ft.subPrims.findIndex(e=>e.partIndex===Z):-1,t=K===`build`&&Z>=0&&Z<Y.parts.length?Y.parts[Z].pos:null,n=J?.kind===`gizmo`?J.axis:Pt,r=K===`simulate`&&J?.kind===`interact`&&Array.isArray(J.pos)?{pos:J.pos,code:J.toolCode}:null;c.render({camera:Q,compiled:Ft,session:K===`simulate`?X:null,selectedSubIdx:e,gizmoPos:t,gizmoHoverAxis:n,toolIndicator:r,overlayMode:At,lightTheme:Ut()})}let kn=0;function An(e){if(Dt||q){kn=0;return}kn=requestAnimationFrame(An);let t=Math.max(1,e-Bt);if(Bt=e,Vt=Vt*.92+1e3/t*.08,On(),K===`simulate`&&X&&St&&!Ct&&!Tt&&!q){Ht=(Ht+1)%6;let e=Ht===0,t=X;Ot(async()=>{if(Dt||q||Tt||X!==t)return;let n=await t.step(1/60,{readTelemetry:e});!Dt&&!q&&X===t&&e&&mn(n)}).catch(e=>{console.error(`[ulg-workshop-step-error]`,e)})}Xe.textContent=K===`simulate`&&X?`${Vt.toFixed(0)} FPS · t=${X.simTimeS.toFixed(2)}s`:`${Vt.toFixed(0)} FPS · CAD`}kn=requestAnimationFrame(An);function jn(){if(!Dt){Dt=!0,cancelAnimationFrame(kn),Dn.disconnect(),Gt.disconnect(),Kt?.abort(),Kt=null,a.abort(),zt&&clearTimeout(zt),_n(),c.dispose(),e?.dispose?.();try{s.destroy()}catch{}if(window.__ulgWorkshop===Mn)try{delete window.__ulgWorkshop}catch{window.__ulgWorkshop=void 0}}}window.addEventListener(`pagehide`,jn,{once:!0,signal:o});let Mn={getMode:()=>K,isPlaying:()=>St,isLightTheme:()=>Ut(),getAssembly:()=>G(Y),getCompiled:()=>Ft,getTelemetry:()=>X?X.getTelemetry():null,setMode:yn,loadPreset:e=>{let t=l.find(t=>t.id===e);t&&bn(t)},stepOnce:(e=1)=>Dt||q?Promise.resolve(null):(gn(!1),Ot(async()=>{if(Dt||q||(X||yn(`simulate`),gn(!1),Dt||q||!X))return null;let t=X,n=null;for(let r=0;r<e&&!(Dt||q||X!==t);r+=1)n=await t.step(1/60,{readTelemetry:r===e-1});return!Dt&&!q&&X===t&&n&&(mn(n),On()),n})),capturePng:()=>(On(),r.toDataURL(`image/png`)),dispose:jn};return window.__ulgWorkshop=Mn,Mn}Xn().catch(e=>{console.error(`ULG Workshop boot error:`,e);let t=document.getElementById(`toast-msg`);t&&(t.textContent=`WebGPU Error: ${e?.message||e}`,t.classList.remove(`hidden`))});