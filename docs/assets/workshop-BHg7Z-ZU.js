import{Ua as e}from"./src-_BPQr2Vw.js";import{n as t,t as n}from"./ulgExoWebTuiBridge-hXqvbaNg.js";import{B as r,G as i,Y as a,o}from"./responseFunctionGpu-Dy2kD255.js";import{i as s,n as c,r as l}from"./lawAdapterContract-3I2lF5-B.js";import{D as u,G as d,J as f,R as p,W as m,at as h,ct as g,gt as _,u as v}from"./canonicalMaterialLookup-CUSe3PU1.js";import{c as y,l as b,o as x}from"./materialDynamicsBank-CcaIGGz6.js";import{i as S,n as C,r as w,t as T}from"./schroederSpatialDirectoryGpu-_nveUkxn.js";import{t as E}from"./ppfCoreWgsl-1HbUnO74.js";import{n as D,r as O,t as k}from"./ipcPpfContactGpu-CLXSUvp6.js";import{i as A,n as j,r as M,t as N}from"./webgpuCompat-Cd24itW3.js";import{n as P}from"./simulationModuleRegistry-XwsWC1nd.js";/* empty css                      */import{B as F,E as I,H as L,I as R,O as z,R as B,S as ee,V as te,W as V,_ as ne,b as re,c as ie,d as ae,i as oe,k as se,l as ce,m as le,n as ue,p as de,s as fe,t as pe,v as me,x as he,y as ge,z as _e}from"./unifiedWorldRenderer-ChwYEv9G.js";import{i as ve,o as ye}from"./multigroupNeutronicsGpu-Bu49PzKw.js";var be=`ulg.workshop.material-physics-bank.v1`,xe=602214076e15,H=1e-28,U=1602176634e-22,Se=4*Math.PI*1e-7,Ce=92740100783e-34,we=Object.freeze([Object.freeze({key:`Cu`,label:`Copper (Cu)`,category:`conductor`}),Object.freeze({key:`Al`,label:`Aluminum (Al)`,category:`conductor`}),Object.freeze({key:`Fe`,label:`Iron (Fe)`,category:`structural`}),Object.freeze({key:`Ag`,label:`Silver (Ag)`,category:`conductor`}),Object.freeze({key:`Au`,label:`Gold (Au)`,category:`conductor`}),Object.freeze({key:`W`,label:`Tungsten (W)`,category:`structural`}),Object.freeze({key:`Ti`,label:`Titanium (Ti)`,category:`structural`}),Object.freeze({key:`Sn`,label:`Tin (Sn · Low Tm)`,category:`conductor`}),Object.freeze({key:`Pb`,label:`Lead (Pb · Dense)`,category:`structural`}),Object.freeze({key:`Zn`,label:`Zinc (Zn)`,category:`electrochem`}),Object.freeze({key:`Nd2Fe14B`,label:`Nd₂Fe₁₄B (Rare-Earth Hard Magnet)`,category:`magnetic`}),Object.freeze({key:`Co`,label:`Cobalt (Co · Ferromagnet)`,category:`magnetic`}),Object.freeze({key:`Ni`,label:`Nickel (Ni · Ferromagnet)`,category:`magnetic`}),Object.freeze({key:`Nb`,label:`Niobium (Nb · Superconductor)`,category:`magnetic`}),Object.freeze({key:`Nb3Sn`,label:`Nb₃Sn (High-Field SC)`,category:`magnetic`}),Object.freeze({key:`Li`,label:`Lithium (Li · Low χ Anode)`,category:`electrochem`}),Object.freeze({key:`Na`,label:`Sodium (Na · Low χ)`,category:`electrochem`}),Object.freeze({key:`CoO2`,label:`Cobalt Oxide (CoO₂ · High χ Cathode)`,category:`electrochem`}),Object.freeze({key:`Fe2O3`,label:`Hematite (Fe₂O₃)`,category:`electrochem`}),Object.freeze({key:`LiF`,label:`Lithium Fluoride (LiF · Electrolyte)`,category:`electrolyte`}),Object.freeze({key:`FLiBe`,label:`FLiBe Salt (Li₂BeF₄ · Molten Electrolyte)`,category:`electrolyte`}),Object.freeze({key:`NaCl`,label:`Halite Salt (NaCl · Ionic)`,category:`electrolyte`}),Object.freeze({key:`H2O`,label:`Water / Ice (H₂O)`,category:`fluid-media`}),Object.freeze({key:`SiO2`,label:`Silica Glass (SiO₂ · Insulator)`,category:`insulator`}),Object.freeze({key:`Al2O3`,label:`Alumina Ceramic (Al₂O₃ · Insulator)`,category:`insulator`}),Object.freeze({key:`C`,label:`Carbon / Graphite (C)`,category:`nuclear-carbon`}),Object.freeze({key:`UO2`,label:`Uranium Dioxide (UO₂ · Fissile)`,category:`nuclear-carbon`}),Object.freeze({key:`U`,label:`Uranium Metal (U · Fissile)`,category:`nuclear-carbon`}),Object.freeze({key:`Pu`,label:`Plutonium (Pu · Fissile)`,category:`nuclear-carbon`}),Object.freeze({key:`Th`,label:`Thorium (Th · Fertile)`,category:`nuclear-carbon`}),Object.freeze({key:`B4C`,label:`Boron Carbide (B₄C · Absorber)`,category:`nuclear-carbon`}),Object.freeze({key:`B`,label:`Boron (B · Absorber)`,category:`nuclear-carbon`}),Object.freeze({key:`Cd`,label:`Cadmium (Cd · Absorber)`,category:`nuclear-carbon`}),Object.freeze({key:`Be`,label:`Beryllium (Be · Moderator)`,category:`nuclear-carbon`}),Object.freeze({key:`Zr`,label:`Zirconium (Zr · Low-σ Cladding)`,category:`nuclear-carbon`})]),Te=`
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
`;function W(e,t,n){return Math.max(t,Math.min(n,Number.isFinite(e)?e:t))}var Ee=Object.freeze(Object.assign(Object.create(null),{FLiBe:`Li2BeF4`,Nb3Sn:`Nb3Sn`,B4C:`B4C`,UO2:`UO2`,CoO2:`CoO2`,Nd2Fe14B:`Nd2Fe14B`,"316LN":`Fe70Cr19Ni11`,Steel:`Fe97Ni3`,Brass:`Cu70Zn30`,Graphite:`C`,C_graphite:`C`,LiPF6:`LiPF6`})),De=Object.freeze(Object.assign(Object.create(null),{C:`C_graphite`,Graphite:`C_graphite`,Brass:`Cu70Zn30`,Steel:`Fe97Ni3`,FLiBe:`FLiBe`,"316LN":`316LN`,Nb3Sn:`Nb3Sn`,B4C:`B4C`,UO2:`UO2`,H2O:`H2O`,W:`W`,Cu:`Cu`,Nb:`Nb`}));function Oe(e){if(typeof e==`number`&&Number.isFinite(e))return[{Z:Math.max(1,Math.min(118,Math.trunc(e))),count:1}];let t=String(e||`Fe`).trim();if(/^\d+$/.test(t))return[{Z:Math.max(1,Math.min(118,Math.trunc(Number(t)))),count:1}];let n=Object.hasOwn(Ee,t)?Ee[t]:t;try{let e=h(n);if(e?.elements?.length>0)return e.elements}catch{}return[{Z:26,count:1}]}function ke(e){let t=0,n=0;for(let r of e){let e=Math.max(1,Number(r.count)||1),a=2.86*i(r.Z)+.19;t+=e*Math.log(Math.max(.5,a)),n+=e}return W(Math.exp(t/Math.max(1,n))-4.44,-3.5,3.5)}function Ae(e,t,n){if(t||e.length<2)return{isElectrolyte:!1,ionicSigmaSPerM:0};let r=1/0,a=-1/0,o=!1,s=!1,c=!1,l=!1,u=!1;for(let t of e){let e=i(t.Z);e<r&&(r=e),e>a&&(a=e),[9,17,35,53].includes(t.Z)&&(o=!0),[3,4,11,12,19,20,37,55].includes(t.Z)&&(s=!0),t.Z===1&&(c=!0),t.Z===8&&(l=!0),(t.Z===13||t.Z===14)&&(u=!0)}let d=Math.max(0,a-r),f=1-Math.exp(-.25*d*d),p=!u&&o&&s&&f>.55,m=e.length===2&&c&&l;return p?{isElectrolyte:!0,ionicSigmaSPerM:W(160+540*f,40,750)}:m?{isElectrolyte:!0,ionicSigmaSPerM:Math.max(8,n)}:{isElectrolyte:!1,ionicSigmaSPerM:0}}function je(e,t,n){let i=0;for(let t of e){let e=r[t.Z-1]||t.Z*2.1;i+=(Number(t.count)||1)*e*.001}i=Math.max(.001,i);let a=Math.max(10,t)/i*xe;if(n&&Number.isFinite(n.nAtom0)&&n.nAtom0>0){let t=n.nAtom0,i=t*(n.sigA1||0)*H,o=t*(n.sigF1||0)*H,s=t*(n.sigA2||0)*H,c=t*(n.sigF2||0)*H,l=t*(n.sigS12||0)*H,u=0;for(let t of e){let e=Math.max(1,r[t.Z-1]||t.Z*2.1),n=1.25*Math.cbrt(e),i=t.Z===1?20.4:.04*Math.PI*n*n;u+=a*Math.max(1,Number(t.count)||1)*i*(1-2/(3*e))*H}return{macroSigF1:W(o,0,120),macroSigF2:W(c,0,200),macroSigA1:W(i,0,150),macroSigA2:W(s,0,4e3),macroSigS12:W(l,0,250),nuFiss:W(n.nuFiss||0,0,4),eFissJ:(n.eFissMeV>0?n.eFissMeV:200)*U,macroSigTr:W(Math.max(.5,u),.5,400)}}let o=0,s=0,c=0,l=0,u=0,d=0,f=200*U,p=0;for(let t of e){let n=t.Z,i=a*Math.max(1,Number(t.count)||1),m=Math.max(1,r[n-1]||n*2.1),h=Math.max(1,Math.round(m)),g=((m-1)/(m+1))**2,v=m<=1.05?1:1+g*Math.log(Math.max(1e-9,g))/Math.max(1e-9,1-g),y=1.25*Math.cbrt(m),b=n===1?20.4:.04*Math.PI*y*y,x=b*v/9.5;if(u+=i*x*H,p+=i*b*(1-2/(3*m))*H,n>=90){let t=n===92?235:n===94?239:h,r=_(n,t)?.bindingEnergyMeV||0,a=_(n,t+1)?.bindingEnergyMeV||0,u=Math.max(0,a-r),p=n*n/(t*50.88),m=u-Math.max(4.5,6.2-14*Math.max(0,p-.68));if(f=se(n,t)*U,m>-.8){let t=e.some(e=>e.Z===8),r=n===94?.18:t?.045:.08,a=(n===94?748:585)*r,u=1.25*r+.3*(1-r),f=a*1.18+2.7*(1-r),p=u*1.6+.85*(1-r);o+=i*u*H,s+=i*a*H,c+=i*p*H,l+=i*f*H,d=Math.max(d,n===94?2.88:2.43)}else o+=i*.08*H,c+=i*.45*H,l+=i*7.4*H}else{let e=W((_(n,h)?.bindingEnergyPerNucleonMeV||7.5)/8.5,.4,1.2),t=(.04+.035*Math.sqrt(n))*e,r=.005+5e-4*n;n===5?(t=760,r=1.2):n===48?(t=2520,r=1.8):n===64?(t=49e3,r=3.5):n===72&&(t=104,r=.9),c+=i*r*H,l+=i*t*H}}let m=Math.max(0,s),h=Math.max(0,l);if(m>200){let e=200/m;m=200,h*=e}return{macroSigF1:W(o,0,120),macroSigF2:W(m,0,200),macroSigA1:W(c,0,150),macroSigA2:W(h,0,4e3),macroSigS12:W(u,0,250),nuFiss:W(d,0,4),eFissJ:f,macroSigTr:W(Math.max(.5,p),.5,400)}}function Me(e,t,n,i){if(!t)return{mSatT:0,curieTK:0};let a=e.some(e=>e.Z===26),o=e.some(e=>e.Z===24),s=e.some(e=>e.Z===28);if(a&&o&&s)return{mSatT:0,curieTK:0};let c=0;for(let t of e)c+=(Number(t.count)||1)*(r[t.Z-1]||t.Z*2.1)*.001;let l=Math.max(100,i)/Math.max(.001,c)*xe,d=a&&e.some(e=>e.Z>=58&&e.Z<=66),f=0,p=0,m=0;for(let t of e){let e=l*Math.max(1,Number(t.count)||1),n=u({Z:t.Z,isMetal:!0});if(n.groundPhase===`ferromagnetic`&&n.curieOrNeelTempK>250){let t=d?.78:.48,r=Se*e*n.magneticMomentMuB*Ce*t;f+=r,p+=n.curieOrNeelTempK*r,m+=r}else if(d&&t.Z>=58&&t.Z<=66&&n.unpaired>0){let t=Math.max(1,n.unpaired*.82),r=Se*e*t*Ce*.78;f+=r,p+=585*r,m+=r}}if(f<=1e-4)return{mSatT:0,curieTK:0};let h=m>0?d?Math.min(585,p/m):n.curieOrNeelTempK||p/m:0;return{mSatT:W(f,0,1.55),curieTK:h}}var Ne=new Map,Pe=256;function Fe(t){let n=(typeof t==`number`&&Number.isFinite(t)?a(Math.max(1,Math.min(118,Math.trunc(t))))||`Fe`:String(t||`Fe`).trim())||`Fe`;if(Ne.has(n))return Ne.get(n);let i=z(),o=Oe(n),s=Object.hasOwn(De,n)?De[n]:n,c=Object.hasOwn(i.ids,s)?i.ids[s]:void 0,l=Number.isInteger(c)?i.rows[c]:null,u=x(n===`FLiBe`?`LiF`:n===`316LN`||n===`Steel`||n===`Nd2Fe14B`?`Fe`:n===`Brass`?`Cu`:n===`Graphite`?`C`:n),d=v(o.length===1?o[0].Z:n===`Brass`?29:n===`Steel`||n===`316LN`||n===`Nd2Fe14B`?26:n,{freqHz:60,temperatureK:298.15}),f=n===`Nd2Fe14B`||n===`Brass`||n===`Steel`,p=!!(u.isMetal||d.isMetal||f||l&&l.sigmaE>1e4&&s!==`C_graphite`),m=ke(o),h=Ae(o,p,d.electricalConductivitySPerM),g=s===`C_graphite`,_=!p&&!h.isElectrolyte&&o.length===2&&o.some(e=>e.Z===8&&e.count===2)&&o.some(e=>(e.Z===25||e.Z===27||e.Z===28)&&e.count===1),y=l?.sigmaE>1e3?l.sigmaE:h.isElectrolyte?h.ionicSigmaSPerM:g?l?.sigmaE||12e4:_?2500:p?Math.max(1e4,u.electricalConductivitySPerM||d.electricalConductivitySPerM):Math.min(.01,d.electricalConductivitySPerM),b=p||g||_?W((m-.25)*18e-6,-12e-5,12e-5):0,S=l?.TcSc>0?l.TcSc:d.superconductingTcK||0,C=l?.rho0||(n===`Nd2Fe14B`?7500:u.rhoSolid),{mSatT:w,curieTK:T}=Me(o,p,d,C),E=je(o,C,l),D=l?.albedoLinear||u.albedoLinear,O=l?.f0Rgb||u.f0Rgb,k=Number.isFinite(l?.metallic)?l.metallic:u.metallic,A=Number.isFinite(l?.roughness)?l.roughness:u.roughness,j=p||g||_||k>.25||!h.isElectrolyte&&y>10?0:u.transmission,M=p&&w<=1e-4&&T<=0&&(d.relativePermeability||1)>10,N=p&&w>.05?Math.max(80,d.relativePermeability||80):M?1.003:d.relativePermeability,P=M?.003:d.magneticSusceptibilitySi,F=n===`Nd2Fe14B`?`Nd₂Fe₁₄B Magnet`:n===`Brass`?`Brass (Cu70Zn30)`:n===`Steel`?`Carbon Steel`:n===`316LN`?`316LN Austenitic Steel`:n===`FLiBe`?`FLiBe Molten Salt (Li₂BeF₄)`:u.name||n,I=Math.max(.001,o.reduce((e,t)=>e+(Number(t.count)||1)*(r[t.Z-1]||t.Z*2.1)*.001,0)),L=Math.max(10,C)/I*xe,R=Math.max(1e8,l?.K||u.bulkModulusPa||4e10),B=Math.max(0,l?.G??u.shearModulusPa??R/Math.max(.5,u.pughRatio||1.8)),ee=Math.max(1e6,l?.yieldSigma||u.yieldStressNorm*25e7||15e7),te=Math.max(2e5,l?.dhVap||(l?.dhFus||u.latentHeatFusionJKg||15e4)*12),V=Number.isFinite(l?.alphaTh)&&l.alphaTh>0?l.alphaTh:12e-6,ne=Number.isFinite(l?.Bc2)&&l.Bc2>0?l.Bc2:S>0?Math.max(2,S*1.4):0,re=Number.isFinite(l?.Jc0)&&l.Jc0>0?l.Jc0:S>0?3e9:0,ie=l?.Tm||u.meltTempK,ae=W((298.15/Math.max(100,ie)-.78)/.22,0,1),oe=u.frictionMu;if(g)oe=.065;else if(!p&&!h.isElectrolyte&&R>=15e10&&B>=1e11)oe=.11;else if(p){let e=.22;ie<650?e=.12:(u.pughRatio||1.7)>=2.1&&ie<1450&&(e=.15),oe=W(e*(1-.65*ae),.065,.45)}let se=Object.freeze({schema:be,key:n,symbol:u.key||n,name:F,species:Object.freeze(o.map(e=>Object.freeze({...e}))),rhoSolid:C,bulkModulusPa:R,shearModulusPa:B,yieldPa:ee,youngsModulusPa:u.youngsModulusPa,youngsEffNorm:u.youngsEffNorm,pughRatio:u.pughRatio,yieldStressNorm:u.yieldStressNorm,fractureStressNorm:u.fractureStressNorm,meltTempK:ie,boilTempK:l?.Tb||u.boilTempK,cpJKgK:l?.cp||u.cpJKgK,thermalCondWMK:l?.kTh||u.thermalCondWMK,latentHeatFusionJKg:l?.dhFus||u.latentHeatFusionJKg,latentHeatVapJKg:te,thermalExpK1:V,molarMassKgMol:I,nAtomM3:L,restitution:u.restitution,frictionMu:Number(oe.toFixed(3)),albedoLinear:Object.freeze([...D]),f0Rgb:Object.freeze([...O]),metallic:k,roughness:A,ior:u.ior,transmission:j,isMetal:p,isElectrolyte:h.isElectrolyte,sigmaSPerM:y,stdPotentialV:Number(m.toFixed(4)),seebeckVK:b,tcScK:S,bCrit2T:ne,jc0AM2:re,mSatT:Number(w.toFixed(4)),curieTK:T,relativePermeability:N,chiMag:P,nuclear:Object.freeze(E),accuracyTier:u.accuracyTier||e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1});if(Ne.size>=Pe){let e=Ne.keys().next().value;e!==void 0&&Ne.delete(e)}return Ne.set(n,se),se}function Ie(e=[]){let t=new Set([`Fe`]);if(Array.isArray(e))for(let n of e){let e=String(n?.material||`Fe`).trim()||`Fe`;t.add(e)}return t.size}function Le(e=[]){let t=[],n=new Map,r=e=>{let r=String(e||`Fe`).trim()||`Fe`;if(n.has(r))return n.get(r);if(t.length>=64)throw RangeError(`Workshop material bank exceeded limit (64 unique materials; cannot add "${r}")`);let i=t.length;return t.push(r),n.set(r,i),i};r(`Fe`);for(let t of e)r(t);let i=t.length,a=new Float32Array(i*40),o=[];for(let e=0;e<i;e+=1){let n=Fe(t[e]);o.push(n);let r=e*40;a[r+0]=n.rhoSolid,a[r+1]=n.youngsEffNorm,a[r+2]=n.pughRatio,a[r+3]=n.yieldStressNorm,a[r+4]=n.meltTempK,a[r+5]=n.boilTempK,a[r+6]=n.cpJKgK,a[r+7]=n.thermalCondWMK,a[r+8]=n.latentHeatFusionJKg,a[r+9]=n.fractureStressNorm,a[r+10]=n.restitution,a[r+11]=n.frictionMu,a[r+12]=n.albedoLinear[0],a[r+13]=n.albedoLinear[1],a[r+14]=n.albedoLinear[2],a[r+15]=n.metallic,a[r+16]=n.f0Rgb[0],a[r+17]=n.f0Rgb[1],a[r+18]=n.f0Rgb[2],a[r+19]=n.roughness,a[r+20]=n.ior,a[r+21]=n.transmission,a[r+22]=+!!n.isMetal,a[r+23]=+!!n.isElectrolyte,a[r+24]=n.sigmaSPerM,a[r+25]=n.stdPotentialV,a[r+26]=n.seebeckVK,a[r+27]=n.tcScK,a[r+28]=n.mSatT,a[r+29]=n.curieTK,a[r+30]=n.relativePermeability,a[r+31]=n.chiMag,a[r+32]=n.nuclear.macroSigF1,a[r+33]=n.nuclear.macroSigF2,a[r+34]=n.nuclear.macroSigA1,a[r+35]=n.nuclear.macroSigA2,a[r+36]=n.nuclear.macroSigS12,a[r+37]=n.nuclear.nuFiss,a[r+38]=n.nuclear.eFissJ,a[r+39]=n.nuclear.macroSigTr}return Object.freeze({schema:be,count:i,keys:Object.freeze(t),keyToIndex:n,materials:Object.freeze(o),packed:a})}function Re(e){let t=e?.materials||[],n=Math.max(1,t.length),r=new Float32Array(n*32);for(let e=0;e<t.length;e+=1){let n=t[e],i=e*32,a=1/Math.max(0x56bc75e2d63100000,n.nAtomM3||5e28);r[i+0]=n.rhoSolid,r[i+1]=n.bulkModulusPa,r[i+2]=n.shearModulusPa,r[i+3]=n.yieldPa,r[i+4]=n.meltTempK,r[i+5]=n.boilTempK,r[i+6]=n.cpJKgK,r[i+7]=n.thermalCondWMK,r[i+8]=n.latentHeatFusionJKg,r[i+9]=n.latentHeatVapJKg,r[i+10]=n.thermalExpK1,r[i+11]=n.molarMassKgMol,r[i+12]=n.sigmaSPerM,r[i+13]=n.tcScK,r[i+14]=n.bCrit2T,r[i+15]=n.jc0AM2,r[i+16]=(n.nuclear?.macroSigA1||0)*a,r[i+17]=(n.nuclear?.macroSigF1||0)*a,r[i+18]=(n.nuclear?.macroSigA2||0)*a,r[i+19]=(n.nuclear?.macroSigF2||0)*a,r[i+20]=(n.nuclear?.macroSigS12||0)*a,r[i+21]=n.nuclear?.nuFiss||0,r[i+22]=n.nuclear?.eFissJ||0,r[i+23]=n.nAtomM3||5e28,r[i+24]=n.albedoLinear[0],r[i+25]=n.albedoLinear[1],r[i+26]=n.albedoLinear[2],r[i+27]=n.metallic,r[i+28]=n.f0Rgb[0],r[i+29]=n.f0Rgb[1],r[i+30]=n.f0Rgb[2],r[i+31]=n.roughness}return r}Object.freeze(Object.assign(Object.create(null),{CH4:Object.freeze({reactants:Object.freeze([Object.freeze({formula:`CH4`,coefficient:1}),Object.freeze({formula:`O2`,coefficient:2})]),products:Object.freeze([Object.freeze({formula:`CO2`,coefficient:1}),Object.freeze({formula:`H2O`,coefficient:2,phase:`gas`})])}),H2:Object.freeze({reactants:Object.freeze([Object.freeze({formula:`H2`,coefficient:2}),Object.freeze({formula:`O2`,coefficient:1})]),products:Object.freeze([Object.freeze({formula:`H2O`,coefficient:2,phase:`gas`})])}),C:Object.freeze({reactants:Object.freeze([Object.freeze({formula:`C`,coefficient:1}),Object.freeze({formula:`O2`,coefficient:1})]),products:Object.freeze([Object.freeze({formula:`CO2`,coefficient:1})])})}));var ze=`ulg.workshop.emergent-assembly.v1`,Be=`ulg_workshop_emergent_templates_v1`,Ve=`ulg.workshop.eshkol-distilled-closure.v1`,He=512e3,Ue=.0015,We=Object.freeze({Box:0,Cylinder:1,Sphere:2,Tube:3,Cone:4,Torus:5,Gear:6,Blade:7}),Ge=Object.freeze([`Box`,`Cylinder`,`Sphere`,`Tube`,`Cone`,`Torus`,`Gear`,`Blade`]),Ke=Object.freeze({none:0,h2o:1,fuel_air:2,dt_plasma:3}),qe=Object.freeze({earth_lab:Object.freeze({id:`earth_lab`,label:`Earth Lab (1 atm Air, 9.81 m/s²)`,gravityY:-9.81,ambientPressurePa:101325,ambientTempK:300,floorMuScale:1}),moon_vac:Object.freeze({id:`moon_vac`,label:`Lunar Vacuum (0 Pa, 1.62 m/s²)`,gravityY:-1.62,ambientPressurePa:100,ambientTempK:250,floorMuScale:1}),mars_atmo:Object.freeze({id:`mars_atmo`,label:`Mars Bench (610 Pa, 3.72 m/s²)`,gravityY:-3.72,ambientPressurePa:610,ambientTempK:240,floorMuScale:1}),zero_g:Object.freeze({id:`zero_g`,label:`Orbital Micro-G (1 atm, 0 m/s²)`,gravityY:0,ambientPressurePa:101325,ambientTempK:300,floorMuScale:1}),high_grip:Object.freeze({id:`high_grip`,label:`High-Traction Test Track (9.81 m/s²)`,gravityY:-9.81,ambientPressurePa:101325,ambientTempK:300,floorMuScale:3})});function G(e){if(typeof e==`number`)return Number.isFinite(e)?e:null;if(typeof e==`string`){let t=e.trim();if(!t)return null;let n=Number(t);return Number.isFinite(n)?n:null}return null}function K(e,t){let n=G(e);return n===null?t:n}function q(e,t,n){return Math.max(t,Math.min(n,Number.isFinite(e)?e:t))}function Je(e=[0,0,0]){let t=K(e[0],0)*Math.PI/180,n=K(e[1],0)*Math.PI/180,r=K(e[2],0)*Math.PI/180,i=Math.cos(t*.5),a=Math.sin(t*.5),o=Math.cos(n*.5),s=Math.sin(n*.5),c=Math.cos(r*.5),l=Math.sin(r*.5),u=c*o*a-l*s*i,d=c*s*i+l*o*a,f=l*o*i-c*s*a,p=c*o*i+l*s*a,m=Math.hypot(u,d,f,p)||1;return[u/m,d/m,f/m,p/m]}function Ye(e,t){return[e[3]*t[0]+t[3]*e[0]+e[1]*t[2]-e[2]*t[1],e[3]*t[1]+t[3]*e[1]+e[2]*t[0]-e[0]*t[2],e[3]*t[2]+t[3]*e[2]+e[0]*t[1]-e[1]*t[0],e[3]*t[3]-e[0]*t[0]-e[1]*t[1]-e[2]*t[2]]}function Xe(e){return[-e[0],-e[1],-e[2],e[3]]}function Ze(e){let t=Math.hypot(e[0],e[1],e[2],e[3]);return t>1e-8?[e[0]/t,e[1]/t,e[2]/t,e[3]/t]:[0,0,0,1]}function Qe(e,t){let n=2*(e[1]*t[2]-e[2]*t[1]),r=2*(e[2]*t[0]-e[0]*t[2]),i=2*(e[0]*t[1]-e[1]*t[0]);return[t[0]+e[3]*n+(e[1]*i-e[2]*r),t[1]+e[3]*r+(e[2]*n-e[0]*i),t[2]+e[3]*i+(e[0]*r-e[1]*n)]}function $e(e){let[t,n,r,i]=e,a=t+t,o=n+n,s=r+r,c=t*a,l=t*o,u=t*s,d=n*o,f=n*s,p=r*s,m=i*a,h=i*o,g=i*s;return[1-(d+p),l-g,u+h,l+g,1-(c+p),f-m,u-h,f+m,1-(c+d)]}function et(e){let t=e[0]*(e[4]*e[8]-e[5]*e[7])-e[1]*(e[3]*e[8]-e[5]*e[6])+e[2]*(e[3]*e[7]-e[4]*e[6])<0?-1:1,n=e[0],r=e[1],i=e[2]*t,a=e[3],o=e[4],s=e[5]*t,c=e[6],l=e[7],u=e[8]*t,d=n+o+u,f,p,m,h;if(d>0){let e=Math.sqrt(d+1)*2;h=.25*e,f=(l-s)/e,p=(i-c)/e,m=(a-r)/e}else if(n>o&&n>u){let e=Math.sqrt(1+n-o-u)*2;h=(l-s)/e,f=.25*e,p=(r+a)/e,m=(i+c)/e}else if(o>u){let e=Math.sqrt(1+o-n-u)*2;h=(i-c)/e,f=(r+a)/e,p=.25*e,m=(s+l)/e}else{let e=Math.sqrt(1+u-n-o)*2;h=(a-r)/e,f=(i+c)/e,p=(s+l)/e,m=.25*e}return Ze([f,p,m,h])}function tt(e){let t=[e[0],e[1],e[2],e[3],e[4],e[5],e[6],e[7],e[8]],n=[1,0,0,0,1,0,0,0,1],r=[[0,1],[0,2],[1,2]];for(let e=0;e<8;e+=1)for(let[e,i]of r){let r=t[e*3+i];if(Math.abs(r)<1e-12)continue;let a=t[e*3+e],o=t[i*3+i],s=(o-a)/(2*r),c=s>=0?1/(s+Math.sqrt(1+s*s)):-1/(-s+Math.sqrt(1+s*s)),l=1/Math.sqrt(1+c*c),u=c*l;t[e*3+e]=a-c*r,t[i*3+i]=o+c*r,t[e*3+i]=0,t[i*3+e]=0;let d=3-e-i,f=t[d*3+e],p=t[d*3+i];t[d*3+e]=l*f-u*p,t[e*3+d]=t[d*3+e],t[d*3+i]=u*f+l*p,t[i*3+d]=t[d*3+i];for(let t=0;t<3;t+=1){let r=n[t*3+e],a=n[t*3+i];n[t*3+e]=l*r-u*a,n[t*3+i]=u*r+l*a}}return{diag:[Math.max(1e-5,t[0]),Math.max(1e-5,t[4]),Math.max(1e-5,t[8])],quat:et(n)}}function nt(e,t){let n=e.shape||`Box`,r=Math.max(.015,K(e.scale?.[0],.12)),i=Math.max(.015,K(e.scale?.[1],.12)),a=Math.max(.015,K(e.scale?.[2],.12)),o=q(K(e.innerRadiusRatio,.65),.15,.92),s=0,c=0,l=0,u=0;if(n===`Sphere`){let e=Math.max(.015,(r+i+a)/3);s=4/3*Math.PI*e*e*e;let n=Math.max(1e-4,s*t);return c=.4*n*e*e,l=c,u=c,{vol:s,mass:n,inertiaLocal:[c,l,u],boundR:e}}if(n===`Cylinder`||n===`Gear`){let e=.5*(r+a),o=2*i;s=Math.PI*e*e*o*(n===`Gear`?.92:1);let d=Math.max(1e-4,s*t);return l=.5*d*e*e,c=1/12*d*(3*e*e+o*o),u=c,{vol:s,mass:d,inertiaLocal:[c,l,u],boundR:Math.hypot(e,i)}}if(n===`Tube`){let e=.5*(r+a),n=e*o,d=2*i;s=Math.max(1e-6,Math.PI*(e*e-n*n)*d);let f=Math.max(1e-4,s*t);return l=.5*f*(e*e+n*n),c=1/12*f*(3*(e*e+n*n)+d*d),u=c,{vol:s,mass:f,inertiaLocal:[c,l,u],boundR:Math.hypot(e,i)}}if(n===`Torus`){let e=Math.max(.02,.5*(r+a)*.72),n=Math.max(.012,Math.min(i,.5*(r+a)*.28));s=2*Math.PI*Math.PI*e*n*n;let o=Math.max(1e-4,s*t);return l=o*(e*e+.75*n*n),c=o*(.5*e*e+.625*n*n),u=c,{vol:s,mass:o,inertiaLocal:[c,l,u],boundR:Math.hypot(e+n,n)}}if(n===`Cone`){let e=.5*(r+a),n=2*i;s=1/3*Math.PI*e*e*n;let o=Math.max(1e-4,s*t);return l=.3*o*e*e,c=.15*o*e*e+.0375*o*n*n,u=c,{vol:s,mass:o,inertiaLocal:[c,l,u],comLocal:[0,-.5*i,0],boundR:Math.hypot(e,1.5*i)}}s=8*r*i*a;let d=Math.max(1e-4,s*t);return c=1/3*d*(i*i+a*a),l=1/3*d*(r*r+a*a),u=1/3*d*(r*r+i*i),{vol:s,mass:d,inertiaLocal:[c,l,u],comLocal:[0,0,0],boundR:Math.hypot(r,i,a)}}function rt(e,t,n=``){return typeof e==`string`&&e.trim().slice(0,t).trim()||n}function it(e){if(!e||typeof e!=`object`||Array.isArray(e)||e.schema!==`ulg.workshop.eshkol-distilled-closure.v1`||!Array.isArray(e.validityBox)||e.validityBox.length<2)return null;let t=G(e.validityBox[0]),n=G(e.validityBox[1]);if(t===null||n===null||!(n>t)||!Array.isArray(e.coefficients)||e.coefficients.length===0||e.coefficients.length>64)return null;let r=[];for(let t=0;t<e.coefficients.length;t+=1){let n=G(e.coefficients[t]);if(n===null)return null;r.push(n)}let i=G(e.degree),a=G(e.maxRelError),o=G(e.maxAbsError);if(i===null||a===null||a<0)return null;let s=rt(e.axisName,48,`temperatureK`),c=rt(e.axisUnit,16,``),l=rt(e.observable,48,`observable`),u=rt(e.outputUnit,16,``),d=rt(e.geometryFingerprint,128,``),f=Array.isArray(e.packedGpuTable)&&e.packedGpuTable.length<=256?e.packedGpuTable.map(e=>K(e,0)):[];return Object.freeze({schema:Ve,lawId:rt(e.lawId,128,`workshop-distilled:${l}`),sourceHash:rt(e.sourceHash,128,``),domainHash:rt(e.domainHash,128,``),invalidationKey:rt(e.invalidationKey,128,``),geometryFingerprint:d,axisName:s,axisUnit:c,observable:l,outputUnit:u,validityBox:Object.freeze([t,n]),degree:Math.max(1,Math.min(32,Math.trunc(i))),coefficients:Object.freeze(r),packedGpuTable:Object.freeze(f),maxAbsError:o===null?0:Math.max(0,o),maxRelError:Math.max(0,a),certifiedWithinTolerance:!!(e.certifiedWithinTolerance&&a<=.25),fallbackPolicy:`strict`,scientificValidation:!1,distilledAtIso:rt(e.distilledAtIso,40,``)})}function at(e={},t=0){let n=e&&typeof e==`object`&&!Array.isArray(e)?e:{},r=Ge.includes(n.shape)?n.shape:`Box`,i=String(n.cavityFill||`none`).trim().toLowerCase(),a=Object.prototype.hasOwnProperty.call(Ke,i)?i:`none`,o=(typeof n.id==`string`?n.id.trim().slice(0,64).trim():``)||`part-${t+1}`,s=(typeof n.material==`string`?n.material.trim().slice(0,24).trim():``)||`Fe`,c=(typeof n.name==`string`?n.name.trim().slice(0,64).trim():``)||`${s} ${r} ${t+1}`,l=(typeof n.weldGroupId==`string`?n.weldGroupId.trim().slice(0,48).trim():``)||null,u=Array.isArray(n.pos)?n.pos:[],d=Array.isArray(n.rotDeg)?n.rotDeg:[],f=Array.isArray(n.scale)?n.scale:[],p=Array.isArray(n.magnetizationT)?n.magnetizationT:[0,0,0],m=Array.isArray(n.initVel)?n.initVel:[0,0,0],h=Array.isArray(n.initAngVel)?n.initAngVel:[0,0,0];return{id:o,name:c,shape:r,material:s,pos:[q(K(u[0],0),-12,12),q(K(u[1],.3),.02,12),q(K(u[2],0),-12,12)],rotDeg:[q(K(d[0],0),-360,360),q(K(d[1],0),-360,360),q(K(d[2],0),-360,360)],scale:[q(K(f[0],.14),.015,4),q(K(f[1],.14),.015,4),q(K(f[2],.14),.015,4)],innerRadiusRatio:q(K(n.innerRadiusRatio,.68),.18,.9),teeth:Math.max(6,Math.min(24,Math.round(K(n.teeth,12)))),weldGroupId:l,isStatic:!!n.isStatic,tempK:q(K(n.tempK,300),1.8,18e7),initVel:[q(K(m[0],0),-50,50),q(K(m[1],0),-50,50),q(K(m[2],0),-50,50)],initAngVel:[q(K(h[0],0),-120,120),q(K(h[1],0),-120,120),q(K(h[2],0),-120,120)],magnetizationT:[q(K(p[0],0),-2.5,2.5),q(K(p[1],0),-2.5,2.5),q(K(p[2],0),-2.5,2.5)],coilCurrentA:q(K(n.coilCurrentA,0),-5e6,5e6),cavityFill:a,continuum:!!n.continuum}}function ot(e={}){let t=e&&typeof e==`object`&&!Array.isArray(e)?e:{},n=Array.isArray(t.parts)?t.parts.filter(e=>e&&typeof e==`object`&&!Array.isArray(e)).slice(0,384):[],r=new Set,i=n.map((e,t)=>{let n=at(e,t),i=n.id,a=1;for(;r.has(i);)i=`${n.id.slice(0,56)}-${a}`,a+=1;return r.add(i),{...n,id:i}}),a=typeof t.environment==`string`&&Object.prototype.hasOwnProperty.call(qe,t.environment)?t.environment:`earth_lab`,o=rt(t.id,64,``),s=rt(t.name,80,``);return{schema:ze,id:o||`custom-assembly`,name:s||`Untitled Assembly`,description:rt(t.description,320,``),environment:a,parts:i,eshkolClosure:it(t.eshkolClosure)}}function st(e){let t=ot(e),n=new Map,r=0;return{schema:ze,id:`anon`,name:`anon`,description:``,environment:t.environment,eshkolClosure:null,parts:t.parts.map((e,t)=>{let i=null;return e.weldGroupId&&(n.has(e.weldGroupId)||(n.set(e.weldGroupId,`g${r}`),r+=1),i=n.get(e.weldGroupId)),{...e,id:`p${t}`,name:`p${t}`,weldGroupId:i}})}}var ct=Math.cos(-.45),lt=Math.sin(-.45),ut=Math.cos(.45),J=Math.sin(.45);function dt(e,t){let n=t[0],r=t[1],i=t[2],a=e.scale,o=Math.max(.015,a[0]),s=Math.max(.015,a[1]),c=Math.max(.015,a[2]),l=e.shape;if(l===`Sphere`){let e=Math.max(.015,(o+s+c)/3);return Math.hypot(n,r,i)-e}if(l===`Cylinder`||l===`Gear`){let e=.5*(o+c),t=Math.hypot(n,i)-e,a=Math.abs(r)-s;return Math.hypot(Math.max(t,0),Math.max(a,0))+Math.min(Math.max(t,a),0)}if(l===`Tube`){let t=.5*(o+c),a=t*q(e.innerRadiusRatio||.65,.15,.92),l=Math.hypot(n,i),u=Math.max(l-t,a-l),d=Math.abs(r)-s;return Math.hypot(Math.max(u,0),Math.max(d,0))+Math.min(Math.max(u,d),0)}if(l===`Torus`){let e=.5*(o+c),t=Math.max(.02,e*.72),a=Math.max(.012,Math.min(s,e*.28));return Math.hypot(Math.hypot(n,i)-t,r)-a}if(l===`Cone`){let e=.5*(o+c),t=2*s,a=Math.hypot(n,i),l=r-s,u=e,d=-t,f=u*u+d*d,p=q((a*u+l*d)/Math.max(1e-12,f),0,1),m=a-u*p,h=l-d*p,g=a-e*q(a/Math.max(1e-12,e),0,1),_=l+t,v=Math.min(m*m+h*h,g*g+_*_),y=Math.max(d*(a-e)-u*(l+t),-(l+t),l);return Math.sqrt(v)*(y<=0?-1:1)}if(l===`Blade`){let e=n*ct-i*lt,t=n*lt+i*ct;n=e,i=t}let u=Math.abs(n)-o,d=Math.abs(r)-s,f=Math.abs(i)-c;return Math.hypot(Math.max(u,0),Math.max(d,0),Math.max(f,0))+Math.min(Math.max(u,d,f),0)}function ft(e){let t=Je(e.rotDeg),n=Xe(t),r=e.pos,i=e.scale,a=Math.max(.015,i[0]),o=Math.max(.015,i[1]),s=Math.max(.015,i[2]),c=e.shape,l=[];if(c===`Sphere`){let e=Math.max(.015,(a+o+s)/3);l.push([0,0,0],[e,0,0],[-e,0,0],[0,e,0],[0,-e,0],[0,0,e],[0,0,-e]);let t=e/Math.sqrt(3);for(let e of[-t,t])for(let n of[-t,t])for(let r of[-t,t])l.push([e,n,r])}else if(c===`Tube`){let t=.5*(a+s),n=t*q(e.innerRadiusRatio||.65,.15,.92),r=.5*(t+n);for(let e of[-o,0,o])for(let i=0;i<12;i+=1){let a=i/12*Math.PI*2,o=Math.cos(a),s=Math.sin(a);l.push([t*o,e,t*s]),l.push([r*o,e,r*s]),l.push([n*o,e,n*s])}}else if(c===`Cylinder`||c===`Gear`){let e=.5*(a+s);l.push([0,0,0],[0,-o,0],[0,o,0]);for(let t of[-o,0,o])for(let n=0;n<12;n+=1){let r=n/12*Math.PI*2;l.push([e*Math.cos(r),t,e*Math.sin(r)])}}else if(c===`Cone`){let e=.5*(a+s);l.push([0,o,0],[0,-o,0],[0,0,0]);for(let t=0;t<12;t+=1){let n=t/12*Math.PI*2,r=Math.cos(n),i=Math.sin(n);l.push([e*r,-o,e*i],[.5*e*r,0,.5*e*i])}}else if(c===`Torus`){let e=.5*(a+s),t=Math.max(.02,e*.72),n=Math.max(.012,Math.min(o,e*.28));for(let e=0;e<16;e+=1){let r=e/16*Math.PI*2,i=Math.cos(r),a=Math.sin(r);l.push([t*i,0,t*a],[(t+n)*i,0,(t+n)*a],[(t-n)*i,0,(t-n)*a],[t*i,n,t*a],[t*i,-n,t*a])}}else for(let e of[-1,0,1])for(let t of[-1,0,1])for(let n of[-1,0,1]){let r=e*a,i=t*o,u=n*s;if(c===`Blade`){let e=r*ut-u*J,t=r*J+u*ut;r=e,u=t}l.push([r,i,u])}let u=1/0,d=1/0,f=1/0,p=-1/0,m=-1/0,h=-1/0,g=Array(l.length);for(let e=0;e<l.length;e+=1){let n=Qe(t,l[e]),i=n[0]+r[0],a=n[1]+r[1],o=n[2]+r[2];g[e]=[i,a,o],i<u&&(u=i),i>p&&(p=i),a<d&&(d=a),a>m&&(m=a),o<f&&(f=o),o>h&&(h=o)}return{part:e,pos:r,invQ:n,worldPts:g,min:[u,d,f],max:[p,m,h]}}function pt(e,t){let n=[t[0]-e.pos[0],t[1]-e.pos[1],t[2]-e.pos[2]];return dt(e.part,Qe(e.invQ,n))}function mt(e,t,n=Ue,r=null,i=null){let a=r||ft(e),o=i||ft(t),s=Math.max(0,a.min[0]-o.max[0],o.min[0]-a.max[0]),c=Math.max(0,a.min[1]-o.max[1],o.min[1]-a.max[1]),l=Math.max(0,a.min[2]-o.max[2],o.min[2]-a.max[2]);if(s*s+c*c+l*l>n*n)return!1;for(let e=0;e<a.worldPts.length;e+=1)if(pt(o,a.worldPts[e])<=n)return!0;for(let e=0;e<o.worldPts.length;e+=1)if(pt(a,o.worldPts[e])<=n)return!0;let u=.5*n,d=Math.max(a.min[0],o.min[0])-u,f=Math.min(a.max[0],o.max[0])+u,p=Math.max(a.min[1],o.min[1])-u,m=Math.min(a.max[1],o.max[1])+u,h=Math.max(a.min[2],o.min[2])-u,g=Math.min(a.max[2],o.max[2])+u;if(d<=f&&p<=m&&h<=g)for(let e=0;e<3;e+=1){let t=d+(f-d)*(e*.5);for(let e=0;e<3;e+=1){let n=p+(m-p)*(e*.5);for(let e=0;e<3;e+=1){let r=[t,n,h+(g-h)*(e*.5)];if(pt(a,r)<=u&&pt(o,r)<=u)return!0}}}return!1}function ht(e=[],t=Ue){let n=Array.isArray(e)?e:[],r=n.map(e=>ft(at(e))),i=new Map,a=[];for(let e=0;e<n.length;e+=1){let t=r[e].part;if(t.weldGroupId){let n=i.get(t.weldGroupId);n||(n={weldGroupId:t.weldGroupId,partIndices:[]},i.set(t.weldGroupId,n),a.push({kind:`weld`,bucket:n})),n.partIndices.push(e)}else a.push({kind:`single`,partIndex:e,key:t.id})}let o=[],s=[];for(let e of a){if(e.kind===`single`){o.push({key:e.key,weldGroupId:null,partIndices:[e.partIndex]});continue}let{weldGroupId:n,partIndices:i}=e.bucket;if(i.length<=1){o.push({key:n,weldGroupId:n,partIndices:[...i]});continue}let a=new Uint8Array(i.length),c=[];for(let e=0;e<i.length;e+=1){if(a[e])continue;a[e]=1;let n=[e],o=[];for(;n.length>0;){let e=i[n.shift()];o.push(e);for(let o=0;o<i.length;o+=1){if(a[o])continue;let s=i[o];mt(r[e].part,r[s].part,t,r[e],r[s])&&(a[o]=1,n.push(o))}}c.push(o)}if(c.length===1)o.push({key:n,weldGroupId:n,partIndices:c[0]});else{s.push({weldGroupId:n,componentCount:c.length,components:c.map(e=>e.map(e=>r[e].part.id))});for(let e=0;e<c.length;e+=1)o.push({key:`${n}#${e}`,weldGroupId:n,partIndices:c[e]})}}return{groups:o,disconnectedWeldSplits:s,probes:r}}function gt(e,{gridDims:t=[24,18,24],domainPaddingM:n=.55}={}){let r=ot(e),i=qe[r.environment]||qe.earth_lab,a=Le(r.parts.map(e=>e.material)),o=[],s=[];for(let e=0;e<r.parts.length;e+=1){let t=r.parts[e];t.continuum?s.push({...t,matIdx:a.keyToIndex.get(t.material)??0}):o.push(t)}let{groups:c,disconnectedWeldSplits:l}=ht(o,Ue);if(c.length>96)throw RangeError(`Assembly exceeds 96 rigid body limit (${c.length} physical bodies)`);let u=[],d=[],f=1/0,p=0,m=1/0,h=-1/0,g=1.6,_=-1/0;for(let e=0;e<s.length;e+=1){let t=s[e],n=Math.hypot(t.scale[0],t.scale[1],t.scale[2]);f=Math.min(f,t.pos[0]-n),h=Math.max(h,t.pos[0]+n),p=Math.min(p,Math.max(0,t.pos[1]-n)),g=Math.max(g,t.pos[1]+n),m=Math.min(m,t.pos[2]-n),_=Math.max(_,t.pos[2]+n)}let v=!1,y=!1,b=!1,x=!1,S=!1,C=!1,w=1/0,T=-1/0;for(let e=0;e<c.length;e+=1){let t=c[e],n=t.partIndices.map(e=>{let t=o[e],n=a.keyToIndex.get(t.material)??0,r=a.materials[n];return{partIndex:e,part:t,matIdx:n,mat:r,geom:nt(t,r.rhoSolid),qWorld:Je(t.rotDeg)}}),r=n.some(e=>e.part.isStatic),i=0,s=0,l=0,p=0,E=0,D=0,O=0,k=0,A=0,j=0,M=0;for(let e of n){let t=e.geom.comLocal?Qe(e.qWorld,e.geom.comLocal):[0,0,0];e.posCm=[e.part.pos[0]+t[0],e.part.pos[1]+t[1],e.part.pos[2]+t[2]],i+=e.geom.mass,s+=e.geom.mass*e.posCm[0],l+=e.geom.mass*e.posCm[1],p+=e.geom.mass*e.posCm[2],E+=e.geom.mass*e.part.tempK,D+=e.geom.mass*e.part.initVel[0],O+=e.geom.mass*e.part.initVel[1],k+=e.geom.mass*e.part.initVel[2],A+=e.geom.mass*e.part.initAngVel[0],j+=e.geom.mass*e.part.initAngVel[1],M+=e.geom.mass*e.part.initAngVel[2];let n=Math.hypot(e.part.magnetizationT[0],e.part.magnetizationT[1],e.part.magnetizationT[2]);(e.mat.nuclear.macroSigF2>1e-4||e.mat.nuclear.macroSigF1>1e-4)&&(v=!0),(e.mat.isElectrolyte||e.mat.mSatT>.05&&n>1e-4||Math.abs(e.part.coilCurrentA)>1)&&(y=!0),!e.mat.isElectrolyte&&e.mat.sigmaSPerM>10&&(e.part.tempK<w&&(w=e.part.tempK),e.part.tempK>T&&(T=e.part.tempK)),e.part.cavityFill===`h2o`&&(b=!0,C=!0),e.part.cavityFill===`fuel_air`&&(b=!0,S=!0),e.part.cavityFill===`dt_plasma`&&(y=!0,x=!0)}let N=1/Math.max(1e-6,i);s*=N,l*=N,p*=N,E*=N,D*=N,O*=N,k*=N,A*=N,j*=N,M*=N;let P=[0,Math.sin(-.225),0,Math.cos(-.225)],F=[0,0,0,0,0,0,0,0,0];for(let e of n){let t=e.part.shape===`Blade`?Ze(Ye(e.qWorld,P)):e.qWorld;e.qInertia=t;let n=$e(t),[r,i,a]=e.geom.inertiaLocal;for(let e=0;e<3;e+=1)for(let t=0;t<3;t+=1)F[e*3+t]+=n[e*3+0]*r*n[t*3+0]+n[e*3+1]*i*n[t*3+1]+n[e*3+2]*a*n[t*3+2];let o=e.posCm[0]-s,c=e.posCm[1]-l,u=e.posCm[2]-p,d=o*o+c*c+u*u;F[0]+=e.geom.mass*(d-o*o),F[1]+=e.geom.mass*(-o*c),F[2]+=e.geom.mass*(-o*u),F[3]+=e.geom.mass*(-c*o),F[4]+=e.geom.mass*(d-c*c),F[5]+=e.geom.mass*(-c*u),F[6]+=e.geom.mass*(-u*o),F[7]+=e.geom.mass*(-u*c),F[8]+=e.geom.mass*(d-u*u)}let{diag:I,quat:L}=n.length===1?{diag:n[0].geom.inertiaLocal,quat:n[0].qInertia}:tt(F),R=Xe(L),z=d.length,B=.05;for(let t of n){let n=Qe(R,[t.part.pos[0]-s,t.part.pos[1]-l,t.part.pos[2]-p]),r=Ze(Ye(R,t.qWorld)),i=Math.hypot(n[0],n[1],n[2])+t.geom.boundR;i>B&&(B=i),f=Math.min(f,t.part.pos[0]-t.geom.boundR),h=Math.max(h,t.part.pos[0]+t.geom.boundR),g=Math.max(g,t.part.pos[1]+t.geom.boundR),m=Math.min(m,t.part.pos[2]-t.geom.boundR),_=Math.max(_,t.part.pos[2]+t.geom.boundR);let a=t.part.magnetizationT,o=Math.hypot(a[0],a[1],a[2]),c=t.mat.mSatT>1e-4&&o>1e-6?Math.min(o,t.mat.mSatT)/o:0,u=[a[0]*c,a[1]*c,a[2]*c],v=Qe(Xe(t.qWorld),u);d.push({partIndex:t.partIndex,partId:t.part.id,bodyIdx:e,shapeId:We[t.part.shape]??0,matIdx:t.matIdx,localPos:n,localQuat:r,scale:[...t.part.scale],innerRadiusRatio:t.part.innerRadiusRatio,teeth:t.part.teeth,cavityFillId:Ke[t.part.cavityFill]??0,magLocal:v,coilCurrentA:t.part.coilCurrentA,tempK:t.part.tempK})}let ee=Qe(R,[A,j,M]),te=Qe(L,[I[0]*ee[0],I[1]*ee[1],I[2]*ee[2]]);u.push({bodyIdx:e,key:t.key,isStatic:r,pos:[s,l,p],quat:L,mass:r?0:i,initMass:i,linMom:r?[0,0,0]:[i*D,i*O,i*k],angMom:r?[0,0,0]:te,inertiaPrin:[Math.max(1e-5,I[0]),Math.max(1e-5,I[1]),Math.max(1e-5,I[2])],boundR:B,subOff:z,subCnt:n.length,primaryMatIdx:n[0].matIdx,avgTempK:E})}let E=u.length,D=d.length,O=new Float32Array(Math.max(1,E)*32);for(let e=0;e<E;e+=1){let t=u[e],n=e*32;O[n+0]=t.pos[0],O[n+1]=t.pos[1],O[n+2]=t.pos[2],O[n+3]=t.mass,O[n+4]=t.quat[0],O[n+5]=t.quat[1],O[n+6]=t.quat[2],O[n+7]=t.quat[3],O[n+8]=t.linMom[0],O[n+9]=t.linMom[1],O[n+10]=t.linMom[2],O[n+11]=.015,O[n+12]=t.angMom[0],O[n+13]=t.angMom[1],O[n+14]=t.angMom[2],O[n+15]=.012,O[n+16]=t.inertiaPrin[0],O[n+17]=t.inertiaPrin[1],O[n+18]=t.inertiaPrin[2],O[n+19]=t.boundR,O[n+20]=t.subOff,O[n+21]=t.subCnt,O[n+22]=t.primaryMatIdx,O[n+23]=+!!t.isStatic,O[n+24]=t.avgTempK,O[n+25]=1,O[n+26]=t.initMass,O[n+27]=0,O[n+28]=0,O[n+29]=0,O[n+30]=0,O[n+31]=0}let k=new Float32Array(Math.max(1,D)*24);for(let e=0;e<D;e+=1){let t=d[e],n=e*24;k[n+0]=t.localPos[0],k[n+1]=t.localPos[1],k[n+2]=t.localPos[2],k[n+3]=t.shapeId,k[n+4]=t.localQuat[0],k[n+5]=t.localQuat[1],k[n+6]=t.localQuat[2],k[n+7]=t.localQuat[3],k[n+8]=t.scale[0],k[n+9]=t.scale[1],k[n+10]=t.scale[2],k[n+11]=t.innerRadiusRatio,k[n+12]=t.bodyIdx,k[n+13]=t.matIdx,k[n+14]=t.teeth,k[n+15]=t.cavityFillId,k[n+16]=t.magLocal[0],k[n+17]=t.magLocal[1],k[n+18]=t.magLocal[2],k[n+19]=t.coilCurrentA,k[n+20]=t.tempK,k[n+21]=u[t.bodyIdx]?.avgTempK??t.tempK,k[n+22]=0,k[n+23]=0}Number.isFinite(f)||(f=-1.2,h=1.2,m=-1.2,_=1.2,g=1.8);let A=Math.ceil(Math.max(2.2,h-f+2*n)*2)*.5,j=Math.ceil(Math.max(1.8,g+n)*2)*.5,M=Math.ceil(Math.max(2.2,_-m+2*n)*2)*.5,N=.5*(f+h),P=.5*(m+_),F=[N-.5*A-.25,0,P-.5*M],I=[N+.5*A+.75,j,P+.5*M],L=C?0:+!!S;return Number.isFinite(w)&&Number.isFinite(T)&&T-w>10&&(y=!0),{schema:ze,assembly:r,environment:i,materialBank:a,bodies:u,subPrims:d,continuumParts:s,bodyCount:E,subCount:D,bodiesPacked:O,subsPacked:k,gridDims:[...t],domainMinM:F,domainMaxM:I,eosMode:L,disconnectedWeldSplits:l,activePhysics:Object.freeze({mechanics:E>0,continuum:s.length>0,em:y,neutronics:v,fluid:b||v,plasma:x,fuelAir:S,h2o:C})}}function _t(){let e={id:`gear-bearing-bench`,name:`1. Emergent Bearing & Gear Bench`,description:`Zero abstract joints: Cu cylinder shafts spin smoothly inside tight-clearance (2.2 mm) bolted Graphite Tube journal bearings with tooth-on-tooth meshing W/Ti gears.`,environment:`earth_lab`,parts:[{id:`base`,name:`Fe Base Plate`,shape:`Box`,material:`Fe`,pos:[0,.04,0],scale:[.88,.04,.45],weldGroupId:`frame`,isStatic:!0},{id:`bear-lf`,name:`Left Front Graphite Bearing`,shape:`Tube`,material:`C`,pos:[-.34,.48,.106],rotDeg:[90,0,0],scale:[.088,.042,.088],innerRadiusRatio:.602,weldGroupId:`frame`,isStatic:!0},{id:`bear-lr`,name:`Left Rear Graphite Bearing`,shape:`Tube`,material:`C`,pos:[-.34,.48,-.106],rotDeg:[90,0,0],scale:[.088,.042,.088],innerRadiusRatio:.602,weldGroupId:`frame`,isStatic:!0},{id:`bear-rf`,name:`Right Front Graphite Bearing`,shape:`Tube`,material:`C`,pos:[.34,.48,.106],rotDeg:[90,0,0],scale:[.088,.042,.088],innerRadiusRatio:.602,weldGroupId:`frame`,isStatic:!0},{id:`bear-rr`,name:`Right Rear Graphite Bearing`,shape:`Tube`,material:`C`,pos:[.34,.48,-.106],rotDeg:[90,0,0],scale:[.088,.042,.088],innerRadiusRatio:.602,weldGroupId:`frame`,isStatic:!0},{id:`post-lf`,name:`Left Front Stanchion`,shape:`Box`,material:`Fe`,pos:[-.34,.24,.106],scale:[.068,.165,.04],weldGroupId:`frame`,isStatic:!0},{id:`post-lr`,name:`Left Rear Stanchion`,shape:`Box`,material:`Fe`,pos:[-.34,.24,-.106],scale:[.068,.165,.04],weldGroupId:`frame`,isStatic:!0},{id:`post-rf`,name:`Right Front Stanchion`,shape:`Box`,material:`Fe`,pos:[.34,.24,.106],scale:[.068,.165,.04],weldGroupId:`frame`,isStatic:!0},{id:`post-rr`,name:`Right Rear Stanchion`,shape:`Box`,material:`Fe`,pos:[.34,.24,-.106],scale:[.068,.165,.04],weldGroupId:`frame`,isStatic:!0},{id:`shaft-l`,name:`Left Cu Shaft`,shape:`Cylinder`,material:`Cu`,pos:[-.34,.48,0],rotDeg:[90,0,0],scale:[.05,.185,.05],weldGroupId:`rotor-l`,initAngVel:[0,0,9]},{id:`gear-l`,name:`Drive Gear (12T W)`,shape:`Gear`,material:`W`,pos:[-.34,.48,0],rotDeg:[90,0,0],scale:[.365,.058,.365],teeth:12,weldGroupId:`rotor-l`,initAngVel:[0,0,9]},{id:`shaft-r`,name:`Right Cu Shaft`,shape:`Cylinder`,material:`Cu`,pos:[.34,.48,0],rotDeg:[90,0,0],scale:[.05,.185,.05],weldGroupId:`rotor-r`},{id:`gear-r`,name:`Driven Gear (12T)`,shape:`Gear`,material:`Ti`,pos:[.34,.48,0],rotDeg:[90,0,15],scale:[.365,.052,.365],teeth:12,weldGroupId:`rotor-r`}]},t={id:`electric-motor-cart`,name:`2. Electric Motor Cart (Li-Ion + Faraday Rotor)`,description:`100% emergent: horizontal Li|LiF|CoO₂ galvanic stack on a lightweight SiO₂ insulating chassis drives 3D current J radially upward through a thick Al Faraday disk between electrically isolated Nd₂Fe₁₄B stator magnets; J×B Lorentz torque spins the rear axle inside precision Al₂O₃ jewel bearings with dual thrust collars, rolling briskly forward on all 4 wheels.`,environment:`high_grip`,parts:[{id:`chassis`,name:`SiO₂ Ceramic Chassis`,shape:`Box`,material:`SiO2`,pos:[.16,.568,0],scale:[.42,.015,.255],weldGroupId:`cart-frame`},{id:`rail-l`,name:`SiO₂ Left Frame Rail`,shape:`Box`,material:`SiO2`,pos:[.02,.568,.24],scale:[.56,.015,.032],weldGroupId:`cart-frame`},{id:`rail-r`,name:`SiO₂ Right Frame Rail`,shape:`Box`,material:`SiO2`,pos:[.02,.568,-.24],scale:[.56,.015,.032],weldGroupId:`cart-frame`},{id:`hang-rl`,name:`Rear-L Bearing Hanger`,shape:`Box`,material:`Al2O3`,pos:[-.46,.454,.24],scale:[.03,.104,.024],weldGroupId:`cart-frame`},{id:`hang-rr`,name:`Rear-R Bearing Hanger`,shape:`Box`,material:`Al2O3`,pos:[-.46,.454,-.24],scale:[.03,.104,.024],weldGroupId:`cart-frame`},{id:`hang-fl`,name:`Front-L Bearing Hanger`,shape:`Box`,material:`Al2O3`,pos:[.5,.454,.24],scale:[.03,.104,.024],weldGroupId:`cart-frame`},{id:`hang-fr`,name:`Front-R Bearing Hanger`,shape:`Box`,material:`Al2O3`,pos:[.5,.454,-.24],scale:[.03,.104,.024],weldGroupId:`cart-frame`},{id:`bear-rl`,name:`Rear-L Jewel Bearing`,shape:`Tube`,material:`Al2O3`,pos:[-.46,.28,.24],rotDeg:[90,0,0],scale:[.072,.04,.072],innerRadiusRatio:.656,weldGroupId:`cart-frame`},{id:`bear-rr`,name:`Rear-R Jewel Bearing`,shape:`Tube`,material:`Al2O3`,pos:[-.46,.28,-.24],rotDeg:[90,0,0],scale:[.072,.04,.072],innerRadiusRatio:.656,weldGroupId:`cart-frame`},{id:`bear-fl`,name:`Front-L Jewel Bearing`,shape:`Tube`,material:`Al2O3`,pos:[.5,.28,.24],rotDeg:[90,0,0],scale:[.072,.04,.072],innerRadiusRatio:.656,weldGroupId:`cart-frame`},{id:`bear-fr`,name:`Front-R Jewel Bearing`,shape:`Tube`,material:`Al2O3`,pos:[.5,.28,-.24],rotDeg:[90,0,0],scale:[.072,.04,.072],innerRadiusRatio:.656,weldGroupId:`cart-frame`},{id:`bat-anode`,name:`Li Anode Block`,shape:`Box`,material:`Li`,pos:[-.01,.745,0],scale:[.11,.165,.095],weldGroupId:`cart-frame`},{id:`bat-elec`,name:`LiF Electrolyte Layer`,shape:`Box`,material:`LiF`,pos:[.2,.745,0],scale:[.1,.165,.095],weldGroupId:`cart-frame`},{id:`bat-cath`,name:`CoO₂ Cathode Block`,shape:`Box`,material:`CoO2`,pos:[.4,.745,0],scale:[.1,.165,.095],weldGroupId:`cart-frame`},{id:`bus-neg`,name:`Al Bus Bar (-)`,shape:`Box`,material:`Al`,pos:[-.26,.66,0],scale:[.2,.056,.048],weldGroupId:`cart-frame`},{id:`brush-rim`,name:`Graphite Rim Brush`,shape:`Box`,material:`C`,pos:[-.46,.602,0],scale:[.088,.072,.048],weldGroupId:`cart-frame`},{id:`bus-pos-stub`,name:`Al Cathode Crossbar (+)`,shape:`Box`,material:`Al`,pos:[.35,.87,0],scale:[.05,.044,.397],weldGroupId:`cart-frame`},{id:`bus-drop-l`,name:`Al Front Drop Lead (+Z)`,shape:`Box`,material:`Al`,pos:[.35,.525,.365],scale:[.046,.355,.032],weldGroupId:`cart-frame`},{id:`bus-drop-r`,name:`Al Front Drop Lead (-Z)`,shape:`Box`,material:`Al`,pos:[.35,.525,-.365],scale:[.046,.355,.032],weldGroupId:`cart-frame`},{id:`bus-pos-l`,name:`Al Lower Return Rail (+Z)`,shape:`Box`,material:`Al`,pos:[-.05,.18,.365],scale:[.43,.044,.032],weldGroupId:`cart-frame`},{id:`bus-pos-r`,name:`Al Lower Return Rail (-Z)`,shape:`Box`,material:`Al`,pos:[-.05,.18,-.365],scale:[.43,.044,.032],weldGroupId:`cart-frame`},{id:`brush-hub-l`,name:`Graphite Shaft Brush (+Z)`,shape:`Box`,material:`C`,pos:[-.46,.18,.365],scale:[.068,.05,.032],weldGroupId:`cart-frame`},{id:`brush-hub-r`,name:`Graphite Shaft Brush (-Z)`,shape:`Box`,material:`C`,pos:[-.46,.18,-.365],scale:[.068,.05,.032],weldGroupId:`cart-frame`},{id:`mag-hang-n`,name:`Stator Yoke (+Z)`,shape:`Box`,material:`Al2O3`,pos:[-.46,.535,.22],scale:[.075,.036,.044],weldGroupId:`cart-frame`},{id:`mag-hang-s`,name:`Stator Yoke (-Z)`,shape:`Box`,material:`Al2O3`,pos:[-.46,.535,-.22],scale:[.075,.036,.044],weldGroupId:`cart-frame`},{id:`mag-n`,name:`Nd₂Fe₁₄B Stator Magnet (+Z)`,shape:`Box`,material:`Nd2Fe14B`,pos:[-.46,.44,.21],scale:[.22,.082,.055],magnetizationT:[0,0,1.48],weldGroupId:`cart-frame`},{id:`mag-s`,name:`Nd₂Fe₁₄B Stator Magnet (-Z)`,shape:`Box`,material:`Nd2Fe14B`,pos:[-.46,.44,-.21],scale:[.22,.082,.055],magnetizationT:[0,0,1.48],weldGroupId:`cart-frame`},{id:`axle-rear`,name:`Rear Al Drive Axle`,shape:`Cylinder`,material:`Al`,pos:[-.46,.28,0],rotDeg:[90,0,0],scale:[.044,.475,.044],weldGroupId:`rear-wheels`},{id:`col-rli`,name:`Rear-L Inner Collar`,shape:`Cylinder`,material:`Al`,pos:[-.46,.28,.182],rotDeg:[90,0,0],scale:[.064,.015,.064],weldGroupId:`rear-wheels`},{id:`col-rri`,name:`Rear-R Inner Collar`,shape:`Cylinder`,material:`Al`,pos:[-.46,.28,-.182],rotDeg:[90,0,0],scale:[.064,.015,.064],weldGroupId:`rear-wheels`},{id:`col-rlo`,name:`Rear-L Outer Collar`,shape:`Cylinder`,material:`Al`,pos:[-.46,.28,.298],rotDeg:[90,0,0],scale:[.064,.015,.064],weldGroupId:`rear-wheels`},{id:`col-rro`,name:`Rear-R Outer Collar`,shape:`Cylinder`,material:`Al`,pos:[-.46,.28,-.298],rotDeg:[90,0,0],scale:[.064,.015,.064],weldGroupId:`rear-wheels`},{id:`rotor-disk`,name:`Al Faraday Rotor Disk`,shape:`Cylinder`,material:`Al`,pos:[-.46,.28,0],rotDeg:[90,0,0],scale:[.245,.056,.245],weldGroupId:`rear-wheels`},{id:`wheel-rl`,name:`Rear Left Wheel`,shape:`Cylinder`,material:`SiO2`,pos:[-.46,.28,.455],rotDeg:[90,0,0],scale:[.28,.02,.28],weldGroupId:`rear-wheels`},{id:`wheel-rr`,name:`Rear Right Wheel`,shape:`Cylinder`,material:`SiO2`,pos:[-.46,.28,-.455],rotDeg:[90,0,0],scale:[.28,.02,.28],weldGroupId:`rear-wheels`},{id:`axle-front`,name:`Front Al Axle`,shape:`Cylinder`,material:`Al`,pos:[.5,.28,0],rotDeg:[90,0,0],scale:[.044,.475,.044],weldGroupId:`front-wheels`},{id:`col-fli`,name:`Front-L Inner Collar`,shape:`Cylinder`,material:`Al`,pos:[.5,.28,.182],rotDeg:[90,0,0],scale:[.064,.015,.064],weldGroupId:`front-wheels`},{id:`col-fri`,name:`Front-R Inner Collar`,shape:`Cylinder`,material:`Al`,pos:[.5,.28,-.182],rotDeg:[90,0,0],scale:[.064,.015,.064],weldGroupId:`front-wheels`},{id:`col-flo`,name:`Front-L Outer Collar`,shape:`Cylinder`,material:`Al`,pos:[.5,.28,.298],rotDeg:[90,0,0],scale:[.064,.015,.064],weldGroupId:`front-wheels`},{id:`col-fro`,name:`Front-R Outer Collar`,shape:`Cylinder`,material:`Al`,pos:[.5,.28,-.298],rotDeg:[90,0,0],scale:[.064,.015,.064],weldGroupId:`front-wheels`},{id:`wheel-fl`,name:`Front Left Wheel`,shape:`Cylinder`,material:`SiO2`,pos:[.5,.28,.455],rotDeg:[90,0,0],scale:[.28,.02,.28],weldGroupId:`front-wheels`},{id:`wheel-fr`,name:`Front Right Wheel`,shape:`Cylinder`,material:`SiO2`,pos:[.5,.28,-.455],rotDeg:[90,0,0],scale:[.28,.02,.28],weldGroupId:`front-wheels`}]},n={id:`fission-reactor-turbine`,name:`3. Nuclear Fission Reactor & Steam Turbine`,description:`UO₂ fuel rods + C graphite moderator inside a water-filled 316LN pressure vessel go critical via GPU 2-group neutronics; drag the physical B₄C control rod down to SCRAM! Fission heat boils H₂O (Eshkol IAPWS-97 FVM) and steam accelerates a bladed Al/Ti turbine + Cu/Nd generator inside precision Graphite journal bearings.`,environment:`earth_lab`,parts:[{id:`rx-base`,name:`316LN Reactor Base`,shape:`Cylinder`,material:`316LN`,pos:[-.45,.08,0],scale:[.58,.08,.58],weldGroupId:`reactor-vessel`,isStatic:!0},{id:`rx-wall`,name:`316LN Pressure Vessel`,shape:`Tube`,material:`316LN`,pos:[-.45,.62,0],scale:[.56,.48,.56],innerRadiusRatio:.8,cavityFill:`h2o`,tempK:560,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`rx-lid`,name:`316LN Vessel Head Lid`,shape:`Tube`,material:`316LN`,pos:[-.45,1.13,0],scale:[.58,.04,.58],innerRadiusRatio:.26,tempK:540,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`mod-1`,name:`C Graphite Moderator 1`,shape:`Cylinder`,material:`C`,pos:[-.45,.535,.305],scale:[.095,.385,.095],tempK:560,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`mod-2`,name:`C Graphite Moderator 2`,shape:`Cylinder`,material:`C`,pos:[-.714,.535,-.153],scale:[.095,.385,.095],tempK:560,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`mod-3`,name:`C Graphite Moderator 3`,shape:`Cylinder`,material:`C`,pos:[-.186,.535,-.153],scale:[.095,.385,.095],tempK:560,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`fuel-1`,name:`UO₂ Fuel Bundle A`,shape:`Cylinder`,material:`UO2`,pos:[-.238,.535,.123],scale:[.115,.385,.115],tempK:640,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`fuel-2`,name:`UO₂ Fuel Bundle B`,shape:`Cylinder`,material:`UO2`,pos:[-.662,.535,.123],scale:[.115,.385,.115],tempK:640,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`fuel-3`,name:`UO₂ Fuel Bundle C`,shape:`Cylinder`,material:`UO2`,pos:[-.45,.535,-.245],scale:[.115,.385,.115],tempK:640,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`rod-guide`,name:`316LN Rod Guide Tube`,shape:`Tube`,material:`316LN`,pos:[-.45,1.3,0],scale:[.165,.2,.165],innerRadiusRatio:.72,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`b4c-rod`,name:`B₄C Control Rod Cluster`,shape:`Cylinder`,material:`B4C`,pos:[-.45,1.5,0],scale:[.095,.34,.095],tempK:340,isStatic:!0},{id:`steam-duct`,name:`316LN Steam Nozzle`,shape:`Tube`,material:`316LN`,pos:[.265,.98,0],rotDeg:[0,0,90],scale:[.108,.275,.108],innerRadiusRatio:.8,cavityFill:`h2o`,tempK:580,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`turb-base`,name:`Fe Turbine Skid Plate`,shape:`Box`,material:`Fe`,pos:[.98,.03,0],scale:[.36,.03,.2],weldGroupId:`turb-frame`,isStatic:!0},{id:`turb-stand-f`,name:`Fe Front Bearing Pedestal`,shape:`Box`,material:`Fe`,pos:[.78,.38,0],scale:[.044,.33,.11],weldGroupId:`turb-frame`,isStatic:!0},{id:`turb-stand-r`,name:`Fe Rear Bearing Pedestal`,shape:`Box`,material:`Fe`,pos:[.98,.38,0],scale:[.044,.33,.11],weldGroupId:`turb-frame`,isStatic:!0},{id:`turb-bear-f`,name:`Graphite Front Turbine Bearing`,shape:`Tube`,material:`C`,pos:[.78,.78,0],rotDeg:[0,0,90],scale:[.082,.045,.082],innerRadiusRatio:.6,weldGroupId:`turb-frame`,isStatic:!0},{id:`turb-bear-r`,name:`Graphite Rear Turbine Bearing`,shape:`Tube`,material:`C`,pos:[.98,.78,0],rotDeg:[0,0,90],scale:[.082,.045,.082],innerRadiusRatio:.6,weldGroupId:`turb-frame`,isStatic:!0},{id:`gen-stand`,name:`Fe Generator Stator Pedestal`,shape:`Box`,material:`Fe`,pos:[1.26,.31,0],scale:[.05,.27,.14],weldGroupId:`turb-frame`,isStatic:!0},{id:`gen-mag`,name:`Nd₂Fe₁₄B Generator Stator`,shape:`Box`,material:`Nd2Fe14B`,pos:[1.26,.78,0],scale:[.05,.22,.22],magnetizationT:[1.3,0,0],weldGroupId:`turb-frame`,isStatic:!0},{id:`turb-shaft`,name:`Ti Turbine Shaft`,shape:`Cylinder`,material:`Ti`,pos:[.87,.78,0],rotDeg:[0,0,90],scale:[.046,.26,.046],weldGroupId:`turbine-rotor`},{id:`turb-hub`,name:`Ti Turbine Rotor Hub`,shape:`Cylinder`,material:`Ti`,pos:[.66,.78,0],rotDeg:[0,0,90],scale:[.072,.048,.072],weldGroupId:`turbine-rotor`},{id:`turb-col-f`,name:`Ti Front Thrust Collar`,shape:`Cylinder`,material:`Ti`,pos:[.845,.78,0],rotDeg:[0,0,90],scale:[.068,.015,.068],weldGroupId:`turbine-rotor`},{id:`turb-col-r`,name:`Ti Rear Thrust Collar`,shape:`Cylinder`,material:`Ti`,pos:[.915,.78,0],rotDeg:[0,0,90],scale:[.068,.015,.068],weldGroupId:`turbine-rotor`},...[0,1,2,3,4,5].map(e=>{let t=e*60,n=t*Math.PI/180,r=.2;return{id:`blade-${e+1}`,name:`Turbine Blade ${e+1}`,shape:`Blade`,material:`Al`,pos:[.65,Number((.78+r*Math.cos(n)).toFixed(4)),Number((r*Math.sin(n)).toFixed(4))],rotDeg:[t,0,0],scale:[.026,.155,.06],weldGroupId:`turbine-rotor`}}),{id:`gen-disk`,name:`Cu Generator Disk`,shape:`Cylinder`,material:`Cu`,pos:[1.075,.78,0],rotDeg:[0,0,90],scale:[.18,.015,.18],weldGroupId:`turbine-rotor`}]},r=[{id:`cryo-base`,name:`316LN Cryostat Base`,shape:`Cylinder`,material:`316LN`,pos:[0,.07,0],scale:[.68,.07,.68],tempK:4.2,weldGroupId:`tokamak-cryo`,isStatic:!0},{id:`solenoid`,name:`Nb₃Sn Central Solenoid`,shape:`Cylinder`,material:`Nb3Sn`,pos:[0,.82,0],scale:[.25,.69,.25],tempK:4.2,coilCurrentA:45e4,weldGroupId:`tokamak-cryo`,isStatic:!0},...[0,1,2,3].map(e=>{let t=22.5+e*90,n=t*Math.PI/180,r=.885;return{id:`vessel-leg-${e+1}`,name:`316LN Vessel Pier ${e+1}`,shape:`Box`,material:`316LN`,pos:[Number((Math.cos(n)*r).toFixed(3)),.34,Number((Math.sin(n)*r).toFixed(3))],rotDeg:[0,-t,0],scale:[.045,.34,.045],tempK:450,weldGroupId:`tokamak-vessel`,isStatic:!0}}),{id:`plasma-vessel`,name:`W/316LN Plasma Torus Chamber`,shape:`Torus`,material:`W`,pos:[0,.82,0],scale:[.9,.22,.9],innerRadiusRatio:.68,tempK:900,cavityFill:`dt_plasma`,weldGroupId:`tokamak-vessel`,isStatic:!0},{id:`blanket-outer`,name:`Li Breeding Blanket Ring`,shape:`Tube`,material:`Li`,pos:[0,.82,0],scale:[.92,.16,.92],innerRadiusRatio:.92,tempK:650,weldGroupId:`tokamak-vessel`,isStatic:!0}];for(let e=0;e<8;e+=1){let t=e/8*Math.PI*2,n=e/8*360,i=.68;r.push({id:`tf-coil-${e+1}`,name:`Nb₃Sn TF Coil ${e+1}`,shape:`Torus`,material:`Nb3Sn`,pos:[Math.cos(t)*i,.82,Math.sin(t)*i],rotDeg:[90,-n,0],scale:[.58,.085,.58],tempK:4.2,coilCurrentA:85e4,weldGroupId:`tokamak-cryo`,isStatic:!0})}let i={id:`fusion-tokamak`,name:`4. Magnetic Fusion Tokamak (Nb₃Sn + D-T)`,description:`8 cryogenic Nb₃Sn superconducting Torus coils (4.2 K < Tc) generate a real 3D toroidal B-field via GPU Ampere PDE; live 1/B² Braginskii confinement sustains Eshkol Chebyshev Bosch-Hale D-T fusion inside the W/Li torus. Heat a coil above Tc with the Torch to trigger a real quench!`,environment:`earth_lab`,parts:r};function a({prefix:e,cylMat:t=`Fe`,pistonMat:n=`Al`,cavityFill:r=`fuel_air`,cylTempK:i=380,pistonY:a=.9,crankY:o=.38,crankR:s=.15,flywheelR:c=.3,flywheelHy:l=.036,initOmega:u=10,crankPinSign:d=1,initPistonVy:f=null,headInnerRadiusRatio:p=0,extraParts:m=[]}){let h=d*s,g=o,_=Math.hypot(h,a-g),v=.5*h,y=.5*(g+a),b=Math.atan2(h,a-g)*180/Math.PI,x=Number.isFinite(f)?f:d*s*u;return[{id:`${e}-base-l`,name:`${t} Bed Rail L`,shape:`Box`,material:t,pos:[-.4,.05,.02],scale:[.18,.05,.26],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-base-r`,name:`${t} Bed Rail R`,shape:`Box`,material:t,pos:[.4,.05,.02],scale:[.18,.05,.26],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-tie-f`,name:`Front Cross-Tie`,shape:`Box`,material:t,pos:[0,.05,.19],scale:[.24,.05,.05],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-tie-r`,name:`Rear Cross-Tie`,shape:`Box`,material:t,pos:[0,.05,-.19],scale:[.24,.05,.05],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-mb-f`,name:`Front Graphite Main Bearing`,shape:`Tube`,material:`C`,pos:[0,o,.19],rotDeg:[90,0,0],scale:[.098,.048,.098],innerRadiusRatio:.604,tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-mb-r`,name:`Rear Graphite Main Bearing`,shape:`Tube`,material:`C`,pos:[0,o,-.19],rotDeg:[90,0,0],scale:[.098,.048,.098],innerRadiusRatio:.604,tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-col-f`,name:`Front Block Post`,shape:`Box`,material:t,pos:[0,.195,.19],scale:[.085,.105,.046],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-col-r`,name:`Rear Block Post`,shape:`Box`,material:t,pos:[0,.195,-.19],scale:[.085,.105,.046],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-riser-f`,name:`Front Cylinder Support Column`,shape:`Box`,material:t,pos:[0,.62,.232],scale:[.085,.165,.032],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-riser-r`,name:`Rear Cylinder Support Column`,shape:`Box`,material:t,pos:[0,.62,-.232],scale:[.085,.165,.032],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-cyl-lower`,name:`${t} Lower Cylinder Skirt`,shape:`Tube`,material:t,pos:[0,.93,0],scale:[.27,.18,.27],innerRadiusRatio:.74,cavityFill:`none`,tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-cyl`,name:`${t} Upper Cylinder Chamber`,shape:`Tube`,material:t,pos:[0,1.3,0],scale:[.27,.19,.27],innerRadiusRatio:.74,cavityFill:r,tempK:i,weldGroupId:`${e}-block`,isStatic:!0},p>0?{id:`${e}-head`,name:`${t} Cylinder Head`,shape:`Tube`,material:t,pos:[0,1.56,0],scale:[.3,.09,.3],innerRadiusRatio:p,tempK:i,weldGroupId:`${e}-block`,isStatic:!0}:{id:`${e}-head`,name:`${t} Cylinder Head`,shape:`Cylinder`,material:t,pos:[0,1.56,0],scale:[.3,.09,.3],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-cj-f`,name:`Crankshaft Journal F`,shape:`Cylinder`,material:`Fe`,pos:[0,o,.21],rotDeg:[90,0,0],scale:[.056,.14,.056],tempK:i,weldGroupId:`${e}-crank`,initAngVel:[0,0,u]},{id:`${e}-cj-r`,name:`Crankshaft Journal R`,shape:`Cylinder`,material:`Fe`,pos:[0,o,-.245],rotDeg:[90,0,0],scale:[.056,.16,.056],tempK:i,weldGroupId:`${e}-crank`,initAngVel:[0,0,u]},{id:`${e}-web-f`,name:`Balanced Crank Disc Front`,shape:`Cylinder`,material:`Fe`,pos:[0,o,.112],rotDeg:[90,0,0],scale:[s+.06,.024,s+.06],tempK:i,weldGroupId:`${e}-crank`,initAngVel:[0,0,u]},{id:`${e}-web-r`,name:`Balanced Crank Disc Rear`,shape:`Cylinder`,material:`Fe`,pos:[0,o,-.112],rotDeg:[90,0,0],scale:[s+.06,.024,s+.06],tempK:i,weldGroupId:`${e}-crank`,initAngVel:[0,0,u]},{id:`${e}-cpin`,name:`Crankpin`,shape:`Cylinder`,material:`Fe`,pos:[h,g,0],rotDeg:[90,0,0],scale:[.044,.115,.044],tempK:i,weldGroupId:`${e}-crank`,initAngVel:[0,0,u]},{id:`${e}-fly`,name:`W Balanced Flywheel`,shape:`Cylinder`,material:`W`,pos:[0,o,-.325],rotDeg:[90,0,0],scale:[c,l,c],tempK:i,weldGroupId:`${e}-crank`,initAngVel:[0,0,u]},{id:`${e}-rod-big`,name:`Con-Rod Graphite Big-End`,shape:`Tube`,material:`C`,pos:[h,g,0],rotDeg:[90,0,0],scale:[.082,.082,.082],innerRadiusRatio:.576,tempK:i,weldGroupId:`${e}-conrod`,initVel:[0,x,0]},{id:`${e}-rod-arm`,name:`Con-Rod Fe Beam`,shape:`Box`,material:`Fe`,pos:[v,y,0],rotDeg:[0,0,b],scale:[.044,Math.max(.06,.5*_-.064),.044],tempK:i,weldGroupId:`${e}-conrod`,initVel:[0,x,0]},{id:`${e}-rod-sm`,name:`Con-Rod Graphite Small-End`,shape:`Tube`,material:`C`,pos:[0,a,0],rotDeg:[90,0,0],scale:[.068,.048,.068],innerRadiusRatio:.577,tempK:i,weldGroupId:`${e}-conrod`,initVel:[0,x,0]},{id:`${e}-piston`,name:`${n} Piston Crown`,shape:`Cylinder`,material:n,pos:[0,a+.165,0],scale:[.1964,.065,.1964],tempK:i,weldGroupId:`${e}-piston`,initVel:[0,x,0]},{id:`${e}-wpin`,name:`Piston Wrist Pin`,shape:`Cylinder`,material:`Fe`,pos:[0,a,0],rotDeg:[90,0,0],scale:[.036,.105,.036],tempK:i,weldGroupId:`${e}-piston`,initVel:[0,x,0]},{id:`${e}-skirt-f`,name:`Piston Boss F`,shape:`Box`,material:n,pos:[0,a+.06,.072],scale:[.064,.125,.02],tempK:i,weldGroupId:`${e}-piston`,initVel:[0,x,0]},{id:`${e}-skirt-r`,name:`Piston Boss R`,shape:`Box`,material:n,pos:[0,a+.06,-.072],scale:[.064,.125,.02],tempK:i,weldGroupId:`${e}-piston`,initVel:[0,x,0]},...m]}let o={id:`steam-piston-engine`,name:`5. Reciprocating Steam Engine`,description:`Glowing C firebox heats a Cu H₂O boiler (~435 K compressible wet steam, ~6.5 bar); throttled live steam flows through the Cu feed pipe into the upper Fe cylinder to drive the Al piston down and vent cleanly through twin wide BDC uniflow exhaust ports across multiple sustained revolutions.`,environment:`earth_lab`,parts:a({prefix:`stm`,cylMat:`Fe`,pistonMat:`Al`,cavityFill:`none`,cylTempK:415,pistonY:.9,crankR:.15,flywheelR:.34,initOmega:16,crankPinSign:-1,extraParts:[{id:`stm-fly-ring`,name:`W Flywheel Rim`,shape:`Cylinder`,material:`W`,pos:[0,.38,-.378],rotDeg:[90,0,0],scale:[.34,.028,.34],tempK:415,weldGroupId:`stm-crank`,initAngVel:[0,0,16]},{id:`stm-firebox`,name:`Hot Carbon Firebox`,shape:`Box`,material:`C`,pos:[-.78,.235,0],scale:[.28,.235,.26],tempK:780,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-boiler`,name:`Cu Steam Boiler Vessel`,shape:`Tube`,material:`Cu`,pos:[-.78,.96,0],scale:[.32,.5,.32],innerRadiusRatio:.78,cavityFill:`h2o`,tempK:435,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-boiler-lid`,name:`Cu Boiler Pressure Cap`,shape:`Cylinder`,material:`Cu`,pos:[-.78,1.49,0],scale:[.33,.04,.33],tempK:425,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-pipe`,name:`Cu Top Steam Inlet Pipe`,shape:`Tube`,material:`Cu`,pos:[-.41,1.35,0],rotDeg:[0,0,90],scale:[.072,.19,.072],innerRadiusRatio:.72,cavityFill:`none`,tempK:430,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-exhaust`,name:`Fe BDC Uniflow Exhaust Port E`,shape:`Tube`,material:`Fe`,pos:[.34,1.19,0],rotDeg:[0,0,90],scale:[.155,.13,.155],innerRadiusRatio:.84,tempK:390,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-exhaust-r`,name:`Fe BDC Uniflow Exhaust Port R`,shape:`Tube`,material:`Fe`,pos:[0,1.19,-.34],rotDeg:[90,0,0],scale:[.155,.13,.155],innerRadiusRatio:.84,tempK:390,weldGroupId:`stm-block`,isStatic:!0}]})},s={id:`two-stroke-engine`,name:`6. 2-Stroke Combustion Engine`,description:`Al cylinder bore with cool fuel-air scavenge intake plenum, wide BDC exhaust port uncovered by piston crown at bottom dead center, onboard Li|LiF|CoO₂ galvanic ignition stack heating an ambient W spark electrode inside a SiO₂ insulator, and precision Graphite bearings sustaining multi-revolution combustion.`,environment:`earth_lab`,parts:a({prefix:`ic2`,cylMat:`Al`,pistonMat:`Al`,cavityFill:`fuel_air`,cylTempK:505,pistonY:.9,crankR:.15,flywheelR:.34,initOmega:16.5,crankPinSign:1,headInnerRadiusRatio:.3,extraParts:[{id:`ic2-fly-ring`,name:`W Flywheel Rim`,shape:`Cylinder`,material:`W`,pos:[0,.38,-.378],rotDeg:[90,0,0],scale:[.34,.028,.34],tempK:505,weldGroupId:`ic2-crank`,initAngVel:[0,0,16.5]},{id:`ic2-squish-l`,name:`Al Head Squish Dome L`,shape:`Cone`,material:`Al`,pos:[-.12,1.52,0],rotDeg:[180,0,0],scale:[.045,.08,.045],tempK:505,weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-squish-r`,name:`Al Head Squish Dome R`,shape:`Cone`,material:`Al`,pos:[.12,1.52,0],rotDeg:[180,0,0],scale:[.045,.08,.045],tempK:505,weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-pad`,name:`Al₂O₃ Battery Pedestal`,shape:`Box`,material:`Al2O3`,pos:[-.7,.41,0],scale:[.36,.289,.14],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-an`,name:`Li Ignition Anode`,shape:`Box`,material:`Li`,pos:[-.46,.82,0],scale:[.12,.12,.12],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-el`,name:`LiF Ignition Electrolyte`,shape:`Box`,material:`LiF`,pos:[-.7,.82,0],scale:[.119,.119,.119],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-ca`,name:`CoO₂ Ignition Cathode`,shape:`Box`,material:`CoO2`,pos:[-.94,.82,0],scale:[.12,.12,.12],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-gnd`,name:`Al Ground Return Strap`,shape:`Box`,material:`Al`,pos:[-.295,.82,0],scale:[.055,.08,.08],tempK:505,weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-riser`,name:`Cu HT Ignition Riser`,shape:`Box`,material:`Cu`,pos:[-.94,1.41,0],scale:[.055,.47,.055],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-bus`,name:`Cu Ignition Lead`,shape:`Box`,material:`Cu`,pos:[-.52,1.88,0],scale:[.475,.04,.055],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-plug-iso`,name:`SiO₂ Spark Insulator`,shape:`Tube`,material:`SiO2`,pos:[0,1.76,0],scale:[.092,.13,.092],innerRadiusRatio:.54,weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-plug-gnd`,name:`W Spark Ground Electrode`,shape:`Box`,material:`W`,pos:[.069,1.49,0],scale:[.021,.07,.045],tempK:505,weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-plug-tip`,name:`W Spark Electrode`,shape:`Cylinder`,material:`W`,pos:[0,1.68,0],scale:[.048,.26,.048],tempK:300,weldGroupId:`ic2-plug`,isStatic:!0},{id:`ic2-exhaust`,name:`Fe BDC Exhaust Port`,shape:`Tube`,material:`Fe`,pos:[.34,1.155,0],rotDeg:[0,0,90],scale:[.134,.13,.134],innerRadiusRatio:.8,tempK:505,weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-intake`,name:`Al₂O₃ Fuel-Air Scavenge Port`,shape:`Tube`,material:`Al2O3`,pos:[-.39,1.17,0],rotDeg:[0,0,90],scale:[.125,.18,.125],innerRadiusRatio:.78,cavityFill:`fuel_air`,tempK:340,weldGroupId:`ic2-block`,isStatic:!0}]})},c={id:`four-stroke-engine`,name:`7. 4-Stroke Combustion Engine (2:1 Timing Gears)`,description:`Physical piston-conrod-crankshaft coupled via tooth-meshing 2:1 (8T→16T) timing Gears to a half-speed Fe camshaft in precision Graphite Tube bearings, with ambient galvanic W spark electrode igniting GPU Arrhenius fuel-air combustion.`,environment:`earth_lab`,parts:a({prefix:`ic4`,cylMat:`Al`,pistonMat:`Al`,cavityFill:`fuel_air`,cylTempK:505,pistonY:.9,crankR:.15,flywheelR:.34,initOmega:15,crankPinSign:1,headInnerRadiusRatio:.3,extraParts:[{id:`ic4-gear-crank`,name:`Crank Timing Gear (8T)`,shape:`Gear`,material:`Fe`,pos:[0,.38,.315],rotDeg:[90,0,0],scale:[.16,.036,.16],teeth:8,tempK:505,weldGroupId:`ic4-crank`,initAngVel:[0,0,15]},{id:`ic4-cam-post-f`,name:`Front Cam Bearing Pedestal`,shape:`Box`,material:`Al`,pos:[.41,.27,.2],scale:[.068,.17,.042],tempK:505,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-cam-post-r`,name:`Rear Cam Bearing Pedestal`,shape:`Box`,material:`Al`,pos:[.41,.27,.02],scale:[.068,.17,.042],tempK:505,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-cam-bear-f`,name:`Front Graphite Cam Bearing`,shape:`Tube`,material:`C`,pos:[.41,.51,.2],rotDeg:[90,0,0],scale:[.09,.042,.09],innerRadiusRatio:.636,tempK:505,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-cam-bear-r`,name:`Rear Graphite Cam Bearing`,shape:`Tube`,material:`C`,pos:[.41,.51,.02],rotDeg:[90,0,0],scale:[.09,.042,.09],innerRadiusRatio:.636,tempK:505,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-cam-shaft`,name:`Fe Camshaft`,shape:`Cylinder`,material:`Fe`,pos:[.41,.51,.145],rotDeg:[90,0,0],scale:[.054,.21,.054],tempK:505,weldGroupId:`ic4-cam`,initAngVel:[0,0,-7.5]},{id:`ic4-cam-collar`,name:`Fe Cam Rear Thrust Collar`,shape:`Cylinder`,material:`Fe`,pos:[.41,.51,-.042],rotDeg:[90,0,0],scale:[.078,.016,.078],tempK:505,weldGroupId:`ic4-cam`,initAngVel:[0,0,-7.5]},{id:`ic4-cam-collar-f`,name:`Fe Cam Front Thrust Collar`,shape:`Cylinder`,material:`Fe`,pos:[.41,.51,.262],rotDeg:[90,0,0],scale:[.078,.015,.078],tempK:505,weldGroupId:`ic4-cam`,initAngVel:[0,0,-7.5]},{id:`ic4-gear-cam`,name:`Cam Timing Gear (16T)`,shape:`Gear`,material:`Al`,pos:[.41,.51,.315],rotDeg:[90,0,15],scale:[.3,.036,.3],teeth:16,tempK:505,weldGroupId:`ic4-cam`,initAngVel:[0,0,-7.5]},{id:`ic4-valve-in`,name:`Ti Intake Poppet Valve Seat`,shape:`Cone`,material:`Ti`,pos:[-.12,1.52,0],rotDeg:[180,0,0],scale:[.045,.08,.045],tempK:505,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-valve-ex`,name:`Ti Exhaust Poppet Valve Seat`,shape:`Cone`,material:`Ti`,pos:[.12,1.52,0],rotDeg:[180,0,0],scale:[.045,.08,.045],tempK:505,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-exhaust`,name:`Fe Side Exhaust Port`,shape:`Tube`,material:`Fe`,pos:[.34,1.17,0],rotDeg:[0,0,90],scale:[.14,.13,.14],innerRadiusRatio:.8,tempK:505,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-intake`,name:`Al₂O₃ Fuel-Air Intake Plenum`,shape:`Tube`,material:`Al2O3`,pos:[-.39,1.17,0],rotDeg:[0,0,90],scale:[.125,.18,.125],innerRadiusRatio:.78,cavityFill:`fuel_air`,tempK:340,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-pad`,name:`Al₂O₃ Ignition Pedestal`,shape:`Box`,material:`Al2O3`,pos:[-.7,.41,0],scale:[.36,.289,.14],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-an`,name:`Li Ignition Anode`,shape:`Box`,material:`Li`,pos:[-.46,.82,0],scale:[.12,.12,.12],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-el`,name:`LiF Ignition Electrolyte`,shape:`Box`,material:`LiF`,pos:[-.7,.82,0],scale:[.119,.119,.119],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-ca`,name:`CoO₂ Ignition Cathode`,shape:`Box`,material:`CoO2`,pos:[-.94,.82,0],scale:[.12,.12,.12],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-gnd`,name:`Al Ground Strap`,shape:`Box`,material:`Al`,pos:[-.295,.82,0],scale:[.055,.08,.08],tempK:505,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-riser`,name:`Cu HT Ignition Riser`,shape:`Box`,material:`Cu`,pos:[-.94,1.41,0],scale:[.055,.47,.055],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-bus`,name:`Cu Ignition Lead`,shape:`Box`,material:`Cu`,pos:[-.52,1.88,0],scale:[.475,.04,.055],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-plug-iso`,name:`SiO₂ Spark Insulator`,shape:`Tube`,material:`SiO2`,pos:[0,1.76,0],scale:[.092,.13,.092],innerRadiusRatio:.54,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-plug-gnd`,name:`W Spark Ground Electrode`,shape:`Box`,material:`W`,pos:[.069,1.49,0],scale:[.021,.07,.045],tempK:505,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-spark`,name:`W Spark Electrode`,shape:`Cylinder`,material:`W`,pos:[0,1.68,0],scale:[.048,.26,.048],tempK:300,weldGroupId:`ic4-plug`,isStatic:!0}]})},l={id:`diesel-engine`,name:`8. Diesel Compression-Ignition Engine`,description:`Zero spark plug! Cool 430 K fuel-air charge inside a high-compression Fe cylinder is compressed adiabatically by a forged Al piston & balanced W flywheel until GPU FVM compression heating crosses Arrhenius auto-ignition (~490 K), scavenging cleanly at BDC across multiple sustained revolutions.`,environment:`earth_lab`,parts:a({prefix:`dsl`,cylMat:`Fe`,pistonMat:`Al`,cavityFill:`fuel_air`,cylTempK:435,pistonY:.9,crankR:.15,flywheelR:.34,initOmega:22,crankPinSign:1,extraParts:[{id:`dsl-comp-head`,name:`Fe High-Compression Head Plug`,shape:`Cylinder`,material:`Fe`,pos:[0,1.415,0],scale:[.194,.075,.194],tempK:435,weldGroupId:`dsl-block`,isStatic:!0},{id:`dsl-fly-ring`,name:`W Flywheel Rim`,shape:`Cylinder`,material:`W`,pos:[0,.38,-.378],rotDeg:[90,0,0],scale:[.36,.04,.36],tempK:435,weldGroupId:`dsl-crank`,initAngVel:[0,0,22]},{id:`dsl-exhaust`,name:`Fe BDC Exhaust Port`,shape:`Tube`,material:`Fe`,pos:[.34,1.13,0],rotDeg:[0,0,90],scale:[.13,.13,.13],innerRadiusRatio:.8,tempK:435,weldGroupId:`dsl-block`,isStatic:!0},{id:`dsl-intake`,name:`Al₂O₃ Scavenge Intake Plenum`,shape:`Tube`,material:`Al2O3`,pos:[-.39,1.13,0],rotDeg:[0,0,90],scale:[.118,.18,.118],innerRadiusRatio:.78,cavityFill:`fuel_air`,tempK:340,weldGroupId:`dsl-block`,isStatic:!0},{id:`dsl-inj`,name:`W High-Pressure Injector`,shape:`Cone`,material:`W`,pos:[0,1.8,0],rotDeg:[180,0,0],scale:[.055,.24,.055],tempK:435,weldGroupId:`dsl-block`,isStatic:!0}]})};return Object.freeze([e,t,n,i,o,s,c,l].map(e=>ot(e)))}function vt(){try{return typeof globalThis<`u`?globalThis.localStorage:null}catch{return null}}function yt(e=void 0){let t=e===void 0?vt():e;if(!t||typeof t.getItem!=`function`)return[];try{let e=t.getItem(Be);if(!e||e.length>512e3*8)return[];let n=JSON.parse(e);if(!Array.isArray(n))return[];let r=[];for(let e=0;e<n.length&&r.length<32;e+=1){let t=n[e];if(!(!t||typeof t!=`object`||Array.isArray(t)))try{let e=ot(t);if(ht(e.parts).groups.length>96||Ie(e.parts)>64)continue;r.push(e)}catch{}}return r}catch{return[]}}function bt(e,t=void 0,n=null){let r=t===void 0?vt():t,i=ot(e),a=[],o=new Set,s=Array.isArray(n)?n.filter(e=>e&&typeof e==`object`&&!Array.isArray(e)):r?yt(r):[];for(let e=0;e<s.length;e+=1){let t=ot(s[e]);t.id===i.id||o.has(t.id)||(o.add(t.id),a.push(t))}a.unshift(i);let c=a.slice(0,32),l=!1;if(r&&typeof r.setItem==`function`)try{r.setItem(Be,JSON.stringify(c)),l=!0}catch{l=!1}return{templates:c,persisted:l}}function xt(e,t=void 0,n=null){let r=t===void 0?vt():t,i=rt(e,64,``),a=(Array.isArray(n)?n.filter(e=>e&&typeof e==`object`&&!Array.isArray(e)).map(e=>ot(e)):r?yt(r):[]).filter(t=>t.id!==i&&t.id!==e),o=!1;if(r&&typeof r.setItem==`function`)try{r.setItem(Be,JSON.stringify(a)),o=!0}catch{o=!1}return{templates:a,persisted:o}}function St(e,t,{offset:n=[.8,0,0],tagPrefix:r=null}={}){let i=ot(e),a=ot(t),o=String(r||`drop${Date.now().toString(36).slice(-4)}`).trim().slice(0,12).trim()||`drop`,s=new Set(i.parts.map(e=>e.id)),c=new Set(i.parts.map(e=>e.weldGroupId).filter(Boolean)),l=new Map;for(let e of a.parts){if(!e.weldGroupId||l.has(e.weldGroupId))continue;let t=e.weldGroupId,n=Math.max(1,48-o.length-1),r=`${o}-${t.slice(0,n).trim()}`.slice(0,48).trim(),i=1;for(;c.has(r);){let e=`-${i}`,n=Math.max(1,48-o.length-1-e.length);r=`${o}-${t.slice(0,n).trim()}${e}`.slice(0,48).trim(),i+=1}c.add(r),l.set(t,r)}let u=K(n[0],0),d=K(n[1],0),f=K(n[2],0),p=a.parts.map(e=>{let t=Math.max(1,64-o.length-1),n=`${o}-${e.id.slice(0,t).trim()}`.slice(0,64).trim(),r=1;for(;s.has(n);){let t=`-${r}`,i=Math.max(1,64-o.length-1-t.length);n=`${o}-${e.id.slice(0,i).trim()}${t}`.slice(0,64).trim(),r+=1}return s.add(n),{...e,id:n,pos:[Number((e.pos[0]+u).toFixed(4)),Math.max(.03,Number((e.pos[1]+d).toFixed(4))),Number((e.pos[2]+f).toFixed(4))],weldGroupId:e.weldGroupId?l.get(e.weldGroupId):null}});return ot({...i,eshkolClosure:p.length>0?null:i.eshkolClosure,parts:[...i.parts,...p]})}function Ct(e){return JSON.stringify(ot(e),null,2)}function wt(e){let t=String(e||``);if(t.length>512e3)throw Error(`Workshop assembly JSON exceeds ${He} byte limit`);let n=JSON.parse(t||`{}`);if(!n||typeof n!=`object`||Array.isArray(n)||!Array.isArray(n.parts))throw Error(`Invalid Workshop assembly JSON: expected object with parts[]`);if(n.parts.length>384)throw Error(`Workshop assembly exceeds 384 primitive limit (got ${n.parts.length})`);let r=ot(n),i=new Set;for(let e=0;e<r.parts.length;e+=1){let t=r.parts[e];i.add(t.weldGroupId?`w:${t.weldGroupId}`:`s:${e}`)}if(i.size>96)throw Error(`Workshop assembly exceeds 96 rigid body limit (got ${i.size})`);let a=Ie(r.parts);if(a>64)throw Error(`Workshop assembly exceeds 64 unique material limit (got ${a})`);return r}var Tt=`unified-solid-world-rasterizer`,Et=`
${Te}
${V}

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
`;function Dt(e,{bodiesBuf:t,subsBuf:n,workshopMatBuf:r,bodyCount:i=0,subCount:a=0,matCount:o=1,after:c=[]}={}){if(!e||!e.hasSolidVoxels)throw TypeError(`createSolidWorldRasterizerOperator requires a SpatialWorld with enableSolidVoxels: true`);let{device:l,grid:u}=e,d=l.createBuffer({label:`${e.label}-solid-raster-params`,size:64,usage:R.UNIFORM|R.COPY_DST}),f=l.createShaderModule({label:`${e.label}-solid-raster-wgsl`,code:Et}),p=l.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),m=l.createPipelineLayout({bindGroupLayouts:[p]}),h=l.createComputePipeline({label:`${e.label}-clear-wrenches`,layout:m,compute:{module:f,entryPoint:`clear_world_wrenches`}}),g=l.createComputePipeline({label:`${e.label}-raster-solids`,layout:m,compute:{module:f,entryPoint:`rasterize_solid_components`}}),_=l.createBindGroup({layout:p,entries:[{binding:0,resource:{buffer:d}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:r}},{binding:4,resource:{buffer:e.solidVoxelBuf}},{binding:5,resource:{buffer:e.wrenchBuf}}]}),v=new ArrayBuffer(64),y=new Uint32Array(v,0,8),b=new Float32Array(v,32,8);y[0]=Math.max(0,i),y[1]=Math.max(0,a),y[2]=Math.max(1,o),y[3]=8,y[4]=u.nx,y[5]=u.ny,y[6]=u.nz,y[7]=u.cellCount,b[0]=u.domainMinM[0],b[1]=u.domainMinM[1],b[2]=u.domainMinM[2],b[3]=e.ambientTempK,b[4]=u.dx,b[5]=u.dy,b[6]=u.dz,b[7]=0,l.queue.writeBuffer(d,0,v);let x=!1;return Object.freeze({id:Tt,spatialAuthority:s.CANONICAL_SS_EPOCH,after:Object.freeze([...c]),isActive:e=>!!(e.hasSolidVoxels&&i>0&&a>0),encodeStep(t){if(x||i<=0||a<=0)return null;let n=t.beginComputePass({label:`${e.label}-solid-raster`});return n.setBindGroup(0,_),n.setPipeline(h),n.dispatchWorkgroups(Math.max(1,Math.ceil(i*8/64))),n.setPipeline(g),n.dispatchWorkgroups(Math.ceil(u.nx/4),Math.ceil(u.ny/4),Math.ceil(u.nz/4)),n.end(),null},dispose(){if(!x){x=!0;try{d.destroy()}catch{}}}})}var Ot=`unified-gate2-chemistry`,kt=`ulg.unified.gate2-chemistry-gpu.v1`,At=Object.freeze({id:`eshkol-stiff-rosenbrock2-chemistry@2`,schema:le,targetModule:`ulg-core/operators/facilitiesOperatorsGpu.js`,capabilities:Object.freeze([`l-stable-rosenbrock2-stiff-ode`,`exact-analytical-arrhenius-jacobian`,`exact-elemental-conservation-c-h-o-n-fe`,`strict-species-non-negativity`])}),jt=new Set([`H2`,`O2`,`N2`,`CO`,`CO2`,`SO2`,`NO`,`NO2`,`CH4`,`H2S`,`HCl`,`HF`,`Cl2`,`F2`]),Mt=Object.freeze({"active-metal-water-hydroxide":Object.freeze({eaOverRK:2100,preExpS1:600}),"acid-base-neutralization":Object.freeze({eaOverRK:2200,preExpS1:500}),"metal-acid-displacement":Object.freeze({eaOverRK:2400,preExpS1:400}),"fuel-and-hydrocarbon-combustion":Object.freeze({eaOverRK:9400,preExpS1:1e8}),"binary-covalent-synthesis":Object.freeze({eaOverRK:7800,preExpS1:4e5}),"metal-oxide-redox-displacement":Object.freeze({eaOverRK:9800,preExpS1:18e5}),"high-temp-gasification-and-nox":Object.freeze({eaOverRK:13200,preExpS1:1e6}),"binary-ionic-synthesis":Object.freeze({eaOverRK:16500,preExpS1:2e5})}),Y=Object.freeze(Object.assign(Object.create(null),{FLiBe:`Li2BeF4`,Graphite:`C`,C_graphite:`C`,"316LN":`Fe`,Steel:`Fe`,Brass:`Cu`}));function Nt(e){let t=String(e||``).trim();return t?Object.hasOwn(Y,t)?Y[t]:t:``}function X(e){let t=Nt(e);if(!t)return null;try{let e=h(t);if(e&&e.elementCount>0)return e}catch{}return null}function Pt(e){let t=b({equation:e.equation,reactants:e.reactants,products:e.products});if(t&&Number.isFinite(t.reactionEnthalpyJPerBalancedEquation))return{dHJPerEq:t.reactionEnthalpyJPerBalancedEquation,source:t.model};if(e.familyId===`fuel-and-hydrocarbon-combustion`&&e.reactants?.length===2){let t=e.reactants.find(e=>e.formula!==`O2`),n=t?X(t.formula):null,r=Number(n?.atomCounts?.[6])||0,i=Number(n?.atomCounts?.[1])||0,a=y(`CO2`),o=y(`H2O`,`gas`),s=y(`CH4`);if(n?.elementCount===2&&r>=1&&i===2*r+2&&a&&o&&s){let e=s.standardFormationEnthalpyJPerMol+(r-1)*-20630,n=r*a.standardFormationEnthalpyJPerMol+.5*i*o.standardFormationEnthalpyJPerMol-e;if(Number.isFinite(n)&&n<0)return{dHJPerEq:n*t.coefficient,source:`nist-janaf-alkane-homologous-series`}}}let n=Number(e?.energetics?.reactionEnthalpyJPerBalancedEquation);return Number.isFinite(n)?{dHJPerEq:n,source:e?.energetics?.model||`gate2-candidate-energetics`}:null}function Z(e,t,n){let r=e.reactants.find(e=>e.formula===t),i=e.reactants.find(e=>e.formula===n);if(!r||!i)return null;let a=r.coefficient*Math.max(1e-4,g(r.atomCounts)),o=i.coefficient*Math.max(1e-4,g(i.atomCounts)),s=Pt(e);if(!s||!Number.isFinite(s.dHJPerEq))return null;let c=-s.dHJPerEq/a,l=0,u=null;for(let t of e.products){let n=t.coefficient*Math.max(1e-4,g(t.atomCounts));jt.has(t.formula)||t.formula===`H2O`&&e.familyId===`fuel-and-hydrocarbon-combustion`?l+=n:u||=t.formula}let d=Mt[e.familyId]||{eaOverRK:12e3,preExpS1:1e5};return{stoichRatioBPerA:o/a,qRxnJKgA:c,gasYieldPerA:Math.min(4,l/a),eaOverRK:d.eaOverRK,preExpS1:d.preExpS1,solidProductFormula:u,enthalpySource:s.source}}function Q(e=[],{includeFuelCombustion:t=!0,includeAmbientO2:n=!0,includeAmbientH2O:r=!0}={}){let i=Array.isArray(e)?e:[],a=new Map,o=[];for(let e=0;e<i.length;e+=1){let t=X(i[e]);o.push(t?t.formula:null),t&&!a.has(t.formula)&&a.set(t.formula,e)}let s=[],c=new Set,l=e=>{if(s.length>=64)return;let t=`${e.kind}:${e.matA}:${e.matB}:${e.equation}`;c.has(t)||(c.add(t),s.push(e))};if(t){let e=p(`C8H18`,`O2`,{includeHighTempGasification:!1}).candidates.find(e=>e.atomBalance?.balanced);if(e){let t=Z(e,`C8H18`,`O2`);t&&t.qRxnJKgA>1e5&&l({kind:0,matA:0,matB:1,prodMatId:-1,equation:e.equation,familyId:e.familyId,...t})}}let u=[];r&&u.push({formula:`H2O`,specId:0}),n&&u.push({formula:`O2`,specId:1});for(let e=0;e<o.length;e+=1){let t=o[e];if(t)for(let n of u){if(t===n.formula)continue;let r=p(t,n.formula,{includeHighTempGasification:!0}).candidates.find(e=>e.atomBalance?.balanced);if(!r)continue;let i=Z(r,t,n.formula);if(!i||i.qRxnJKgA<=0)continue;let o=i.solidProductFormula&&a.has(i.solidProductFormula)?a.get(i.solidProductFormula):-1;l({kind:1,matA:e,matB:n.specId,prodMatId:o,equation:r.equation,familyId:r.familyId,...i})}}for(let e=0;e<o.length;e+=1){let t=o[e];if(t)for(let n=e+1;n<o.length;n+=1){let r=o[n];if(!r||t===r)continue;let i=p(t,r,{includeHighTempGasification:!1}).candidates.find(e=>e.atomBalance?.balanced);if(!i)continue;let s=Z(i,t,r);if(!s||s.qRxnJKgA<=1e5)continue;let c=-1;for(let e of i.products)if(a.has(e.formula)){c=a.get(e.formula);break}l({kind:2,matA:e,matB:n,prodMatId:c,equation:i.equation,familyId:i.familyId,...s})}}let d=new Float32Array(Math.max(1,s.length)*12);for(let e=0;e<s.length;e+=1){let t=s[e],n=e*12;d[n+0]=t.kind,d[n+1]=t.matA,d[n+2]=t.matB,d[n+3]=t.prodMatId,d[n+4]=t.eaOverRK,d[n+5]=t.preExpS1,d[n+6]=t.stoichRatioBPerA,d[n+7]=t.gasYieldPerA,d[n+8]=t.qRxnJKgA,d[n+9]=.25,d[n+10]=+(t.qRxnJKgA<0),d[n+11]=0}return Object.freeze({schema:kt,ruleCount:s.length,rules:Object.freeze(s),packed:d})}var Ft=`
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
`,It=`
${_e}
${V}
${I}
${Ft}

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
`,Lt=`
${F}
${_e}
${te}
${I}
${Ft}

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
`;function Rt(e,{id:t=Ot,materialKeys:n=null,includeFuelCombustion:r=!0,includeAmbientO2:i=!0,includeAmbientH2O:a=!0,after:o=[]}={}){if(!e||!e.device)throw TypeError(`createGate2ChemistryOperator requires a live SpatialWorld`);let{device:c,grid:l}=e,u=Q(Array.isArray(n)?n:Array.isArray(e.materialBank?.keys)?e.materialBank.keys:[],{includeFuelCombustion:r,includeAmbientO2:i,includeAmbientH2O:a}),d=R.STORAGE|R.COPY_DST|R.COPY_SRC,f=c.createBuffer({label:`${e.label}-gate2-chem-params`,size:32,usage:R.UNIFORM|R.COPY_DST}),p=c.createBuffer({label:`${e.label}-gate2-chem-rules`,size:Math.max(64,u.packed.byteLength),usage:d});c.queue.writeBuffer(p,0,u.packed);let m=Math.max(64,l.cellCount*32),h=c.createBuffer({label:`${e.label}-gate2-chem-scratch`,size:m,usage:d}),g=c.createBuffer({label:`${e.label}-gate2-chem-stats`,size:32,usage:d}),_=c.createBuffer({label:`${e.label}-gate2-chem-stats-read`,size:32,usage:R.MAP_READ|R.COPY_DST});c.queue.writeBuffer(g,0,new Uint32Array(8));let v=c.createShaderModule({label:`${e.label}-gate2-fluid-chem`,code:It}),y=c.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),b=c.createComputePipeline({label:`${e.label}-gate2-fluid-chem-pipe`,layout:c.createPipelineLayout({bindGroupLayouts:[y]}),compute:{module:v,entryPoint:`chem_fluid_and_voxel_iface`}}),x=t=>c.createBindGroup({layout:y,entries:[{binding:0,resource:{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:f}},{binding:2,resource:{buffer:p}},{binding:3,resource:{buffer:e.solidVoxelBuf}},{binding:4,resource:{buffer:t}},{binding:5,resource:{buffer:e.wrenchBuf}},{binding:6,resource:{buffer:g}}]}),S=x(e.fluidBufA),C=x(e.fluidBufB),w=c.createShaderModule({label:`${e.label}-gate2-mpm-chem`,code:Lt}),T=c.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:8,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),E=c.createPipelineLayout({bindGroupLayouts:[T]}),D=c.createComputePipeline({label:`${e.label}-gate2-mpm-clear`,layout:E,compute:{module:w,entryPoint:`chem_clear_scratch`}}),O=c.createComputePipeline({label:`${e.label}-gate2-mpm-splat`,layout:E,compute:{module:w,entryPoint:`chem_splat_mpm`}}),k=c.createComputePipeline({label:`${e.label}-gate2-mpm-react`,layout:E,compute:{module:w,entryPoint:`chem_react_mpm`}}),A=c.createComputePipeline({label:`${e.label}-gate2-mpm-commit`,layout:E,compute:{module:w,entryPoint:`chem_commit_mpm_to_fluid`}}),j=t=>c.createBindGroup({layout:T,entries:[{binding:0,resource:{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:f}},{binding:2,resource:{buffer:p}},{binding:3,resource:{buffer:e.materialBuf}},{binding:4,resource:{buffer:e.mpmParticlesBuf}},{binding:5,resource:{buffer:e.mpmMetaBuf}},{binding:6,resource:{buffer:h}},{binding:7,resource:{buffer:t}},{binding:8,resource:{buffer:g}}]}),M=j(e.fluidBufA),N=j(e.fluidBufB),P=new ArrayBuffer(32),F=new Uint32Array(P,0,4),I=new Float32Array(P,16,4),L=!1,z=!1,B={schema:kt,hasReadback:!1,ruleCount:u.ruleCount,rules:u.rules,reactedMassKg:0,heatReleasedJ:0,gasEvolvedKg:0,combustionPowerW:0},ee=new Uint32Array(1);function te(e,t){z||(F[0]=u.ruleCount,F[1]=e.hasMpm?e.mpmCapacity:0,F[2]=e.solidBodyCount||0,F[3]=+!!e.hasSolidVoxels,I[0]=Math.max(1e-5,Number(t)||.001),I[1]=+!!e.hasMpm,I[2]=+!!e.hasFluid,I[3]=e.simTimeS,c.queue.writeBuffer(f,0,P),c.queue.writeBuffer(g,16,ee))}function V(e,t,n,{readTelemetry:r=!1}={}){if(z||u.ruleCount===0)return null;let i=t.fluidPing===0?S:C,a=t.fluidPing===0?M:N,o=e.beginComputePass({label:`${t.label}-gate2-chem`});if(t.hasFluid&&(o.setPipeline(b),o.setBindGroup(0,i),o.dispatchWorkgroups(Math.ceil(l.nx/4),Math.ceil(l.ny/4),Math.ceil(l.nz/4))),t.hasMpm&&t.mpmCapacity>0){let e=Math.max(1,Math.ceil(l.cellCount/64)),n=Math.max(1,Math.ceil(t.mpmCapacity/64));o.setBindGroup(0,a),o.setPipeline(D),o.dispatchWorkgroups(e),o.setPipeline(O),o.dispatchWorkgroups(n),o.setPipeline(k),o.dispatchWorkgroups(n),t.hasFluid&&(o.setPipeline(A),o.dispatchWorkgroups(e))}return o.end(),r&&!L&&_.mapState===`unmapped`?(L=!0,e.copyBufferToBuffer(g,0,_,0,32),async()=>{try{if(z)return B;await _.mapAsync(GPUMapMode.READ);let e=new Float32Array(_.getMappedRange().slice(0));_.unmap(),B={schema:kt,hasReadback:!0,ruleCount:u.ruleCount,rules:u.rules,reactedMassKg:e[0],heatReleasedJ:e[1],gasEvolvedKg:e[2],combustionPowerW:e[4]}}catch{try{_.mapState===`mapped`&&_.unmap()}catch{}}finally{L=!1}return B}):null}return Object.freeze({id:t,schema:kt,canonicalSolver:At,spatialAuthority:s.CANONICAL_SS_EPOCH,after:Object.freeze([...o]),compiled:u,isActive:e=>!!((e.hasFluid||e.hasMpm)&&u.ruleCount>0),prepareStep:te,encodeStep:V,createCanonicalRosenbrockOperator:(e={})=>ne(c,e),resetStats(){c.queue.writeBuffer(g,0,new Uint32Array(8)),B={...B,hasReadback:!1,reactedMassKg:0,heatReleasedJ:0,gasEvolvedKg:0,combustionPowerW:0}},getTelemetry:()=>({...B}),dispose(){if(!z){z=!0;for(let e of[f,p,h,g,_])try{e.destroy()}catch{}}}})}var zt=`ulg.unified.workshop-mesh-ppf-gpu.v1`,Bt=.8;function Vt(e,t,n,r=0,i=1,a=0){let o=Math.hypot(e,t,n);return o>1e-8?[e/o,t/o,n/o]:[r,i,a]}function Ht(e,t,n,r,i,a){return[t*a-n*i,n*r-e*a,e*i-t*r]}function Ut(e,t,n){let r=Math.cos(.45),i=Math.sin(.45);return[e*r-n*i,t,e*i+n*r]}function Wt(e=12,t=1){let n=Math.max(6,Math.min(24,Math.round(Number(e)||12))),r=Bt*t,i=t,a=Math.PI*2/n,o=[];for(let e=0;e<n;e+=1){let t=e*a,n=[[-.28*a,r],[-.14*a,i],[.14*a,i],[.28*a,r]];for(let e=0;e<4;e+=1){let r=t+n[e][0],i=n[e][1];o.push([Math.sin(r)*i,Math.cos(r)*i])}}return o}function Gt(e,t,n,r=!1){let i=[[-e,-t,-n],[e,-t,-n],[e,t,-n],[-e,t,-n],[-e,-t,n],[e,-t,n],[e,t,n],[-e,t,n]];return{verts:r?i.map(([e,t,n])=>Ut(e,t,n)):i,tris:[[4,5,6],[4,6,7],[1,0,3],[1,3,2],[7,6,2],[7,2,3],[0,1,5],[0,5,4],[5,1,2],[5,2,6],[0,4,7],[0,7,3]]}}function Kt(e,t){let n=e.length,r=[[0,t,0],[0,-t,0]];for(let i=0;i<n;i+=1)r.push([e[i][0],t,e[i][1]]);for(let i=0;i<n;i+=1)r.push([e[i][0],-t,e[i][1]]);let i=2+n,a=[];for(let e=0;e<n;e+=1){let t=(e+1)%n;a.push([0,2+e,2+t]),a.push([1,i+t,i+e]),a.push([2+e,i+e,i+t]),a.push([2+e,i+t,2+t])}return{verts:r,tris:a}}function $(e,t,n=24){let r=[];for(let t=0;t<n;t+=1){let i=t/n*Math.PI*2;r.push([Math.sin(i)*e,Math.cos(i)*e])}return Kt(r,t)}function qt(e,t,n=12){return Kt(Wt(n,e),t)}function Jt(e){let t=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],n=[[2,4,0],[2,0,5],[2,5,1],[2,1,4],[3,0,4],[3,5,0],[3,1,5],[3,4,1]];for(let e=0;e<2;e+=1){let e=new Map,r=(n,r)=>{let i=Math.min(n,r),a=Math.max(n,r),o=`${i}_${a}`;if(e.has(o))return e.get(o);let s=t[i],c=t[a],l=t.length;return t.push(Vt(s[0]+c[0],s[1]+c[1],s[2]+c[2])),e.set(o,l),l},i=[];for(let e=0;e<n.length;e+=1){let[t,a,o]=n[e],s=r(t,a),c=r(a,o),l=r(o,t);i.push([t,s,l],[a,c,s],[o,l,c],[s,c,l])}n=i}let r=t.map(([t,n,r])=>[t*e,n*e,r*e]);for(let e=0;e<n.length;e+=1){let[t,i,a]=n[e],o=r[t],s=r[i],c=r[a],l=Ht(s[0]-o[0],s[1]-o[1],s[2]-o[2],c[0]-o[0],c[1]-o[1],c[2]-o[2]);l[0]*(o[0]+s[0]+c[0])+l[1]*(o[1]+s[1]+c[1])+l[2]*(o[2]+s[2]+c[2])<0&&(n[e]=[t,a,i])}return{verts:r,tris:n}}function Yt(e,t,n,r=24){let i=[];for(let t=0;t<r;t+=1){let a=t/r*Math.PI*2;i.push([Math.sin(a)*e,n,Math.cos(a)*e])}for(let t=0;t<r;t+=1){let a=t/r*Math.PI*2;i.push([Math.sin(a)*e,-n,Math.cos(a)*e])}for(let e=0;e<r;e+=1){let a=e/r*Math.PI*2;i.push([Math.sin(a)*t,n,Math.cos(a)*t])}for(let e=0;e<r;e+=1){let a=e/r*Math.PI*2;i.push([Math.sin(a)*t,-n,Math.cos(a)*t])}let a=r,o=r*2,s=r*3,c=[];for(let e=0;e<r;e+=1){let t=(e+1)%r;c.push([0+e,a+e,a+t],[0+e,a+t,0+t]),c.push([o+e,s+t,s+e],[o+e,o+t,s+t]),c.push([0+e,0+t,o+t],[0+e,o+t,o+e]),c.push([a+e,s+t,a+t],[a+e,s+e,s+t])}return{verts:i,tris:c}}function Xt(e,t,n=24){let r=[[0,t,0],[0,-t,0]];for(let i=0;i<n;i+=1){let a=i/n*Math.PI*2;r.push([Math.sin(a)*e,-t,Math.cos(a)*e])}let i=[];for(let e=0;e<n;e+=1){let t=(e+1)%n;i.push([0,2+e,2+t]),i.push([1,2+t,2+e])}return{verts:r,tris:i}}function Zt(e,t,n=20,r=10){let i=[];for(let a=0;a<n;a+=1){let o=a/n*Math.PI*2,s=Math.cos(o),c=Math.sin(o);for(let n=0;n<r;n+=1){let a=n/r*Math.PI*2,o=Math.cos(a),l=Math.sin(a),u=e+t*o;i.push([u*s,t*l,u*c])}}let a=[];for(let e=0;e<n;e+=1){let t=(e+1)%n;for(let n=0;n<r;n+=1){let i=(n+1)%r,o=e*r+n,s=e*r+i,c=t*r+i,l=t*r+n;a.push([o,s,c],[o,c,l])}}return{verts:i,tris:a}}function Qt(e){let t=Math.round(Number(e.shapeId)||0),n=Math.max(.015,Number(e.scale?.[0])||.1),r=Math.max(.015,Number(e.scale?.[1])||.1),i=Math.max(.015,Number(e.scale?.[2])||.1),a=.5*(n+i);if(t===1)return $(a,r,64);if(t===2)return Jt(Math.max(.015,(n+r+i)/3));if(t===3){let t=Math.max(.15,Math.min(.92,Number(e.innerRadiusRatio)||.65));return Yt(a,Math.max(.002,Math.min(a-1e-4,a*t)),r,64)}return t===4?Xt(a,r,32):t===5?Zt(Math.max(.02,a*.72),Math.max(.012,Math.min(r,a*.28)),20,10):t===6?qt(a,r,Math.round(Number(e.teeth)||12)):t===7?Gt(n,r,i,!0):Gt(n,r,i,!1)}function $t(e){let t=e.subPrims||[],n=e.materialBank?.packed||new Float32Array(40),r=Math.max(1,e.materialBank?.count||1),i=[],a=[],o=[],s=[];for(let e=0;e<t.length;e+=1){let c=t[e],l=c.bodyIdx|0,u=Math.max(0,Math.min(r-1,c.matIdx|0)),d=u*40,f=n[d+1],p=n[d+11],m=n[d+10],h=n[d+7],g=Number.isFinite(f)?f:1,_=Number.isFinite(p)?p:.35,v=Number.isFinite(m)?m:.2,y=Number.isFinite(h)?h:1,b=Qt(c),x=c.localPos||[0,0,0],S=c.localQuat||[0,0,0,1],C=b.verts.length,w=a.length,T=Array(C),E=1/0,D=1/0,O=1/0,k=-1/0,A=-1/0,j=-1/0;for(let e=0;e<C;e+=1){let t=Qe(S,b.verts[e]),n=x[0]+t[0],r=x[1]+t[1],i=x[2]+t[2];T[e]=[n,r,i],n<E&&(E=n),r<D&&(D=r),i<O&&(O=i),n>k&&(k=n),r>A&&(A=r),i>j&&(j=i)}let M=.5*(E+k),N=.5*(D+A),P=.5*(O+j),F=0;for(let e=0;e<C;e+=1){let t=T[e][0]-M,n=T[e][1]-N,r=T[e][2]-P,i=t*t+n*n+r*r;i>F&&(F=i)}let I=Math.max(.01,Math.sqrt(F)),L=b.tris.length,R=Array(L),z=Array.from({length:C},()=>[0,0,0]),B=new Map,ee=(e,t,n)=>{let r=e<t?e:t,i=e<t?t:e,a=r*C+i,o=B.get(a);return o?(o.nx+=n[0],o.ny+=n[1],o.nz+=n[2],o.n1=n,o.count+=1):(o={lo:r,hi:i,nx:n[0],ny:n[1],nz:n[2],n0:n,n1:null,count:1},B.set(a,o)),a},te=Array(L);for(let e=0;e<L;e+=1){let[t,n,r]=b.tris[e],i=T[t],a=T[n],o=T[r],s=a[0]-i[0],c=a[1]-i[1],l=a[2]-i[2],u=o[0]-i[0],d=o[1]-i[1],f=o[2]-i[2],p=o[0]-a[0],m=o[1]-a[1],h=o[2]-a[2],g=Ht(s,c,l,u,d,f),_=Vt(g[0],g[1],g[2]);R[e]=_;let v=Math.max(1e-8,Math.hypot(s,c,l)),y=Math.max(1e-8,Math.hypot(u,d,f)),x=Math.max(1e-8,Math.hypot(p,m,h)),S=Math.acos(Math.max(-1,Math.min(1,(s*u+c*d+l*f)/(v*y)))),C=Math.acos(Math.max(-1,Math.min(1,(-s*p-c*m-l*h)/(v*x)))),w=Math.max(0,Math.PI-S-C);z[t][0]+=_[0]*S,z[t][1]+=_[1]*S,z[t][2]+=_[2]*S,z[n][0]+=_[0]*C,z[n][1]+=_[1]*C,z[n][2]+=_[2]*C,z[r][0]+=_[0]*w,z[r][1]+=_[1]*w,z[r][2]+=_[2]*w,te[e]=[ee(t,n,_),ee(n,r,_),ee(r,t,_)]}for(let t=0;t<C;t+=1){let n=Vt(z[t][0],z[t][1],z[t][2]);a.push({p:T[t],n,subIdx:e,bodyIdx:l})}let V=o.length;for(let t=0;t<L;t+=1){let[n,r,i]=b.tris[t],[a,s,c]=te[t],l=B.get(a),u=B.get(s),d=B.get(c),f=R[t];o.push({i0:w+n,i1:w+r,i2:w+i,subIdx:e,nF:f,nE01:Vt(l.nx,l.ny,l.nz,f[0],f[1],f[2]),nE12:Vt(u.nx,u.ny,u.nz,f[0],f[1],f[2]),nE20:Vt(d.nx,d.ny,d.nz,f[0],f[1],f[2])})}let ne=s.length;for(let t of B.values()){let n=!0;if(t.n0&&t.n1&&t.n0[0]*t.n1[0]+t.n0[1]*t.n1[1]+t.n0[2]*t.n1[2]>.999&&(n=!1),!n)continue;let r=T[t.lo],i=T[t.hi],a=Math.hypot(i[0]-r[0],i[1]-r[1],i[2]-r[2]);if(a<1e-6)continue;let o=Vt(t.nx,t.ny,t.nz,t.n0[0],t.n0[1],t.n0[2]);s.push({i0:w+t.lo,i1:w+t.hi,subIdx:e,bodyIdx:l,nE:o,len:a})}let re=s.length-ne;i.push({vOff:w,vCount:C,tOff:V,tCount:L,eOff:ne,eCount:re,bodyIdx:l,matIdx:u,centerB:[M,N,P],boundR:I,matProps:[g,_,v,y]})}let c=Math.max(1,i.length),l=Math.max(1,a.length),u=Math.max(1,o.length),d=Math.max(1,s.length),f=new ArrayBuffer(c*64),p=new Uint32Array(f),m=new Float32Array(f);for(let e=0;e<i.length;e+=1){let t=i[e],n=e*16;p[n+0]=t.vOff>>>0,p[n+1]=t.vCount>>>0,p[n+2]=t.tOff>>>0,p[n+3]=t.tCount>>>0,p[n+4]=t.eOff>>>0,p[n+5]=t.eCount>>>0,p[n+6]=t.bodyIdx>>>0,p[n+7]=t.matIdx>>>0,m[n+8]=t.centerB[0],m[n+9]=t.centerB[1],m[n+10]=t.centerB[2],m[n+11]=t.boundR,m[n+12]=t.matProps[0],m[n+13]=t.matProps[1],m[n+14]=t.matProps[2],m[n+15]=t.matProps[3]}let h=new Float32Array(l*8);for(let e=0;e<a.length;e+=1){let t=a[e],n=e*8;h[n+0]=t.p[0],h[n+1]=t.p[1],h[n+2]=t.p[2],h[n+3]=t.subIdx,h[n+4]=t.n[0],h[n+5]=t.n[1],h[n+6]=t.n[2],h[n+7]=t.bodyIdx}let g=new ArrayBuffer(u*80),_=new Uint32Array(g),v=new Float32Array(g);for(let e=0;e<o.length;e+=1){let t=o[e],n=e*20;_[n+0]=t.i0>>>0,_[n+1]=t.i1>>>0,_[n+2]=t.i2>>>0,_[n+3]=t.subIdx>>>0,v[n+4]=t.nF[0],v[n+5]=t.nF[1],v[n+6]=t.nF[2],v[n+7]=0,v[n+8]=t.nE01[0],v[n+9]=t.nE01[1],v[n+10]=t.nE01[2],v[n+11]=0,v[n+12]=t.nE12[0],v[n+13]=t.nE12[1],v[n+14]=t.nE12[2],v[n+15]=0,v[n+16]=t.nE20[0],v[n+17]=t.nE20[1],v[n+18]=t.nE20[2],v[n+19]=0}let y=new ArrayBuffer(d*32),b=new Uint32Array(y),x=new Float32Array(y);for(let e=0;e<s.length;e+=1){let t=s[e],n=e*8;b[n+0]=t.i0>>>0,b[n+1]=t.i1>>>0,b[n+2]=t.subIdx>>>0,b[n+3]=t.bodyIdx>>>0,x[n+4]=t.nE[0],x[n+5]=t.nE[1],x[n+6]=t.nE[2],x[n+7]=t.len}let S=.05;for(let e=0;e<i.length;e+=1)S=Math.max(S,Number(i[e].boundR)||.05);let C=.02;for(let e=0;e<s.length;e+=1)C=Math.max(C,.5*(Number(s[e].len)||0));return{schema:zt,subCount:i.length,vertCount:a.length,triCount:o.length,edgeCount:s.length,maxSubBoundR:S,maxEdgeHalfLen:C,subDescs:i,subDescBytes:new Uint8Array(f),vertsF32:h,trisBytes:new Uint8Array(g),edgesBytes:new Uint8Array(y)}}function en(e){let t=`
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

// Cancellation-free Voronoi closest point on CCW triangle (a, b, c) with exact Baerentzen & Aanaes
// (2005) feature pseudonormals (vertex, edge, or face). Uses explicit short edge vectors (bc = c - b),
// precomputed f64 unit face normal n_face, edge outward half-planes cross(edge, n_face), and direct
// orthogonal plane projection q = p - n_face * dot(ap, n_face) — immune to f32 catastrophic
// cancellation on high-aspect-ratio (64-segment Cylinder/Tube) triangles!
fn closest_pt_triangle(
  p: vec3<f32>,
  a: vec3<f32>, b: vec3<f32>, c: vec3<f32>,
  n_face: vec3<f32>, n_e01: vec3<f32>, n_e12: vec3<f32>, n_e20: vec3<f32>,
  nv0: vec3<f32>, nv1: vec3<f32>, nv2: vec3<f32>
) -> TriClosest {
  let ab = b - a;
  let ac = c - a;
  let bc = c - b;
  let ap = p - a;
  let d_ab_a = dot(ab, ap);
  let d_ac_a = dot(ac, ap);
  if (d_ab_a <= 0.0 && d_ac_a <= 0.0) {
    return TriClosest(a, nv0, dot(ap, ap));
  }
  let bp = p - b;
  let d_ab_b = dot(ab, bp);
  let d_bc_b = dot(bc, bp);
  if (d_ab_b >= 0.0 && d_bc_b <= 0.0) {
    return TriClosest(b, nv1, dot(bp, bp));
  }
  let cp = p - c;
  let d_ac_c = dot(ac, cp);
  let d_bc_c = dot(bc, cp);
  if (d_ac_c >= 0.0 && d_bc_c >= 0.0) {
    return TriClosest(c, nv2, dot(cp, cp));
  }
  // Edge ab Voronoi region: outside ab (dot(ap, cross(ab, n_face)) >= 0) and between a and b
  if (d_ab_a >= 0.0 && d_ab_b <= 0.0 && dot(ap, cross(ab, n_face)) >= 0.0) {
    let t = clamp(d_ab_a / max(1.0e-12, dot(ab, ab)), 0.0, 1.0);
    let q = a + ab * t;
    let d = p - q;
    return TriClosest(q, n_e01, dot(d, d));
  }
  // Edge bc Voronoi region: outside bc (dot(bp, cross(bc, n_face)) >= 0) and between b and c
  if (d_bc_b >= 0.0 && d_bc_c <= 0.0 && dot(bp, cross(bc, n_face)) >= 0.0) {
    let t = clamp(d_bc_b / max(1.0e-12, dot(bc, bc)), 0.0, 1.0);
    let q = b + bc * t;
    let d = p - q;
    return TriClosest(q, n_e12, dot(d, d));
  }
  // Edge ca Voronoi region: outside ca (dot(ap, cross(-ac, n_face)) >= 0) and between a and c
  if (d_ac_a >= 0.0 && d_ac_c <= 0.0 && dot(ap, cross(n_face, ac)) >= 0.0) {
    let t = clamp(d_ac_a / max(1.0e-12, dot(ac, ac)), 0.0, 1.0);
    let q = a + ac * t;
    let d = p - q;
    return TriClosest(q, n_e20, dot(d, d));
  }
  // Strictly inside triangle interior: exact orthogonal projection onto face plane (0 tangential drift!)
  let dist_n = dot(ap, n_face);
  let q = p - n_face * dist_n;
  return TriClosest(q, n_face, dist_n * dist_n);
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
    let b_eps = max(1.0e-12, best_d2 * 1.0e-6);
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
      let f_eps = max(1.0e-12, front_d2 * 1.0e-6);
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
      let o_eps = max(1.0e-12, opp_d2 * 1.0e-6);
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
    let b_eps = max(1.0e-12, best_d2 * 1.0e-6);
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
    if (dnf < -0.50) {
      let f_eps = max(1.0e-12, front_d2 * 1.0e-6);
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
      let o_eps = max(1.0e-12, opp_d2 * 1.0e-6);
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
`}}var tn=Object.freeze({id:`workshop-ipc-ppf-contact-zero-cas@2`,schema:`ulg2.workshop-ipc-ppf-contact.v2`,targetModule:`ulg-core/operators/ipcPpfContactGpu.js`,ipcStatusBits:k,preservesWave1aNewton3:!0}),nn=`ulg.unified.workshop-multiphysics-gpu.v1`,rn=`workshop-emergent-multiphysics@1`,an=16384,on=8,sn=32,cn=128,ln=128;Object.freeze({id:`workshop-emergent-multiphysics`,lawNodeId:`law:workshop-emergent-multiphysics`,orderConstraint:`root:workshop-step`,adapterMode:c.COUPLED_CONTINUUM_SOLID,spatialAuthority:s.CANONICAL_SS_EPOCH,reads:Object.freeze([`workshop-bodies`,`workshop-sub-prims`,`workshop-material-lut`,`canonical-ss-epoch`]),writes:Object.freeze([`workshop-bodies`,`workshop-sub-prims`,`canonical-ss-epoch`]),accumulates:Object.freeze([`ppf-contact-manifolds`,`body-em-fsi-wrenches`,`mpm-continuum`,`gate2-chemistry`,`workshop-telemetry`]),pairedVolumeState:Object.freeze({v0Lane:`workshop-sub-prims.scale_inner`,jLane:`workshop-bodies.thermo.y`}),conservedQuantities:Object.freeze([`linear-momentum`,`angular-momentum`,`charge-continuity`,`mass`,`energy`]),validityDomain:Object.freeze({maxBodies:96,maxSubPrims:384,maxContacts:an}),fallbackPolicy:l.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.01,20]),fundamentalLaws:Object.freeze([`ando-2024-cubic-barrier-unified-triangle-mesh-ppf`,`baerentzen-aanaes-closed-mesh-signed-distance`,`quasistatic-maxwell-double-single-pcg-kelvin-lorentz`,`two-group-implicit-neutron-diffusion-doppler`,`compressible-multiphase-fvm-iapws97-exact-cfl-fsi`,`gate2-reaction-candidates-nist-arrhenius-stoichiometry`,`mls-mpm-j2-plasticity-pugh-fracture-stefan-melting`,`eshkol-chebyshev-bosch-hale-dt-fusion`])});var un=`
${Te}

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

fn is_finite_pos(x: f32) -> bool {
  let bits = bitcast<u32>(x);
  return (bits & 0x7f800000u) != 0x7f800000u && x > 0.0;
}

fn is_dynamic_body(b: WorkshopBody) -> bool {
  return b.info.w <= 0.5 && b.thermo.y >= 0.05 && is_finite_pos(b.pos_m.w);
}

fn apply_inv_I_world(q: vec4<f32>, inv_I: vec3<f32>, v_w: vec3<f32>) -> vec3<f32> {
  return q_rot(q, q_rot_inv(q, v_w) * inv_I);
}
`,dn=`
${un}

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

  if (!is_dynamic_body(b)) {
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
`,fn=`
${un}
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
// Exact power-of-2 scales (2^14 = 16384 -> exact IEEE-754 inv = 2^-14, zero division rounding)
// 64 * 2.0e3 * 16384 = 2.097e9 < INT32_MAX (2.147e9) while preserving 6.1e-5 N*s / N*m*s precision
const GRAM_DV_SCALE: f32 = 16384.0;
const GRAM_TAU_SCALE: f32 = 16384.0;
const REST_IMP_PER_CONTACT_CAP: f32 = 2.0e3;
const REST_TAU_PER_CONTACT_CAP: f32 = 2.0e3;
const MAX_PAIRWISE_LIN_SPEED: f32 = 28.0;
const MAX_PAIRWISE_ANG_SPEED: f32 = 45.0;

fn pairwise_speed_impulse_cap(v: vec3<f32>, dir_scale: vec3<f32>, vmax: f32) -> f32 {
  let a2 = dot(dir_scale, dir_scale);
  if (a2 <= 1.0e-12) { return REST_IMP_PER_CONTACT_CAP; }
  let b = dot(v, dir_scale);
  let c = dot(v, v) - vmax * vmax;
  if (c >= 0.0) {
    // Already at/above vmax: allow only inward impulse components that reduce speed
    return select(0.0, (-2.0 * b) / a2, b < 0.0);
  }
  let disc = max(0.0, b * b - a2 * c);
  return max(0.0, (-b + sqrt(disc)) / a2);
}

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
  let off = bi * 32u;
  for (var k = 13u; k < 17u; k = k + 1u) {
    atomicStore(&gram_accum[off + k], 0i);
  }
  for (var k = 23u; k < 26u; k = k + 1u) {
    atomicStore(&gram_accum[off + k], 0i);
  }
  let b = bodies[bi];
  let dt = max(1.0e-5, u.domain_min.w);
  let dx0 = select(vec3<f32>(0.0), prev_bodies[bi * 4u + 2u].xyz * dt, is_dynamic_body(b));
  atomicStore(&gram_accum[off + 26u], bitcast<i32>(dx0.x));
  atomicStore(&gram_accum[off + 27u], bitcast<i32>(dx0.y));
  atomicStore(&gram_accum[off + 28u], bitcast<i32>(dx0.z));
}

@compute @workgroup_size(64)
fn ppf_clear_gram(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  let off = bi * 32u;
  for (var k = 0u; k < 13u; k = k + 1u) {
    atomicStore(&gram_accum[off + k], 0i);
  }
  for (var k = 17u; k < 23u; k = k + 1u) {
    atomicStore(&gram_accum[off + k], 0i);
  }
}

fn load_body_vec3_bits(bi: u32, slot: u32) -> vec3<f32> {
  let off = bi * 32u + slot;
  return vec3<f32>(
    bitcast<f32>(atomicLoad(&gram_accum[off + 0u])),
    bitcast<f32>(atomicLoad(&gram_accum[off + 1u])),
    bitcast<f32>(atomicLoad(&gram_accum[off + 2u]))
  );
}

@compute @workgroup_size(64)
fn ppf_count_restitution(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ci = gid.x;
  let total = min(u.counts.w, contact_stream.count);
  if (ci >= total) { return; }
  let row = contact_stream.rows[ci];
  let ba_i = i32(round(row.cinfo.x));
  let bb_i = i32(round(row.cinfo.y));
  if (ba_i < 0 || u32(ba_i) >= u.counts.x) { return; }

  let ba = bodies[u32(ba_i)];
  if (ba.thermo.y < 0.05) { return; }
  let dyn_a = is_dynamic_body(ba);
  let ra_w = q_rot(ba.quat, row.ra_rest.xyz);
  let inv_ma = select(0.0, 1.0 / ba.pos_m.w, dyn_a);
  let prev_a_p = prev_bodies[u32(ba_i) * 4u + 0u].xyz;
  let dx_a = load_body_vec3_bits(u32(ba_i), 26u);
  let lo_a = load_body_vec3_bits(u32(ba_i), 29u);

  var rb_w = vec3<f32>(0.0);
  var inv_mb = 0.0;
  var pa_minus_pb = vec3<f32>(0.0, (prev_a_p.y + lo_a.y + dx_a.y) + ra_w.y, 0.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    let bb = bodies[u32(bb_i)];
    if (bb.thermo.y < 0.05) { return; }
    rb_w = q_rot(bb.quat, row.rb_kind.xyz);
    let prev_b_p = prev_bodies[u32(bb_i) * 4u + 0u].xyz;
    let dx_b = load_body_vec3_bits(u32(bb_i), 26u);
    let lo_b = load_body_vec3_bits(u32(bb_i), 29u);
    pa_minus_pb = (prev_a_p - prev_b_p) + (lo_a - lo_b) + (dx_a - dx_b) + (ra_w - rb_w);
    if (is_dynamic_body(bb)) {
      inv_mb = 1.0 / bb.pos_m.w;
    }
  }
  if (inv_ma + inv_mb <= 0.0) { return; }

  let n = safe_norm3(row.n_ref.xyz, vec3<f32>(0.0, 1.0, 0.0));
  let g = dot(pa_minus_pb, n);
  let delta_n = ppf_barrier_step(g, u.env_p.w, row.cinfo.z);
  if (delta_n <= 1.0e-7) { return; }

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
  if (v_excess > 1.0e-4 && rest_val > 0.05 && g_rest > 0.0) {
    if (inv_ma > 0.0) { atomicAdd(&gram_accum[u32(ba_i) * 32u + 16u], 1i); }
    if (bb_i >= 0 && inv_mb > 0.0) { atomicAdd(&gram_accum[u32(bb_i) * 32u + 16u], 1i); }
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
  let dyn_a = is_dynamic_body(ba);
  let ra_w = q_rot(ba.quat, row.ra_rest.xyz);
  let inv_ma = select(0.0, 1.0 / ba.pos_m.w, dyn_a);
  let inv_Ia = select(vec3<f32>(0.0), vec3<f32>(1.0) / max(ba.inertia_r.xyz, vec3<f32>(1.0e-5)), dyn_a);
  let prev_a_p = prev_bodies[u32(ba_i) * 4u + 0u].xyz;
  let prev_a_q = prev_bodies[u32(ba_i) * 4u + 1u];
  let dx_a = load_body_vec3_bits(u32(ba_i), 26u);
  let lo_a = load_body_vec3_bits(u32(ba_i), 29u);

  var rb_w = vec3<f32>(0.0);
  var inv_mb = 0.0;
  var inv_Ib = vec3<f32>(0.0);
  var qb = vec4<f32>(0.0, 0.0, 0.0, 1.0);
  var dx_b = vec3<f32>(0.0);
  var prev_b_q = vec4<f32>(0.0, 0.0, 0.0, 1.0);
  var pa_minus_pb = vec3<f32>(0.0, (prev_a_p.y + lo_a.y + dx_a.y) + ra_w.y, 0.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    let bb = bodies[u32(bb_i)];
    if (bb.thermo.y < 0.05) { return; }
    qb = bb.quat;
    rb_w = q_rot(bb.quat, row.rb_kind.xyz);
    let prev_b_p = prev_bodies[u32(bb_i) * 4u + 0u].xyz;
    prev_b_q = prev_bodies[u32(bb_i) * 4u + 1u];
    dx_b = load_body_vec3_bits(u32(bb_i), 26u);
    let lo_b = load_body_vec3_bits(u32(bb_i), 29u);
    pa_minus_pb = (prev_a_p - prev_b_p) + (lo_a - lo_b) + (dx_a - dx_b) + (ra_w - rb_w);
    if (is_dynamic_body(bb)) {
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

  let da_move = dx_a + (ra_w - q_rot(prev_a_q, row.ra_rest.xyz));
  var db_move = vec3<f32>(0.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    db_move = dx_b + (rb_w - q_rot(prev_b_q, row.rb_kind.xyz));
  }
  let slip = da_move - db_move;
  let slip_t = slip - n * dot(slip, n);
  let slip_len = length(slip_t);
  var imp_t = vec3<f32>(0.0);
  var t_hat = vec3<f32>(0.0);
  var w_t = 0.0;
  let fric_gate = clamp(1.0 - max(0.0, g) / max(1.0e-4, 0.96 * u.env_p.w), 0.0, 1.0);
  let mu_active = row.cinfo.w * fric_gate;
  if (slip_len > 1.0e-6 && mu_active > 1.0e-4) {
    t_hat = slip_t / slip_len;
    let rxa_t = cross(ra_w, t_hat);
    let rxb_t = cross(rb_w, t_hat);
    let kt_a = inv_ma + dot(rxa_t, apply_inv_I_world(ba.quat, inv_Ia, rxa_t));
    let kt_b = inv_mb + dot(rxb_t, apply_inv_I_world(qb, inv_Ib, rxb_t));
    let slip_reg = max(1.0e-5, 0.025 * u.domain_min.w);
    let reg = slip_len / max(slip_reg, slip_len);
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
  // Symmetric pairwise multiplicity max(mult_a, mult_b) guarantees BOTH exact Newton's 3rd Law
  // (Delta P = 0, Delta J = 0 even on asymmetric 1vN contacts) AND global energy passivity (KE_final <= KE_pre)
  // across multi-point triangle-mesh gear/bearing contact manifolds (matching ppfContactSolverGpu.js).
  let mult_a = select(0i, atomicLoad(&gram_accum[u32(ba_i) * 32u + 16u]), inv_ma > 0.0);
  let mult_b = select(0i, atomicLoad(&gram_accum[u32(bb_i) * 32u + 16u]), bb_i >= 0 && u32(bb_i) < u.counts.x && inv_mb > 0.0);
  let mult_pair = f32(max(1i, max(mult_a, mult_b)));
  let j_rest_raw = select(0.0, (rest_val * v_excess * g_rest) / (max(1.0e-5, k_a + k_b) * mult_pair), u.flags.x < 0.5 && v_excess > 1.0e-4 && rest_val > 0.05 && g_rest > 0.0);
  let max_inv_m_pair = max(inv_ma, inv_mb);
  let r_arm_max = max(length(ra_w), length(rb_w));
  let j_tau_safe_cap = REST_TAU_PER_CONTACT_CAP / max(1.0, r_arm_max);
  var j_rest_pair_cap = select(0.0, min(min(REST_IMP_PER_CONTACT_CAP, j_tau_safe_cap), 12.0 / max_inv_m_pair), max_inv_m_pair > 0.0);
  // Symmetric pairwise speed/angular-speed budget cap BEFORE accumulation (no unilateral post-hoc clamp!)
  if (inv_ma > 0.0) {
    j_rest_pair_cap = min(j_rest_pair_cap, pairwise_speed_impulse_cap(va_pre, n * inv_ma, MAX_PAIRWISE_LIN_SPEED));
    let dw_unit_a = apply_inv_I_world(ba.quat, inv_Ia, rxa_n);
    j_rest_pair_cap = min(j_rest_pair_cap, pairwise_speed_impulse_cap(wa_pre, dw_unit_a, MAX_PAIRWISE_ANG_SPEED));
  }
  if (bb_i >= 0 && inv_mb > 0.0) {
    j_rest_pair_cap = min(j_rest_pair_cap, pairwise_speed_impulse_cap(vb_pre, -n * inv_mb, MAX_PAIRWISE_LIN_SPEED));
    let dw_unit_b = apply_inv_I_world(qb, inv_Ib, -rxb_n);
    j_rest_pair_cap = min(j_rest_pair_cap, pairwise_speed_impulse_cap(wb_pre, dw_unit_b, MAX_PAIRWISE_ANG_SPEED));
  }
  let j_rest_scalar = min(j_rest_raw, j_rest_pair_cap);
  let j_rest_vec = n * j_rest_scalar;
  let has_bounce = (j_rest_scalar > 1.0e-4) && (j_rest_vec.x == j_rest_vec.x) && (j_rest_vec.y == j_rest_vec.y) && (j_rest_vec.z == j_rest_vec.z);
  let q_jx = select(0i, i32(round(clamp(j_rest_vec.x, -REST_IMP_PER_CONTACT_CAP, REST_IMP_PER_CONTACT_CAP) * GRAM_DV_SCALE)), has_bounce);
  let q_jy = select(0i, i32(round(clamp(j_rest_vec.y, -REST_IMP_PER_CONTACT_CAP, REST_IMP_PER_CONTACT_CAP) * GRAM_DV_SCALE)), has_bounce);
  let q_jz = select(0i, i32(round(clamp(j_rest_vec.z, -REST_IMP_PER_CONTACT_CAP, REST_IMP_PER_CONTACT_CAP) * GRAM_DV_SCALE)), has_bounce);
  // Derive angular restitution impulses from the exact quantized linear impulse so sum(x x P + L) is conserved!
  let j_rest_q = vec3<f32>(f32(q_jx), f32(q_jy), f32(q_jz)) * (1.0 / GRAM_DV_SCALE);
  let tau_rest_a = cross(ra_w, j_rest_q);
  let tau_rest_b = cross(rb_w, -j_rest_q);
  let q_tax = select(0i, i32(round(clamp(tau_rest_a.x, -REST_TAU_PER_CONTACT_CAP, REST_TAU_PER_CONTACT_CAP) * GRAM_TAU_SCALE)), has_bounce);
  let q_tay = select(0i, i32(round(clamp(tau_rest_a.y, -REST_TAU_PER_CONTACT_CAP, REST_TAU_PER_CONTACT_CAP) * GRAM_TAU_SCALE)), has_bounce);
  let q_taz = select(0i, i32(round(clamp(tau_rest_a.z, -REST_TAU_PER_CONTACT_CAP, REST_TAU_PER_CONTACT_CAP) * GRAM_TAU_SCALE)), has_bounce);
  let q_tbx = select(0i, i32(round(clamp(tau_rest_b.x, -REST_TAU_PER_CONTACT_CAP, REST_TAU_PER_CONTACT_CAP) * GRAM_TAU_SCALE)), has_bounce);
  let q_tby = select(0i, i32(round(clamp(tau_rest_b.y, -REST_TAU_PER_CONTACT_CAP, REST_TAU_PER_CONTACT_CAP) * GRAM_TAU_SCALE)), has_bounce);
  let q_tbz = select(0i, i32(round(clamp(tau_rest_b.z, -REST_TAU_PER_CONTACT_CAP, REST_TAU_PER_CONTACT_CAP) * GRAM_TAU_SCALE)), has_bounce);

  let imp_tot = imp_n + imp_t;
  var m_diag = (n * n) * w_n;
  var m_off = vec3<f32>(n.x * n.y, n.x * n.z, n.y * n.z) * w_n;
  if (w_t > 0.0) {
    m_diag = m_diag + (t_hat * t_hat) * w_t;
    m_off = m_off + vec3<f32>(t_hat.x * t_hat.y, t_hat.x * t_hat.z, t_hat.y * t_hat.z) * w_t;
  }

  if (inv_ma > 0.0) {
    let off = u32(ba_i) * 32u;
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
    if (has_bounce) {
      // Pairwise momentum-conserving linear (+J_n) and angular (+r_a x J_n) restitution impulse on A
      if (q_jx != 0i) { atomicAdd(&gram_accum[off + 13u], q_jx); }
      if (q_jy != 0i) { atomicAdd(&gram_accum[off + 14u], q_jy); }
      if (q_jz != 0i) { atomicAdd(&gram_accum[off + 15u], q_jz); }
      if (q_tax != 0i) { atomicAdd(&gram_accum[off + 23u], q_tax); }
      if (q_tay != 0i) { atomicAdd(&gram_accum[off + 24u], q_tay); }
      if (q_taz != 0i) { atomicAdd(&gram_accum[off + 25u], q_taz); }
    }
  }
  if (bb_i >= 0 && inv_mb > 0.0) {
    let off = u32(bb_i) * 32u;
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
    if (has_bounce) {
      // Exact opposite quantized linear (-J_n) and angular (r_b x -J_n) impulse on B preserves sum(P) & sum(x x P + L)
      if (q_jx != 0i) { atomicAdd(&gram_accum[off + 13u], -q_jx); }
      if (q_jy != 0i) { atomicAdd(&gram_accum[off + 14u], -q_jy); }
      if (q_jz != 0i) { atomicAdd(&gram_accum[off + 15u], -q_jz); }
      if (q_tbx != 0i) { atomicAdd(&gram_accum[off + 23u], q_tbx); }
      if (q_tby != 0i) { atomicAdd(&gram_accum[off + 24u], q_tby); }
      if (q_tbz != 0i) { atomicAdd(&gram_accum[off + 25u], q_tbz); }
    }
  }
}

@compute @workgroup_size(64)
fn ppf_apply_deltas(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  var b = bodies[bi];
  if (!is_dynamic_body(b)) { return; }
  let off = bi * 32u;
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

  let dx_new = load_body_vec3_bits(bi, 26u) + dp_s;
  let lo_cur = load_body_vec3_bits(bi, 29u);
  let p_prev = prev_bodies[bi * 4u + 0u].xyz;
  atomicStore(&gram_accum[off + 26u], bitcast<i32>(dx_new.x));
  atomicStore(&gram_accum[off + 27u], bitcast<i32>(dx_new.y));
  atomicStore(&gram_accum[off + 28u], bitcast<i32>(dx_new.z));
  b.pos_m = vec4<f32>(p_prev + (lo_cur + dx_new), b.pos_m.w);
  b.quat = q_norm(b.quat + 0.5 * q_mul(vec4<f32>(dw_s, 0.0), b.quat));
  b.diag.w = f32(cnt);
  bodies[bi] = b;
}

@compute @workgroup_size(64)
fn ppf_recover_velocities(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  var b = bodies[bi];
  if (!is_dynamic_body(b)) { return; }
  let dt = max(1.0e-5, u.domain_min.w);
  let p_prev = prev_bodies[bi * 4u + 0u].xyz;
  let q_prev = prev_bodies[bi * 4u + 1u];
  let off = bi * 32u;
  let dx_final = load_body_vec3_bits(bi, 26u);
  let lo_cur = load_body_vec3_bits(bi, 29u);

  // Exact Knuth TwoSum double-float position update + cancellation-free velocity recovery (v = dx / dt)
  let y_k = dx_final + lo_cur;
  let t_k = p_prev + y_k;
  let bv_k = t_k - p_prev;
  let lo_new = (p_prev - (t_k - bv_k)) + (y_k - bv_k);
  b.pos_m = vec4<f32>(t_k, b.pos_m.w);
  atomicStore(&gram_accum[off + 29u], bitcast<i32>(lo_new.x));
  atomicStore(&gram_accum[off + 30u], bitcast<i32>(lo_new.y));
  atomicStore(&gram_accum[off + 31u], bitcast<i32>(lo_new.z));

  var P = (dx_final / dt) * b.pos_m.w;
  let dq = q_mul(b.quat, q_conj(q_prev));
  let sgn = select(-1.0, 1.0, dq.w >= 0.0);
  let w_pos = (2.0 * sgn * dq.xyz) / dt;
  let L_loc_pos = q_rot_inv(b.quat, w_pos) * max(b.inertia_r.xyz, vec3<f32>(1.0e-5));
  var L = q_rot(b.quat, L_loc_pos);
  let bounce_cnt = atomicLoad(&gram_accum[off + 16u]);
  if (bounce_cnt > 0i) {
    // Recover linear & angular momentum directly from accumulated pairwise restitution impulses
    // (symmetric speed budget was enforced pre-accumulation; zero unilateral post-hoc clamping!)
    let inv_imp = 1.0 / GRAM_DV_SCALE;
    let j_rest = vec3<f32>(
      gram_load(&gram_accum[off + 13u], inv_imp),
      gram_load(&gram_accum[off + 14u], inv_imp),
      gram_load(&gram_accum[off + 15u], inv_imp)
    );
    let inv_tau = 1.0 / GRAM_TAU_SCALE;
    let tau_rest = vec3<f32>(
      gram_load(&gram_accum[off + 23u], inv_tau),
      gram_load(&gram_accum[off + 24u], inv_tau),
      gram_load(&gram_accum[off + 25u], inv_tau)
    );
    P = P + j_rest;
    L = L + tau_rest;
  }
  var v = P / b.pos_m.w;

  b.lin_mom_drag = vec4<f32>(P, b.lin_mom_drag.w);
  b.ang_mom_drag = vec4<f32>(L, b.ang_mom_drag.w);
  bodies[bi] = b;
}
`,pn=`
${un}
${_e}
${B}
${L}
${I}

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
    if (is_dynamic_body(b)) {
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
`,mn=new WeakMap;function hn(e){let t=mn.get(e);if(t)return t;let n=en(un),r=(t,n)=>e.createShaderModule({label:t,code:n}),i=r(`ulg-ws-ppf-pred`,dn),a=r(`ulg-ws-mesh-floor`,n.floorWgsl),o=r(`ulg-ws-mesh-vert`,n.vertMeshWgsl),s=r(`ulg-ws-mesh-ee`,n.edgeEdgeWgsl),c=r(`ulg-ws-mesh-et`,n.edgeTriWgsl),l=r(`ulg-ws-prep-ind`,n.prepIndirectWgsl),u=r(`ulg-ws-contact-heat`,n.contactHeatWgsl),d=r(`ulg-ws-ppf-solve`,fn),f=r(`ulg-ws-reduce`,pn),p=t=>e.createBindGroupLayout({entries:t.map((e,t)=>({binding:t,visibility:GPUShaderStage.COMPUTE,buffer:{type:e}}))}),m=(t,n,r)=>e.createComputePipeline({label:`ulg-ws-${n}`,layout:e.createPipelineLayout({bindGroupLayouts:[r]}),compute:{module:t,entryPoint:n}}),h=p([`uniform`,`storage`,`read-only-storage`,`storage`,`storage`,`storage`]),g=p([`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`]),_=p([`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`read-only-storage`]),v=p([`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`read-only-storage`]),y=p([`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`read-only-storage`]),b=p([`uniform`,`read-only-storage`,`storage`]),x=p([`uniform`,`read-only-storage`,`read-only-storage`,`storage`]),S=p([`uniform`,`storage`,`read-only-storage`,`read-only-storage`,`storage`]),C=p([`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`]);return t={bgls:{bglPpfPred:h,bglMeshFloor:g,bglMeshVert:_,bglMeshEE:v,bglMeshET:y,bglPrepInd:b,bglContactHeat:x,bglPpfSolve:S,bglReduce:C},predictSe3:m(i,`predict_bodies_se3`,h),meshFloor:m(a,`mesh_ppf_floor_verts`,g),meshVertMesh:m(o,`mesh_ppf_vertex_mesh`,_),meshEdgeEdge:m(s,`mesh_ppf_edge_edge`,v),meshEdgeTri:m(c,`mesh_ppf_edge_tri_pierce`,y),ppfPrepIndirect:m(l,`ppf_prepare_indirect`,b),ppfContactHeat:m(u,`ppf_contact_heat`,x),ppfClearSubstepRest:m(d,`ppf_clear_substep_rest`,S),ppfCountRest:m(d,`ppf_count_restitution`,S),ppfClearGram:m(d,`ppf_clear_gram`,S),ppfAccum:m(d,`ppf_accumulate_contacts`,S),ppfApply:m(d,`ppf_apply_deltas`,S),ppfRecover:m(d,`ppf_recover_velocities`,S),reduce:m(f,`reduce_workshop_metrics`,C)},mn.set(e,t),t}function gn(e){let t={count:e.materialBank.count,ids:Object.fromEntries(e.materialBank.keys.map((e,t)=>[e,t])),rows:e.materialBank.materials.map(e=>({rho0:e.rhoSolid,Tm:e.meltTempK}))},n=[];for(let r=0;r<e.continuumParts.length;r+=1){let i=e.continuumParts[r],a=Math.max(.03,i.scale[0]),o=Math.max(.03,i.scale[1]),s=Math.max(.03,i.scale[2]),c=Math.max(.035,Math.min(.18,Math.max(a,o,s)*.42)),l=i.isStatic?oe.PINNED:oe.NONE,u=[];u=i.shape===`Cylinder`||i.shape===`Sphere`?ae({centerM:[0,0,0],radiusM:.5*(a+s),heightM:2*o,spacingM:c,matId:i.matIdx,bodyId:r,tempK:i.tempK,flagsFn:()=>l,materialBank:t}):ce({minM:[-a,-o,-s],maxM:[a,o,s],spacingM:c,matId:i.matIdx,bodyId:r,tempK:i.tempK,flagsFn:()=>l,materialBank:t});let d=Je(i.rotDeg),f=i.initVel||[0,0,0];for(let e=0;e<u.length;e+=1){let t=u[e],r=Qe(d,t.pos);t.pos=[i.pos[0]+r[0],Math.max(.02,i.pos[1]+r[1]),i.pos[2]+r[2]],t.vel=[f[0],f[1],f[2]],n.push(t)}}return ie(n,{spareCapacity:Math.max(64,e.bodyCount*27+(n.length>0?128:32)),materialBank:t,enableBonds:n.length>0})}function _n(e){let[t,n,r]=e.gridDims,i=t*n*r,[a,o,s]=e.domainMinM,c=(e.domainMaxM[0]-a)/t,l=(e.domainMaxM[1]-o)/n,u=(e.domainMaxM[2]-s)/r,d=e.environment.ambientPressurePa,f=e.environment.ambientTempK,p=Math.max(.05,d/(287*Math.max(200,f))),m=(e.eosMode===0?717.5:287/.34)*f,h=new Float32Array(i*16),g=new Float32Array(i*12),_=new Float32Array(i*16),v=e.subPrims.map(t=>{let n=e.bodies[t.bodyIdx],[r,i,a,o]=n.quat,[s,c,l]=t.localPos,u=2*(i*l-a*c),d=2*(a*s-r*l),f=2*(r*c-i*s),p=[n.pos[0]+s+o*u+(i*f-a*d),n.pos[1]+c+o*d+(a*u-r*f),n.pos[2]+l+o*f+(r*d-i*u)],[m,h,g,_]=n.quat,[v,y,b,x]=t.localQuat,S=[_*v+x*m+h*b-g*y,_*y+x*h+g*v-m*b,_*b+x*g+m*y-h*v,_*x-m*v-h*y-g*b];return{...t,wp:p,wq:S}}),y=(e,t)=>{let n=-e[0],r=-e[1],i=-e[2],a=e[3],o=2*(r*t[2]-i*t[1]),s=2*(i*t[0]-n*t[2]),c=2*(n*t[1]-r*t[0]);return[t[0]+a*o+(r*c-i*s),t[1]+a*s+(i*o-n*c),t[2]+a*c+(n*s-r*o)]};for(let i=0;i<r;i+=1){let r=s+(i+.5)*u;for(let s=0;s<n;s+=1){let u=o+(s+.5)*l;for(let o=0;o<t;o+=1){let l=a+(o+.5)*c,b=(i*n+s)*t+o,x=0,S=f;for(let e=0;e<v.length;e+=1){let t=v[e];if(t.cavityFillId===0)continue;let n=y(t.wq,[l-t.wp[0],u-t.wp[1],r-t.wp[2]]),i=.5*(t.scale[0]+t.scale[2]);if(t.shapeId===3){let e=i*t.innerRadiusRatio;if(Math.hypot(n[0],n[2])<e&&Math.abs(n[1])<t.scale[1]){x=t.cavityFillId,S=Math.max(f,t.tempK);break}}else if(t.shapeId===5){let e=Math.max(.02,i*.72),r=Math.max(.012,Math.min(t.scale[1],i*.28));if(Math.hypot(Math.hypot(n[0],n[2])-e,n[1])<r*t.innerRadiusRatio){x=t.cavityFillId,S=Math.max(f,t.tempK);break}}}let C=b*16;if(x===1)if(S>375){let e=Math.min(1,Math.max(0,(S-460)/60)),t=24+196*(e*e*(3-2*e)),n=Math.min(215e5,101325*Math.exp(13.68*(1-373.15/S))),r=n*(13.68*373.15/(S*S)),i=Math.max(0,S*r-n)*Math.max(0,1/t-.001),a=4186*Math.max(10,S-273.15)+i;h[C+0]=t,h[C+4]=t*a,h[C+8]=Math.max(d,n),h[C+9]=S,h[C+10]=Math.min(.45,Math.max(.05,(S-373.15)/220)),h[C+11]=1}else{let e=4186*Math.max(10,S-273.15);h[C+0]=880,h[C+4]=880*e,h[C+8]=d,h[C+9]=S,h[C+10]=0,h[C+11]=1}else if(x===2){let e=Math.max(320,S),t=Math.max(.75,d/(287*e)),n=287/.34*e;h[C+0]=t,h[C+4]=t*n,h[C+5]=.085*t,h[C+6]=.915*t,h[C+8]=d,h[C+9]=e,h[C+11]=1}else h[C+0]=p,h[C+4]=p*m,h[C+6]=p,h[C+8]=d,h[C+9]=f,h[C+11]=1;if(x===3){let e=b*12;g[e+8]=12e3,g[e+9]=12e3,g[e+10]=0x68155a43676e00000,g[e+11]=0}if(e.activePhysics.neutronics){let e=b*16;_[e+0]=0x2386f26fc10000,_[e+1]=0x2386f26fc10000}}}}return{fluidInit:h,emInit:g,nucInit:_}}function vn(e,t,{gridDims:n=[24,18,24],substepsPerFrame:r=4,ppfIterations:i=16,eshkolClosuresEnabled:a=!0,label:o=`ulg-workshop-emergent`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createWorkshopMultiphysicsSessionWebGpu requires a live WebGPU GPUDevice`);let l=gt(t,{gridDims:n}),u=$t(l),d=hn(e),{fluidInit:f,emInit:p,nucInit:m}=_n(l),h=gn(l),g=Re(l.materialBank),_=Math.max(1,l.domainMaxM[0]-l.domainMinM[0]),v=Math.max(1,l.domainMaxM[1]-l.domainMinM[1]),y=Math.max(1,l.domainMaxM[2]-l.domainMinM[2]),b=Math.max(.4,_*.16),x=Math.max(.4,v*.16),w=Math.max(.4,y*.16),E=ge(e,{label:`${o}-world`,gridDims:l.gridDims,domainMinM:l.domainMinM,domainMaxM:l.domainMaxM,mpmDomainMinM:[l.domainMinM[0]-b,l.domainMinM[1]-x,l.domainMinM[2]-w],mpmDomainMaxM:[l.domainMaxM[0]+b,l.domainMaxM[1]+x,l.domainMaxM[2]+w],eosMode:l.eosMode,ambientPressurePa:l.environment.ambientPressurePa,ambientTempK:l.environment.ambientTempK,gravityY:l.environment.gravityY,customMaterialPacked:g,customMaterialBank:l.materialBank,enableSolidVoxels:!0,solidBodyCount:l.bodyCount,enableFluid:!0,enableEm:!0,enableNeutrons:!0,enableMpm:!0,fluidCellsInit:f,emCellsInit:p,neutronCellsInit:m,mpmParticlesInit:h.particlesInit,mpmMetaInit:h.metaInit,mpmGeomInit:h.geomInit,mpmBondsInit:h.bondsInit,mpmBondCount:h.bondCount,mpmCapacity:h.capacity,mpmGridDims:[20,18,20],mpmMeltGridDims:[32,32,32]}),k=E.grid.cellCount,A=Number(e.limits?.maxStorageBufferBindingSize)||128*1024*1024,j=(t,n,r)=>{let i=Math.max(64,Math.ceil(Math.max(16,n)/16)*16);if(r&R.STORAGE&&i>A)throw RangeError(`Buffer ${t} (${i} B) exceeds device maxStorageBufferBindingSize (${A} B)`);return e.createBuffer({label:`${o}-${t}`,size:i,usage:r})},M=R.STORAGE|R.COPY_DST|R.COPY_SRC,N=j(`uniform-c0`,144,R.UNIFORM|R.COPY_DST),P=j(`uniform-c1`,144,R.UNIFORM|R.COPY_DST),F=j(`workshop-materials`,l.materialBank.packed.byteLength,M),I=j(`bodies`,Math.max(1,l.bodyCount)*128,M),L=j(`subs`,Math.max(1,l.subCount)*96,M),z=j(`prev-bodies`,Math.max(1,l.bodyCount)*64,M),B=j(`contacts`,1048592,M),te=j(`indirect-args`,16,M|(typeof GPUBufferUsage<`u`?GPUBufferUsage.INDIRECT:256)),V=j(`mesh-subs`,u.subDescBytes.byteLength,M),ne=j(`mesh-verts`,u.vertsF32.byteLength,M),ie=j(`mesh-tris`,u.trisBytes.byteLength,M),ae=j(`mesh-edges`,u.edgesBytes.byteLength,M),oe=j(`gram`,Math.max(1,l.bodyCount)*cn,M),se=j(`metrics`,ln,M),ce=j(`metrics-read`,ln,R.MAP_READ|R.COPY_DST),le=j(`bodies-read`,Math.max(1,l.bodyCount)*128,R.MAP_READ|R.COPY_DST),ue=j(`eshkol-receipt`,re,M),pe=j(`eshkol-receipt-read`,re,R.MAP_READ|R.COPY_DST);e.queue.writeBuffer(F,0,l.materialBank.packed),e.queue.writeBuffer(I,0,l.bodiesPacked),e.queue.writeBuffer(L,0,l.subsPacked),e.queue.writeBuffer(B,0,new Uint32Array(4)),e.queue.writeBuffer(oe,0,new Int32Array(Math.max(1,l.bodyCount)*sn)),u.subDescBytes.byteLength>0&&e.queue.writeBuffer(V,0,u.subDescBytes),u.vertsF32.byteLength>0&&e.queue.writeBuffer(ne,0,u.vertsF32),u.trisBytes.byteLength>0&&e.queue.writeBuffer(ie,0,u.trisBytes),u.edgesBytes.byteLength>0&&e.queue.writeBuffer(ae,0,u.edgesBytes),e.queue.writeBuffer(ue,0,new Uint32Array(he));let _e=u.maxEdgeHalfLen+.025,be=Math.max(.5,2.08*(u.maxSubBoundR+_e)+.04),xe=S(e,{label:`${o}-mesh-subs-ss`,chart:E.scaleChart,level:1,domainMinM:l.domainMinM,domainMaxM:l.domainMaxM,cellSizeM:be,entityBuf:V,auxBodiesBuf:I,entityCount:u.subCount,entityCapacity:Math.max(1,u.subCount),entityStrideFloats:16,ingestionMode:C.AABB_SUBS,activeFilter:T.WORKSHOP_SUB_INTACT,aabbPadM:_e,radiusScale:1,bodyStrideFloats:32}),H=(t,n)=>e.createBindGroup({layout:t,entries:n.map((e,t)=>({binding:t,resource:{buffer:e}}))}),{bglPpfPred:U,bglMeshFloor:Se,bglMeshVert:Ce,bglMeshEE:we,bglMeshET:Te,bglPrepInd:W,bglContactHeat:Ee,bglPpfSolve:De,bglReduce:Oe}=d.bgls,ke=H(U,[N,I,F,z,E.wrenchBuf,B]),Ae=H(Se,[N,I,V,ne,B]),je=H(Ce,[N,I,V,ne,ie,B,xe.directoryBuf]),Me=H(we,[N,I,V,ne,ae,B,xe.directoryBuf]),Ne=H(Te,[N,I,V,ne,ie,ae,B,xe.directoryBuf]),Pe=H(W,[N,B,te]),Fe=H(Ee,[N,I,B,E.wrenchBuf]),Ie=H(De,[N,I,z,B,oe]),Le=H(De,[P,I,z,B,oe]),ze=H(Oe,[N,I,E.fluidBufA,E.emBufA,E.neutronBufA,B,se]),Be=H(Oe,[N,I,E.fluidBufB,E.emBufA,E.neutronBufA,B,se]),Ve=new ArrayBuffer(144),He=new ArrayBuffer(144),Ue=(e,{dtSub:t,nSub:n,simTime:r,iterFlag:i,interact:o})=>{let s=new Uint32Array(e,0,8),c=new Float32Array(e,32,28);s[0]=l.bodyCount>>>0,s[1]=l.subCount>>>0,s[2]=l.materialBank.count>>>0,s[3]=an>>>0,s[4]=E.grid.nx>>>0,s[5]=E.grid.ny>>>0,s[6]=E.grid.nz>>>0,s[7]=k>>>0,c[0]=E.grid.domainMinM[0],c[1]=E.grid.domainMinM[1],c[2]=E.grid.domainMinM[2],c[3]=t,c[4]=E.grid.dx,c[5]=E.grid.dy,c[6]=E.grid.dz,c[7]=l.environment.gravityY,c[8]=E.grid.domainMaxM[0],c[9]=E.grid.domainMaxM[1],c[10]=E.grid.domainMaxM[2],c[11]=r,c[12]=l.environment.ambientPressurePa,c[13]=l.environment.ambientTempK,c[14]=l.environment.floorMuScale,c[15]=.002,c[16]=i,c[17]=0,c[18]=l.eosMode,c[19]=n,c[20]=o?.pos?.[0]??0,c[21]=o?.pos?.[1]??0,c[22]=o?.pos?.[2]??0,c[23]=o?.mode??0,c[24]=o?.bodyIdx??-1,c[25]=o?.strength??60,c[26]=o?.radius??.35,c[27]=+!!a},We=0,Ge=0,Ke=0,qe=!1,G=!1,K={mode:0,bodyIdx:-1,pos:[0,0,0],strength:60,radius:.35},q=Math.max(1,Math.ceil(Math.max(1,l.bodyCount)/64));l.subCount>0&&Math.ceil(l.subCount/64);let Je=u.vertCount>0?Math.ceil(u.vertCount/64):0,Ye=u.edgeCount>0?Math.ceil(u.edgeCount/64):0,Xe=Math.max(1,Math.min(8,Math.trunc(Number(r)||4))),Ze=Math.max(4,Math.min(24,Math.trunc(Number(i)||16))),Qe=me(E,{label:`${o}-dag`}),$e=Qe.registerOperator(Dt(E,{bodiesBuf:I,subsBuf:L,workshopMatBuf:F,bodyCount:l.bodyCount,subCount:l.subCount,matCount:l.materialBank.count})),et=Qe.registerOperator(ye(E,{useSolidVoxels:!0,bodiesBuf:I,eshkolReceiptBuf:ue,pcgIters:80,vecPotSweeps:14,enableEshkolClosures:a,active:l.activePhysics.em,after:[$e.id]})),tt=Qe.registerOperator(ve(E,{useSolidVoxels:!0,sorSweeps:10,sorOmega:1.35,active:l.activePhysics.neutronics,after:[$e.id]})),nt=Qe.registerOperator(de(E,{useSolidVoxels:!0,bodiesBuf:I,eshkolReceiptBuf:ue,cflAcousticCap:l.eosMode===0?480:450,enableEshkolClosures:a,active:l.activePhysics.fluid,after:[$e.id,et.id,tt.id]})),rt=Qe.registerOperator(Rt(E,{materialKeys:l.materialBank.keys,includeFuelCombustion:l.activePhysics.fuelAir,includeAmbientO2:!0,includeAmbientH2O:!0,after:[$e.id,nt.id]})),it=Qe.registerOperator(fe(E,{after:[$e.id,nt.id,rt.id],substeps:l.continuumParts.length>0?12:4,xpbdIters:l.continuumParts.length>0?4:0,floorYM:0,muFriction:.45*l.environment.floorMuScale,velDragS1:.08,ambientTempK:l.environment.ambientTempK,enableShellSpawning:!1,rigidBodiesBuf:l.bodyCount>0?I:null,rigidSubsBuf:l.subCount>0?L:null,rigidBodyCount:l.bodyCount,rigidSubCount:l.subCount})),at=Qe.registerOperator(Object.freeze({id:`workshop-rigid-mesh-ppf`,spatialAuthority:s.CANONICAL_SS_EPOCH,adapterMode:c.SOLID_PROXY,after:Object.freeze([$e.id,et.id,tt.id,nt.id,rt.id,it.id]),isActive:()=>l.bodyCount>0,prepareStep(t,n){let r=Math.max(1e-5,n/Xe);Ue(Ve,{dtSub:r,nSub:Xe,simTime:We,iterFlag:0,interact:K}),Ue(He,{dtSub:r,nSub:Xe,simTime:We,iterFlag:1,interact:K}),e.queue.writeBuffer(N,0,Ve),e.queue.writeBuffer(P,0,He),xe.writeParams()},encodeStep(e){if(l.bodyCount<=0)return null;let t=e.beginComputePass({label:`${o}-mesh-ppf`});for(let e=0;e<Xe;e+=1){t.setPipeline(d.predictSe3),t.setBindGroup(0,ke),t.dispatchWorkgroups(q),xe.encodeBuildInPass(t),Je>0&&(t.setPipeline(d.meshFloor),t.setBindGroup(0,Ae),t.dispatchWorkgroups(Je),t.setPipeline(d.meshVertMesh),t.setBindGroup(0,je),t.dispatchWorkgroups(Je)),Ye>0&&(t.setPipeline(d.meshEdgeEdge),t.setBindGroup(0,Me),t.dispatchWorkgroups(Ye),t.setPipeline(d.meshEdgeTri),t.setBindGroup(0,Ne),t.dispatchWorkgroups(Ye)),t.setPipeline(d.ppfPrepIndirect),t.setBindGroup(0,Pe),t.dispatchWorkgroups(1),t.setPipeline(d.ppfContactHeat),t.setBindGroup(0,Fe),t.dispatchWorkgroupsIndirect(te,0),t.setPipeline(d.ppfClearSubstepRest),t.setBindGroup(0,Ie),t.dispatchWorkgroups(q),t.setPipeline(d.ppfCountRest),t.setBindGroup(0,Ie),t.dispatchWorkgroupsIndirect(te,0);for(let e=0;e<Ze;e+=1)t.setPipeline(d.ppfClearGram),t.setBindGroup(0,Ie),t.dispatchWorkgroups(q),t.setPipeline(d.ppfAccum),t.setBindGroup(0,e===0?Ie:Le),t.dispatchWorkgroupsIndirect(te,0),t.setPipeline(d.ppfApply),t.setBindGroup(0,Ie),t.dispatchWorkgroups(q);t.setPipeline(d.ppfRecover),t.setBindGroup(0,Ie),t.dispatchWorkgroups(q)}return t.end(),null}})),ot=Qe.registerOperator(Object.freeze({id:`workshop-telemetry-reduce`,spatialAuthority:s.CANONICAL_SS_EPOCH,adapterMode:c.GLOBAL_REDUCTION,after:Object.freeze([at.id,it.id,rt.id]),isActive:()=>!0,prepareStep(t,n){l.bodyCount===0&&(Ue(Ve,{dtSub:Math.max(1e-5,n/Xe),nSub:Xe,simTime:We,iterFlag:0,interact:K}),e.queue.writeBuffer(N,0,Ve))},encodeStep(e,t,n,{readTelemetry:r=!1}={}){if(!(r&&!G))return null;let i=Ke,a=e.beginComputePass({label:`${o}-reduce`});return a.setPipeline(d.reduce),a.setBindGroup(0,t.fluidPing===0?ze:Be),a.dispatchWorkgroups(1),a.end(),e.copyBufferToBuffer(se,0,ce,0,ln),e.copyBufferToBuffer(I,0,le,0,Math.max(1,l.bodyCount)*128),e.copyBufferToBuffer(ue,0,pe,0,re),G=!0,async()=>{let e=typeof GPUMapMode<`u`?GPUMapMode.READ:1;try{await Promise.all([ce.mapAsync(e),le.mapAsync(e),pe.mapAsync(e)]);let t=new Float32Array(ce.getMappedRange().slice(0)),n=new Float32Array(le.getMappedRange().slice(0)),r=new Uint32Array(pe.getMappedRange().slice(0));return ce.unmap(),le.unmap(),pe.unmap(),qe||i!==Ke?null:{mArr:t,bArr:n,rArr:r}}catch{try{ce.mapState===`mapped`&&ce.unmap()}catch{}try{le.mapState===`mapped`&&le.unmap()}catch{}try{pe.mapState===`mapped`&&pe.unmap()}catch{}return null}finally{G=!1}}}})),st=()=>{let e=l.environment.ambientTempK;for(let t of l.bodies)e=Math.max(e,t.avgTempK);for(let t of l.continuumParts)e=Math.max(e,t.tempK);return{schema:nn,simTimeS:0,stepCount:0,bodyCount:l.bodyCount,subCount:l.subCount,totalKeJ:0,maxSpeedMS:0,maxOmegaRadS:0,maxSolidTempK:e,emPeakJ:0,emPeakBT:0,emLorentzTorqueNm:0,fusionPowerW:0,fvmPeakPressurePa:l.environment.ambientPressurePa,fvmPeakTempK:l.environment.ambientTempK,fvmCombustionPowerW:0,fvmFsiForceN:0,nucPeakPhi2:0,nucFissionPowerW:0,nucPeakKInf:0,contactCount:0,totalHeatPowerW:0,activePhysics:l.activePhysics,eshkolReceipt:null,mpm:it.getTelemetry(),chemistry:rt.getTelemetry(),bodies:l.bodies.map(e=>({bodyIdx:e.bodyIdx,pos:[...e.pos],quat:[...e.quat],vel:[0,0,0],omega:[0,0,0],tempK:e.avgTempK,intactFrac:1,meltFrac:0,emTorqueNm:0,fsiForceN:0}))}},ct=st();function lt(e=null){if(!e){K={mode:0,bodyIdx:-1,pos:[0,0,0],strength:60,radius:.35},it.setParams({interactMode:0,interactPosX:0,interactPosY:0,interactPosZ:0,interactPowerW:0,interactRadiusM:.45});return}K={mode:Math.max(0,Math.min(3,Math.trunc(Number(e.mode)||0))),bodyIdx:Number.isInteger(e.bodyIdx)?e.bodyIdx:-1,pos:Array.isArray(e.pos)?[Number(e.pos[0])||0,Number(e.pos[1])||0,Number(e.pos[2])||0]:[0,0,0],strength:Number.isFinite(Number(e.strength))?Number(e.strength):60,radius:Number.isFinite(Number(e.radius))?Number(e.radius):.35},it.setParams({interactMode:K.mode,interactPosX:K.pos[0],interactPosY:K.pos[1],interactPosZ:K.pos[2],interactPowerW:K.strength,interactRadiusM:Math.max(.25,K.radius)})}async function ut(e=1/60,{readTelemetry:t=!1}={}){if(qe)return ct;let n=Math.max(1e-4,Math.min(.025,Number(e)||1/60)),r=Ke,i=await Qe.executeStep(n,{readTelemetry:t});if(qe||r!==Ke)return ct;We=E.simTimeS,Ge=E.stepIndex;let o=i.telemetry?.[ot.id],s=i.telemetry?.[it.id]||it.getTelemetry(),c=i.telemetry?.[rt.id]||rt.getTelemetry();if(t&&o&&o.mArr&&o.bArr){let{mArr:e,bArr:t,rArr:n}=o,r=[];for(let e=0;e<l.bodyCount;e+=1){let n=e*32,i=Math.max(0,Math.min(1,t[n+25])),a=i>=.05?t[n+3]:0,o=a>0?t[n+8]/a:0,s=a>0?t[n+9]/a:0,c=a>0?t[n+10]/a:0,l=t[n+4],u=t[n+5],d=t[n+6],f=t[n+7],p=t[n+12],m=t[n+13],h=t[n+14],g=Math.max(1e-5,t[n+16]),_=Math.max(1e-5,t[n+17]),v=Math.max(1e-5,t[n+18]),y=2*(-u*h+d*m),b=2*(-d*p+l*h),x=2*(-l*m+u*p),S=(p+f*y+(-u*x+d*b))/g,C=(m+f*b+(-d*y+l*x))/_,w=(h+f*x+(-l*b+u*y))/v,T=2*(u*w-d*C),E=2*(d*S-l*w),D=2*(l*C-u*S),O=S+f*T+(u*D-d*E),k=C+f*E+(d*T-l*D),A=w+f*D+(l*E-u*T);r.push({bodyIdx:e,pos:[t[n+0],t[n+1],t[n+2]],quat:[l,u,d,f],vel:[o,s,c],omega:a>0?[O,k,A]:[0,0,0],tempK:t[n+24],intactFrac:i,meltFrac:1-i,emTorqueNm:t[n+28],fsiForceN:t[n+29]})}ct={schema:nn,simTimeS:We,stepCount:Ge,bodyCount:l.bodyCount,subCount:l.subCount,totalKeJ:e[0]+(s?.kineticEnergyJ||0),maxSpeedMS:e[1],maxOmegaRadS:e[2],maxSolidTempK:Math.max(e[3],s?.maxTempK||0),emPeakJ:e[4],emPeakBT:e[5],emLorentzTorqueNm:e[6],fusionPowerW:e[7],fvmPeakPressurePa:e[8],fvmPeakTempK:e[9],fvmCombustionPowerW:Math.max(e[10],c?.combustionPowerW||0),fvmFsiForceN:e[11],nucPeakPhi2:e[12],nucFissionPowerW:e[13],nucPeakKInf:e[14],contactCount:Math.round(e[15]),totalHeatPowerW:e[16],activePhysics:l.activePhysics,eshkolReceipt:ee(n,{enabled:a}),mpm:s,chemistry:c,bodies:r}}return ct}function J(){if(qe)return;Ke+=1,We=0,Ge=0,E.resetClock(),e.queue.writeBuffer(I,0,l.bodiesPacked),e.queue.writeBuffer(L,0,l.subsPacked),e.queue.writeBuffer(B,0,new Uint32Array(4)),e.queue.writeBuffer(oe,0,new Int32Array(Math.max(1,l.bodyCount)*sn)),e.queue.writeBuffer(E.fluidBufA,0,f),e.queue.writeBuffer(E.fluidBufB,0,f),e.queue.writeBuffer(E.emBufA,0,p),e.queue.writeBuffer(E.neutronBufA,0,m),e.queue.writeBuffer(E.neutronBufB,0,m),e.queue.writeBuffer(E.wrenchBuf,0,new Uint32Array(Math.max(1,l.bodyCount)*on)),e.queue.writeBuffer(ue,0,new Uint32Array(he)),typeof et.resetPotentials==`function`&&et.resetPotentials(),typeof rt.resetStats==`function`&&rt.resetStats();let t=E.mpmCapacity;E.hasMpm&&t>0&&(e.queue.writeBuffer(E.mpmHeaderBuf,0,new Uint32Array([h.initCount>>>0,t>>>0,0,0])),e.queue.writeBuffer(E.mpmParticlesBuf,0,new Float32Array(t*32)),e.queue.writeBuffer(E.mpmMetaBuf,0,new Uint32Array(t*4)),e.queue.writeBuffer(E.mpmGeomBuf,0,new Float32Array(t*8)),h.initCount>0&&(e.queue.writeBuffer(E.mpmParticlesBuf,0,h.particlesInit),e.queue.writeBuffer(E.mpmMetaBuf,0,h.metaInit),e.queue.writeBuffer(E.mpmGeomBuf,0,h.geomInit)),h.bondCount>0&&e.queue.writeBuffer(E.mpmBondsBuf,0,h.bondsInit)),ct=st()}let dt=[N,P,F,I,L,z,B,te,V,ne,ie,ae,oe,se,ce,le,ue,pe];function ft(){if(!qe){qe=!0,xe.dispose(),Qe.dispose(),E.dispose();for(let e of dt)try{e.destroy()}catch{}}}return{schema:nn,moduleId:rn,canonicalSolver:tn,createCanonicalIpcContactOperator:(t={})=>O(e,t),computeRigidSystemInvariants:D,compiled:l,world:E,lawGraph:Qe,get bodiesBuf(){return I},get subsBuf(){return L},get matBuf(){return F},get contactsBuf(){return B},get voxBuf(){return E.solidVoxelBuf},get emBuf(){return E.emBufA},get fluidBuf(){return E.fluidReadBuf},get neutronBuf(){return E.neutronBufA},get simTimeS(){return We},get stepCount(){return Ge},getTelemetry:()=>ct,setInteraction:lt,step:ut,reset:J,dispose:ft}}function yn(e=P){return!e||typeof e.registerModule!=`function`?null:typeof e.hasModule==`function`&&e.hasModule(`workshop-emergent-multiphysics@1`)?e.resolveModule(`workshop-emergent-multiphysics@1`)?.descriptor||null:e.registerModule({methodId:rn,scaleRangeM:[.01,20],kernel:{sourceModule:`src/runtime/unified/workshopMultiphysicsGpu.js`,entryPoint:`predict_bodies_se3`,workgroupSize:64},stateLayout:{tensorId:`workshop_bodies`,dtype:`f32`,layout:`interleaved`,strideElements:32,strideBytes:128,fields:[`pos_m`,`quat`,`lin_mom_drag`,`ang_mom_drag`,`inertia_r`,`info`,`thermo`,`diag`]},async stepCapsule(e,t={}){let n=e?.input?.assembly||{parts:[]},r=Number(e?.input?.dt)||1/60;if(!t.device){let e=gt(n);return{schema:nn,compiledBodies:e.bodyCount,activePhysics:e.activePhysics,scientificValidation:!1}}let i=vn(t.device,n);try{return await i.step(r,{readTelemetry:!0})}finally{i.dispose()}}})}var bn=`ulg.workshop.eshkol-distilled-closure.v1`,xn=`ulg.se3.taylor-surrogate.v1`,Sn=Object.freeze([`temperatureK`,`initialOmegaRadS`]),Cn=`ULG_ERR_ENVELOPE_EXIT`,wn=Object.freeze([`I1`,`I2`,`J`,`T_norm`,`grad_T_norm`,`p_hydro`,`vonMises`,`v_rel_norm`]),Tn=new Set([`name`,`label`,`material`,`materialName`,`materialLabel`,`scenario`,`id`,`tag`,`tags`,`title`,`description`,`weldGroupId`,`preset`,`presetId`,`category`,`notes`,`metadata`,`author`,`displayName`]),En=new ArrayBuffer(8),Dn=new Float64Array(En),On=new BigUint64Array(En);function kn(e){if(!Number.isFinite(e))return e;if(e===0)return Number.MIN_VALUE;Dn[0]=e;let t=On[0];return t=e>0?t+1n:t-1n,On[0]=t,Dn[0]}function An(e){if(!Number.isFinite(e))return e;if(e===0)return-Number.MIN_VALUE;Dn[0]=e;let t=On[0];return t=e>0?t-1n:t+1n,On[0]=t,Dn[0]}function jn(e,t){if(!Array.isArray(e)||e.length<2||typeof e[0]!=`number`||typeof e[1]!=`number`||!Number.isFinite(e[0])||!Number.isFinite(e[1])||e[0]>e[1])throw RangeError(`${t}: expected finite ordered interval [lo, hi]`)}function Mn(e,t){return jn(e,`iaAdd`),jn(t,`iaAdd`),[An(e[0]+t[0]),kn(e[1]+t[1])]}function Nn(e,t){jn(e,`iaMul`),jn(t,`iaMul`);let n=e[0]*t[0],r=e[0]*t[1],i=e[1]*t[0],a=e[1]*t[1];return[An(Math.min(n,r,i,a)),kn(Math.max(n,r,i,a))]}function Pn(e,t){if(jn(e,`iaDiv`),jn(t,`iaDiv`),t[0]<=0&&t[1]>=0)throw RangeError(`iaDiv: denominator interval [${t[0]}, ${t[1]}] contains zero`);return Nn(e,[An(1/t[1]),kn(1/t[0])])}function Fn(e,t){if(jn(e,`iaIPow`),!Number.isInteger(t)||t<0)throw RangeError(`iaIPow: exponent must be non-negative integer, got ${t}`);if(t===0)return[1,1];if(t===1)return[e[0],e[1]];if(t%2==0&&e[0]<=0&&e[1]>=0){let n=Math.max(Math.abs(e[0]),Math.abs(e[1])),r=[n,n];for(let e=1;e<t;e+=1)r=Nn(r,[n,n]);return[0,r[1]]}let n=[e[0],e[1]];for(let r=1;r<t;r+=1)n=Nn(n,e);return n}function In(e){if(typeof e!=`object`||!e)return e;if(Array.isArray(e))return e.map(In);if(ArrayBuffer.isView(e))return Array.from(e);let t={};for(let n of Object.keys(e))Tn.has(n)||(t[n]=In(e[n]));return t}function Ln(e,t=!0){if(!e)return t?[[1,0,0],[0,1,0],[0,0,1]]:[[0,0,0],[0,0,0],[0,0,0]];if(Array.isArray(e)&&e.length===9&&typeof e[0]==`number`)return[[e[0],e[1],e[2]],[e[3],e[4],e[5]],[e[6],e[7],e[8]]];if(Array.isArray(e)&&e.length===3&&Array.isArray(e[0]))return[[Number(e[0][0]),Number(e[0][1]),Number(e[0][2])],[Number(e[1][0]),Number(e[1][1]),Number(e[1][2])],[Number(e[2][0]),Number(e[2][1]),Number(e[2][2])]];throw RangeError(`Expected 3x3 matrix or flat 9-element array`)}function Rn(e,t){let n=[[0,0,0],[0,0,0],[0,0,0]];for(let r=0;r<3;r+=1)for(let i=0;i<3;i+=1)n[r][i]=e[r][0]*t[0][i]+e[r][1]*t[1][i]+e[r][2]*t[2][i];return n}function zn(e){return[[e[0][0],e[1][0],e[2][0]],[e[0][1],e[1][1],e[2][1]],[e[0][2],e[1][2],e[2][2]]]}function Bn(e){return e[0][0]*(e[1][1]*e[2][2]-e[1][2]*e[2][1])-e[0][1]*(e[1][0]*e[2][2]-e[1][2]*e[2][0])+e[0][2]*(e[1][0]*e[2][1]-e[1][1]*e[2][0])}function Vn(e){return e[0][0]+e[1][1]+e[2][2]}function Hn(e,{tRef:t=300,tScale:n=300}={}){let r=In(e||{}),i=Ln(r.F,!0),a=r.C?Ln(r.C,!0):Rn(zn(i),i),o=Rn(a,a),s=Vn(a),c=Vn(o),l=s,u=.5*(s*s-c),d=r.J===void 0?Bn(i):Number(r.J),f=((r.T===void 0?r.temperatureK===void 0?t:Number(r.temperatureK):Number(r.T))-t)/n,p=Array.isArray(r.gradT)?r.gradT:[0,0,0],m=Math.hypot(Number(p[0]),Number(p[1]),Number(p[2])),h=0,g=0;if(r.sigma){let e=Ln(r.sigma,!1),t=Vn(e)/3;h=r.pHydro===void 0?-t:Number(r.pHydro);let n=0;for(let r=0;r<3;r+=1)for(let i=0;i<3;i+=1){let a=e[r][i]-(r===i?t:0);n+=a*a}g=Math.sqrt(1.5*n)}else{h=r.pHydro===void 0?0:Number(r.pHydro);let e=.5*(s-3)/3,t=0;for(let n=0;n<3;n+=1)for(let r=0;r<3;r+=1){let i=.5*(a[n][r]-+(n===r))-(n===r?e:0);t+=i*i}g=Math.sqrt(1.5*t)}let _=Array.isArray(r.vRel)?r.vRel:[0,0,0],v=Math.hypot(Number(_[0]),Number(_[1]),Number(_[2])),y=[l,u,d,f,m,h,g,v],b=typeof d==`number`&&Number.isFinite(d)&&d>0,x=b&&Number.isFinite(t)&&Number.isFinite(n)&&n>0&&y.every(e=>typeof e==`number`&&Number.isFinite(e));return{I1:l,I2:u,J:d,T_norm:f,grad_T_norm:m,p_hydro:h,vonMises:g,v_rel_norm:v,positiveJacobian:b,vector:y,allFinite:x}}function Un(e,t){let n=[],r=Array(e).fill(0);function i(t,a){if(t===e){n.push(r.slice());return}for(let e=0;e<=a;e+=1)r[t]=e,i(t+1,a-e)}return i(0,t),n.sort((e,t)=>e.reduce((e,t)=>e+t,0)-t.reduce((e,t)=>e+t,0)),n}function Wn(e,t){let n=1;for(let r=0;r<t.length;r+=1){let i=t[r];i===1?n*=e[r]:i===2?n*=e[r]*e[r]:i>2&&(n*=e[r]**+i)}return n}function Gn(e,t){let n=t.length,r=e.map((e,n)=>[...e,t[n]]);for(let e=0;e<n;e+=1){let t=e,i=Math.abs(r[e][e]);for(let a=e+1;a<n;a+=1){let n=Math.abs(r[a][e]);n>i&&(i=n,t=a)}if(i<1e-15)throw RangeError(`Singular normal matrix at col ${e}`);if(t!==e){let n=r[e];r[e]=r[t],r[t]=n}let a=r[e][e];for(let t=e;t<=n;t+=1)r[e][t]/=a;for(let t=0;t<n;t+=1){if(t===e)continue;let i=r[t][e];if(i!==0)for(let a=e;a<=n;a+=1)r[t][a]-=i*r[e][a]}}return r.map(e=>e[n])}function Kn(e,t,n=1e-8){let r=e.length,i=e[0].length,a=Array.from({length:i},()=>Array(i).fill(0)),o=Array(i).fill(0);for(let n=0;n<r;n+=1){let r=e[n],s=t[n];for(let e=0;e<i;e+=1){let t=r[e];o[e]+=t*s;for(let n=e;n<i;n+=1)a[e][n]+=t*r[n]}}for(let e=0;e<i;e+=1){for(let t=0;t<e;t+=1)a[e][t]=a[t][e];e>0&&(a[e][e]+=n)}return Gn(a,o)}function qn(e,t,n){let r=0;for(let i=0;i<t.length;i+=1)r+=n[i]*Wn(e,t[i]);return r}function Jn(e,t){let n=[0,0],r=[-1,1];for(let i=0;i<e.length;i+=1){let a=t[i];if(a===0)continue;let o=[a,a];for(let t=0;t<e[i].length;t+=1)e[i][t]>0&&(o=Nn(o,Fn(r,e[i][t])));n=Mn(n,o)}return n}function Yn(e){if(typeof e!=`number`||!Number.isFinite(e))throw RangeError(`Cannot emit non-finite Eshkol float literal: ${e}`);if(Object.is(e,-0)||e===0)return`0.0`;let t=e.toPrecision(17);return t.includes(`.`)||t.includes(`e`)||t.includes(`E`)?t:`${t}.0`}function Xn(e){let t=String(e.lawId||`ulg-se3-surrogate`).replace(/[^a-zA-Z0-9_-]/g,`-`),n=e.activeIndices.map(e=>wn[e].replace(/_/g,`-`)),[r,i]=e.taylorModel.remainder,a=e=>{let t=[];for(let n=0;n<e.length;n+=1)for(let r=0;r<e[n];r+=1)t.push(`u${n}`);return t.length===0?null:t.length===1?t[0]:`(* ${t.join(` `)})`},o=(e,t)=>{let n=[];for(let r=0;r<e.length;r+=1){if(Math.abs(t[r])<1e-15)continue;let i=a(e[r]),o=Yn(Number(t[r]));n.push(i?`(* ${o} ${i})`:o)}return n.length===0?`0.0`:n.length===1?n[0]:`(+ ${n.join(` `)})`},s=[`;; ULG 2.0 Certified SE(3)-Invariant Taylor-Model Surrogate Law`,`;; Remainder Enclosure I_rem = [${Yn(r)}, ${Yn(i)}]`,`(require core.ad.rigorous_taylor_models)`,`(define (${t} ${n.join(` `)})`,`  (let* (`];for(let t=0;t<e.activeIndices.length;t+=1){let r=n[t],i=An(e.domainBox.min[t]),a=kn(e.domainBox.max[t]),o=e.domainBox.center[t],c=e.domainBox.radius[t];s.push(`         (in-box-${t} (and (>= ${r} ${Yn(i)}) (<= ${r} ${Yn(a)})))`),s.push(`         (u${t} (/ (- ${r} ${Yn(o)}) ${Yn(c)}))`)}let c=e.activeIndices.length===1?`in-box-0`:`(and ${e.activeIndices.map((e,t)=>`in-box-${t}`).join(` `)})`,l=o(e.numBasis,e.numCoeffs),u=e.representation===`pade`&&Array.isArray(e.denBasis);u&&s.push(`         (pade-den (+ 1.0 ${o(e.denBasis,e.denCoeffs)}))`);let d=u?`(and ${c} (>= (abs pade-den) 0.05))`:c,f=u?`(/ ${l} pade-den)`:l;return s.push(`        )`),s.push(`    (if (not ${d}) '${Cn} ${f})))`),s.join(`
`)+`
`}function Zn(e,t){let n=e.length,r=n>0?e[0].u.length:1,i=2*Math.sqrt(r);if(n<2)return{fillDistance:i,estimatedHessianBound:0};let a=(e,t)=>{let n=0;for(let r=0;r<e.length;r+=1){let i=e[r]-t[r];n+=i*i}return n},o=e.map(e=>t(e.u)-e.y),s=0;for(let t=0;t<n;t+=1){let r=1/0;for(let i=0;i<n;i+=1){if(t===i)continue;let n=a(e[t].u,e[i].u);n<r&&(r=n)}if(Number.isFinite(r)){let e=Math.sqrt(r);e>s&&(s=e)}}let c=Math.min(i,Math.max(.5*s,1e-12)),l=Math.max(1e-6,.5*s),u=Array(n).fill(0);for(let t=0;t<n;t+=1){let r=0;for(let i=0;i<n;i+=1){if(t===i)continue;let n=Math.sqrt(a(e[t].u,e[i].u));if(n<l)continue;let s=Math.abs(o[i]-o[t])/n;s>r&&(r=s)}u[t]=r}let d=0;for(let t=0;t<n;t+=1)for(let r=t+1;r<n;r+=1){let n=Math.sqrt(a(e[t].u,e[r].u));if(n<l)continue;let i=Math.abs(u[r]-u[t])/n;i>d&&(d=i)}return{fillDistance:c,estimatedHessianBound:d}}function Qn(e,{lawId:t=`ulg:se3-constitutive-surrogate`,order:n=2,representation:r=`polynomial`,padeDenOrder:i=1,ridgeLambda:a=1e-8,maxRelError:o=.05,holdoutFraction:s=.25,lipschitzHessianBound:c=null,tRef:l=300,tScale:u=300,outputUnit:d=`Pa`,observable:f=`constitutive_response`}={}){if(!Array.isArray(e)||e.length<4)throw RangeError(`distillSe3Surrogate requires at least 4 PDE trajectory samples`);if(typeof o!=`number`||!Number.isFinite(o)||o<0)throw RangeError(`Invalid maxRelError tolerance: ${o}`);if(c!==null&&(typeof c!=`number`||!Number.isFinite(c)||c<0))throw RangeError(`Invalid lipschitzHessianBound: ${c}`);let p=e.map((e,t)=>{let n=Number(e.target??e.y);if(!Number.isFinite(n))throw RangeError(`Non-finite target at sample ${t}`);let r=Hn(e.state??e,{tRef:l,tScale:u});if(!r.allFinite)throw RangeError(`Non-finite or invalid SE(3) invariant at sample ${t}`);return{vec:r.vector,y:n}}),m=Array(wn.length).fill(1/0),h=Array(wn.length).fill(-1/0);for(let e of p)for(let t=0;t<wn.length;t+=1)e.vec[t]<m[t]&&(m[t]=e.vec[t]),e.vec[t]>h[t]&&(h[t]=e.vec[t]);let g=[];for(let e=0;e<wn.length;e+=1)h[e]-m[e]>1e-12&&g.push(e);g.length===0&&g.push(0);let _=g.map(e=>m[e]),v=g.map(e=>h[e]>m[e]+1e-12?h[e]:m[e]+1),y=g.map((e,t)=>.5*(_[t]+v[t])),b=g.map((e,t)=>.5*(v[t]-_[t])),x=e=>g.map((t,n)=>(e[t]-y[n])/b[n]),S=Number.isFinite(s)&&s>0?Math.min(.5,Math.max(.25,s)):.25,C=p.length-2,w=Math.max(1,Math.min(C,Math.floor(p.length*S))),T=new Set;for(let e=0;e<w;e+=1){let t=1+Math.floor((e+.5)*C/w);T.add(Math.min(p.length-2,Math.max(1,t)))}let E=[],D=[];for(let e=0;e<p.length;e+=1){let t={u:x(p[e].vec),y:p[e].y};T.has(e)?D.push(t):E.push(t)}let O=g.length,k=Math.max(1,Math.min(4,Math.trunc(n))),A=Un(O,k),j=E.map(e=>A.map(t=>Wn(e.u,t))),M=E.map(e=>e.y),N=`polynomial`,P=Kn(j,M,a),F=null,I=null,L=[1,1];if(r===`pade`&&E.length>A.length+O+2){let e=Un(O,Math.max(1,Math.min(2,i))).slice(1),t=E.map(t=>[...A.map(e=>Wn(t.u,e)),...e.map(e=>-t.y*Wn(t.u,e))]);try{let n=Kn(t,M,Math.max(a,1e-6)),r=n.slice(0,A.length),i=n.slice(A.length),o=Mn([1,1],Jn(e,i));o[0]>.15&&(N=`pade`,P=r,F=e,I=i,L=o)}catch{}}let R=e=>{let t=qn(e,A,P);return N===`pade`&&F?t/(1+qn(e,F,I)):t},z=0,B=0,ee=1e-6;for(let e of E)z=Math.max(z,Math.abs(R(e.u)-e.y)),ee=Math.max(ee,Math.abs(e.y));for(let e of D)B=Math.max(B,Math.abs(R(e.u)-e.y)),ee=Math.max(ee,Math.abs(e.y));let te=Jn(A,P),V=N===`pade`?Pn(te,L):te,ne=Math.max(z,B),{fillDistance:re,estimatedHessianBound:ie}=Zn([...E,...D],R),ae=c!==null,oe=ae?c:ie,se=ae?`analytical-lipschitz-certified`:`empirical-holdout-plus-lipschitz-estimate`,ce=kn(.5*oe*re*re),le=A.length+(F?F.length:0),ue=Math.max(1,E.length-le),de=1.25+Math.min(2,Math.sqrt(le/ue)*.5),fe=kn(Math.max(Math.abs(V[0]),Math.abs(V[1]),1)*1e-11),pe=kn(kn(ne*de)+ce+fe),me=[-pe,pe],he=g.map((e,t)=>{let n=Array(k+1).fill(0);for(let e=0;e<A.length;e+=1)A[e].every((e,n)=>n===t||e===0)&&(n[A[e][t]]+=P[e]);return{tag:`rigorous-taylor-model`,axisName:wn[e],order:k,coeffs:n.map((e,n)=>e/b[t]**+n),center:y[t],radius:b[t],remainder:me}}),ge=pe/ee,_e={schema:xn,lawId:t,observable:f,outputUnit:d,representation:N,order:k,activeIndices:Object.freeze(g),activeNames:Object.freeze(g.map(e=>wn[e])),tRef:l,tScale:u,domainBox:Object.freeze({min:Object.freeze(_),max:Object.freeze(v),center:Object.freeze(y),radius:Object.freeze(b)}),numBasis:Object.freeze(A.map(e=>Object.freeze(e))),numCoeffs:Object.freeze(P),denBasis:F?Object.freeze(F.map(e=>Object.freeze(e))):null,denCoeffs:I?Object.freeze(I):null,denEnclosure:Object.freeze(L),taylorModel:Object.freeze({tag:`rigorous-taylor-model`,order:k,remainder:Object.freeze(me),epsR:pe,boundKind:se,analyticalBoundProvided:ae,fillDistance:re,hessianLipBound:oe,analyticalRemainderTerm:ce,certifiedBoxRange:Object.freeze(Mn(V,me)),axisModels:Object.freeze(he)}),diagnostics:Object.freeze({trainCount:E.length,holdoutCount:D.length,maxTrainAbsErr:z,maxHoldoutAbsErr:B,refScale:ee,fillDistance:re,hessianLipBound:oe,analyticalRemainderTerm:ce,boundKind:se,analyticalBoundProvided:ae,maxRelErrorBound:ge,maxAllowedRelError:o}),certifiedWithinTolerance:Number.isFinite(ge)&&ge<=o};return Object.freeze({..._e,eshkolSource:Xn(_e)})}function $n(e,t,n){let r=e.length;if(r===0)return 0;if(r===1)return t[0];let i=0,a=0;for(let o=0;o<r;o+=1){let s=n-e[o];if(Math.abs(s)<1e-12)return t[o];let c=(o===0||o===r-1?.5:1)*(o%2==0?1:-1)/s;i+=c*t[o],a+=c}return a===0?t[0]:i/a}async function er(e,t,{axisName:n=`temperatureK`,axisUnit:r=`K`,range:i=[300,900],sampleCount:a=5,stepsPerSample:s=8,dtFrame:c=1/60,degree:l=4,observable:u=`auto`,signal:p=null}={}){let h=ot(t);if(!Sn.includes(n))throw RangeError(`Unsupported Eshkol distillation axis "${n}" (supported: ${Sn.join(`, `)})`);let g=()=>{if(p?.aborted){let e=Error(`Eshkol distillation aborted`);throw e.name=`AbortError`,e}};g();let _=st(h),v=o(JSON.stringify({environment:_.environment,parts:_.parts}),`ws-geom`),y=qe[h.environment]?.ambientPressurePa??101325,b=Array.isArray(i)?G(i[0]):null,x=Array.isArray(i)?G(i[1]):null,S=b===null?n===`temperatureK`?300:0:b,C=x===null?n===`temperatureK`?900:12:x,w=Math.min(S,C),T=Math.max(w+.001,Math.max(S,C)),E=Math.max(3,Math.min(9,Math.trunc(Number(a)||5)));async function D(t,r){g();let i=vn(e,ot({..._,parts:_.parts.map(e=>n===`temperatureK`?{...e,tempK:t}:e.isStatic?e:{...e,initAngVel:[0,0,t]})}),{gridDims:[20,14,20],substepsPerFrame:2,ppfIterations:8,label:`ulg-ws-distill-${r}`}),a=null;try{for(let e=0;e<s;e+=1)g(),a=await i.step(c,{readTelemetry:e===s-1})}finally{i.dispose()}return g(),a}let O=[];for(let e=0;e<E;e+=1){let t=Math.PI*(1-e/Math.max(1,E-1));O.push(.5*(w+T)+.5*(T-w)*Math.cos(t))}let k=[];for(let e=0;e<O.length;e+=1)k.push({x:O[e],tel:await D(O[e],`train-${e}`)});let A=[w+.31*(T-w),w+.69*(T-w)],j=[];for(let e=0;e<A.length;e+=1)j.push({x:A[e],tel:await D(A[e],`holdout-${e}`)});let M=u,N=`W`;if(M===`auto`){let e=Math.max(...k.map(e=>e.tel?.nucFissionPowerW||0)),t=Math.max(...k.map(e=>e.tel?.fusionPowerW||0)),n=Math.max(...k.map(e=>e.tel?.emLorentzTorqueNm||0)),r=Math.max(...k.map(e=>(e.tel?.fvmPeakPressurePa||0)-y));e>10?(M=`nucFissionPowerW`,N=`W`):t>10?(M=`fusionPowerW`,N=`W`):n>1e-4?(M=`emLorentzTorqueNm`,N=`N*m`):r>1e3?(M=`fvmPeakPressurePa`,N=`Pa`):(M=`totalKeJ`,N=`J`)}else N=M.endsWith(`Pa`)?`Pa`:M.endsWith(`Nm`)?`N*m`:M.endsWith(`J`)?`J`:`W`;let P=(e,t)=>e.map((e,n)=>{let r=e?.tel?.[M];if(typeof r!=`number`||!Number.isFinite(r))throw RangeError(`Non-finite GPU probe telemetry "${M}" at ${t} sample ${n}: ${r}`);return r}),F=P(k,`train`),I=P(j,`holdout`),L=`workshop-distilled:${v}:${M}`,R=[...O.map((e,t)=>({x:e,y:F[t]})),...A.map((e,t)=>({x:e,y:I[t]}))],z=Qn(R.map(e=>({state:n===`temperatureK`?{T:e.x}:{vRel:[0,0,e.x]},target:e.y})),{lawId:L,order:Math.min(3,Math.max(1,E-2)),maxRelError:.25,outputUnit:N,observable:M}),B=f({id:L,version:`2.0.0`,inputs:[{name:n,unit:r}],output:{name:M,unit:N},parameters:{geometryFingerprint:v,stepsPerSample:s},envelope:{phase:`emergent-multiphysics`,ranges:{[n]:[w,T]},...n===`temperatureK`?{temperatureRangeK:[w,T]}:{}},fallbackPolicy:m.STRICT,sourceMethod:`gpu-first-principles-se3-taylor-distillation`,eshkolBody:z.eshkolSource,evaluate(e){return $n(O,F,Number(e[n]))}}),ee=Math.max(2,Math.min(E-1,Math.trunc(Number(l)||E-1))),te=d(B,{representation:`chebyshev`,box:[[w,T]],degrees:[ee],relativeTolerance:.25,heldOutPerAxis:4}),V=0,ne=1e-6;for(let e of R){let t=te.evaluateHost([e.x]),n=t?.ok?Number(t.value):NaN,r=Number.isFinite(n)?Math.abs(n-e.y):1/0;r>V&&(V=r),Math.abs(e.y)>ne&&(ne=Math.abs(e.y))}let re=V/ne,ie=kn(V*1.15+kn(ne*1e-13));return Object.freeze({schema:bn,lawId:L,sourceHash:te.sourceHash,domainHash:te.domainHash,invalidationKey:te.invalidationKey,geometryFingerprint:v,axisName:n,axisUnit:r,observable:M,outputUnit:N,validityBox:Object.freeze([w,T]),degree:ee,observedSamples:Object.freeze(O.map((e,t)=>Object.freeze({x:e,y:F[t]}))),heldOutSamples:Object.freeze(A.map((e,t)=>Object.freeze({x:e,y:I[t]}))),coefficients:Object.freeze(Array.from(te.responseFunction.coefficients||[])),packedGpuTable:Object.freeze(Array.from(te.packed?.data||[])),taylorRemainder:Object.freeze([-ie,ie]),se3Surrogate:z,eshkolSource:z.eshkolSource,maxAbsError:V,maxRelError:re,certifiedWithinTolerance:Number.isFinite(re)&&re<=.25,fallbackPolicy:m.STRICT,scientificValidation:!1,distilledAtIso:new Date().toISOString()})}var tr=`ulg.workshop.webgpu-renderer.v1`;function nr(e){let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]}function rr(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function ir(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]}function ar(e){let t=new Float32Array(16),n=e[0],r=e[1],i=e[2],a=e[3],o=e[4],s=e[5],c=e[6],l=e[7],u=e[8],d=e[9],f=e[10],p=e[11],m=e[12],h=e[13],g=e[14],_=e[15],v=n*s-r*o,y=n*c-i*o,b=n*l-a*o,x=r*c-i*s,S=r*l-a*s,C=i*l-a*c,w=u*h-d*m,T=u*g-f*m,E=u*_-p*m,D=d*g-f*h,O=d*_-p*h,k=f*_-p*g,A=v*k-y*O+b*D+x*E-S*T+C*w;return Math.abs(A)<1e-12?t:(A=1/A,t[0]=(s*k-c*O+l*D)*A,t[1]=(i*O-r*k-a*D)*A,t[2]=(h*C-g*S+_*x)*A,t[3]=(f*S-d*C-p*x)*A,t[4]=(c*E-o*k-l*T)*A,t[5]=(n*k-i*E+a*T)*A,t[6]=(g*b-m*C-_*y)*A,t[7]=(u*C-f*b+p*y)*A,t[8]=(o*O-s*E+l*w)*A,t[9]=(r*E-n*O-a*w)*A,t[10]=(m*S-h*b+_*v)*A,t[11]=(d*b-u*S-p*v)*A,t[12]=(s*T-o*D-c*w)*A,t[13]=(n*D-r*T+i*w)*A,t[14]=(h*y-m*x-g*v)*A,t[15]=(u*x-d*y+f*v)*A,t)}function or(e,t){let n=Math.max(-1.52,Math.min(1.52,Number.isFinite(e.pitch)?e.pitch:.42)),r=Number.isFinite(e.yaw)?e.yaw:.62,i=Math.max(.25,Number.isFinite(e.distance)?e.distance:2.65),a=Math.cos(r),o=Math.sin(r),s=Math.cos(n),c=Math.sin(n),l=[e.target[0]+i*s*o,e.target[1]+i*c,e.target[2]+i*s*a],u=nr([e.target[0]-l[0],e.target[1]-l[1],e.target[2]-l[2]]),d=rr(u,[0,1,0]),f=Math.hypot(d[0],d[1],d[2])>1e-5?nr(d):nr([a,0,-o]),p=rr(f,u),m=new Float32Array([f[0],p[0],-u[0],0,f[1],p[1],-u[1],0,f[2],p[2],-u[2],0,-ir(f,l),-ir(p,l),ir(u,l),1]),h=.04,g=1/Math.tan(.72*.5),_=1/(h-80),v=new Float32Array([g/Math.max(.2,t),0,0,0,0,g,0,0,0,0,80*_,-1,0,0,h*80*_,0]),y=new Float32Array(16);for(let e=0;e<4;e+=1)for(let t=0;t<4;t+=1)y[e*4+t]=v[0+t]*m[e*4+0]+v[4+t]*m[e*4+1]+v[8+t]*m[e*4+2]+v[12+t]*m[e*4+3];return{eye:l,vp:y,invVp:ar(y),right:f,up:p,forward:u}}function sr(e,t,n,r){let{eye:i,invVp:a}=or(e,t),o=e=>{let t=a[0]*n+a[4]*r+a[8]*e+a[12],i=a[1]*n+a[5]*r+a[9]*e+a[13],o=a[2]*n+a[6]*r+a[10]*e+a[14],s=a[3]*n+a[7]*r+a[11]*e+a[15]||1;return[t/s,i/s,o/s]},s=o(0),c=o(1);return{origin:i,dir:nr([c[0]-s[0],c[1]-s[1],c[2]-s[2]])}}function cr(e){let t=e instanceof Uint16Array?e:new Uint16Array(e);if(t.length%2!=0){let e=new Uint16Array(t.length+1);return e.set(t),e[t.length]=t[t.length-1]||0,{indices:e,drawCount:t.length}}return{indices:t,drawCount:t.length}}function lr(){let e=[-1,-1,1,0,0,1,0,0,1,-1,1,0,0,1,0,0,1,1,1,0,0,1,0,0,-1,1,1,0,0,1,0,0,1,-1,-1,0,0,-1,0,0,-1,-1,-1,0,0,-1,0,0,-1,1,-1,0,0,-1,0,0,1,1,-1,0,0,-1,0,0,-1,1,1,0,1,0,0,0,1,1,1,0,1,0,0,0,1,1,-1,0,1,0,0,0,-1,1,-1,0,1,0,0,0,-1,-1,-1,0,-1,0,0,0,1,-1,-1,0,-1,0,0,0,1,-1,1,0,-1,0,0,0,-1,-1,1,0,-1,0,0,0,1,-1,1,1,0,0,0,0,1,-1,-1,1,0,0,0,0,1,1,-1,1,0,0,0,0,1,1,1,1,0,0,0,0,-1,-1,-1,-1,0,0,0,0,-1,-1,1,-1,0,0,0,0,-1,1,1,-1,0,0,0,0,-1,1,-1,-1,0,0,0,0],t=cr([0,1,2,0,2,3,4,5,6,4,6,7,8,9,10,8,10,11,12,13,14,12,14,15,16,17,18,16,18,19,20,21,22,20,22,23]);return{vertices:new Float32Array(e),indices:t.indices,drawCount:t.drawCount}}function ur(e=24){let t=[],n=[];t.push(0,1,0,0,1,0,0,0);for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2;t.push(Math.sin(r),1,Math.cos(r),0,1,0,0,0)}for(let t=0;t<e;t+=1)n.push(0,t+1,(t+1)%e+1);let r=t.length/8;t.push(0,-1,0,0,-1,0,0,0);for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2;t.push(Math.sin(r),-1,Math.cos(r),0,-1,0,0,0)}for(let t=0;t<e;t+=1)n.push(r,r+(t+1)%e+1,r+t+1);let i=t.length/8;for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,1,a,i,0,a,0,0,i,-1,a,i,0,a,0,0)}for(let t=0;t<e;t+=1){let e=i+t*2;n.push(e,e+1,e+3,e,e+3,e+2)}let a=cr(n);return{vertices:new Float32Array(t),indices:a.indices,drawCount:a.drawCount}}function dr(e=20,t=14){let n=[],r=[];for(let r=0;r<=t;r+=1){let i=r/t*Math.PI;for(let t=0;t<=e;t+=1){let r=t/e*Math.PI*2,a=-Math.sin(i)*Math.cos(r),o=Math.cos(i),s=Math.sin(i)*Math.sin(r);n.push(a,o,s,a,o,s,0,0)}}let i=e+1;for(let n=0;n<t;n+=1)for(let a=0;a<e;a+=1){let e=n*i+a,o=e+1,s=e+i,c=s+1;n!==0&&r.push(e,c,o),n!==t-1&&r.push(e,s,c)}let a=cr(r);return{vertices:new Float32Array(n),indices:a.indices,drawCount:a.drawCount}}function fr(e=28){let t=[],n=[];for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,1,a,i,0,a,0,0,i,-1,a,i,0,a,0,0)}for(let t=0;t<e;t+=1){let e=0+t*2;n.push(e,e+1,e+3,e,e+3,e+2)}let r=t.length/8;for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,1,a,-i,0,-a,1,0,i,-1,a,-i,0,-a,1,0)}for(let t=0;t<e;t+=1){let e=r+t*2;n.push(e,e+3,e+1,e,e+2,e+3)}let i=t.length/8;for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,1,a,0,1,0,0,0,i,1,a,0,1,0,1,0)}for(let t=0;t<e;t+=1){let e=i+t*2;n.push(e,e+2,e+3,e,e+3,e+1)}let a=t.length/8;for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,-1,a,0,-1,0,0,0,i,-1,a,0,-1,0,1,0)}for(let t=0;t<e;t+=1){let e=a+t*2;n.push(e,e+3,e+2,e,e+1,e+3)}let o=cr(n);return{vertices:new Float32Array(t),indices:o.indices,drawCount:o.drawCount}}function pr(e=24){let t=[],n=[];t.push(0,-1,0,0,-1,0,0,0);for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2;t.push(Math.sin(r),-1,Math.cos(r),0,-1,0,0,0)}for(let t=0;t<e;t+=1)n.push(0,(t+1)%e+1,t+1);let r=t.length/8,i=1/Math.sqrt(5),a=2/Math.sqrt(5);for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,o=Math.sin(r),s=Math.cos(r);t.push(0,1,0,o*a,i,s*a,0,0,o,-1,s,o*a,i,s*a,0,0)}for(let t=0;t<e;t+=1){let e=r+t*2;n.push(e,e+1,e+3)}let o=cr(n);return{vertices:new Float32Array(t),indices:o.indices,drawCount:o.drawCount}}function mr(e=28,t=16){let n=[],r=[];for(let r=0;r<=e;r+=1){let i=r/e*Math.PI*2,a=Math.cos(i),o=Math.sin(i);for(let e=0;e<=t;e+=1){let r=e/t*Math.PI*2,i=Math.cos(r),s=Math.sin(r);n.push(a,0,o,i*a,s,i*o,0,0)}}let i=t+1;for(let n=0;n<e;n+=1)for(let e=0;e<t;e+=1){let t=n*i+e,a=t+1,o=t+i,s=o+1;r.push(t,o,a,a,o,s)}let a=cr(r);return{vertices:new Float32Array(n),indices:a.indices,drawCount:a.drawCount}}function hr(e=12){let t=Wt(e,1),n=t.length,r=[],i=[];r.push(0,1,0,0,1,0,0,0);for(let e=0;e<n;e+=1)r.push(t[e][0],1,t[e][1],0,1,0,0,0);for(let e=0;e<n;e+=1)i.push(0,e+1,(e+1)%n+1);let a=r.length/8;r.push(0,-1,0,0,-1,0,0,0);for(let e=0;e<n;e+=1)r.push(t[e][0],-1,t[e][1],0,-1,0,0,0);for(let e=0;e<n;e+=1)i.push(a,a+(e+1)%n+1,a+e+1);for(let e=0;e<n;e+=1){let a=t[e][0],o=t[e][1],s=t[(e+1)%n][0],c=t[(e+1)%n][1],l=s-a,[u,d,f]=nr([-(c-o),0,l]),p=r.length/8;r.push(a,1,o,u,d,f,0,0),r.push(a,-1,o,u,d,f,0,0),r.push(s,-1,c,u,d,f,0,0),r.push(s,1,c,u,d,f,0,0),i.push(p,p+1,p+2,p,p+2,p+3)}let o=cr(i);return{vertices:new Float32Array(r),indices:o.indices,drawCount:o.drawCount}}function gr(){return lr()}function _r(){let e=[],t=[],n=(t,n,r,i,a,o,s,c)=>{let l=e.length/8;return e.push(t,n,r,i,a,o,s,c),l},r=(r,i,a,o)=>{let s=.015,c=.315,l=.46,u=.044,d=(e,t,n,r)=>[i[0]*e+(a[0]*n+o[0]*r)*t,i[1]*e+(a[1]*n+o[1]*r)*t,i[2]*e+(a[2]*n+o[2]*r)*t],f=e.length/8;for(let e=0;e<=12;e+=1){let t=e/12*Math.PI*2,i=Math.cos(t),c=Math.sin(t),l=[a[0]*i+o[0]*c,a[1]*i+o[1]*c,a[2]*i+o[2]*c],u=d(.028,s,i,c),f=d(.33,s,i,c);n(u[0],u[1],u[2],l[0],l[1],l[2],r,0),n(f[0],f[1],f[2],l[0],l[1],l[2],r,0)}for(let e=0;e<12;e+=1){let n=f+e*2;t.push(n,n+2,n+3,n,n+3,n+1)}let p=l-c,m=1/Math.hypot(p,u),h=[i[0]*l,i[1]*l,i[2]*l];for(let e=0;e<12;e+=1){let s=e/12*Math.PI*2,l=(e+1)/12*Math.PI*2,f=.5*(s+l),g=Math.cos(s),_=Math.sin(s),v=Math.cos(l),y=Math.sin(l),b=Math.cos(f),x=Math.sin(f),S=d(c,u,g,_),C=d(c,u,v,y),w=[((a[0]*g+o[0]*_)*p+i[0]*u)*m,((a[1]*g+o[1]*_)*p+i[1]*u)*m,((a[2]*g+o[2]*_)*p+i[2]*u)*m],T=[((a[0]*v+o[0]*y)*p+i[0]*u)*m,((a[1]*v+o[1]*y)*p+i[1]*u)*m,((a[2]*v+o[2]*y)*p+i[2]*u)*m],E=[((a[0]*b+o[0]*x)*p+i[0]*u)*m,((a[1]*b+o[1]*x)*p+i[1]*u)*m,((a[2]*b+o[2]*x)*p+i[2]*u)*m],D=n(S[0],S[1],S[2],w[0],w[1],w[2],r,1),O=n(C[0],C[1],C[2],T[0],T[1],T[2],r,1),k=n(h[0],h[1],h[2],E[0],E[1],E[2],r,1);t.push(D,O,k)}let g=n(i[0]*c,i[1]*c,i[2]*c,-i[0],-i[1],-i[2],r,1),_=e.length/8;for(let e=0;e<12;e+=1){let t=e/12*Math.PI*2,a=d(c,u,Math.cos(t),Math.sin(t));n(a[0],a[1],a[2],-i[0],-i[1],-i[2],r,1)}for(let e=0;e<12;e+=1)t.push(g,_+(e+1)%12,_+e)};r(0,[1,0,0],[0,1,0],[0,0,1]),r(1,[0,1,0],[0,0,1],[1,0,0]),r(2,[0,0,1],[1,0,0],[0,1,0]);let i=.03,a=lr(),o=e.length/8;for(let t=0;t<a.vertices.length;t+=8)e.push(a.vertices[t]*i,a.vertices[t+1]*i,a.vertices[t+2]*i,a.vertices[t+3],a.vertices[t+4],a.vertices[t+5],3,0);for(let e=0;e<a.drawCount;e+=1)t.push(o+a.indices[e]);let s=cr(t);return{vertices:new Float32Array(e),indices:s.indices,drawCount:s.drawCount}}function vr(){let e=[],t=[],n=n=>{let r=.013,i=e.length/8;for(let t=0;t<=24;t+=1){let i=t/24*Math.PI*2,a=Math.cos(i),o=Math.sin(i);for(let t=0;t<=8;t+=1){let i=t/8*Math.PI*2,s=Math.cos(i),c=Math.sin(i),l=.23+r*s,u=l*a,d=r*c,f=l*o,p=s*a,m=c,h=s*o;n?e.push(u,d,f,p,m,h,0,0):e.push(u,f,d,p,h,m,0,0)}}for(let e=0;e<24;e+=1)for(let n=0;n<8;n+=1){let r=i+e*9+n,a=r+9;t.push(r,a,a+1,r,a+1,r+1)}};n(!0),n(!1);let r=dr(12,8),i=e.length/8,a=.052;for(let t=0;t<r.vertices.length;t+=8)e.push(r.vertices[t]*a,r.vertices[t+1]*a,r.vertices[t+2]*a,r.vertices[t+3],r.vertices[t+4],r.vertices[t+5],1,0);for(let e=0;e<r.drawCount;e+=1)t.push(i+r.indices[e]);let o=cr(t);return{vertices:new Float32Array(e),indices:o.indices,drawCount:o.drawCount}}var yr=`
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
`,br=`
${yr}
${Te}
${A}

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
`,xr=`
${yr}
${A}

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
`,Sr=`
${yr}
${A}
${_e}
${B}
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
`,Cr=`
${yr}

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
`;function wr(e,t){let n=t.getContext(`webgpu`),{format:r}=N(n,e,{preferCopySrc:!1}),i=t=>{let n=e.createBuffer({size:t.vertices.byteLength,usage:R.VERTEX|R.COPY_DST}),r=e.createBuffer({size:t.indices.byteLength,usage:R.INDEX|R.COPY_DST});return e.queue.writeBuffer(n,0,t.vertices),e.queue.writeBuffer(r,0,t.indices),{vb:n,ib:r,drawCount:t.drawCount}},a=[i(lr()),i(ur()),i(dr()),i(fr()),i(pr()),i(mr()),i(hr(12)),i(gr())],o=new Map([[12,a[6]]]),s=i(_r()),c=i(vr());function l(e){let t=Math.max(6,Math.min(24,Math.round(Number(e)||12))),n=o.get(t);return n||(n=i(hr(t)),o.set(t,n)),n}let u=e.createShaderModule({label:`ulg-ws-pbr-solid`,code:br}),d=e.createShaderModule({label:`ulg-ws-bg-floor`,code:xr}),f=e.createShaderModule({label:`ulg-ws-vol`,code:Sr}),p=e.createShaderModule({label:`ulg-ws-gizmo`,code:Cr}),m=e.createShaderModule({label:`ulg-ws-mpm-solid`,code:ue}),h=e.createShaderModule({label:`ulg-ws-melt-iso`,code:pe}),g=e.createBindGroupLayout({label:`ulg-ws-solid-bgl`,entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),_=e.createPipelineLayout({bindGroupLayouts:[g]}),v={module:u,entryPoint:`vs_solid`,buffers:[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`},{shaderLocation:2,offset:24,format:`float32x2`}]}]},y=e.createRenderPipeline({layout:`auto`,vertex:{module:d,entryPoint:`vs_bg`},fragment:{module:d,entryPoint:`fs_bg`,targets:[{format:r}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`always`}}),b=e.createRenderPipeline({layout:`auto`,vertex:{module:d,entryPoint:`vs_floor`},fragment:{module:d,entryPoint:`fs_floor`,targets:[{format:r}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),x=e.createRenderPipeline({layout:_,vertex:v,fragment:{module:u,entryPoint:`fs_solid`,targets:[{format:r}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),S=e.createRenderPipeline({layout:_,vertex:v,fragment:{module:u,entryPoint:`fs_solid`,targets:[{format:r,blend:{color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less`}}),C=e.createRenderPipeline({layout:`auto`,vertex:{module:f,entryPoint:`vs_vol`},fragment:{module:f,entryPoint:`fs_vol`,targets:[{format:r,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`}}),w=[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`},{shaderLocation:2,offset:24,format:`float32x2`}]}],T=e.createRenderPipeline({layout:`auto`,vertex:{module:p,entryPoint:`vs_gizmo`,buffers:w},fragment:{module:p,entryPoint:`fs_gizmo`,targets:[{format:r}]},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`always`}}),E=e.createRenderPipeline({layout:`auto`,vertex:{module:p,entryPoint:`vs_reticle`,buffers:w},fragment:{module:p,entryPoint:`fs_reticle`,targets:[{format:r,blend:{color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`always`}}),D=e.createRenderPipeline({layout:`auto`,vertex:{module:m,entryPoint:`vs_mpm_solid`,buffers:[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`}]}]},fragment:{module:m,entryPoint:`fs_mpm_solid`,targets:[{format:r}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),O=e.createRenderPipeline({layout:`auto`,vertex:{module:h,entryPoint:`vs_melt_iso`},fragment:{module:h,entryPoint:`fs_melt_iso`,targets:[{format:r}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),k=e.createBuffer({size:256,usage:R.UNIFORM|R.COPY_DST}),A=e.createBuffer({size:224,usage:R.UNIFORM|R.COPY_DST}),j=e.createBuffer({size:64,usage:R.UNIFORM|R.COPY_DST}),M=e.createBuffer({size:384*4,usage:R.STORAGE|R.COPY_DST}),P=new Uint32Array(384),F=e.createBuffer({size:12288,usage:R.STORAGE|R.COPY_DST}),I=e.createBuffer({size:384*96,usage:R.STORAGE|R.COPY_DST}),L=e.createBuffer({size:10240,usage:R.STORAGE|R.COPY_DST}),z=e.createBindGroup({layout:y.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:k}}]}),B=e.createBindGroup({layout:b.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:k}}]}),ee=e.createBindGroup({layout:T.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:k}}]}),te=e.createBindGroup({layout:E.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:k}}]}),V=null,ne=0,re=0,ie=!1,ae=null,oe=null,se=null,ce=null,le=null,de=null,fe=null;function me(t,n){if(V&&ne===t&&re===n)return V;try{V?.destroy()}catch{}return ne=Math.max(1,t),re=Math.max(1,n),V=e.createTexture({size:[ne,re],format:`depth24plus`,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),ce=null,se=null,V}function he({camera:r,compiled:i=null,session:o=null,selectedSubIdx:u=-1,gizmoPos:d=null,gizmoHoverAxis:f=-1,toolIndicator:p=null,overlayMode:m=0,lightTheme:h=!1}){if(ie)return;let _=Math.max(1,t.width||800),v=Math.max(1,t.height||600),w=me(_,v),{eye:N,vp:R,invVp:V}=or(r,_/v),ne=o?.compiled||i,re=o?o.bodiesBuf:F,ue=o?o.subsBuf:I,pe=o?o.matBuf:L;if(!o&&i){let t=Math.min(i.bodiesPacked.byteLength,12288),n=Math.min(i.subsPacked.byteLength,384*96),r=Math.min(i.materialBank.packed.byteLength,10240);t>0&&e.queue.writeBuffer(F,0,i.bodiesPacked.buffer,i.bodiesPacked.byteOffset,t),n>0&&e.queue.writeBuffer(I,0,i.subsPacked.buffer,i.subsPacked.byteOffset,n),r>0&&e.queue.writeBuffer(L,0,i.materialBank.packed.buffer,i.materialBank.packed.byteOffset,r)}let he=new Map,ge=new Map,_e=Math.min(384,ne?.subCount||0),ve=ne?.materialBank?.materials||[];for(let e=0;e<_e;e+=1){let t=ne.subPrims[e],n=Math.max(0,Math.min(a.length-1,t.shapeId)),r=n===6?`g:${Math.max(6,Math.min(24,Math.round(t.teeth||12)))}`:`s:${n}`,i=(ve[t.matIdx]?.transmission||0)>.05?ge:he,o=i.get(r);o||(o={sid:n,teeth:t.teeth||12,indices:[]},i.set(r,o)),o.indices.push(e)}let ye=0,be=[];for(let e of he.values()){let t=ye;for(let t of e.indices)P[ye++]=t;let n=e.sid===6?l(e.teeth):a[e.sid];be.push({mesh:n,first:t,count:e.indices.length})}let xe=[];for(let e of ge.values()){let t=ye;for(let t of e.indices)P[ye++]=t;let n=e.sid===6?l(e.teeth):a[e.sid];xe.push({mesh:n,first:t,count:e.indices.length})}ye>0&&e.queue.writeBuffer(M,0,P.buffer,0,ye*4);let H=new ArrayBuffer(256),U=new Float32Array(H),Se=new Uint32Array(H);U.set(R,0),U.set(V,16),U[32]=N[0],U[33]=N[1],U[34]=N[2],U[35]=o?.simTimeS||0,U[36]=.58,U[37]=.78,U[38]=.42,U[39]=+!!h;let Ce=o?.world?.grid||{nx:24,ny:18,nz:24,cellCount:10368,domainMinM:[-1.5,0,-1.5],domainMaxM:[2.5,2,1.5]};Se[40]=Ce.nx>>>0,Se[41]=Ce.ny>>>0,Se[42]=Ce.nz>>>0,Se[43]=Ce.cellCount>>>0,U[44]=Ce.domainMinM[0],U[45]=Ce.domainMinM[1],U[46]=Ce.domainMinM[2],U[47]=o?m:4,U[48]=Ce.domainMaxM[0],U[49]=Ce.domainMaxM[1],U[50]=Ce.domainMaxM[2],U[51]=u,U[52]=d?d[0]:0,U[53]=d?d[1]:0,U[54]=d?d[2]:0,U[55]=+!!d,U[56]=r.target[0]||0,U[57]=r.target[1]||0,U[58]=r.target[2]||0,U[59]=Number.isInteger(f)?f:-1;let we=!!(o&&p&&p.code>0&&Array.isArray(p.pos));U[60]=we?p.pos[0]:0,U[61]=we?p.pos[1]:0,U[62]=we?p.pos[2]:0,U[63]=we?p.code:0,e.queue.writeBuffer(k,0,H),(!oe||ae?.b!==re||ae?.s!==ue||ae?.m!==pe)&&(ae={b:re,s:ue,m:pe},oe=e.createBindGroup({layout:g,entries:[{binding:0,resource:{buffer:k}},{binding:1,resource:{buffer:re}},{binding:2,resource:{buffer:ue}},{binding:3,resource:{buffer:pe}},{binding:4,resource:{buffer:M}}]}));let Te=n.getCurrentTexture().createView(),W=w.createView(),Ee=e.createCommandEncoder({label:`ulg-ws-render`}),De=Ee.beginRenderPass({colorAttachments:[{view:Te,loadOp:`clear`,storeOp:`store`,clearValue:h?{r:.92,g:.91,b:.88,a:1}:{r:.04,g:.05,b:.07,a:1}}],depthStencilAttachment:{view:W,depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});if(De.setPipeline(y),De.setBindGroup(0,z),De.draw(3),De.setPipeline(b),De.setBindGroup(0,B),De.draw(6),be.length>0){De.setPipeline(x),De.setBindGroup(0,oe);for(let e of be)De.setVertexBuffer(0,e.mesh.vb),De.setIndexBuffer(e.mesh.ib,`uint16`),De.drawIndexed(e.mesh.drawCount,e.count,0,0,e.first)}let Oe=o?.world;if(Oe?.hasMpm&&Oe.mpmCapacity>0){let t=new Float32Array(56);t.set(R,0),t.set(V,16),t[32]=N[0],t[33]=N[1],t[34]=N[2],t[35]=0,t[36]=0,t[37]=0,t[38]=0,t[39]=1;let n=h?[.34,.44,.58]:[.16,.24,.36],r=h?[.46,.48,.48]:[.08,.11,.16],i=h?[.16,.16,.15]:[.04,.05,.06];t[40]=n[0],t[41]=n[1],t[42]=n[2],t[43]=0,t[44]=r[0],t[45]=r[1],t[46]=r[2],t[47]=0,t[48]=i[0],t[49]=i[1],t[50]=i[2],t[51]=0,e.queue.writeBuffer(A,0,t);let o=Oe.mpmMeltGrid,s=new ArrayBuffer(64),c=new Uint32Array(s,0,4),l=new Float32Array(s,16,12);c[0]=o.nx,c[1]=o.ny,c[2]=o.nz,c[3]=o.voxelCount,l[0]=o.domainMinM[0],l[1]=o.domainMinM[1],l[2]=o.domainMinM[2],l[3]=.38,l[4]=o.domainMaxM[0],l[5]=o.domainMaxM[1],l[6]=o.domainMaxM[2],l[7]=0,l[8]=o.dx,l[9]=o.dy,l[10]=o.dz,l[11]=0,e.queue.writeBuffer(j,0,s),le!==Oe&&(le=Oe,de=e.createBindGroup({layout:D.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:A}},{binding:1,resource:{buffer:Oe.materialBuf}},{binding:2,resource:{buffer:Oe.mpmParticlesBuf}},{binding:3,resource:{buffer:Oe.mpmMetaBuf}},{binding:4,resource:{buffer:Oe.mpmGeomBuf}}]}),fe=e.createBindGroup({layout:O.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:A}},{binding:1,resource:{buffer:j}},{binding:2,resource:{buffer:Oe.materialBuf}},{binding:3,resource:{buffer:Oe.mpmMeltFieldBuf}}]})),De.setPipeline(D),De.setBindGroup(0,de),De.setVertexBuffer(0,a[0].vb),De.setIndexBuffer(a[0].ib,`uint16`),De.drawIndexed(a[0].drawCount,Oe.mpmCapacity,0,0,0),De.setPipeline(O),De.setBindGroup(0,fe),De.draw(3)}if(De.end(),o&&m<4){(!ce||se?.f!==o.fluidBuf||se?.e!==o.emBuf||se?.n!==o.neutronBuf||se?.d!==w)&&(se={f:o.fluidBuf,e:o.emBuf,n:o.neutronBuf,d:w},ce=e.createBindGroup({layout:C.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:k}},{binding:1,resource:{buffer:o.fluidBuf}},{binding:2,resource:{buffer:o.emBuf}},{binding:3,resource:{buffer:o.neutronBuf}},{binding:4,resource:W}]}));let t=Ee.beginRenderPass({colorAttachments:[{view:Te,loadOp:`load`,storeOp:`store`}]});t.setPipeline(C),t.setBindGroup(0,ce),t.draw(3),t.end()}if(xe.length>0||!o&&d||we){let e=Ee.beginRenderPass({colorAttachments:[{view:Te,loadOp:`load`,storeOp:`store`}],depthStencilAttachment:{view:W,depthLoadOp:`load`,depthStoreOp:`store`}});if(xe.length>0){e.setPipeline(S),e.setBindGroup(0,oe);for(let t of xe)e.setVertexBuffer(0,t.mesh.vb),e.setIndexBuffer(t.mesh.ib,`uint16`),e.drawIndexed(t.mesh.drawCount,t.count,0,0,t.first)}!o&&d&&(e.setPipeline(T),e.setBindGroup(0,ee),e.setVertexBuffer(0,s.vb),e.setIndexBuffer(s.ib,`uint16`),e.drawIndexed(s.drawCount)),we&&(e.setPipeline(E),e.setBindGroup(0,te),e.setVertexBuffer(0,c.vb),e.setIndexBuffer(c.ib,`uint16`),e.drawIndexed(c.drawCount)),e.end()}e.queue.submit([Ee.finish()])}function ge(){if(ie)return;ie=!0,oe=null,ae=null,ce=null,se=null,le=null,de=null,fe=null;try{V?.destroy()}catch{}V=null;let e=new Set;for(let t of[...a,...o.values(),s,c])if(!e.has(t)){e.add(t);try{t.vb.destroy()}catch{}try{t.ib.destroy()}catch{}}o.clear();for(let e of[M,k,A,j,F,I,L])try{e.destroy()}catch{}}return{schema:tr,render:he,dispose:ge}}function Tr(e,t,n=.08){if(!t)return null;let r=[{axis:0,dir:[1,0,0]},{axis:1,dir:[0,1,0]},{axis:2,dir:[0,0,1]}],i=null,a=n;for(let n of r){let r=[e.origin[0]-t[0],e.origin[1]-t[1],e.origin[2]-t[2]],o=ir(e.dir,n.dir),s=ir(e.dir,r),c=ir(n.dir,r),l=1-o*o;if(l<1e-6)continue;let u=Math.max(0,(o*c-s)/l),d=Math.max(.05,Math.min(.44,(c-o*s)/l)),f=[e.origin[0]+e.dir[0]*u,e.origin[1]+e.dir[1]*u,e.origin[2]+e.dir[2]*u],p=[t[0]+n.dir[0]*d,t[1]+n.dir[1]*d,t[2]+n.dir[2]*d],m=Math.hypot(f[0]-p[0],f[1]-p[1],f[2]-p[2]);m<a&&(a=m,i=n.axis)}return i}function Er(e,t,n){let r=n===0?[1,0,0]:n===1?[0,1,0]:[0,0,1],i=[e.origin[0]-t[0],e.origin[1]-t[1],e.origin[2]-t[2]],a=ir(e.dir,r),o=ir(e.dir,i),s=ir(r,i),c=1-a*a;return Math.abs(c)<1e-6?0:(s-a*o)/c}function Dr(e,t,n,r){let i=.5*(n[0]+n[2]),a=i*Math.max(.15,Math.min(.92,r||.65)),o=n[1],s=1/0,c=n=>{let r=t[0]*t[0]+t[2]*t[2];if(r<1e-10)return;let i=2*(e[0]*t[0]+e[2]*t[2]),a=e[0]*e[0]+e[2]*e[2]-n*n,c=i*i-4*r*a;if(c<0)return;let l=Math.sqrt(c);for(let n of[(-i-l)/(2*r),(-i+l)/(2*r)])if(n>.01&&n<s){let r=e[1]+t[1]*n;Math.abs(r)<=o&&(s=n)}};if(c(i),c(a),Math.abs(t[1])>1e-6)for(let n of[-o,o]){let r=(n-e[1])/t[1];if(r>.01&&r<s){let n=e[0]+t[0]*r,o=e[2]+t[2]*r,c=Math.hypot(n,o);c>=a&&c<=i&&(s=r)}}return s}function Or(e,t=[]){let n=-1,r=1/0;for(let i=0;i<t.length;i+=1){let a=t[i],o=Je(a.rotDeg),s=[-o[0],-o[1],-o[2],o[3]],c=Qe(s,[e.origin[0]-a.pos[0],e.origin[1]-a.pos[1],e.origin[2]-a.pos[2]]),l=Qe(s,e.dir),u=a.scale;if(a.shape===`Tube`){let e=Dr(c,l,u,a.innerRadiusRatio);e<r&&(r=e,n=i);continue}if(a.shape===`Blade`){let e=Math.cos(-.45),t=Math.sin(-.45);c=[c[0]*e-c[2]*t,c[1],c[0]*t+c[2]*e],l=[l[0]*e-l[2]*t,l[1],l[0]*t+l[2]*e]}let d=a.shape===`Sphere`?(()=>{let e=Math.max(.015,(u[0]+u[1]+u[2])/3);return[e,e,e]})():a.shape===`Torus`?(()=>{let e=.5*(u[0]+u[2]),t=Math.max(.02,e*.72),n=Math.max(.012,Math.min(u[1],e*.28));return[t+n,n,t+n]})():a.shape===`Cylinder`||a.shape===`Cone`||a.shape===`Gear`?[.5*(u[0]+u[2]),u[1],.5*(u[0]+u[2])]:u,f=.01,p=1e6;for(let e=0;e<3;e+=1)if(Math.abs(l[e])<1e-6){if(Math.abs(c[e])>d[e]){f=1/0;break}}else{let t=(-d[e]-c[e])/l[e],n=(d[e]-c[e])/l[e];if(t>n){let e=t;t=n,n=e}f=Math.max(f,t),p=Math.min(p,n)}f<=p&&f<r&&(r=f,n=i)}return n}var kr=Object.freeze({id:`paper-light`,label:`Paper Light`,background:[236,234,227],surface:[244,242,236],surfaceStrong:[255,254,250],border:[148,160,152],text:[21,34,30],muted:[75,97,90],accent:[12,122,87],onAccent:[255,255,255],isLight:!0,success:[22,128,72],warning:[180,83,9],danger:[185,28,28]}),Ar=Object.freeze({id:`section9`,label:`Section 9`,background:[7,13,20],surface:[10,17,28],surfaceStrong:[16,26,42],border:[54,118,102],text:[230,244,240],muted:[143,178,170],accent:[86,240,184],onAccent:[4,16,13],isLight:!1,success:[75,232,154],warning:[245,158,11],danger:[248,113,113]});function jr(e,t={},n=null){let r=document.createElement(e);for(let[e,n]of Object.entries(t))e===`className`?r.className=n:n!=null&&r.setAttribute(e,String(n));return n!=null&&(r.textContent=String(n)),r}function Mr(e,t=2){return Number.isFinite(e)?Number(e).toFixed(t):`0`}function Nr(e,t){let n=Math.abs(e||0);return n>=1e9?`${(e/1e9).toFixed(2)} G${t}`:n>=1e6?`${(e/1e6).toFixed(2)} M${t}`:n>=1e3?`${(e/1e3).toFixed(2)} k${t}`:`${(e||0).toFixed(n<10?2:1)} ${t}`}function Pr(e){return ht(e).groups.length}async function Fr(){let e=t({labId:`workshop`});yn();let r=document.getElementById(`ws-canvas`);if(!r)throw Error(`Missing #ws-canvas`);function i(){let e=r.getBoundingClientRect(),t=Math.min(2,window.devicePixelRatio||1),n=Math.max(1,Math.round(e.width*t)),i=Math.max(1,Math.round(e.height*t));(r.width!==n||r.height!==i)&&(r.width=n,r.height=i)}i();let o=new AbortController,s=o.signal,{device:c}=await M({label:`ulg-workshop`});c.addEventListener(`uncapturederror`,e=>{console.error(`[ulg-workshop-gpu-error]`,e?.error?.message||e)},{signal:s});let l=wr(c,r),u=_t(),d=e=>document.getElementById(e),f=d(`btn-mode-build`),p=d(`btn-mode-sim`),m=d(`btn-sim-play`),h=d(`btn-sim-step`),g=d(`btn-sim-reset`),_=d(`btn-theme-toggle`),v=d(`btn-mobile-parts`),y=d(`btn-mobile-insp`),b=d(`btn-close-left`),x=d(`btn-close-right`),S=d(`mobile-backdrop`),C=d(`panel-left`),w=d(`panel-right`),T=d(`sel-preset`),E=d(`btn-load-preset`),D=d(`btn-empty-canvas`),O=d(`preset-desc`),k=d(`chk-grid-snap`),A=d(`btn-snap-concentric`),N=d(`btn-snap-flush`),P=d(`parts-list`),F=d(`parts-count-badge`),I=d(`btn-weld-selected`),L=d(`btn-unweld-selected`),R=d(`btn-dup-part`),z=d(`btn-del-part`),B=d(`inp-tpl-name`),ee=d(`btn-save-tpl`),te=d(`btn-distill-eshkol`),V=d(`eshkol-status`),ne=d(`tpl-list`),re=d(`btn-export-json`),ie=d(`btn-import-json`),ae=d(`json-io-box`),oe=d(`txt-json-io`),se=d(`btn-apply-import`),ce=d(`btn-close-json`),le=d(`no-sel-msg`),ue=d(`part-form`),de=d(`inp-part-name`),fe=d(`sel-part-shape`),pe=d(`sel-part-mat`),me=d(`mat-physics-readout`),he=d(`chk-part-static`),ge=d(`inp-part-weld`),_e=d(`inp-px`),ve=d(`inp-py`),ye=d(`inp-pz`),be=d(`inp-sx`),xe=d(`inp-sy`),H=d(`inp-sz`),U=d(`inp-rx`),Se=d(`inp-ry`),Ce=d(`inp-rz`),Te=d(`inp-inner`),W=d(`inp-teeth`),Ee=d(`inp-temp`),De=d(`inp-wz`),Oe=d(`inp-mx`),ke=d(`inp-my`),Ae=d(`inp-mz`),je=d(`inp-coil`),Me=d(`sel-cavity`),Ne=d(`row-shape-extras`),Pe=d(`field-inner`),Le=d(`field-teeth`),Re=d(`row-em-mag`),ze=d(`row-em-coil-cavity`),Be=d(`field-coil`),Ve=d(`field-cavity`),He=d(`sel-env`),Ue=d(`sel-overlay`),We=d(`hud-mode`),Ke=d(`hud-bodies`),K=d(`hud-physics`),q=d(`hud-fps`),Je=d(`toast-msg`),Ye=d(`tel-ke`),Xe=d(`tel-vel`),Ze=d(`tel-temp`),Qe=d(`tel-contacts`),$e=d(`tel-em`),et=d(`tel-tau`),tt=d(`tel-fvm`),nt=d(`tel-nuc`);T.replaceChildren();for(let e of u)T.appendChild(jr(`option`,{value:e.id},e.name));fe.replaceChildren();for(let e of Ge)fe.appendChild(jr(`option`,{value:e},e));pe.replaceChildren();let rt=jr(`optgroup`,{label:`Curated Engineering & Physics Materials`}),it=new Set;for(let e of we)it.add(e.key),rt.appendChild(jr(`option`,{value:e.key},e.label));pe.appendChild(rt);let st=jr(`optgroup`,{label:`All Gate 1 Elements (Z = 1..118)`});for(let e=1;e<=118;e+=1){let t=a(e);!t||it.has(t)||st.appendChild(jr(`option`,{value:t},`Z=${e} · ${t}`))}pe.appendChild(st),He.replaceChildren();for(let e of Object.values(qe))He.appendChild(jr(`option`,{value:e.id},e.label));let ct=new URLSearchParams(window.location.search),lt=ct.get(`preset`)||`electric-motor-cart`,ut=ct.get(`empty`)===`1`,J=`build`,dt=!0,ft=!1,pt=0,mt=!1,vt=Promise.resolve(),Tt=!1,Et=!1;function Dt(e){pt+=1,ft=!0;let t=vt.catch(()=>{}).then(async()=>Et||Tt?null:e());return vt=t.catch(()=>{}).finally(()=>{pt=Math.max(0,pt-1),ft=pt>0}),t}let Ot=`orbit`,kt=0,At=1,jt=1,Mt=!1,Y=null,Nt=-1,X=ot(ut?{id:`empty-workbench`,name:`Empty Workbench`,description:`Build from pure material primitives.`,environment:`earth_lab`,parts:[]}:u.find(e=>e.id===lt)||u[0]),Pt=gt(X),Z=null,Q=X.parts.length>0?0:-1,Ft=-1,It=new Set(Q>=0?[Q]:[]),Lt=yt(),Rt=null,zt=performance.now(),Bt=60,Vt=0,Ht={yaw:.62,pitch:.42,distance:2.65,target:[0,.55,0]};function Ut(){let e=document.documentElement,t=e.getAttribute(`data-ulg-theme`);return t===`paper-light`||t===`paper`||e.getAttribute(`data-ulg-theme-mode`)===`light`}function Wt(){let e=Ut();_.setAttribute(`aria-pressed`,e?`true`:`false`);let t=document.querySelector(`meta[name="theme-color"]`);t&&t.setAttribute(`content`,e?`#eceae3`:`#070d14`)}let Gt=new MutationObserver(()=>Wt());Gt.observe(document.documentElement,{attributes:!0,attributeFilter:[`data-ulg-theme`,`data-ulg-theme-mode`]}),Wt();let Kt=null;c.lost.then(e=>{Et||(Tt=!0,Kt?.abort(),Kt=null,pn(!1),mn(),J===`simulate`&&gn(`build`),q.textContent=`GPU LOST`,$(`WebGPU device lost (${e?.reason||`unknown`}). Reload to recover.`,6e3))}).catch(()=>{});function $(e,t=2400){Je.textContent=String(e),Je.classList.remove(`hidden`),Rt&&clearTimeout(Rt),Rt=setTimeout(()=>{Je.classList.add(`hidden`)},t)}let qt=null;function Jt({restoreFocus:e=!0}={}){if(!ae||ae.classList.contains(`hidden`))return;let t=ae.contains(document.activeElement);ae.classList.add(`hidden`),e&&t&&qt&&typeof qt.focus==`function`&&qt.focus()}function Yt({restoreFocus:e=!0}={}){let t=C.classList.contains(`mobile-open`),n=w.classList.contains(`mobile-open`),r=document.activeElement,i=C.contains(r),a=w.contains(r),o=!r||r===document.body||r===document.documentElement;C.classList.remove(`mobile-open`),w.classList.remove(`mobile-open`),S?.classList.add(`hidden`),v.setAttribute(`aria-expanded`,`false`),y.setAttribute(`aria-expanded`,`false`),e&&window.innerWidth<=980&&(t||n)&&(i||a||o)&&((i||t)&&!a?v.focus?.():(a||n)&&y.focus?.())}function Xt(){let e=C.classList.contains(`mobile-open`),t=w.classList.contains(`mobile-open`);S?.classList.toggle(`hidden`,!e&&!t),v.setAttribute(`aria-expanded`,e?`true`:`false`),y.setAttribute(`aria-expanded`,t?`true`:`false`)}function Zt(){if(Y){r.style.cursor=Y.kind===`interact`?`crosshair`:`grabbing`;return}J===`simulate`&&Ot!==`orbit`?r.style.cursor=`crosshair`:J===`build`&&Nt>=0?r.style.cursor=`pointer`:r.style.cursor=`grab`}function Qt(){if(Y&&Y.pointerId!==void 0)try{r.hasPointerCapture?.(Y.pointerId)&&r.releasePointerCapture(Y.pointerId)}catch{}Y=null,Z&&Z.setInteraction(null),Zt()}function $t(){if(!X.parts.length){Ht.target=[0,.35,0],Ht.distance=2.4;return}let e=1/0,t=-1/0,n=1/0,r=-1/0,i=1/0,a=-1/0;for(let o of X.parts)e=Math.min(e,o.pos[0]-o.scale[0]),t=Math.max(t,o.pos[0]+o.scale[0]),n=Math.min(n,o.pos[1]-o.scale[1]),r=Math.max(r,o.pos[1]+o.scale[1]),i=Math.min(i,o.pos[2]-o.scale[2]),a=Math.max(a,o.pos[2]+o.scale[2]);Ht.target=[.5*(e+t),Math.max(.25,.5*(n+r)),.5*(i+a)];let o=Math.max(.9,Math.hypot(t-e,r-n,a-i));Ht.distance=Math.max(1.6,Math.min(6.5,o*1.48))}function en(){Pt=gt(X);let e=Pt.disconnectedWeldSplits?.length||0;Ke.textContent=e>0?`BODIES: ${Pt.bodyCount} · PRIMS: ${Pt.subCount} · ${e} UNTOUCHED SPLIT`:`BODIES: ${Pt.bodyCount} · PRIMS: ${Pt.subCount}`;let t=[`PPF`];if(Pt.activePhysics.em&&t.push(`EM/MHD`),Pt.activePhysics.neutronics&&t.push(`NUC-2G`),Pt.activePhysics.fluid&&t.push(`FVM-FSI`),Pt.activePhysics.plasma&&t.push(`BOSCH-HALE`),K.textContent=`LAWS: ${t.join(` + `)}`,O.textContent=X.description||`Pure material primitives — zero role tags, zero abstract joints.`,X.eshkolClosure){let e=X.eshkolClosure,t=(e.maxRelError*100).toFixed(2);V.textContent=e.certifiedWithinTolerance===!0?`Eshkol Tier-1: ${e.observable}(${e.axisName} ∈ [${Mr(e.validityBox[0],0)}, ${Mr(e.validityBox[1],0)}]) deg ${e.degree}, err ${t}% (sciVal=false)`:`WARN: UNCERTIFIED Eshkol fit — ${e.observable} err ${t}% > 25% (fail-closed to GPU PDEs, sciVal=false)`}else V.textContent=`No distilled Tier-1 closure attached yet (runs full GPU PDEs).`;J===`build`&&dn()}function tn({restartIfSim:e=!1,refreshList:t=!1,refreshInspector:n=!0}={}){X.eshkolClosure=null,At+=1,en(),t&&an(),n&&sn(),e&&J===`simulate`&&hn()}function nn(e,{multi:t=!1}={}){e<0||e>=X.parts.length||(ln(),t?It.has(e)?(It.delete(e),Q===e&&(Q=It.size>0?[...It][0]:-1)):(It.add(e),Q<0&&(Q=e)):(Ft=Q,Q=e,It.clear(),It.add(e)),an(),sn())}function rn(e,t,n){let r=n===Q,i=It.has(n),a=`list-item${r?` selected`:i?` multi-selected`:``}`;e.className!==a&&(e.className=a),e.setAttribute(`data-part-idx`,String(n)),e.setAttribute(`aria-selected`,r||i?`true`:`false`);let o=e.firstElementChild,s=o?.nextElementSibling;(!o||!s)&&(e.replaceChildren(),o=jr(`span`),s=jr(`span`,{className:`row`}),e.appendChild(o),e.appendChild(s)),o.textContent!==t.name&&(o.textContent=t.name);let c=s.firstElementChild;c||(c=jr(`span`,{className:`badge`}),s.appendChild(c)),c.textContent!==t.material&&(c.textContent=t.material);let l=c.nextElementSibling;if(t.weldGroupId){let e=`W:${t.weldGroupId.slice(0,8)}`;l?l.textContent!==e&&(l.textContent=e):(l=jr(`span`,{className:`badge`},e),s.appendChild(l))}else l&&l.remove()}function an(){if(F.textContent=String(X.parts.length),P.children.length===X.parts.length){for(let e=0;e<X.parts.length;e+=1)rn(P.children[e],X.parts[e],e);return}let e=document.activeElement,t=e&&P.contains(e)?e.closest(`[data-part-idx]`):null,n=t?Number(t.getAttribute(`data-part-idx`)):-1;if(P.replaceChildren(),X.parts.forEach((e,t)=>{let n=jr(`div`,{className:`list-item`,"data-part-idx":String(t),role:`option`,tabindex:`0`,"aria-selected":`false`});rn(n,e,t),P.appendChild(n)}),n>=0&&X.parts.length>0){let e=Math.min(n,X.parts.length-1);P.querySelector(`[data-part-idx="${e}"]`)?.focus?.({preventScroll:!0})}}P.addEventListener(`click`,e=>{let t=e.target?.closest?.(`[data-part-idx]`);if(!t||!P.contains(t))return;let n=Number(t.getAttribute(`data-part-idx`));Number.isInteger(n)&&nn(n,{multi:e.shiftKey})},{signal:s}),P.addEventListener(`keydown`,e=>{if(e.key!==`Enter`&&e.key!==` `)return;let t=e.target?.closest?.(`[data-part-idx]`);if(!t||!P.contains(t))return;e.preventDefault();let n=Number(t.getAttribute(`data-part-idx`));Number.isInteger(n)&&nn(n,{multi:e.shiftKey})},{signal:s});function on(){if(Q>=0&&Ft>=0&&Ft!==Q&&Ft<X.parts.length){let e=X.parts[Ft].name;A.title=`Align selected part concentrically with "${e}"`,N.title=`Snap selected part flush against "${e}" (+X face)`}else A.title=`Align selected part concentrically inside previous part bore`,N.title=`Snap selected part flush against previous part +X face`}function sn(){Mt=!1,on();let e=Q>=0&&Q<X.parts.length?X.parts[Q]:null;if(!e){le.classList.remove(`hidden`),ue.classList.add(`hidden`);return}le.classList.add(`hidden`),ue.classList.remove(`hidden`),de.value=e.name,fe.value=e.shape,Array.from(pe.options).some(t=>t.value===e.material)||pe.appendChild(jr(`option`,{value:e.material},e.material)),pe.value=e.material,he.checked=!!e.isStatic,ge.value=e.weldGroupId||``,_e.value=String(Number(e.pos[0].toFixed(3))),ve.value=String(Number(e.pos[1].toFixed(3))),ye.value=String(Number(e.pos[2].toFixed(3))),be.value=String(Number(e.scale[0].toFixed(3))),xe.value=String(Number(e.scale[1].toFixed(3))),H.value=String(Number(e.scale[2].toFixed(3))),U.value=String(Number(e.rotDeg[0].toFixed(1))),Se.value=String(Number(e.rotDeg[1].toFixed(1))),Ce.value=String(Number(e.rotDeg[2].toFixed(1))),Te.value=String(Number(e.innerRadiusRatio.toFixed(2))),W.value=String(e.teeth),Ee.value=String(Number(e.tempK.toFixed(1))),De.value=String(Number((e.initAngVel?.[2]||0).toFixed(2))),Oe.value=String(Number((e.magnetizationT?.[0]||0).toFixed(2))),ke.value=String(Number((e.magnetizationT?.[1]||0).toFixed(2))),Ae.value=String(Number((e.magnetizationT?.[2]||0).toFixed(2))),je.value=String(Math.round(e.coilCurrentA||0)),Me.value=e.cavityFill||`none`;let t=Fe(e.material),n=t.mSatT>.01,r=Math.hypot(e.magnetizationT?.[0]||0,e.magnetizationT?.[1]||0,e.magnetizationT?.[2]||0)>1e-4;Oe.disabled=!n,ke.disabled=!n,Ae.disabled=!n;let i=e.shape===`Tube`,a=e.shape===`Gear`;Pe?.classList.toggle(`hidden`,!i),Le?.classList.toggle(`hidden`,!a),Ne?.classList.toggle(`hidden`,!i&&!a),Ne?.classList.toggle(`single-col`,i!==a),Re?.classList.toggle(`hidden`,!n&&!r);let o=(t.sigmaSPerM>10||t.tcScK>1)&&(e.shape===`Torus`||e.shape===`Tube`||e.shape===`Cylinder`)||Math.abs(e.coilCurrentA||0)>0,s=e.shape===`Tube`||e.shape===`Torus`||e.cavityFill&&e.cavityFill!==`none`;Be?.classList.toggle(`hidden`,!o),Ve?.classList.toggle(`hidden`,!s),ze?.classList.toggle(`hidden`,!o&&!s),ze?.classList.toggle(`single-col`,o!==s),me.textContent=`ρ=${Math.round(t.rhoSolid)} kg/m³ · Tm=${Math.round(t.meltTempK)} K · σ=${Nr(t.sigmaSPerM,`S/m`)} · E°=${t.stdPotentialV>=0?`+`:``}${t.stdPotentialV.toFixed(2)}V`+(n?` · Ferromagnet B_r≤${t.mSatT.toFixed(2)}T (Tc=${Math.round(t.curieTK)}K)`:``)+(t.isElectrolyte?` · Ionic Electrolyte`:``)+(t.tcScK>1?` · SC Tc=${t.tcScK.toFixed(1)}K`:``)+(t.nuclear.macroSigF2>1e-4?` · Fissile Σf2=${t.nuclear.macroSigF2.toFixed(2)}/m`:``)+(t.nuclear.macroSigA2>50?` · Absorber Σa2=${t.nuclear.macroSigA2.toFixed(0)}/m`:``)}function cn(){if(Mt=!1,Q<0||Q>=X.parts.length)return;let e=X.parts[Q],t=at({...e,name:de.value.trim()||e.name,shape:fe.value,material:pe.value,isStatic:he.checked,weldGroupId:ge.value.trim()||null,pos:[G(_e.value)??e.pos[0],Math.max(.02,G(ve.value)??e.pos[1]),G(ye.value)??e.pos[2]],scale:[G(be.value)??e.scale[0],G(xe.value)??e.scale[1],G(H.value)??e.scale[2]],rotDeg:[G(U.value)??e.rotDeg[0],G(Se.value)??e.rotDeg[1],G(Ce.value)??e.rotDeg[2]],innerRadiusRatio:G(Te.value)??e.innerRadiusRatio,teeth:G(W.value)??e.teeth,tempK:G(Ee.value)??e.tempK,initAngVel:[e.initAngVel?.[0]||0,e.initAngVel?.[1]||0,G(De.value)??(e.initAngVel?.[2]||0)],magnetizationT:[G(Oe.value)??(e.magnetizationT?.[0]||0),G(ke.value)??(e.magnetizationT?.[1]||0),G(Ae.value)??(e.magnetizationT?.[2]||0)],coilCurrentA:G(je.value)??e.coilCurrentA,cavityFill:Me.value},Q),n=X.parts.slice();if(n[Q]=t,Pr(n)>96){sn(),$(`Cannot change weld group: exceeds 96 rigid body limit.`);return}if(Ie(n)>64){sn(),$(`Cannot assign material "${t.material}": exceeds 64 unique material limit.`);return}X.parts[Q]=t,tn({restartIfSim:!0,refreshList:!0,refreshInspector:!0})}function ln(){Mt&&Q>=0&&Q<X.parts.length&&cn()}function un(){if(ne.replaceChildren(),!Lt.length){ne.appendChild(jr(`div`,{className:`note-muted`},`No saved templates yet. Build parts and click Save Template.`));return}for(let e of Lt){let t=jr(`div`,{className:`list-item`,"data-tpl-id":e.id}),n=jr(`span`,{},`${e.name} (${e.parts.length})`),r=jr(`span`,{className:`row`});r.appendChild(jr(`button`,{className:`btn`,type:`button`,"data-tpl-act":`load`,"data-tpl-id":e.id,style:`padding:2px 6px;min-height:22px;`,"aria-label":`Load template ${e.name}`},`Load`)),r.appendChild(jr(`button`,{className:`btn cyan`,type:`button`,"data-tpl-act":`drop`,"data-tpl-id":e.id,style:`padding:2px 6px;min-height:22px;`,"aria-label":`Drop template ${e.name} into scene`},`+Drop`)),r.appendChild(jr(`button`,{className:`btn danger`,type:`button`,"data-tpl-act":`del`,"data-tpl-id":e.id,style:`padding:2px 5px;min-height:22px;`,"aria-label":`Delete template ${e.name}`},`×`)),t.appendChild(n),t.appendChild(r),ne.appendChild(t)}}ne.addEventListener(`click`,e=>{let t=e.target?.closest?.(`[data-tpl-act]`);if(!t||!ne.contains(t))return;e.stopPropagation();let n=t.getAttribute(`data-tpl-act`),r=t.getAttribute(`data-tpl-id`),i=Lt.find(e=>e.id===r);if(!(!i&&n!==`del`)){if(n===`load`)try{_n(i),$(`Loaded template "${i.name}"`)}catch(e){$(`Cannot load template "${i.name}": ${e?.message||e}`)}else if(n===`drop`){if(ln(),!Array.isArray(i.parts)||i.parts.length===0){$(`Template "${i.name}" has 0 parts — nothing to drop.`);return}if(X.parts.length+i.parts.length>384){$(`Cannot drop "${i.name}": exceeds 384 primitive limit.`);return}let e=St(X,i,{offset:[.65,0,0],tagPrefix:`drop${jt++}`});if(Pr(e.parts)>96){$(`Cannot drop "${i.name}": exceeds 96 rigid body limit.`);return}if(Ie(e.parts)>64){$(`Cannot drop "${i.name}": exceeds 64 unique material limit.`);return}gn(`build`),X=e,Q=X.parts.length-1,It.clear(),Q>=0&&It.add(Q),tn({refreshList:!0,refreshInspector:!0}),Yt(),$(`Dropped "${i.name}" into scene (+${i.parts.length} parts)`)}else if(n===`del`){let{templates:e,persisted:t}=xt(r,void 0,Lt);Lt=e,un(),$(t?`Deleted saved template`:`Deleted template in session only (browser storage unavailable or full)`)}}},{signal:s});function dn(){let e=qe[X.environment]||qe.earth_lab,t=Number(e.ambientTempK)||300,n=(Number(e.ambientPressurePa)||101325)/1e5,r=X.parts.length>0?0:t;for(let e of X.parts)Number.isFinite(e.tempK)&&e.tempK>r&&(r=e.tempK);r<=0&&(r=t),Ye.textContent=`0.00 J`,Xe.textContent=`0.0 r/s · 0.00 m/s`,Ze.textContent=`${Math.round(r)} K`,Qe.textContent=`0`,$e.textContent=`0 A/m² · 0.00 T`,et.textContent=`0.00 N·m`,tt.textContent=`${Mr(n,2)} bar · 0 W`,nt.textContent=`0 W`}function fn(e){e&&(Ye.textContent=Nr(e.totalKeJ,`J`),Xe.textContent=`${Mr(e.maxOmegaRadS,1)} r/s · ${Mr(e.maxSpeedMS,2)} m/s`,Ze.textContent=`${Math.round(e.maxSolidTempK)} K`,Qe.textContent=String(e.contactCount||0),$e.textContent=`${Nr(e.emPeakJ,`A/m²`)} · ${Mr(e.emPeakBT,2)} T`,et.textContent=`${Mr(e.emLorentzTorqueNm,2)} N·m`,tt.textContent=`${Mr((e.fvmPeakPressurePa||101325)/1e5,2)} bar · ${Nr(e.fvmCombustionPowerW,`W`)}`,nt.textContent=`${Nr((e.nucFissionPowerW||0)+(e.fusionPowerW||0),`W`)}`)}function pn(e){dt=!!e,m.textContent=dt?`Pause`:`Play`,m.setAttribute(`aria-pressed`,dt?`true`:`false`)}function mn(){Qt(),Z&&=(Z.dispose(),null),dn()}function hn(){if(mn(),Tt){pn(!1),gn(`build`),$(`WebGPU device lost — reload page to simulate.`);return}if(X.parts.length===0){$(`Add at least one material primitive before simulating!`),gn(`build`);return}Z=vn(c,X,{gridDims:[24,18,24],substepsPerFrame:3,ppfIterations:12}),pn(!0),fn(Z.getTelemetry())}function gn(e){let t=e===`simulate`?`simulate`:`build`;ln(),!(t===J&&(t===`build`||Z!==null))&&(Qt(),J=t,Nt=-1,w?.setAttribute(`data-mode`,J),w&&(w.scrollTop=0),f.classList.toggle(`active`,J===`build`),p.classList.toggle(`active`,J===`simulate`),f.setAttribute(`aria-selected`,J===`build`?`true`:`false`),p.setAttribute(`aria-selected`,J===`simulate`?`true`:`false`),m.classList.toggle(`hidden`,J!==`simulate`),h.classList.toggle(`hidden`,J!==`simulate`),g.classList.toggle(`hidden`,J!==`simulate`),We.textContent=J===`simulate`?`MODE: LIVE GPU MULTIPHYSICS`:`MODE: BUILD CAD`,J===`simulate`?(Yt({restoreFocus:!1}),hn()):(mn(),en()),Zt())}function _n(e){let t=ot(e);if(t.parts.length>384)throw RangeError(`Assembly exceeds 384 primitive limit`);if(Pr(t.parts)>96)throw RangeError(`Assembly exceeds 96 rigid body limit`);if(Ie(t.parts)>64)throw RangeError(`Assembly exceeds 64 unique material limit`);let n=gt(t);Mt=!1,Qt(),gn(`build`),X=t,Pt=n,At+=1,u.some(e=>e.id===X.id)&&(T.value=X.id),He.value=X.environment,B.value=X.name,Q=X.parts.length>0?0:-1,Ft=-1,It.clear(),Q>=0&&It.add(Q),en(),an(),sn(),$t(),Yt()}function bn(e){if(ln(),X.parts.length>=384){$(`Reached maximum of 384 primitives.`);return}if(Pr(X.parts)>=96){$(`Reached maximum of 96 rigid bodies (weld parts together to add more).`);return}let t=Q>=0?X.parts[Q]:null,n=e===`Tube`?`Fe`:e===`Torus`?`Cu`:`Al`;if(Ie([...X.parts,{material:n}])>64){$(`Cannot add ${n} ${e}: exceeds 64 unique material limit.`);return}let r=J===`simulate`;gn(`build`);let i=e===`Tube`?[.16,.14,.16]:e===`Cylinder`?[.09,.24,.09]:e===`Gear`?[.24,.045,.24]:e===`Blade`?[.025,.16,.08]:[.14,.14,.14],a=t?[Math.max(-12,Math.min(12,Number((t.pos[0]+t.scale[0]+i[0]+.04).toFixed(3)))),t.pos[1],t.pos[2]]:[0,Math.max(i[1]+.02,.2),0],o=at({id:`part-${jt++}-${Date.now().toString(36).slice(-4)}`,name:`${n} ${e} ${X.parts.length+1}`,shape:e,material:n,pos:a,scale:i},X.parts.length);Ft=Q,X.parts.push(o),Q=X.parts.length-1,It.clear(),It.add(Q),tn({refreshList:!0,refreshInspector:!0}),Yt(),$(r?`Switched to Build CAD — added ${o.material} ${e}`:`Added ${o.material} ${e}`)}f.addEventListener(`click`,()=>gn(`build`),{signal:s}),p.addEventListener(`click`,()=>gn(`simulate`),{signal:s}),m.addEventListener(`click`,()=>{if(Tt){pn(!1),$(`WebGPU device lost — reload page to simulate.`);return}pn(!dt)},{signal:s}),h.addEventListener(`click`,async()=>{!Z||Tt||mt||(pn(!1),await Dt(async()=>{if(Et||Tt||mt||!Z)return;let e=Z,t=await e.step(1/60,{readTelemetry:!0});!Et&&!Tt&&Z===e&&fn(t)}))},{signal:s}),g.addEventListener(`click`,()=>{!Z||Tt||(Z.reset(),fn(Z.getTelemetry()),$(`Reset simulation state`))},{signal:s}),_.addEventListener(`click`,()=>{n(Ut()?Ar:kr),Wt()},{signal:s}),v.addEventListener(`click`,()=>{w.classList.remove(`mobile-open`);let e=C.classList.toggle(`mobile-open`);Xt(),e&&b?.focus?.()},{signal:s}),y.addEventListener(`click`,()=>{C.classList.remove(`mobile-open`);let e=w.classList.toggle(`mobile-open`);Xt(),e&&x?.focus?.()},{signal:s}),b?.addEventListener(`click`,()=>Yt({restoreFocus:!0}),{signal:s}),x?.addEventListener(`click`,()=>Yt({restoreFocus:!0}),{signal:s}),S?.addEventListener(`click`,()=>Yt({restoreFocus:!0}),{signal:s}),E.addEventListener(`click`,()=>{let e=u.find(e=>e.id===T.value)||u[0];_n(e),$(`Loaded "${e.name}"`)},{signal:s}),D.addEventListener(`click`,()=>{_n({id:`custom-${Date.now().toString(36)}`,name:`Custom Machine`,description:`Built from scratch out of pure ULG Gate 1–2 material primitives.`,environment:`earth_lab`,parts:[]}),$(`Cleared workbench (0 parts) — add primitives to start building!`)},{signal:s});for(let e of document.querySelectorAll(`[data-add-shape]`))e.addEventListener(`click`,()=>bn(e.getAttribute(`data-add-shape`)),{signal:s});A.addEventListener(`click`,()=>{if(ln(),Q<0||Ft<0||Ft===Q||Ft>=X.parts.length){$(`Select a second part after a Tube/reference part to align concentrically.`);return}let e=X.parts[Ft],t=X.parts[Q];t.pos=[...e.pos],t.rotDeg=[...e.rotDeg],tn({restartIfSim:!0,refreshInspector:!0}),$(`Aligned "${t.name}" concentrically with "${e.name}"`)},{signal:s}),N.addEventListener(`click`,()=>{if(ln(),Q<0||Ft<0||Ft===Q||Ft>=X.parts.length){$(`Select a second part after a reference part to snap flush.`);return}let e=X.parts[Ft],t=X.parts[Q];t.pos=[Math.max(-12,Math.min(12,Number((e.pos[0]+e.scale[0]+t.scale[0]).toFixed(3)))),e.pos[1],e.pos[2]],tn({restartIfSim:!0,refreshInspector:!0}),$(`Snapped "${t.name}" flush against "${e.name}" (+X)`)},{signal:s}),I.addEventListener(`click`,()=>{ln();let e=[...It].filter(e=>e>=0&&e<X.parts.length);if(e.length<2){$(`Shift-click at least 2 parts in the Parts list to weld them into one rigid body.`);return}let t=`w${jt++}-${Date.now().toString(36).slice(-3)}`,n=ht(e.map(e=>({...X.parts[e],weldGroupId:t})));if(n.groups.length>1){$(`Cannot weld: ${n.groups.length} disconnected pieces do not physically touch (move together or add a bracket).`,3600);return}for(let n of e)X.parts[n].weldGroupId=t;tn({restartIfSim:!0,refreshList:!0,refreshInspector:!0}),$(`Welded ${e.length} touching primitives into solid group "${t}"`)},{signal:s}),L.addEventListener(`click`,()=>{ln();let e=[...It].filter(e=>e>=0&&e<X.parts.length);if(!e.length&&Q>=0&&e.push(Q),e.length){if(Pr(X.parts.map((t,n)=>e.includes(n)?{...t,weldGroupId:null}:t))>96){$(`Cannot unweld: exceeds 96 rigid body limit.`);return}for(let t of e)X.parts[t].weldGroupId=null;tn({restartIfSim:!0,refreshList:!0,refreshInspector:!0}),$(`Unwelded selected primitive(s)`)}},{signal:s}),R.addEventListener(`click`,()=>{if(ln(),Q<0||Q>=X.parts.length)return;if(X.parts.length>=384){$(`Reached maximum of 384 primitives.`);return}let e=X.parts[Q];if(!e.weldGroupId&&Pr(X.parts)>=96){$(`Reached maximum of 96 rigid bodies.`);return}let t=J===`simulate`;gn(`build`);let n=jt++,r=at({...e,id:`part-${n}-${Date.now().toString(36).slice(-4)}`,name:`${e.name} Copy`,pos:[Math.max(-12,Math.min(12,e.pos[0]+e.scale[0]*2+.04)),e.pos[1],e.pos[2]]},X.parts.length);Ft=Q,X.parts.push(r),Q=X.parts.length-1,It.clear(),It.add(Q),tn({refreshList:!0,refreshInspector:!0}),$(t?`Switched to Build CAD — duplicated "${e.name}"`:`Duplicated "${e.name}"`)},{signal:s}),z.addEventListener(`click`,()=>{if(Q<0||Q>=X.parts.length)return;let e=X.parts[Q].name,t=J===`simulate`;Mt=!1,gn(`build`),X.parts.splice(Q,1),Q=Math.min(Q,X.parts.length-1),Ft=Q>0?Q-1:-1,It.clear(),Q>=0&&It.add(Q),tn({refreshList:!0,refreshInspector:!0}),$(t?`Switched to Build CAD — deleted "${e}"`:`Deleted "${e}"`)},{signal:s});let xn=[de,fe,pe,he,ge,_e,ve,ye,be,xe,H,U,Se,Ce,Te,W,Ee,De,Oe,ke,Ae,je,Me];for(let e of xn)e.addEventListener(`input`,()=>{Mt=!0},{signal:s}),e.addEventListener(`change`,()=>cn(),{signal:s});He.addEventListener(`change`,()=>{ln(),X.environment=He.value,tn({restartIfSim:!0,refreshInspector:!1})},{signal:s}),Ue.addEventListener(`change`,()=>{kt=Math.max(0,Math.min(4,Math.trunc(Number(Ue.value)||0)))},{signal:s});for(let e of document.querySelectorAll(`[data-tool]`))e.addEventListener(`click`,()=>{Qt(),Ot=e.getAttribute(`data-tool`)||`orbit`;for(let t of document.querySelectorAll(`[data-tool]`)){let n=t===e;t.classList.toggle(`active`,n),t.setAttribute(`aria-pressed`,n?`true`:`false`)}Zt()},{signal:s});ee.addEventListener(`click`,()=>{ln();let e=B.value.trim()||X.name||`Saved Assembly`,t=`tpl-${e.toLowerCase().replace(/[^a-z0-9]+/g,`-`).slice(0,32)}-${jt++}-${Date.now().toString(36).slice(-4)}`,{templates:n,persisted:r}=bt({...X,id:t,name:e},void 0,Lt);Lt=n,un(),$(r?`Saved template "${e}" (${X.parts.length} parts)`:`Saved "${e}" in session only (browser storage unavailable or full)`)},{signal:s}),te.addEventListener(`click`,async()=>{if(ln(),mt||Tt||Et||X.parts.length===0)return;mt=!0,te.disabled=!0;let e=At,t=ot(X),n=new AbortController;Kt=n,$(`Running first-principles GPU sweep -> Eshkol Chebyshev distillation...`,4e3);try{await Dt(async()=>{if(Et||Tt||n.signal.aborted)return;let r=await er(c,t,{axisName:`temperatureK`,axisUnit:`K`,range:[300,900],sampleCount:5,stepsPerSample:6,degree:4,signal:n.signal});if(!Et&&!Tt&&At===e){X.eshkolClosure=r,en();let e=(r.maxRelError*100).toFixed(2);$(r.certifiedWithinTolerance===!0?`Distilled Eshkol closure: ${r.observable}(T) · err ${e}%`:`WARN: Eshkol fit UNCERTIFIED (err ${e}% > 25%) — fail-closed to GPU PDEs`)}else !Et&&!Tt&&$(`Assembly changed during distillation — discarded stale closure.`)})}catch(e){!Et&&!Tt&&e?.name!==`AbortError`&&$(`Distillation error: ${e?.message||e}`)}finally{Kt===n&&(Kt=null),mt=!1,te.disabled=!1}},{signal:s}),re.addEventListener(`click`,()=>{ln(),qt=re,oe.value=Ct(X),oe.readOnly=!0,se?.classList.add(`hidden`),ae?.classList.remove(`hidden`),oe.focus(),oe.select(),$(`Exported assembly JSON below`)},{signal:s}),ie.addEventListener(`click`,()=>{qt=ie,oe.value=``,oe.readOnly=!1,se?.classList.remove(`hidden`),ae?.classList.remove(`hidden`),oe.focus(),$(`Paste JSON into box and click Apply Import`)},{signal:s}),se?.addEventListener(`click`,()=>{try{let e=wt(oe.value);_n(e),Jt({restoreFocus:!0}),$(`Imported "${e.name}" (${e.parts.length} parts)`)}catch(e){$(`Import failed: ${e?.message||e}`)}},{signal:s}),ce?.addEventListener(`click`,()=>{Jt({restoreFocus:!0})},{signal:s});function Sn(e){let t=r.getBoundingClientRect();return{ndcX:(e.clientX-t.left)/Math.max(1,t.width)*2-1,ndcY:1-(e.clientY-t.top)/Math.max(1,t.height)*2,aspect:Math.max(.2,t.width/Math.max(1,t.height))}}function Cn(e,t,n,r){if(t===1)return 65;let i=e?.compiled?.bodies||[],a=e?.compiled?.materialBank?.materials||[],o=e?.getTelemetry?.()?.bodies||[],s=e=>{if(!e)return 1200;let t=a[e.primaryMatIdx],n=Math.max(120,Number(t?.heatCapacityJKgK)||450),r=Math.max(.05,Number(e.initMass)||Number(e.mass)||1);return Math.max(50,r*n)},c=n>=0&&i[n]?s(i[n]):i[0]?s(i[0]):1200;if(Array.isArray(r))for(let e of o)Math.hypot(e.pos[0]-r[0],e.pos[1]-r[1],e.pos[2]-r[2])<.45&&i[e.bodyIdx]&&(c=Math.min(c,s(i[e.bodyIdx])));return Math.max(45e3,Math.min(8e7,c*(t===2?480:420)))}r.addEventListener(`pointerdown`,e=>{if(Y&&Y.pointerId!==e.pointerId)return;ln(),document.activeElement&&typeof document.activeElement.blur==`function`&&document.activeElement!==document.body&&document.activeElement.blur();try{r.setPointerCapture(e.pointerId)}catch{}let{ndcX:t,ndcY:n,aspect:i}=Sn(e),a=sr(Ht,i,t,n);if(J===`build`&&e.button===0&&!e.altKey){if(Q>=0&&Q<X.parts.length){let t=X.parts[Q],n=Tr(a,t.pos);if(n!==null){let r=Er(a,t.pos,n);Y={pointerId:e.pointerId,kind:`gizmo`,axis:n,partIdx:Q,startPos:[...t.pos],startProj:r};return}}let t=Or(a,X.parts);if(t>=0){nn(t,{multi:!1}),Y={pointerId:e.pointerId,kind:`orbit`,startX:e.clientX,startY:e.clientY,startYaw:Ht.yaw,startPitch:Ht.pitch};return}}if(J===`simulate`&&Z&&Ot!==`orbit`&&e.button===0){let t=Z.getTelemetry(),n=-1,r=1/0;for(let e of t.bodies||[]){let t=Z.compiled.bodies[e.bodyIdx],i=Math.max(.18,t?.boundR||.25),o=[a.origin[0]-e.pos[0],a.origin[1]-e.pos[1],a.origin[2]-e.pos[2]],s=o[0]*a.dir[0]+o[1]*a.dir[1]+o[2]*a.dir[2],c=o[0]*o[0]+o[1]*o[1]+o[2]*o[2]-i*i,l=s*s-c;if(l>=0){let t=-s-Math.sqrt(l);t>.05&&t<r&&(r=t,n=e.bodyIdx)}}let i=Number.isFinite(r)?r:Ht.distance,o=[a.origin[0]+a.dir[0]*i,Math.max(.05,a.origin[1]+a.dir[1]*i),a.origin[2]+a.dir[2]*i];if(n<0&&Array.isArray(t.bodies)&&t.bodies.length>0){let e=.72;for(let r of t.bodies){let t=Math.hypot(r.pos[0]-o[0],r.pos[1]-o[1],r.pos[2]-o[2]);t<e&&(e=t,n=r.bodyIdx)}}let s=Ot===`grab`?1:Ot===`heat`?2:3,c=Cn(Z,s,n,o);Z.setInteraction({mode:s,bodyIdx:n,pos:o,strength:c,radius:.42}),Y={pointerId:e.pointerId,kind:`interact`,bodyIdx:n,distT:i,toolCode:s,strength:c,pos:o},Zt();return}Y={pointerId:e.pointerId,kind:e.button===2||e.shiftKey?`pan`:`orbit`,startX:e.clientX,startY:e.clientY,startYaw:Ht.yaw,startPitch:Ht.pitch,startTarget:[...Ht.target]},Zt()},{signal:s}),r.addEventListener(`pointermove`,e=>{if(!Y){if(J===`build`&&Q>=0&&Q<X.parts.length){let{ndcX:t,ndcY:n,aspect:r}=Sn(e),i=Tr(sr(Ht,r,t,n),X.parts[Q].pos),a=i===null?-1:i;a!==Nt&&(Nt=a,Zt())}else Nt!==-1&&(Nt=-1,Zt());return}if(e.pointerId===Y.pointerId){if(Y.kind===`orbit`){let t=e.clientX-Y.startX,n=e.clientY-Y.startY;Ht.yaw=Y.startYaw-t*.007,Ht.pitch=Math.max(.06,Math.min(1.48,Y.startPitch+n*.007))}else if(Y.kind===`pan`){let t=(e.clientX-Y.startX)*.004*Ht.distance,n=(e.clientY-Y.startY)*.004*Ht.distance,r=Math.cos(Ht.yaw),i=Math.sin(Ht.yaw);Ht.target[0]=Y.startTarget[0]-t*r,Ht.target[2]=Y.startTarget[2]+t*i,Ht.target[1]=Math.max(.05,Y.startTarget[1]+n)}else if(Y.kind===`gizmo`){let{ndcX:t,ndcY:n,aspect:r}=Sn(e),i=Er(sr(Ht,r,t,n),Y.startPos,Y.axis)-Y.startProj;k.checked&&(i=Math.round(i*20)/20);let a=X.parts[Y.partIdx];a&&(a.pos[Y.axis]=Y.axis===1?Math.max(.02,Math.min(12,Number((Y.startPos[1]+i).toFixed(3)))):Math.max(-12,Math.min(12,Number((Y.startPos[Y.axis]+i).toFixed(3)))),tn({refreshInspector:!0}))}else if(Y.kind===`interact`&&Z){let{ndcX:t,ndcY:n,aspect:r}=Sn(e),i=sr(Ht,r,t,n),a=[i.origin[0]+i.dir[0]*Y.distT,Math.max(.05,i.origin[1]+i.dir[1]*Y.distT),i.origin[2]+i.dir[2]*Y.distT];Y.pos=a,Z.setInteraction({mode:Y.toolCode,bodyIdx:Y.bodyIdx,pos:a,strength:Y.strength,radius:.42})}}},{signal:s}),r.addEventListener(`pointerleave`,()=>{!Y&&Nt!==-1&&(Nt=-1,Zt())},{signal:s});let wn=e=>{(!Y||e.pointerId===Y.pointerId)&&Qt()};r.addEventListener(`pointerup`,wn,{signal:s}),r.addEventListener(`pointercancel`,wn,{signal:s}),r.addEventListener(`lostpointercapture`,wn,{signal:s}),window.addEventListener(`blur`,Qt,{signal:s}),r.addEventListener(`contextmenu`,e=>e.preventDefault(),{signal:s}),r.addEventListener(`wheel`,e=>{e.preventDefault();let t=j(e),n=Math.exp(Math.max(-.4,Math.min(.4,t*.0014)));Ht.distance=Math.max(.8,Math.min(12,Ht.distance*n))},{passive:!1,signal:s}),window.addEventListener(`keydown`,e=>{if(e.key===`Escape`){if(ae&&!ae.classList.contains(`hidden`)&&ae.contains(document.activeElement)){Jt({restoreFocus:!0});return}Yt({restoreFocus:!0}),Jt({restoreFocus:!0});return}if(e.code!==`Space`||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;let t=document.activeElement,n=String(t?.tagName||``).toUpperCase(),r=String(t?.getAttribute?.(`role`)||``).toLowerCase(),i=new Set([`button`,`tab`,`checkbox`,`switch`,`link`,`option`,`menuitem`]);if(!(t?.isContentEditable||n===`INPUT`||n===`TEXTAREA`||n===`SELECT`||n===`BUTTON`||n===`A`||i.has(r))){if(e.preventDefault(),Tt){pn(!1),$(`WebGPU device lost — reload page to simulate.`);return}J===`build`?gn(`simulate`):pn(!dt)}},{signal:s});let Tn=new ResizeObserver(()=>{i(),window.innerWidth>980&&Yt({restoreFocus:!1})});Tn.observe(r),i(),T.value=u.some(e=>e.id===X.id)?X.id:u[0].id,He.value=X.environment,B.value=X.name,en(),an(),sn(),un(),$t();function En(){if(Et||Tt)return;let e=J===`build`&&Q>=0?Pt.subPrims.findIndex(e=>e.partIndex===Q):-1,t=J===`build`&&Q>=0&&Q<X.parts.length?X.parts[Q].pos:null,n=Y?.kind===`gizmo`?Y.axis:Nt,r=J===`simulate`&&Y?.kind===`interact`&&Array.isArray(Y.pos)?{pos:Y.pos,code:Y.toolCode}:null;l.render({camera:Ht,compiled:Pt,session:J===`simulate`?Z:null,selectedSubIdx:e,gizmoPos:t,gizmoHoverAxis:n,toolIndicator:r,overlayMode:kt,lightTheme:Ut()})}let Dn=0;function On(e){if(Et||Tt){Dn=0;return}Dn=requestAnimationFrame(On);let t=Math.max(1,e-zt);if(zt=e,Bt=Bt*.92+1e3/t*.08,En(),J===`simulate`&&Z&&dt&&!ft&&!mt&&!Tt){Vt=(Vt+1)%6;let e=Vt===0,t=Z;Dt(async()=>{if(Et||Tt||mt||Z!==t)return;let n=await t.step(1/60,{readTelemetry:e});!Et&&!Tt&&Z===t&&e&&fn(n)}).catch(e=>{console.error(`[ulg-workshop-step-error]`,e)})}q.textContent=J===`simulate`&&Z?`${Bt.toFixed(0)} FPS · t=${Z.simTimeS.toFixed(2)}s`:`${Bt.toFixed(0)} FPS · CAD`}Dn=requestAnimationFrame(On);function kn(){if(!Et){Et=!0,cancelAnimationFrame(Dn),Tn.disconnect(),Gt.disconnect(),Kt?.abort(),Kt=null,o.abort(),Rt&&clearTimeout(Rt),mn(),l.dispose(),e?.dispose?.();try{c.destroy()}catch{}if(window.__ulgWorkshop===An)try{delete window.__ulgWorkshop}catch{window.__ulgWorkshop=void 0}}}window.addEventListener(`pagehide`,kn,{once:!0,signal:s});let An={getMode:()=>J,isPlaying:()=>dt,isLightTheme:()=>Ut(),getAssembly:()=>ot(X),getCompiled:()=>Pt,getTelemetry:()=>Z?Z.getTelemetry():null,setMode:gn,loadPreset:e=>{let t=u.find(t=>t.id===e);t&&_n(t)},stepOnce:(e=1)=>Et||Tt?Promise.resolve(null):(pn(!1),Dt(async()=>{if(Et||Tt||(Z||gn(`simulate`),pn(!1),Et||Tt||!Z))return null;let t=Z,n=null;for(let r=0;r<e&&!(Et||Tt||Z!==t);r+=1)n=await t.step(1/60,{readTelemetry:r===e-1});return!Et&&!Tt&&Z===t&&n&&(fn(n),En()),n})),capturePng:()=>(En(),r.toDataURL(`image/png`)),dispose:kn};return window.__ulgWorkshop=An,An}Fr().catch(e=>{console.error(`ULG Workshop boot error:`,e);let t=document.getElementById(`toast-msg`);t&&(t.textContent=`WebGPU Error: ${e?.message||e}`,t.classList.remove(`hidden`))});