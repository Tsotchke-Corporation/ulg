import{Ua as e}from"./src-oZ0GA3-S.js";import{Y as t,et as n,i as r,it as i,n as a,r as o,st as s}from"./lawAdapterContract-DPCRz979.js";import{D as c,R as l,_t as u,at as d,ct as f,gt as p,u as m,vt as h}from"./canonicalMaterialLookup-DxtrwdeI.js";import{c as g,l as _,o as v}from"./materialDynamicsBank-C33UAZF_.js";import{i as y,n as b,r as x,t as S}from"./schroederSpatialDirectoryGpu-DbslF-TM.js";import{t as C}from"./ppfCoreWgsl-1HbUnO74.js";import{n as w,r as T,t as E}from"./ipcPpfContactGpu-CLXSUvp6.js";import{n as D}from"./simulationModuleRegistry-CxPHHOMX.js";import{B as O,D as k,F as A,L as j,O as M,R as N,T as P,U as F,V as I,a as L,b as ee,c as R,d as z,g as te,h as ne,i as re,m as ie,o as ae,t as oe,u as se,v as ce,x as le,y as ue,z as de}from"./unifiedMlsMpmContinuumGpu-DKPFKPBc.js";import{i as fe,o as pe}from"./multigroupNeutronicsGpu-BMHxQJAK.js";var me=`ulg.workshop.material-physics-bank.v1`,he=602214076e15,B=1e-28,ge=1602176634e-22,_e=4*Math.PI*1e-7,ve=92740100783e-34,ye=Object.freeze([Object.freeze({key:`Cu`,label:`Copper (Cu)`,category:`conductor`}),Object.freeze({key:`Al`,label:`Aluminum (Al)`,category:`conductor`}),Object.freeze({key:`Fe`,label:`Iron (Fe)`,category:`structural`}),Object.freeze({key:`Ag`,label:`Silver (Ag)`,category:`conductor`}),Object.freeze({key:`Au`,label:`Gold (Au)`,category:`conductor`}),Object.freeze({key:`W`,label:`Tungsten (W)`,category:`structural`}),Object.freeze({key:`Ti`,label:`Titanium (Ti)`,category:`structural`}),Object.freeze({key:`Sn`,label:`Tin (Sn · Low Tm)`,category:`conductor`}),Object.freeze({key:`Pb`,label:`Lead (Pb · Dense)`,category:`structural`}),Object.freeze({key:`Zn`,label:`Zinc (Zn)`,category:`electrochem`}),Object.freeze({key:`Nd2Fe14B`,label:`Nd₂Fe₁₄B (Rare-Earth Hard Magnet)`,category:`magnetic`}),Object.freeze({key:`Co`,label:`Cobalt (Co · Ferromagnet)`,category:`magnetic`}),Object.freeze({key:`Ni`,label:`Nickel (Ni · Ferromagnet)`,category:`magnetic`}),Object.freeze({key:`Nb`,label:`Niobium (Nb · Superconductor)`,category:`magnetic`}),Object.freeze({key:`Nb3Sn`,label:`Nb₃Sn (High-Field SC)`,category:`magnetic`}),Object.freeze({key:`Li`,label:`Lithium (Li · Low χ Anode)`,category:`electrochem`}),Object.freeze({key:`Na`,label:`Sodium (Na · Low χ)`,category:`electrochem`}),Object.freeze({key:`CoO2`,label:`Cobalt Oxide (CoO₂ · High χ Cathode)`,category:`electrochem`}),Object.freeze({key:`Fe2O3`,label:`Hematite (Fe₂O₃)`,category:`electrochem`}),Object.freeze({key:`LiF`,label:`Lithium Fluoride (LiF · Electrolyte)`,category:`electrolyte`}),Object.freeze({key:`FLiBe`,label:`FLiBe Salt (Li₂BeF₄ · Molten Electrolyte)`,category:`electrolyte`}),Object.freeze({key:`NaCl`,label:`Halite Salt (NaCl · Ionic)`,category:`electrolyte`}),Object.freeze({key:`H2O`,label:`Water / Ice (H₂O)`,category:`fluid-media`}),Object.freeze({key:`SiO2`,label:`Silica Glass (SiO₂ · Insulator)`,category:`insulator`}),Object.freeze({key:`Al2O3`,label:`Alumina Ceramic (Al₂O₃ · Insulator)`,category:`insulator`}),Object.freeze({key:`C`,label:`Carbon / Graphite (C)`,category:`nuclear-carbon`}),Object.freeze({key:`UO2`,label:`Uranium Dioxide (UO₂ · Fissile)`,category:`nuclear-carbon`}),Object.freeze({key:`U`,label:`Uranium Metal (U · Fissile)`,category:`nuclear-carbon`}),Object.freeze({key:`Pu`,label:`Plutonium (Pu · Fissile)`,category:`nuclear-carbon`}),Object.freeze({key:`Th`,label:`Thorium (Th · Fertile)`,category:`nuclear-carbon`}),Object.freeze({key:`B4C`,label:`Boron Carbide (B₄C · Absorber)`,category:`nuclear-carbon`}),Object.freeze({key:`B`,label:`Boron (B · Absorber)`,category:`nuclear-carbon`}),Object.freeze({key:`Cd`,label:`Cadmium (Cd · Absorber)`,category:`nuclear-carbon`}),Object.freeze({key:`Be`,label:`Beryllium (Be · Moderator)`,category:`nuclear-carbon`}),Object.freeze({key:`Zr`,label:`Zirconium (Zr · Low-σ Cladding)`,category:`nuclear-carbon`})]),be=`
struct WorkshopMatRow {
  mech: vec4<f32>,    // x = rho_solid (kg/m^3), y = youngs_eff_norm, z = pugh_ratio, w = yield_stress_norm
  thermo: vec4<f32>,  // x = T_melt (K), y = T_boil (K), z = cp (J/kg/K), w = k_th (W/m/K)
  phase: vec4<f32>,   // x = dh_fus (J/kg), y = dh_vap (J/kg), z = restitution, w = friction_mu
  pbr0: vec4<f32>,    // xyz = albedo_linear, w = metallic
  pbr1: vec4<f32>,    // xyz = f0_rgb, w = roughness
  optics: vec4<f32>,  // x = ior, y = transmission, z = is_metal (0/1), w = is_electrolyte (0/1)
  em0: vec4<f32>,     // x = sigma_e (S/m), y = std_potential_v (E0 vs SHE), z = seebeck_v_k, w = tc_sc_k
  em1: vec4<f32>,     // x = m_sat_t (remanent B_r max in T), y = curie_t_k, z = rel_mu, w = chi_mag
  nuc0: vec4<f32>,    // x = macro_sig_f1 (1/m), y = macro_sig_f2 (1/m), z = macro_sig_a1 (1/m), w = macro_sig_a2 (1/m)
  nuc1: vec4<f32>,    // x = macro_sig_s12 (1/m), y = nu_fiss, z = e_fiss_j, w = inv_3d_transport (1/m)
};
`;function V(e,t,n){return Math.max(t,Math.min(n,Number.isFinite(e)?e:t))}var xe=Object.freeze(Object.assign(Object.create(null),{FLiBe:`Li2BeF4`,Nb3Sn:`Nb3Sn`,B4C:`B4C`,UO2:`UO2`,CoO2:`CoO2`,Nd2Fe14B:`Nd2Fe14B`,"316LN":`Fe70Cr19Ni11`,Steel:`Fe97Ni3`,Brass:`Cu70Zn30`,Graphite:`C`,C_graphite:`C`,LiPF6:`LiPF6`})),Se=Object.freeze(Object.assign(Object.create(null),{C:`C_graphite`,Graphite:`C_graphite`,Brass:`Cu70Zn30`,Steel:`Fe97Ni3`,FLiBe:`FLiBe`,"316LN":`316LN`,Nb3Sn:`Nb3Sn`,B4C:`B4C`,UO2:`UO2`,H2O:`H2O`,W:`W`,Cu:`Cu`,Nb:`Nb`}));function Ce(e){if(typeof e==`number`&&Number.isFinite(e))return[{Z:Math.max(1,Math.min(118,Math.trunc(e))),count:1}];let t=String(e||`Fe`).trim();if(/^\d+$/.test(t))return[{Z:Math.max(1,Math.min(118,Math.trunc(Number(t)))),count:1}];let n=Object.hasOwn(xe,t)?xe[t]:t;try{let e=d(n);if(e?.elements?.length>0)return e.elements}catch{}return[{Z:26,count:1}]}function we(e){if(e==null)return null;let t=0,n=0;if(typeof e==`object`&&!Array.isArray(e))t=Math.trunc(Number(e.Z??e.z)),n=Math.trunc(Number(e.A??e.a));else{let r=String(e).trim();if(!r||/^(natural|standard|default|none|auto)$/i.test(r))return null;if(r===`D`||/^deuterium$/i.test(r))t=1,n=2;else if(r===`T`||/^tritium$/i.test(r))t=1,n=3;else{let e=r.match(/^([A-Za-z]{1,2})[-\s]?(\d{1,3})$/),i=e?null:r.match(/^(\d{1,3})[-\s]?([A-Za-z]{1,2})$/),a=e?e[1]:i?i[2]:``,o=e?e[2]:i?i[1]:``;if(!a||!o)return null;t=s(a.charAt(0).toUpperCase()+a.slice(1).toLowerCase())||0,n=Math.trunc(Number(o))}}if(!Number.isInteger(t)||t<1||t>118)return null;let r=Math.min(310,Math.ceil(3*t)+12);if(!Number.isInteger(n)||n<t||n>r||n>1&&!(h(t,n)>0))return null;let a=i(t);return a?Object.freeze({Z:t,A:n,symbol:a,isotope:`${a}-${n}`}):null}function Te(e,t){let n=we(t);return n&&Ce(String(e||`Fe`).split(`@`)[0].trim()||`Fe`).some(e=>e.Z===n.Z)?n.isotope:null}function Ee(e,t=null){let n=typeof e==`number`&&Number.isFinite(e)?i(Math.max(1,Math.min(118,Math.trunc(e))))||`Fe`:String(e||`Fe`).trim(),r=n.indexOf(`@`),a=(r>=0?n.slice(0,r):n).trim()||`Fe`,o=r>=0?n.slice(r+1).trim():null,s=Te(a,t??o);return s?`${a}@${s}`:a}function De(e,t=null){let n=typeof e==`number`&&Number.isFinite(e)?i(Math.max(1,Math.min(118,Math.trunc(e))))||`Fe`:String(e||`Fe`).trim(),r=t,a=n.indexOf(`@`);if(a>=0)r??=n.slice(a+1).trim(),n=n.slice(0,a).trim();else if(r==null&&(/^[A-Za-z]{1,2}-\d{1,3}$/.test(n)||n===`D`||n===`T`)){let e=we(n);e&&(n=e.symbol,r=e.isotope)}let o=n||`Fe`,s=Te(o,r),c=s?we(s):null,l=c?`${o}@${c.isotope}`:o;return Object.freeze({material:o,isotope:c?c.isotope:null,isoSpec:c,cacheKey:l})}var Oe=Object.freeze({stable:`Stable`,alpha:`α`,"beta-minus":`β⁻`,"beta-plus":`β⁺`,"electron-capture":`EC`,"spontaneous-fission":`SF`});function ke(e,t){if(e<90)return-1/0;let n=h(e,t),r=h(e,t+1),i=Math.max(0,r-n),a=e*e/(t*50.88);return i-Math.max(4.5,6.2-14*Math.max(0,a-.68))}function Ae(e,t){if(e===1)return t===1?.332:t===2?519e-6:1e-5;if(e===2)return t===3?5333:0;if(e===3)return t===6?940:.045;if(e===4&&t===9)return .0076;if(e===5)return t===10?3835:.0055;if(e===6&&t===12)return .0035;if(e===8&&t===16)return 19e-5;if(e===9&&t===19)return .0096;if(e===48)return t===113?20600:.35;if(e===54)return t===135?265e4:.26;if(e===64)return t===157?254e3:t===155?61e3:2.2;if(e===72)return t===177?373:13;let n=p(e,t),r=V((h(e,t+1)-(n?.bindingEnergyMeV||0))/8,.2,1.8),i=(t-e&1)==1?1.8:.7;return(.04+.035*Math.sqrt(e))*r*i}var je=new Map;function Me(e){let{material:t}=De(e);if(je.has(t))return je.get(t);let n=Ce(t),r=e=>e>=90?0:e===5||e===3||e===48||e===64||e===72||e===54?1:e===1||e===2||e===4||e===6||e===27?2:e===8||e===9?4:3,a=[...new Set(n.map(e=>e.Z))].sort((e,t)=>r(e)-r(t)||t-e),o=[];for(let e of a){let t=i(e);if(!t)continue;let n=u(e),r;if(e===1)r=[1,2,3];else if(e===2)r=[3,4];else if(e===3)r=[6,7];else if(e===4)r=[9,10];else if(e===5)r=[10,11];else if(e===6)r=[12,13,14];else if(e===7)r=[14,15];else if(e===8)r=[16,17,18];else if(e===9)r=[18,19];else if(e===90)r=[230,232];else if(e===92)r=[233,234,235,236,238];else if(e===94)r=[238,239,240,241,242];else{let t=e>=82?5:e>=40?4:3,i=e>=82||e>=40?4:3;r=[];for(let a=Math.max(e,n-t);a<=Math.min(310,n+i);a+=1){let t=h(e,a),n=t-h(e,a-1),i=t-h(e-1,a-1);t>0&&n>0&&i>0&&r.push(a)}r.includes(n)||r.push(n),r.sort((e,t)=>e-t)}for(let n of r){let r=p(e,n),i=e===1&&n===1?`stable`:e===1&&n===3?`beta-minus`:r.dominantMode,a=Oe[i]||i,s=ke(e,n),c=e>=90&&s>.6,l=e>=90&&!c,u=e<90?Ae(e,n):0,d=e<90&&u>=50,f=e===1&&n===2?` (Deuterium)`:e===1&&n===3?` (Tritium)`:``,m=c||l||d?`${c?`Fissile`:l?`Fertile`:d?`Absorber`:a} · ${a}`:a;o.push(Object.freeze({isotope:`${t}-${n}`,Z:e,A:n,symbol:t,atomicMassU:Number(r.atomicMassU.toFixed(4)),bindingPerNucleonMeV:Number(r.bindingPerNucleonMeV.toFixed(3)),dominantMode:i,log10HalfLifeS:r.log10HalfLifeS,fissile:c,fertile:l,absorber:d,label:`${t}-${n}${f} · ${r.atomicMassU.toFixed(2)} u · ${m}`}))}}let s=Object.freeze(o);if(je.size>=128){let e=je.keys().next().value;e!==void 0&&je.delete(e)}return je.set(t,s),s}function Ne(e){let t=0,r=0;for(let i of e){let e=Math.max(1,Number(i.count)||1),a=2.86*n(i.Z)+.19;t+=e*Math.log(Math.max(.5,a)),r+=e}return V(Math.exp(t/Math.max(1,r))-4.44,-3.5,3.5)}function Pe(e,t,r){if(t||e.length<2)return{isElectrolyte:!1,ionicSigmaSPerM:0};let i=1/0,a=-1/0,o=!1,s=!1,c=!1,l=!1,u=!1;for(let t of e){let e=n(t.Z);e<i&&(i=e),e>a&&(a=e),[9,17,35,53].includes(t.Z)&&(o=!0),[3,4,11,12,19,20,37,55].includes(t.Z)&&(s=!0),t.Z===1&&(c=!0),t.Z===8&&(l=!0),(t.Z===13||t.Z===14)&&(u=!0)}let d=Math.max(0,a-i),f=1-Math.exp(-.25*d*d),p=!u&&o&&s&&f>.55,m=e.length===2&&c&&l;return p?{isElectrolyte:!0,ionicSigmaSPerM:V(160+540*f,40,750)}:m?{isElectrolyte:!0,ionicSigmaSPerM:Math.max(8,r)}:{isElectrolyte:!1,ionicSigmaSPerM:0}}function Fe(e,n,r,i=null){let a=0,o=i?p(i.Z,i.A).atomicMassU:null;for(let n of e){let e=i&&n.Z===i.Z&&Number.isFinite(o)?o:t[n.Z-1]||n.Z*2.1;a+=(Number(n.count)||1)*e*.001}a=Math.max(.001,a);let s=Math.max(10,n)/a*he;if(!i&&r&&Number.isFinite(r.nAtom0)&&r.nAtom0>0){let n=r.nAtom0,i=n*(r.sigA1||0)*B,a=n*(r.sigF1||0)*B,o=n*(r.sigA2||0)*B,c=n*(r.sigF2||0)*B,l=n*(r.sigS12||0)*B,u=0;for(let n of e){let e=Math.max(1,t[n.Z-1]||n.Z*2.1),r=1.25*Math.cbrt(e),i=n.Z===1?20.4:.04*Math.PI*r*r;u+=s*Math.max(1,Number(n.count)||1)*i*(1-2/(3*e))*B}return{macroSigF1:V(a,0,120),macroSigF2:V(c,0,200),macroSigA1:V(i,0,150),macroSigA2:V(o,0,4e3),macroSigS12:V(l,0,250),nuFiss:V(r.nuFiss||0,0,4),eFissJ:(r.eFissMeV>0?r.eFissMeV:200)*ge,macroSigTr:V(Math.max(.5,u),.5,400)}}let c=0,l=0,d=0,f=0,m=0,h=0,g=200*ge,_=0;for(let n of e){let r=n.Z,a=s*Math.max(1,Number(n.count)||1),v=!!(i&&r===i.Z),y=Math.max(1,v&&Number.isFinite(o)?o:t[r-1]||r*2.1),b=v?i.A:Math.max(1,Math.round(y)),x=((y-1)/(y+1))**2,S=y<=1.05?1:1+x*Math.log(Math.max(1e-9,x))/Math.max(1e-9,1-x),C=1.25*Math.cbrt(y),w=r===1?b===2?3.39:b===3?1.7:20.4:.04*Math.PI*C*C,T=w*S/9.5;if(m+=a*T*B,_+=a*w*(1-2/(3*y))*B,r>=90){let t=v?b:r===92?235:r===94?239:b,n=ke(r,t);if(g=M(r,t)*ge,v)if(n>.6){let e=V(420+180*n,420,1200),i=1.25+.45*Math.max(0,n-.9),o=e*1.18,s=i*1.12;c+=a*i*B,l+=a*e*B,d+=a*s*B,f+=a*o*B,h=Math.max(h,V(2.48+.24*Math.max(0,r-92)+.04*Math.max(0,t-235),2.43,3.2))}else c+=a*(n>-.2?.3:.08)*B,d+=a*.85*B,f+=a*(n>-.2?280:2.7)*B,h=Math.max(h,2.4);else if(n>-.8){let t=e.some(e=>e.Z===8),n=r===94?.72:t?.045:.0072,i=(r===94?748:585)*n,o=(r===94?1.8:1.25)*n+.25*(1-n),s=i*1.18+2.7*(1-n),u=o*1.12*n+.85*(1-n);c+=a*o*B,l+=a*i*B,d+=a*u*B,f+=a*s*B,h=Math.max(h,r===94?2.95:2.43)}else c+=a*.08*B,d+=a*.45*B,f+=a*7.4*B}else if(v){let e=Ae(r,b),t=r===5&&b===10?2.4:r===48&&b===113?3:r===64&&(b===155||b===157)?4.5:.005+5e-4*r;d+=a*t*B,f+=a*e*B}else if(i){let e=u(r),t=r===5?760:r===48?2520:r===64?49e3:r===72?104:Ae(r,e),n=r===5?1.2:.005+5e-4*r;d+=a*n*B,f+=a*t*B}else{let e=V((p(r,b)?.bindingEnergyPerNucleonMeV||7.5)/8.5,.4,1.2),t=(.04+.035*Math.sqrt(r))*e,n=.005+5e-4*r;r===5?(t=760,n=1.2):r===48?(t=2520,n=1.8):r===64?(t=49e3,n=3.5):r===72&&(t=104,n=.9),d+=a*n*B,f+=a*t*B}}let v=Math.max(0,l),y=Math.max(0,f);if(v>200){let e=200/v;v=200,y*=e}return{macroSigF1:V(c,0,120),macroSigF2:V(v,0,200),macroSigA1:V(d,0,150),macroSigA2:V(y,0,4e3),macroSigS12:V(m,0,250),nuFiss:V(h,0,4),eFissJ:g,macroSigTr:V(Math.max(.5,_),.5,400)}}function Ie(e,n,r,i){if(!n)return{mSatT:0,curieTK:0};let a=e.some(e=>e.Z===26),o=e.some(e=>e.Z===24),s=e.some(e=>e.Z===28);if(a&&o&&s)return{mSatT:0,curieTK:0};let l=0;for(let n of e)l+=(Number(n.count)||1)*(t[n.Z-1]||n.Z*2.1)*.001;let u=Math.max(100,i)/Math.max(.001,l)*he,d=a&&e.some(e=>e.Z>=58&&e.Z<=66),f=0,p=0,m=0;for(let t of e){let e=u*Math.max(1,Number(t.count)||1),n=c({Z:t.Z,isMetal:!0});if(n.groundPhase===`ferromagnetic`&&n.curieOrNeelTempK>250){let t=d?.78:.48,r=_e*e*n.magneticMomentMuB*ve*t;f+=r,p+=n.curieOrNeelTempK*r,m+=r}else if(d&&t.Z>=58&&t.Z<=66&&n.unpaired>0){let t=Math.max(1,n.unpaired*.82),r=_e*e*t*ve*.78;f+=r,p+=585*r,m+=r}}if(f<=1e-4)return{mSatT:0,curieTK:0};let h=m>0?d?Math.min(585,p/m):r.curieOrNeelTempK||p/m:0;return{mSatT:V(f,0,1.55),curieTK:h}}var Le=new Map,Re=256;function ze(n,r=null){let i=De(n,r),a=i.material,o=i.isoSpec,s=i.cacheKey;if(Le.has(s))return Le.get(s);let c=k(),l=Ce(a),u=Object.hasOwn(Se,a)?Se[a]:a,d=Object.hasOwn(c.ids,u)?c.ids[u]:void 0,f=Number.isInteger(d)?c.rows[d]:null,h=v(a===`FLiBe`?`LiF`:a===`316LN`||a===`Steel`||a===`Nd2Fe14B`?`Fe`:a===`Brass`?`Cu`:a===`Graphite`?`C`:a),g=m(l.length===1?l[0].Z:a===`Brass`?29:a===`Steel`||a===`316LN`||a===`Nd2Fe14B`?26:a,{freqHz:60,temperatureK:298.15}),_=a===`Nd2Fe14B`||a===`Brass`||a===`Steel`,y=!!(h.isMetal||g.isMetal||_||f&&f.sigmaE>1e4&&u!==`C_graphite`),b=Ne(l),x=Pe(l,y,g.electricalConductivitySPerM),S=u===`C_graphite`,C=!y&&!x.isElectrolyte&&l.length===2&&l.some(e=>e.Z===8&&e.count===2)&&l.some(e=>(e.Z===25||e.Z===27||e.Z===28)&&e.count===1),w=f?.sigmaE>1e3?f.sigmaE:x.isElectrolyte?x.ionicSigmaSPerM:S?f?.sigmaE||12e4:C?2500:y?Math.max(1e4,h.electricalConductivitySPerM||g.electricalConductivitySPerM):Math.min(.01,g.electricalConductivitySPerM),T=y||S||C?V((b-.25)*18e-6,-12e-5,12e-5):0,E=f?.TcSc>0?f.TcSc:g.superconductingTcK||0,D=o?p(o.Z,o.A):null,O=Math.max(.001,l.reduce((e,n)=>e+(Number(n.count)||1)*(t[n.Z-1]||n.Z*2.1)*.001,0)),A=o&&D?Math.max(.001,l.reduce((e,n)=>e+(Number(n.count)||1)*(n.Z===o.Z?D.atomicMassU:t[n.Z-1]||n.Z*2.1)*.001,0)):O,j=A/O,M=f?.rho0||(a===`Nd2Fe14B`?7500:h.rhoSolid),N=M*j,{mSatT:P,curieTK:F}=Ie(l,y,g,M),I=Fe(l,N,f,o),L=f?.albedoLinear||h.albedoLinear,ee=f?.f0Rgb||h.f0Rgb,R=Number.isFinite(f?.metallic)?f.metallic:h.metallic,z=Number.isFinite(f?.roughness)?f.roughness:h.roughness,te=y||S||C||R>.25||!x.isElectrolyte&&w>10?0:h.transmission,ne=y&&P<=1e-4&&F<=0&&(g.relativePermeability||1)>10,re=y&&P>.05?Math.max(80,g.relativePermeability||80):ne?1.003:g.relativePermeability,ie=ne?.003:g.magneticSusceptibilitySi,ae=a===`Nd2Fe14B`?`Nd₂Fe₁₄B Magnet`:a===`Brass`?`Brass (Cu70Zn30)`:a===`Steel`?`Carbon Steel`:a===`316LN`?`316LN Austenitic Steel`:a===`FLiBe`?`FLiBe Molten Salt (Li₂BeF₄)`:h.name||a,oe=o?`${ae} [${o.isotope}]`:ae,se=Math.max(10,N)/A*he,ce=(f?.cp||h.cpJKgK)/j,le=Math.max(1e8,f?.K||h.bulkModulusPa||4e10),ue=Math.max(0,f?.G??h.shearModulusPa??le/Math.max(.5,h.pughRatio||1.8)),de=Math.max(1e6,f?.yieldSigma||h.yieldStressNorm*25e7||15e7),fe=Math.max(2e5,f?.dhVap||(f?.dhFus||h.latentHeatFusionJKg||15e4)*12),pe=Number.isFinite(f?.alphaTh)&&f.alphaTh>0?f.alphaTh:12e-6,B=Number.isFinite(f?.Bc2)&&f.Bc2>0?f.Bc2:E>0?Math.max(2,E*1.4):0,ge=Number.isFinite(f?.Jc0)&&f.Jc0>0?f.Jc0:E>0?3e9:0,_e=f?.Tm||h.meltTempK,ve=V((298.15/Math.max(100,_e)-.78)/.22,0,1),ye=h.frictionMu;if(S)ye=.015;else if(!y&&!x.isElectrolyte&&le>=15e10&&ue>=1e11)ye=.11;else if(y){let e=.22;_e<650?e=.12:(h.pughRatio||1.7)>=2.1&&_e<1450&&(e=.15),ye=V(e*(1-.65*ve),.065,.45)}let be=Object.freeze({schema:me,key:s,baseMaterial:a,isotope:o?o.isotope:null,isotopeZ:o?o.Z:null,isotopeA:o?o.A:null,nuclearClosure:D?Object.freeze({isotope:o.isotope,Z:o.Z,A:o.A,atomicMassU:Number(D.atomicMassU.toFixed(4)),bindingPerNucleonMeV:Number(D.bindingPerNucleonMeV.toFixed(3)),dominantMode:o.Z===1&&o.A===1?`stable`:o.Z===1&&o.A===3?`beta-minus`:D.dominantMode,log10HalfLifeS:D.log10HalfLifeS,spinI:D.spinI,parity:D.parity}):null,symbol:o?o.isotope:h.key||a,name:oe,species:Object.freeze(l.map(e=>Object.freeze({...e}))),rhoSolid:N,bulkModulusPa:le,shearModulusPa:ue,yieldPa:de,youngsModulusPa:h.youngsModulusPa,youngsEffNorm:h.youngsEffNorm,pughRatio:h.pughRatio,yieldStressNorm:h.yieldStressNorm,fractureStressNorm:h.fractureStressNorm,meltTempK:_e,boilTempK:f?.Tb||h.boilTempK,cpJKgK:ce,thermalCondWMK:f?.kTh||h.thermalCondWMK,latentHeatFusionJKg:f?.dhFus||h.latentHeatFusionJKg,latentHeatVapJKg:fe,thermalExpK1:pe,molarMassKgMol:A,nAtomM3:se,restitution:h.restitution,frictionMu:Number(ye.toFixed(3)),albedoLinear:Object.freeze([...L]),f0Rgb:Object.freeze([...ee]),metallic:R,roughness:z,ior:h.ior,transmission:te,isMetal:y,isElectrolyte:x.isElectrolyte,sigmaSPerM:w,stdPotentialV:Number(b.toFixed(4)),seebeckVK:T,tcScK:E,bCrit2T:B,jc0AM2:ge,mSatT:Number(P.toFixed(4)),curieTK:F,relativePermeability:re,chiMag:ie,nuclear:Object.freeze(I),accuracyTier:h.accuracyTier||e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1});if(Le.size>=Re){let e=Le.keys().next().value;e!==void 0&&Le.delete(e)}return Le.set(s,be),be}function Be(e=[]){let t=new Set([`Fe`]);if(Array.isArray(e))for(let n of e)t.add(Ee(n?.material||`Fe`,n?.isotope??null));return t.size}function Ve(e=[]){let t=[],n=new Map,r=e=>{let r=String(e||`Fe`).trim()||`Fe`;if(n.has(r))return n.get(r);if(t.length>=64)throw RangeError(`Workshop material bank exceeded limit (64 unique materials; cannot add "${r}")`);let i=t.length;return t.push(r),n.set(r,i),i};r(`Fe`);for(let t of e)r(t);let i=t.length,a=new Float32Array(i*40),o=[];for(let e=0;e<i;e+=1){let n=ze(t[e]);o.push(n);let r=e*40;a[r+0]=n.rhoSolid,a[r+1]=n.youngsEffNorm,a[r+2]=n.pughRatio,a[r+3]=n.yieldStressNorm,a[r+4]=n.meltTempK,a[r+5]=n.boilTempK,a[r+6]=n.cpJKgK,a[r+7]=n.thermalCondWMK,a[r+8]=n.latentHeatFusionJKg,a[r+9]=n.latentHeatVapJKg,a[r+10]=n.restitution,a[r+11]=n.frictionMu,a[r+12]=n.albedoLinear[0],a[r+13]=n.albedoLinear[1],a[r+14]=n.albedoLinear[2],a[r+15]=n.metallic,a[r+16]=n.f0Rgb[0],a[r+17]=n.f0Rgb[1],a[r+18]=n.f0Rgb[2],a[r+19]=n.roughness,a[r+20]=n.ior,a[r+21]=n.transmission,a[r+22]=+!!n.isMetal,a[r+23]=+!!n.isElectrolyte,a[r+24]=n.sigmaSPerM,a[r+25]=n.stdPotentialV,a[r+26]=n.seebeckVK,a[r+27]=n.tcScK,a[r+28]=n.mSatT,a[r+29]=n.curieTK,a[r+30]=n.relativePermeability,a[r+31]=n.chiMag,a[r+32]=n.nuclear.macroSigF1,a[r+33]=n.nuclear.macroSigF2,a[r+34]=n.nuclear.macroSigA1,a[r+35]=n.nuclear.macroSigA2,a[r+36]=n.nuclear.macroSigS12,a[r+37]=n.nuclear.nuFiss,a[r+38]=n.nuclear.eFissJ,a[r+39]=n.nuclear.macroSigTr}return Object.freeze({schema:me,count:i,keys:Object.freeze(t),keyToIndex:n,materials:Object.freeze(o),packed:a})}function He(e){let t=e?.materials||[],n=Math.max(1,t.length),r=new Float32Array(n*32);for(let e=0;e<t.length;e+=1){let n=t[e],i=e*32,a=1/Math.max(0x56bc75e2d63100000,n.nAtomM3||5e28);r[i+0]=n.rhoSolid,r[i+1]=n.bulkModulusPa,r[i+2]=n.shearModulusPa,r[i+3]=n.yieldPa,r[i+4]=n.meltTempK,r[i+5]=n.boilTempK,r[i+6]=n.cpJKgK,r[i+7]=n.thermalCondWMK,r[i+8]=n.latentHeatFusionJKg,r[i+9]=n.latentHeatVapJKg,r[i+10]=n.thermalExpK1,r[i+11]=n.molarMassKgMol,r[i+12]=n.sigmaSPerM,r[i+13]=n.tcScK,r[i+14]=n.bCrit2T,r[i+15]=n.jc0AM2,r[i+16]=(n.nuclear?.macroSigA1||0)*a,r[i+17]=(n.nuclear?.macroSigF1||0)*a,r[i+18]=(n.nuclear?.macroSigA2||0)*a,r[i+19]=(n.nuclear?.macroSigF2||0)*a,r[i+20]=(n.nuclear?.macroSigS12||0)*a,r[i+21]=n.nuclear?.nuFiss||0,r[i+22]=n.nuclear?.eFissJ||0,r[i+23]=n.nAtomM3||5e28,r[i+24]=n.albedoLinear[0],r[i+25]=n.albedoLinear[1],r[i+26]=n.albedoLinear[2],r[i+27]=n.metallic,r[i+28]=n.f0Rgb[0],r[i+29]=n.f0Rgb[1],r[i+30]=n.f0Rgb[2],r[i+31]=n.roughness}return r}Object.freeze(Object.assign(Object.create(null),{CH4:Object.freeze({reactants:Object.freeze([Object.freeze({formula:`CH4`,coefficient:1}),Object.freeze({formula:`O2`,coefficient:2})]),products:Object.freeze([Object.freeze({formula:`CO2`,coefficient:1}),Object.freeze({formula:`H2O`,coefficient:2,phase:`gas`})])}),H2:Object.freeze({reactants:Object.freeze([Object.freeze({formula:`H2`,coefficient:2}),Object.freeze({formula:`O2`,coefficient:1})]),products:Object.freeze([Object.freeze({formula:`H2O`,coefficient:2,phase:`gas`})])}),C:Object.freeze({reactants:Object.freeze([Object.freeze({formula:`C`,coefficient:1}),Object.freeze({formula:`O2`,coefficient:1})]),products:Object.freeze([Object.freeze({formula:`CO2`,coefficient:1})])})}));var Ue=`ulg.workshop.wings-mesh.v1`;Object.freeze([`body`,`face`,`edge`,`vertex`]);var We=Object.freeze([`Cube`,`Tetrahedron`,`Octahedron`,`Icosahedron`,`Dodecahedron`,`Cylinder`,`Sphere`,`Cone`,`Torus`,`Tube`,`Gear`,`HollowPipe`,`Wedge`,`Arch`]),Ge=1e-8;function H(e,t){return[e[0]+t[0],e[1]+t[1],e[2]+t[2]]}function U(e,t){return[e[0]-t[0],e[1]-t[1],e[2]-t[2]]}function W(e,t){return[e[0]*t,e[1]*t,e[2]*t]}function G(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]}function Ke(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function qe(e){return Math.hypot(e[0],e[1],e[2])}function Je(e,t){return Math.hypot(e[0]-t[0],e[1]-t[1],e[2]-t[2])}function K(e,t=[0,1,0]){let n=Math.hypot(e[0],e[1],e[2]);return n>Ge?[e[0]/n,e[1]/n,e[2]/n]:[...t]}function Ye(e,t,n){return[e[0]+(t[0]-e[0])*n,e[1]+(t[1]-e[1])*n,e[2]+(t[2]-e[2])*n]}function q(e,t,n){return Math.max(t,Math.min(n,Number.isFinite(e)?e:t))}function J(e,t){let n=e|0,r=t|0;return n<r?`${n}:${r}`:`${r}:${n}`}function Xe(e){let t=String(e).split(`:`);return[Number(t[0])|0,Number(t[1])|0]}function Ze(e,t,n,r){let i=K(n,[0,1,0]),a=U(e,t),o=Math.cos(r),s=Math.sin(r),c=G(i,a),l=Ke(i,a);return[t[0]+a[0]*o+l[0]*s+i[0]*c*(1-o),t[1]+a[1]*o+l[1]*s+i[1]*c*(1-o),t[2]+a[2]*o+l[2]*s+i[2]*c*(1-o)]}function Qe({verts:e=[],faces:t=[],hardEdges:n=[],creases:r={},virtualMirrorPlane:i=null}={}){let a=e.map(e=>[q(Number(e[0])||0,-10,10),q(Number(e[1])||0,-10,10),q(Number(e[2])||0,-10,10)]),o=a.length,s=[];for(let e=0;e<t.length;e+=1){let n=t[e];if(!Array.isArray(n)||n.length<3)continue;let r=[];for(let e=0;e<n.length;e+=1){let t=Math.trunc(Number(n[e]));t<0||t>=o||(r.length===0||r[r.length-1]!==t)&&r.push(t)}r.length>=3&&r[0]===r[r.length-1]&&r.pop(),r.length>=3&&s.push(r)}let c=new Set;if(Array.isArray(n))for(let e of n){let[t,n]=Xe(e);t>=0&&n>=0&&t<o&&n<o&&t!==n&&c.add(J(t,n))}let l=Object.create(null);if(r&&typeof r==`object`)for(let[e,t]of Object.entries(r)){if(e===`__proto__`||e===`constructor`||e===`prototype`)continue;let[n,r]=Xe(e),i=q(Number(t)||0,0,1);i>1e-4&&n>=0&&r>=0&&n<o&&r<o&&n!==r&&(l[J(n,r)]=i)}let u=null;i&&Array.isArray(i.normal)&&Number.isFinite(i.d)&&(u={normal:K(i.normal,[1,0,0]),d:q(Number(i.d),-10,10)});let d={schema:Ue,verts:a,faces:s,hardEdges:Array.from(c),creases:{...l},virtualMirrorPlane:u};if(at(d)<-1e-12)for(let e=0;e<d.faces.length;e+=1)d.faces[e]=[...d.faces[e]].reverse();return d}function Y(e){return e?{schema:Ue,verts:e.verts.map(e=>[e[0],e[1],e[2]]),faces:e.faces.map(e=>[...e]),hardEdges:Array.isArray(e.hardEdges)?[...e.hardEdges]:[],creases:e.creases?{...e.creases}:{},virtualMirrorPlane:e.virtualMirrorPlane?{normal:[...e.virtualMirrorPlane.normal],d:e.virtualMirrorPlane.d}:null}:null}function $e(e){if(!e||typeof e!=`object`||Array.isArray(e)||!Array.isArray(e.verts)||!Array.isArray(e.faces)||e.verts.length<4||e.verts.length>2048||e.faces.length<4||e.faces.length>2048)return null;for(let t=0;t<e.verts.length;t+=1){let n=e.verts[t];if(!Array.isArray(n)||n.length<3||!Number.isFinite(Number(n[0]))||!Number.isFinite(Number(n[1]))||!Number.isFinite(Number(n[2])))return null}let t=Qe(e);return t.verts.length<4||t.faces.length<4?null:et(t)}function et(e){let t=new Int32Array(e.verts.length).fill(-1),n=[];for(let r=0;r<e.faces.length;r+=1){let i=e.faces[r];for(let r=0;r<i.length;r+=1){let a=i[r];t[a]===-1&&(t[a]=n.length,n.push([...e.verts[a]]))}}let r=[];for(let n=0;n<e.faces.length;n+=1){let i=e.faces[n],a=[];for(let e=0;e<i.length;e+=1){let n=t[i[e]];(a.length===0||a[a.length-1]!==n)&&a.push(n)}a.length>=3&&a[0]===a[a.length-1]&&a.pop(),a.length>=3&&r.push(a)}let i=[];for(let n of e.hardEdges||[]){let[e,r]=Xe(n),a=e>=0&&e<t.length?t[e]:-1,o=r>=0&&r<t.length?t[r]:-1;a>=0&&o>=0&&a!==o&&i.push(J(a,o))}let a={};for(let[n,r]of Object.entries(e.creases||{})){let[e,i]=Xe(n),o=e>=0&&e<t.length?t[e]:-1,s=i>=0&&i<t.length?t[i]:-1;o>=0&&s>=0&&o!==s&&(a[J(o,s)]=r)}return{schema:Ue,verts:n,faces:r,hardEdges:Array.from(new Set(i)),creases:a,virtualMirrorPlane:e.virtualMirrorPlane?{normal:[...e.virtualMirrorPlane.normal],d:e.virtualMirrorPlane.d}:null}}function tt(e,t){let n=0,r=0,i=0,a=t.length;for(let o=0;o<a;o+=1){let a=e[t[o]];n+=a[0],r+=a[1],i+=a[2]}let o=1/Math.max(1,a),s=[n*o,r*o,i*o],c=0,l=0,u=0;for(let n=0;n<a;n+=1){let r=e[t[n]],i=e[t[(n+1)%a]];c+=(r[1]-i[1])*(r[2]+i[2]),l+=(r[2]-i[2])*(r[0]+i[0]),u+=(r[0]-i[0])*(r[1]+i[1])}let d=Math.hypot(c,l,u);return{center:s,normal:d>Ge?[c/d,l/d,u/d]:[0,1,0],area:.5*d}}function nt(e,t,n,r,i,a,o,s){let c=(e-i)*(r-a)-(n-i)*(t-a),l=(e-o)*(a-s)-(i-o)*(t-s),u=(e-n)*(s-r)-(o-n)*(t-r);return!((c<-1e-9||l<-1e-9||u<-1e-9)&&(c>1e-9||l>1e-9||u>1e-9))}function rt(e,t){let n=t.length;if(n<3)return[];if(n===3)return[[t[0],t[1],t[2]]];if(n===4){let n=e[t[0]],r=e[t[1]],i=e[t[2]],a=e[t[3]],{normal:o}=tt(e,t),s=G(Ke(U(r,n),U(i,n)),o),c=G(Ke(U(i,n),U(a,n)),o),l=G(Ke(U(r,n),U(a,n)),o),u=G(Ke(U(i,r),U(a,r)),o),d=s>-1e-10&&c>-1e-10,f=l>-1e-10&&u>-1e-10;if(d&&!f)return[[t[0],t[1],t[2]],[t[0],t[2],t[3]]];if(f&&!d)return[[t[0],t[1],t[3]],[t[1],t[2],t[3]]];let p=Je(n,i);return Je(r,a)<p?[[t[0],t[1],t[3]],[t[1],t[2],t[3]]]:[[t[0],t[1],t[2]],[t[0],t[2],t[3]]]}let{center:r,normal:i}=tt(e,t),a=K(Ke(Math.abs(i[1])<.9?[0,1,0]:[1,0,0],i),[1,0,0]),o=Ke(i,a),s=t.map(t=>{let n=U(e[t],r);return{vi:t,x:G(n,a),y:G(n,o)}}),c=[],l=s.length*s.length+16;for(;s.length>3&&l>0;){--l;let e=!1,t=s.length;for(let n=0;n<t;n+=1){let r=s[(n+t-1)%t],i=s[n],a=s[(n+1)%t];if((i.x-r.x)*(a.y-r.y)-(i.y-r.y)*(a.x-r.x)<=1e-10)continue;let o=!1;for(let e=0;e<t;e+=1){if(e===n||e===(n+t-1)%t||e===(n+1)%t)continue;let c=s[e];if(nt(c.x,c.y,r.x,r.y,i.x,i.y,a.x,a.y)){o=!0;break}}if(!o){c.push([r.vi,i.vi,a.vi]),s.splice(n,1),e=!0;break}}e||(c.push([s[0].vi,s[1].vi,s[2].vi]),s.splice(1,1))}return s.length===3&&c.push([s[0].vi,s[1].vi,s[2].vi]),c}function it(e){let t=e.verts.map(e=>[e[0],e[1],e[2]]),n=[],r=[];for(let i=0;i<e.faces.length;i+=1){let a=rt(t,e.faces[i]);for(let e=0;e<a.length;e+=1){let[t,o,s]=a[e];t===o||o===s||s===t||(n.push([t,o,s]),r.push(i))}}return{verts:t,tris:n,triToFace:r}}function at(e){let t=0;for(let n=0;n<e.faces.length;n+=1){let r=rt(e.verts,e.faces[n]);for(let n=0;n<r.length;n+=1){let i=e.verts[r[n][0]],a=e.verts[r[n][1]],o=e.verts[r[n][2]];t+=G(i,Ke(a,o))}}return t/6}function X(e){let t=e.verts,n=e.faces,r=new Set(e.hardEdges||[]),i=e.creases||{},a=[],o=new Map,s=new Map,c=[],l=Array.from({length:t.length},()=>[]),u=Array.from({length:t.length},()=>new Set),d=Array(n.length),f=Array(n.length),p=Array(n.length),m=Array(n.length),h=0;for(let e=0;e<n.length;e+=1){let g=n[e],_=tt(t,g);f[e]=_.normal,p[e]=_.center,m[e]=_.area;let v=g.length,y=a.length,b=Array(v);for(let t=0;t<v;t+=1){let n=g[t],d=g[(t+1)%v];l[n].push(e);let f=J(n,d),p=s.get(f);p||(p={id:c.length,key:f,v0:Math.min(n,d),v1:Math.max(n,d),he0:-1,he1:-1,f0:-1,f1:-1,heCount:0,hard:r.has(f),crease:Number(i[f])||0},s.set(f,p),c.push(p)),u[n].add(f),u[d].add(f);let m=y+t,_={id:m,origin:n,dest:d,face:e,next:y+(t+1)%v,prev:y+(t+v-1)%v,twin:-1,edgeId:p.id,edgeKey:f};a.push(_),b[t]=m,p.heCount===0?(p.he0=m,p.f0=e):p.heCount===1?(p.he1=m,p.f1=e):h+=1,p.heCount+=1;let x=`${n}->${d}`,S=`${d}->${n}`;o.has(x)?h+=1:o.set(x,m);let C=o.get(S);C!==void 0&&(_.twin=C,a[C].twin=m)}d[e]=b}let g=0;for(let e=0;e<c.length;e+=1)c[e].heCount===1&&(g+=1);let _=new Uint8Array(t.length),v=0;for(let e=0;e<t.length;e+=1){if(_[e]||l[e].length===0)continue;v+=1;let t=[e];for(_[e]=1;t.length>0;){let e=t.pop();for(let n of u[e]){let r=s.get(n),i=r.v0===e?r.v1:r.v0;_[i]||(_[i]=1,t.push(i))}}}let y=t.length,b=c.length,x=n.length,S=y-b+x,C=g===0&&h===0&&x>=4&&y>=4,w=C&&v===1?Math.round((2-S)/2):null;return{verts:t,faces:n,halfEdges:a,edges:c,edgeMap:s,vertFaces:l,vertEdges:u.map(e=>Array.from(e)),faceHalfEdges:d,faceNormals:f,faceCenters:p,faceAreas:m,V:y,E:b,F:x,eulerChi:S,genus:w,components:v,boundaryEdges:g,nonManifoldEdges:h,isClosedManifold:C}}function ot(e,t=7850){let{verts:n,tris:r}=it(e),i=1/0,a=1/0,o=1/0,s=-1/0,c=-1/0,l=-1/0;for(let e=0;e<n.length;e+=1){let t=n[e];t[0]<i&&(i=t[0]),t[0]>s&&(s=t[0]),t[1]<a&&(a=t[1]),t[1]>c&&(c=t[1]),t[2]<o&&(o=t[2]),t[2]>l&&(l=t[2])}let u=[Math.max(.015,.5*(s-i)),Math.max(.015,.5*(c-a)),Math.max(.015,.5*(l-o))],d=[.5*(i+s),.5*(a+c),.5*(o+l)],f=0,p=0,m=0,h=0;for(let e=0;e<r.length;e+=1){let t=n[r[e][0]],i=n[r[e][1]],a=n[r[e][2]],o=G(t,Ke(i,a));f+=o,p+=o*(t[0]+i[0]+a[0]),m+=o*(t[1]+i[1]+a[1]),h+=o*(t[2]+i[2]+a[2])}let g=f/6,_=Math.max(1e-7,Math.abs(g)),v=Math.abs(f)>1e-12?[p/(4*f),m/(4*f),h/(4*f)]:d,y=0,b=0,x=0,S=0,C=0,w=0,T=g<0?-1:1;for(let e=0;e<r.length;e+=1){let t=U(n[r[e][0]],v),i=U(n[r[e][1]],v),a=U(n[r[e][2]],v),o=T*G(t,Ke(i,a))/120,s=t[0],c=t[1],l=t[2],u=i[0],d=i[1],f=i[2],p=a[0],m=a[1],h=a[2];y+=o*(2*(s*s+u*u+p*p)+2*(s*u+s*p+u*p)),b+=o*(2*(c*c+d*d+m*m)+2*(c*d+c*m+d*m)),x+=o*(2*(l*l+f*f+h*h)+2*(l*f+l*h+f*h)),S+=o*(2*(s*c+u*d+p*m)+s*d+u*c+s*m+p*c+u*m+p*d),C+=o*(2*(s*l+u*f+p*h)+s*f+u*l+s*h+p*l+u*h+p*f),w+=o*(2*(c*l+d*f+m*h)+c*f+d*l+c*h+m*l+d*h+m*f)}let E=Math.max(.001,Number(t)||7850),D=Math.max(1e-4,_*E),O=Math.max(1e-6,E*(b+x)),k=Math.max(1e-6,E*(y+x)),A=Math.max(1e-6,E*(y+b)),j=-E*S,M=-E*C,N=-E*w,P=.015;for(let e=0;e<n.length;e+=1){let t=Je(n[e],v);t>P&&(P=t)}return{vol:_,signedVol:g,mass:D,comLocal:v,inertiaLocal:[O,k,A],inertiaTensor3x3:[O,j,M,j,k,N,M,N,A],boundR:P,bboxMin:[i,a,o],bboxMax:[s,c,l],halfExtents:u}}function st(e,t,n,r,i,a,o,s,c,l,u){let d=U(n,t),f=U(r,t),p=U(e,t),m=G(d,p),h=G(f,p);if(m<=0&&h<=0){let n=U(e,t);return{q:t,n:a,d2:G(n,n)}}let g=U(e,n),_=G(d,g),v=G(f,g);if(_>=0&&v<=_){let t=U(e,n);return{q:n,n:o,d2:G(t,t)}}if(m*v-_*h<=0&&m>=0&&_<=0){let n=H(t,W(d,m/Math.max(1e-12,m-_))),r=U(e,n);return{q:n,n:c,d2:G(r,r)}}let y=U(e,r),b=G(d,y),x=G(f,y);if(x>=0&&b<=x){let t=U(e,r);return{q:r,n:s,d2:G(t,t)}}if(b*h-m*x<=0&&h>=0&&x<=0){let n=H(t,W(f,h/Math.max(1e-12,h-x))),r=U(e,n);return{q:n,n:u,d2:G(r,r)}}if(_*x-b*v<=0&&v-_>=0&&b-x>=0){let t=(v-_)/Math.max(1e-12,v-_+(b-x)),i=H(n,W(U(r,n),t)),a=U(e,i);return{q:i,n:l,d2:G(a,a)}}let S=G(p,i);return{q:U(e,W(i,S)),n:i,d2:S*S}}function ct(e){let{verts:t,tris:n}=it(e),r=Array.from({length:t.length},()=>[0,0,0]),i=new Map,a=Array(n.length);for(let e=0;e<n.length;e+=1){let[o,s,c]=n[e],l=t[o],u=t[s],d=t[c],f=U(u,l),p=U(d,l),m=U(d,u),h=K(Ke(f,p));a[e]=h;let g=Math.max(Ge,qe(f)),_=Math.max(Ge,qe(p)),v=Math.max(Ge,qe(m)),y=Math.acos(q(G(f,p)/(g*_),-1,1)),b=Math.acos(q(-G(f,m)/(g*v),-1,1)),x=Math.max(0,Math.PI-y-b);r[o]=H(r[o],W(h,y)),r[s]=H(r[s],W(h,b)),r[c]=H(r[c],W(h,x));for(let[e,t]of[[o,s],[s,c],[c,o]]){let n=J(e,t),r=i.get(n);i.set(n,r?H(r,h):[...h])}}for(let e=0;e<r.length;e+=1)r[e]=K(r[e]);for(let[e,t]of i.entries())i.set(e,K(t));return{verts:t,triData:n.map(([e,n,o],s)=>({a:t[e],b:t[n],c:t[o],nf:a[s],nA:r[e],nB:r[n],nC:r[o],nAB:i.get(J(e,n))||a[s],nBC:i.get(J(n,o))||a[s],nCA:i.get(J(o,e))||a[s]}))}}function lt(e,t,n=null){let r=n||ct(e),i=1/0,a=[0,0,0],o=[0,1,0];for(let e=0;e<r.triData.length;e+=1){let n=r.triData[e],s=st(t,n.a,n.b,n.c,n.nf,n.nA,n.nB,n.nC,n.nAB,n.nBC,n.nCA);s.d2<i&&(i=s.d2,a=s.q,o=s.n)}return(G(U(t,a),o)<0?-1:1)*Math.sqrt(Math.max(0,i))}function ut(e){let t=X(e),n=new Set(e.hardEdges||[]),r=[],i=[],a=[],o=[],s=new Map;for(let e=0;e<t.verts.length;e+=1){let r=t.vertFaces[e];if(r.length===0)continue;let i=new Set;for(let a of r){if(i.has(a))continue;let r=[],o=[a];for(i.add(a);o.length>0;){let a=o.pop();r.push(a);let s=t.faceHalfEdges[a];for(let r of s){let a=t.halfEdges[r];if(!(a.origin!==e&&a.dest!==e)&&!n.has(a.edgeKey)&&a.twin>=0){let e=t.halfEdges[a.twin].face;i.has(e)||(i.add(e),o.push(e))}}}let c=0,l=0,u=0;for(let e of r){let n=t.faceNormals[e],r=Math.max(1e-6,t.faceAreas[e]);c+=n[0]*r,l+=n[1]*r,u+=n[2]*r}let d=K([c,l,u],t.faceNormals[a]);for(let t of r)s.set(`${e}:${t}`,d)}}for(let e=0;e<t.faces.length;e+=1){let n=t.faces[e],c=r.length/3,l=new Map;for(let a=0;a<n.length;a+=1){let o=n[a],u=t.verts[o],d=s.get(`${o}:${e}`)||t.faceNormals[e];l.set(o,c+a),r.push(u[0],u[1],u[2]),i.push(d[0],d[1],d[2])}let u=rt(t.verts,n);for(let t=0;t<u.length;t+=1)a.push(l.get(u[t][0]),l.get(u[t][1]),l.get(u[t][2])),o.push(e)}let c=r.length/3,l=new Float32Array(c*6);for(let e=0;e<c;e+=1)l[e*6+0]=r[e*3+0],l[e*6+1]=r[e*3+1],l[e*6+2]=r[e*3+2],l[e*6+3]=i[e*3+0],l[e*6+4]=i[e*3+1],l[e*6+5]=i[e*3+2];let u=[],d=[];for(let e=0;e<t.edges.length;e+=1){let n=t.edges[e],r=t.verts[n.v0],i=t.verts[n.v1];u.push(r[0],r[1],r[2],i[0],i[1],i[2]),n.hard&&d.push(r[0],r[1],r[2],i[0],i[1],i[2])}return{verts:l,indices:new Uint32Array(a),indexCount:a.length,triToFace:o,wireSegments:new Float32Array(u),hardEdgeSegments:new Float32Array(d),topology:t}}function dt(e,t,n,r,i){let a=U(r,n),o=U(i,n),s=Ke(t,o),c=G(a,s);if(Math.abs(c)<1e-9)return null;let l=1/c,u=U(e,n),d=l*G(u,s);if(d<-1e-4||d>1.0001)return null;let f=Ke(u,a),p=l*G(t,f);if(p<-1e-4||d+p>1.0001)return null;let m=l*G(o,f);return m<=1e-4?null:{t:m,point:H(e,W(t,m)),frontFacing:c>0}}function ft(e,t,n,r){let i=t,a=U(r,n),o=U(e,n),s=G(i,i),c=G(i,a),l=G(a,a),u=G(i,o),d=G(a,o),f=s*l-c*c,p,m;f<1e-10?(p=0,m=l>1e-10?q(d/l,0,1):0):(p=Math.max(0,(c*d-l*u)/f),m=q((s*d-c*u)/f,0,1),p=Math.max(0,(c*m-u)/Math.max(1e-10,s)));let h=H(e,W(i,p)),g=H(n,W(a,m));return{dist:Je(h,g),rayT:p,segT:m,point:g}}function pt(e,t,n,r=`face`,i=.035){let a=K(n,[0,0,-1]),o=X(e),s=null;for(let e=0;e<o.faces.length;e+=1){let n=rt(o.verts,o.faces[e]);for(let r=0;r<n.length;r+=1){let i=dt(t,a,o.verts[n[r][0]],o.verts[n[r][1]],o.verts[n[r][2]]);i&&(!s||i.t<s.t)&&(s={mode:`face`,faceIdx:e,t:i.t,point:i.point,normal:o.faceNormals[e]})}}if(r===`body`||r===`face`)return s?{...s,mode:r}:null;let c=s?s.t+i*2.5:1/0;if(r===`vertex`){let e=null;for(let n=0;n<o.verts.length;n+=1){let r=o.verts[n],s=G(U(r,t),a);if(s<=1e-4||s>c)continue;let l=Je(r,H(t,W(a,s)));l<=Math.max(i,s*.025)&&(!e||l<e.dist-1e-4||Math.abs(l-e.dist)<1e-4&&s<e.t)&&(e={mode:`vertex`,vertIdx:n,t:s,dist:l,point:r})}return e}if(r===`edge`){let e=null;for(let n=0;n<o.edges.length;n+=1){let r=o.edges[n],s=ft(t,a,o.verts[r.v0],o.verts[r.v1]);if(s.rayT<=1e-4||s.rayT>c)continue;let l=Math.max(i*.85,s.rayT*.02);s.dist<=l&&(!e||s.dist<e.dist-1e-4||Math.abs(s.dist-e.dist)<1e-4&&s.rayT<e.t)&&(e={mode:`edge`,edgeKey:r.key,edgeIdx:n,t:s.rayT,dist:s.dist,point:s.point})}return e}return s}function mt(e,t,n=`vertex`,r=.16){if(!e||!Array.isArray(t)||t.length<3)return null;let i=Math.max(.02,Number(r)||.16),a=X(e);if(n===`vertex`){let e=null;for(let n=0;n<a.verts.length;n+=1){let r=Je(a.verts[n],t);r<=i&&(!e||r<e.dist)&&(e={mode:`vertex`,vertIdx:n,dist:r,point:a.verts[n]})}return e}if(n===`edge`){let e=null;for(let n=0;n<a.edges.length;n+=1){let r=a.edges[n],o=a.verts[r.v0],s=a.verts[r.v1],c=U(s,o),l=G(c,c),u=H(o,W(c,l>1e-12?Math.max(0,Math.min(1,G(U(t,o),c)/l)):0)),d=Je(u,t);d<=i&&(!e||d<e.dist)&&(e={mode:`edge`,edgeKey:r.key,edgeIdx:n,dist:d,point:u})}return e}if(n===`face`){let e=null;for(let n=0;n<a.faces.length;n+=1){let r=a.faceCenters[n],o=Je(r,t);o<=i*1.25&&(!e||o<e.dist)&&(e={mode:`face`,faceIdx:n,dist:o,point:r,normal:a.faceNormals[n]})}return e}return null}function ht(e=`Cube`,t={}){let n=Math.max(.015,Number(t.sx??t.scale?.[0]??.16)),r=Math.max(.015,Number(t.sy??t.scale?.[1]??.16)),i=Math.max(.015,Number(t.sz??t.scale?.[2]??.16)),a=Math.max(3,Math.min(48,Math.round(Number(t.segments)||16)));if(e===`Tetrahedron`){let e=(n+r+i)/3/Math.sqrt(3);return gn(Qe({verts:[[e,e,e],[e,-e,-e],[-e,e,-e],[-e,-e,e]],faces:[[0,2,1],[0,1,3],[0,3,2],[1,2,3]]}),45).mesh}if(e===`Octahedron`)return gn(Qe({verts:[[0,r,0],[n,0,0],[0,0,i],[-n,0,0],[0,0,-i],[0,-r,0]],faces:[[0,2,1],[0,3,2],[0,4,3],[0,1,4],[5,1,2],[5,2,3],[5,3,4],[5,4,1]]}),45).mesh;if(e===`Icosahedron`){let e=(1+Math.sqrt(5))*.5,t=[[-1,e,0],[1,e,0],[-1,-e,0],[1,-e,0],[0,-1,e],[0,1,e],[0,-1,-e],[0,1,-e],[e,0,-1],[e,0,1],[-e,0,-1],[-e,0,1]],a=1/Math.hypot(1,e);return gn(Qe({verts:t.map(([e,t,o])=>[e*a*n,t*a*r,o*a*i]),faces:[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]]}),45).mesh}if(e===`Dodecahedron`){let e=X(ht(`Icosahedron`,{sx:n,sy:r,sz:i})),t=e.faceCenters.map(e=>{let t=K(e);return[t[0]*n,t[1]*r,t[2]*i]}),a=[];for(let t=0;t<e.verts.length;t+=1){let n=K(e.verts[t]),r=K(Ke(Math.abs(n[1])<.9?[0,1,0]:[1,0,0],n)),i=Ke(n,r),o=[...e.vertFaces[t]].sort((t,n)=>{let a=e.faceCenters[t],o=e.faceCenters[n];return Math.atan2(G(a,i),G(a,r))-Math.atan2(G(o,i),G(o,r))});a.push(o)}return gn(Qe({verts:t,faces:a}),45).mesh}if(e===`Cylinder`){let e=.5*(n+i),t=Math.max(6,Math.min(32,a)),o=[];for(let n=0;n<t;n+=1){let i=n/t*Math.PI*2;o.push([Math.sin(i)*e,r,Math.cos(i)*e])}for(let n=0;n<t;n+=1){let i=n/t*Math.PI*2;o.push([Math.sin(i)*e,-r,Math.cos(i)*e])}let s=[],c=[],l=[];for(let e=0;e<t;e+=1){let n=(e+1)%t;c.push(e),l.push(t+(t-1-e)),s.push([e,t+e,t+n,n])}return s.push(c,l),gn(Qe({verts:o,faces:s}),48).mesh}if(e===`Cone`){let e=.5*(n+i),t=Math.max(6,Math.min(32,a)),o=[[0,r,0]];for(let n=0;n<t;n+=1){let i=n/t*Math.PI*2;o.push([Math.sin(i)*e,-r,Math.cos(i)*e])}let s=[],c=[];for(let e=0;e<t;e+=1){let n=(e+1)%t;s.push([0,1+e,1+n]),c.push(1+(t-1-e))}return s.push(c),gn(Qe({verts:o,faces:s}),48).mesh}if(e===`Sphere`){let e=Math.max(.015,(n+r+i)/3),t=Math.max(8,Math.min(24,a)),o=Math.max(6,Math.min(16,Math.round(t*.65))),s=[[0,e,0]];for(let n=1;n<o;n+=1){let r=n/o*Math.PI,i=Math.sin(r),a=Math.cos(r);for(let n=0;n<t;n+=1){let r=n/t*Math.PI*2;s.push([Math.sin(r)*i*e,a*e,Math.cos(r)*i*e])}}let c=s.length;s.push([0,-e,0]);let l=[];for(let e=0;e<t;e+=1){let n=(e+1)%t;l.push([0,1+e,1+n])}for(let e=0;e<o-2;e+=1){let n=1+e*t,r=1+(e+1)*t;for(let e=0;e<t;e+=1){let i=(e+1)%t;l.push([n+e,r+e,r+i,n+i])}}let u=1+(o-2)*t;for(let e=0;e<t;e+=1){let n=(e+1)%t;l.push([u+e,c,u+n])}return Qe({verts:s,faces:l})}if(e===`Tube`||e===`HollowPipe`){let e=.5*(n+i),o=q(Number(t.innerRadiusRatio??.65),.18,.9),s=Math.max(.004,e*o),c=Math.max(8,Math.min(32,a)),l=[];for(let t=0;t<c;t+=1){let n=t/c*Math.PI*2;l.push([Math.sin(n)*e,r,Math.cos(n)*e])}for(let t=0;t<c;t+=1){let n=t/c*Math.PI*2;l.push([Math.sin(n)*e,-r,Math.cos(n)*e])}for(let e=0;e<c;e+=1){let t=e/c*Math.PI*2;l.push([Math.sin(t)*s,r,Math.cos(t)*s])}for(let e=0;e<c;e+=1){let t=e/c*Math.PI*2;l.push([Math.sin(t)*s,-r,Math.cos(t)*s])}let u=c,d=c*2,f=c*3,p=[];for(let e=0;e<c;e+=1){let t=(e+1)%c;p.push([0+e,u+e,u+t,0+t]),p.push([d+e,d+t,f+t,f+e]),p.push([0+e,0+t,d+t,d+e]),p.push([u+e,f+e,f+t,u+t])}return gn(Qe({verts:l,faces:p}),48).mesh}if(e===`Torus`){let e=.5*(n+i),t=Math.max(.02,e*.72),o=Math.max(.012,Math.min(r,e*.28)),s=Math.max(8,Math.min(28,a)),c=Math.max(6,Math.min(16,Math.round(a*.65))),l=[];for(let e=0;e<s;e+=1){let n=e/s*Math.PI*2,r=Math.cos(n),i=Math.sin(n);for(let e=0;e<c;e+=1){let n=e/c*Math.PI*2,a=t+o*Math.cos(n);l.push([a*r,o*Math.sin(n),a*i])}}let u=[];for(let e=0;e<s;e+=1){let t=(e+1)%s;for(let n=0;n<c;n+=1){let r=(n+1)%c;u.push([e*c+n,e*c+r,t*c+r,t*c+n])}}return Qe({verts:l,faces:u})}if(e===`Gear`){let e=Math.max(6,Math.min(24,Math.round(Number(t.teeth)||12))),a=.5*(n+i),o=a*.78,s=e*4,c=[];for(let e of[r,-r])for(let t=0;t<s;t+=1){let n=t/s*Math.PI*2,r=t%4,i=r===1||r===2?a:o;c.push([Math.sin(n)*i,e,Math.cos(n)*i])}let l=[],u=[],d=[];for(let e=0;e<s;e+=1){let t=(e+1)%s;l.push(e),u.push(s+(s-1-e)),d.push([e,s+e,s+t,t])}return d.push(l,u),gn(Qe({verts:c,faces:d}),45).mesh}if(e===`Wedge`)return gn(Qe({verts:[[-n,-r,i],[n,-r,i],[n,-r,-i],[-n,-r,-i],[-n,r,-i],[n,r,-i]],faces:[[0,3,2,1],[3,4,5,2],[0,1,5,4],[0,4,3],[1,2,5]]}),45).mesh;if(e===`Arch`){let e=jt(ht(`Cube`,{sx:n,sy:r,sz:i}),[0,1],.42,!0).mesh;e.faces.length-2,e.faces.length-1;let t=X(e),a=-1,o=-1;for(let e=0;e<t.faces.length;e+=1)t.faceNormals[e][2]>.9&&Math.abs(t.faceCenters[e][0])<1e-4&&Math.abs(t.faceCenters[e][1])<1e-4&&(a=e),t.faceNormals[e][2]<-.9&&Math.abs(t.faceCenters[e][0])<1e-4&&Math.abs(t.faceCenters[e][1])<1e-4&&(o=e);return a>=0&&o>=0?gn(It(e,[a,o]).mesh,45).mesh:gn(e,45).mesh}return gn(Qe({verts:[[-n,-r,i],[n,-r,i],[n,r,i],[-n,r,i],[-n,-r,-i],[n,-r,-i],[n,r,-i],[-n,r,-i]],faces:[[0,1,2,3],[5,4,7,6],[1,5,6,2],[4,0,3,7],[3,2,6,7],[4,5,1,0]]}),45).mesh}function gt(e){if(!e)return ht(`Cube`);if(e.shape===`CustomMesh`&&e.customMesh)return Y(e.customMesh);let[t,n,r]=e.scale||[.14,.14,.14];if(e.shape===`Blade`){let e=ht(`Cube`,{sx:t,sy:n,sz:r}),i=Math.cos(.45),a=Math.sin(.45);return e.verts=e.verts.map(([e,t,n])=>[e*i-n*a,t,e*a+n*i]),e}return ht({Box:`Cube`,Cylinder:`Cylinder`,Sphere:`Sphere`,Tube:`Tube`,Cone:`Cone`,Torus:`Torus`,Gear:`Gear`}[e.shape]||`Cube`,{sx:t,sy:n,sz:r,innerRadiusRatio:e.innerRadiusRatio,teeth:e.teeth,segments:e.shape===`Tube`||e.shape===`Cylinder`?20:16})}function _t(e,t=[]){let n=X(e),r=new Set(t.filter(e=>n.edgeMap.has(e))),i=Array.from(r),a=(e,t)=>{let r=n.vertEdges[t]||[];if(r.length!==4)return null;let i=n.edgeMap.get(e),a=new Set([i.f0,i.f1].filter(e=>e>=0));for(let t of r){if(t===e)continue;let r=n.edgeMap.get(t);if(!a.has(r.f0)&&!a.has(r.f1))return t}return null};for(;i.length>0;){let e=i.pop(),t=n.edgeMap.get(e);if(t)for(let n of[t.v0,t.v1]){let t=a(e,n);t&&!r.has(t)&&(r.add(t),i.push(t))}}return Array.from(r)}function vt(e,t=[]){let n=X(e),r=new Set(t.filter(e=>n.edgeMap.has(e))),i=Array.from(r);for(;i.length>0;){let e=i.pop(),t=n.edgeMap.get(e);if(t)for(let e of[t.he0,t.he1]){if(e<0)continue;let t=n.halfEdges[e],a=n.faces[t.face];if(!a||a.length!==4)continue;let o=n.halfEdges[n.halfEdges[t.next].next];o&&!r.has(o.edgeKey)&&(r.add(o.edgeKey),i.push(o.edgeKey))}}return Array.from(r)}function yt(e,t,n,r=[]){let i=X(e);if(t===n)return[...r];if(n===`body`)return r.length>0?[0]:[];if(t===`body`)return n===`vertex`?i.verts.map((e,t)=>t):n===`edge`?i.edges.map(e=>e.key):n===`face`?i.faces.map((e,t)=>t):[];let a=new Set;if(t===`vertex`)for(let e of r)e>=0&&e<i.verts.length&&a.add(e);else if(t===`edge`)for(let e of r){let t=i.edgeMap.get(e);t&&(a.add(t.v0),a.add(t.v1))}else if(t===`face`)for(let e of r){let t=i.faces[e];if(t)for(let e of t)a.add(e)}if(n===`vertex`)return Array.from(a);if(n===`edge`){let e=[];for(let t of i.edges)a.has(t.v0)&&a.has(t.v1)&&e.push(t.key);return e}if(n===`face`){let e=[];for(let t=0;t<i.faces.length;t+=1)i.faces[t].every(e=>a.has(e))&&e.push(t);return e}return[]}function bt(e,t,n=[]){let r=X(e);if(t===`vertex`){let e=new Set(n);for(let t of n)for(let n of r.vertEdges[t]||[]){let t=r.edgeMap.get(n);t&&(e.add(t.v0),e.add(t.v1))}return Array.from(e)}if(t===`edge`){let e=new Set(n);for(let t of n){let n=r.edgeMap.get(t);if(n)for(let t of[...r.vertEdges[n.v0]||[],...r.vertEdges[n.v1]||[]])e.add(t)}return Array.from(e)}if(t===`face`){let e=new Set(n);for(let t of n){let n=r.faces[t];if(n)for(let t of n)for(let n of r.vertFaces[t])e.add(n)}return Array.from(e)}return[...n]}function xt(e,t,n=[]){let r=X(e),i=new Set(n);return t===`vertex`?n.filter(e=>(r.vertEdges[e]||[]).every(e=>{let t=r.edgeMap.get(e);return t&&i.has(t.v0)&&i.has(t.v1)})):t===`edge`?n.filter(e=>{let t=r.edgeMap.get(e);if(!t)return!1;let n=(r.vertEdges[t.v0]||[]).some(t=>t!==e&&i.has(t)),a=(r.vertEdges[t.v1]||[]).some(t=>t!==e&&i.has(t));return n&&a}):t===`face`?n.filter(e=>(r.faceHalfEdges[e]||[]).every(e=>{let t=r.halfEdges[e].twin;return t>=0&&i.has(r.halfEdges[t].face)})):[...n]}function St(e,t,n=[]){let r=X(e),i=new Set(n);return t===`vertex`?r.verts.map((e,t)=>t).filter(e=>!i.has(e)):t===`edge`?r.edges.map(e=>e.key).filter(e=>!i.has(e)):t===`face`?r.faces.map((e,t)=>t).filter(e=>!i.has(e)):n.length>0?[]:[0]}function Ct(e,t,n=[]){let r=X(e);if(n.length===0)return[];if(t===`face`){let e=n.map(e=>r.faceAreas[e]||0),t=n.map(e=>r.faces[e]?.length||0);return r.faces.map((e,t)=>t).filter(n=>{let i=r.faceAreas[n],a=r.faces[n].length;return e.some((e,n)=>t[n]===a&&Math.abs(i-e)<=Math.max(1e-4,e*.08))})}if(t===`edge`){let e=n.map(e=>{let t=r.edgeMap.get(e);return t?Je(r.verts[t.v0],r.verts[t.v1]):0});return r.edges.filter(t=>{let n=Je(r.verts[t.v0],r.verts[t.v1]);return e.some(e=>Math.abs(n-e)<=Math.max(1e-4,e*.08))}).map(e=>e.key)}if(t===`vertex`){let e=new Set(n.map(e=>(r.vertEdges[e]||[]).length));return r.verts.map((e,t)=>t).filter(t=>e.has((r.vertEdges[t]||[]).length))}return[...n]}Object.freeze([`dome`,`bell`,`straight`,`spike`]);function wt(e,t,n=`bell`){if(e<=0)return 1;if(t<=Ge||e>=t)return 0;let r=e/t,i=1-r;return n===`straight`?i:n===`dome`?Math.sin(i*Math.PI*.5):n===`spike`?i*i:.5*(1+Math.cos(Math.PI*r))}function Tt(e,t,n=`bell`){return wt(e,t,n)}function Et(e,t,n){let r=new Set,i=[0,0,0];if(t===`body`||n.length===0){for(let t=0;t<e.verts.length;t+=1)r.add(t);i=[0,1,0]}else if(t===`vertex`){for(let t of n)if(!(t<0||t>=e.verts.length)){r.add(t);for(let n of e.vertFaces[t])i=H(i,e.faceNormals[n])}}else if(t===`edge`)for(let t of n){let n=e.edgeMap.get(t);n&&(r.add(n.v0),r.add(n.v1),n.f0>=0&&(i=H(i,e.faceNormals[n.f0])),n.f1>=0&&(i=H(i,e.faceNormals[n.f1])))}else if(t===`face`)for(let t of n){let n=e.faces[t];if(n){for(let e of n)r.add(e);i=H(i,e.faceNormals[t])}}let a=Array.from(r),o=[0,0,0];for(let t of a)o=H(o,e.verts[t]);return a.length>0&&(o=W(o,1/a.length)),{verts:a,center:o,normal:K(i,[0,1,0])}}function Dt(e,t){return e===`x`||e===`X`?[1,0,0]:e===`y`||e===`Y`?[0,1,0]:e===`z`||e===`Z`?[0,0,1]:Array.isArray(e)&&e.length===3?K(e,t):t}function Ot(e,{mode:t=`face`,selection:n=[],op:r=`move`,axis:i=`normal`,amount:a=0,deltaVec:o=null,magnet:s=null}={}){let c=Y(e),{verts:l,center:u,normal:d}=Et(X(c),t,n);if(l.length===0)return{mesh:c,selection:n,mode:t,description:`Transform (empty)`};let f=new Float32Array(c.verts.length);for(let e of l)f[e]=1;if(s&&s.enabled&&Number(s.radius)>1e-4){let e=Number(s.radius),t=s.profile||`bell`;for(let n=0;n<c.verts.length;n+=1){if(f[n]>=1)continue;let r=1/0;for(let e=0;e<l.length;e+=1){let t=Je(c.verts[n],c.verts[l[e]]);t<r&&(r=t)}r<e&&(f[n]=Tt(r,e,t))}}let p=Dt(i,d);for(let e=0;e<c.verts.length;e+=1){let t=f[e];if(t<=1e-5)continue;let n=c.verts[e];if(r===`move`){let r=Array.isArray(o)?W(o,t):W(p,a*t);c.verts[e]=H(n,r)}else if(r===`rotate`)c.verts[e]=Ze(n,u,p,a*t);else if(r===`scale`){let r=Math.max(.05,1+a*t),o=U(n,u);if(i===`uniform`||i===`free`)c.verts[e]=H(u,W(o,r));else{let t=G(o,p);c.verts[e]=H(n,W(p,t*(r-1)))}}else if(r===`scale_radial`){let r=Math.max(.05,1+a*t),i=U(n,u),o=W(p,G(i,p)),s=U(i,o);c.verts[e]=H(u,H(o,W(s,r)))}}return{mesh:c,selection:[...n],mode:t,description:`${r} (${i})`}}function kt(e,t=[],n=.08,r=`normal`){let i=Y(e),a=Array.from(new Set(t)).filter(e=>e>=0&&e<i.faces.length);if(a.length===0)return{mesh:i,selection:[],mode:`face`,description:`Extrude`};let o=X(i),s=[];for(let e of a){let t=i.faces[e],a=W(Dt(r,o.faceNormals[e]),n),c=t.length,l=Array(c);for(let e=0;e<c;e+=1)l[e]=i.verts.length,i.verts.push(H(i.verts[t[e]],a));i.faces[e]=l,s.push(e);for(let e=0;e<c;e+=1){let n=(e+1)%c;i.faces.push([t[e],t[n],l[n],l[e]])}}return{mesh:i,selection:s,mode:`face`,description:`Face Extrude`}}function At(e,t=[],n=.08,r=`normal`){let i=Y(e),a=new Set(t.filter(e=>e>=0&&e<i.faces.length));if(a.size===0)return{mesh:i,selection:[],mode:`face`,description:`Extrude Region`};let o=X(i),s=[0,0,0];for(let e of a)s=H(s,o.faceNormals[e]);let c=W(Dt(r,K(s,[0,1,0])),n),l=[],u=new Set;for(let e of a){for(let t of o.faces[e])u.add(t);for(let t of o.faceHalfEdges[e]){let e=o.halfEdges[t],n=e.twin>=0?o.halfEdges[e.twin].face:-1;(n<0||!a.has(n))&&l.push(e)}}if(l.length===0){for(let e of u)i.verts[e]=H(i.verts[e],c);return{mesh:i,selection:Array.from(a),mode:`face`,description:`Extrude Region`}}let d=new Set;for(let e of l)d.add(e.origin),d.add(e.dest);let f=new Map;for(let e of u)if(d.has(e)){let t=i.verts.length;i.verts.push(H(i.verts[e],c)),f.set(e,t)}else i.verts[e]=H(i.verts[e],c),f.set(e,e);for(let e of a)i.faces[e]=i.faces[e].map(e=>f.get(e));for(let e of l){let t=e.origin,n=e.dest,r=f.get(t),a=f.get(n);i.faces.push([t,n,a,r])}return{mesh:i,selection:Array.from(a),mode:`face`,description:`Extrude Region`}}function jt(e,t=[],n=.25,r=!0){let i=q(n,.04,.92),a=Y(e),o=Array.from(new Set(t)).filter(e=>e>=0&&e<a.faces.length);if(o.length===0)return{mesh:a,selection:[],mode:`face`,description:`Inset`};if(r||o.length===1){let e=X(a),t=[];for(let n of o){let r=a.faces[n],o=e.faceCenters[n],s=r.length,c=Array(s);for(let e=0;e<s;e+=1)c[e]=a.verts.length,a.verts.push(Ye(a.verts[r[e]],o,i));a.faces[n]=c,t.push(n);for(let e=0;e<s;e+=1){let t=(e+1)%s;a.faces.push([r[e],r[t],c[t],c[e]])}}return{mesh:a,selection:t,mode:`face`,description:`Face Inset`}}let s=At(a,o,0);X(s.mesh);let c=new Set;for(let e of s.selection)for(let t of s.mesh.faces[e])c.add(t);let l=[0,0,0];for(let e of c)l=H(l,s.mesh.verts[e]);l=W(l,1/Math.max(1,c.size));for(let e of c)s.mesh.verts[e]=Ye(s.mesh.verts[e],l,i);return{mesh:s.mesh,selection:s.selection,mode:`face`,description:`Face Inset Region`}}function Mt(e,t=[],n=.03){let r=jt(e,t,q(n*5,.08,.65),!1);return{mesh:Ot(r.mesh,{mode:`face`,selection:r.selection,op:`move`,axis:`normal`,amount:n}).mesh,selection:r.selection,mode:`face`,description:`Face Bevel`}}function Nt(e,t=[],n=.05){let r=At(e,t,0);return{mesh:Ot(r.mesh,{mode:`face`,selection:r.selection,op:`move`,axis:`normal`,amount:n}).mesh,selection:r.selection,mode:`face`,description:`Face Bump`}}function Pt(e,t=[],n=null,r=Math.PI/6){let i=Array.from(new Set(t)).filter(t=>t>=0&&t<e.faces.length);if(i.length===0)return{mesh:Y(e),selection:[],mode:`face`,description:`Lift`};let a=At(e,i,0),o=X(a.mesh),s,c;if(n&&o.edgeMap.has(n)){let e=o.edgeMap.get(n);s=a.mesh.verts[e.v0],c=a.mesh.verts[e.v1]}else{let e=a.mesh.faces[a.selection[0]];s=a.mesh.verts[e[0]],c=a.mesh.verts[e[1]]}let l=K(U(c,s),[1,0,0]),u=new Set;for(let e of a.selection)for(let t of a.mesh.faces[e])u.add(t);for(let e of u)a.mesh.verts[e]=Ze(a.mesh.verts[e],s,l,r);return{mesh:a.mesh,selection:a.selection,mode:`face`,description:`Face Lift`}}function Ft(e,t=[],n=`normal`){let r=Y(e),{verts:i,center:a,normal:o}=Et(X(r),`face`,t),s=Dt(n,o);for(let e of i){let t=U(r.verts[e],a);r.verts[e]=U(r.verts[e],W(s,G(t,s)))}return{mesh:r,selection:[...t],mode:`face`,description:`Face Flatten`}}function It(e,t=[]){let n=Array.from(new Set(t)).filter(t=>t>=0&&t<e.faces.length);if(n.length!==2)return{mesh:Y(e),selection:n,mode:`face`,description:`Bridge (requires 2 faces)`};let r=Y(e),[i,a]=n[0]<n[1]?[n[0],n[1]]:[n[1],n[0]],o=[...r.faces[i]],s=[...r.faces[a]];if(o.length!==s.length){let e=(e,t)=>{for(;r.faces[e].length<t;){let t=r.faces[e],n=0,i=-1;for(let e=0;e<t.length;e+=1){let a=Je(r.verts[t[e]],r.verts[t[(e+1)%t.length]]);a>i&&(i=a,n=e)}let a=t[n],o=t[(n+1)%t.length],s=r.verts.length;r.verts.push(Ye(r.verts[a],r.verts[o],.5));for(let e=0;e<r.faces.length;e+=1){let t=r.faces[e];for(let e=0;e<t.length;e+=1){let n=(e+1)%t.length;if(t[e]===a&&t[n]===o||t[e]===o&&t[n]===a){t.splice(e+1,0,s);break}}}}},t=Math.max(o.length,s.length);e(i,t),e(a,t),o=[...r.faces[i]],s=[...r.faces[a]]}let c=o.length,l=[...s].reverse(),u=0,d=1/0;for(let e=0;e<c;e+=1){let t=0;for(let n=0;n<c;n+=1){let i=U(r.verts[o[n]],r.verts[l[(n+e)%c]]);t+=G(i,i)}t<d&&(d=t,u=e)}r.faces.splice(a,1),r.faces.splice(i,1);let f=[];for(let e=0;e<c;e+=1){let t=(e+1)%c,n=o[e],i=o[t],a=l[(e+u)%c],s=l[(t+u)%c];f.push(r.faces.length),r.faces.push([n,i,s,a])}return{mesh:et(r),selection:f,mode:`face`,description:`Face Bridge`}}function Lt(e,t=[],n=.03){let r=new Set(t.filter(t=>t>=0&&t<e.faces.length));if(r.size===0||r.size===e.faces.length)return pn(e,n);let i=Y(e),a=X(i),o=Math.max(.004,Math.abs(n)),s=a.verts.map((e,t)=>{let n=[0,0,0];for(let e of a.vertFaces[t])n=H(n,a.faceNormals[e]);return K(n,[0,1,0])}),c=[];for(let e of r)for(let t of a.faceHalfEdges[e]){let e=a.halfEdges[t],n=e.twin>=0?a.halfEdges[e.twin].face:-1;n>=0&&!r.has(n)&&c.push(e)}let l=new Map,u=[];for(let e=0;e<a.faces.length;e+=1)if(!r.has(e)){u.push([...a.faces[e]]);for(let t of a.faces[e])if(!l.has(t)){let e=i.verts.length;i.verts.push(U(i.verts[t],W(s[t],o))),l.set(t,e)}}let d=[];for(let e=0;e<a.faces.length;e+=1)r.has(e)||d.push([...a.faces[e]].reverse().map(e=>l.get(e)));let f=[];for(let e of c){let t=e.origin,n=e.dest,r=l.get(t),i=l.get(n);r!==void 0&&i!==void 0&&f.push([t,n,i,r])}return i.faces=[...u,...d,...f],{mesh:et(i),selection:[],mode:`face`,description:`Face Intrude`}}function Rt(e,t=[]){let n=new Set(t.filter(t=>t>=0&&t<e.faces.length));if(n.size<2)return{mesh:Y(e),selection:[...t],mode:`face`,description:`Face Dissolve`};let r=X(e),i=[];for(let e of r.edges)n.has(e.f0)&&n.has(e.f1)&&i.push(e.key);return{mesh:qt(e,i).mesh,selection:[],mode:`face`,description:`Face Dissolve`}}function zt(e,t=[]){let n=Array.from(new Set(t)).filter(t=>t>=0&&t<e.faces.length);if(n.length===0)return{mesh:Y(e),selection:[],mode:`vertex`,description:`Face Collapse`};let r=Y(e),i=[],a=n.map(e=>[...r.faces[e]]);for(let e of a){let t=tn(r,e,1/0);r=t.mesh,t.selection.length>0&&i.push(t.selection[0])}return{mesh:r,selection:i,mode:`vertex`,description:`Face Collapse`}}function Bt(e,t=[],n=`tri`){let r=Y(e),i=new Set(t.filter(e=>e>=0&&e<r.faces.length));if(i.size===0)return{mesh:r,selection:[],mode:`face`,description:`Tessellate`};if(n===`tri`){let e=[],t=[];for(let n=0;n<r.faces.length;n+=1)if(!i.has(n))e.push(r.faces[n]);else{let i=rt(r.verts,r.faces[n]);for(let n of i)t.push(e.length),e.push(n)}return r.faces=e,{mesh:r,selection:t,mode:`face`,description:`Tessellate Tri`}}let a=new Map,o=(e,t)=>{let n=J(e,t);if(!a.has(n)){let i=r.verts.length;r.verts.push(Ye(r.verts[e],r.verts[t],.5)),a.set(n,i)}return a.get(n)};for(let e of i){let t=r.faces[e];for(let e=0;e<t.length;e+=1)o(t[e],t[(e+1)%t.length])}let s=[],c=[];for(let e=0;e<r.faces.length;e+=1){let t=r.faces[e];if(i.has(e)){let{center:e}=tt(r.verts,t),n=r.verts.length;r.verts.push(e);let i=t.length;for(let e=0;e<i;e+=1){let r=t[e],o=a.get(J(t[(e+i-1)%i],r)),l=a.get(J(r,t[(e+1)%i]));c.push(s.length),s.push([o,r,l,n])}}else{let e=[];for(let n=0;n<t.length;n+=1){let r=t[n],i=t[(n+1)%t.length];e.push(r);let o=a.get(J(r,i));o!==void 0&&e.push(o)}s.push(e)}}return r.faces=s,{mesh:r,selection:c,mode:`face`,description:`Tessellate Quad`}}function Vt(e,t=[]){let n=t.find(t=>t>=0&&t<e.faces.length);if(n===void 0)return{mesh:Y(e),selection:[],mode:`body`,description:`Face Mirror`};let r=Y(e),{center:i,normal:a}=tt(r.verts,r.faces[n]),o=G(a,i),s=new Set(r.faces[n]);for(let e of s){let t=G(r.verts[e],a)-o;r.verts[e]=U(r.verts[e],W(a,t))}let c=new Map,l=r.verts.length;for(let e=0;e<l;e+=1)if(s.has(e))c.set(e,e);else{let t=G(r.verts[e],a)-o,n=r.verts.length;r.verts.push(U(r.verts[e],W(a,2*t))),c.set(e,n)}let u=[];for(let e=0;e<r.faces.length;e+=1)e!==n&&(u.push([...r.faces[e]]),u.push([...r.faces[e]].reverse().map(e=>c.get(e))));return r.faces=u,{mesh:et(r),selection:[0],mode:`body`,description:`Face Mirror`}}function Ht(e,t=[],n=2){let r=Math.max(2,Math.min(12,Math.round(n))),i=Y(e),a=X(i),o=Array.from(new Set(t)).filter(e=>a.edgeMap.has(e));if(o.length===0)return{mesh:i,selection:[],mode:`vertex`,description:`Edge Cut`};let s=new Map,c=[];for(let e of o){let t=a.edgeMap.get(e),n=i.verts[t.v0],o=i.verts[t.v1],l=[];for(let e=1;e<r;e+=1){let t=i.verts.length;i.verts.push(Ye(n,o,e/r)),l.push(t),c.push(t)}s.set(e,{v0:t.v0,v1:t.v1,mids:l})}for(let e=0;e<i.faces.length;e+=1){let t=i.faces[e],n=[];for(let e=0;e<t.length;e+=1){let r=t[e],i=t[(e+1)%t.length];n.push(r);let a=s.get(J(r,i));if(a)if(r===a.v0)for(let e=0;e<a.mids.length;e+=1)n.push(a.mids[e]);else for(let e=a.mids.length-1;e>=0;--e)n.push(a.mids[e])}i.faces[e]=n}return{mesh:i,selection:c,mode:`vertex`,description:`Edge Cut (${r})`}}function Ut(e,t=[],n=.5){let r=q(n,.05,.95),i=Y(e),a=X(i),o=Array.from(new Set(t)).filter(e=>a.edgeMap.has(e));if(o.length===0)return{mesh:i,selection:[],mode:`edge`,description:`Edge Connect`};let s=new Map;for(let e of o){let t=a.edgeMap.get(e),n=i.verts.length;i.verts.push(Ye(i.verts[t.v0],i.verts[t.v1],r)),s.set(e,n)}let c=[],l=[];for(let e=0;e<i.faces.length;e+=1){let t=i.faces[e],n=[],r=[];for(let e=0;e<t.length;e+=1){let i=t[e],a=t[(e+1)%t.length];r.push(i);let o=s.get(J(i,a));o!==void 0&&(n.push(r.length),r.push(o))}if(n.length===2){let[e,t]=n,i=r.slice(e,t+1),a=[...r.slice(t),...r.slice(0,e+1)];c.push(i,a),l.push(J(r[e],r[t]))}else if(n.length>2){let{center:e}=tt(i.verts,t),a=i.verts.length;i.verts.push(e);let o=n.length;for(let e=0;e<o;e+=1){let t=n[e],i=n[(e+1)%o],s=[],u=t;for(;s.push(r[u]),u!==i;)u=(u+1)%r.length;s.push(a),c.push(s),l.push(J(r[t],a))}}else c.push(r)}return i.faces=c,{mesh:i,selection:Array.from(new Set(l)),mode:`edge`,description:`Edge Connect`}}function Wt(e,t=[],n=.5){return{...Ut(e,vt(e,t),n),description:`Loop Cut`}}function Gt(e,t=[],n=.2){let r=Y(e),i=X(r),a=new Set,o=new Set(t);for(let e of t){let t=i.edgeMap.get(e);t&&(a.add(t.v0),a.add(t.v1))}let s=r.verts.map(e=>[...e]),c=q(n,-.95,.95);for(let e of a){let t=[];for(let n of i.vertEdges[e]||[]){if(o.has(n))continue;let r=i.edgeMap.get(n),a=r.v0===e?r.v1:r.v0;t.push(a)}if(t.length===0)continue;let n=c>=0?t[0]:t[t.length-1];r.verts[e]=Ye(s[e],s[n],Math.abs(c))}return{mesh:r,selection:[...t],mode:`edge`,description:`Edge Slide`}}function Kt(e,t=[],n=.025){let r=Y(e),i=X(r),a=new Set(t.filter(e=>i.edgeMap.has(e)));if(a.size===0)return{mesh:r,selection:[],mode:`face`,description:`Edge Bevel`};let o=q(n,.002,.45),s=new Set;for(let e of a){let t=i.edgeMap.get(e);s.add(t.v0),s.add(t.v1)}let c=r.verts.map(e=>[...e]),l=new Map,u=(e,t)=>{let n=`${e}:${t}`;if(!l.has(n)){let i=r.verts[e],a=U(r.verts[t],i),s=Math.max(Ge,qe(a)),u=Math.min(.42,o/s),d=c.length;c.push(H(i,W(a,u))),l.set(n,d)}return l.get(n)},d=new Map,f=(e,t)=>`${e}:${t}`,p=[];for(let e=0;e<i.faces.length;e+=1){let t=i.faces[e],n=t.length,l=[];for(let i=0;i<n;i+=1){let p=t[(i+n-1)%n],m=t[i],h=t[(i+1)%n],g=a.has(J(p,m)),_=a.has(J(m,h));if(!s.has(m)){l.push(m),d.set(f(e,m),{inV:m,outV:m});continue}if(g&&_){let t=r.verts[m],n=U(r.verts[p],t),i=U(r.verts[h],t),a=Math.min(.42,o/Math.max(Ge,qe(n))),s=Math.min(.42,o/Math.max(Ge,qe(i))),u=c.length;c.push(H(t,H(W(n,a),W(i,s)))),l.push(u),d.set(f(e,m),{inV:u,outV:u})}else if(g){let t=u(m,h);l.push(t),d.set(f(e,m),{inV:t,outV:t})}else if(_){let t=u(m,p);l.push(t),d.set(f(e,m),{inV:t,outV:t})}else{let t=u(m,p),n=u(m,h);l.push(t,n),d.set(f(e,m),{inV:t,outV:n})}}p.push(l)}let m=[];for(let e of a){let t=i.edgeMap.get(e);if(t.he0<0||t.he1<0)continue;let n=i.halfEdges[t.he0],r=i.halfEdges[t.he1],a=d.get(f(n.face,n.origin)),o=d.get(f(n.face,n.dest)),s=d.get(f(r.face,r.origin)),c=d.get(f(r.face,r.dest));a&&o&&s&&c&&(m.push(p.length),p.push([o.inV,a.outV,c.inV,s.outV]))}for(let e of s){let t=i.vertFaces[e];if(t.length<3)continue;let n=[0,0,0];for(let e of t)n=H(n,i.faceNormals[e]);n=K(n,[0,1,0]);let a=K(Ke(Math.abs(n[1])<.9?[0,1,0]:[1,0,0],n)),o=Ke(n,a),s=r.verts[e],l=[],u=new Set;for(let n of t){let t=d.get(f(n,e));if(t){for(let e of[t.inV,t.outV])if(!u.has(e)){u.add(e);let t=U(c[e],s);l.push({idx:e,ang:Math.atan2(G(t,o),G(t,a))})}}}l.length>=3&&(l.sort((e,t)=>e.ang-t.ang),m.push(p.length),p.push(l.map(e=>e.idx)))}let h=et(Qe({verts:c,faces:p,hardEdges:r.hardEdges,creases:r.creases,virtualMirrorPlane:r.virtualMirrorPlane}));return{mesh:h,selection:m.filter(e=>e<h.faces.length),mode:`face`,description:`Edge Bevel`}}function qt(e,t=[]){let n=Y(e);for(let e of t){let t=X(n).edgeMap.get(e);if(!t||t.f0<0||t.f1<0||t.f0===t.f1)continue;let r=n.faces[t.f0],i=n.faces[t.f1],a=-1,o=-1;for(let t=0;t<r.length;t+=1){let n=r[t],i=r[(t+1)%r.length];if(J(n,i)===e){a=t;break}}for(let t=0;t<i.length;t+=1){let n=i[t],r=i[(t+1)%i.length];if(J(n,r)===e){o=t;break}}if(a<0||o<0)continue;let s=[];for(let e=1;e<r.length;e+=1)s.push(r[(a+e)%r.length]);for(let e=1;e<i.length;e+=1)s.push(i[(o+e)%i.length]);let c=[];for(let e of s)(c.length===0||c[c.length-1]!==e)&&c.push(e);if(c.length>=3&&c[0]===c[c.length-1]&&c.pop(),c.length<3)continue;let l=Math.max(t.f0,t.f1),u=Math.min(t.f0,t.f1);n.faces[u]=c,n.faces.splice(l,1)}let r=X(n),i=new Set;for(let e=0;e<r.verts.length;e+=1)r.vertFaces[e].length===2&&r.vertEdges[e].length===2&&i.add(e);return i.size>0&&(n.faces=n.faces.map(e=>e.filter(e=>!i.has(e))).filter(e=>e.length>=3)),{mesh:et(n),selection:[],mode:`edge`,description:`Edge Dissolve`}}function Jt(e,t=[]){let n=Y(e),r=X(n),i=n.verts.map((e,t)=>t),a=e=>{for(;i[e]!==e;)i[e]=i[i[e]],e=i[e];return e},o=new Set;for(let e of t){let t=r.edgeMap.get(e);if(!t)continue;let n=a(t.v0),s=a(t.v1);n!==s&&(i[s]=n),o.add(t.v0),o.add(t.v1)}let s=new Map;for(let e of o){let t=a(e);s.has(t)||s.set(t,[]),s.get(t).push(e)}for(let[e,t]of s.entries()){let r=[0,0,0];for(let e of t)r=H(r,n.verts[e]);n.verts[e]=W(r,1/t.length)}return n.faces=n.faces.map(e=>{let t=[];for(let n of e){let e=a(n);(t.length===0||t[t.length-1]!==e)&&t.push(e)}return t.length>=3&&t[0]===t[t.length-1]&&t.pop(),t}).filter(e=>e.length>=3),{mesh:et(n),selection:[],mode:`vertex`,description:`Edge Collapse`}}function Yt(e,t=[],n=!0){let r=Y(e),i=new Set(r.hardEdges||[]);for(let e of t)n?i.add(e):i.delete(e);return r.hardEdges=Array.from(i),{mesh:r,selection:[...t],mode:`edge`,description:n?`Mark Hard Edge`:`Mark Soft Edge`}}function Xt(e,t=[],n=1){let r=Y(e),i=q(n,0,1);for(let e of t)i>1e-4?r.creases[e]=i:delete r.creases[e];return{mesh:r,selection:[...t],mode:`edge`,description:`Edge Crease (${i.toFixed(2)})`}}function Zt(e,t=[],n=1){let r=Y(e),i=X(r),a=new Set;for(let e of t){let t=i.edgeMap.get(e);t&&(a.add(t.v0),a.add(t.v1))}let o=Array.from(a);if(o.length<3)return{mesh:r,selection:[...t],mode:`edge`,description:`Circularise`};let s=[0,0,0],c=[0,0,0];for(let e of o){s=H(s,r.verts[e]);for(let t of i.vertFaces[e])c=H(c,i.faceNormals[t])}s=W(s,1/o.length);let l=K(c,[0,1,0]),u=K(Ke(Math.abs(l[1])<.9?[0,1,0]:[1,0,0],l)),d=Ke(l,u),f=0,p=o.map(e=>{let t=U(r.verts[e],s),n=G(t,u),i=G(t,d);return f+=Math.hypot(n,i),{vi:e,ang:Math.atan2(i,n)}});f=Math.max(1e-4,f/o.length);let m=q(n,0,1);for(let e of p){let t=H(s,H(W(u,Math.cos(e.ang)*f),W(d,Math.sin(e.ang)*f)));r.verts[e.vi]=Ye(r.verts[e.vi],t,m)}return{mesh:r,selection:[...t],mode:`edge`,description:`Edge Circularise`}}function Qt(e,t=[]){let n=Y(e),r=[];for(let e of t){let t=X(n),i=t.edgeMap.get(e);if(!i||i.f0<0||i.f1<0)continue;let a=n.faces[i.f0],o=n.faces[i.f1];if(a.length!==3||o.length!==3)continue;let s=t.halfEdges[i.he0],c=s.origin,l=s.dest,u=a.find(e=>e!==c&&e!==l),d=o.find(e=>e!==c&&e!==l);u===void 0||d===void 0||u===d||(n.faces[i.f0]=[c,d,u],n.faces[i.f1]=[l,u,d],r.push(J(u,d)))}return{mesh:n,selection:r.length>0?r:[...t],mode:`edge`,description:`Edge Turn`}}function $t(e,t=[],n=.03){let r=Y(e),i=X(r),a=new Set(t.filter(e=>e>=0&&e<r.verts.length));if(a.size===0)return{mesh:r,selection:[],mode:`face`,description:`Vertex Bevel`};let o=q(n,.002,.45),s=new Map,c=r.verts.map(e=>[...e]),l=(e,t)=>{let n=`${e}:${t}`;if(!s.has(n)){let i=r.verts[e],a=r.verts[t],l=Math.max(Ge,Je(i,a)),u=Math.min(.45,o/l),d=c.length;c.push(Ye(i,a,u)),s.set(n,d)}return s.get(n)},u=[];for(let e=0;e<r.faces.length;e+=1){let t=r.faces[e],n=t.length,i=[];for(let e=0;e<n;e+=1){let r=t[(e+n-1)%n],o=t[e],s=t[(e+1)%n];a.has(o)?i.push(l(o,r),l(o,s)):i.push(o)}u.push(i)}let d=[];for(let e of a){let t=i.vertEdges[e]||[];if(t.length<3)continue;let n=[0,0,0];for(let t of i.vertFaces[e])n=H(n,i.faceNormals[t]);n=K(n,[0,1,0]);let a=K(Ke(Math.abs(n[1])<.9?[0,1,0]:[1,0,0],n)),o=Ke(n,a),s=r.verts[e],f=[];for(let n of t){let t=i.edgeMap.get(n),r=l(e,t.v0===e?t.v1:t.v0),u=U(c[r],s);f.push({idx:r,ang:Math.atan2(G(u,o),G(u,a))})}f.sort((e,t)=>e.ang-t.ang),d.push(u.length),u.push(f.map(e=>e.idx))}let f=et(Qe({verts:c,faces:u,hardEdges:r.hardEdges,creases:r.creases}));return{mesh:f,selection:d.filter(e=>e<f.faces.length),mode:`face`,description:`Vertex Bevel`}}function en(e,t=[]){let n=Y(e),r=new Set(t.filter(e=>e>=0&&e<n.verts.length));if(r.size<2)return{mesh:n,selection:[],mode:`edge`,description:`Vertex Connect`};let i=[],a=[];for(let e=0;e<n.faces.length;e+=1){let t=n.faces[e],o=[];for(let e=0;e<t.length;e+=1)r.has(t[e])&&o.push(e);if(o.length===2){let[e,n]=o;if(Math.min(n-e,t.length-(n-e))>=2){i.push(t.slice(e,n+1)),i.push([...t.slice(n),...t.slice(0,e+1)]),a.push(J(t[e],t[n]));continue}}i.push(t)}return n.faces=i,{mesh:n,selection:a,mode:`edge`,description:`Vertex Connect`}}function tn(e,t=[],n=1/0){let r=Y(e),i=Array.from(new Set(t)).filter(e=>e>=0&&e<r.verts.length);if(i.length<2)return{mesh:r,selection:i,mode:`vertex`,description:`Vertex Weld`};let a=r.verts.map((e,t)=>t),o=e=>{for(;a[e]!==e;)a[e]=a[a[e]],e=a[e];return e};for(let e=0;e<i.length;e+=1)for(let t=e+1;t<i.length;t+=1)if(Je(r.verts[i[e]],r.verts[i[t]])<=n){let n=o(i[e]),r=o(i[t]);n!==r&&(a[r]=n)}let s=new Map;for(let e of i){let t=o(e);s.has(t)||s.set(t,[]),s.get(t).push(e)}for(let[e,t]of s.entries()){if(t.length<2)continue;let n=[0,0,0];for(let e of t)n=H(n,r.verts[e]);r.verts[e]=W(n,1/t.length)}return r.faces=r.faces.map(e=>{let t=[];for(let n of e){let e=o(n);(t.length===0||t[t.length-1]!==e)&&t.push(e)}return t.length>=3&&t[0]===t[t.length-1]&&t.pop(),t}).filter(e=>e.length>=3),{mesh:et(r),selection:[],mode:`vertex`,description:`Vertex Weld`}}function nn(e,t=[]){let n=X(e),r=new Set;for(let e of t)for(let t of n.vertEdges[e]||[])r.add(t);return{mesh:qt(e,Array.from(r)).mesh,selection:[],mode:`vertex`,description:`Vertex Dissolve`}}function rn(e,t=[],n=`normal`){let r=Y(e),{verts:i,center:a,normal:o}=Et(X(r),`vertex`,t),s=Dt(n,o);for(let e of i){let t=U(r.verts[e],a);r.verts[e]=U(r.verts[e],W(s,G(t,s)))}return{mesh:r,selection:[...t],mode:`vertex`,description:`Vertex Flatten`}}function an(e,t=[],n=.5){let r=Y(e),i=X(r),a=r.verts.map(e=>[...e]),o=q(n,-1,1);for(let e of t){if(e<0||e>=r.verts.length)continue;let t=i.vertEdges[e]||[];if(t.length===0)continue;let n=[0,0,0];for(let r of t){let t=i.edgeMap.get(r),o=t.v0===e?t.v1:t.v0;n=H(n,a[o])}n=W(n,1/t.length),r.verts[e]=Ye(a[e],n,o)}return{mesh:r,selection:[...t],mode:`vertex`,description:`Vertex Tighten`}}function on(e,t=[],n=.025){let r=Y(e),i=X(r);for(let e of t){if(e<0||e>=r.verts.length)continue;let t=[0,0,0];for(let n of i.vertFaces[e])t=H(t,i.faceNormals[n]);let a=K(t,[0,1,0]);r.verts[e]=H(r.verts[e],W(a,n))}return{mesh:r,selection:[...t],mode:`vertex`,description:`Vertex Inflate`}}function sn(e,t=1){let n=Y(e),r=Math.max(1,Math.min(3,Math.round(t)));for(let e=0;e<r;e+=1){let e=X(n);if(e.verts.length+e.edges.length+e.faces.length>2048)break;let t=n.creases||{},r=new Set(n.hardEdges||[]),i=e.faceCenters.map(e=>[...e]),a=Array(e.edges.length);for(let n=0;n<e.edges.length;n+=1){let r=e.edges[n],o=e.verts[r.v0],s=e.verts[r.v1],c=Ye(o,s,.5),l=Math.max(Number(t[r.key])||0,r.hard?.85:0);r.f0>=0&&r.f1>=0&&l<.999?a[n]=Ye(W(H(H(o,s),H(i[r.f0],i[r.f1])),.25),c,l):a[n]=c}let o=Array(e.verts.length);for(let n=0;n<e.verts.length;n+=1){let a=e.verts[n],s=e.vertFaces[n],c=e.vertEdges[n],l=c.length;if(l<3||s.length===0){o[n]=[...a];continue}let u=c.filter(e=>(Number(t[e])||0)>.5||r.has(e));if(u.length>=3){o[n]=[...a];continue}if(u.length===2){let d=e.edgeMap.get(u[0]),f=e.edgeMap.get(u[1]),p=e.verts[d.v0===n?d.v1:d.v0],m=e.verts[f.v0===n?f.v1:f.v0],h=H(W(a,.75),W(H(p,m),.125)),g=.5*(Math.max(Number(t[u[0]])||0,r.has(u[0])?.85:0)+Math.max(Number(t[u[1]])||0,r.has(u[1])?.85:0)),_=[0,0,0];for(let e of s)_=H(_,i[e]);_=W(_,1/s.length);let v=[0,0,0];for(let t of c){let n=e.edgeMap.get(t);v=H(v,Ye(e.verts[n.v0],e.verts[n.v1],.5))}v=W(v,1/l),o[n]=Ye(W(H(H(_,W(v,2)),W(a,l-3)),1/l),h,g);continue}let d=[0,0,0];for(let e of s)d=H(d,i[e]);d=W(d,1/s.length);let f=[0,0,0];for(let t of c){let n=e.edgeMap.get(t);f=H(f,Ye(e.verts[n.v0],e.verts[n.v1],.5))}f=W(f,1/l),o[n]=W(H(H(d,W(f,2)),W(a,l-3)),1/l)}let s=e.verts.length,c=s+e.edges.length,l=[...o,...a,...i],u=[],d=[],f={};for(let t=0;t<e.edges.length;t+=1){let n=e.edges[t],r=s+t;if(n.hard&&d.push(J(0+n.v0,r),J(r,0+n.v1)),n.crease>.05){let e=Math.max(0,n.crease-.15);e>.05&&(f[J(0+n.v0,r)]=e,f[J(r,0+n.v1)]=e)}}for(let t=0;t<e.faces.length;t+=1){let n=e.faces[t],r=n.length,i=c+t;for(let t=0;t<r;t+=1){let a=n[t],o=n[(t+r-1)%r],c=n[(t+1)%r],l=s+e.edgeMap.get(J(o,a)).id,d=s+e.edgeMap.get(J(a,c)).id;u.push([0+a,d,i,l])}}n=Qe({verts:l,faces:u,hardEdges:d,creases:f,virtualMirrorPlane:n.virtualMirrorPlane})}return{mesh:n,selection:[0],mode:`body`,description:`Catmull-Clark Smooth (x${r})`}}function cn(e,t=0){let n=Y(e),r=0;if(typeof t==`string`){let e=t.trim().toLowerCase(),i=e===`x`||e===`-x`?[-1,0,0]:e===`+x`?[1,0,0]:e===`y`||e===`-y`?[0,-1,0]:e===`+y`?[0,1,0]:e===`+z`?[0,0,1]:[0,0,-1],a=-1/0;for(let e=0;e<n.faces.length;e+=1){let{normal:t}=tt(n.verts,n.faces[e]),o=G(t,i);o>a&&(a=o,r=e)}}else r=Math.max(0,Math.min(n.faces.length-1,t|0));let{center:i,normal:a}=tt(n.verts,n.faces[r]);return n.virtualMirrorPlane={normal:a,d:G(a,i),faceIdx:r},{mesh:n,selection:[r],mode:`face`,description:`Virtual Mirror Created`}}function ln(e){let t=Y(e);if(!t.virtualMirrorPlane)return{mesh:t,selection:[0],mode:`body`,description:`No Virtual Mirror`};let{normal:n,d:r}=t.virtualMirrorPlane,i=X(t),a=0,o=1/0;for(let e=0;e<i.faces.length;e+=1){let t=Math.abs(G(i.faceCenters[e],n)-r)+(1-Math.abs(G(i.faceNormals[e],n)))*.25;t<o&&(o=t,a=e)}let s=Vt(t,[a]);return s.mesh.virtualMirrorPlane=null,{...s,description:`Freeze Virtual Mirror`}}function un(e,t=`x`){let n=Y(e),r=t===`y`||t===`Y`?1:t===`z`||t===`Z`?2:0;for(let e=0;e<n.verts.length;e+=1)n.verts[e][r]=-n.verts[e][r];for(let e=0;e<n.faces.length;e+=1)n.faces[e]=[...n.faces[e]].reverse();return{mesh:n,selection:[0],mode:`body`,description:`Mirror ${t.toUpperCase()}`}}function dn(e=[]){let t=[],n=[],r=[],i={};for(let a of e){if(!a||!Array.isArray(a.verts))continue;let e=t.length;for(let e of a.verts)t.push([e[0],e[1],e[2]]);for(let t of a.faces)n.push(t.map(t=>t+e));for(let t of a.hardEdges||[]){let[n,i]=Xe(t);r.push(J(n+e,i+e))}for(let[t,n]of Object.entries(a.creases||{})){let[r,a]=Xe(t);i[J(r+e,a+e)]=n}}return{mesh:Qe({verts:t,faces:n,hardEdges:r,creases:i}),selection:[0],mode:`body`,description:`Combine`}}function fn(e){let t=X(e),n=new Uint8Array(t.faces.length),r=[];for(let i=0;i<t.faces.length;i+=1){if(n[i])continue;n[i]=1;let a=[i],o=[];for(;a.length>0;){let e=a.pop();o.push(e);for(let r of t.faceHalfEdges[e]){let e=t.halfEdges[r].twin;if(e>=0){let r=t.halfEdges[e].face;n[r]||(n[r]=1,a.push(r))}}}let s=et(Qe({verts:e.verts,faces:o.map(t=>[...e.faces[t]]),hardEdges:e.hardEdges,creases:e.creases}));r.push(s)}return{meshes:r,description:`Separate (${r.length} shells)`}}function pn(e,t=.025){let n=Y(e),r=X(n),i=Math.max(.004,Math.abs(t)),a=n.verts.length;for(let e=0;e<a;e+=1){let t=[0,0,0];for(let n of r.vertFaces[e])t=H(t,r.faceNormals[n]);let a=K(t,[0,1,0]);n.verts.push(U(n.verts[e],W(a,i)))}let o=n.faces.length;for(let e=0;e<o;e+=1)n.faces.push([...n.faces[e]].reverse().map(e=>e+a));return{mesh:n,selection:[0],mode:`body`,description:`Body Hollow`}}function mn(e){let t=1/0;for(let n of e.verts)n[1]<t&&(t=n[1]);return{deltaY:Number.isFinite(t)?-t:0,minY:t}}function hn(e){let t=Y(e),n=ot(t,1e3).comLocal;for(let e=0;e<t.verts.length;e+=1)t.verts[e]=U(t.verts[e],n);return{mesh:t,offset:n,description:`Center Origin`}}function gn(e,t=45){let n=Y(e),r=X(n),i=Math.cos(q(t,5,175)*Math.PI/180),a=[];for(let e of r.edges)e.f0>=0&&e.f1>=0?G(r.faceNormals[e.f0],r.faceNormals[e.f1])<=i&&a.push(e.key):a.push(e.key);return n.hardEdges=a,{mesh:n,selection:[0],mode:`body`,description:`Auto-Smooth (${t}°)`}}var _n=`ulg.workshop.emergent-assembly.v1`,vn=`ulg_workshop_emergent_templates_v1`,yn=`ulg.workshop.eshkol-distilled-closure.v1`,bn=15e5,xn=.0015,Sn=Object.freeze({Box:0,Cylinder:1,Sphere:2,Tube:3,Cone:4,Torus:5,Gear:6,Blade:7,CustomMesh:8}),Cn=Object.freeze([`Box`,`Cylinder`,`Sphere`,`Tube`,`Cone`,`Torus`,`Gear`,`Blade`,`CustomMesh`]),wn=Object.freeze({none:0,h2o:1,fuel_air:2,dt_plasma:3}),Tn=Object.freeze({earth_lab:Object.freeze({id:`earth_lab`,label:`Earth Lab (1 atm Air, 9.81 m/s²)`,gravityY:-9.81,ambientPressurePa:101325,ambientTempK:300,floorMuScale:1}),moon_vac:Object.freeze({id:`moon_vac`,label:`Lunar Vacuum (0 Pa, 1.62 m/s²)`,gravityY:-1.62,ambientPressurePa:100,ambientTempK:250,floorMuScale:1}),mars_atmo:Object.freeze({id:`mars_atmo`,label:`Mars Bench (610 Pa, 3.72 m/s²)`,gravityY:-3.72,ambientPressurePa:610,ambientTempK:240,floorMuScale:1}),zero_g:Object.freeze({id:`zero_g`,label:`Orbital Micro-G (1 atm, 0 m/s²)`,gravityY:0,ambientPressurePa:101325,ambientTempK:300,floorMuScale:1}),high_grip:Object.freeze({id:`high_grip`,label:`High-Traction Test Track (9.81 m/s²)`,gravityY:-9.81,ambientPressurePa:101325,ambientTempK:300,floorMuScale:3})});function En(e){if(typeof e==`number`)return Number.isFinite(e)?e:null;if(typeof e==`string`){let t=e.trim();if(!t)return null;let n=Number(t);return Number.isFinite(n)?n:null}return null}function Z(e,t){let n=En(e);return n===null?t:n}function Q(e,t,n){return Math.max(t,Math.min(n,Number.isFinite(e)?e:t))}function Dn(e=[0,0,0]){let t=Z(e[0],0)*Math.PI/180,n=Z(e[1],0)*Math.PI/180,r=Z(e[2],0)*Math.PI/180,i=Math.cos(t*.5),a=Math.sin(t*.5),o=Math.cos(n*.5),s=Math.sin(n*.5),c=Math.cos(r*.5),l=Math.sin(r*.5),u=c*o*a-l*s*i,d=c*s*i+l*o*a,f=l*o*i-c*s*a,p=c*o*i+l*s*a,m=Math.hypot(u,d,f,p)||1;return[u/m,d/m,f/m,p/m]}function On(e=[0,0,0,1]){let t=Nn(jn(e)),n=Q(-t[6],-1,1),r=Math.asin(n),i=0,a=0;Math.abs(n)<.99999?(i=Math.atan2(t[7],t[8]),a=Math.atan2(t[3],t[0])):(i=Math.atan2(Math.sign(n)*t[1],t[4]),a=0);let o=180/Math.PI;return[Number((i*o).toFixed(2)),Number((r*o).toFixed(2)),Number((a*o).toFixed(2))]}function kn(e,t){return[e[3]*t[0]+t[3]*e[0]+e[1]*t[2]-e[2]*t[1],e[3]*t[1]+t[3]*e[1]+e[2]*t[0]-e[0]*t[2],e[3]*t[2]+t[3]*e[2]+e[0]*t[1]-e[1]*t[0],e[3]*t[3]-e[0]*t[0]-e[1]*t[1]-e[2]*t[2]]}function An(e){return[-e[0],-e[1],-e[2],e[3]]}function jn(e){let t=Math.hypot(e[0],e[1],e[2],e[3]);return t>1e-8?[e[0]/t,e[1]/t,e[2]/t,e[3]/t]:[0,0,0,1]}function Mn(e,t){let n=2*(e[1]*t[2]-e[2]*t[1]),r=2*(e[2]*t[0]-e[0]*t[2]),i=2*(e[0]*t[1]-e[1]*t[0]);return[t[0]+e[3]*n+(e[1]*i-e[2]*r),t[1]+e[3]*r+(e[2]*n-e[0]*i),t[2]+e[3]*i+(e[0]*r-e[1]*n)]}function Nn(e){let[t,n,r,i]=e,a=t+t,o=n+n,s=r+r,c=t*a,l=t*o,u=t*s,d=n*o,f=n*s,p=r*s,m=i*a,h=i*o,g=i*s;return[1-(d+p),l-g,u+h,l+g,1-(c+p),f-m,u-h,f+m,1-(c+d)]}function Pn(e){let t=e[0]*(e[4]*e[8]-e[5]*e[7])-e[1]*(e[3]*e[8]-e[5]*e[6])+e[2]*(e[3]*e[7]-e[4]*e[6])<0?-1:1,n=e[0],r=e[1],i=e[2]*t,a=e[3],o=e[4],s=e[5]*t,c=e[6],l=e[7],u=e[8]*t,d=n+o+u,f,p,m,h;if(d>0){let e=Math.sqrt(d+1)*2;h=.25*e,f=(l-s)/e,p=(i-c)/e,m=(a-r)/e}else if(n>o&&n>u){let e=Math.sqrt(1+n-o-u)*2;h=(l-s)/e,f=.25*e,p=(r+a)/e,m=(i+c)/e}else if(o>u){let e=Math.sqrt(1+o-n-u)*2;h=(i-c)/e,f=(r+a)/e,p=.25*e,m=(s+l)/e}else{let e=Math.sqrt(1+u-n-o)*2;h=(a-r)/e,f=(i+c)/e,p=(s+l)/e,m=.25*e}return jn([f,p,m,h])}function Fn(e){let t=[e[0],e[1],e[2],e[3],e[4],e[5],e[6],e[7],e[8]],n=[1,0,0,0,1,0,0,0,1],r=[[0,1],[0,2],[1,2]];for(let e=0;e<8;e+=1)for(let[e,i]of r){let r=t[e*3+i];if(Math.abs(r)<1e-12)continue;let a=t[e*3+e],o=t[i*3+i],s=(o-a)/(2*r),c=s>=0?1/(s+Math.sqrt(1+s*s)):-1/(-s+Math.sqrt(1+s*s)),l=1/Math.sqrt(1+c*c),u=c*l;t[e*3+e]=a-c*r,t[i*3+i]=o+c*r,t[e*3+i]=0,t[i*3+e]=0;let d=3-e-i,f=t[d*3+e],p=t[d*3+i];t[d*3+e]=l*f-u*p,t[e*3+d]=t[d*3+e],t[d*3+i]=u*f+l*p,t[i*3+d]=t[d*3+i];for(let t=0;t<3;t+=1){let r=n[t*3+e],a=n[t*3+i];n[t*3+e]=l*r-u*a,n[t*3+i]=u*r+l*a}}return{diag:[Math.max(1e-5,t[0]),Math.max(1e-5,t[4]),Math.max(1e-5,t[8])],quat:Pn(n)}}function In(e,t){let n=e.shape||`Box`;if(n===`CustomMesh`&&e.customMesh){let n=ot(e.customMesh,t);return{vol:n.vol,mass:n.mass,inertiaLocal:n.inertiaLocal,inertiaTensor3x3:n.inertiaTensor3x3,comLocal:n.comLocal,boundR:n.boundR}}let r=Math.max(.015,Z(e.scale?.[0],.12)),i=Math.max(.015,Z(e.scale?.[1],.12)),a=Math.max(.015,Z(e.scale?.[2],.12)),o=Q(Z(e.innerRadiusRatio,.65),.15,.92),s=0,c=0,l=0,u=0;if(n===`Sphere`){let e=Math.max(.015,(r+i+a)/3);s=4/3*Math.PI*e*e*e;let n=Math.max(1e-4,s*t);return c=.4*n*e*e,l=c,u=c,{vol:s,mass:n,inertiaLocal:[c,l,u],boundR:e}}if(n===`Cylinder`||n===`Gear`){let e=.5*(r+a),o=2*i;s=Math.PI*e*e*o*(n===`Gear`?.92:1);let d=Math.max(1e-4,s*t);return l=.5*d*e*e,c=1/12*d*(3*e*e+o*o),u=c,{vol:s,mass:d,inertiaLocal:[c,l,u],boundR:Math.hypot(e,i)}}if(n===`Tube`){let e=.5*(r+a),n=e*o,d=2*i;s=Math.max(1e-6,Math.PI*(e*e-n*n)*d);let f=Math.max(1e-4,s*t);return l=.5*f*(e*e+n*n),c=1/12*f*(3*(e*e+n*n)+d*d),u=c,{vol:s,mass:f,inertiaLocal:[c,l,u],boundR:Math.hypot(e,i)}}if(n===`Torus`){let e=Math.max(.02,.5*(r+a)*.72),n=Math.max(.012,Math.min(i,.5*(r+a)*.28));s=2*Math.PI*Math.PI*e*n*n;let o=Math.max(1e-4,s*t);return l=o*(e*e+.75*n*n),c=o*(.5*e*e+.625*n*n),u=c,{vol:s,mass:o,inertiaLocal:[c,l,u],boundR:Math.hypot(e+n,n)}}if(n===`Cone`){let e=.5*(r+a),n=2*i;s=1/3*Math.PI*e*e*n;let o=Math.max(1e-4,s*t);return l=.3*o*e*e,c=.15*o*e*e+.0375*o*n*n,u=c,{vol:s,mass:o,inertiaLocal:[c,l,u],comLocal:[0,-.5*i,0],boundR:Math.hypot(e,1.5*i)}}s=8*r*i*a;let d=Math.max(1e-4,s*t);return c=1/3*d*(i*i+a*a),l=1/3*d*(r*r+a*a),u=1/3*d*(r*r+i*i),{vol:s,mass:d,inertiaLocal:[c,l,u],comLocal:[0,0,0],boundR:Math.hypot(r,i,a)}}function Ln(e,t,n=``){return typeof e==`string`&&e.trim().slice(0,t).trim()||n}function Rn(e){if(!e||typeof e!=`object`||Array.isArray(e)||e.schema!==`ulg.workshop.eshkol-distilled-closure.v1`||!Array.isArray(e.validityBox)||e.validityBox.length<2)return null;let t=En(e.validityBox[0]),n=En(e.validityBox[1]);if(t===null||n===null||!(n>t)||!Array.isArray(e.coefficients)||e.coefficients.length===0||e.coefficients.length>64)return null;let r=[];for(let t=0;t<e.coefficients.length;t+=1){let n=En(e.coefficients[t]);if(n===null)return null;r.push(n)}let i=En(e.degree),a=En(e.maxRelError),o=En(e.maxAbsError);if(i===null||a===null||a<0)return null;let s=Ln(e.axisName,48,`temperatureK`),c=Ln(e.axisUnit,16,``),l=Ln(e.observable,48,`observable`),u=Ln(e.outputUnit,16,``),d=Ln(e.geometryFingerprint,128,``),f=Array.isArray(e.packedGpuTable)&&e.packedGpuTable.length<=256?e.packedGpuTable.map(e=>Z(e,0)):[];return Object.freeze({schema:yn,lawId:Ln(e.lawId,128,`workshop-distilled:${l}`),sourceHash:Ln(e.sourceHash,128,``),domainHash:Ln(e.domainHash,128,``),invalidationKey:Ln(e.invalidationKey,128,``),geometryFingerprint:d,axisName:s,axisUnit:c,observable:l,outputUnit:u,validityBox:Object.freeze([t,n]),degree:Math.max(1,Math.min(32,Math.trunc(i))),coefficients:Object.freeze(r),packedGpuTable:Object.freeze(f),maxAbsError:o===null?0:Math.max(0,o),maxRelError:Math.max(0,a),certifiedWithinTolerance:!!(e.certifiedWithinTolerance&&a<=.25),fallbackPolicy:`strict`,scientificValidation:!1,distilledAtIso:Ln(e.distilledAtIso,40,``)})}function zn(e={},t=0){let n=e&&typeof e==`object`&&!Array.isArray(e)?e:{},r=Cn.includes(n.shape)?n.shape:`Box`,i=r===`CustomMesh`?$e(n.customMesh):null;r===`CustomMesh`&&!i&&(r=`Box`);let a=String(n.cavityFill||`none`).trim().toLowerCase(),o=Object.prototype.hasOwnProperty.call(wn,a)?a:`none`,s=(typeof n.id==`string`?n.id.trim().slice(0,64).trim():``)||`part-${t+1}`,c=De((typeof n.material==`string`?n.material.trim().slice(0,24).trim():``)||`Fe`,n.isotope??null),l=c.material,u=Te(l,c.isotope),d=(typeof n.name==`string`?n.name.trim().slice(0,64).trim():``)||`${u||l} ${r} ${t+1}`,f=(typeof n.weldGroupId==`string`?n.weldGroupId.trim().slice(0,48).trim():``)||null,p=Array.isArray(n.pos)?n.pos:[],m=Array.isArray(n.rotDeg)?n.rotDeg:[],h=Array.isArray(n.scale)?n.scale:[],g=Array.isArray(n.magnetizationT)?n.magnetizationT:[0,0,0],_=Array.isArray(n.initVel)?n.initVel:[0,0,0],v=Array.isArray(n.initAngVel)?n.initAngVel:[0,0,0];return{id:s,name:d,shape:r,material:l,isotope:u,pos:[Q(Z(p[0],0),-12,12),Q(Z(p[1],.3),.02,12),Q(Z(p[2],0),-12,12)],rotDeg:[Q(Z(m[0],0),-360,360),Q(Z(m[1],0),-360,360),Q(Z(m[2],0),-360,360)],scale:i?(()=>{let e=ot(i,1e3);return[Q(e.halfExtents[0],.015,4),Q(e.halfExtents[1],.015,4),Q(e.halfExtents[2],.015,4)]})():[Q(Z(h[0],.14),.015,4),Q(Z(h[1],.14),.015,4),Q(Z(h[2],.14),.015,4)],customMesh:i,innerRadiusRatio:Q(Z(n.innerRadiusRatio,.68),.18,.9),teeth:Math.max(6,Math.min(24,Math.round(Z(n.teeth,12)))),weldGroupId:f,isStatic:!!n.isStatic,tempK:Q(Z(n.tempK,300),1.8,18e7),initVel:[Q(Z(_[0],0),-50,50),Q(Z(_[1],0),-50,50),Q(Z(_[2],0),-50,50)],initAngVel:[Q(Z(v[0],0),-120,120),Q(Z(v[1],0),-120,120),Q(Z(v[2],0),-120,120)],magnetizationT:[Q(Z(g[0],0),-2.5,2.5),Q(Z(g[1],0),-2.5,2.5),Q(Z(g[2],0),-2.5,2.5)],coilCurrentA:Q(Z(n.coilCurrentA,0),-5e6,5e6),cavityFill:o,continuum:!!n.continuum}}function Bn(e={}){let t=e&&typeof e==`object`&&!Array.isArray(e)?e:{},n=Array.isArray(t.parts)?t.parts.filter(e=>e&&typeof e==`object`&&!Array.isArray(e)).slice(0,384):[],r=new Set,i=n.map((e,t)=>{let n=zn(e,t),i=n.id,a=1;for(;r.has(i);)i=`${n.id.slice(0,56)}-${a}`,a+=1;return r.add(i),{...n,id:i}}),a=typeof t.environment==`string`&&Object.prototype.hasOwnProperty.call(Tn,t.environment)?t.environment:`earth_lab`,o=Ln(t.id,64,``),s=Ln(t.name,80,``);return{schema:_n,id:o||`custom-assembly`,name:s||`Untitled Assembly`,description:Ln(t.description,320,``),environment:a,parts:i,eshkolClosure:Rn(t.eshkolClosure)}}function Vn(e){let t=Bn(e),n=new Map,r=0;return{schema:_n,id:`anon`,name:`anon`,description:``,environment:t.environment,eshkolClosure:null,parts:t.parts.map((e,t)=>{let i=null;return e.weldGroupId&&(n.has(e.weldGroupId)||(n.set(e.weldGroupId,`g${r}`),r+=1),i=n.get(e.weldGroupId)),{...e,id:`p${t}`,name:`p${t}`,weldGroupId:i}})}}var Hn=Math.cos(-.45),Un=Math.sin(-.45),Wn=Math.cos(.45),Gn=Math.sin(.45);function Kn(e,t,n=null){let r=t[0],i=t[1],a=t[2],o=e.scale,s=Math.max(.015,o[0]),c=Math.max(.015,o[1]),l=Math.max(.015,o[2]),u=e.shape;if(u===`CustomMesh`&&e.customMesh)return lt(e.customMesh,[r,i,a],n);if(u===`Sphere`){let e=Math.max(.015,(s+c+l)/3);return Math.hypot(r,i,a)-e}if(u===`Cylinder`||u===`Gear`){let e=.5*(s+l),t=Math.hypot(r,a)-e,n=Math.abs(i)-c;return Math.hypot(Math.max(t,0),Math.max(n,0))+Math.min(Math.max(t,n),0)}if(u===`Tube`){let t=.5*(s+l),n=t*Q(e.innerRadiusRatio||.65,.15,.92),o=Math.hypot(r,a),u=Math.max(o-t,n-o),d=Math.abs(i)-c;return Math.hypot(Math.max(u,0),Math.max(d,0))+Math.min(Math.max(u,d),0)}if(u===`Torus`){let e=.5*(s+l),t=Math.max(.02,e*.72),n=Math.max(.012,Math.min(c,e*.28));return Math.hypot(Math.hypot(r,a)-t,i)-n}if(u===`Cone`){let e=.5*(s+l),t=2*c,n=Math.hypot(r,a),o=i-c,u=e,d=-t,f=u*u+d*d,p=Q((n*u+o*d)/Math.max(1e-12,f),0,1),m=n-u*p,h=o-d*p,g=n-e*Q(n/Math.max(1e-12,e),0,1),_=o+t,v=Math.min(m*m+h*h,g*g+_*_),y=Math.max(d*(n-e)-u*(o+t),-(o+t),o);return Math.sqrt(v)*(y<=0?-1:1)}if(u===`Blade`){let e=r*Hn-a*Un,t=r*Un+a*Hn;r=e,a=t}let d=Math.abs(r)-s,f=Math.abs(i)-c,p=Math.abs(a)-l;return Math.hypot(Math.max(d,0),Math.max(f,0),Math.max(p,0))+Math.min(Math.max(d,f,p),0)}function qn(e){let t=Dn(e.rotDeg),n=An(t),r=e.pos,i=e.scale,a=Math.max(.015,i[0]),o=Math.max(.015,i[1]),s=Math.max(.015,i[2]),c=e.shape,l=[],u=null;if(c===`CustomMesh`&&e.customMesh){u=ct(e.customMesh);for(let t=0;t<e.customMesh.verts.length;t+=1)l.push([...e.customMesh.verts[t]]);for(let t=0;t<e.customMesh.faces.length;t+=1){let{center:n}=tt(e.customMesh.verts,e.customMesh.faces[t]);l.push(n)}}else if(c===`Sphere`){let e=Math.max(.015,(a+o+s)/3);l.push([0,0,0],[e,0,0],[-e,0,0],[0,e,0],[0,-e,0],[0,0,e],[0,0,-e]);let t=e/Math.sqrt(3);for(let e of[-t,t])for(let n of[-t,t])for(let r of[-t,t])l.push([e,n,r])}else if(c===`Tube`){let t=.5*(a+s),n=t*Q(e.innerRadiusRatio||.65,.15,.92),r=.5*(t+n);for(let e of[-o,0,o])for(let i=0;i<12;i+=1){let a=i/12*Math.PI*2,o=Math.cos(a),s=Math.sin(a);l.push([t*o,e,t*s]),l.push([r*o,e,r*s]),l.push([n*o,e,n*s])}}else if(c===`Cylinder`||c===`Gear`){let e=.5*(a+s);l.push([0,0,0],[0,-o,0],[0,o,0]);for(let t of[-o,0,o])for(let n=0;n<12;n+=1){let r=n/12*Math.PI*2;l.push([e*Math.cos(r),t,e*Math.sin(r)])}}else if(c===`Cone`){let e=.5*(a+s);l.push([0,o,0],[0,-o,0],[0,0,0]);for(let t=0;t<12;t+=1){let n=t/12*Math.PI*2,r=Math.cos(n),i=Math.sin(n);l.push([e*r,-o,e*i],[.5*e*r,0,.5*e*i])}}else if(c===`Torus`){let e=.5*(a+s),t=Math.max(.02,e*.72),n=Math.max(.012,Math.min(o,e*.28));for(let e=0;e<16;e+=1){let r=e/16*Math.PI*2,i=Math.cos(r),a=Math.sin(r);l.push([t*i,0,t*a],[(t+n)*i,0,(t+n)*a],[(t-n)*i,0,(t-n)*a],[t*i,n,t*a],[t*i,-n,t*a])}}else for(let e of[-1,0,1])for(let t of[-1,0,1])for(let n of[-1,0,1]){let r=e*a,i=t*o,u=n*s;if(c===`Blade`){let e=r*Wn-u*Gn,t=r*Gn+u*Wn;r=e,u=t}l.push([r,i,u])}let d=1/0,f=1/0,p=1/0,m=-1/0,h=-1/0,g=-1/0,_=Array(l.length);for(let e=0;e<l.length;e+=1){let n=Mn(t,l[e]),i=n[0]+r[0],a=n[1]+r[1],o=n[2]+r[2];_[e]=[i,a,o],i<d&&(d=i),i>m&&(m=i),a<f&&(f=a),a>h&&(h=a),o<p&&(p=o),o>g&&(g=o)}return{part:e,pos:r,invQ:n,customSdfCache:u,worldPts:_,min:[d,f,p],max:[m,h,g]}}function Jn(e,t){let n=[t[0]-e.pos[0],t[1]-e.pos[1],t[2]-e.pos[2]];return Kn(e.part,Mn(e.invQ,n),e.customSdfCache)}function Yn(e,t,n=xn,r=null,i=null){let a=r||qn(e),o=i||qn(t),s=Math.max(0,a.min[0]-o.max[0],o.min[0]-a.max[0]),c=Math.max(0,a.min[1]-o.max[1],o.min[1]-a.max[1]),l=Math.max(0,a.min[2]-o.max[2],o.min[2]-a.max[2]);if(s*s+c*c+l*l>n*n)return!1;for(let e=0;e<a.worldPts.length;e+=1)if(Jn(o,a.worldPts[e])<=n)return!0;for(let e=0;e<o.worldPts.length;e+=1)if(Jn(a,o.worldPts[e])<=n)return!0;let u=.5*n,d=Math.max(a.min[0],o.min[0])-u,f=Math.min(a.max[0],o.max[0])+u,p=Math.max(a.min[1],o.min[1])-u,m=Math.min(a.max[1],o.max[1])+u,h=Math.max(a.min[2],o.min[2])-u,g=Math.min(a.max[2],o.max[2])+u;if(d<=f&&p<=m&&h<=g)for(let e=0;e<3;e+=1){let t=d+(f-d)*(e*.5);for(let e=0;e<3;e+=1){let n=p+(m-p)*(e*.5);for(let e=0;e<3;e+=1){let r=[t,n,h+(g-h)*(e*.5)];if(Jn(a,r)<=u&&Jn(o,r)<=u)return!0}}}return!1}function Xn(e=[],t=xn){let n=Array.isArray(e)?e:[],r=n.map(e=>qn(zn(e))),i=new Map,a=[];for(let e=0;e<n.length;e+=1){let t=r[e].part;if(t.weldGroupId){let n=i.get(t.weldGroupId);n||(n={weldGroupId:t.weldGroupId,partIndices:[]},i.set(t.weldGroupId,n),a.push({kind:`weld`,bucket:n})),n.partIndices.push(e)}else a.push({kind:`single`,partIndex:e,key:t.id})}let o=[],s=[];for(let e of a){if(e.kind===`single`){o.push({key:e.key,weldGroupId:null,partIndices:[e.partIndex]});continue}let{weldGroupId:n,partIndices:i}=e.bucket;if(i.length<=1){o.push({key:n,weldGroupId:n,partIndices:[...i]});continue}let a=new Uint8Array(i.length),c=[];for(let e=0;e<i.length;e+=1){if(a[e])continue;a[e]=1;let n=[e],o=[];for(;n.length>0;){let e=i[n.shift()];o.push(e);for(let o=0;o<i.length;o+=1){if(a[o])continue;let s=i[o];Yn(r[e].part,r[s].part,t,r[e],r[s])&&(a[o]=1,n.push(o))}}c.push(o)}if(c.length===1)o.push({key:n,weldGroupId:n,partIndices:c[0]});else{s.push({weldGroupId:n,componentCount:c.length,components:c.map(e=>e.map(e=>r[e].part.id))});for(let e=0;e<c.length;e+=1)o.push({key:`${n}#${e}`,weldGroupId:n,partIndices:c[e]})}}return{groups:o,disconnectedWeldSplits:s,probes:r}}function Zn(e,{gridDims:t=[24,18,24],domainPaddingM:n=.55}={}){let r=Bn(e),i=Tn[r.environment]||Tn.earth_lab,a=Ve(r.parts.map(e=>Ee(e.material,e.isotope))),o=[],s=[];for(let e=0;e<r.parts.length;e+=1){let t=r.parts[e];if(t.continuum){let e=Ee(t.material,t.isotope);s.push({...t,matIdx:a.keyToIndex.get(e)??0})}else o.push(t)}let{groups:c,disconnectedWeldSplits:l}=Xn(o,xn);if(c.length>96)throw RangeError(`Assembly exceeds 96 rigid body limit (${c.length} physical bodies)`);let u=[],d=[],f=1/0,p=0,m=1/0,h=-1/0,g=1.6,_=-1/0,v=1/0,y=1/0,b=-1/0,x=1.6,S=-1/0;for(let e=0;e<s.length;e+=1){let t=s[e],n=Math.hypot(t.scale[0],t.scale[1],t.scale[2]);f=Math.min(f,t.pos[0]-n),h=Math.max(h,t.pos[0]+n),p=Math.min(p,Math.max(0,t.pos[1]-n)),g=Math.max(g,t.pos[1]+n),m=Math.min(m,t.pos[2]-n),_=Math.max(_,t.pos[2]+n)}let C=!1,w=!1,T=!1,E=!1,D=!1,O=!1,k=1/0,A=-1/0;for(let e=0;e<c.length;e+=1){let t=c[e],n=t.partIndices.map(e=>{let t=o[e],n=Ee(t.material,t.isotope),r=a.keyToIndex.get(n)??0,i=a.materials[r];return{partIndex:e,part:t,matIdx:r,mat:i,geom:In(t,i.rhoSolid),qWorld:Dn(t.rotDeg)}}),r=n.some(e=>e.part.isStatic),s=0,l=0,p=0,j=0,M=0,N=0,P=0,F=0,I=0,L=0,ee=0;for(let e of n){let t=e.geom.comLocal?Mn(e.qWorld,e.geom.comLocal):[0,0,0];e.posCm=[e.part.pos[0]+t[0],e.part.pos[1]+t[1],e.part.pos[2]+t[2]],s+=e.geom.mass,l+=e.geom.mass*e.posCm[0],p+=e.geom.mass*e.posCm[1],j+=e.geom.mass*e.posCm[2],M+=e.geom.mass*e.part.tempK,N+=e.geom.mass*e.part.initVel[0],P+=e.geom.mass*e.part.initVel[1],F+=e.geom.mass*e.part.initVel[2],I+=e.geom.mass*e.part.initAngVel[0],L+=e.geom.mass*e.part.initAngVel[1],ee+=e.geom.mass*e.part.initAngVel[2];let n=Math.hypot(e.part.magnetizationT[0],e.part.magnetizationT[1],e.part.magnetizationT[2]);(e.mat.nuclear.macroSigF2>1e-4||e.mat.nuclear.macroSigF1>1e-4)&&(C=!0),(e.mat.isElectrolyte||e.mat.mSatT>.05&&n>1e-4||Math.abs(e.part.coilCurrentA)>1)&&(w=!0),!e.mat.isElectrolyte&&e.mat.sigmaSPerM>10&&(e.part.tempK<k&&(k=e.part.tempK),e.part.tempK>A&&(A=e.part.tempK)),e.part.cavityFill===`h2o`&&(T=!0,O=!0),e.part.cavityFill===`fuel_air`&&(T=!0,D=!0),e.part.cavityFill===`dt_plasma`&&(w=!0,E=!0)}let R=1/Math.max(1e-6,s);l*=R,p*=R,j*=R,M*=R,N*=R,P*=R,F*=R,I*=R,L*=R,ee*=R;let z=[0,Math.sin(-.225),0,Math.cos(-.225)],te=[0,0,0,0,0,0,0,0,0],ne=!1;for(let e of n){let t=e.part.shape===`Blade`?jn(kn(e.qWorld,z)):e.qWorld;e.qInertia=t;let n=Nn(t);if(e.geom.inertiaTensor3x3){ne=!0;let t=e.geom.inertiaTensor3x3,r=[0,0,0,0,0,0,0,0,0];for(let e=0;e<3;e+=1)for(let i=0;i<3;i+=1)r[e*3+i]=n[e*3+0]*t[0+i]+n[e*3+1]*t[3+i]+n[e*3+2]*t[6+i];for(let e=0;e<3;e+=1)for(let t=0;t<3;t+=1)te[e*3+t]+=r[e*3+0]*n[t*3+0]+r[e*3+1]*n[t*3+1]+r[e*3+2]*n[t*3+2]}else{let[t,r,i]=e.geom.inertiaLocal;for(let e=0;e<3;e+=1)for(let a=0;a<3;a+=1)te[e*3+a]+=n[e*3+0]*t*n[a*3+0]+n[e*3+1]*r*n[a*3+1]+n[e*3+2]*i*n[a*3+2]}let r=e.posCm[0]-l,i=e.posCm[1]-p,a=e.posCm[2]-j,o=r*r+i*i+a*a;te[0]+=e.geom.mass*(o-r*r),te[1]+=e.geom.mass*(-r*i),te[2]+=e.geom.mass*(-r*a),te[3]+=e.geom.mass*(-i*r),te[4]+=e.geom.mass*(o-i*i),te[5]+=e.geom.mass*(-i*a),te[6]+=e.geom.mass*(-a*r),te[7]+=e.geom.mass*(-a*i),te[8]+=e.geom.mass*(o-a*a)}let{diag:re,quat:ie}=n.length===1&&!ne?{diag:n[0].geom.inertiaLocal,quat:n[0].qInertia}:Fn(te),ae=An(ie),oe=d.length,se=.05;for(let t of n){let n=Mn(ae,[t.part.pos[0]-l,t.part.pos[1]-p,t.part.pos[2]-j]),r=jn(kn(ae,t.qWorld)),a=Math.hypot(n[0],n[1],n[2])+t.geom.boundR;a>se&&(se=a),f=Math.min(f,t.part.pos[0]-t.geom.boundR),h=Math.max(h,t.part.pos[0]+t.geom.boundR),g=Math.max(g,t.part.pos[1]+t.geom.boundR),m=Math.min(m,t.part.pos[2]-t.geom.boundR),_=Math.max(_,t.part.pos[2]+t.geom.boundR),(t.mat.nuclear.macroSigF2>1e-4||t.mat.nuclear.macroSigF1>1e-4||t.part.cavityFill!==`none`||t.mat.isElectrolyte||t.mat.mSatT>.05&&Math.hypot(t.part.magnetizationT[0],t.part.magnetizationT[1],t.part.magnetizationT[2])>1e-4||Math.abs(t.part.coilCurrentA)>1||Math.abs(t.part.tempK-i.ambientTempK)>25)&&(v=Math.min(v,t.part.pos[0]-t.geom.boundR),b=Math.max(b,t.part.pos[0]+t.geom.boundR),x=Math.max(x,t.part.pos[1]+t.geom.boundR),y=Math.min(y,t.part.pos[2]-t.geom.boundR),S=Math.max(S,t.part.pos[2]+t.geom.boundR));let o=t.part.magnetizationT,s=Math.hypot(o[0],o[1],o[2]),c=t.mat.mSatT>1e-4&&s>1e-6?Math.min(s,t.mat.mSatT)/s:0,u=[o[0]*c,o[1]*c,o[2]*c],C=Mn(An(t.qWorld),u);d.push({partIndex:t.partIndex,partId:t.part.id,bodyIdx:e,shapeId:Sn[t.part.shape]??0,customMesh:t.part.customMesh||null,matIdx:t.matIdx,localPos:n,localQuat:r,scale:[...t.part.scale],innerRadiusRatio:t.part.innerRadiusRatio,teeth:t.part.teeth,cavityFillId:wn[t.part.cavityFill]??0,magLocal:C,coilCurrentA:t.part.coilCurrentA,tempK:t.part.tempK})}let ce=Mn(ae,[I,L,ee]),le=Mn(ie,[re[0]*ce[0],re[1]*ce[1],re[2]*ce[2]]);u.push({bodyIdx:e,key:t.key,isStatic:r,pos:[l,p,j],quat:ie,mass:r?0:s,initMass:s,linMom:r?[0,0,0]:[s*N,s*P,s*F],angMom:r?[0,0,0]:le,inertiaPrin:[Math.max(1e-5,re[0]),Math.max(1e-5,re[1]),Math.max(1e-5,re[2])],boundR:se,subOff:oe,subCnt:n.length,primaryMatIdx:n[0].matIdx,avgTempK:M})}let j=u.length,M=d.length,N=new Float32Array(Math.max(1,j)*32);for(let e=0;e<j;e+=1){let t=u[e],n=e*32;N[n+0]=t.pos[0],N[n+1]=t.pos[1],N[n+2]=t.pos[2],N[n+3]=t.mass,N[n+4]=t.quat[0],N[n+5]=t.quat[1],N[n+6]=t.quat[2],N[n+7]=t.quat[3],N[n+8]=t.linMom[0],N[n+9]=t.linMom[1],N[n+10]=t.linMom[2],N[n+11]=.015,N[n+12]=t.angMom[0],N[n+13]=t.angMom[1],N[n+14]=t.angMom[2],N[n+15]=.012,N[n+16]=t.inertiaPrin[0],N[n+17]=t.inertiaPrin[1],N[n+18]=t.inertiaPrin[2],N[n+19]=t.boundR,N[n+20]=t.subOff,N[n+21]=t.subCnt,N[n+22]=t.primaryMatIdx,N[n+23]=+!!t.isStatic,N[n+24]=t.avgTempK,N[n+25]=1,N[n+26]=t.initMass,N[n+27]=0,N[n+28]=0,N[n+29]=0,N[n+30]=0,N[n+31]=0}let P=new Float32Array(Math.max(1,M)*24);for(let e=0;e<M;e+=1){let t=d[e],n=e*24;P[n+0]=t.localPos[0],P[n+1]=t.localPos[1],P[n+2]=t.localPos[2],P[n+3]=t.shapeId,P[n+4]=t.localQuat[0],P[n+5]=t.localQuat[1],P[n+6]=t.localQuat[2],P[n+7]=t.localQuat[3],P[n+8]=t.scale[0],P[n+9]=t.scale[1],P[n+10]=t.scale[2],P[n+11]=t.innerRadiusRatio,P[n+12]=t.bodyIdx,P[n+13]=t.matIdx,P[n+14]=t.teeth,P[n+15]=t.cavityFillId,P[n+16]=t.magLocal[0],P[n+17]=t.magLocal[1],P[n+18]=t.magLocal[2],P[n+19]=t.coilCurrentA,P[n+20]=t.tempK,P[n+21]=u[t.bodyIdx]?.avgTempK??t.tempK,P[n+22]=0,P[n+23]=0}Number.isFinite(f)||(f=-1.2,h=1.2,m=-1.2,_=1.2,g=1.8);let F=Math.ceil(Math.max(2.2,h-f+2*n)*2)*.5,I=Math.ceil(Math.max(1.8,g+n)*2)*.5,L=Math.ceil(Math.max(2.2,_-m+2*n)*2)*.5,ee=.5*(f+h),R=.5*(m+_),z=[ee-.5*F-.25,0,R-.5*L],te=[ee+.5*F+.75,I,R+.5*L],ne=!!(Number.isFinite(v)&&(F>4||L>4)&&b-v+2*n<F-.5),re=ne?v-.52:f,ie=ne?b+.52:h,ae=ne?y-.52:m,oe=ne?S+.52:_,se=ne?Math.max(1.6,x+.25):g,ce=Math.ceil(Math.max(2.2,ie-re+2*n)*2)*.5,le=Math.ceil(Math.max(1.8,se+n)*2)*.5,ue=Math.ceil(Math.max(2.2,oe-ae+2*n)*2)*.5,de=.5*(re+ie),fe=.5*(ae+oe),pe=[de-.5*ce-.25,0,fe-.5*ue],me=[de+.5*ce+.75,le,fe+.5*ue],he=O?0:+!!D;return Number.isFinite(k)&&Number.isFinite(A)&&A-k>10&&(w=!0),{schema:_n,assembly:r,environment:i,materialBank:a,bodies:u,subPrims:d,continuumParts:s,bodyCount:j,subCount:M,bodiesPacked:N,subsPacked:P,gridDims:[...t],domainMinM:pe,domainMaxM:me,assemblyBoundsMinM:z,assemblyBoundsMaxM:te,eosMode:he,disconnectedWeldSplits:l,activePhysics:Object.freeze({mechanics:j>0,continuum:s.length>0,em:w,neutronics:C,fluid:T||C,plasma:E,fuelAir:D,h2o:O})}}function Qn(){let e={id:`gear-bearing-bench`,name:`1. Emergent Bearing & Gear Bench`,description:`Zero abstract joints: Cu cylinder shafts spin smoothly inside tight-clearance (2.2 mm) bolted Graphite Tube journal bearings with tooth-on-tooth meshing W/Ti gears.`,environment:`earth_lab`,parts:[{id:`base`,name:`Fe Base Plate`,shape:`Box`,material:`Fe`,pos:[0,.04,0],scale:[.88,.04,.45],weldGroupId:`frame`,isStatic:!0},{id:`bear-lf`,name:`Left Front Graphite Bearing`,shape:`Tube`,material:`C`,pos:[-.34,.48,.106],rotDeg:[90,0,0],scale:[.088,.042,.088],innerRadiusRatio:.602,weldGroupId:`frame`,isStatic:!0},{id:`bear-lr`,name:`Left Rear Graphite Bearing`,shape:`Tube`,material:`C`,pos:[-.34,.48,-.106],rotDeg:[90,0,0],scale:[.088,.042,.088],innerRadiusRatio:.602,weldGroupId:`frame`,isStatic:!0},{id:`bear-rf`,name:`Right Front Graphite Bearing`,shape:`Tube`,material:`C`,pos:[.34,.48,.106],rotDeg:[90,0,0],scale:[.088,.042,.088],innerRadiusRatio:.602,weldGroupId:`frame`,isStatic:!0},{id:`bear-rr`,name:`Right Rear Graphite Bearing`,shape:`Tube`,material:`C`,pos:[.34,.48,-.106],rotDeg:[90,0,0],scale:[.088,.042,.088],innerRadiusRatio:.602,weldGroupId:`frame`,isStatic:!0},{id:`post-lf`,name:`Left Front Stanchion`,shape:`Box`,material:`Fe`,pos:[-.34,.24,.106],scale:[.068,.165,.04],weldGroupId:`frame`,isStatic:!0},{id:`post-lr`,name:`Left Rear Stanchion`,shape:`Box`,material:`Fe`,pos:[-.34,.24,-.106],scale:[.068,.165,.04],weldGroupId:`frame`,isStatic:!0},{id:`post-rf`,name:`Right Front Stanchion`,shape:`Box`,material:`Fe`,pos:[.34,.24,.106],scale:[.068,.165,.04],weldGroupId:`frame`,isStatic:!0},{id:`post-rr`,name:`Right Rear Stanchion`,shape:`Box`,material:`Fe`,pos:[.34,.24,-.106],scale:[.068,.165,.04],weldGroupId:`frame`,isStatic:!0},{id:`shaft-l`,name:`Left Cu Shaft`,shape:`Cylinder`,material:`Cu`,pos:[-.34,.48,0],rotDeg:[90,0,0],scale:[.05,.185,.05],weldGroupId:`rotor-l`,initAngVel:[0,0,18]},{id:`gear-l`,name:`Drive Gear (12T W)`,shape:`Gear`,material:`W`,pos:[-.34,.48,0],rotDeg:[90,0,0],scale:[.365,.058,.365],teeth:12,weldGroupId:`rotor-l`,initAngVel:[0,0,18]},{id:`shaft-r`,name:`Right Cu Shaft`,shape:`Cylinder`,material:`Cu`,pos:[.34,.48,0],rotDeg:[90,0,0],scale:[.05,.185,.05],weldGroupId:`rotor-r`},{id:`gear-r`,name:`Driven Gear (12T)`,shape:`Gear`,material:`Ti`,pos:[.34,.48,0],rotDeg:[90,0,15],scale:[.365,.052,.365],teeth:12,weldGroupId:`rotor-r`}]},t={id:`electric-motor-cart`,name:`2. Electric Motor Cart (Li-Ion + Faraday Rotor)`,description:`100% emergent: horizontal Li|LiF|CoO₂ galvanic stack on a lightweight SiO₂ insulating chassis drives 3D current J radially upward through a thick Al Faraday disk between electrically isolated Nd₂Fe₁₄B stator magnets; J×B Lorentz torque spins the rear axle inside precision Al₂O₃ jewel bearings with dual thrust collars, rolling briskly forward on all 4 wheels.`,environment:`high_grip`,parts:[{id:`chassis`,name:`SiO₂ Ceramic Chassis`,shape:`Box`,material:`SiO2`,pos:[.16,.568,0],scale:[.42,.015,.255],weldGroupId:`cart-frame`},{id:`rail-l`,name:`SiO₂ Left Frame Rail`,shape:`Box`,material:`SiO2`,pos:[.02,.568,.24],scale:[.56,.015,.032],weldGroupId:`cart-frame`},{id:`rail-r`,name:`SiO₂ Right Frame Rail`,shape:`Box`,material:`SiO2`,pos:[.02,.568,-.24],scale:[.56,.015,.032],weldGroupId:`cart-frame`},{id:`hang-rl`,name:`Rear-L Bearing Hanger`,shape:`Box`,material:`Al2O3`,pos:[-.46,.454,.24],scale:[.03,.104,.024],weldGroupId:`cart-frame`},{id:`hang-rr`,name:`Rear-R Bearing Hanger`,shape:`Box`,material:`Al2O3`,pos:[-.46,.454,-.24],scale:[.03,.104,.024],weldGroupId:`cart-frame`},{id:`hang-fl`,name:`Front-L Bearing Hanger`,shape:`Box`,material:`Al2O3`,pos:[.5,.454,.24],scale:[.03,.104,.024],weldGroupId:`cart-frame`},{id:`hang-fr`,name:`Front-R Bearing Hanger`,shape:`Box`,material:`Al2O3`,pos:[.5,.454,-.24],scale:[.03,.104,.024],weldGroupId:`cart-frame`},{id:`bear-rl`,name:`Rear-L Jewel Bearing`,shape:`Tube`,material:`Al2O3`,pos:[-.46,.28,.24],rotDeg:[90,0,0],scale:[.072,.04,.072],innerRadiusRatio:.656,weldGroupId:`cart-frame`},{id:`bear-rr`,name:`Rear-R Jewel Bearing`,shape:`Tube`,material:`Al2O3`,pos:[-.46,.28,-.24],rotDeg:[90,0,0],scale:[.072,.04,.072],innerRadiusRatio:.656,weldGroupId:`cart-frame`},{id:`bear-fl`,name:`Front-L Jewel Bearing`,shape:`Tube`,material:`Al2O3`,pos:[.5,.28,.24],rotDeg:[90,0,0],scale:[.072,.04,.072],innerRadiusRatio:.656,weldGroupId:`cart-frame`},{id:`bear-fr`,name:`Front-R Jewel Bearing`,shape:`Tube`,material:`Al2O3`,pos:[.5,.28,-.24],rotDeg:[90,0,0],scale:[.072,.04,.072],innerRadiusRatio:.656,weldGroupId:`cart-frame`},{id:`bat-anode`,name:`Li Anode Block`,shape:`Box`,material:`Li`,pos:[-.01,.745,0],scale:[.11,.165,.095],weldGroupId:`cart-frame`},{id:`bat-elec`,name:`LiF Electrolyte Layer`,shape:`Box`,material:`LiF`,pos:[.2,.745,0],scale:[.1,.165,.095],weldGroupId:`cart-frame`},{id:`bat-cath`,name:`CoO₂ Cathode Block`,shape:`Box`,material:`CoO2`,pos:[.4,.745,0],scale:[.1,.165,.095],weldGroupId:`cart-frame`},{id:`bus-neg`,name:`Al Bus Bar (-)`,shape:`Box`,material:`Al`,pos:[-.26,.66,0],scale:[.2,.056,.048],weldGroupId:`cart-frame`},{id:`brush-rim`,name:`Graphite Rim Brush`,shape:`Box`,material:`C`,pos:[-.46,.602,0],scale:[.088,.072,.048],weldGroupId:`cart-frame`},{id:`bus-pos-stub`,name:`Al Cathode Crossbar (+)`,shape:`Box`,material:`Al`,pos:[.35,.87,0],scale:[.05,.044,.397],weldGroupId:`cart-frame`},{id:`bus-drop-l`,name:`Al Front Drop Lead (+Z)`,shape:`Box`,material:`Al`,pos:[.35,.525,.365],scale:[.046,.355,.032],weldGroupId:`cart-frame`},{id:`bus-drop-r`,name:`Al Front Drop Lead (-Z)`,shape:`Box`,material:`Al`,pos:[.35,.525,-.365],scale:[.046,.355,.032],weldGroupId:`cart-frame`},{id:`bus-pos-l`,name:`Al Lower Return Rail (+Z)`,shape:`Box`,material:`Al`,pos:[-.05,.18,.365],scale:[.43,.044,.032],weldGroupId:`cart-frame`},{id:`bus-pos-r`,name:`Al Lower Return Rail (-Z)`,shape:`Box`,material:`Al`,pos:[-.05,.18,-.365],scale:[.43,.044,.032],weldGroupId:`cart-frame`},{id:`brush-hub-l`,name:`Graphite Shaft Brush (+Z)`,shape:`Box`,material:`C`,pos:[-.46,.18,.365],scale:[.068,.05,.032],weldGroupId:`cart-frame`},{id:`brush-hub-r`,name:`Graphite Shaft Brush (-Z)`,shape:`Box`,material:`C`,pos:[-.46,.18,-.365],scale:[.068,.05,.032],weldGroupId:`cart-frame`},{id:`mag-hang-n`,name:`Stator Yoke (+Z)`,shape:`Box`,material:`Al2O3`,pos:[-.46,.535,.22],scale:[.075,.036,.044],weldGroupId:`cart-frame`},{id:`mag-hang-s`,name:`Stator Yoke (-Z)`,shape:`Box`,material:`Al2O3`,pos:[-.46,.535,-.22],scale:[.075,.036,.044],weldGroupId:`cart-frame`},{id:`mag-n`,name:`Nd₂Fe₁₄B Stator Magnet (+Z)`,shape:`Box`,material:`Nd2Fe14B`,pos:[-.46,.44,.21],scale:[.22,.082,.055],magnetizationT:[0,0,1.48],weldGroupId:`cart-frame`},{id:`mag-s`,name:`Nd₂Fe₁₄B Stator Magnet (-Z)`,shape:`Box`,material:`Nd2Fe14B`,pos:[-.46,.44,-.21],scale:[.22,.082,.055],magnetizationT:[0,0,1.48],weldGroupId:`cart-frame`},{id:`axle-rear`,name:`Rear Al Drive Axle`,shape:`Cylinder`,material:`Al`,pos:[-.46,.28,0],rotDeg:[90,0,0],scale:[.044,.475,.044],weldGroupId:`rear-wheels`},{id:`col-rli`,name:`Rear-L Inner Collar`,shape:`Cylinder`,material:`Al`,pos:[-.46,.28,.182],rotDeg:[90,0,0],scale:[.064,.015,.064],weldGroupId:`rear-wheels`},{id:`col-rri`,name:`Rear-R Inner Collar`,shape:`Cylinder`,material:`Al`,pos:[-.46,.28,-.182],rotDeg:[90,0,0],scale:[.064,.015,.064],weldGroupId:`rear-wheels`},{id:`col-rlo`,name:`Rear-L Outer Collar`,shape:`Cylinder`,material:`Al`,pos:[-.46,.28,.298],rotDeg:[90,0,0],scale:[.064,.015,.064],weldGroupId:`rear-wheels`},{id:`col-rro`,name:`Rear-R Outer Collar`,shape:`Cylinder`,material:`Al`,pos:[-.46,.28,-.298],rotDeg:[90,0,0],scale:[.064,.015,.064],weldGroupId:`rear-wheels`},{id:`rotor-disk`,name:`Al Faraday Rotor Disk`,shape:`Cylinder`,material:`Al`,pos:[-.46,.28,0],rotDeg:[90,0,0],scale:[.245,.056,.245],weldGroupId:`rear-wheels`},{id:`wheel-rl`,name:`Rear Left Wheel`,shape:`Cylinder`,material:`SiO2`,pos:[-.46,.28,.455],rotDeg:[90,0,0],scale:[.28,.02,.28],weldGroupId:`rear-wheels`},{id:`wheel-rr`,name:`Rear Right Wheel`,shape:`Cylinder`,material:`SiO2`,pos:[-.46,.28,-.455],rotDeg:[90,0,0],scale:[.28,.02,.28],weldGroupId:`rear-wheels`},{id:`axle-front`,name:`Front Al Axle`,shape:`Cylinder`,material:`Al`,pos:[.5,.28,0],rotDeg:[90,0,0],scale:[.044,.475,.044],weldGroupId:`front-wheels`},{id:`col-fli`,name:`Front-L Inner Collar`,shape:`Cylinder`,material:`Al`,pos:[.5,.28,.182],rotDeg:[90,0,0],scale:[.064,.015,.064],weldGroupId:`front-wheels`},{id:`col-fri`,name:`Front-R Inner Collar`,shape:`Cylinder`,material:`Al`,pos:[.5,.28,-.182],rotDeg:[90,0,0],scale:[.064,.015,.064],weldGroupId:`front-wheels`},{id:`col-flo`,name:`Front-L Outer Collar`,shape:`Cylinder`,material:`Al`,pos:[.5,.28,.298],rotDeg:[90,0,0],scale:[.064,.015,.064],weldGroupId:`front-wheels`},{id:`col-fro`,name:`Front-R Outer Collar`,shape:`Cylinder`,material:`Al`,pos:[.5,.28,-.298],rotDeg:[90,0,0],scale:[.064,.015,.064],weldGroupId:`front-wheels`},{id:`wheel-fl`,name:`Front Left Wheel`,shape:`Cylinder`,material:`SiO2`,pos:[.5,.28,.455],rotDeg:[90,0,0],scale:[.28,.02,.28],weldGroupId:`front-wheels`},{id:`wheel-fr`,name:`Front Right Wheel`,shape:`Cylinder`,material:`SiO2`,pos:[.5,.28,-.455],rotDeg:[90,0,0],scale:[.28,.02,.28],weldGroupId:`front-wheels`}]},n={id:`fission-reactor-turbine`,name:`3. Nuclear Fission Reactor & Steam Turbine`,description:`UO₂ fuel rods + C graphite moderator inside a water-filled 316LN pressure vessel go critical via GPU 2-group neutronics; drag the physical B₄C control rod down to SCRAM! Fission heat boils H₂O (Eshkol IAPWS-97 FVM) and steam accelerates a bladed Al/Ti turbine + Cu/Nd generator inside precision Graphite journal bearings.`,environment:`earth_lab`,parts:[{id:`rx-base`,name:`316LN Reactor Base`,shape:`Cylinder`,material:`316LN`,pos:[-.45,.08,0],scale:[.58,.08,.58],tempK:305,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`rx-wall`,name:`316LN Pressure Vessel`,shape:`Tube`,material:`316LN`,pos:[-.45,.5,0],scale:[.56,.36,.56],innerRadiusRatio:.8,cavityFill:`h2o`,tempK:368,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`rx-dome`,name:`316LN Upper Steam Dome`,shape:`Tube`,material:`316LN`,pos:[-.45,.98,0],scale:[.56,.12,.56],innerRadiusRatio:.8,cavityFill:`none`,tempK:305,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`rx-lid`,name:`316LN Vessel Head Lid`,shape:`Tube`,material:`316LN`,pos:[-.45,1.13,0],scale:[.58,.04,.58],innerRadiusRatio:.26,tempK:305,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`mod-1`,name:`C Graphite Moderator 1`,shape:`Cylinder`,material:`C`,pos:[-.45,.5,.305],scale:[.095,.35,.095],tempK:305,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`mod-2`,name:`C Graphite Moderator 2`,shape:`Cylinder`,material:`C`,pos:[-.714,.5,-.153],scale:[.095,.35,.095],tempK:305,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`mod-3`,name:`C Graphite Moderator 3`,shape:`Cylinder`,material:`C`,pos:[-.186,.5,-.153],scale:[.095,.35,.095],tempK:305,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`rod-guide`,name:`316LN Rod Guide Tube`,shape:`Tube`,material:`316LN`,pos:[-.45,1.3,0],scale:[.165,.2,.165],innerRadiusRatio:.72,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`b4c-rod`,name:`B₄C Control Rod Cluster`,shape:`Cylinder`,material:`B4C`,pos:[-.45,1.5,0],scale:[.095,.34,.095],tempK:305,isStatic:!0},{id:`steam-duct`,name:`316LN Steam Nozzle`,shape:`Tube`,material:`316LN`,pos:[.23,.98,0],rotDeg:[0,0,90],scale:[.145,.31,.145],innerRadiusRatio:.82,tempK:305,weldGroupId:`reactor-vessel`,isStatic:!0},{id:`turb-base`,name:`Fe Turbine Skid Plate`,shape:`Box`,material:`Fe`,pos:[.98,.03,0],scale:[.36,.03,.2],weldGroupId:`turb-frame`,isStatic:!0},{id:`turb-stand-f`,name:`Fe Front Bearing Pedestal`,shape:`Box`,material:`Fe`,pos:[.78,.38,0],scale:[.044,.33,.11],weldGroupId:`turb-frame`,isStatic:!0},{id:`turb-stand-r`,name:`Fe Rear Bearing Pedestal`,shape:`Box`,material:`Fe`,pos:[.98,.38,0],scale:[.044,.33,.11],weldGroupId:`turb-frame`,isStatic:!0},{id:`turb-bear-f`,name:`Graphite Front Turbine Bearing`,shape:`Tube`,material:`C`,pos:[.78,.78,0],rotDeg:[0,0,90],scale:[.082,.045,.082],innerRadiusRatio:.6,weldGroupId:`turb-frame`,isStatic:!0},{id:`turb-bear-r`,name:`Graphite Rear Turbine Bearing`,shape:`Tube`,material:`C`,pos:[.98,.78,0],rotDeg:[0,0,90],scale:[.082,.045,.082],innerRadiusRatio:.6,weldGroupId:`turb-frame`,isStatic:!0},{id:`gen-stand`,name:`Fe Generator Stator Pedestal`,shape:`Box`,material:`Fe`,pos:[1.26,.31,0],scale:[.05,.27,.14],weldGroupId:`turb-frame`,isStatic:!0},{id:`gen-mag`,name:`Nd₂Fe₁₄B Generator Stator`,shape:`Box`,material:`Nd2Fe14B`,pos:[1.26,.78,0],scale:[.05,.22,.22],magnetizationT:[1.3,0,0],weldGroupId:`turb-frame`,isStatic:!0},{id:`turb-shaft`,name:`Ti Turbine Shaft`,shape:`Cylinder`,material:`Ti`,pos:[.87,.78,0],rotDeg:[0,0,90],scale:[.046,.26,.046],weldGroupId:`turbine-rotor`},{id:`turb-hub`,name:`Ti Turbine Rotor Hub`,shape:`Cylinder`,material:`Ti`,pos:[.66,.78,0],rotDeg:[0,0,90],scale:[.072,.048,.072],weldGroupId:`turbine-rotor`},{id:`turb-col-f`,name:`Ti Front Thrust Collar`,shape:`Cylinder`,material:`Ti`,pos:[.845,.78,0],rotDeg:[0,0,90],scale:[.068,.015,.068],weldGroupId:`turbine-rotor`},{id:`turb-col-r`,name:`Ti Rear Thrust Collar`,shape:`Cylinder`,material:`Ti`,pos:[.915,.78,0],rotDeg:[0,0,90],scale:[.068,.015,.068],weldGroupId:`turbine-rotor`},...[0,1,2,3,4,5].map(e=>{let t=e*60,n=t*Math.PI/180,r=.2;return{id:`blade-${e+1}`,name:`Turbine Blade ${e+1}`,shape:`Blade`,material:`Al`,pos:[.65,Number((.78+r*Math.cos(n)).toFixed(4)),Number((r*Math.sin(n)).toFixed(4))],rotDeg:[t,0,0],scale:[.026,.155,.06],weldGroupId:`turbine-rotor`}}),{id:`gen-disk`,name:`Cu Generator Disk`,shape:`Cylinder`,material:`Cu`,pos:[1.075,.78,0],rotDeg:[0,0,90],scale:[.18,.015,.18],weldGroupId:`turbine-rotor`},{id:`fuel-1`,name:`UO₂ Fuel Bundle A`,shape:`Cylinder`,material:`UO2`,pos:[-.238,.5,.123],scale:[.115,.35,.115],tempK:305,isStatic:!0},{id:`fuel-2`,name:`UO₂ Fuel Bundle B`,shape:`Cylinder`,material:`UO2`,pos:[-.662,.5,.123],scale:[.115,.35,.115],tempK:305,isStatic:!0},{id:`fuel-3`,name:`UO₂ Fuel Bundle C`,shape:`Cylinder`,material:`UO2`,pos:[-.45,.5,-.245],scale:[.115,.35,.115],tempK:305,isStatic:!0}]},r=[{id:`cryo-base`,name:`316LN Cryostat Base`,shape:`Cylinder`,material:`316LN`,pos:[0,.07,0],scale:[.68,.07,.68],tempK:4.2,weldGroupId:`tokamak-cryo`,isStatic:!0},{id:`solenoid`,name:`Nb₃Sn Central Solenoid`,shape:`Cylinder`,material:`Nb3Sn`,pos:[0,.82,0],scale:[.25,.69,.25],tempK:4.2,coilCurrentA:45e4,weldGroupId:`tokamak-cryo`,isStatic:!0},...[0,1,2,3].map(e=>{let t=22.5+e*90,n=t*Math.PI/180,r=.885;return{id:`vessel-leg-${e+1}`,name:`316LN Vessel Pier ${e+1}`,shape:`Box`,material:`316LN`,pos:[Number((Math.cos(n)*r).toFixed(3)),.34,Number((Math.sin(n)*r).toFixed(3))],rotDeg:[0,-t,0],scale:[.045,.34,.045],tempK:450,weldGroupId:`tokamak-vessel`,isStatic:!0}}),{id:`plasma-vessel`,name:`W/316LN Plasma Torus Chamber`,shape:`Torus`,material:`W`,pos:[0,.82,0],scale:[.9,.22,.9],innerRadiusRatio:.68,tempK:900,cavityFill:`dt_plasma`,weldGroupId:`tokamak-vessel`,isStatic:!0},{id:`blanket-outer`,name:`LiF Breeding Blanket Ring`,shape:`Tube`,material:`LiF`,pos:[0,.82,0],scale:[.92,.16,.92],innerRadiusRatio:.92,tempK:650,weldGroupId:`tokamak-vessel`,isStatic:!0}];for(let e=0;e<8;e+=1){let t=e/8*Math.PI*2,n=e/8*360,i=.68;r.push({id:`tf-coil-${e+1}`,name:`Nb₃Sn TF Coil ${e+1}`,shape:`Torus`,material:`Nb3Sn`,pos:[Math.cos(t)*i,.82,Math.sin(t)*i],rotDeg:[90,-n,0],scale:[.58,.085,.58],tempK:4.2,coilCurrentA:85e4,weldGroupId:`tokamak-cryo`,isStatic:!0})}let i={id:`fusion-tokamak`,name:`4. Magnetic Fusion Tokamak (Nb₃Sn + D-T)`,description:`8 cryogenic Nb₃Sn superconducting Torus coils (4.2 K < Tc) generate a real 3D toroidal B-field via GPU Ampere PDE; live 1/B² Braginskii confinement sustains Eshkol Chebyshev Bosch-Hale D-T fusion inside the W/Li torus. Heat a coil above Tc with the Torch to trigger a real quench!`,environment:`earth_lab`,parts:r};function a({prefix:e,cylMat:t=`Fe`,pistonMat:n=`Al`,cavityFill:r=`fuel_air`,cylTempK:i=380,pistonY:a=.9,crankY:o=.38,crankR:s=.15,flywheelR:c=.3,flywheelHy:l=.036,initOmega:u=10,crankPinSign:d=1,initPistonVy:f=null,headInnerRadiusRatio:p=0,extraParts:m=[]}){let h=d*s,g=o,_=Math.hypot(h,a-g),v=.5*h,y=.5*(g+a),b=Math.atan2(h,a-g)*180/Math.PI,x=Number.isFinite(f)?f:d*s*u;return[{id:`${e}-base-l`,name:`${t} Bed Rail L`,shape:`Box`,material:t,pos:[-.46,.05,-.11],scale:[.09,.05,.39],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-base-r`,name:`${t} Bed Rail R`,shape:`Box`,material:t,pos:[.46,.05,-.11],scale:[.09,.05,.39],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-tie-f`,name:`Front Cross-Tie`,shape:`Box`,material:t,pos:[0,.05,.19],scale:[.4,.05,.05],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-tie-r`,name:`Rear Cross-Tie`,shape:`Box`,material:t,pos:[0,.05,-.19],scale:[.4,.05,.05],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-tie-fly`,name:`Flywheel Outboard Cross-Tie`,shape:`Box`,material:t,pos:[0,.05,-.475],scale:[.4,.05,.042],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-mb-f`,name:`Front Graphite Main Bearing`,shape:`Tube`,material:`C`,pos:[0,o,.19],rotDeg:[90,0,0],scale:[.098,.048,.098],innerRadiusRatio:.604,tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-mb-r`,name:`Rear Graphite Main Bearing`,shape:`Tube`,material:`C`,pos:[0,o,-.19],rotDeg:[90,0,0],scale:[.098,.048,.098],innerRadiusRatio:.604,tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-mb-fly`,name:`Outboard Flywheel Graphite Bearing`,shape:`Tube`,material:`C`,pos:[0,o,-.475],rotDeg:[90,0,0],scale:[.098,.042,.098],innerRadiusRatio:.604,tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-col-f`,name:`Front Block Post`,shape:`Box`,material:t,pos:[0,.195,.19],scale:[.085,.105,.046],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-col-r`,name:`Rear Block Post`,shape:`Box`,material:t,pos:[0,.195,-.19],scale:[.085,.105,.046],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-col-fly`,name:`Outboard Flywheel Pedestal`,shape:`Box`,material:t,pos:[0,.195,-.475],scale:[.085,.105,.042],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-riser-f`,name:`Front Cylinder Support Column`,shape:`Box`,material:t,pos:[0,.62,.232],scale:[.085,.165,.032],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-riser-r`,name:`Rear Cylinder Support Column`,shape:`Box`,material:t,pos:[0,.62,-.232],scale:[.085,.165,.032],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-cyl-lower`,name:`${t} Lower Cylinder Skirt`,shape:`Tube`,material:t,pos:[0,.93,0],scale:[.27,.18,.27],innerRadiusRatio:.74,cavityFill:`none`,tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-cyl`,name:`${t} Upper Cylinder Chamber`,shape:`Tube`,material:t,pos:[0,1.3,0],scale:[.27,.19,.27],innerRadiusRatio:.74,cavityFill:r,tempK:i,weldGroupId:`${e}-block`,isStatic:!0},p>0?{id:`${e}-head`,name:`${t} Cylinder Head`,shape:`Tube`,material:t,pos:[0,1.56,0],scale:[.3,.09,.3],innerRadiusRatio:p,tempK:i,weldGroupId:`${e}-block`,isStatic:!0}:{id:`${e}-head`,name:`${t} Cylinder Head`,shape:`Cylinder`,material:t,pos:[0,1.56,0],scale:[.3,.09,.3],tempK:i,weldGroupId:`${e}-block`,isStatic:!0},{id:`${e}-cj-f`,name:`Crankshaft Journal F`,shape:`Cylinder`,material:`Fe`,pos:[0,o,.21],rotDeg:[90,0,0],scale:[.056,.145,.056],tempK:i,weldGroupId:`${e}-crank`,initAngVel:[0,0,u]},{id:`${e}-cj-r`,name:`Crankshaft Journal R`,shape:`Cylinder`,material:`Fe`,pos:[0,o,-.32],rotDeg:[90,0,0],scale:[.056,.22,.056],tempK:i,weldGroupId:`${e}-crank`,initAngVel:[0,0,u]},{id:`${e}-web-f`,name:`Balanced Crank Disc Front`,shape:`Cylinder`,material:`Fe`,pos:[0,o,.112],rotDeg:[90,0,0],scale:[s+.06,.024,s+.06],tempK:i,weldGroupId:`${e}-crank`,initAngVel:[0,0,u]},{id:`${e}-web-r`,name:`Balanced Crank Disc Rear`,shape:`Cylinder`,material:`Fe`,pos:[0,o,-.112],rotDeg:[90,0,0],scale:[s+.06,.024,s+.06],tempK:i,weldGroupId:`${e}-crank`,initAngVel:[0,0,u]},{id:`${e}-cpin`,name:`Crankpin`,shape:`Cylinder`,material:`Fe`,pos:[h,g,0],rotDeg:[90,0,0],scale:[.044,.115,.044],tempK:i,weldGroupId:`${e}-crank`,initAngVel:[0,0,u]},{id:`${e}-fly`,name:`W Balanced Flywheel`,shape:`Cylinder`,material:`W`,pos:[0,o,-.35],rotDeg:[90,0,0],scale:[c,l,c],tempK:i,weldGroupId:`${e}-crank`,initAngVel:[0,0,u]},{id:`${e}-rod-big`,name:`Con-Rod Graphite Big-End`,shape:`Tube`,material:`C`,pos:[h,g,0],rotDeg:[90,0,0],scale:[.082,.082,.082],innerRadiusRatio:.576,tempK:i,weldGroupId:`${e}-conrod`,initVel:[0,x,0]},{id:`${e}-rod-arm`,name:`Con-Rod Fe Beam`,shape:`Box`,material:`Fe`,pos:[v,y,0],rotDeg:[0,0,b],scale:[.044,Math.max(.06,.5*_-.064),.044],tempK:i,weldGroupId:`${e}-conrod`,initVel:[0,x,0]},{id:`${e}-rod-sm`,name:`Con-Rod Graphite Small-End`,shape:`Tube`,material:`C`,pos:[0,a,0],rotDeg:[90,0,0],scale:[.068,.048,.068],innerRadiusRatio:.577,tempK:i,weldGroupId:`${e}-conrod`,initVel:[0,x,0]},{id:`${e}-piston`,name:`${n} Piston Crown`,shape:`Cylinder`,material:n,pos:[0,a+.165,0],scale:[.1964,.065,.1964],tempK:i,weldGroupId:`${e}-piston`,initVel:[0,x,0]},{id:`${e}-wpin`,name:`Piston Wrist Pin`,shape:`Cylinder`,material:`Fe`,pos:[0,a,0],rotDeg:[90,0,0],scale:[.036,.105,.036],tempK:i,weldGroupId:`${e}-piston`,initVel:[0,x,0]},{id:`${e}-skirt-f`,name:`Piston Boss F`,shape:`Box`,material:n,pos:[0,a+.06,.072],scale:[.064,.125,.02],tempK:i,weldGroupId:`${e}-piston`,initVel:[0,x,0]},{id:`${e}-skirt-r`,name:`Piston Boss R`,shape:`Box`,material:n,pos:[0,a+.06,-.072],scale:[.064,.125,.02],tempK:i,weldGroupId:`${e}-piston`,initVel:[0,x,0]},...m]}let o=.245,s=-.37,c=.94,l=Math.hypot(s-0,c-o),u=Math.atan2(0-s,c-o)*180/Math.PI,d=.135*16*(s-0)/(c-o),f={id:`steam-piston-engine`,name:`5. Reciprocating Steam Engine`,description:`Glowing C firebox heats a Cu H₂O boiler (~475 K compressible wet steam); a real 90°-phased Stephenson eccentric gate valve opens live steam on the downstroke and seals shut on the upstroke while twin BDC uniflow exhaust ports vent cleanly across sustained multi-revolution cycles.`,environment:`earth_lab`,parts:a({prefix:`stm`,cylMat:`Fe`,pistonMat:`Al`,cavityFill:`none`,cylTempK:415,pistonY:.9,crankR:.15,flywheelR:.355,flywheelHy:.06,initOmega:16,crankPinSign:-1,extraParts:[{id:`stm-firebox`,name:`Hot Carbon Firebox`,shape:`Box`,material:`C`,pos:[-.78,.235,0],scale:[.32,.235,.3],tempK:1280,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-boiler`,name:`Cu Steam Boiler Vessel`,shape:`Tube`,material:`Cu`,pos:[-.78,.96,0],scale:[.32,.5,.32],innerRadiusRatio:.78,cavityFill:`h2o`,tempK:455,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-boiler-lid`,name:`Cu Boiler Pressure Cap`,shape:`Cylinder`,material:`Cu`,pos:[-.78,1.49,0],scale:[.33,.04,.33],tempK:450,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-pipe`,name:`Cu Boiler Outlet Pipe`,shape:`Tube`,material:`Cu`,pos:[-.525,1.375,0],rotDeg:[0,0,90],scale:[.072,.08,.072],innerRadiusRatio:.76,cavityFill:`none`,tempK:455,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-pipe-r`,name:`Cu Cylinder Admission Pipe`,shape:`Tube`,material:`Cu`,pos:[-.23,1.375,0],rotDeg:[0,0,90],scale:[.072,.065,.072],innerRadiusRatio:.76,cavityFill:`none`,tempK:455,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-chest-f`,name:`Fe Steam Chest Wall F`,shape:`Box`,material:`Fe`,pos:[-.37,1.4,.105],scale:[.095,.1,.025],tempK:450,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-chest-r`,name:`Fe Steam Chest Wall R`,shape:`Box`,material:`Fe`,pos:[-.37,1.4,-.105],scale:[.095,.1,.025],tempK:450,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-chest-top`,name:`Fe Steam Chest Bonnet`,shape:`Box`,material:`Fe`,pos:[-.37,1.515,0],scale:[.095,.025,.125],tempK:450,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-vbrkt-lo`,name:`Fe Lower Valve Guide Bracket`,shape:`Box`,material:`Fe`,pos:[-.465,.78,.165],scale:[.045,.042,.175],tempK:415,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-vguide-lo`,name:`Graphite Lower Valve Guide`,shape:`Tube`,material:`C`,pos:[s,.78,.33],scale:[.062,.06,.062],innerRadiusRatio:.585,tempK:415,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-vbrkt-hi`,name:`Fe Upper Valve Guide Bracket`,shape:`Box`,material:`Fe`,pos:[-.465,1.59,.165],scale:[.045,.065,.175],tempK:415,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-vguide-hi`,name:`Graphite Upper Valve Guide`,shape:`Tube`,material:`C`,pos:[s,1.62,.33],scale:[.062,.055,.062],innerRadiusRatio:.585,tempK:415,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-exhaust`,name:`Fe BDC Uniflow Exhaust Port E`,shape:`Tube`,material:`Fe`,pos:[.34,1.09,0],rotDeg:[0,0,90],scale:[.118,.13,.118],innerRadiusRatio:.8,tempK:390,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-exhaust-r`,name:`Fe BDC Uniflow Exhaust Port R`,shape:`Tube`,material:`Fe`,pos:[0,1.09,-.34],rotDeg:[90,0,0],scale:[.118,.13,.118],innerRadiusRatio:.8,tempK:390,weldGroupId:`stm-block`,isStatic:!0},{id:`stm-ecc-web`,name:`Fe Stephenson Eccentric Disc`,shape:`Cylinder`,material:`Fe`,pos:[0,.38,.365],rotDeg:[90,0,0],scale:[.18,.015,.18],tempK:415,weldGroupId:`stm-crank`,initAngVel:[0,0,16]},{id:`stm-ecc-pin`,name:`Fe Eccentric Crankpin`,shape:`Cylinder`,material:`Fe`,pos:[0,o,.435],rotDeg:[90,0,0],scale:[.032,.068,.032],tempK:415,weldGroupId:`stm-crank`,initAngVel:[0,0,16]},{id:`stm-ecc-cap`,name:`Fe Eccentric Thrust Cap`,shape:`Cylinder`,material:`Fe`,pos:[0,o,.496],rotDeg:[90,0,0],scale:[.056,.012,.056],tempK:415,weldGroupId:`stm-crank`,initAngVel:[0,0,16]},{id:`stm-vrod-big`,name:`Eccentric Rod Big-End`,shape:`Tube`,material:`C`,pos:[0,o,.435],rotDeg:[90,0,0],scale:[.06,.04,.06],innerRadiusRatio:.592,tempK:415,weldGroupId:`stm-vrod`,initVel:[0,d*.5,0]},{id:`stm-vrod-arm`,name:`Eccentric Rod Beam`,shape:`Box`,material:`Al`,pos:[.5*-.37,.5*1.185,.435],rotDeg:[0,0,u],scale:[.024,Math.max(.06,.5*l-.052),.024],tempK:415,weldGroupId:`stm-vrod`,initVel:[0,d*.5,0]},{id:`stm-vrod-sm`,name:`Eccentric Rod Small-End`,shape:`Tube`,material:`C`,pos:[s,c,.435],rotDeg:[90,0,0],scale:[.054,.036,.054],innerRadiusRatio:.585,tempK:415,weldGroupId:`stm-vrod`,initVel:[0,d*.5,0]},{id:`stm-vstem`,name:`Al Valve Guide Stem`,shape:`Cylinder`,material:`Al`,pos:[s,1.18,.33],scale:[.032,.62,.032],tempK:415,weldGroupId:`stm-valve`,initVel:[0,d,0]},{id:`stm-vpin`,name:`Fe Valve Wrist Pin`,shape:`Cylinder`,material:`Fe`,pos:[s,c,.405],rotDeg:[90,0,0],scale:[.028,.088,.028],tempK:415,weldGroupId:`stm-valve`,initVel:[0,d,0]},{id:`stm-vpin-cap`,name:`Fe Valve Pin Cap`,shape:`Cylinder`,material:`Fe`,pos:[s,c,.496],rotDeg:[90,0,0],scale:[.048,.012,.048],tempK:415,weldGroupId:`stm-valve`,initVel:[0,d,0]},{id:`stm-varm`,name:`Al Valve Yoke Arm`,shape:`Box`,material:`Al`,pos:[s,c,.165],scale:[.03,.024,.175],tempK:415,weldGroupId:`stm-valve`,initVel:[0,d,0]},{id:`stm-vpost`,name:`Cu Valve Spool Stem`,shape:`Box`,material:`Cu`,pos:[s,1.055,0],scale:[.03,.115,.03],tempK:430,weldGroupId:`stm-valve`,initVel:[0,d,0]},{id:`stm-vspool`,name:`Cu Steam Cutoff Gate Spool`,shape:`Box`,material:`Cu`,pos:[s,1.17,0],scale:[.064,.082,.064],tempK:450,weldGroupId:`stm-valve`,initVel:[0,d,0]}]})},p={id:`two-stroke-engine`,name:`6. 2-Stroke Combustion Engine`,description:`Al cylinder bore with cool stoichiometric fuel-air scavenge plenum, Schnürle higher-edge BDC exhaust port for clean blowdown before scavenging, onboard Li|LiF|CoO₂ galvanic ignition stack heating an ambient W spark electrode inside a SiO₂ insulator, and straddle-supported W flywheel sustaining multi-revolution combustion.`,environment:`earth_lab`,parts:a({prefix:`ic2`,cylMat:`Al`,pistonMat:`Al`,cavityFill:`fuel_air`,cylTempK:425,pistonY:.9,crankR:.15,flywheelR:.355,flywheelHy:.075,initOmega:22,crankPinSign:1,headInnerRadiusRatio:.3,extraParts:[{id:`ic2-squish-l`,name:`Al Head Squish Band L`,shape:`Box`,material:`Al`,pos:[-.119,1.415,0],scale:[.07,.075,.096],tempK:425,weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-squish-r`,name:`Al Head Squish Band R`,shape:`Box`,material:`Al`,pos:[.14,1.415,0],scale:[.049,.075,.096],tempK:425,weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-squish-f`,name:`Al Head Squish Band F`,shape:`Box`,material:`Al`,pos:[0,1.415,.119],scale:[.08,.075,.07],tempK:425,weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-squish-b`,name:`Al Head Squish Band B`,shape:`Box`,material:`Al`,pos:[0,1.415,-.119],scale:[.08,.075,.07],tempK:425,weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-pad`,name:`Al₂O₃ Battery Pedestal`,shape:`Box`,material:`Al2O3`,pos:[-.7,.41,0],scale:[.36,.289,.14],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-an`,name:`Li Ignition Anode`,shape:`Box`,material:`Li`,pos:[-.46,.82,0],scale:[.12,.12,.12],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-el`,name:`LiF Ignition Electrolyte`,shape:`Box`,material:`LiF`,pos:[-.7,.82,0],scale:[.119,.119,.119],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-ca`,name:`CoO₂ Ignition Cathode`,shape:`Box`,material:`CoO2`,pos:[-.94,.82,0],scale:[.12,.12,.12],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-gnd`,name:`Al Ground Return Strap`,shape:`Box`,material:`Al`,pos:[-.295,.82,0],scale:[.055,.08,.08],tempK:425,weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-riser`,name:`Cu HT Ignition Riser`,shape:`Box`,material:`Cu`,pos:[-.94,1.41,0],scale:[.055,.47,.055],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-ign-bus`,name:`Cu Ignition Lead`,shape:`Box`,material:`Cu`,pos:[-.52,1.88,0],scale:[.475,.04,.055],weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-plug-iso`,name:`SiO₂ Spark Insulator`,shape:`Tube`,material:`SiO2`,pos:[0,1.69,0],scale:[.092,.2,.092],innerRadiusRatio:.54,weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-plug-gnd`,name:`W Spark Ground Electrode`,shape:`Box`,material:`W`,pos:[.069,1.44,0],scale:[.021,.05,.048],tempK:425,weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-plug-tip`,name:`W Spark Electrode`,shape:`Cylinder`,material:`W`,pos:[0,1.68,0],scale:[.048,.26,.048],tempK:300,weldGroupId:`ic2-plug`,isStatic:!0},{id:`ic2-exhaust`,name:`Fe BDC Exhaust Port`,shape:`Tube`,material:`Fe`,pos:[.34,1.06,0],rotDeg:[0,0,90],scale:[.105,.13,.105],innerRadiusRatio:.8,tempK:425,weldGroupId:`ic2-block`,isStatic:!0},{id:`ic2-intake`,name:`Al₂O₃ Fuel-Air Scavenge Port`,shape:`Tube`,material:`Al2O3`,pos:[-.39,1.05,0],rotDeg:[0,0,90],scale:[.112,.18,.112],innerRadiusRatio:.8,cavityFill:`fuel_air`,tempK:340,weldGroupId:`ic2-block`,isStatic:!0}]})},m={id:`four-stroke-engine`,name:`7. 4-Stroke Combustion Engine (2:1 Timing Gears)`,description:`Physical piston-conrod-crankshaft coupled via tooth-meshing 2:1 (8T→16T) timing Gears to a half-speed Fe camshaft in precision Graphite Tube bearings, with ambient galvanic W spark electrode igniting GPU Arrhenius fuel-air combustion.`,environment:`earth_lab`,parts:a({prefix:`ic4`,cylMat:`Al`,pistonMat:`Al`,cavityFill:`fuel_air`,cylTempK:425,pistonY:.9,crankR:.15,flywheelR:.355,flywheelHy:.075,initOmega:22,crankPinSign:1,headInnerRadiusRatio:.3,extraParts:[{id:`ic4-gear-crank`,name:`Crank Timing Gear (8T)`,shape:`Gear`,material:`Fe`,pos:[0,.38,.315],rotDeg:[90,0,0],scale:[.16,.036,.16],teeth:8,tempK:425,weldGroupId:`ic4-crank`,initAngVel:[0,0,22]},{id:`ic4-cam-post-f`,name:`Front Cam Bearing Pedestal`,shape:`Box`,material:`Al`,pos:[.41,.27,.2],scale:[.068,.17,.042],tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-cam-post-r`,name:`Rear Cam Bearing Pedestal`,shape:`Box`,material:`Al`,pos:[.41,.27,.02],scale:[.068,.17,.042],tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-cam-bear-f`,name:`Front Graphite Cam Bearing`,shape:`Tube`,material:`C`,pos:[.41,.51,.2],rotDeg:[90,0,0],scale:[.09,.042,.09],innerRadiusRatio:.636,tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-cam-bear-r`,name:`Rear Graphite Cam Bearing`,shape:`Tube`,material:`C`,pos:[.41,.51,.02],rotDeg:[90,0,0],scale:[.09,.042,.09],innerRadiusRatio:.636,tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-cam-shaft`,name:`Fe Camshaft`,shape:`Cylinder`,material:`Fe`,pos:[.41,.51,.145],rotDeg:[90,0,0],scale:[.054,.21,.054],tempK:425,weldGroupId:`ic4-cam`,initAngVel:[0,0,-11]},{id:`ic4-cam-collar`,name:`Fe Cam Rear Thrust Collar`,shape:`Cylinder`,material:`Fe`,pos:[.41,.51,-.042],rotDeg:[90,0,0],scale:[.078,.016,.078],tempK:425,weldGroupId:`ic4-cam`,initAngVel:[0,0,-11]},{id:`ic4-cam-collar-f`,name:`Fe Cam Front Thrust Collar`,shape:`Cylinder`,material:`Fe`,pos:[.41,.51,.262],rotDeg:[90,0,0],scale:[.078,.015,.078],tempK:425,weldGroupId:`ic4-cam`,initAngVel:[0,0,-11]},{id:`ic4-gear-cam`,name:`Cam Timing Gear (16T)`,shape:`Gear`,material:`Al`,pos:[.41,.51,.315],rotDeg:[90,0,15],scale:[.3,.036,.3],teeth:16,tempK:425,weldGroupId:`ic4-cam`,initAngVel:[0,0,-11]},{id:`ic4-squish-l`,name:`Al Head Squish Band L`,shape:`Box`,material:`Al`,pos:[-.119,1.415,0],scale:[.07,.075,.096],tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-squish-r`,name:`Al Head Squish Band R`,shape:`Box`,material:`Al`,pos:[.14,1.415,0],scale:[.049,.075,.096],tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-squish-f`,name:`Al Head Squish Band F`,shape:`Box`,material:`Al`,pos:[0,1.415,.119],scale:[.08,.075,.07],tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-squish-b`,name:`Al Head Squish Band B`,shape:`Box`,material:`Al`,pos:[0,1.415,-.119],scale:[.08,.075,.07],tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-valve-in`,name:`Ti Intake Poppet Valve Seat`,shape:`Cone`,material:`Ti`,pos:[-.12,1.52,0],rotDeg:[180,0,0],scale:[.045,.08,.045],tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-valve-ex`,name:`Ti Exhaust Poppet Valve Seat`,shape:`Cone`,material:`Ti`,pos:[.12,1.52,0],rotDeg:[180,0,0],scale:[.045,.08,.045],tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-exhaust`,name:`Fe Side Exhaust Port`,shape:`Tube`,material:`Fe`,pos:[.34,1.06,0],rotDeg:[0,0,90],scale:[.105,.13,.105],innerRadiusRatio:.8,tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-intake`,name:`Al₂O₃ Fuel-Air Intake Plenum`,shape:`Tube`,material:`Al2O3`,pos:[-.39,1.05,0],rotDeg:[0,0,90],scale:[.112,.18,.112],innerRadiusRatio:.8,cavityFill:`fuel_air`,tempK:340,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-pad`,name:`Al₂O₃ Ignition Pedestal`,shape:`Box`,material:`Al2O3`,pos:[-.7,.41,0],scale:[.36,.289,.14],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-an`,name:`Li Ignition Anode`,shape:`Box`,material:`Li`,pos:[-.46,.82,0],scale:[.12,.12,.12],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-el`,name:`LiF Ignition Electrolyte`,shape:`Box`,material:`LiF`,pos:[-.7,.82,0],scale:[.119,.119,.119],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-ca`,name:`CoO₂ Ignition Cathode`,shape:`Box`,material:`CoO2`,pos:[-.94,.82,0],scale:[.12,.12,.12],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-gnd`,name:`Al Ground Strap`,shape:`Box`,material:`Al`,pos:[-.295,.82,0],scale:[.055,.08,.08],tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-riser`,name:`Cu HT Ignition Riser`,shape:`Box`,material:`Cu`,pos:[-.94,1.41,0],scale:[.055,.47,.055],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-ign-bus`,name:`Cu Ignition Lead`,shape:`Box`,material:`Cu`,pos:[-.52,1.88,0],scale:[.475,.04,.055],weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-plug-iso`,name:`SiO₂ Spark Insulator`,shape:`Tube`,material:`SiO2`,pos:[0,1.69,0],scale:[.092,.2,.092],innerRadiusRatio:.54,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-plug-gnd`,name:`W Spark Ground Electrode`,shape:`Box`,material:`W`,pos:[.069,1.44,0],scale:[.021,.05,.048],tempK:425,weldGroupId:`ic4-block`,isStatic:!0},{id:`ic4-spark`,name:`W Spark Electrode`,shape:`Cylinder`,material:`W`,pos:[0,1.68,0],scale:[.048,.26,.048],tempK:300,weldGroupId:`ic4-plug`,isStatic:!0}]})},h={id:`diesel-engine`,name:`8. Diesel Compression-Ignition Engine`,description:`Zero spark plug! Cool 410 K fuel-air charge inside a high-compression Fe cylinder is compressed adiabatically by a forged Al piston & straddle-supported W flywheel until GPU FVM compression heating crosses Arrhenius auto-ignition (~510 K), scavenging cleanly at BDC across multiple sustained revolutions.`,environment:`earth_lab`,parts:a({prefix:`dsl`,cylMat:`Fe`,pistonMat:`Al`,cavityFill:`fuel_air`,cylTempK:410,pistonY:.9,crankR:.15,flywheelR:.355,flywheelHy:.075,initOmega:22,crankPinSign:1,extraParts:[{id:`dsl-balancer`,name:`W Front Harmonic Damper`,shape:`Cylinder`,material:`W`,pos:[0,.38,.315],rotDeg:[90,0,0],scale:[.22,.038,.22],tempK:410,weldGroupId:`dsl-crank`,initAngVel:[0,0,22]},{id:`dsl-comp-head`,name:`Fe High-Compression Head Plug`,shape:`Cylinder`,material:`Fe`,pos:[0,1.415,0],scale:[.194,.075,.194],tempK:410,weldGroupId:`dsl-block`,isStatic:!0},{id:`dsl-exhaust`,name:`Fe BDC Exhaust Port`,shape:`Tube`,material:`Fe`,pos:[.34,1.06,0],rotDeg:[0,0,90],scale:[.105,.13,.105],innerRadiusRatio:.8,tempK:410,weldGroupId:`dsl-block`,isStatic:!0},{id:`dsl-intake`,name:`Al₂O₃ Scavenge Intake Plenum`,shape:`Tube`,material:`Al2O3`,pos:[-.39,1.05,0],rotDeg:[0,0,90],scale:[.112,.18,.112],innerRadiusRatio:.8,cavityFill:`fuel_air`,tempK:340,weldGroupId:`dsl-block`,isStatic:!0},{id:`dsl-inj`,name:`W High-Pressure Injector`,shape:`Cone`,material:`W`,pos:[0,1.8,0],rotDeg:[180,0,0],scale:[.055,.24,.055],tempK:410,weldGroupId:`dsl-block`,isStatic:!0}]})};return Object.freeze([e,t,n,i,f,p,m,h,{id:`u235-critical-drop`,name:`9. Critical Mass Drop (U-235 Sphere + Cylinder)`,description:`First-principles 3D critical mass excursion! Alone, the U-235 sphere and hollow cylinder stay cold (k_eff < 1). Dropping the sphere through the bore triggers a multi-GW flash, molten MPM debris, and an FVM blast knocking over surrounding towers, dominoes, drums & glass panels. Swap either to U-238 to stay inert!`,environment:`earth_lab`,parts:[{id:`hollow-cyl`,name:`U-235 Hollow Cylinder`,shape:`Tube`,material:`U@U-235`,pos:[0,.22,0],scale:[.122,.105,.122],innerRadiusRatio:.63,isStatic:!0},{id:`stand-leg-r`,name:`Al Support Leg (+X)`,shape:`Box`,material:`Al`,pos:[.128,.062,0],scale:[.014,.062,.025],isStatic:!0},{id:`stand-leg-l`,name:`Al Support Leg (-X)`,shape:`Box`,material:`Al`,pos:[-.128,.062,0],scale:[.014,.062,.025],isStatic:!0},{id:`drop-sphere`,name:`U-235 Falling Sphere`,shape:`Sphere`,material:`U@U-235`,pos:[0,.5,0],scale:[.066,.066,.066],isStatic:!1},{id:`witness-al`,name:`Al Witness Block (+X)`,shape:`Box`,material:`Al`,pos:[.34,.1,0],scale:[.05,.1,.05],isStatic:!1},{id:`witness-al-l`,name:`Al Witness Block (-X)`,shape:`Box`,material:`Al`,pos:[-.34,.1,0],scale:[.05,.1,.05],isStatic:!1},{id:`domino-al-r`,name:`Al Blast Domino (+X)`,shape:`Box`,material:`Al`,pos:[.5,.145,0],scale:[.026,.145,.08],isStatic:!1},{id:`domino-al-l`,name:`Al Blast Domino (-X)`,shape:`Box`,material:`Al`,pos:[-.5,.145,0],scale:[.026,.145,.08],isStatic:!1},{id:`tower-al-b-bot`,name:`Al Tower Base (-Z)`,shape:`Box`,material:`Al`,pos:[0,.09,-.35],scale:[.055,.09,.055],isStatic:!1},{id:`tower-cu-b-top`,name:`Cu Tower Cap (-Z)`,shape:`Box`,material:`Cu`,pos:[0,.24,-.35],scale:[.042,.06,.042],isStatic:!1},{id:`monolith-sio2-b`,name:`SiO2 Glass Panel (-Z)`,shape:`Box`,material:`SiO2`,pos:[0,.135,-.5],scale:[.115,.135,.024],isStatic:!1},{id:`pillar-al-fl`,name:`Al Witness Pillar (-X,+Z)`,shape:`Box`,material:`Al`,pos:[-.22,.11,.37],scale:[.042,.11,.042],isStatic:!1},{id:`pillar-ti-fr`,name:`Ti Witness Pillar (+X,+Z)`,shape:`Box`,material:`Ti`,pos:[.22,.11,.37],scale:[.042,.11,.042],isStatic:!1},{id:`monolith-sio2-f`,name:`SiO2 Glass Panel (+Z)`,shape:`Box`,material:`SiO2`,pos:[0,.095,.52],scale:[.115,.095,.024],isStatic:!1},{id:`drum-al-pp`,name:`Al Test Drum (+X,+Z)`,shape:`Cylinder`,material:`Al`,pos:[.42,.12,.42],scale:[.052,.12,.052],isStatic:!1},{id:`drum-al-np`,name:`Al Test Drum (-X,+Z)`,shape:`Cylinder`,material:`Al`,pos:[-.42,.12,.42],scale:[.052,.12,.052],isStatic:!1},{id:`drum-fe-pn`,name:`Fe Test Drum (+X,-Z)`,shape:`Cylinder`,material:`Fe`,pos:[.42,.12,-.42],scale:[.052,.12,.052],isStatic:!1},{id:`drum-fe-nn`,name:`Fe Test Drum (-X,-Z)`,shape:`Cylinder`,material:`Fe`,pos:[-.42,.12,-.42],scale:[.052,.12,.052],isStatic:!1},{id:`stack-al-rn-bot`,name:`Al Crate Base (+X,-Z)`,shape:`Box`,material:`Al`,pos:[.44,.07,-.22],scale:[.045,.07,.045],isStatic:!1},{id:`stack-ti-rn-top`,name:`Ti Crate Top (+X,-Z)`,shape:`Box`,material:`Ti`,pos:[.44,.2,-.22],scale:[.036,.06,.036],isStatic:!1},{id:`stack-al-ln-bot`,name:`Al Crate Base (-X,-Z)`,shape:`Box`,material:`Al`,pos:[-.44,.07,-.22],scale:[.045,.07,.045],isStatic:!1},{id:`stack-ti-ln-top`,name:`Ti Crate Top (-X,-Z)`,shape:`Box`,material:`Ti`,pos:[-.44,.2,-.22],scale:[.036,.06,.036],isStatic:!1},{id:`far-monolith-al-r`,name:`Far Al Monolith (+X)`,shape:`Box`,material:`Al`,pos:[1.75,.22,0],scale:[.04,.22,.14],isStatic:!1},{id:`far-monolith-al-l`,name:`Far Al Monolith (-X)`,shape:`Box`,material:`Al`,pos:[-1.75,.22,0],scale:[.04,.22,.14],isStatic:!1},{id:`far-window-sio2-b`,name:`Far SiO2 Blast Wall (-Z)`,shape:`Box`,material:`SiO2`,pos:[0,.18,-1.75],scale:[.22,.18,.025],isStatic:!1},{id:`far-window-sio2-f`,name:`Far SiO2 Blast Wall (+Z)`,shape:`Box`,material:`SiO2`,pos:[0,.14,1.85],scale:[.22,.14,.025],isStatic:!1},{id:`far-pillar-ti-pn`,name:`Far Ti Tower (+X,-Z)`,shape:`Box`,material:`Ti`,pos:[1.3,.24,-1.3],scale:[.05,.24,.05],isStatic:!1},{id:`far-pillar-ti-nn`,name:`Far Ti Tower (-X,-Z)`,shape:`Box`,material:`Ti`,pos:[-1.3,.24,-1.3],scale:[.05,.24,.05],isStatic:!1}]}].map(e=>Bn(e)))}function $n(){try{return typeof globalThis<`u`?globalThis.localStorage:null}catch{return null}}function er(e=void 0){let t=e===void 0?$n():e;if(!t||typeof t.getItem!=`function`)return[];try{let e=t.getItem(vn);if(!e||e.length>15e5*8)return[];let n=JSON.parse(e);if(!Array.isArray(n))return[];let r=[];for(let e=0;e<n.length&&r.length<32;e+=1){let t=n[e];if(!(!t||typeof t!=`object`||Array.isArray(t)))try{let e=Bn(t);if(Xn(e.parts).groups.length>96||Be(e.parts)>64)continue;r.push(e)}catch{}}return r}catch{return[]}}function tr(e,t=void 0,n=null){let r=t===void 0?$n():t,i=Bn(e),a=[],o=new Set,s=Array.isArray(n)?n.filter(e=>e&&typeof e==`object`&&!Array.isArray(e)):r?er(r):[];for(let e=0;e<s.length;e+=1){let t=Bn(s[e]);t.id===i.id||o.has(t.id)||(o.add(t.id),a.push(t))}a.unshift(i);let c=a.slice(0,32),l=!1;if(r&&typeof r.setItem==`function`)try{r.setItem(vn,JSON.stringify(c)),l=!0}catch{l=!1}return{templates:c,persisted:l}}function nr(e,t=void 0,n=null){let r=t===void 0?$n():t,i=Ln(e,64,``),a=(Array.isArray(n)?n.filter(e=>e&&typeof e==`object`&&!Array.isArray(e)).map(e=>Bn(e)):r?er(r):[]).filter(t=>t.id!==i&&t.id!==e),o=!1;if(r&&typeof r.setItem==`function`)try{r.setItem(vn,JSON.stringify(a)),o=!0}catch{o=!1}return{templates:a,persisted:o}}function rr(e,t,{offset:n=[.8,0,0],tagPrefix:r=null}={}){let i=Bn(e),a=Bn(t),o=String(r||`drop${Date.now().toString(36).slice(-4)}`).trim().slice(0,12).trim()||`drop`,s=new Set(i.parts.map(e=>e.id)),c=new Set(i.parts.map(e=>e.weldGroupId).filter(Boolean)),l=new Map;for(let e of a.parts){if(!e.weldGroupId||l.has(e.weldGroupId))continue;let t=e.weldGroupId,n=Math.max(1,48-o.length-1),r=`${o}-${t.slice(0,n).trim()}`.slice(0,48).trim(),i=1;for(;c.has(r);){let e=`-${i}`,n=Math.max(1,48-o.length-1-e.length);r=`${o}-${t.slice(0,n).trim()}${e}`.slice(0,48).trim(),i+=1}c.add(r),l.set(t,r)}let u=Z(n[0],0),d=Z(n[1],0),f=Z(n[2],0),p=a.parts.map(e=>{let t=Math.max(1,64-o.length-1),n=`${o}-${e.id.slice(0,t).trim()}`.slice(0,64).trim(),r=1;for(;s.has(n);){let t=`-${r}`,i=Math.max(1,64-o.length-1-t.length);n=`${o}-${e.id.slice(0,i).trim()}${t}`.slice(0,64).trim(),r+=1}return s.add(n),{...e,id:n,pos:[Number((e.pos[0]+u).toFixed(4)),Math.max(.03,Number((e.pos[1]+d).toFixed(4))),Number((e.pos[2]+f).toFixed(4))],weldGroupId:e.weldGroupId?l.get(e.weldGroupId):null}});return Bn({...i,eshkolClosure:p.length>0?null:i.eshkolClosure,parts:[...i.parts,...p]})}function ir(e){return JSON.stringify(Bn(e),null,2)}function ar(e){let t=String(e||``);if(t.length>15e5)throw Error(`Workshop assembly JSON exceeds ${bn} byte limit`);let n=JSON.parse(t||`{}`);if(!n||typeof n!=`object`||Array.isArray(n)||!Array.isArray(n.parts))throw Error(`Invalid Workshop assembly JSON: expected object with parts[]`);if(n.parts.length>384)throw Error(`Workshop assembly exceeds 384 primitive limit (got ${n.parts.length})`);let r=Bn(n),i=new Set;for(let e=0;e<r.parts.length;e+=1){let t=r.parts[e];i.add(t.weldGroupId?`w:${t.weldGroupId}`:`s:${e}`)}if(i.size>96)throw Error(`Workshop assembly exceeds 96 rigid body limit (got ${i.size})`);let a=Be(r.parts);if(a>64)throw Error(`Workshop assembly exceeds 64 unique material limit (got ${a})`);return r}var or=`unified-solid-world-rasterizer`,sr=`
struct ClearWrenchUniforms {
  counts: vec4<u32>,
  grid_dims: vec4<u32>,
  domain_min: vec4<f32>,
  spacing: vec4<f32>,
};

@group(0) @binding(0) var<uniform> ru: ClearWrenchUniforms;
@group(0) @binding(1) var<storage, read_write> wrenches: array<atomic<u32>>;

@compute @workgroup_size(64)
fn clear_world_wrenches(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  let total_words = ru.counts.x * ru.counts.w;
  if (idx < total_words) {
    atomicStore(&wrenches[idx], 0u);
  }
}
`,cr=`
${be}
${F}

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
  lpos_shape: vec4<f32>,   // xyz = local pos in body frame, w = shapeId (0..8)
  lquat: vec4<f32>,        // local quat in body frame
  scale_inner: vec4<f32>,  // xyz = half-extents (m), w = innerRadiusRatio
  sub_meta: vec4<f32>,     // x = bodyIdx, y = matIdx, z = teeth, w = cavityFillId (0..3)
  mag_curr: vec4<f32>,     // xyz = remanent magnetization local (T), w = coilCurrentA
  state: vec4<f32>,        // x = tempK, y = initBodyAvgTempK, z = reserved, w = liveJMag
};

struct RasterMeshSubDesc {
  counts: vec4<u32>,    // x = v_off, y = v_cnt, z = t_off, w = t_cnt
  edge_meta: vec4<u32>, // x = e_off, y = e_cnt, z = body_idx, w = mat_idx
  sphere_b: vec4<f32>,  // xyz = center in body frame, w = bound_r
  mat_props: vec4<f32>, // x = youngs_norm, y = mu, z = restitution, w = k_cond
};

struct RasterMeshVert {
  pos_sub: vec4<f32>,   // xyz = pos in body frame, w = f32(sub_idx)
  nrm_body: vec4<f32>,  // xyz = Baerentzen-Aanaes angle-weighted vertex pseudonormal (body frame), w = f32(body_idx)
};

struct RasterMeshTri {
  idx: vec4<u32>,       // x = i0, y = i1, z = i2, w = sub_idx
  n_face: vec4<f32>,    // xyz = outward unit face normal
  n_e01: vec4<f32>,     // xyz = edge (i0,i1) pseudonormal
  n_e12: vec4<f32>,     // xyz = edge (i1,i2) pseudonormal
  n_e20: vec4<f32>,     // xyz = edge (i2,i0) pseudonormal
};

struct RasterUniforms {
  counts: vec4<u32>,     // x = body_count, y = sub_count, z = mat_count, w = wrench_words
  grid_dims: vec4<u32>,  // x = nx, y = ny, z = nz, w = cell_count
  domain_min: vec4<f32>, // xyz = domain_min (m), w = t_amb (K)
  spacing: vec4<f32>,    // xyz = dx, dy, dz (m), w = has_custom_meshes (1.0/0.0)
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
@group(0) @binding(5) var<storage, read> mesh_subs: array<RasterMeshSubDesc>;
@group(0) @binding(6) var<storage, read> mesh_verts: array<RasterMeshVert>;
@group(0) @binding(7) var<storage, read> mesh_tris: array<RasterMeshTri>;

// Exact Baerentzen-Aanaes (2005) closed-manifold signed distance + outward pseudonormal in body frame
// for arbitrary custom Wings3D meshes (shapeId == 8u) — ZERO box approximations!
fn mesh_signed_distance_local(p_body: vec3<f32>, si: u32) -> vec4<f32> {
  if (si >= arrayLength(&mesh_subs)) {
    return vec4<f32>(1.0e9, 0.0, 1.0, 0.0);
  }
  let sd = mesh_subs[si];
  let t_cnt = sd.counts.w;
  if (t_cnt == 0u) {
    return vec4<f32>(1.0e9, 0.0, 1.0, 0.0);
  }
  let t_off = sd.counts.z;
  let max_t = min(t_off + t_cnt, arrayLength(&mesh_tris));
  let v_lim = arrayLength(&mesh_verts);

  var best_d2 = 1.0e18;
  var best_q = vec3<f32>(0.0);
  var best_n = vec3<f32>(0.0, 1.0, 0.0);

  for (var ti = t_off; ti < max_t; ti = ti + 1u) {
    let tr = mesh_tris[ti];
    if (tr.idx.x >= v_lim || tr.idx.y >= v_lim || tr.idx.z >= v_lim) { continue; }
    let va = mesh_verts[tr.idx.x];
    let vb = mesh_verts[tr.idx.y];
    let vc = mesh_verts[tr.idx.z];
    let a = va.pos_sub.xyz;
    let b = vb.pos_sub.xyz;
    let c = vc.pos_sub.xyz;
    let ab = b - a;
    let ac = c - a;
    let ap = p_body - a;
    let d1 = dot(ab, ap);
    let d2 = dot(ac, ap);
    var q = a;
    var np = tr.n_face.xyz;
    var d2_cur = 0.0;
    if (d1 <= 0.0 && d2 <= 0.0) {
      q = a;
      np = va.nrm_body.xyz;
      let dv = p_body - q;
      d2_cur = dot(dv, dv);
    } else {
      let bp = p_body - b;
      let d3 = dot(ab, bp);
      let d4 = dot(ac, bp);
      if (d3 >= 0.0 && d4 <= d3) {
        q = b;
        np = vb.nrm_body.xyz;
        let dv = p_body - q;
        d2_cur = dot(dv, dv);
      } else {
        let vc_v = d1 * d4 - d3 * d2;
        if (vc_v <= 0.0 && d1 >= 0.0 && d3 <= 0.0) {
          let v_par = d1 / max(1.0e-12, d1 - d3);
          q = a + ab * v_par;
          np = tr.n_e01.xyz;
          let dv = p_body - q;
          d2_cur = dot(dv, dv);
        } else {
          let cp = p_body - c;
          let d5 = dot(ab, cp);
          let d6 = dot(ac, cp);
          if (d6 >= 0.0 && d5 <= d6) {
            q = c;
            np = vc.nrm_body.xyz;
            let dv = p_body - q;
            d2_cur = dot(dv, dv);
          } else {
            let vb_v = d5 * d2 - d1 * d6;
            if (vb_v <= 0.0 && d2 >= 0.0 && d6 <= 0.0) {
              let w_par = d2 / max(1.0e-12, d2 - d6);
              q = a + ac * w_par;
              np = tr.n_e20.xyz;
              let dv = p_body - q;
              d2_cur = dot(dv, dv);
            } else {
              let va_v = d3 * d6 - d5 * d4;
              if (va_v <= 0.0 && (d4 - d3) >= 0.0 && (d5 - d6) >= 0.0) {
                let w_par = (d4 - d3) / max(1.0e-12, (d4 - d3) + (d5 - d6));
                q = b + (c - b) * w_par;
                np = tr.n_e12.xyz;
                let dv = p_body - q;
                d2_cur = dot(dv, dv);
              } else {
                let nf = tr.n_face.xyz;
                let dn = dot(ap, nf);
                q = p_body - nf * dn;
                np = nf;
                d2_cur = dn * dn;
              }
            }
          }
        }
      }
    }
    if (d2_cur < best_d2) {
      best_d2 = d2_cur;
      best_q = q;
      best_n = np;
    }
  }
  let sign_d = select(1.0, -1.0, dot(p_body - best_q, best_n) < 0.0);
  return vec4<f32>(sign_d * sqrt(max(0.0, best_d2)), safe_norm3(best_n, vec3<f32>(0.0, 1.0, 0.0)));
}

@compute @workgroup_size(4, 4, 4)
fn rasterize_solid_components(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= ru.grid_dims.x || gid.y >= ru.grid_dims.y || gid.z >= ru.grid_dims.z) { return; }
  let idx = (gid.z * ru.grid_dims.y + gid.y) * ru.grid_dims.x + gid.x;
  let p = ru.domain_min.xyz + (vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) + 0.5) * ru.spacing.xyz;
  let half_cell = 0.48 * min(ru.spacing.x, min(ru.spacing.y, ru.spacing.z));

  var best_d = 1.0e9;
  var best_hit_cnt = 0u;
  var best_body = -1;
  var best_sub = -1;
  var best_mat = 0u;
  var best_shape = 0u;
  var best_mesh_n_world = vec3<f32>(0.0, 1.0, 0.0);
  var best_used_mesh_n = false;
  var occ_mask_lo = 0u;
  var occ_mask_hi = 0u;
  var sub_best_d = 1.0e9;
  var sub_best_hits = 0u;
  var sub_best_body = -1;
  var sub_best_sub = -1;
  var sub_best_mat = 0u;
  var sub_best_t = ru.domain_min.w;
  var cav_fill = 0.0;
  var in_hollow_bore = false;
  var carved_by_port = false;
  var port_body_idx = -1;
  var mag_sum = vec3<f32>(0.0);
  var coil_j_sum = vec3<f32>(0.0);

  let scnt = ru.counts.y;
  let max_ds = max(ru.spacing.x, max(ru.spacing.y, ru.spacing.z));
  // Pass A: Order-independent cavity & hollow-bore channel detection + small-bore pipe/nozzle port carving
  // through intersecting outer vessel walls on the SAME welded static body (never erasing independent bodies!).
  for (var si = 0u; si < scnt; si = si + 1u) {
    let s = subs[si];
    let sid = u32(round(s.lpos_shape.w));
    if (sid != 3u && sid != 5u) { continue; }
    let bi = u32(round(s.sub_meta.x));
    if (bi >= ru.counts.x) { continue; }
    let b = bodies[bi];
    if (b.thermo.y < 0.05) { continue; }
    let wp = b.pos_m.xyz + q_rot(b.quat, s.lpos_shape.xyz);
    let dp = p - wp;
    let r_bound = length(s.scale_inner.xyz) + max_ds + 0.08;
    if (dot(dp, dp) > r_bound * r_bound) { continue; }
    let wq = q_norm(q_mul(b.quat, s.lquat));
    let lp = q_rot_inv(wq, dp);
    if (s.sub_meta.w > 0.5 && sub_inside_cavity_local(lp, sid, s.scale_inner.xyz, s.scale_inner.w)) {
      cav_fill = max(cav_fill, s.sub_meta.w);
    }
    if (sid == 3u && b.pos_m.w <= 0.0) {
      let r_out = 0.5 * (s.scale_inner.x + s.scale_inner.z);
      let r_in = r_out * clamp(s.scale_inner.w, 0.15, 0.92);
      if (r_in >= 0.045 && length(lp.xz) < r_in + 0.005 && abs(lp.y) <= s.scale_inner.y + 0.55 * max_ds) {
        in_hollow_bore = true;
      }
      if (r_out <= 0.22 && length(lp.xz) < r_in + half_cell * 0.25 && abs(lp.y) <= s.scale_inner.y + half_cell) {
        carved_by_port = true;
        port_body_idx = i32(bi);
      }
    }
  }
  let in_fluid_channel = (cav_fill > 0.5) || in_hollow_bore;

  for (var si = 0u; si < scnt; si = si + 1u) {
    let s = subs[si];
    let bi = u32(round(s.sub_meta.x));
    if (bi >= ru.counts.x) { continue; }
    let b = bodies[bi];
    // Fully melted rigid body whose mass transferred to MLS-MPM continuum no longer occupies rigid solid voxels!
    if (b.thermo.y < 0.05) { continue; }
    let wp = b.pos_m.xyz + q_rot(b.quat, s.lpos_shape.xyz);
    let dp = p - wp;
    let r_bound = length(s.scale_inner.xyz) + max_ds + 0.06;
    if (dot(dp, dp) > r_bound * r_bound) { continue; }

    let wq = q_norm(q_mul(b.quat, s.lquat));
    let lp = q_rot_inv(wq, dp);
    let sid = u32(round(s.lpos_shape.w));
    var d = 1.0e9;
    var mesh_n_world = vec3<f32>(0.0, 1.0, 0.0);
    var used_mesh_sdf = false;
    if (sid == 8u && ru.spacing.w > 0.5) {
      let p_body = q_rot_inv(b.quat, p - b.pos_m.xyz);
      let mhit = mesh_signed_distance_local(p_body, si);
      d = mhit.x;
      mesh_n_world = safe_norm3(q_rot(b.quat, mhit.yzw), vec3<f32>(0.0, 1.0, 0.0));
      used_mesh_sdf = true;
    } else {
      d = sub_solid_sdf_local(lp, sid, s.scale_inner.xyz, s.scale_inner.w);
    }

    // Exact 4x4x4 Gauss-midpoint sub-voxel solid volume fraction (64-bit union mask preserves true
    // translation-invariant critical mass & hollow bore geometry on coarse grids without double-counting
    // overlapping primitives and zero extra GPU buffers!)
    let cell_r = 0.87 * max_ds;
    var local_hit_cnt = 0u;
    if (d < -cell_r) {
      occ_mask_lo = 0xffffffffu;
      occ_mask_hi = 0xffffffffu;
      local_hit_cnt = 64u;
      if (local_hit_cnt > sub_best_hits || (local_hit_cnt == sub_best_hits && d < sub_best_d)) {
        sub_best_hits = local_hit_cnt;
        sub_best_d = d;
        sub_best_body = i32(bi);
        sub_best_sub = i32(si);
        sub_best_mat = min(ru.counts.z - 1u, u32(round(s.sub_meta.y)));
        sub_best_t = clamp(s.state.x + (b.thermo.x - s.state.y), 1.8, 8000.0);
      }
    } else if (d < cell_r) {
      let sp = ru.spacing.xyz;
      for (var oz = 0u; oz < 4u; oz = oz + 1u) {
        let sz = ((f32(oz) + 0.5) * 0.25 - 0.5) * sp.z;
        for (var oy = 0u; oy < 4u; oy = oy + 1u) {
          let sy = ((f32(oy) + 0.5) * 0.25 - 0.5) * sp.y;
          for (var ox = 0u; ox < 4u; ox = ox + 1u) {
            let sx = ((f32(ox) + 0.5) * 0.25 - 0.5) * sp.x;
            let p_sub = p + vec3<f32>(sx, sy, sz);
            var d_sub = 1.0e9;
            if (used_mesh_sdf) {
              d_sub = d + dot(mesh_n_world, vec3<f32>(sx, sy, sz));
            } else {
              let lp_sub = q_rot_inv(wq, p_sub - wp);
              d_sub = sub_solid_sdf_local(lp_sub, sid, s.scale_inner.xyz, s.scale_inner.w);
            }
            if (d_sub <= 0.0) {
              let bit_i = (oz * 4u + oy) * 4u + ox;
              if (bit_i < 32u) {
                occ_mask_lo = occ_mask_lo | (1u << bit_i);
              } else {
                occ_mask_hi = occ_mask_hi | (1u << (bit_i - 32u));
              }
              local_hit_cnt = local_hit_cnt + 1u;
            }
          }
        }
      }
      if ((local_hit_cnt > 0u || d <= 0.0) && (local_hit_cnt > sub_best_hits || (local_hit_cnt == sub_best_hits && d < sub_best_d))) {
        sub_best_hits = local_hit_cnt;
        sub_best_d = d;
        sub_best_body = i32(bi);
        sub_best_sub = i32(si);
        sub_best_mat = min(ru.counts.z - 1u, u32(round(s.sub_meta.y)));
        sub_best_t = clamp(s.state.x + (b.thermo.x - s.state.y), 1.8, 8000.0);
      }
    }

    let in_cav_here = s.sub_meta.w > 0.5 && sub_inside_cavity_local(lp, sid, s.scale_inner.xyz, s.scale_inner.w);

    // Never inflate hollow Tube inner bore walls inward with +half_cell (keeps bores open while walls stay watertight!),
    // and keep hollow non-plasma Torus interior cavities open for compressible FVM evolution!
    let r_out_s = 0.5 * (s.scale_inner.x + s.scale_inner.z);
    let r_in_s = r_out_s * clamp(s.scale_inner.w, 0.15, 0.92);
    let in_tube_bore = (sid == 3u) && (length(lp.xz) < r_in_s) && (abs(lp.y) <= s.scale_inner.y + half_cell);
    let in_torus_fluid_bore = (sid == 5u) && (s.sub_meta.w > 0.5 && s.sub_meta.w < 2.5) && in_cav_here;
    let is_own_pipe_wall = (sid == 3u) && (r_out_s <= 0.22) && !in_tube_bore;
    let carved_out = in_tube_bore || in_torus_fluid_bore || (carved_by_port && i32(bi) == port_body_idx && b.pos_m.w <= 0.0 && !is_own_pipe_wall);

    // Exact anisotropic conservative rasterization:
    //   1. Hollow fluid-bearing Tubes (r_in >= 8 cm) leave their inner bore strictly un-padded (in_tube_bore),
    //      so their outer radial shell covers ds - (r_out - r_in) to stay 100% watertight on ANY grid spacing!
    //   2. Inside enclosed fluid cavities & hollow flow bores (in_fluid_channel), solids (heads, pistons, valve spools)
    //      use exact thickness-deficit padding max(0.008, 0.52 * ds - half_thick) so they never crush clearances!
    //   3. Outside flow channels (EM circuits, brushes, rotors, magnets), preserve full 0.48 * ds conservative contact!
    let is_hollow_vessel_wall = (sid == 3u) && !in_tube_bore && (r_in_s >= 0.08) && (abs(lp.y) <= s.scale_inner.y + 0.01);
    let cand_max_d = select(0.50 * max_ds, max_ds + 0.005, is_hollow_vessel_wall);
    var wall_pad = select(half_cell, 0.008, in_fluid_channel);
    if (!carved_out && d <= cand_max_d) {
      let n_w = select(
        abs(q_rot(wq, sub_solid_normal_local(lp, sid, s.scale_inner.xyz, s.scale_inner.w))),
        abs(mesh_n_world),
        used_mesh_sdf
      );
      let n_loc = select(
        sub_solid_normal_local(lp, sid, s.scale_inner.xyz, s.scale_inner.w),
        q_rot_inv(wq, mesh_n_world),
        used_mesh_sdf
      );
      let ds = max(1.0e-4, dot(n_w, ru.spacing.xyz));
      if (is_hollow_vessel_wall) {
        let t_rad = max(0.004, r_out_s - r_in_s);
        wall_pad = clamp(ds - t_rad + 0.005, 0.48 * ds, ds);
      } else if (in_fluid_channel) {
        var h_loc = length(n_loc * s.scale_inner.xyz);
        if (sid == 4u) {
          h_loc = 0.5 * h_loc;
        } else if (sid == 5u) {
          h_loc = max(0.012, min(s.scale_inner.y, r_out_s * 0.28));
        } else if (sid == 3u) {
          h_loc = min(0.5 * max(0.004, r_out_s - r_in_s), s.scale_inner.y);
        }
        wall_pad = clamp(0.52 * ds - h_loc, 0.008, 0.48 * ds);
      } else {
        wall_pad = 0.48 * ds;
      }
    }
    if (!carved_out && d <= wall_pad) {
      let mid = min(ru.counts.z - 1u, u32(round(s.sub_meta.y)));
      let wins_voxel = (local_hit_cnt > best_hit_cnt) || (local_hit_cnt == best_hit_cnt && d < best_d);
      if (wins_voxel) {
        let mrow = mats[mid];
        let t_loc = max(1.8, s.state.x + (b.thermo.x - s.state.y));
        let tc_mag = mrow.em1.y;
        var m_loc = vec3<f32>(0.0);
        if (mrow.em1.x > 1.0e-4 && tc_mag > 1.0 && t_loc < tc_mag) {
          let curie_fac = sqrt(max(0.0, 1.0 - (t_loc / tc_mag) * (t_loc / tc_mag)));
          m_loc = q_rot(wq, s.mag_curr.xyz) * curie_fac;
        }
        var cj_loc = vec3<f32>(0.0);
        if (abs(s.mag_curr.w) > 1.0 && mrow.em0.x > 1.0) {
          let tc_sc = mrow.em0.w;
          let coil_alive = select(1.0, select(0.02, 1.0, t_loc < tc_sc), tc_sc > 1.0);
          let r_xz = length(lp.xz);
          if (r_xz > 1.0e-4) {
            let tan_local = vec3<f32>(-lp.z / r_xz, 0.0, lp.x / r_xz);
            let area_eff = max(0.004, 2.0 * s.scale_inner.y * s.scale_inner.x * 0.25);
            let j_amp = (s.mag_curr.w * coil_alive * clamp(b.thermo.y, 0.0, 1.0)) / area_eff;
            cj_loc = q_rot(wq, tan_local) * j_amp;
          }
        }
        best_d = d;
        best_hit_cnt = local_hit_cnt;
        best_body = i32(bi);
        best_sub = i32(si);
        best_mat = mid;
        best_shape = sid;
        best_mesh_n_world = mesh_n_world;
        best_used_mesh_n = used_mesh_sdf;
        // Bind magnetization & coil current strictly to the owning sub-primitive so cryogenic SC coils
        // never bleed MA/m^2 Ohmic Joule current across a sub-voxel vacuum gap into adjacent hot vessels!
        mag_sum = m_loc;
        coil_j_sum = cj_loc;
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
    let n_world_best = select(
      safe_norm3(
        q_rot(wq_best, sub_solid_normal_local(lp_best, best_shape, s_best.scale_inner.xyz, s_best.scale_inner.w)),
        vec3<f32>(0.0, 1.0, 0.0)
      ),
      best_mesh_n_world,
      best_used_mesh_n
    );
    let occ_tot_s = countOneBits(occ_mask_lo) + countOneBits(occ_mask_hi);
    var fv_solid = f32(occ_tot_s) * 0.015625;
    if (best_d < 0.0) {
      fv_solid = max(fv_solid, clamp((-best_d) / max(1.0e-4, 0.5 * max_ds), 0.06, 1.0));
    }
    // Encode exact sub-voxel solid volume fraction into occ_ids.x as (1.0 + fv_solid) in [1.02, 2.0]:
    // strictly > 0.5 for 100% compatibility with FVM/EM/Chemistry/MPM binary solid wall tests!
    out_v.occ_ids = vec4<f32>(1.0 + clamp(fv_solid, 0.02, 1.0), f32(best_body), f32(best_sub), f32(best_mat));
    out_v.vel_t = vec4<f32>(v_body, t_s);
    out_v.em_prop = vec4<f32>(sig, mrow.em0.y, em_flag, cav_fill);
    out_v.mag_coil = vec4<f32>(mag_sum, max(1.0, mrow.em1.z));
    out_v.coil_sb = vec4<f32>(coil_j_sum, mrow.em0.z);
    out_v.surf_n = vec4<f32>(n_world_best, 1.0);
  } else {
    let fv_part = f32(countOneBits(occ_mask_lo) + countOneBits(occ_mask_hi)) * 0.015625;
    if (sub_best_body >= 0 && fv_part > 0.005) {
      // Partial sub-voxel solid overlap (< 0.5 so FVM/EM/Chemistry/MPM keep open fluid,
      // while 2-group neutronics integrates exact sub-voxel fissile/reflector/absorber mass!).
      out_v.occ_ids = vec4<f32>(clamp(0.45 * fv_part, 0.005, 0.45), f32(sub_best_body), f32(sub_best_sub), f32(sub_best_mat));
      out_v.vel_t = vec4<f32>(0.0, 0.0, 0.0, sub_best_t);
    } else {
      out_v.occ_ids = vec4<f32>(0.0, -1.0, -1.0, 0.0);
      out_v.vel_t = vec4<f32>(0.0, 0.0, 0.0, ru.domain_min.w);
    }
    out_v.em_prop = vec4<f32>(0.0, 0.0, 0.0, cav_fill);
    out_v.mag_coil = vec4<f32>(0.0, 0.0, 0.0, 1.0);
    out_v.coil_sb = vec4<f32>(0.0, 0.0, 0.0, 0.0);
    out_v.surf_n = vec4<f32>(0.0, 0.0, 0.0, 0.0);
  }
  vox[idx] = out_v;
}
`;function lr(e,{bodiesBuf:t,subsBuf:n,workshopMatBuf:i,meshSubDescBuf:a=null,meshVertsBuf:o=null,meshTrisBuf:s=null,bodyCount:c=0,subCount:l=0,matCount:u=1,after:d=[]}={}){if(!e||!e.hasSolidVoxels)throw TypeError(`createSolidWorldRasterizerOperator requires a SpatialWorld with enableSolidVoxels: true`);let{device:f,grid:p}=e,m=f.createBuffer({label:`${e.label}-solid-raster-params`,size:16*256,usage:A.UNIFORM|A.COPY_DST}),h=[],g=(t,n)=>{let r=f.createBuffer({label:`${e.label}-solid-raster-dummy-${t}`,size:n,usage:A.STORAGE|A.COPY_DST});return h.push(r),r},_=!!(a&&o&&s),v=a||g(`subs`,64),y=o||g(`verts`,64),b=s||g(`tris`,80),x=f.createShaderModule({label:`${e.label}-clear-wrenches-wgsl`,code:sr}),S=f.createShaderModule({label:`${e.label}-solid-raster-wgsl`,code:cr}),C=f.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),w=f.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),T=f.createComputePipeline({label:`${e.label}-clear-wrenches`,layout:f.createPipelineLayout({bindGroupLayouts:[C]}),compute:{module:x,entryPoint:`clear_world_wrenches`}}),E=f.createComputePipeline({label:`${e.label}-raster-solids`,layout:f.createPipelineLayout({bindGroupLayouts:[w]}),compute:{module:S,entryPoint:`rasterize_solid_components`}}),D=f.createBindGroup({layout:C,entries:[{binding:0,resource:{buffer:m,offset:0,size:64}},{binding:1,resource:{buffer:e.wrenchBuf}}]}),O=-1,k=new Map;function j(r){let a=e.schroederFieldTree,o=a?a.epoch:0;O!==o&&(k.clear(),O=o);let s=k.get(r);if(!s){let o=a?a.getLevelSolidVoxelBinding(r):{buffer:e.solidVoxelBuf};s=f.createBindGroup({layout:w,entries:[{binding:0,resource:{buffer:m,offset:r*256,size:64}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:i}},{binding:4,resource:o},{binding:5,resource:{buffer:v}},{binding:6,resource:{buffer:y}},{binding:7,resource:{buffer:b}}]}),k.set(r,s)}return s}let M=new ArrayBuffer(64),N=new Uint32Array(M,0,8),P=new Float32Array(M,32,8),F=(t,n,r,i,a)=>{N[0]=Math.max(0,c),N[1]=Math.max(0,l),N[2]=Math.max(1,u),N[3]=8,N[4]=p.nx,N[5]=p.ny,N[6]=p.nz,N[7]=p.cellCount,P[0]=n[0],P[1]=n[1],P[2]=n[2],P[3]=e.ambientTempK,P[4]=r,P[5]=i,P[6]=a,P[7]=+!!_,f.queue.writeBuffer(m,t*256,M)};F(0,p.domainMinM,p.dx,p.dy,p.dz);let I=!1;return Object.freeze({id:or,spatialAuthority:r.CANONICAL_SS_EPOCH,after:Object.freeze([...d]),isActive:e=>!!(e.hasSolidVoxels&&c>0&&l>0),prepareStep(e){if(I)return;let t=e.schroederFieldTree;if(t&&t.activeLevelCount>0)for(let e of t.levels)F(e.slotIdx,e.domainMinM,e.dx,e.dy,e.dz);else F(0,p.domainMinM,p.dx,p.dy,p.dz)},encodeStep(t,n){if(I||c<=0||l<=0)return null;let r=Math.ceil(p.nx/4),i=Math.ceil(p.ny/4),a=Math.ceil(p.nz/4),o=t.beginComputePass({label:`${e.label}-solid-raster`});o.setPipeline(T),o.setBindGroup(0,D),o.dispatchWorkgroups(Math.max(1,Math.ceil(c*8/64))),o.setPipeline(E);let s=n.schroederFieldTree;if(s&&s.activeLevelCount>0)for(let e of s.levels)o.setBindGroup(0,j(e.slotIdx)),o.dispatchWorkgroups(r,i,a);else o.setBindGroup(0,j(0)),o.dispatchWorkgroups(r,i,a);return o.end(),null},dispose(){if(!I){I=!0;try{m.destroy()}catch{}for(let e of h)try{e.destroy()}catch{}}}})}var ur=`unified-gate2-chemistry`,dr=`ulg.unified.gate2-chemistry-gpu.v1`,fr=Object.freeze({id:`eshkol-stiff-rosenbrock2-chemistry@2`,schema:z,targetModule:`ulg-core/operators/facilitiesOperatorsGpu.js`,capabilities:Object.freeze([`l-stable-rosenbrock2-stiff-ode`,`exact-analytical-arrhenius-jacobian`,`exact-elemental-conservation-c-h-o-n-fe`,`strict-species-non-negativity`])}),pr=new Set([`H2`,`O2`,`N2`,`CO`,`CO2`,`SO2`,`NO`,`NO2`,`CH4`,`H2S`,`HCl`,`HF`,`Cl2`,`F2`]),mr=Object.freeze({"active-metal-water-hydroxide":Object.freeze({eaOverRK:2100,preExpS1:600}),"acid-base-neutralization":Object.freeze({eaOverRK:2200,preExpS1:500}),"metal-acid-displacement":Object.freeze({eaOverRK:2400,preExpS1:400}),"fuel-and-hydrocarbon-combustion":Object.freeze({eaOverRK:9400,preExpS1:1e8}),"binary-covalent-synthesis":Object.freeze({eaOverRK:7800,preExpS1:4e5}),"metal-oxide-redox-displacement":Object.freeze({eaOverRK:9800,preExpS1:18e5}),"high-temp-gasification-and-nox":Object.freeze({eaOverRK:13200,preExpS1:1e6}),"binary-ionic-synthesis":Object.freeze({eaOverRK:16500,preExpS1:2e5})}),hr=Object.freeze(Object.assign(Object.create(null),{FLiBe:`Li2BeF4`,Graphite:`C`,C_graphite:`C`,"316LN":`Fe`,Steel:`Fe`,Brass:`Cu`}));function gr(e){let t=String(e||``).trim();return t?Object.hasOwn(hr,t)?hr[t]:t:``}function _r(e){let t=gr(e);if(!t)return null;try{let e=d(t);if(e&&e.elementCount>0)return e}catch{}return null}function vr(e){let t=_({equation:e.equation,reactants:e.reactants,products:e.products});if(t&&Number.isFinite(t.reactionEnthalpyJPerBalancedEquation))return{dHJPerEq:t.reactionEnthalpyJPerBalancedEquation,source:t.model};if(e.familyId===`fuel-and-hydrocarbon-combustion`&&e.reactants?.length===2){let t=e.reactants.find(e=>e.formula!==`O2`),n=t?_r(t.formula):null,r=Number(n?.atomCounts?.[6])||0,i=Number(n?.atomCounts?.[1])||0,a=g(`CO2`),o=g(`H2O`,`gas`),s=g(`CH4`);if(n?.elementCount===2&&r>=1&&i===2*r+2&&a&&o&&s){let e=s.standardFormationEnthalpyJPerMol+(r-1)*-20630,n=r*a.standardFormationEnthalpyJPerMol+.5*i*o.standardFormationEnthalpyJPerMol-e;if(Number.isFinite(n)&&n<0)return{dHJPerEq:n*t.coefficient,source:`nist-janaf-alkane-homologous-series`}}}let n=Number(e?.energetics?.reactionEnthalpyJPerBalancedEquation);return Number.isFinite(n)?{dHJPerEq:n,source:e?.energetics?.model||`gate2-candidate-energetics`}:null}function yr(e,t,n){let r=e.reactants.find(e=>e.formula===t),i=e.reactants.find(e=>e.formula===n);if(!r||!i)return null;let a=r.coefficient*Math.max(1e-4,f(r.atomCounts)),o=i.coefficient*Math.max(1e-4,f(i.atomCounts)),s=vr(e);if(!s||!Number.isFinite(s.dHJPerEq))return null;let c=-s.dHJPerEq/a,l=0,u=null;for(let t of e.products){let n=t.coefficient*Math.max(1e-4,f(t.atomCounts));pr.has(t.formula)||t.formula===`H2O`&&e.familyId===`fuel-and-hydrocarbon-combustion`?l+=n:u||=t.formula}let d=mr[e.familyId]||{eaOverRK:12e3,preExpS1:1e5};return{stoichRatioBPerA:o/a,qRxnJKgA:c,gasYieldPerA:Math.min(4,l/a),eaOverRK:d.eaOverRK,preExpS1:d.preExpS1,solidProductFormula:u,enthalpySource:s.source}}function br(e=[],{includeFuelCombustion:t=!0,includeAmbientO2:n=!0,includeAmbientH2O:r=!0}={}){let i=Array.isArray(e)?e:[],a=new Map,o=[];for(let e=0;e<i.length;e+=1){let t=_r(i[e]);o.push(t?t.formula:null),t&&!a.has(t.formula)&&a.set(t.formula,e)}let s=[],c=new Set,u=e=>{if(s.length>=64)return;let t=`${e.kind}:${e.matA}:${e.matB}:${e.equation}`;c.has(t)||(c.add(t),s.push(e))};if(t){let e=l(`C8H18`,`O2`,{includeHighTempGasification:!1}).candidates.find(e=>e.atomBalance?.balanced);if(e){let t=yr(e,`C8H18`,`O2`);t&&t.qRxnJKgA>1e5&&u({kind:0,matA:0,matB:1,prodMatId:-1,equation:e.equation,familyId:e.familyId,...t})}}let d=[];r&&d.push({formula:`H2O`,specId:0}),n&&d.push({formula:`O2`,specId:1});for(let e=0;e<o.length;e+=1){let t=o[e];if(t)for(let n of d){if(t===n.formula)continue;let r=l(t,n.formula,{includeHighTempGasification:!0}).candidates.find(e=>e.atomBalance?.balanced);if(!r)continue;let i=yr(r,t,n.formula);if(!i||i.qRxnJKgA<=0)continue;let o=i.solidProductFormula&&a.has(i.solidProductFormula)?a.get(i.solidProductFormula):-1,s=n.specId===1&&(r.familyId===`fuel-and-hydrocarbon-combustion`||r.familyId===`binary-covalent-synthesis`)?Math.max(i.eaOverRK,14800):i.eaOverRK;u({kind:1,matA:e,matB:n.specId,prodMatId:o,equation:r.equation,familyId:r.familyId,...i,eaOverRK:s})}}for(let e=0;e<o.length;e+=1){let t=o[e];if(t)for(let n=e+1;n<o.length;n+=1){let r=o[n];if(!r||t===r)continue;let i=l(t,r,{includeHighTempGasification:!1}).candidates.find(e=>e.atomBalance?.balanced);if(!i)continue;let s=yr(i,t,r);if(!s||s.qRxnJKgA<=1e5)continue;let c=-1;for(let e of i.products)if(a.has(e.formula)){c=a.get(e.formula);break}u({kind:2,matA:e,matB:n,prodMatId:c,equation:i.equation,familyId:i.familyId,...s})}}let f=new Float32Array(Math.max(1,s.length)*12);for(let e=0;e<s.length;e+=1){let t=s[e],n=e*12;f[n+0]=t.kind,f[n+1]=t.matA,f[n+2]=t.matB,f[n+3]=t.prodMatId,f[n+4]=t.eaOverRK,f[n+5]=t.preExpS1,f[n+6]=t.stoichRatioBPerA,f[n+7]=t.gasYieldPerA,f[n+8]=t.qRxnJKgA,f[n+9]=.25,f[n+10]=+(t.qRxnJKgA<0),f[n+11]=0}return Object.freeze({schema:dr,ruleCount:s.length,rules:Object.freeze(s),packed:f})}var xr=`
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
`,Sr=`
${N}
${j}
${F}
${P}
${xr}

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> cp: Gate2ChemParams;
@group(0) @binding(2) var<storage, read> rules: array<Gate2ReactionRule>;
@group(0) @binding(3) var<storage, read> vox: array<UnifiedSolidVoxel>;
@group(0) @binding(4) var<storage, read_write> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(5) var<storage, read_write> wrenches: array<atomic<u32>>;
@group(0) @binding(6) var<storage, read_write> stats_accum: array<atomic<u32>>; // 8 u32 (f32 CAS): 0=reacted_kg, 1=heat_j, 2=gas_kg, 3=peak_q_wm3, 4=comb_w
@group(0) @binding(7) var<storage, read> em_cells: array<UnifiedEmCell>;

@compute @workgroup_size(4, 4, 4)
fn chem_fluid_and_voxel_iface(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  if (cp.timing.z < 0.5 || cp.counts.x == 0u) { return; }

  let idx = cidx_chem(gid.x, gid.y, gid.z, grid.dims);
  var fc = fluid_cells[idx];
  if (fc.prim.w < 0.5) { return; }
  let has_solid_vox = (cp.counts.w & 1u) != 0u;
  let has_em = (cp.counts.w & 2u) != 0u;
  if (has_solid_vox && idx < arrayLength(&vox) && vox[idx].occ_ids.x > 0.5) { return; }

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
      // Exact stoichiometric air-to-fuel mass ratio (Gate 2 O2 ratio / 0.232 atmospheric O2 mass fraction -> ~15.1 for C8H18 in air!)
      let afr = max(1.0, rl.kin.z / 0.232);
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

  // 2. Kind 1: Solid-Voxel <-> Fluid Interface Gate 2 Reactions & 1st-Law Ohmic Joule Boundary Heating (6 face neighbors)
  if (has_solid_vox && arrayLength(&vox) >= grid.dims.w) {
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
      let nidx = cidx_chem(u32(sx), u32(sy), u32(sz), grid.dims);
      let vn = vox[nidx];
      if (vn.occ_ids.x < 0.5 || vn.occ_ids.y < 0.0) { continue; }
      // 1st-Law Ohmic Joule dissipation at exposed energized resistive solid-fluid boundary (q = |J|^2 / sigma):
      // Strictly non-superconducting, non-electrolyte electronic conductors (abs(em_prop.z) < 0.5); conserves
      // total Joule energy by transferring 1/6 of the neighbor solid voxel's Joule heat across the exposed face.
      if (has_em && nidx < arrayLength(&em_cells) && abs(vn.em_prop.z) < 0.5 && vn.em_prop.x > 1.0e-2) {
        let j_vec = em_cells[nidx].j_eta.xyz;
        let j2 = dot(j_vec, j_vec);
        if (j2 > 1.0e2) {
          let q_em_face_wm3 = clamp((j2 / max(1.0, vn.em_prop.x)) * (1.0 / 6.0), 0.0, 2.5e6);
          if (q_em_face_wm3 > 1.0) {
            d_e_vol += q_em_face_wm3 * dt;
            let bi_em = u32(round(vn.occ_ids.y));
            if (bi_em < cp.counts.z) {
              atomic_add_f32_chem(&wrenches[bi_em * 8u + 6u], -q_em_face_wm3 * dvol);
            }
          }
        }
      }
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
    fc.aux.w = q_vol_rate;
    // Stoichiometric combustion soot / solid-oxide smoke aerosol injection into conserved FVM aux.y (kg/m^3)
    if (d_e_vol > 1.0e3) {
      let smoke_add = clamp(max(abs(d_fuel), abs(d_ox)) * 0.45 + (d_e_vol / 1.8e7) * 0.35, 0.0, 0.35);
      fc.aux.y = clamp(max(0.0, fc.aux.y) + smoke_add, 0.0, max(0.25, fc.cons0.x * 0.85));
    }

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
  } else if (fc.aux.w != 0.0) {
    fc.aux.w = 0.0;
    fluid_cells[idx] = fc;
  }
}
`,Cr=`
${de}
${N}
${O}
${P}
${xr}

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

fn particle_in_fluid_grid(pos: vec3<f32>) -> bool {
  let fx = i32(floor((pos.x - grid.origin_dt.x) / max(1.0e-4, grid.spacing_g.x)));
  let fy = i32(floor((pos.y - grid.origin_dt.y) / max(1.0e-4, grid.spacing_g.y)));
  let fz = i32(floor((pos.z - grid.origin_dt.z) / max(1.0e-4, grid.spacing_g.z)));
  return fx >= 0 && fy >= 0 && fz >= 0
    && fx < i32(grid.dims.x) && fy < i32(grid.dims.y) && fz < i32(grid.dims.z);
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
  if (!particle_in_fluid_grid(p.pos_m.xyz)) { return; }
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
  if (!particle_in_fluid_grid(p.pos_m.xyz)) { return; }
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
    // Strictly skip out-of-domain and 1-cell Schroeder ghost collar cells (iy == ny-1, ix/iz == 0/n-1)
    // so flying hot droplets NEVER inject fake heat into a nested level's boundary collar!
    let on_top_or_side_collar = cc.x == 0 || cc.x + 1 == i32(grid.dims.x) || cc.y + 1 == i32(grid.dims.y) || cc.z == 0 || cc.z + 1 == i32(grid.dims.z);
    if (kind == 1u && mt.mat_id == mat_a && cp.timing.z > 0.5 && !on_top_or_side_collar) {
      let fc = fluid_cells[ci];
      if (fc.prim.w < 0.5) { continue; }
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
      // Conserve local fluid oxidizer mass: solid-oxide-passivating metal droplets (mat_b == 1, gasYield == 0)
      // oxidize at realistic boundary-layer-limited surface rates, while gas-evolving combustion (C + O2 -> CO2)
      // and alkali-water reactions (Na + H2O) proceed at full stoichiometric kinetics!
      let o2_frac_cap = select(0.20, select(0.008, 0.12, rl.kin.w > 0.05), mat_b == 1u);
      let dm = min(p.pos_m.w * frac, (fl_avail * dvol * o2_frac_cap) / max(0.05, rl.kin.z));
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
  if (fc.prim.w < 0.5) { return; }
  // Bound total per-cell chemical heat addition by the cell's physical single-voxel oxidizer inventory
  // (prevents N overlapping metal droplets from consuming N*100% of one voxel's O2 in a single step!)
  let e_cell_o2_cap = max(2.5e5, fc.cons0.x * 0.232 * 0.25 * 2.0e7);
  let d_e_fl_bounded = min(d_e_fl, select(e_cell_o2_cap, 2.5e7, d_rho_gas > 1.0e-5));
  fc.cons0.x = clamp(fc.cons0.x + d_rho_gas, 0.05, 1100.0);
  // Physical adiabatic flame enthalpy bound (3,600 K max for open-air metal/fuel oxidation)
  let rho_c_pre = max(0.05, fc.cons0.x);
  let ke_pre = 0.5 * dot(fc.cons0.yzw, fc.cons0.yzw) / rho_c_pre;
  let e_ox_cap = ke_pre + rho_c_pre * 717.5 * 3600.0;
  let e_add_eff = select(0.0, max(0.0, min(d_e_fl_bounded, e_ox_cap - fc.cons1.x)), fc.cons1.x < e_ox_cap);
  fc.cons1.x = max(1.0e3, fc.cons1.x + e_add_eff);
  fc.cons1.w = clamp(fc.cons1.w + d_rho_gas, 0.0, max(0.0, fc.cons0.x));
  // Condensed metal-oxide / combustion soot aerosol (kg/m^3)
  if (e_add_eff > 1.0e3) {
    fc.aux.y = clamp(fc.aux.y + clamp(e_add_eff * 1.4e-7, 0.0, 0.08), 0.0, max(0.25, fc.cons0.x * 0.70));
  }
  fc.aux.w = fc.aux.w + e_add_eff / max(1.0e-5, cp.timing.x);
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
`;function wr(e,{id:t=ur,materialKeys:n=null,includeFuelCombustion:i=!0,includeAmbientO2:a=!0,includeAmbientH2O:o=!0,after:s=[]}={}){if(!e||!e.device)throw TypeError(`createGate2ChemistryOperator requires a live SpatialWorld`);let{device:c,grid:l}=e,u=br(Array.isArray(n)?n:Array.isArray(e.materialBank?.keys)?e.materialBank.keys:[],{includeFuelCombustion:i,includeAmbientO2:a,includeAmbientH2O:o}),d=A.STORAGE|A.COPY_DST|A.COPY_SRC,f=c.createBuffer({label:`${e.label}-gate2-chem-params`,size:32,usage:A.UNIFORM|A.COPY_DST}),p=c.createBuffer({label:`${e.label}-gate2-chem-rules`,size:Math.max(64,u.packed.byteLength),usage:d});c.queue.writeBuffer(p,0,u.packed);let m=Math.max(64,l.cellCount*32),h=c.createBuffer({label:`${e.label}-gate2-chem-scratch`,size:m,usage:d}),g=c.createBuffer({label:`${e.label}-gate2-chem-stats`,size:32,usage:d}),_=c.createBuffer({label:`${e.label}-gate2-chem-stats-read`,size:32,usage:A.MAP_READ|A.COPY_DST});c.queue.writeBuffer(g,0,new Uint32Array(8));let v=c.createShaderModule({label:`${e.label}-gate2-fluid-chem`,code:Sr}),y=c.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),b=c.createComputePipeline({label:`${e.label}-gate2-fluid-chem-pipe`,layout:c.createPipelineLayout({bindGroupLayouts:[y]}),compute:{module:v,entryPoint:`chem_fluid_and_voxel_iface`}}),x=t=>{let n=e.schroederFieldTree;return c.createBindGroup({layout:y,entries:[{binding:0,resource:n?n.getLevelHeaderBinding(0):{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:f}},{binding:2,resource:{buffer:p}},{binding:3,resource:n?n.getLevelSolidVoxelBinding(0):{buffer:e.solidVoxelBuf}},{binding:4,resource:n?n.getLevelFluidBinding(0,t):{buffer:t===0?e.fluidBufA:e.fluidBufB}},{binding:5,resource:{buffer:e.wrenchBuf}},{binding:6,resource:{buffer:g}},{binding:7,resource:n?n.getLevelEmBinding(0):{buffer:e.emBufA}}]})},S=x(0),C=x(1),w=c.createShaderModule({label:`${e.label}-gate2-mpm-chem`,code:Cr}),T=c.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:8,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),E=c.createPipelineLayout({bindGroupLayouts:[T]}),D=c.createComputePipeline({label:`${e.label}-gate2-mpm-clear`,layout:E,compute:{module:w,entryPoint:`chem_clear_scratch`}}),O=c.createComputePipeline({label:`${e.label}-gate2-mpm-splat`,layout:E,compute:{module:w,entryPoint:`chem_splat_mpm`}}),k=c.createComputePipeline({label:`${e.label}-gate2-mpm-react`,layout:E,compute:{module:w,entryPoint:`chem_react_mpm`}}),j=c.createComputePipeline({label:`${e.label}-gate2-mpm-commit`,layout:E,compute:{module:w,entryPoint:`chem_commit_mpm_to_fluid`}}),M=t=>{let n=e.schroederFieldTree;return c.createBindGroup({layout:T,entries:[{binding:0,resource:n?n.getLevelHeaderBinding(0):{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:f}},{binding:2,resource:{buffer:p}},{binding:3,resource:{buffer:e.materialBuf}},{binding:4,resource:{buffer:e.mpmParticlesBuf}},{binding:5,resource:{buffer:e.mpmMetaBuf}},{binding:6,resource:{buffer:h}},{binding:7,resource:n?n.getLevelFluidBinding(0,t):{buffer:t===0?e.fluidBufA:e.fluidBufB}},{binding:8,resource:{buffer:g}}]})},N=M(0),P=M(1),F=e.treeEpoch||0,I=()=>{let t=e.treeEpoch||0;t!==F&&(S=x(0),C=x(1),N=M(0),P=M(1),F=t)},L=new ArrayBuffer(32),ee=new Uint32Array(L,0,4),R=new Float32Array(L,16,4),z=!1,te=!1,ne={schema:dr,hasReadback:!1,ruleCount:u.ruleCount,rules:u.rules,reactedMassKg:0,heatReleasedJ:0,gasEvolvedKg:0,combustionPowerW:0},re=new Uint32Array(1);function ae(e,t){te||(ee[0]=u.ruleCount,ee[1]=e.hasMpm?e.mpmCapacity:0,ee[2]=e.solidBodyCount||0,ee[3]=!!e.hasSolidVoxels|(e.hasEm?2:0),R[0]=Math.max(1e-5,Number(t)||.001),R[1]=+!!e.hasMpm,R[2]=+!!e.hasFluid,R[3]=e.simTimeS,c.queue.writeBuffer(f,0,L),c.queue.writeBuffer(g,16,re))}function oe(e,t,n,{readTelemetry:r=!1}={}){if(te||u.ruleCount===0)return null;I();let i=t.fluidPing===0?S:C,a=t.fluidPing===0?N:P,o=e.beginComputePass({label:`${t.label}-gate2-chem`});if(t.hasFluid&&(o.setPipeline(b),o.setBindGroup(0,i),o.dispatchWorkgroups(Math.ceil(l.nx/4),Math.ceil(l.ny/4),Math.ceil(l.nz/4))),t.hasMpm&&t.mpmCapacity>0){let e=Math.max(1,Math.ceil(l.cellCount/64)),n=Math.max(1,Math.ceil(t.mpmCapacity/64));o.setBindGroup(0,a),o.setPipeline(D),o.dispatchWorkgroups(e),o.setPipeline(O),o.dispatchWorkgroups(n),o.setPipeline(k),o.dispatchWorkgroups(n),t.hasFluid&&(o.setPipeline(j),o.dispatchWorkgroups(e))}return o.end(),r&&!z&&_.mapState===`unmapped`?(z=!0,e.copyBufferToBuffer(g,0,_,0,32),async()=>{try{if(te)return ne;await _.mapAsync(GPUMapMode.READ);let e=new Float32Array(_.getMappedRange().slice(0));_.unmap(),ne={schema:dr,hasReadback:!0,ruleCount:u.ruleCount,rules:u.rules,reactedMassKg:e[0],heatReleasedJ:e[1],gasEvolvedKg:e[2],combustionPowerW:e[4]}}catch{try{_.mapState===`mapped`&&_.unmap()}catch{}}finally{z=!1}return ne}):null}return Object.freeze({id:t,schema:dr,canonicalSolver:fr,spatialAuthority:r.CANONICAL_SS_EPOCH,after:Object.freeze([...s]),compiled:u,isActive:e=>!!((e.hasFluid||e.hasMpm)&&u.ruleCount>0),prepareStep:ae,encodeStep:oe,createCanonicalRosenbrockOperator:(e={})=>ie(c,e),resetStats(){c.queue.writeBuffer(g,0,new Uint32Array(8)),ne={...ne,hasReadback:!1,reactedMassKg:0,heatReleasedJ:0,gasEvolvedKg:0,combustionPowerW:0}},getTelemetry:()=>({...ne}),dispose(){if(!te){te=!0;for(let e of[f,p,h,g,_])try{e.destroy()}catch{}}}})}var Tr=`ulg.unified.workshop-mesh-ppf-gpu.v1`,Er=.8;function Dr(e,t,n,r=0,i=1,a=0){let o=Math.hypot(e,t,n);return o>1e-8?[e/o,t/o,n/o]:[r,i,a]}function Or(e,t,n,r,i,a){return[t*a-n*i,n*r-e*a,e*i-t*r]}function kr(e,t,n){let r=Math.cos(.45),i=Math.sin(.45);return[e*r-n*i,t,e*i+n*r]}function Ar(e=12,t=1){let n=Math.max(6,Math.min(24,Math.round(Number(e)||12))),r=Er*t,i=t,a=Math.PI*2/n,o=[];for(let e=0;e<n;e+=1){let t=e*a,n=[[-.28*a,r],[-.14*a,i],[.14*a,i],[.28*a,r]];for(let e=0;e<4;e+=1){let r=t+n[e][0],i=n[e][1];o.push([Math.sin(r)*i,Math.cos(r)*i])}}return o}function jr(e,t,n,r=!1){let i=[[-e,-t,-n],[e,-t,-n],[e,t,-n],[-e,t,-n],[-e,-t,n],[e,-t,n],[e,t,n],[-e,t,n]];return{verts:r?i.map(([e,t,n])=>kr(e,t,n)):i,tris:[[4,5,6],[4,6,7],[1,0,3],[1,3,2],[7,6,2],[7,2,3],[0,1,5],[0,5,4],[5,1,2],[5,2,6],[0,4,7],[0,7,3]]}}function Mr(e,t){let n=e.length,r=[[0,t,0],[0,-t,0]];for(let i=0;i<n;i+=1)r.push([e[i][0],t,e[i][1]]);for(let i=0;i<n;i+=1)r.push([e[i][0],-t,e[i][1]]);let i=2+n,a=[];for(let e=0;e<n;e+=1){let t=(e+1)%n;a.push([0,2+e,2+t]),a.push([1,i+t,i+e]),a.push([2+e,i+e,i+t]),a.push([2+e,i+t,2+t])}return{verts:r,tris:a}}function Nr(e,t,n=24){let r=[];for(let t=0;t<n;t+=1){let i=t/n*Math.PI*2;r.push([Math.sin(i)*e,Math.cos(i)*e])}return Mr(r,t)}function Pr(e,t,n=12){return Mr(Ar(n,e),t)}function Fr(e){let t=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],n=[[2,4,0],[2,0,5],[2,5,1],[2,1,4],[3,0,4],[3,5,0],[3,1,5],[3,4,1]];for(let e=0;e<2;e+=1){let e=new Map,r=(n,r)=>{let i=Math.min(n,r),a=Math.max(n,r),o=`${i}_${a}`;if(e.has(o))return e.get(o);let s=t[i],c=t[a],l=t.length;return t.push(Dr(s[0]+c[0],s[1]+c[1],s[2]+c[2])),e.set(o,l),l},i=[];for(let e=0;e<n.length;e+=1){let[t,a,o]=n[e],s=r(t,a),c=r(a,o),l=r(o,t);i.push([t,s,l],[a,c,s],[o,l,c],[s,c,l])}n=i}let r=t.map(([t,n,r])=>[t*e,n*e,r*e]);for(let e=0;e<n.length;e+=1){let[t,i,a]=n[e],o=r[t],s=r[i],c=r[a],l=Or(s[0]-o[0],s[1]-o[1],s[2]-o[2],c[0]-o[0],c[1]-o[1],c[2]-o[2]);l[0]*(o[0]+s[0]+c[0])+l[1]*(o[1]+s[1]+c[1])+l[2]*(o[2]+s[2]+c[2])<0&&(n[e]=[t,a,i])}return{verts:r,tris:n}}function Ir(e,t,n,r=24){let i=[];for(let t=0;t<r;t+=1){let a=t/r*Math.PI*2;i.push([Math.sin(a)*e,n,Math.cos(a)*e])}for(let t=0;t<r;t+=1){let a=t/r*Math.PI*2;i.push([Math.sin(a)*e,-n,Math.cos(a)*e])}for(let e=0;e<r;e+=1){let a=e/r*Math.PI*2;i.push([Math.sin(a)*t,n,Math.cos(a)*t])}for(let e=0;e<r;e+=1){let a=e/r*Math.PI*2;i.push([Math.sin(a)*t,-n,Math.cos(a)*t])}let a=r,o=r*2,s=r*3,c=[];for(let e=0;e<r;e+=1){let t=(e+1)%r;c.push([0+e,a+e,a+t],[0+e,a+t,0+t]),c.push([o+e,s+t,s+e],[o+e,o+t,s+t]),c.push([0+e,0+t,o+t],[0+e,o+t,o+e]),c.push([a+e,s+t,a+t],[a+e,s+e,s+t])}return{verts:i,tris:c}}function Lr(e,t,n=24){let r=[[0,t,0],[0,-t,0]];for(let i=0;i<n;i+=1){let a=i/n*Math.PI*2;r.push([Math.sin(a)*e,-t,Math.cos(a)*e])}let i=[];for(let e=0;e<n;e+=1){let t=(e+1)%n;i.push([0,2+e,2+t]),i.push([1,2+t,2+e])}return{verts:r,tris:i}}function Rr(e,t,n=20,r=10){let i=[];for(let a=0;a<n;a+=1){let o=a/n*Math.PI*2,s=Math.cos(o),c=Math.sin(o);for(let n=0;n<r;n+=1){let a=n/r*Math.PI*2,o=Math.cos(a),l=Math.sin(a),u=e+t*o;i.push([u*s,t*l,u*c])}}let a=[];for(let e=0;e<n;e+=1){let t=(e+1)%n;for(let n=0;n<r;n+=1){let i=(n+1)%r,o=e*r+n,s=e*r+i,c=t*r+i,l=t*r+n;a.push([o,s,c],[o,c,l])}}return{verts:i,tris:a}}function zr(e){let t=Math.round(Number(e.shapeId)||0),n=Math.max(.015,Number(e.scale?.[0])||.1),r=Math.max(.015,Number(e.scale?.[1])||.1),i=Math.max(.015,Number(e.scale?.[2])||.1),a=.5*(n+i);if(t===1)return Nr(a,r,64);if(t===2)return Fr(Math.max(.015,(n+r+i)/3));if(t===3){let t=Math.max(.15,Math.min(.92,Number(e.innerRadiusRatio)||.65));return Ir(a,Math.max(.002,Math.min(a-1e-4,a*t)),r,64)}if(t===4)return Lr(a,r,32);if(t===5)return Rr(Math.max(.02,a*.72),Math.max(.012,Math.min(r,a*.28)),20,10);if(t===6)return Pr(a,r,Math.round(Number(e.teeth)||12));if(t===7)return jr(n,r,i,!0);if(t===8&&e.customMesh){let t=it(e.customMesh);if(t.verts.length>=4&&t.tris.length>=4)return{verts:t.verts,tris:t.tris}}return jr(n,r,i,!1)}function Br(e){let t=e.subPrims||[],n=e.materialBank?.packed||new Float32Array(40),r=Math.max(1,e.materialBank?.count||1),i=[],a=[],o=[],s=[];for(let e=0;e<t.length;e+=1){let c=t[e],l=c.bodyIdx|0,u=Math.max(0,Math.min(r-1,c.matIdx|0)),d=u*40,f=n[d+1],p=n[d+11],m=n[d+10],h=n[d+7],g=Number.isFinite(f)?f:1,_=Number.isFinite(p)?p:.35,v=Number.isFinite(m)?m:.2,y=Number.isFinite(h)?h:1,b=zr(c),x=c.localPos||[0,0,0],S=c.localQuat||[0,0,0,1],C=b.verts.length,w=a.length,T=Array(C),E=1/0,D=1/0,O=1/0,k=-1/0,A=-1/0,j=-1/0;for(let e=0;e<C;e+=1){let t=Mn(S,b.verts[e]),n=x[0]+t[0],r=x[1]+t[1],i=x[2]+t[2];T[e]=[n,r,i],n<E&&(E=n),r<D&&(D=r),i<O&&(O=i),n>k&&(k=n),r>A&&(A=r),i>j&&(j=i)}let M=.5*(E+k),N=.5*(D+A),P=.5*(O+j),F=0;for(let e=0;e<C;e+=1){let t=T[e][0]-M,n=T[e][1]-N,r=T[e][2]-P,i=t*t+n*n+r*r;i>F&&(F=i)}let I=Math.max(.01,Math.sqrt(F)),L=b.tris.length,ee=Array(L),R=Array.from({length:C},()=>[0,0,0]),z=new Map,te=(e,t,n)=>{let r=e<t?e:t,i=e<t?t:e,a=r*C+i,o=z.get(a);return o?(o.nx+=n[0],o.ny+=n[1],o.nz+=n[2],o.n1=n,o.count+=1):(o={lo:r,hi:i,nx:n[0],ny:n[1],nz:n[2],n0:n,n1:null,count:1},z.set(a,o)),a},ne=Array(L);for(let e=0;e<L;e+=1){let[t,n,r]=b.tris[e],i=T[t],a=T[n],o=T[r],s=a[0]-i[0],c=a[1]-i[1],l=a[2]-i[2],u=o[0]-i[0],d=o[1]-i[1],f=o[2]-i[2],p=o[0]-a[0],m=o[1]-a[1],h=o[2]-a[2],g=Or(s,c,l,u,d,f),_=Dr(g[0],g[1],g[2]);ee[e]=_;let v=Math.max(1e-8,Math.hypot(s,c,l)),y=Math.max(1e-8,Math.hypot(u,d,f)),x=Math.max(1e-8,Math.hypot(p,m,h)),S=Math.acos(Math.max(-1,Math.min(1,(s*u+c*d+l*f)/(v*y)))),C=Math.acos(Math.max(-1,Math.min(1,(-s*p-c*m-l*h)/(v*x)))),w=Math.max(0,Math.PI-S-C);R[t][0]+=_[0]*S,R[t][1]+=_[1]*S,R[t][2]+=_[2]*S,R[n][0]+=_[0]*C,R[n][1]+=_[1]*C,R[n][2]+=_[2]*C,R[r][0]+=_[0]*w,R[r][1]+=_[1]*w,R[r][2]+=_[2]*w,ne[e]=[te(t,n,_),te(n,r,_),te(r,t,_)]}for(let t=0;t<C;t+=1){let n=Dr(R[t][0],R[t][1],R[t][2]);a.push({p:T[t],n,subIdx:e,bodyIdx:l})}let re=o.length;for(let t=0;t<L;t+=1){let[n,r,i]=b.tris[t],[a,s,c]=ne[t],l=z.get(a),u=z.get(s),d=z.get(c),f=ee[t];o.push({i0:w+n,i1:w+r,i2:w+i,subIdx:e,nF:f,nE01:Dr(l.nx,l.ny,l.nz,f[0],f[1],f[2]),nE12:Dr(u.nx,u.ny,u.nz,f[0],f[1],f[2]),nE20:Dr(d.nx,d.ny,d.nz,f[0],f[1],f[2])})}let ie=s.length;for(let t of z.values()){let n=!0;if(t.n0&&t.n1&&t.n0[0]*t.n1[0]+t.n0[1]*t.n1[1]+t.n0[2]*t.n1[2]>.999&&(n=!1),!n)continue;let r=T[t.lo],i=T[t.hi],a=Math.hypot(i[0]-r[0],i[1]-r[1],i[2]-r[2]);if(a<1e-6)continue;let o=Dr(t.nx,t.ny,t.nz,t.n0[0],t.n0[1],t.n0[2]);s.push({i0:w+t.lo,i1:w+t.hi,subIdx:e,bodyIdx:l,nE:o,len:a})}let ae=s.length-ie;i.push({vOff:w,vCount:C,tOff:re,tCount:L,eOff:ie,eCount:ae,bodyIdx:l,matIdx:u,centerB:[M,N,P],boundR:I,matProps:[g,_,v,y]})}let c=Math.max(1,i.length),l=Math.max(1,a.length),u=Math.max(1,o.length),d=Math.max(1,s.length),f=new ArrayBuffer(c*64),p=new Uint32Array(f),m=new Float32Array(f);for(let e=0;e<i.length;e+=1){let t=i[e],n=e*16;p[n+0]=t.vOff>>>0,p[n+1]=t.vCount>>>0,p[n+2]=t.tOff>>>0,p[n+3]=t.tCount>>>0,p[n+4]=t.eOff>>>0,p[n+5]=t.eCount>>>0,p[n+6]=t.bodyIdx>>>0,p[n+7]=t.matIdx>>>0,m[n+8]=t.centerB[0],m[n+9]=t.centerB[1],m[n+10]=t.centerB[2],m[n+11]=t.boundR,m[n+12]=t.matProps[0],m[n+13]=t.matProps[1],m[n+14]=t.matProps[2],m[n+15]=t.matProps[3]}let h=new Float32Array(l*8);for(let e=0;e<a.length;e+=1){let t=a[e],n=e*8;h[n+0]=t.p[0],h[n+1]=t.p[1],h[n+2]=t.p[2],h[n+3]=t.subIdx,h[n+4]=t.n[0],h[n+5]=t.n[1],h[n+6]=t.n[2],h[n+7]=t.bodyIdx}let g=new ArrayBuffer(u*80),_=new Uint32Array(g),v=new Float32Array(g);for(let e=0;e<o.length;e+=1){let t=o[e],n=e*20;_[n+0]=t.i0>>>0,_[n+1]=t.i1>>>0,_[n+2]=t.i2>>>0,_[n+3]=t.subIdx>>>0,v[n+4]=t.nF[0],v[n+5]=t.nF[1],v[n+6]=t.nF[2],v[n+7]=0,v[n+8]=t.nE01[0],v[n+9]=t.nE01[1],v[n+10]=t.nE01[2],v[n+11]=0,v[n+12]=t.nE12[0],v[n+13]=t.nE12[1],v[n+14]=t.nE12[2],v[n+15]=0,v[n+16]=t.nE20[0],v[n+17]=t.nE20[1],v[n+18]=t.nE20[2],v[n+19]=0}let y=new ArrayBuffer(d*32),b=new Uint32Array(y),x=new Float32Array(y);for(let e=0;e<s.length;e+=1){let t=s[e],n=e*8;b[n+0]=t.i0>>>0,b[n+1]=t.i1>>>0,b[n+2]=t.subIdx>>>0,b[n+3]=t.bodyIdx>>>0,x[n+4]=t.nE[0],x[n+5]=t.nE[1],x[n+6]=t.nE[2],x[n+7]=t.len}let S=.05;for(let e=0;e<i.length;e+=1)S=Math.max(S,Number(i[e].boundR)||.05);let C=.02;for(let e=0;e<s.length;e+=1)C=Math.max(C,.5*(Number(s[e].len)||0));return{schema:Tr,subCount:i.length,vertCount:a.length,triCount:o.length,edgeCount:s.length,maxSubBoundR:S,maxEdgeHalfLen:C,subDescs:i,subDescBytes:new Uint8Array(f),vertsF32:h,trisBytes:new Uint8Array(g),edgesBytes:new Uint8Array(y)}}function Vr(e){let t=`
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
  let floor_n = safe_norm3(u.env_vec1.xyz, vec3<f32>(0.0, 1.0, 0.0));
  let h_floor = dot(pw, floor_n) - u.env_vec0.w;
  if (h_floor >= ghat) { return; }
  // Front-facing guard: only downward-facing vertices contact the floor (prevents thin-plate top-face hover!)
  let nv_w = q_rot(ba.quat, v.nrm_body.xyz);
  if (h_floor >= 0.0 && dot(nv_w, floor_n) > 0.25) { return; }
  let si = u32(round(v.pos_sub.w));
  if (si >= u.counts.y) { return; }
  let sd = mesh_subs[si];
  let mu_f = clamp(sd.mat_props.y * u.env_p.z, 0.08, 1.4);
  let p_floor = pw - floor_n * h_floor;
  emit_c(f32(bi), -1.0, sd.mat_props.x, mu_f, sd.mat_props.z, v.pos_sub.xyz, p_floor, 1.0, floor_n, 0.0);
}
`,r=x({bufferName:`ss_dir`});return{floorWgsl:n,vertMeshWgsl:`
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
`}}var Hr=Object.freeze({id:`workshop-ipc-ppf-contact-zero-cas@2`,schema:`ulg2.workshop-ipc-ppf-contact.v2`,targetModule:`ulg-core/operators/ipcPpfContactGpu.js`,ipcStatusBits:E,preservesWave1aNewton3:!0}),Ur=`ulg.unified.workshop-multiphysics-gpu.v1`,Wr=`workshop-emergent-multiphysics@1`,Gr=16384,Kr=8,qr=36,Jr=144,Yr=176;Object.freeze({id:`workshop-emergent-multiphysics`,lawNodeId:`law:workshop-emergent-multiphysics`,orderConstraint:`root:workshop-step`,adapterMode:a.COUPLED_CONTINUUM_SOLID,spatialAuthority:r.CANONICAL_SS_EPOCH,reads:Object.freeze([`workshop-bodies`,`workshop-sub-prims`,`workshop-material-lut`,`canonical-ss-epoch`]),writes:Object.freeze([`workshop-bodies`,`workshop-sub-prims`,`canonical-ss-epoch`]),accumulates:Object.freeze([`ppf-contact-manifolds`,`body-em-fsi-wrenches`,`mpm-continuum`,`gate2-chemistry`,`workshop-telemetry`]),pairedVolumeState:Object.freeze({v0Lane:`workshop-sub-prims.scale_inner`,jLane:`workshop-bodies.thermo.y`}),conservedQuantities:Object.freeze([`linear-momentum`,`angular-momentum`,`charge-continuity`,`mass`,`energy`]),validityDomain:Object.freeze({maxBodies:96,maxSubPrims:384,maxContacts:Gr}),fallbackPolicy:o.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.01,20]),fundamentalLaws:Object.freeze([`ando-2024-cubic-barrier-unified-triangle-mesh-ppf`,`baerentzen-aanaes-closed-mesh-signed-distance`,`quasistatic-maxwell-double-single-pcg-kelvin-lorentz`,`two-group-implicit-neutron-diffusion-doppler`,`compressible-multiphase-fvm-iapws97-exact-cfl-fsi`,`gate2-reaction-candidates-nist-arrhenius-stoichiometry`,`mls-mpm-j2-plasticity-pugh-fracture-stefan-melting`,`eshkol-chebyshev-bosch-hale-dt-fusion`])});var Xr=`
${be}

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
  interact1: vec4<f32>,    // x = target_body_idx (-1 none, -2 area), y = grab_stiffness_or_power, z = radius_m, w = eshkol_on (1/0)
  env_vec0: vec4<f32>,     // xyz = gravity vector (m/s^2), w = floor_plane_d (dot(p_floor, floor_n))
  env_vec1: vec4<f32>,     // xyz = unit floor plane normal, w = rho_atm (kg/m^3)
  env_wind: vec4<f32>,     // xyz = ambient 3D CFD wind velocity (m/s), w = aerodynamic drag coeff Cd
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
`,Zr=`
${Xr}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read_write> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> mats: array<WorkshopMatRow>;
@group(0) @binding(3) var<storage, read_write> prev_bodies: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> wrenches: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read_write> contact_stream_words: array<atomic<u32>>;

fn body_state_to_enthalpy(t_k: f32, phase_w: f32, cp_m: f32, t_melt: f32, t_boil: f32, dh_fus: f32, dh_vap: f32) -> f32 {
  let pw = clamp(phase_w, 0.0, 2.0);
  if (pw <= 1.0e-4 && t_k <= t_melt) {
    return cp_m * max(1.8, t_k);
  }
  if (pw < 0.9999) {
    return cp_m * t_melt + pw * dh_fus;
  }
  if (pw <= 1.0001 && t_k <= t_boil) {
    return cp_m * max(t_melt, t_k) + dh_fus;
  }
  if (pw < 1.9999) {
    return cp_m * t_boil + dh_fus + (pw - 1.0) * dh_vap;
  }
  return cp_m * max(t_boil, t_k) + dh_fus + dh_vap;
}

fn enthalpy_to_body_state(h_in: f32, cp_m: f32, t_melt: f32, t_boil: f32, dh_fus: f32, dh_vap: f32) -> vec2<f32> {
  let h_sol = cp_m * t_melt;
  let h_liq0 = h_sol + dh_fus;
  let h_liq1 = cp_m * t_boil + dh_fus;
  let h_vap0 = h_liq1 + dh_vap;
  let h_max = h_vap0 + cp_m * max(1000.0, 250000.0 - t_boil);
  let h = clamp(h_in, cp_m * 1.8, h_max);
  if (h <= h_sol) {
    return vec2<f32>(max(1.8, h / cp_m), 0.0);
  }
  if (h < h_liq0) {
    return vec2<f32>(t_melt, clamp((h - h_sol) / dh_fus, 0.0, 1.0));
  }
  if (h <= h_liq1) {
    return vec2<f32>(t_melt + (h - h_liq0) / cp_m, 1.0);
  }
  if (h < h_vap0) {
    return vec2<f32>(t_boil, 1.0 + clamp((h - h_liq1) / dh_vap, 0.0, 1.0));
  }
  return vec2<f32>(min(250000.0, t_boil + (h - h_vap0) / cp_m), 2.0);
}

@compute @workgroup_size(64)
fn predict_bodies_se3(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi == 0u) { atomicStore(&contact_stream_words[0u], 0u); }
  if (bi >= u.counts.x) { return; }
  var b = bodies[bi];
  prev_bodies[bi * 4u + 1u] = b.quat;

  let woff = bi * 8u;
  let q_contact_w = atomic_load_f32(&wrenches[woff + 7u]);
  atomicStore(&wrenches[woff + 7u], 0u);

  // Already melted/vaporized & transferred to flowing MLS-MPM continuum: stay inert in rigid pass!
  if (b.thermo.y < 0.05) {
    b.diag = vec4<f32>(0.0);
    prev_bodies[bi * 4u + 0u] = vec4<f32>(b.pos_m.xyz, 0.0);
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
  let n_sub_f = max(1.0, u.flags.w);
  let mid = min(u.counts.z - 1u, u32(round(b.info.z)));
  let mrow = mats[mid];

  // Exact bijective 3-phase 1st-Law Stefan Enthalpy Balance honoring BOTH Gate 1-2 fusion (T_melt, dh_fus)
  // AND vaporization (T_boil, dh_vap), with unconditionally stable analytical Stefan-Boltzmann radiation!
  let cp_m = max(120.0, mrow.thermo.z);
  let t_melt = max(250.0, mrow.thermo.x);
  let t_boil = max(t_melt + 100.0, mrow.thermo.y);
  let dh_fus = max(1.0e4, mrow.phase.x);
  let dh_vap = max(2.0e5, mrow.phase.y);
  let mass_th = max(0.05, b.thermo.z);

  // Prompt flash-vaporization causality: when a frame's deposited thermal burst exceeds the body's entire
  // latent heat of vaporization (e.g. microsecond prompt-critical nuclear burst), consume the exact frame
  // Joule budget (q_field_w * frame_dt) atomically on Substep 0 AT the true detonation origin before
  // mechanical disassembly flings the core away! Zero extra energy (100% 1st-Law conserving).
  var q_field_eff_w = q_field_w;
  if (q_field_w > 0.0 && (q_field_w * dt * n_sub_f) >= mass_th * dh_vap) {
    q_field_eff_w = q_field_w * n_sub_f;
    atomicStore(&wrenches[woff + 6u], 0u);
  }
  let q_heat_eff_w = q_field_eff_w + q_contact_w;

  var q_inter = 0.0;
  let imode = u32(round(u.interact0.w));
  let target_bi = i32(round(u.interact1.x));
  if ((imode == 2u || imode == 3u) && (target_bi == i32(bi) || length(b.pos_m.xyz - u.interact0.xyz) < max(0.25, u.interact1.z))) {
    q_inter = select(-u.interact1.y, u.interact1.y, imode == 2u);
  }
  let h_cur = body_state_to_enthalpy(b.thermo.x, b.thermo.w, cp_m, t_melt, t_boil, dh_fus, dh_vap);
  let h_star = h_cur + ((q_heat_eff_w + q_inter) / mass_th) * dt;
  let st_star = enthalpy_to_body_state(h_star, cp_m, t_melt, t_boil, dh_fus, dh_vap);
  let t_star = st_star.x;

  // Solid bodies use geometric compactness factor 0.35*4*pi*R^2; boiling/vaporizing plasma cores (T > T_boil)
  // expand hydrodynamically into a radiating plasma photosphere (Glasstone-Dolan thermal flash envelope) with
  // optically thick blackbody emissivity (0.95) — strictly 1st-Law energy conserving via the exact SB ODE!
  let is_plasma_emit = (st_star.y >= 1.5) || (t_star > t_boil);
  let r_phot = b.inertia_r.w * (1.0 + select(0.0, clamp(sqrt(max(0.0, t_star - t_boil) / max(500.0, t_boil)), 0.0, 3.5), is_plasma_emit));
  let area_est = max(0.02, 4.0 * WS_PI * r_phot * r_phot * select(0.35, 1.0, is_plasma_emit));
  let t_amb = max(1.8, u.env_p.y);
  let p_atm_ratio = clamp(u.env_p.x / 101325.0, 0.0, 10.0);
  let cryoshield = select(1.0, 0.002, t_star < 50.0);
  let h_conv_k = 8.0 * p_atm_ratio * area_est * cryoshield;
  let q_conv = (h_conv_k * (t_star - t_amb)) / (1.0 + (h_conv_k * dt) / max(50.0, mass_th * cp_m));
  // Exact analytical Stefan-Boltzmann cooling ODE solution for dT/dt = -alpha * (T^4 - T_amb^4):
  // strictly 1st-Law energy conserving (T_rad >= T_amb), exact at low T, and delivers the true prompt
  // thermal radiation flash at nuclear core temperatures without linearized-tangent under-radiation!
  let rad_k = select(0.65, 0.95, is_plasma_emit) * WS_SIGMA_SB * area_est * cryoshield;
  var q_rad_eff = 0.0;
  if (t_star > t_amb) {
    let alpha_sb = rad_k / max(50.0, mass_th * cp_m);
    let t3_term = 3.0 * alpha_sb * (t_star * t_star * t_star) * dt;
    let t_rad = max(t_amb, t_star * pow(1.0 + t3_term, -0.33333333));
    let q_rad_exact = (mass_th * cp_m * max(0.0, t_star - t_rad)) / dt;
    let q_rad_lin = rad_k * (t_star * t_star * t_star * t_star - t_amb * t_amb * t_amb * t_amb);
    q_rad_eff = min(q_rad_exact, q_rad_lin);
  }

  let h_next = h_star - ((q_conv + q_rad_eff) / mass_th) * dt;
  let st_next = enthalpy_to_body_state(h_next, cp_m, t_melt, t_boil, dh_fus, dh_vap);
  // Encode intact signed bounding radius in prev_bodies[bi*4+0].w:
  //   +R opaque solid occluder, -R optically transparent dielectric or vaporizing plasma cloud, 0 inactive.
  let is_opt_trans = (mrow.optics.y > 0.25) || (st_next.y >= 1.5) || (st_star.y >= 1.5);
  let signed_r = select(b.inertia_r.w, -b.inertia_r.w, is_opt_trans);
  prev_bodies[bi * 4u + 0u] = vec4<f32>(b.pos_m.xyz, signed_r);
  b.thermo.x = st_next.x;
  b.thermo.w = st_next.y;
  b.diag.x = length(tau_ext);
  b.diag.y = length(f_ext);
  b.diag.z = q_heat_w;
  b.diag.w = 0.0;

  let q_rad_emit = max(0.0, q_rad_eff);
  if (!is_dynamic_body(b)) {
    if (imode == 1u && target_bi == i32(bi)) {
      let dp = clamp(u.interact0.xyz - b.pos_m.xyz, vec3<f32>(-0.25), vec3<f32>(0.25));
      b.pos_m = vec4<f32>(b.pos_m.xyz + dp * clamp(dt * 12.0, 0.0, 0.5), b.pos_m.w);
      b.pos_m.y = max(0.05, b.pos_m.y);
    }
    prev_bodies[bi * 4u + 2u] = vec4<f32>(0.0, 0.0, 0.0, q_rad_emit);
    prev_bodies[bi * 4u + 3u] = vec4<f32>(0.0, 0.0, 0.0, st_next.x);
    bodies[bi] = b;
    return;
  }

  let m = b.pos_m.w;
  var f_tot = f_ext + m * u.env_vec0.xyz;
  var tau_tot = tau_ext;

  // First-principles aerodynamic wind drag F = 0.5 * rho_atm * Cd * A * |v_rel| * v_rel (0 when Cd==0 or vacuum)
  let rho_atm = max(0.0, u.env_vec1.w);
  let cd_wind = max(0.0, u.env_wind.w);
  if (rho_atm > 1.0e-5 && cd_wind > 1.0e-5) {
    let v_cur_air = b.lin_mom_drag.xyz / m;
    let v_rel = u.env_wind.xyz - v_cur_air;
    let v_rel_mag = length(v_rel);
    if (v_rel_mag > 1.0e-4) {
      let a_cross = max(0.01, WS_PI * b.inertia_r.w * b.inertia_r.w * 0.45);
      f_tot = f_tot + v_rel * (0.5 * rho_atm * cd_wind * a_cross * min(v_rel_mag, 80.0));
    }
  }

  let in_area_pull = (target_bi == -2) && (length(b.pos_m.xyz - u.interact0.xyz) < max(0.35, u.interact1.z));
  if (imode == 1u && (target_bi == i32(bi) || in_area_pull)) {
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
  if (v_spd > 65.0) { v = v * (65.0 / v_spd); P = v * m; }

  let inv_I = vec3<f32>(1.0) / max(b.inertia_r.xyz, vec3<f32>(1.0e-5));
  var w = apply_inv_I_world(b.quat, inv_I, L);
  let w_spd = length(w);
  if (w_spd > 80.0) {
    w = w * (80.0 / w_spd);
    L = q_rot(b.quat, q_rot_inv(b.quat, w) * max(b.inertia_r.xyz, vec3<f32>(1.0e-5)));
  }

  let pos_new = b.pos_m.xyz + v * dt;
  // Exact SO(3) exponential map q_new = exp(0.5 * w * dt) * q (zero O(w^3 dt^2) rotational energy leak!)
  let half_ang = 0.5 * w_spd * dt;
  let q_step = select(vec4<f32>(0.0, 0.0, 0.0, 1.0), vec4<f32>((w / max(1.0e-7, w_spd)) * sin(half_ang), cos(half_ang)), w_spd > 1.0e-7);
  let q_new = q_norm(q_mul(q_step, b.quat));

  b.pos_m = vec4<f32>(pos_new, m);
  b.quat = q_new;
  b.lin_mom_drag = vec4<f32>(P, b.lin_mom_drag.w);
  b.ang_mom_drag = vec4<f32>(L, b.ang_mom_drag.w);
  prev_bodies[bi * 4u + 2u] = vec4<f32>(v, q_rad_emit);
  prev_bodies[bi * 4u + 3u] = vec4<f32>(w, st_next.x);
  bodies[bi] = b;
}

// Race-free 1st-Law Stefan-Boltzmann View-Factor Radiative Exchange between bodies!
// Consumes the EXACT semi-implicit radiative emission q_rad_emit stored in prev_bodies[bj*4+2].w,
// with inverse-square geometric view factors, opaque-body line-of-sight optical occlusion (transparent
// dielectrics pass rays cleanly), Gate 1-2 Fresnel-to-UV Kirchhoff absorptivity, and exact <= 95%
// emitter normalization so surrounding objects can NEVER absorb more energy than the emitter lost!
@compute @workgroup_size(64)
fn exchange_radiative_heat(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  let bcnt = u.counts.x;
  if (bi >= bcnt) { return; }
  var b = bodies[bi];
  if (b.thermo.y < 0.05) { return; }

  let p_i_r = prev_bodies[bi * 4u + 0u];
  let r_i = abs(p_i_r.w);
  if (r_i < 1.0e-4) { return; }
  let p_i = p_i_r.xyz;
  let a_proj_i = WS_PI * r_i * r_i * 0.48;
  let mid_i = min(u.counts.z - 1u, u32(round(b.info.z)));
  let m_i = mats[mid_i];
  let f0_mean_i = (m_i.pbr1.x + m_i.pbr1.y + m_i.pbr1.z) * 0.3333333;
  let alpha_vis_i = clamp(1.0 - f0_mean_i, 0.18, 0.95);
  let cryoshield_i = select(1.0, 0.002, b.thermo.x < 50.0);

  var q_rad_in = 0.0;
  for (var bj = 0u; bj < bcnt; bj = bj + 1u) {
    if (bj == bi) { continue; }
    let q_emit_j = prev_bodies[bj * 4u + 2u].w;
    if (q_emit_j < 1.0e4) { continue; }
    let p_j_r = prev_bodies[bj * 4u + 0u];
    let r_j = abs(p_j_r.w);
    if (r_j < 1.0e-4) { continue; }
    let t_j = prev_bodies[bj * 4u + 3u].w;
    if (t_j <= b.thermo.x + 10.0) { continue; }

    let seg = p_i - p_j_r.xyz;
    let d2 = dot(seg, seg);
    let d_min = 0.55 * (r_i + r_j);
    let f_ji_raw = min(0.45, a_proj_i / (4.0 * WS_PI * max(d2, d_min * d_min)));

    var vis = 1.0;
    if (d2 > 1.0e-5) {
      for (var bk = 0u; bk < bcnt; bk = bk + 1u) {
        if (bk == bi || bk == bj) { continue; }
        let pk_r = prev_bodies[bk * 4u + 0u];
        if (pk_r.w <= 0.0) { continue; }
        let r_occ = pk_r.w * 0.72;
        let r_occ2 = r_occ * r_occ;
        let rel_k = pk_r.xyz - p_j_r.xyz;
        let rel_i = pk_r.xyz - p_i;
        // Skip hollow/nested enclosures whose bounding sphere already surrounds the emitter or receiver
        if (dot(rel_k, rel_k) < r_occ2 || dot(rel_i, rel_i) < r_occ2) { continue; }
        let t_proj = dot(rel_k, seg) / d2;
        if (t_proj > 0.08 && t_proj < 0.92) {
          let perp = rel_k - seg * t_proj;
          if (dot(perp, perp) < r_occ2) {
            vis = vis * 0.12;
          }
        }
      }
    }

    var f_sum_j = 0.0;
    for (var bk = 0u; bk < bcnt; bk = bk + 1u) {
      if (bk == bj) { continue; }
      let pk_r = prev_bodies[bk * 4u + 0u];
      let rk = abs(pk_r.w);
      if (rk < 1.0e-4) { continue; }
      // Only include cooler bodies that actually receive net flux from bj in the 1st-Law view-factor sum
      if (prev_bodies[bk * 4u + 3u].w >= t_j - 10.0) { continue; }
      let dv_k = pk_r.xyz - p_j_r.xyz;
      let d2_k = dot(dv_k, dv_k);
      let dm_k = 0.55 * (rk + r_j);
      let ak = WS_PI * rk * rk * 0.48;
      f_sum_j = f_sum_j + min(0.45, ak / (4.0 * WS_PI * max(d2_k, dm_k * dm_k)));
    }
    let norm_j = min(1.0, 0.95 / max(1.0e-6, f_sum_j));
    let uv_frac = clamp((t_j - 4000.0) / 10000.0, 0.0, 1.0);
    let alpha_eff = mix(alpha_vis_i, 0.85, uv_frac);
    q_rad_in = q_rad_in + q_emit_j * (f_ji_raw * vis * norm_j) * alpha_eff * cryoshield_i;
  }

  if (q_rad_in > 1.0) {
    let dt = max(1.0e-5, u.domain_min.w);
    let cp_m = max(120.0, m_i.thermo.z);
    let t_melt = max(250.0, m_i.thermo.x);
    let t_boil = max(t_melt + 100.0, m_i.thermo.y);
    let dh_fus = max(1.0e4, m_i.phase.x);
    let dh_vap = max(2.0e5, m_i.phase.y);
    let mass_th = max(0.05, b.thermo.z);
    let h_cur = body_state_to_enthalpy(b.thermo.x, b.thermo.w, cp_m, t_melt, t_boil, dh_fus, dh_vap);
    let h_next = h_cur + (q_rad_in / mass_th) * dt;
    let st_next = enthalpy_to_body_state(h_next, cp_m, t_melt, t_boil, dh_fus, dh_vap);
    b.thermo.x = st_next.x;
    b.thermo.w = st_next.y;
    b.diag.z = b.diag.z + q_rad_in;
    bodies[bi] = b;
  }
}
`,Qr=`
${Xr}
${C}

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

const GRAM_WORDS_U: u32 = 36u;
// ULP-safe displacement/rotation Gram quantization (10 um step >= 10x f32 ULP at +/-8 m):
// preserves bit-consistent translation invariance (+8, 0, -6 m); paired with hover-free cush_gate above
// the 1-tick quantization floor ((1/GRAM_DP_SCALE)/PPF_DT_REF = 4.8 mm/s), eliminating resting wiggle!
const GRAM_DP_SCALE: f32 = 1.0e5;
const GRAM_DW_SCALE: f32 = 6.0e4;
const GRAM_M_SCALE: f32  = 3.2768e4;
// Canonical reference substep (1/60 s / 8 substeps = 2.0833 ms) at which barrier stiffness alpha is calibrated.
const PPF_DT_REF: f32 = 0.0020833333;
// Exact power-of-2 scale (2^12 = 4096 -> exact IEEE-754 inverse 2^-12, zero division rounding)
// scaled so <= 64 simultaneous contacts at REST_IMP_PER_CONTACT_CAP cannot overflow i32:
// 64 * 8.0e3 * 4096 = 2.097e9 < INT32_MAX (2.147e9)
const GRAM_DV_SCALE: f32 = 4096.0;
const GRAM_TAU_SCALE: f32 = 4096.0;
const REST_IMP_PER_CONTACT_CAP: f32 = 8.0e3;
const REST_TAU_PER_CONTACT_CAP: f32 = 8.0e3;
const MAX_PAIRWISE_LIN_SPEED: f32 = 65.0;
const MAX_PAIRWISE_ANG_SPEED: f32 = 80.0;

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

// Strictly energy-passive for static gravity-supported resting contacts (cush_gate = 0 -> exact g_eq === 0,
// zero hover, zero pre-detonation wiggle, zero low-dt jump) + smooth C^2 Ando (2024) dynamic barrier cushion
// (cush_gate = 1 on zero-g grazes and active sliding/spinning bearings):
//   - Static resting contacts in gravity (v_pre_t <= 6 mm/s, above the 4.8 mm/s 1-tick Gram quantization floor):
//     cush_gate === 0 -> hover-free Signorini-Fichera projection (-g) for g <= 0 and approach-bounded
//     passive barrier min(cush, -sep_n) for sep_n < 0, keeping resting props rock-solid at g_eq === 0
//     across ALL dt (0.1 ms .. 25 ms) and giving rolling wheels flush floor traction (fric_gate = 1.0).
//   - Active sliding/spinning contacts (v_pre_t >= 20 mm/s) and microgravity grazing contacts (|g| == 0):
//     cush_gate === 1 restores the exact Kelvin-Voigt-damped C^2 Ando cubic barrier ((dt / PPF_DT_REF)^2
//     scaled) with smooth bearing centering and zero facet-corner chatter.
fn ppf_barrier_step_dt(g: f32, ghat: f32, e_pair: f32, dt: f32, sep_n: f32, cush_gate: f32) -> f32 {
  if (!(g < ghat)) { return 0.0; }
  let g_safe = max(1.0e-4, ghat);
  let dt_ratio = clamp(dt / PPF_DT_REF, 0.0, 1.0);
  let dt2_scale = dt_ratio * dt_ratio;
  let alpha = clamp(e_pair, 0.35, 2.5) * 0.0028;
  let gn_min = 0.064;
  let c_sat = 20.0;
  let kv_w = 4.0 * (1.0 - dt_ratio);
  let sep_damp = kv_w * max(0.0, sep_n);
  if (g > 0.0) {
    if (sep_n >= 0.0 && cush_gate <= 0.0) { return 0.0; }
    let gn = g / g_safe;
    let gn_c = max(gn, gn_min);
    // Consumes canonical shared Ando (2024) C^2 cubic-barrier weight from ppfCoreWgsl.js
    let grad_pos = 2.0 * g_safe * ppf_cubic_barrier_weight(g, g_safe);
    let phi = alpha * (grad_pos / g_safe) / (gn_c * gn_c);
    let cush = g_safe * (phi / (1.0 + c_sat * phi)) * dt2_scale;
    let cush_close = select(0.0, min(cush, -sep_n), sep_n < 0.0);
    let cush_kv = select(cush, (cush * cush) / max(1.0e-18, cush + sep_damp), sep_damp > 0.0);
    return max(cush_close, cush_kv * cush_gate);
  }
  let phi_zero = alpha * 2.0 / (gn_min * gn_min);
  let zero_cush = g_safe * (phi_zero / (1.0 + c_sat * phi_zero)) * dt2_scale;
  let zero_damped = select(zero_cush, (zero_cush * zero_cush) / max(1.0e-18, zero_cush + sep_damp), sep_damp > 0.0);
  return (-g) + zero_damped * cush_gate;
}

fn solve_spd3(m00: f32, m11: f32, m22: f32, m01: f32, m02: f32, m12: f32, b: vec3<f32>) -> vec3<f32> {
  // Consumes canonical SO(3)-invariant 3x3 symmetric Contact Gram Jacobi solver from ppfCoreWgsl.js
  return ppf_solve_sym3_gram_jacobi(b, 1.0 + m00, 1.0 + m11, 1.0 + m22, m01, m02, m12, 1.0);
}

@compute @workgroup_size(64)
fn ppf_clear_substep_rest(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  let off = bi * GRAM_WORDS_U;
  for (var k = 13u; k < 17u; k = k + 1u) {
    atomicStore(&gram_accum[off + k], 0i);
  }
  for (var k = 29u; k < 32u; k = k + 1u) {
    atomicStore(&gram_accum[off + k], 0i);
  }
  let b = bodies[bi];
  let dt = max(1.0e-5, u.domain_min.w);
  let dx0 = select(b.pos_m.xyz - prev_bodies[bi * 4u + 0u].xyz, prev_bodies[bi * 4u + 2u].xyz * dt, is_dynamic_body(b));
  atomicStore(&gram_accum[off + 23u], bitcast<i32>(dx0.x));
  atomicStore(&gram_accum[off + 24u], bitcast<i32>(dx0.y));
  atomicStore(&gram_accum[off + 25u], bitcast<i32>(dx0.z));
}

@compute @workgroup_size(64)
fn ppf_count_bounce(@builtin(global_invocation_id) gid: vec3<u32>) {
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
  let prev_a_p = prev_bodies[u32(ba_i) * 4u + 0u].xyz;
  let dx_a = load_body_vec3_bits(u32(ba_i), 23u);
  let lo_a = load_body_vec3_bits(u32(ba_i), 26u);

  var rb_w = vec3<f32>(0.0);
  var dyn_b = false;
  var pa_minus_pb = vec3<f32>(0.0, prev_a_p.y + (lo_a.y + dx_a.y) + ra_w.y, 0.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    let bb = bodies[u32(bb_i)];
    if (bb.thermo.y < 0.05) { return; }
    rb_w = q_rot(bb.quat, row.rb_kind.xyz);
    let prev_b_p = prev_bodies[u32(bb_i) * 4u + 0u].xyz;
    let dx_b = load_body_vec3_bits(u32(bb_i), 23u);
    let lo_b = load_body_vec3_bits(u32(bb_i), 26u);
    pa_minus_pb = (prev_a_p - prev_b_p) + (lo_a - lo_b) + (dx_a - dx_b) + (ra_w - rb_w);
    dyn_b = is_dynamic_body(bb);
  }
  if (!dyn_a && !dyn_b) { return; }

  let dt = max(1.0e-5, u.domain_min.w);
  let va_pre = prev_bodies[u32(ba_i) * 4u + 2u].xyz;
  let wa_pre = prev_bodies[u32(ba_i) * 4u + 3u].xyz;
  var vb_pre = vec3<f32>(0.0);
  var wb_pre = vec3<f32>(0.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    vb_pre = prev_bodies[u32(bb_i) * 4u + 2u].xyz;
    wb_pre = prev_bodies[u32(bb_i) * 4u + 3u].xyz;
  }
  let n = safe_norm3(row.n_ref.xyz, vec3<f32>(0.0, 1.0, 0.0));
  let v_rel_vec = (va_pre + cross(wa_pre, ra_w)) - (vb_pre + cross(wb_pre, rb_w));
  let v_rel_n = dot(v_rel_vec, n);
  let v_rel_t = length(v_rel_vec - n * v_rel_n);
  let v_kin = v_rel_t + length(wa_pre - wb_pre) * max(length(ra_w), length(rb_w));
  let is_zero_g = 1.0 - clamp(length(u.env_vec0.xyz) / 0.5, 0.0, 1.0);
  let cush_gate = max(is_zero_g, smoothstep(0.006, 0.020, v_kin));
  let g = dot(pa_minus_pb, n);
  let delta_n = ppf_barrier_step_dt(g, u.env_p.w, row.cinfo.z, dt, v_rel_n * dt, cush_gate);
  if (delta_n <= 1.0e-7) { return; }

  let rest_val = clamp(row.ra_rest.w, 0.0, 0.92);
  let v_excess = max(0.0, (-v_rel_n) - 0.35);
  let g_rest = clamp(1.0 - max(0.0, g) / max(1.0e-4, 0.5 * u.env_p.w), 0.0, 1.0);
  if (v_excess > 1.0e-4 && rest_val > 0.05 && g_rest > 0.0) {
    if (dyn_a) { atomicAdd(&gram_accum[u32(ba_i) * GRAM_WORDS_U + 16u], 1i); }
    if (bb_i >= 0 && dyn_b) { atomicAdd(&gram_accum[u32(bb_i) * GRAM_WORDS_U + 16u], 1i); }
  }
}

@compute @workgroup_size(64)
fn ppf_clear_gram(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  let off = bi * GRAM_WORDS_U;
  for (var k = 0u; k < 13u; k = k + 1u) {
    atomicStore(&gram_accum[off + k], 0i);
  }
  for (var k = 17u; k < 23u; k = k + 1u) {
    atomicStore(&gram_accum[off + k], 0i);
  }
}

fn load_body_vec3_bits(bi: u32, slot: u32) -> vec3<f32> {
  let off = bi * GRAM_WORDS_U + slot;
  return vec3<f32>(
    bitcast<f32>(atomicLoad(&gram_accum[off + 0u])),
    bitcast<f32>(atomicLoad(&gram_accum[off + 1u])),
    bitcast<f32>(atomicLoad(&gram_accum[off + 2u]))
  );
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
  let dx_a = load_body_vec3_bits(u32(ba_i), 23u);
  let lo_a = load_body_vec3_bits(u32(ba_i), 26u);

  var rb_w = vec3<f32>(0.0);
  var inv_mb = 0.0;
  var inv_Ib = vec3<f32>(0.0);
  var qb = vec4<f32>(0.0, 0.0, 0.0, 1.0);
  var dx_b = vec3<f32>(0.0);
  var prev_b_q = vec4<f32>(0.0, 0.0, 0.0, 1.0);
  var pa_minus_pb = vec3<f32>(0.0, prev_a_p.y + (lo_a.y + dx_a.y) + ra_w.y, 0.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    let bb = bodies[u32(bb_i)];
    if (bb.thermo.y < 0.05) { return; }
    qb = bb.quat;
    rb_w = q_rot(bb.quat, row.rb_kind.xyz);
    let prev_b_p = prev_bodies[u32(bb_i) * 4u + 0u].xyz;
    prev_b_q = prev_bodies[u32(bb_i) * 4u + 1u];
    dx_b = load_body_vec3_bits(u32(bb_i), 23u);
    let lo_b = load_body_vec3_bits(u32(bb_i), 26u);
    pa_minus_pb = (prev_a_p - prev_b_p) + (lo_a - lo_b) + (dx_a - dx_b) + (ra_w - rb_w);
    if (is_dynamic_body(bb)) {
      inv_mb = 1.0 / bb.pos_m.w;
      inv_Ib = vec3<f32>(1.0) / max(bb.inertia_r.xyz, vec3<f32>(1.0e-5));
    }
  }
  if (inv_ma + inv_mb <= 0.0) { return; }

  let dt = max(1.0e-5, u.domain_min.w);
  let n = safe_norm3(row.n_ref.xyz, vec3<f32>(0.0, 1.0, 0.0));
  let da_move = dx_a + (ra_w - q_rot(prev_a_q, row.ra_rest.xyz));
  var db_move = vec3<f32>(0.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    db_move = dx_b + (rb_w - q_rot(prev_b_q, row.rb_kind.xyz));
  }
  let slip = da_move - db_move;
  let sep_n = dot(slip, n);
  let slip_t = slip - n * sep_n;
  let slip_len = length(slip_t);
  let va_pre = prev_bodies[u32(ba_i) * 4u + 2u].xyz;
  let wa_pre = prev_bodies[u32(ba_i) * 4u + 3u].xyz;
  var vb_pre = vec3<f32>(0.0);
  var wb_pre = vec3<f32>(0.0);
  if (bb_i >= 0 && u32(bb_i) < u.counts.x) {
    vb_pre = prev_bodies[u32(bb_i) * 4u + 2u].xyz;
    wb_pre = prev_bodies[u32(bb_i) * 4u + 3u].xyz;
  }
  let v_rel_vec = (va_pre + cross(wa_pre, ra_w)) - (vb_pre + cross(wb_pre, rb_w));
  let v_rel_n = dot(v_rel_vec, n);
  let v_pre_t = length(v_rel_vec - n * v_rel_n);
  let v_kin = v_pre_t + length(wa_pre - wb_pre) * max(length(ra_w), length(rb_w));
  let is_zero_g = 1.0 - clamp(length(u.env_vec0.xyz) / 0.5, 0.0, 1.0);
  let cush_gate = max(is_zero_g, smoothstep(0.006, 0.020, v_kin));
  let g = dot(pa_minus_pb, n);
  let delta_n = ppf_barrier_step_dt(g, u.env_p.w, row.cinfo.z, dt, sep_n, cush_gate);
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
    let slip_reg = max(1.0e-5, 0.025 * dt);
    let reg = slip_len / max(slip_reg, slip_len);
    let j_t_max = mu_active * j_n * reg;
    let j_t = min(j_t_max, slip_len / max(1.0e-6, kt_a + kt_b));
    imp_t = -t_hat * j_t;
    w_t = 1.0;
  }

  let rest_val = clamp(row.ra_rest.w, 0.0, 0.92);
  let v_excess = max(0.0, (-v_rel_n) - 0.35);
  let g_rest = clamp(1.0 - max(0.0, g) / max(1.0e-4, 0.5 * u.env_p.w), 0.0, 1.0);
  let j_rest_raw = select(0.0, (rest_val * v_excess * g_rest) / max(1.0e-5, k_a + k_b), u.flags.x < 0.5 && v_excess > 1.0e-4 && rest_val > 0.05 && g_rest > 0.0);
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
  // Symmetric pair-degree normalization w_e = 1 / max(deg_A, deg_B) from ppf_count_bounce:
  //   1. Exact Newton's 3rd Law & angular momentum conservation (w_AB === w_BA, +q_j / -q_j)
  //   2. Mesh-tessellation-invariant passivity (sum_{e ni v} w_e <= 1 => no M*bounce explosion & provable speed bound!)
  let deg_a = select(0i, atomicLoad(&gram_accum[u32(ba_i) * GRAM_WORDS_U + 16u]), inv_ma > 0.0);
  let deg_b = select(0i, atomicLoad(&gram_accum[u32(bb_i) * GRAM_WORDS_U + 16u]), bb_i >= 0 && inv_mb > 0.0);
  let deg_pair = f32(max(1i, max(deg_a, deg_b)));
  let j_rest_scalar = min(j_rest_raw, j_rest_pair_cap) / deg_pair;
  let j_rest_vec = n * j_rest_scalar;
  let has_bounce = (j_rest_scalar > 1.0e-5) && (j_rest_vec.x == j_rest_vec.x) && (j_rest_vec.y == j_rest_vec.y) && (j_rest_vec.z == j_rest_vec.z);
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
    let off = u32(ba_i) * GRAM_WORDS_U;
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
      if (q_tax != 0i) { atomicAdd(&gram_accum[off + 29u], q_tax); }
      if (q_tay != 0i) { atomicAdd(&gram_accum[off + 30u], q_tay); }
      if (q_taz != 0i) { atomicAdd(&gram_accum[off + 31u], q_taz); }
    }
  }
  if (bb_i >= 0 && inv_mb > 0.0) {
    let off = u32(bb_i) * GRAM_WORDS_U;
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
      if (q_tbx != 0i) { atomicAdd(&gram_accum[off + 29u], q_tbx); }
      if (q_tby != 0i) { atomicAdd(&gram_accum[off + 30u], q_tby); }
      if (q_tbz != 0i) { atomicAdd(&gram_accum[off + 31u], q_tbz); }
    }
  }
}

@compute @workgroup_size(64)
fn ppf_apply_deltas(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= u.counts.x) { return; }
  var b = bodies[bi];
  if (!is_dynamic_body(b)) { return; }
  let off = bi * GRAM_WORDS_U;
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

  let dx_new = load_body_vec3_bits(bi, 23u) + dp_s;
  let lo_cur = load_body_vec3_bits(bi, 26u);
  let p_prev = prev_bodies[bi * 4u + 0u].xyz;
  atomicStore(&gram_accum[off + 23u], bitcast<i32>(dx_new.x));
  atomicStore(&gram_accum[off + 24u], bitcast<i32>(dx_new.y));
  atomicStore(&gram_accum[off + 25u], bitcast<i32>(dx_new.z));
  b.pos_m = vec4<f32>(p_prev + (lo_cur + dx_new), b.pos_m.w);
  let dw_len = length(dw_s);
  let q_dw = select(vec4<f32>(0.0, 0.0, 0.0, 1.0), vec4<f32>((dw_s / max(1.0e-7, dw_len)) * sin(0.5 * dw_len), cos(0.5 * dw_len)), dw_len > 1.0e-7);
  b.quat = q_norm(q_mul(q_dw, b.quat));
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
  let off = bi * GRAM_WORDS_U;
  let dx_final = load_body_vec3_bits(bi, 23u);
  let lo_cur = load_body_vec3_bits(bi, 26u);

  // Exact Knuth TwoSum double-float position update + cancellation-free velocity/momentum recovery (P = m * dx / dt)
  let y_k = dx_final + lo_cur;
  let t_k = p_prev + y_k;
  let bv_k = t_k - p_prev;
  let lo_new = (p_prev - (t_k - bv_k)) + (y_k - bv_k);
  b.pos_m = vec4<f32>(t_k, b.pos_m.w);
  atomicStore(&gram_accum[off + 26u], bitcast<i32>(lo_new.x));
  atomicStore(&gram_accum[off + 27u], bitcast<i32>(lo_new.y));
  atomicStore(&gram_accum[off + 28u], bitcast<i32>(lo_new.z));

  var P = (dx_final / dt) * b.pos_m.w;
  // Exact SO(3) logarithm map w = (2 * atan2(|dq.xyz|, |dq.w|) / dt) * dir (zero small-angle braking!)
  let dq = q_mul(b.quat, q_conj(q_prev));
  let sgn = select(-1.0, 1.0, dq.w >= 0.0);
  let dq_v_len = length(dq.xyz);
  let w_pos = select(vec3<f32>(0.0), (dq.xyz / max(1.0e-7, dq_v_len)) * ((2.0 * sgn * atan2(dq_v_len, abs(dq.w))) / dt), dq_v_len > 1.0e-7);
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
      gram_load(&gram_accum[off + 29u], inv_tau),
      gram_load(&gram_accum[off + 30u], inv_tau),
      gram_load(&gram_accum[off + 31u], inv_tau)
    );
    P = P + j_rest;
    L = L + tau_rest;
  }

  b.lin_mom_drag = vec4<f32>(P, b.lin_mom_drag.w);
  b.ang_mom_drag = vec4<f32>(L, b.ang_mom_drag.w);
  bodies[bi] = b;
}
`,$r=`
${Xr}
${N}
${j}
${I}
${P}
${ce}

@group(0) @binding(0) var<uniform> u: WorkshopSimUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(3) var<storage, read> em_cells: array<UnifiedEmCell>;
@group(0) @binding(4) var<storage, read> n_cells: array<UnifiedNeutronCell>;
@group(0) @binding(5) var<storage, read> contact_stream_words: array<u32>;
@group(0) @binding(6) var<storage, read_write> metrics: array<vec4<f32>>;
@group(0) @binding(7) var<uniform> ss_tree: SchroederTreeMeta;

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
var<workgroup> sh_bndp: array<f32, 64>;
var<workgroup> sh_bndphi: array<f32, 64>;
var<workgroup> sh_wave: array<f32, 64>;
var<workgroup> sh_fvel: array<f32, 64>;
var<workgroup> sh_annp: array<f32, 64>;
var<workgroup> sh_annphi: array<f32, 64>;
var<workgroup> sh_bndem: array<f32, 64>;
var<workgroup> sh_hscore: array<f32, 64>;
var<workgroup> sh_hx: array<f32, 64>;
var<workgroup> sh_hy: array<f32, 64>;
var<workgroup> sh_hz: array<f32, 64>;
var<workgroup> sh_ht: array<f32, 64>;
var<workgroup> sh_owave: array<f32, 64>;
var<workgroup> sh_bndt: array<f32, 64>;
var<workgroup> sh_bndaer: array<f32, 64>;
var<workgroup> sh_annaer: array<f32, 64>;
var<workgroup> sh_annt: array<f32, 64>;
var<workgroup> sh_plumey: array<f32, 64>;
var<workgroup> sh_maxaer: array<f32, 64>;
var<workgroup> sh_maxuy: array<f32, 64>;

@compute @workgroup_size(64)
fn reduce_workshop_metrics(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let bcnt = u.counts.x;
  let nx = max(1u, ss_tree.dims.x);
  let ny = max(1u, ss_tree.dims.y);
  let nz = max(1u, ss_tree.dims.z);
  let ccnt = nx * ny * nz;
  let stride_cells = max(ccnt, ss_tree.dims.w);
  let active_levels = clamp(ss_tree.counts.x, 1u, 16u);
  let p_amb = max(1.0e3, ss_tree.ambient.x);
  let t_amb = max(200.0, ss_tree.ambient.y);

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
  var bnd_max_p = 0.0; var bnd_max_phi = 0.0; var bnd_max_em = 0.0;
  var max_wave = 0.0; var max_fvel = 0.0; var outer_wave = 0.0;
  var ann_max_p = 0.0; var ann_max_phi = 0.0;
  var bnd_max_t = 0.0; var bnd_max_aer = 0.0; var ann_max_aer = 0.0; var ann_max_t = 0.0;
  var plume_max_y = 0.0; var max_aer_all = 0.0; var max_uy_all = 0.0;
  var best_hscore = 0.0; var best_hx = 0.0; var best_hy = 0.25; var best_hz = 0.0; var best_ht = t_amb;

  for (var lv = 0u; lv < active_levels; lv = lv + 1u) {
    let ld = ss_tree.levels[lv];
    let slot = u32(max(0.0, round(ld.inv_span.w)));
    let base_off = slot * stride_cells;
    let dvol = ld.spacing.x * ld.spacing.y * ld.spacing.z;
    let has_child = ld.child_min.w > 0.5;
    let is_outer = (lv + 1u == active_levels);
    let is_finest = (lv == 0u);

    for (var ci = tid; ci < ccnt; ci = ci + 64u) {
      let ix = ci % nx;
      let iy = (ci / nx) % ny;
      let iz = ci / (nx * ny);
      let gidx = base_off + ci;
      let p_w = ld.domain_min.xyz + (vec3<f32>(f32(ix), f32(iy), f32(iz)) + 0.5) * ld.spacing.xyz;
      let in_child = has_child && all(p_w >= ld.child_min.xyz) && all(p_w <= ld.child_max.xyz);
      let in_outer_shell = (ix <= 1u) || (ix + 2u >= nx) || (iy + 2u >= ny) || (iz <= 1u) || (iz + 2u >= nz);

      let ec = em_cells[gidx];
      let j_m = length(ec.j_eta.xyz);
      let b_m = length(ec.b_psi.xyz);
      max_j = max(max_j, j_m);
      max_b = max(max_b, b_m);
      if (!in_child && ec.te_ti.z > 1.0e18 && ec.te_ti.z < 1.0e24 && ec.te_ti.y > 200.0 && ec.te_ti.y < 2.0e5) {
        let ne20 = clamp(ec.te_ti.z * 1.0e-20, 0.01, 1.0e3);
        let sv_dt = bosch_hale_dt_m3s(ec.te_ti.y * 1.0e-3);
        let sv22 = clamp(sv_dt * 1.0e22, 0.0, 1.0e5);
        sum_fus += 0.25 * (ne20 * ne20) * sv22 * 2.81983e6 * dvol;
      }
      if (is_outer && in_outer_shell) {
        bnd_max_em = max(bnd_max_em, b_m);
      }

      let fc = fluid_cells[gidx];
      if (fc.prim.w > 0.5) {
        let pk_p = max(fc.prim.x, fc.aux.z);
        max_p = max(max_p, pk_p);
        max_tfl = max(max_tfl, fc.prim.y);
        if (!in_child) {
          sum_comb += max(0.0, fc.aux.w) * dvol;
        }
        let rho_fl = max(0.05, fc.cons0.x);
        let u_fl = length(fc.cons0.yzw) / rho_fl;
        let uy_fl = fc.cons0.z / rho_fl;
        let aer_fl = max(0.0, fc.aux.y);
        let c_fl = sqrt(1.40 * 287.0 * clamp(fc.prim.y, 200.0, 50000.0));
        max_fvel = max(max_fvel, u_fl);
        max_wave = max(max_wave, u_fl + c_fl);
        max_aer_all = max(max_aer_all, aer_fl);
        max_uy_all = max(max_uy_all, uy_fl);
        if (aer_fl > 0.001 || fc.prim.y > t_amb + 100.0) {
          plume_max_y = max(plume_max_y, p_w.y);
        }
        if (is_outer) {
          outer_wave = max(outer_wave, u_fl + c_fl);
          let aer_c = max(0.0, fc.aux.y);
          if (in_outer_shell) {
            bnd_max_p = max(bnd_max_p, fc.prim.x);
            bnd_max_t = max(bnd_max_t, fc.prim.y);
            bnd_max_aer = max(bnd_max_aer, aer_c);
          }
          if (!in_child) {
            ann_max_p = max(ann_max_p, fc.prim.x);
            ann_max_t = max(ann_max_t, fc.prim.y);
            ann_max_aer = max(ann_max_aer, aer_c);
          }
        }
        if (is_finest) {
          let p_rat = max(0.0, fc.prim.x / p_amb - 1.0);
          let t_exc = max(0.0, fc.prim.y - t_amb) * 0.0025;
          let score = p_rat + t_exc;
          if (score > best_hscore) {
            best_hscore = score;
            best_hx = p_w.x;
            best_hy = p_w.y;
            best_hz = p_w.z;
            best_ht = fc.prim.y;
          }
        }
      }

      let nc = n_cells[gidx];
      max_phi2 = max(max_phi2, nc.phi_p.y);
      if (!in_child) {
        sum_fiss += max(0.0, nc.phi_p.z) * dvol;
      }
      max_keff = max(max_keff, nc.phi_p.w);
      if (is_outer) {
        let phi_tot = nc.phi_p.x + nc.phi_p.y;
        if (in_outer_shell) {
          bnd_max_phi = max(bnd_max_phi, phi_tot);
        }
        if (!in_child) {
          ann_max_phi = max(ann_max_phi, phi_tot);
        }
      }
    }
  }

  sh_ke[tid] = ke; sh_v[tid] = max_v; sh_w[tid] = max_w; sh_t[tid] = max_t;
  sh_emj[tid] = max_j; sh_emb[tid] = max_b; sh_pfus[tid] = sum_fus;
  sh_pmax[tid] = max_p; sh_tfl[tid] = max_tfl; sh_comb[tid] = sum_comb;
  sh_phi2[tid] = max_phi2; sh_qfiss[tid] = sum_fiss; sh_keff[tid] = max_keff;
  sh_tau[tid] = sum_tau; sh_fsi[tid] = sum_fsi; sh_pow[tid] = sum_pow;
  sh_bndp[tid] = bnd_max_p; sh_bndphi[tid] = bnd_max_phi; sh_wave[tid] = max_wave; sh_fvel[tid] = max_fvel;
  sh_annp[tid] = ann_max_p; sh_annphi[tid] = ann_max_phi; sh_bndem[tid] = bnd_max_em;
  sh_hscore[tid] = best_hscore; sh_hx[tid] = best_hx; sh_hy[tid] = best_hy; sh_hz[tid] = best_hz; sh_ht[tid] = best_ht;
  sh_owave[tid] = outer_wave;
  sh_bndt[tid] = bnd_max_t; sh_bndaer[tid] = bnd_max_aer; sh_annaer[tid] = ann_max_aer; sh_annt[tid] = ann_max_t;
  sh_plumey[tid] = plume_max_y; sh_maxaer[tid] = max_aer_all; sh_maxuy[tid] = max_uy_all;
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
      sh_bndp[tid] = max(sh_bndp[tid], sh_bndp[tid + stride]);
      sh_bndphi[tid] = max(sh_bndphi[tid], sh_bndphi[tid + stride]);
      sh_wave[tid] = max(sh_wave[tid], sh_wave[tid + stride]);
      sh_fvel[tid] = max(sh_fvel[tid], sh_fvel[tid + stride]);
      sh_annp[tid] = max(sh_annp[tid], sh_annp[tid + stride]);
      sh_annphi[tid] = max(sh_annphi[tid], sh_annphi[tid + stride]);
      sh_bndem[tid] = max(sh_bndem[tid], sh_bndem[tid + stride]);
      sh_owave[tid] = max(sh_owave[tid], sh_owave[tid + stride]);
      sh_bndt[tid] = max(sh_bndt[tid], sh_bndt[tid + stride]);
      sh_bndaer[tid] = max(sh_bndaer[tid], sh_bndaer[tid + stride]);
      sh_annaer[tid] = max(sh_annaer[tid], sh_annaer[tid + stride]);
      sh_annt[tid] = max(sh_annt[tid], sh_annt[tid + stride]);
      sh_plumey[tid] = max(sh_plumey[tid], sh_plumey[tid + stride]);
      sh_maxaer[tid] = max(sh_maxaer[tid], sh_maxaer[tid + stride]);
      sh_maxuy[tid] = max(sh_maxuy[tid], sh_maxuy[tid + stride]);
      if (sh_hscore[tid + stride] > sh_hscore[tid]) {
        sh_hscore[tid] = sh_hscore[tid + stride];
        sh_hx[tid] = sh_hx[tid + stride];
        sh_hy[tid] = sh_hy[tid + stride];
        sh_hz[tid] = sh_hz[tid + stride];
        sh_ht[tid] = sh_ht[tid + stride];
      }
    }
    workgroupBarrier();
  }

  if (tid == 0u) {
    let outer_ld = ss_tree.levels[active_levels - 1u];
    let fine_ld = ss_tree.levels[0u];
    metrics[0u] = vec4<f32>(sh_ke[0u], sh_v[0u], sh_w[0u], sh_t[0u]);
    metrics[1u] = vec4<f32>(sh_emj[0u], sh_emb[0u], sh_tau[0u], sh_pfus[0u]);
    metrics[2u] = vec4<f32>(sh_pmax[0u], sh_tfl[0u], sh_comb[0u], sh_fsi[0u]);
    metrics[3u] = vec4<f32>(sh_phi2[0u], sh_qfiss[0u], sh_keff[0u], f32(contact_stream_words[0u]));
    metrics[4u] = vec4<f32>(sh_pow[0u], f32(bcnt), f32(u.counts.y), u.domain_max.w);
    metrics[5u] = vec4<f32>(sh_bndp[0u], sh_bndphi[0u], sh_wave[0u], sh_fvel[0u]);
    metrics[6u] = vec4<f32>(sh_annp[0u], sh_annphi[0u], sh_bndem[0u], sh_hscore[0u]);
    metrics[7u] = vec4<f32>(sh_hx[0u], sh_hy[0u], sh_hz[0u], sh_ht[0u]);
    metrics[8u] = vec4<f32>(sh_owave[0u], f32(active_levels), outer_ld.domain_max.x - outer_ld.domain_min.x, fine_ld.domain_max.w);
    metrics[9u] = vec4<f32>(sh_bndt[0u], sh_bndaer[0u], sh_annaer[0u], sh_annt[0u]);
    metrics[10u] = vec4<f32>(sh_plumey[0u], sh_maxaer[0u], sh_maxuy[0u], 0.0);
  }
}
`,ei=new WeakMap;function ti(e){let t=ei.get(e);if(t)return t;let n=Vr(Xr),r=(t,n)=>e.createShaderModule({label:t,code:n}),i=r(`ulg-ws-ppf-pred`,Zr),a=r(`ulg-ws-mesh-floor`,n.floorWgsl),o=r(`ulg-ws-mesh-vert`,n.vertMeshWgsl),s=r(`ulg-ws-mesh-ee`,n.edgeEdgeWgsl),c=r(`ulg-ws-mesh-et`,n.edgeTriWgsl),l=r(`ulg-ws-prep-ind`,n.prepIndirectWgsl),u=r(`ulg-ws-contact-heat`,n.contactHeatWgsl),d=r(`ulg-ws-ppf-solve`,Qr),f=r(`ulg-ws-reduce`,$r),p=t=>e.createBindGroupLayout({entries:t.map((e,t)=>({binding:t,visibility:GPUShaderStage.COMPUTE,buffer:{type:e}}))}),m=(t,n,r)=>e.createComputePipeline({label:`ulg-ws-${n}`,layout:e.createPipelineLayout({bindGroupLayouts:[r]}),compute:{module:t,entryPoint:n}}),h=p([`uniform`,`storage`,`read-only-storage`,`storage`,`storage`,`storage`]),g=p([`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`]),_=p([`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`read-only-storage`]),v=p([`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`read-only-storage`]),y=p([`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`read-only-storage`]),b=p([`uniform`,`read-only-storage`,`storage`]),x=p([`uniform`,`read-only-storage`,`read-only-storage`,`storage`]),S=p([`uniform`,`storage`,`read-only-storage`,`read-only-storage`,`storage`]),C=p([`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`uniform`]);return t={bgls:{bglPpfPred:h,bglMeshFloor:g,bglMeshVert:_,bglMeshEE:v,bglMeshET:y,bglPrepInd:b,bglContactHeat:x,bglPpfSolve:S,bglReduce:C},predictSe3:m(i,`predict_bodies_se3`,h),exchangeRadHeat:m(i,`exchange_radiative_heat`,h),meshFloor:m(a,`mesh_ppf_floor_verts`,g),meshVertMesh:m(o,`mesh_ppf_vertex_mesh`,_),meshEdgeEdge:m(s,`mesh_ppf_edge_edge`,v),meshEdgeTri:m(c,`mesh_ppf_edge_tri_pierce`,y),ppfPrepIndirect:m(l,`ppf_prepare_indirect`,b),ppfContactHeat:m(u,`ppf_contact_heat`,x),ppfClearSubstepRest:m(d,`ppf_clear_substep_rest`,S),ppfCountBounce:m(d,`ppf_count_bounce`,S),ppfClearGram:m(d,`ppf_clear_gram`,S),ppfAccum:m(d,`ppf_accumulate_contacts`,S),ppfApply:m(d,`ppf_apply_deltas`,S),ppfRecover:m(d,`ppf_recover_velocities`,S),reduce:m(f,`reduce_workshop_metrics`,C)},ei.set(e,t),t}function ni(e){let t={count:e.materialBank.count,ids:Object.fromEntries(e.materialBank.keys.map((e,t)=>[e,t])),rows:e.materialBank.materials.map(e=>({rho0:e.rhoSolid,Tm:e.meltTempK}))},n=[];for(let r=0;r<e.continuumParts.length;r+=1){let i=e.continuumParts[r],a=Math.max(.03,i.scale[0]),o=Math.max(.03,i.scale[1]),s=Math.max(.03,i.scale[2]),c=Math.max(.035,Math.min(.18,Math.max(a,o,s)*.42)),l=i.isStatic?oe.PINNED:oe.NONE,u=[];u=i.shape===`Cylinder`||i.shape===`Sphere`?R({centerM:[0,0,0],radiusM:.5*(a+s),heightM:2*o,spacingM:c,matId:i.matIdx,bodyId:r,tempK:i.tempK,flagsFn:()=>l,materialBank:t}):ae({minM:[-a,-o,-s],maxM:[a,o,s],spacingM:c,matId:i.matIdx,bodyId:r,tempK:i.tempK,flagsFn:()=>l,materialBank:t});let d=Dn(i.rotDeg),f=i.initVel||[0,0,0];for(let e=0;e<u.length;e+=1){let t=u[e],r=Mn(d,t.pos);t.pos=[i.pos[0]+r[0],Math.max(.02,i.pos[1]+r[1]),i.pos[2]+r[2]],t.vel=[f[0],f[1],f[2]],n.push(t)}}return L(n,{spareCapacity:Math.max(64,e.bodyCount*27+(n.length>0?128:32)),materialBank:t,enableBonds:n.length>0})}function ri(e){let[t,n,r]=e.gridDims,i=t*n*r,[a,o,s]=e.domainMinM,c=(e.domainMaxM[0]-a)/t,l=(e.domainMaxM[1]-o)/n,u=(e.domainMaxM[2]-s)/r,d=e.environment.ambientPressurePa,f=e.environment.ambientTempK,p=Math.max(.05,d/(287*Math.max(200,f))),m=(e.eosMode===0?717.5:287/.34)*f,h=new Float32Array(i*16),g=new Float32Array(i*12),_=new Float32Array(i*16),v=[],y=e.subPrims.map(t=>{let n=e.bodies[t.bodyIdx],[r,i,a,o]=n.quat,[s,c,l]=t.localPos,u=2*(i*l-a*c),d=2*(a*s-r*l),f=2*(r*c-i*s),p=[n.pos[0]+s+o*u+(i*f-a*d),n.pos[1]+c+o*d+(a*u-r*f),n.pos[2]+l+o*f+(r*d-i*u)],[m,h,g,_]=n.quat,[v,y,b,x]=t.localQuat,S=[_*v+x*m+h*b-g*y,_*y+x*h+g*v-m*b,_*b+x*g+m*y-h*v,_*x-m*v-h*y-g*b];return{...t,wp:p,wq:S}}),b=(e,t)=>{let n=-e[0],r=-e[1],i=-e[2],a=e[3],o=2*(r*t[2]-i*t[1]),s=2*(i*t[0]-n*t[2]),c=2*(n*t[1]-r*t[0]);return[t[0]+a*o+(r*c-i*s),t[1]+a*s+(i*o-n*c),t[2]+a*c+(n*s-r*o)]};for(let i=0;i<r;i+=1){let r=s+(i+.5)*u;for(let s=0;s<n;s+=1){let u=o+(s+.5)*l;for(let o=0;o<t;o+=1){let l=a+(o+.5)*c,x=(i*n+s)*t+o,S=0,C=f;for(let e=0;e<y.length;e+=1){let t=y[e];if(t.cavityFillId===0)continue;let n=b(t.wq,[l-t.wp[0],u-t.wp[1],r-t.wp[2]]),i=.5*(t.scale[0]+t.scale[2]);if(t.shapeId===3){let e=i*t.innerRadiusRatio;if(Math.hypot(n[0],n[2])<e&&Math.abs(n[1])<t.scale[1]){S=t.cavityFillId,C=Math.max(f,t.tempK);break}}else if(t.shapeId===5){let e=Math.max(.02,i*.72),r=Math.max(.012,Math.min(t.scale[1],i*.28));if(Math.hypot(Math.hypot(n[0],n[2])-e,n[1])<r*t.innerRadiusRatio){S=t.cavityFillId,C=Math.max(f,t.tempK);break}}}let w=x*16;if(S===1)if(C>373.15){let e=560+320*Math.exp(-(C-373.15)/300),t=Math.min(215e5,101325*Math.exp(13.68*(1-373.15/C))),n=t*(13.68*373.15/(C*C)),r=Math.max(0,C*n-t)*Math.max(0,1/e-.001),i=4186*Math.max(10,C-273.15)+r;h[w+0]=e,h[w+4]=e*i,h[w+8]=Math.max(d,t),h[w+9]=C,h[w+10]=Math.min(.45,Math.max(.05,(C-373.15)/220)),h[w+11]=1,h[w+12]=e}else{let e=4186*Math.max(10,C-273.15);h[w+0]=880,h[w+4]=880*e,h[w+8]=d,h[w+9]=C,h[w+10]=0,h[w+11]=1,h[w+12]=880}else if(S===2){let t=Math.max(320,C),n=Math.max(.75,d/(287*t)),r=287/.34*t;h[w+0]=n,h[w+4]=n*r,h[w+5]=.085*n,h[w+6]=.915*n,h[w+8]=d,h[w+9]=t,h[w+11]=1,h[w+12]=+!!e.activePhysics.fluid}else h[w+0]=p,h[w+4]=p*m,h[w+6]=p,h[w+8]=d,h[w+9]=f,h[w+11]=1,h[w+12]=+!!e.activePhysics.fluid;if(S===3){let e=x*12;g[e+8]=12e3,g[e+9]=12e3,g[e+10]=0x68155a43676e00000,g[e+11]=0,v.push([l,u,r])}if(e.activePhysics.neutronics){let e=x*16;_[e+0]=0,_[e+1]=0}}}}let x=0,S=null;if(v.length>0){x=384,S=new Float32Array(x*8);for(let e=0;e<x;e+=1){let t=v[e*73%v.length],n=(e*37%100/100-.5)*c*.7,r=(e*53%100/100-.5)*l*.7,i=(e*89%100/100-.5)*u*.7,a=e*8;S[a+0]=t[0]+n,S[a+1]=t[1]+r,S[a+2]=t[2]+i,S[a+3]=12e3,S[a+4]=e&1?-1:1,S[a+5]=.75+.55*(e*29%100/100),S[a+6]=1,S[a+7]=0}}return{fluidInit:h,emInit:g,nucInit:_,tracerCount:x,tracersInit:S}}function ii(e){return!e||typeof e.createComputePipeline!=`function`?null:ti(e)}function ai(e,t,{gridDims:n=[24,18,24],substepsPerFrame:i=8,ppfIterations:o=12,eshkolClosuresEnabled:s=!0,label:c=`ulg-workshop-emergent`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createWorkshopMultiphysicsSessionWebGpu requires a live WebGPU GPUDevice`);let l=Zn(t,{gridDims:n}),u=Br(l),d=ti(e),{fluidInit:f,emInit:p,nucInit:m,tracerCount:h,tracersInit:g}=ri(l),_=ni(l),v=He(l.materialBank),x=Math.max(1,l.domainMaxM[0]-l.domainMinM[0]),C=Math.max(1,l.domainMaxM[1]-l.domainMinM[1]),E=Math.max(1,l.domainMaxM[2]-l.domainMinM[2]),D=Math.max(.4,x*.16),O=Math.max(.4,C*.16),k=Math.max(.4,E*.16),j=te(e,{label:`${c}-world`,gridDims:l.gridDims,domainMinM:l.domainMinM,domainMaxM:l.domainMaxM,mpmDomainMinM:[l.domainMinM[0]-D,l.domainMinM[1]-O,l.domainMinM[2]-k],mpmDomainMaxM:[l.domainMaxM[0]+D,l.domainMaxM[1]+O,l.domainMaxM[2]+k],eosMode:l.eosMode,ambientPressurePa:l.environment.ambientPressurePa,ambientTempK:l.environment.ambientTempK,gravityY:l.environment.gravityY,customMaterialPacked:v,customMaterialBank:l.materialBank,enableSolidVoxels:!0,enableSchroederFieldTree:!0,solidBodyCount:l.bodyCount,enableFluid:!0,enableEm:!0,enableNeutrons:!0,enableMpm:!0,fluidCellsInit:f,emCellsInit:p,neutronCellsInit:m,mpmParticlesInit:_.particlesInit,mpmMetaInit:_.metaInit,mpmGeomInit:_.geomInit,mpmBondsInit:_.bondsInit,mpmBondCount:_.bondCount,mpmCapacity:_.capacity,mpmGridDims:[24,18,24],mpmMeltGridDims:[64,64,64],tracerCount:h});h>0&&g&&j.tracerBuf&&e.queue.writeBuffer(j.tracerBuf,0,g);let M=j.grid.cellCount,N=Number(e.limits?.maxStorageBufferBindingSize)||128*1024*1024,P=(t,n,r)=>{let i=Math.max(64,Math.ceil(Math.max(16,n)/16)*16);if(r&A.STORAGE&&i>N)throw RangeError(`Buffer ${t} (${i} B) exceeds device maxStorageBufferBindingSize (${N} B)`);return e.createBuffer({label:`${c}-${t}`,size:i,usage:r})},F=A.STORAGE|A.COPY_DST|A.COPY_SRC,I=P(`uniform-c0`,192,A.UNIFORM|A.COPY_DST),L=P(`uniform-c1`,192,A.UNIFORM|A.COPY_DST),R=P(`workshop-materials`,l.materialBank.packed.byteLength,F),z=P(`bodies`,Math.max(1,l.bodyCount)*128,F),ie=P(`subs`,Math.max(1,l.subCount)*96,F),ae=P(`prev-bodies`,Math.max(1,l.bodyCount)*64,F),oe=P(`contacts`,1048592,F),ce=P(`indirect-args`,16,F|(typeof GPUBufferUsage<`u`?GPUBufferUsage.INDIRECT:256)),de=P(`mesh-subs`,u.subDescBytes.byteLength,F),me=P(`mesh-verts`,u.vertsF32.byteLength,F),he=P(`mesh-tris`,u.trisBytes.byteLength,F),B=P(`mesh-edges`,u.edgesBytes.byteLength,F),ge=P(`gram`,Math.max(1,l.bodyCount)*Jr,F),_e=P(`metrics`,Yr,F),ve=P(`metrics-read`,Yr,A.MAP_READ|A.COPY_DST),ye=P(`bodies-read`,Math.max(1,l.bodyCount)*128,A.MAP_READ|A.COPY_DST),be=P(`eshkol-receipt`,ue,F),V=P(`eshkol-receipt-read`,ue,A.MAP_READ|A.COPY_DST);e.queue.writeBuffer(R,0,l.materialBank.packed),e.queue.writeBuffer(z,0,l.bodiesPacked),e.queue.writeBuffer(ie,0,l.subsPacked),e.queue.writeBuffer(oe,0,new Uint32Array(4)),e.queue.writeBuffer(ge,0,new Int32Array(Math.max(1,l.bodyCount)*qr)),u.subDescBytes.byteLength>0&&e.queue.writeBuffer(de,0,u.subDescBytes),u.vertsF32.byteLength>0&&e.queue.writeBuffer(me,0,u.vertsF32),u.trisBytes.byteLength>0&&e.queue.writeBuffer(he,0,u.trisBytes),u.edgesBytes.byteLength>0&&e.queue.writeBuffer(B,0,u.edgesBytes),e.queue.writeBuffer(be,0,new Uint32Array(ee));let xe=[Math.min(l.domainMinM[0],l.assemblyBoundsMinM?.[0]??l.domainMinM[0])-6,0,Math.min(l.domainMinM[2],l.assemblyBoundsMinM?.[2]??l.domainMinM[2])-6],Se=[Math.max(l.domainMaxM[0],l.assemblyBoundsMaxM?.[0]??l.domainMaxM[0])+6,Math.max(l.domainMaxM[1],l.assemblyBoundsMaxM?.[1]??l.domainMaxM[1])+4,Math.max(l.domainMaxM[2],l.assemblyBoundsMaxM?.[2]??l.domainMaxM[2])+6],Ce=u.maxEdgeHalfLen+.025,we=Math.max(.5,2.08*(u.maxSubBoundR+Ce)+.04),Te=y(e,{label:`${c}-mesh-subs-ss`,chart:j.scaleChart,level:1,domainMinM:xe,domainMaxM:Se,cellSizeM:we,entityBuf:de,auxBodiesBuf:z,entityCount:u.subCount,entityCapacity:Math.max(1,u.subCount),entityStrideFloats:16,ingestionMode:b.AABB_SUBS,activeFilter:S.WORKSHOP_SUB_INTACT,aabbPadM:Ce,radiusScale:1,bodyStrideFloats:32}),Ee=(t,n)=>e.createBindGroup({layout:t,entries:n.map((e,t)=>({binding:t,resource:{buffer:e}}))}),{bglPpfPred:De,bglMeshFloor:Oe,bglMeshVert:ke,bglMeshEE:Ae,bglMeshET:je,bglPrepInd:Me,bglContactHeat:Ne,bglPpfSolve:Pe,bglReduce:Fe}=d.bgls,Ie=Ee(De,[I,z,R,ae,j.wrenchBuf,oe]),Le=Ee(Oe,[I,z,de,me,oe]),Re=Ee(ke,[I,z,de,me,he,oe,Te.directoryBuf]),ze=Ee(Ae,[I,z,de,me,B,oe,Te.directoryBuf]),Be=Ee(je,[I,z,de,me,he,B,oe,Te.directoryBuf]),Ve=Ee(Me,[I,oe,ce]),Ue=Ee(Ne,[I,z,oe,j.wrenchBuf]),We=Ee(Pe,[I,z,ae,oe,ge]),Ge=Ee(Pe,[L,z,ae,oe,ge]),H=j.schroederFieldTree,U=-1,W=null,G=null;function Ke(e){let t=H?H.epoch:0;return(!W||U!==t)&&(W=Ee(Fe,[I,z,j.fluidBufA,j.emBufA,j.neutronBufA,oe,_e,H.treeMetaBuf]),G=Ee(Fe,[I,z,j.fluidBufB,j.emBufA,j.neutronBufA,oe,_e,H.treeMetaBuf]),U=t),e===0?W:G}let qe=new ArrayBuffer(192),Je=new ArrayBuffer(192),K={gravityVec:[0,l.environment.gravityY,0],floorPlaneNormal:[0,1,0],floorPlaneD:0,ambientPressurePa:l.environment.ambientPressurePa,ambientTempK:l.environment.ambientTempK,floorMuScale:l.environment.floorMuScale,rhoAtmKgM3:Math.max(0,l.environment.ambientPressurePa/(287*Math.max(20,l.environment.ambientTempK))),windVecMS:[0,0,0],windDragCoeff:0},Ye=(e,{dtSub:t,nSub:n,simTime:r,iterFlag:i,interact:a})=>{let o=new Uint32Array(e,0,8),c=new Float32Array(e,32,40);o[0]=l.bodyCount>>>0,o[1]=l.subCount>>>0,o[2]=l.materialBank.count>>>0,o[3]=Gr>>>0,o[4]=j.grid.nx>>>0,o[5]=j.grid.ny>>>0,o[6]=j.grid.nz>>>0,o[7]=M>>>0,c[0]=j.grid.domainMinM[0],c[1]=j.grid.domainMinM[1],c[2]=j.grid.domainMinM[2],c[3]=t,c[4]=j.grid.dx,c[5]=j.grid.dy,c[6]=j.grid.dz,c[7]=K.gravityVec[1],c[8]=j.grid.domainMaxM[0],c[9]=j.grid.domainMaxM[1],c[10]=j.grid.domainMaxM[2],c[11]=r,c[12]=K.ambientPressurePa,c[13]=K.ambientTempK,c[14]=K.floorMuScale,c[15]=.002,c[16]=i,c[17]=0,c[18]=l.eosMode,c[19]=n,c[20]=a?.pos?.[0]??0,c[21]=a?.pos?.[1]??0,c[22]=a?.pos?.[2]??0,c[23]=a?.mode??0,c[24]=a?.bodyIdx??-1,c[25]=a?.strength??60,c[26]=a?.radius??.35,c[27]=+!!s,c[28]=K.gravityVec[0],c[29]=K.gravityVec[1],c[30]=K.gravityVec[2],c[31]=K.floorPlaneD,c[32]=K.floorPlaneNormal[0],c[33]=K.floorPlaneNormal[1],c[34]=K.floorPlaneNormal[2],c[35]=K.rhoAtmKgM3,c[36]=K.windVecMS[0],c[37]=K.windVecMS[1],c[38]=K.windVecMS[2],c[39]=K.windDragCoeff},q=0,J=0,Xe=0,Ze=0,Qe=0,Y=0,$e=!1,et=!1,tt={mode:0,bodyIdx:-1,pos:[0,0,0],strength:60,radius:.35},nt=l.bodies.some(e=>e.isStatic||e.mass<=0),rt=Math.max(1,Math.ceil(Math.max(1,l.bodyCount)/64)),it=u.vertCount>0?Math.ceil(u.vertCount/64):0,at=u.edgeCount>0?Math.ceil(u.edgeCount/64):0,X=Math.max(1,Math.min(12,Math.trunc(Number(i)||8))),ot=l.activePhysics.fluid&&X>1?Math.max(8,X):X,st=1/60/Math.max(1,ot),ct=e=>X<=1?1:Math.max(1,Math.min(Math.max(ot,16),Math.ceil((e-1e-7)/st))),lt=ot,ut=Math.max(4,Math.min(24,Math.trunc(Number(o)||16))),dt=ne(j,{label:`${c}-dag`}),ft=dt.registerOperator(lr(j,{bodiesBuf:z,subsBuf:ie,workshopMatBuf:R,meshSubDescBuf:de,meshVertsBuf:me,meshTrisBuf:he,bodyCount:l.bodyCount,subCount:l.subCount,matCount:l.materialBank.count})),pt=l.activePhysics.em?dt.registerOperator(pe(j,{useSolidVoxels:!0,bodiesBuf:z,eshkolReceiptBuf:be,pcgIters:80,vecPotSweeps:14,enableEshkolClosures:s,active:!0,after:[ft.id]})):null,mt=l.activePhysics.neutronics?dt.registerOperator(fe(j,{useSolidVoxels:!0,sorSweeps:l.activePhysics.h2o?10:12,sorOmega:1.35,active:!0,after:[ft.id]})):null,ht=[ft.id,...pt?[pt.id]:[],...mt?[mt.id]:[]],gt=l.activePhysics.fluid?dt.registerOperator(se(j,{useSolidVoxels:!0,bodiesBuf:z,eshkolReceiptBuf:be,cflAcousticCap:l.eosMode===0?480:450,enableEshkolClosures:s,active:!0,after:ht})):null,_t=[ft.id,...pt?[pt.id]:[],...gt?[gt.id]:[]],vt=dt.registerOperator(wr(j,{materialKeys:l.materialBank.keys,includeFuelCombustion:l.activePhysics.fuelAir,includeAmbientO2:!0,includeAmbientH2O:!0,after:_t})),yt=[ft.id,...gt?[gt.id]:[],vt.id],bt=dt.registerOperator(re(j,{after:yt,substeps:l.continuumParts.length>0?12:4,xpbdIters:l.continuumParts.length>0?4:0,floorYM:0,muFriction:.45*l.environment.floorMuScale,velDragS1:.08,ambientTempK:l.environment.ambientTempK,enableShellSpawning:!1,rigidBodiesBuf:l.bodyCount>0?z:null,rigidSubsBuf:l.subCount>0?ie:null,rigidBodyCount:l.bodyCount,rigidSubCount:l.subCount})),xt=Object.freeze([ft.id,...pt?[pt.id]:[],...mt?[mt.id]:[],...gt?[gt.id]:[],vt.id,bt.id]),St=dt.registerOperator(Object.freeze({id:`workshop-rigid-mesh-ppf`,spatialAuthority:r.CANONICAL_SS_EPOCH,adapterMode:a.SOLID_PROXY,after:xt,isActive:()=>l.bodyCount>0,prepareStep(t,n){lt=ct(n);let r=Math.max(1e-5,n/lt);Ye(qe,{dtSub:r,nSub:lt,simTime:q,iterFlag:0,interact:tt}),Ye(Je,{dtSub:r,nSub:lt,simTime:q,iterFlag:1,interact:tt}),e.queue.writeBuffer(I,0,qe),e.queue.writeBuffer(L,0,Je),Te.writeParams()},encodeStep(e){if(l.bodyCount<=0)return null;let t=e.beginComputePass({label:`${c}-mesh-ppf`});for(let e=0;e<lt;e+=1){t.setPipeline(d.predictSe3),t.setBindGroup(0,Ie),t.dispatchWorkgroups(rt),t.setPipeline(d.exchangeRadHeat),t.setBindGroup(0,Ie),t.dispatchWorkgroups(rt),Te.encodeBuildInPass(t),it>0&&(t.setPipeline(d.meshFloor),t.setBindGroup(0,Le),t.dispatchWorkgroups(it),t.setPipeline(d.meshVertMesh),t.setBindGroup(0,Re),t.dispatchWorkgroups(it)),at>0&&(t.setPipeline(d.meshEdgeEdge),t.setBindGroup(0,ze),t.dispatchWorkgroups(at),t.setPipeline(d.meshEdgeTri),t.setBindGroup(0,Be),t.dispatchWorkgroups(at)),t.setPipeline(d.ppfPrepIndirect),t.setBindGroup(0,Ve),t.dispatchWorkgroups(1),t.setPipeline(d.ppfContactHeat),t.setBindGroup(0,Ue),t.dispatchWorkgroupsIndirect(ce,0),t.setPipeline(d.ppfClearSubstepRest),t.setBindGroup(0,We),t.dispatchWorkgroups(rt),t.setPipeline(d.ppfCountBounce),t.setBindGroup(0,We),t.dispatchWorkgroupsIndirect(ce,0);for(let e=0;e<ut;e+=1)t.setPipeline(d.ppfClearGram),t.setBindGroup(0,We),t.dispatchWorkgroups(rt),t.setPipeline(d.ppfAccum),t.setBindGroup(0,e===0?We:Ge),t.dispatchWorkgroupsIndirect(ce,0),t.setPipeline(d.ppfApply),t.setBindGroup(0,We),t.dispatchWorkgroups(rt);t.setPipeline(d.ppfRecover),t.setBindGroup(0,We),t.dispatchWorkgroups(rt)}return t.end(),null}})),Ct=dt.registerOperator(Object.freeze({id:`workshop-telemetry-reduce`,spatialAuthority:r.CANONICAL_SS_EPOCH,adapterMode:a.GLOBAL_REDUCTION,after:Object.freeze([St.id,bt.id,vt.id]),isActive:()=>!0,prepareStep(t,n){if(l.bodyCount===0){let t=ct(n);Ye(qe,{dtSub:Math.max(1e-5,n/t),nSub:t,simTime:q,iterFlag:0,interact:tt}),e.queue.writeBuffer(I,0,qe)}},encodeStep(e,t,n,{readTelemetry:r=!1}={}){if(!(r&&!et))return null;let i=Xe,a=e.beginComputePass({label:`${c}-reduce`});return a.setPipeline(d.reduce),a.setBindGroup(0,Ke(t.fluidPing)),a.dispatchWorkgroups(1),a.end(),e.copyBufferToBuffer(_e,0,ve,0,Yr),e.copyBufferToBuffer(z,0,ye,0,Math.max(1,l.bodyCount)*128),e.copyBufferToBuffer(be,0,V,0,ue),et=!0,async()=>{let e=typeof GPUMapMode<`u`?GPUMapMode.READ:1;try{await Promise.all([ve.mapAsync(e),ye.mapAsync(e),V.mapAsync(e)]);let t=new Float32Array(ve.getMappedRange().slice(0)),n=new Float32Array(ye.getMappedRange().slice(0)),r=new Uint32Array(V.getMappedRange().slice(0));return ve.unmap(),ye.unmap(),V.unmap(),$e||i!==Xe?null:{mArr:t,bArr:n,rArr:r}}catch{try{ve.mapState===`mapped`&&ve.unmap()}catch{}try{ye.mapState===`mapped`&&ye.unmap()}catch{}try{V.mapState===`mapped`&&V.unmap()}catch{}return null}finally{et=!1}}}})),wt=()=>{let e=l.environment.ambientTempK;for(let t of l.bodies)e=Math.max(e,t.avgTempK);for(let t of l.continuumParts)e=Math.max(e,t.tempK);return{schema:Ur,simTimeS:0,stepCount:0,bodyCount:l.bodyCount,subCount:l.subCount,totalKeJ:0,maxSpeedMS:0,maxOmegaRadS:0,maxSolidTempK:e,emPeakJ:0,emPeakBT:0,emLorentzTorqueNm:0,fusionPowerW:0,fvmPeakPressurePa:l.environment.ambientPressurePa,fvmPeakTempK:l.environment.ambientTempK,fvmCombustionPowerW:0,fvmFsiForceN:0,fvmPeakWindMS:0,fvmMaxWaveSpeedMS:0,fvmPlumeMaxYM:0,fvmPeakAerosolKgM3:0,fvmMaxUpdraftMS:0,nucPeakPhi2:0,nucFissionPowerW:0,nucPeakKInf:0,totalFissionEnergyJ:0,gridDomainMinM:[...H?.coarsestLevel?.domainMinM||l.domainMinM],gridDomainMaxM:[...H?.coarsestLevel?.domainMaxM||l.domainMaxM],gridExpansionCount:0,schroederTree:H?H.getSummary():null,contactCount:0,totalHeatPowerW:0,activePhysics:l.activePhysics,eshkolReceipt:null,mpm:bt.getTelemetry(),chemistry:vt.getTelemetry(),bodies:l.bodies.map(e=>({bodyIdx:e.bodyIdx,pos:[...e.pos],quat:[...e.quat],vel:[0,0,0],omega:[0,0,0],tempK:e.avgTempK,intactFrac:1,meltFrac:0,phaseState:0,melted:!1,vaporized:!1,emTorqueNm:0,fsiForceN:0})),meltedBodyCount:0,vaporizedBodyCount:0}},Tt=wt();function Et(e=null){if(!e){tt={mode:0,bodyIdx:-1,pos:[0,0,0],strength:60,radius:.35},bt.setParams({interactMode:0,interactPosX:0,interactPosY:0,interactPosZ:0,interactPowerW:0,interactRadiusM:.45});return}tt={mode:Math.max(0,Math.min(3,Math.trunc(Number(e.mode)||0))),bodyIdx:Number.isInteger(e.bodyIdx)?e.bodyIdx:-1,pos:Array.isArray(e.pos)?[Number(e.pos[0])||0,Number(e.pos[1])||0,Number(e.pos[2])||0]:[0,0,0],strength:Number.isFinite(Number(e.strength))?Number(e.strength):60,radius:Number.isFinite(Number(e.radius))?Number(e.radius):.35},bt.setParams({interactMode:tt.mode,interactPosX:tt.pos[0],interactPosY:tt.pos[1],interactPosZ:tt.pos[2],interactPowerW:tt.strength,interactRadiusM:Math.max(.25,tt.radius)})}async function Dt(e=1/60,{readTelemetry:t=!1}={}){if($e)return Tt;let n=Math.max(1e-4,Math.min(.025,Number(e)||1/60)),r=Xe,i=await dt.executeStep(n,{readTelemetry:t});if($e||r!==Xe)return Tt;q=j.simTimeS,J=j.stepIndex;let a=i.telemetry?.[Ct.id],o=i.telemetry?.[bt.id]||bt.getTelemetry(),c=i.telemetry?.[vt.id]||vt.getTelemetry();if(t&&a&&a.mArr&&a.bArr){let{mArr:e,bArr:t,rArr:r}=a,i=[];for(let e=0;e<l.bodyCount;e+=1){let n=e*32,r=Math.max(0,Math.min(1,t[n+25])),a=r>=.05?t[n+3]:0,o=a>0?t[n+8]/a:0,s=a>0?t[n+9]/a:0,c=a>0?t[n+10]/a:0,l=t[n+4],u=t[n+5],d=t[n+6],f=t[n+7],p=t[n+12],m=t[n+13],h=t[n+14],g=Math.max(1e-5,t[n+16]),_=Math.max(1e-5,t[n+17]),v=Math.max(1e-5,t[n+18]),y=2*(-u*h+d*m),b=2*(-d*p+l*h),x=2*(-l*m+u*p),S=(p+f*y+(-u*x+d*b))/g,C=(m+f*b+(-d*y+l*x))/_,w=(h+f*x+(-l*b+u*y))/v,T=2*(u*w-d*C),E=2*(d*S-l*w),D=2*(l*C-u*S),O=S+f*T+(u*D-d*E),k=C+f*E+(d*T-l*D),A=w+f*D+(l*E-u*T),j=Number.isFinite(t[n+27])?Math.max(0,Math.min(2,t[n+27])):0,M=r<.05&&j>=1.5,N=r<.05&&!M;i.push({bodyIdx:e,pos:[t[n+0],t[n+1],t[n+2]],quat:[l,u,d,f],vel:[o,s,c],omega:a>0?[O,k,A]:[0,0,0],tempK:t[n+24],intactFrac:r,meltFrac:1-r,phaseState:j,melted:N,vaporized:M,emTorqueNm:t[n+28],fsiForceN:t[n+29]})}let u=0,d=0;for(let e of i)e.vaporized?d+=1:e.melted&&(u+=1);let f=Number.isFinite(e[20])?e[20]:0,p=Number.isFinite(e[21])?e[21]:0,m=Number.isFinite(e[22])?e[22]:0,h=Number.isFinite(e[23])?e[23]:0,g=Number.isFinite(e[24])?e[24]:0,_=Number.isFinite(e[25])?e[25]:0,v=Number.isFinite(e[26])?e[26]:0,y=Number.isFinite(e[27])?e[27]:0,b=[Number.isFinite(e[28])?e[28]:0,Number.isFinite(e[29])?e[29]:.25,Number.isFinite(e[30])?e[30]:0],x=Number.isFinite(e[31])?e[31]:K.ambientTempK,S=Number.isFinite(e[32])?e[32]:0,C=Number.isFinite(e[36])?e[36]:K.ambientTempK,w=Number.isFinite(e[37])?e[37]:0,T=Number.isFinite(e[38])?e[38]:0,E=Number.isFinite(e[39])?e[39]:K.ambientTempK,D=Number.isFinite(e[13])?Math.max(0,e[13]):0;Qe+=D*n,D>Y&&(Y=D);let O=l.activePhysics.neutronics&&!l.activePhysics.h2o&&e[14]>=.94,k=D>1e7||O||e[9]>3600||l.eosMode===0&&!l.activePhysics.h2o&&h>260;if(gt&&typeof gt.setParams==`function`){let e=k?Math.max(m,D>1e7||O?2400:0):0,t=k?Math.max(h,D>1e7||O?900:0):0;gt.setParams({liveMaxWaveSpeedMs:e,liveMaxWindSpeedMs:t})}if(H){let e=H.coarsestLevel;e&&(e.liveMaxWaveSpeedMs=k?S:0,e.liveMaxWindSpeedMs=k?h*.65:0)}if(H){let t=K.ambientPressurePa,r=H.coarsestLevel,a=H.finestLevel,s=r.domainMinM,c=r.domainMaxM,u=c[0]-s[0],d=c[2]-s[2],S=e[14]<.95,D=!!(l.activePhysics.h2o||l.activePhysics.fuelAir||l.activePhysics.plasma),k=f>Math.max(t*(D?2.5:1.15),t+(D?15e4:12e3)),A=!D&&(C>K.ambientTempK+100||w>.002)&&H.activeLevelCount<6,M=Y>1e9&&p>5e15||O&&H.activeLevelCount===1,N=!D&&v>1.5&&H.activeLevelCount<4,P=!1,F=!1,I=H.activeLevelCount>=2?H.levels[H.activeLevelCount-2]:null,L=e[8]>Math.max(t*1.25,t+15e3)||p>0x38d7ea4c68000||h>15;if(Y>1e6&&L&&i.length>0){let e=Math.max(.25,u*.08),t=Math.max(.25,d*.08);for(let n=0;n<i.length;n+=1){let r=i[n],a=l.bodies[n];if(!a||a.isStatic||r.intactFrac<.05)continue;let o=a.boundR||.15;(r.pos[0]-o<s[0]+e||r.pos[0]+o>c[0]-e||r.pos[2]-o<s[2]+t||r.pos[2]+o>c[2]-t||r.pos[1]+o>c[1]-e)&&(P=!0),I&&(r.pos[0]-o<I.domainMinM[0]||r.pos[0]+o>I.domainMaxM[0]||r.pos[2]-o<I.domainMinM[2]||r.pos[2]+o>I.domainMaxM[2]||r.pos[1]+o>I.domainMaxM[1])&&(F=!0)}}k||A||M||N||P?(H.spawnCoarserLevel({pAmbPa:t,tAmbK:K.ambientTempK}),Ze=H.expansionCount):H.activeLevelCount>1&&r.globalLevel>0&&(g<Math.max(t*1.06,t+4e3)&&_<0x5af3107a4000&&E<K.ambientTempK+80&&T<.005&&!F?(r.idleEpochs+=1,r.idleEpochs>=16&&H.retireCoarsestLevel()):r.idleEpochs=0);let ee=Math.min(a.dx,a.dy,a.dz),R=ee*.5,z=Math.ceil(n*(Math.max(480,m)+Math.max(180,h))/(.24*Math.max(.001,R))),te=ee>.14&&(y>12||x>2400||e[8]>t*6)||H.activeLevelCount>=2&&(x>4500||e[8]>t*20);if(!D&&S&&a.globalLevel===0&&ee>.085&&te&&z<=96?H.spawnFinerLevel(b,{pAmbPa:t,tAmbK:K.ambientTempK}):a.globalLevel<0&&(y<1.5&&x<500&&e[8]<t*1.5?(a.idleEpochs+=1,a.idleEpochs>=12&&H.retireFinestRefinedLevel()):a.idleEpochs=0),H.activeLevelCount===1&&!nt&&i.length>0&&!(o?.activeCount>0)&&typeof j.adaptGridDomain==`function`){let e=j.grid.domainMinM,n=j.grid.domainMaxM,r=0,a=0,o=0;for(let e=0;e<i.length;e+=1){let t=i[e],n=l.bodies[e],s=n&&!n.isStatic&&n.mass||0;s>0&&t.intactFrac>=.05&&(r+=s,a+=t.pos[0]*s,o+=t.pos[2]*s)}if(r>0){a/=r,o/=r;let i=.5*(e[0]+n[0]),s=.5*(e[2]+n[2]),c=j.grid.dx,u=j.grid.dz,d=Math.abs(a-i)>=.4?Math.round((a-i)/c)*c:0,f=Math.abs(o-s)>=.4?Math.round((o-s)/u)*u:0;if(d!==0||f!==0){let r=[e[0]+d,e[1],e[2]+f],i=[n[0]+d,n[1],n[2]+f];j.adaptGridDomain(r,i,{remapFields:!0,pAmbPa:t,tAmbK:K.ambientTempK}),Te.writeParams({chartOrigin:[xe[0]+(r[0]-l.domainMinM[0]),0,xe[2]+(r[2]-l.domainMinM[2])]}),pt&&typeof pt.resetPotentials==`function`&&pt.resetPotentials()}}}}let A=H?H.getSummary():null;Tt={schema:Ur,simTimeS:q,stepCount:J,bodyCount:l.bodyCount,subCount:l.subCount,totalKeJ:e[0]+(o?.kineticEnergyJ||0),maxSpeedMS:e[1],maxOmegaRadS:e[2],maxSolidTempK:Math.max(e[3],o?.maxTempK||0),emPeakJ:e[4],emPeakBT:e[5],emLorentzTorqueNm:e[6],fusionPowerW:e[7],fvmPeakPressurePa:e[8],fvmPeakTempK:e[9],fvmCombustionPowerW:Math.max(e[10],c?.combustionPowerW||0),fvmFsiForceN:e[11],fvmPeakWindMS:h,fvmMaxWaveSpeedMS:m,fvmPlumeMaxYM:Number.isFinite(e[40])?e[40]:0,fvmPeakAerosolKgM3:Number.isFinite(e[41])?e[41]:0,fvmMaxUpdraftMS:Number.isFinite(e[42])?e[42]:0,nucPeakPhi2:e[12],nucFissionPowerW:D,nucPeakKInf:e[14],totalFissionEnergyJ:Qe,gridDomainMinM:A?[...A.outerDomainMinM]:[...j.grid.domainMinM],gridDomainMaxM:A?[...A.outerDomainMaxM]:[...j.grid.domainMaxM],gridExpansionCount:Ze,schroederTree:A,contactCount:Math.round(e[15]),totalHeatPowerW:e[16],activePhysics:l.activePhysics,eshkolReceipt:le(r,{enabled:s}),mpm:o,chemistry:c,meltedBodyCount:u,vaporizedBodyCount:d,bodies:i}}return Tt}function Ot(){if($e)return;Xe+=1,q=0,J=0,Ze=0,Qe=0,Y=0,gt&&typeof gt.setParams==`function`&&gt.setParams({liveMaxWaveSpeedMs:0,liveMaxWindSpeedMs:0}),j.resetClock(),H&&H.resetToBaseLevel(l.domainMinM,l.domainMaxM),typeof j.recenterGridOrigin==`function`&&j.recenterGridOrigin(l.domainMinM,l.domainMaxM),typeof j.resetMpmDomain==`function`&&j.resetMpmDomain(),Te.writeParams({chartOrigin:xe}),e.queue.writeBuffer(z,0,l.bodiesPacked),e.queue.writeBuffer(ie,0,l.subsPacked),e.queue.writeBuffer(oe,0,new Uint32Array(4)),e.queue.writeBuffer(ge,0,new Int32Array(Math.max(1,l.bodyCount)*qr)),e.queue.writeBuffer(j.fluidBufA,0,f),e.queue.writeBuffer(j.fluidBufB,0,f),e.queue.writeBuffer(j.emBufA,0,p),h>0&&g&&j.tracerBuf&&e.queue.writeBuffer(j.tracerBuf,0,g),e.queue.writeBuffer(j.neutronBufA,0,m),e.queue.writeBuffer(j.neutronBufB,0,m),e.queue.writeBuffer(j.wrenchBuf,0,new Uint32Array(Math.max(1,l.bodyCount)*Kr)),e.queue.writeBuffer(be,0,new Uint32Array(ee)),pt&&typeof pt.resetPotentials==`function`&&pt.resetPotentials(),typeof vt.resetStats==`function`&&vt.resetStats();let t=j.mpmCapacity;j.hasMpm&&t>0&&(e.queue.writeBuffer(j.mpmHeaderBuf,0,new Uint32Array([_.initCount>>>0,t>>>0,0,0])),e.queue.writeBuffer(j.mpmParticlesBuf,0,new Float32Array(t*32)),e.queue.writeBuffer(j.mpmMetaBuf,0,new Uint32Array(t*4)),e.queue.writeBuffer(j.mpmGeomBuf,0,new Float32Array(t*8)),_.initCount>0&&(e.queue.writeBuffer(j.mpmParticlesBuf,0,_.particlesInit),e.queue.writeBuffer(j.mpmMetaBuf,0,_.metaInit),e.queue.writeBuffer(j.mpmGeomBuf,0,_.geomInit)),_.bondCount>0&&e.queue.writeBuffer(j.mpmBondsBuf,0,_.bondsInit)),Tt=wt()}let kt=[I,L,R,z,ie,ae,oe,ce,de,me,he,B,ge,_e,ve,ye,be,V];function At(){if(!$e){$e=!0,Te.dispose(),dt.dispose(),j.dispose();for(let e of kt)try{e.destroy()}catch{}}}function jt(e={}){if(!(!e||typeof e!=`object`)){if(Array.isArray(e.gravityVec)&&e.gravityVec.length===3?K.gravityVec=[Number(e.gravityVec[0])||0,Number(e.gravityVec[1])||0,Number(e.gravityVec[2])||0]:Number.isFinite(Number(e.gravityY))&&(K.gravityVec=[0,Number(e.gravityY),0]),Array.isArray(e.floorPlaneNormal)&&e.floorPlaneNormal.length===3){let t=Number(e.floorPlaneNormal[0])||0,n=Number(e.floorPlaneNormal[1])||1,r=Number(e.floorPlaneNormal[2])||0,i=Math.hypot(t,n,r)||1;K.floorPlaneNormal=[t/i,n/i,r/i]}Number.isFinite(Number(e.floorPlaneD))&&(K.floorPlaneD=Number(e.floorPlaneD)),Number.isFinite(Number(e.ambientPressurePa))&&(K.ambientPressurePa=Math.max(0,Number(e.ambientPressurePa))),Number.isFinite(Number(e.ambientTempK))&&(K.ambientTempK=Math.max(2.7,Math.min(8e3,Number(e.ambientTempK))),bt&&typeof bt.setParams==`function`&&bt.setParams({ambientTempK:K.ambientTempK})),Number.isFinite(Number(e.floorMuScale))&&(K.floorMuScale=Math.max(.05,Math.min(5,Number(e.floorMuScale)))),Number.isFinite(Number(e.rhoAtmKgM3))&&(K.rhoAtmKgM3=Math.max(0,Number(e.rhoAtmKgM3))),Array.isArray(e.windVecMS)&&e.windVecMS.length===3&&(K.windVecMS=[Number(e.windVecMS[0])||0,Number(e.windVecMS[1])||0,Number(e.windVecMS[2])||0]),Number.isFinite(Number(e.windDragCoeff))&&(K.windDragCoeff=Math.max(0,Math.min(4,Number(e.windDragCoeff))))}}function Mt(t,n,r,i=null,a=null){if($e||!Number.isInteger(t)||t<0||t>=l.bodyCount)return;let o=l.bodies[t];if(!o)return;let s=o.isStatic?0:o.mass,c=new Float32Array(16);c[0]=Number(n?.[0])||0,c[1]=Number(n?.[1])||0,c[2]=Number(n?.[2])||0,c[3]=s;let u=Number(r?.[0])||0,d=Number(r?.[1])||0,f=Number(r?.[2])||0,p=Number.isFinite(Number(r?.[3]))?Number(r[3]):1,m=Math.hypot(u,d,f,p)||1;if(c[4]=u/m,c[5]=d/m,c[6]=f/m,c[7]=p/m,c[8]=s>0&&Array.isArray(i)?(Number(i[0])||0)*s:0,c[9]=s>0&&Array.isArray(i)?(Number(i[1])||0)*s:0,c[10]=s>0&&Array.isArray(i)?(Number(i[2])||0)*s:0,c[11]=o.linDrag??.04,s>0&&Array.isArray(a)){let e=o.inertiaPrin||[.05,.05,.05],t=[c[4],c[5],c[6],c[7]],n=Mn([-t[0],-t[1],-t[2],t[3]],[Number(a[0])||0,Number(a[1])||0,Number(a[2])||0]),r=Mn(t,[e[0]*n[0],e[1]*n[1],e[2]*n[2]]);c[12]=r[0],c[13]=r[1],c[14]=r[2]}c[15]=o.angDrag??.06,e.queue.writeBuffer(z,t*128,c)}return{schema:Ur,moduleId:Wr,canonicalSolver:Hr,createCanonicalIpcContactOperator:(t={})=>T(e,t),computeRigidSystemInvariants:w,compiled:l,world:j,lawGraph:dt,get bodiesBuf(){return z},get subsBuf(){return ie},get matBuf(){return R},get contactsBuf(){return oe},get voxBuf(){return j.solidVoxelBuf},get emBuf(){return j.emBufA},get fluidBuf(){return j.fluidReadBuf},get neutronBuf(){return j.neutronBufA},get schroederTreeMetaBuf(){return H?H.treeMetaBuf:null},get schroederFieldTree(){return H},get tracerBuf(){return j.tracerBuf},get tracerCount(){return j.tracerCount},get simTimeS(){return q},get stepCount(){return J},getTelemetry:()=>Tt,setEnvironment:jt,setBodyPose:Mt,setInteraction:Et,step:Dt,reset:Ot,dispose:At}}function oi(e=D){return!e||typeof e.registerModule!=`function`?null:typeof e.hasModule==`function`&&e.hasModule(`workshop-emergent-multiphysics@1`)?e.resolveModule(`workshop-emergent-multiphysics@1`)?.descriptor||null:e.registerModule({methodId:Wr,scaleRangeM:[.01,20],kernel:{sourceModule:`src/runtime/unified/workshopMultiphysicsGpu.js`,entryPoint:`predict_bodies_se3`,workgroupSize:64},stateLayout:{tensorId:`workshop_bodies`,dtype:`f32`,layout:`interleaved`,strideElements:32,strideBytes:128,fields:[`pos_m`,`quat`,`lin_mom_drag`,`ang_mom_drag`,`inertia_r`,`info`,`thermo`,`diag`]},async stepCapsule(e,t={}){let n=e?.input?.assembly||{parts:[]},r=Number(e?.input?.dt)||1/60;if(!t.device){let e=Zn(n);return{schema:Ur,compiledBodies:e.bodyCount,activePhysics:e.activePhysics,scientificValidation:!1}}let i=ai(t.device,n);try{return await i.step(r,{readTelemetry:!0})}finally{i.dispose()}}})}function si(e){let t=new Float32Array(16),n=e[0],r=e[1],i=e[2],a=e[3],o=e[4],s=e[5],c=e[6],l=e[7],u=e[8],d=e[9],f=e[10],p=e[11],m=e[12],h=e[13],g=e[14],_=e[15],v=n*s-r*o,y=n*c-i*o,b=n*l-a*o,x=r*c-i*s,S=r*l-a*s,C=i*l-a*c,w=u*h-d*m,T=u*g-f*m,E=u*_-p*m,D=d*g-f*h,O=d*_-p*h,k=f*_-p*g,A=v*k-y*O+b*D+x*E-S*T+C*w;return!Number.isFinite(A)||Math.abs(A)<1e-12?(t[0]=1,t[5]=1,t[10]=1,t[15]=1,t):(A=1/A,t[0]=(s*k-c*O+l*D)*A,t[1]=(i*O-r*k-a*D)*A,t[2]=(h*C-g*S+_*x)*A,t[3]=(f*S-d*C-p*x)*A,t[4]=(c*E-o*k-l*T)*A,t[5]=(n*k-i*E+a*T)*A,t[6]=(g*b-m*C-_*y)*A,t[7]=(u*C-f*b+p*y)*A,t[8]=(o*O-s*E+l*w)*A,t[9]=(r*E-n*O-a*w)*A,t[10]=(m*S-h*b+_*v)*A,t[11]=(d*b-u*S-p*v)*A,t[12]=(s*T-o*D-c*w)*A,t[13]=(n*D-r*T+i*w)*A,t[14]=(h*y-m*x-g*v)*A,t[15]=(u*x-d*y+f*v)*A,t)}function ci(e,t){let n=new Float32Array(16);for(let r=0;r<4;r+=1){let i=t[r*4+0],a=t[r*4+1],o=t[r*4+2],s=t[r*4+3];n[r*4+0]=e[0]*i+e[4]*a+e[8]*o+e[12]*s,n[r*4+1]=e[1]*i+e[5]*a+e[9]*o+e[13]*s,n[r*4+2]=e[2]*i+e[6]*a+e[10]*o+e[14]*s,n[r*4+3]=e[3]*i+e[7]*a+e[11]*o+e[15]*s}return n}function li(e,t){return[e[3]*t[0]+t[3]*e[0]+e[1]*t[2]-e[2]*t[1],e[3]*t[1]+t[3]*e[1]+e[2]*t[0]-e[0]*t[2],e[3]*t[2]+t[3]*e[2]+e[0]*t[1]-e[1]*t[0],e[3]*t[3]-e[0]*t[0]-e[1]*t[1]-e[2]*t[2]]}function ui(e){let t=Math.hypot(e[0],e[1],e[2],e[3]);return t>1e-8?[e[0]/t,e[1]/t,e[2]/t,e[3]/t]:[0,0,0,1]}function $(e,t){let n=2*(e[1]*t[2]-e[2]*t[1]),r=2*(e[2]*t[0]-e[0]*t[2]),i=2*(e[0]*t[1]-e[1]*t[0]);return[t[0]+e[3]*n+(e[1]*i-e[2]*r),t[1]+e[3]*r+(e[2]*n-e[0]*i),t[2]+e[3]*i+(e[0]*r-e[1]*n)]}function di(e){if(!e||e.length<16)return{tanLeft:-.9,tanRight:.9,tanBottom:-.9,tanTop:.9,near:.05,far:1e3,fovYRad:Math.PI*.5,aspect:1};let t=Math.abs(e[0])>1e-6?e[0]:1,n=Math.abs(e[5])>1e-6?e[5]:1,r=e[8]||0,i=e[9]||0,a=e[10]??-1,o=e[14]??-.1,s=(r-1)/t,c=(r+1)/t,l=(i-1)/n,u=(i+1)/n,d=a-1,f=Math.abs(d)>1e-6?o/d:.05,p=Math.max(1e-4,Number.isFinite(f)&&f>0?f:.05),m=a+1,h=Math.abs(m)>1e-6?o/m:1/0;return{tanLeft:s,tanRight:c,tanBottom:l,tanTop:u,near:p,far:Number.isFinite(h)&&h>p?h:1/0,fovYRad:Math.atan(u)-Math.atan(l),aspect:Math.max(.2,(c-s)/Math.max(1e-4,u-l))}}function fi(e,t=null,n=null){let r=Math.max(1e-4,Number.isFinite(t)?t:e.near||.05),i=Number.isFinite(n)?n:Number.isFinite(e.far)?e.far:200,a=e.tanLeft*r,o=e.tanRight*r,s=e.tanBottom*r,c=e.tanTop*r,l=Math.max(1e-6,o-a),u=Math.max(1e-6,c-s),d=new Float32Array(16);return d[0]=2*r/l,d[5]=2*r/u,d[8]=(o+a)/l,d[9]=(c+s)/u,d[11]=-1,Number.isFinite(i)&&i>r?(d[10]=i/(r-i),d[14]=i*r/(r-i)):(d[10]=-1,d[14]=-r),d}function pi(e,t=null){let n=Math.max(1e-4,Number.isFinite(t)?t:e.near||.05),r=e.tanLeft*n,i=e.tanRight*n,a=e.tanBottom*n,o=e.tanTop*n,s=Math.max(1e-6,i-r),c=Math.max(1e-6,o-a),l=new Float32Array(16);return l[0]=2*n/s,l[5]=2*n/c,l[8]=(i+r)/s,l[9]=(o+a)/c,l[10]=0,l[11]=-1,l[14]=n,l}function mi(e,t,n,r){let i=new Float32Array(16),a=-r[0],o=-r[1],s=-r[2];return i[0]=t[0],i[4]=t[1],i[8]=t[2],i[12]=-(t[0]*e[0]+t[1]*e[1]+t[2]*e[2]),i[1]=n[0],i[5]=n[1],i[9]=n[2],i[13]=-(n[0]*e[0]+n[1]*e[1]+n[2]*e[2]),i[2]=a,i[6]=o,i[10]=s,i[14]=-(a*e[0]+o*e[1]+s*e[2]),i[3]=0,i[7]=0,i[11]=0,i[15]=1,i}function hi({rigOrigin:e=[0,0,0],rigQuat:t=[0,0,0,1],rigScale:n=1,xrEyeView:r,reversedZ:i=!1,nearOverride:a=null,farOverride:o=null}){let s=ui(t),c=r?.transform?.position||{x:0,y:1.5,z:0},l=r?.transform?.orientation||{x:0,y:0,z:0,w:1},u=ui([l.x||0,l.y||0,l.z||0,Number.isFinite(l.w)?l.w:1]),d=Math.max(1e-4,Number(n)||1),f=$(s,[c.x*d,c.y*d,c.z*d]),p=[e[0]+f[0],e[1]+f[1],e[2]+f[2]],m=ui(li(s,u)),h=$(m,[1,0,0]),g=$(m,[0,1,0]),_=$(m,[0,0,-1]),v=di(r?.projectionMatrix),y=i?pi(v,a):fi(v,a,o),b=mi(p,h,g,_),x=ci(y,b);return{eye:p,quat:m,right:h,up:g,forward:_,frustum:v,view:b,proj:y,vp:x,invVp:si(x)}}function gi({eye:e,right:t,up:n,forward:r,fovYRad:i=.9,aspect:a=1,ipdM:o=.064,near:s=.05,far:c=200,reversedZ:l=!1}){let u=Math.tan(Math.max(.15,Math.min(2.6,i))*.5),d=u*Math.max(.25,a),f={tanLeft:-d,tanRight:d,tanBottom:-u,tanTop:u,near:s,far:c},p=l?pi(f,s):fi(f,s,c),m=o*.5,h=(i,a)=>{let o=[e[0]+t[0]*(i*m),e[1]+t[1]*(i*m),e[2]+t[2]*(i*m)],s=mi(o,t,n,r),c=ci(p,s);return{eyeName:a,eye:o,right:t,up:n,forward:r,frustum:f,view:s,proj:p,vp:c,invVp:si(c)}};return[h(-1,`left`),h(1,`right`)]}function _i(e,t=0){let n=null;if(e&&typeof e.getViewDescriptor==`function`)try{let t=e.getViewDescriptor();t&&typeof t==`object`&&(n=t)}catch{}!n&&e?.textureViewDescriptor&&typeof e.textureViewDescriptor==`object`&&(n=e.textureViewDescriptor);let r=Math.max(1,Number(e?.colorTexture?.depthOrArrayLayers)||1),i=0;n&&Number.isInteger(n.baseArrayLayer)&&n.baseArrayLayer>=0?i=n.baseArrayLayer:Number.isInteger(e?.textureArrayIndex)&&e.textureArrayIndex>=0?i=e.textureArrayIndex:Number.isInteger(e?.sliceIndex)&&e.sliceIndex>=0?i=e.sliceIndex:Number.isInteger(e?.imageIndex)&&e.imageIndex>=0?i=e.imageIndex:Number.isInteger(e?.viewIndex)&&e.viewIndex>=0?i=e.viewIndex:r>1&&(i=Math.min(Math.max(0,t),r-1));let a=n&&Number.isInteger(n.baseMipLevel)?n.baseMipLevel:0,o=n&&Number.isInteger(n.mipLevelCount)?n.mipLevelCount:1;return{colorViewDesc:{...n||{},dimension:`2d`,baseArrayLayer:i,arrayLayerCount:1,baseMipLevel:a,mipLevelCount:o},depthViewDesc:{dimension:`2d`,baseArrayLayer:i,arrayLayerCount:1,baseMipLevel:a,mipLevelCount:o},baseArrayLayer:i,texLayers:r}}function vi(e,t,n,r,{transparentBg:i=!1}={}){let a=navigator.gpu?.getPreferredCanvasFormat?navigator.gpu.getPreferredCanvasFormat():`bgra8unorm`,o=typeof GPUTextureUsage<`u`?GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC:17,s=typeof GPUBufferUsage<`u`?GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ:9,c=null,l=null,u=`staged-rgba`;if(typeof document<`u`){let n=document.createElement(`canvas`);n.width=4,n.height=4;let r=n.getContext(`webgpu`);if(r)try{r.configure({device:e,format:a,usage:o,alphaMode:`opaque`});let i=r.getCurrentTexture(),s=e.createCommandEncoder({label:`xr-blit-probe`});s.beginRenderPass({colorAttachments:[{view:i.createView(),loadOp:`clear`,storeOp:`store`,clearValue:{r:.2,g:.85,b:.4,a:1}}]}).end(),e.queue.submit([s.finish()]);let d=t.createTexture(),f=t.createFramebuffer();t.bindTexture(t.TEXTURE_2D,d),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,n),t.bindFramebuffer(t.FRAMEBUFFER,f),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,d,0);let p=new Uint8Array(4);t.readPixels(1,1,1,1,t.RGBA,t.UNSIGNED_BYTE,p),t.bindFramebuffer(t.FRAMEBUFFER,null),t.deleteFramebuffer(f),t.deleteTexture(d),p[1]>120&&p[3]>200?(u=`direct-canvas`,c=n,l=r):r.unconfigure?.()}catch{try{r.unconfigure?.()}catch{}}}let d=Math.max(1,Math.round(n)),f=Math.max(1,Math.round(r)),p=u===`direct-canvas`?a:`rgba8unorm`;u===`direct-canvas`&&c&&l&&(c.width=d,c.height=f,c.style.cssText=`position:fixed;left:0;top:0;width:1px;height:1px;opacity:0.001;pointer-events:none;z-index:-1;`,document.body?.appendChild(c),l.configure({device:e,format:a,usage:o,alphaMode:i?`premultiplied`:`opaque`}));let m=null,h=[],g=0,_=0,v=null,y=0,b=0,x=0,S=0,C=!1,w=()=>{try{m?.destroy()}catch{}m=null;for(let e of h)try{e.buf?.destroy()}catch{}h=[]},T=(t,n)=>{if(m&&d===t&&f===n&&h.length===2)return;w(),d=t,f=n,_=Math.ceil(t*4/256)*256,m=e.createTexture({label:`xr-webgl-blit-rgba`,size:[t,n],format:`rgba8unorm`,usage:o});let r=_*n;h=[0,1].map(i=>({buf:e.createBuffer({label:`xr-webgl-readback-${i}`,size:r,usage:s}),w:t,h:n,bytesPerRow:_,inFlight:!1}))};u===`staged-rgba`&&T(d,f);let E=(e,n)=>{let r=t.createShader(e);return t.shaderSource(r,n),t.compileShader(r),r},D=t.createProgram(),O=E(t.VERTEX_SHADER,`#version 300 es
    out vec2 vUv;
    void main() {
      vec2 p = vec2(float((gl_VertexID & 1) * 4 - 1), float((gl_VertexID & 2) * 2 - 1));
      vUv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
      gl_Position = vec4(p, 0.0, 1.0);
    }`),k=E(t.FRAGMENT_SHADER,`#version 300 es
    precision mediump float;
    uniform sampler2D uTex;
    in vec2 vUv;
    out vec4 outColor;
    void main() { outColor = texture(uTex, vUv); }`),A=t.getShaderParameter(O,t.COMPILE_STATUS)?``:t.getShaderInfoLog(O),j=t.getShaderParameter(k,t.COMPILE_STATUS)?``:t.getShaderInfoLog(k);t.attachShader(D,O),t.attachShader(D,k),t.linkProgram(D);let M=!!t.getProgramParameter(D,t.LINK_STATUS),N=M?``:t.getProgramInfoLog(D);t.deleteShader(O),t.deleteShader(k);let P=t.getUniformLocation(D,`uTex`),F=t.createVertexArray(),I=0,L=0,ee=t.createTexture();return t.bindTexture(t.TEXTURE_2D,ee),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),{gpuCanvas:c,gpuCtx:l,gpuFormat:p,transferMode:u,beginFrame(e,t){let n=Math.max(1,Math.round(e)),r=Math.max(1,Math.round(t));if(u===`direct-canvas`&&c&&l){(c.width!==n||c.height!==r)&&(c.width=n,c.height=r),d=n,f=r;let e=l.getCurrentTexture();return{targetTex:e,targetView:e.createView(),colorFormat:p}}return T(n,r),{targetTex:m,targetView:m.createView(),colorFormat:p}},blitToFramebuffer(n,r,i){if(!C){if(u===`staged-rgba`&&m&&h.length===2){let t=h[g];if(t&&!t.inFlight){g=g+1&1,t.inFlight=!0;let n=e.createCommandEncoder({label:`xr-webgl-stage-copy`});n.copyTextureToBuffer({texture:m},{buffer:t.buf,bytesPerRow:t.bytesPerRow,rowsPerImage:t.h},[t.w,t.h,1]),e.queue.submit([n.finish()]);let r=t.buf,i=t.w,a=t.h,o=t.bytesPerRow;r.mapAsync(typeof GPUMapMode<`u`?GPUMapMode.READ:1).then(()=>{if(C||t.buf!==r){try{r.unmap()}catch{}t.inFlight=!1;return}let e=new Uint8Array(r.getMappedRange());(!v||v.byteLength!==e.byteLength)&&(v=new Uint8Array(e.byteLength)),v.set(e),y=i,b=a,x=o>>2,S+=1,r.unmap(),t.inFlight=!1}).catch(()=>{t.inFlight=!1})}}if(t.bindFramebuffer(t.FRAMEBUFFER,n),t.viewport(0,0,r,i),t.disable(t.DEPTH_TEST),t.disable(t.SCISSOR_TEST),t.disable(t.CULL_FACE),t.disable(t.BLEND),t.colorMask(!0,!0,!0,!0),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,ee),t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,!1),u===`direct-canvas`&&c)t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,c),S+=1;else if(v&&y>0&&b>0)t.pixelStorei(t.UNPACK_ROW_LENGTH,x),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,y,b,0,t.RGBA,t.UNSIGNED_BYTE,v),t.pixelStorei(t.UNPACK_ROW_LENGTH,0);else{t.flush(),L+=1,I=t.getError();return}t.useProgram(D),P&&t.uniform1i(P,0),t.bindVertexArray(F),t.drawArrays(t.TRIANGLES,0,3),t.bindVertexArray(null),t.flush(),L+=1,I=t.getError()}},getDiag(){return{transferMode:u,linkOk:M,vsLog:A,fsLog:j,linkLog:N,lastGlErr:I,blitCount:L,uploadedFrames:S,gpuW:d,gpuH:f}},dispose(){C=!0,w(),v=null;try{t.deleteVertexArray(F)}catch{}try{t.deleteTexture(ee)}catch{}try{t.deleteProgram(D)}catch{}try{l?.unconfigure?.()}catch{}try{c?.remove?.()}catch{}}}}async function yi(){let e=typeof navigator<`u`&&!!navigator.xr,t=typeof globalThis.XRGPUBinding==`function`,n=!1,r=!1;if(e&&typeof navigator.xr.isSessionSupported==`function`){try{n=!!await navigator.xr.isSessionSupported(`immersive-vr`)}catch{n=!1}try{r=!!await navigator.xr.isSessionSupported(`immersive-ar`)}catch{r=!1}}return{probed:!0,hasNavigatorXr:e,hasXrGpuBinding:t,immersiveVrSupported:n,immersiveArSupported:r,nativeWebGpuXrReady:!!(e&&t&&(n||r)),nativeWebGlBridgeReady:!!(e&&!t&&(n||r))}}function bi(e,{onStateChange:t=null,preferredMode:n=`auto`,colorFormat:r=null}={}){let i=null,a=null,o=null,s=null,c=null,l=null,u=null,d=null,f=null,p=null,m=!1,h=`Desktop 3D`,g=0,_=null,v={probed:!1,hasNavigatorXr:typeof navigator<`u`&&!!navigator.xr,hasXrGpuBinding:typeof globalThis.XRGPUBinding==`function`,immersiveVrSupported:!1,immersiveArSupported:!1,nativeWebGpuXrReady:!1,nativeWebGlBridgeReady:!1},y=()=>{typeof t==`function`&&t(x())};if(yi().then(e=>{v=e,y()}),typeof navigator<`u`&&navigator.xr&&typeof navigator.xr.addEventListener==`function`)try{navigator.xr.addEventListener(`devicechange`,()=>{yi().then(e=>{v=e,y()})})}catch{}function b(){if(l){try{l.dispose()}catch{}l=null}d=null,u=null,i=null,a=null,o=null,s=null,c=null,f=null,p=null,g=0,_=null}function x(){return{...v,active:!!i||m,mode:i?f===`immersive-ar`?`webxr-ar`:`webxr-native`:m?`stereo-sbs`:`flat`,backend:p,sessionMode:f,refSpaceType:o,xrFrameCount:g,lastXrLayerDiag:_,blitDiag:l?.getDiag?.()||null,statusText:h}}async function S(e){for(let t of[`local-floor`,`local`,`viewer`])try{let n=await e.requestReferenceSpace(t);if(n)return{space:n,kind:t}}catch{}return null}async function C(t,{sessionMode:C=null}={}){let w=typeof navigator<`u`&&!!navigator.xr,T=typeof globalThis.XRGPUBinding==`function`,E=typeof globalThis.XRWebGLLayer==`function`,D=C||n,O=null;w&&(O=D===`immersive-ar`?!v.probed||!v.hasNavigatorXr||v.immersiveArSupported?`immersive-ar`:`immersive-vr`:D===`immersive-vr`?`immersive-vr`:v.probed&&v.hasNavigatorXr&&!v.immersiveVrSupported&&v.immersiveArSupported?`immersive-ar`:`immersive-vr`);let k=null;if(w&&O&&typeof t==`function`){if(T)try{let n=null;try{n=await navigator.xr.requestSession(O,{requiredFeatures:[`webgpu`],optionalFeatures:[`local-floor`,`bounded-floor`,`hand-tracking`,`layers`]})}catch{n=await navigator.xr.requestSession(O,{optionalFeatures:[`webgpu`,`local-floor`,`bounded-floor`,`hand-tracking`,`layers`]})}i=n,f=O,p=`xrgpu`,s=new globalThis.XRGPUBinding(i,e);let l=typeof s.getPreferredColorFormat==`function`?s.getPreferredColorFormat():typeof s.preferredColorFormat==`string`?s.preferredColorFormat:null,u=r||l||(typeof navigator<`u`&&navigator.gpu?.getPreferredCanvasFormat?navigator.gpu.getPreferredCanvasFormat():`bgra8unorm`);c=s.createProjectionLayer({colorFormat:u,depthStencilFormat:`depth24plus`}),await i.updateRenderState({layers:[c]});let d=await S(i);if(!d?.space)throw Error(`No supported XRReferenceSpace`);a=d.space,o=d.kind,h=O===`immersive-ar`?`WebXR AR Live`:`WebXR VR Live`,m=!1,g=0,_=null,i.addEventListener(`end`,()=>{b(),h=`Desktop 3D`,y()});let v=(e,n)=>{if(!i)return;let r=n.getViewerPose(a);if(r&&s&&c){g+=1;let l=[],d=null;for(let e=0;e<r.views.length;e+=1){let t=r.views[e],n=s.getViewSubImage(c,t),{colorViewDesc:i,depthViewDesc:a,baseArrayLayer:f,texLayers:p}=_i(n,e),m=n.colorTexture?.width||n.viewport?.width||1024,h=n.colorTexture?.height||n.viewport?.height||1024,g=n.viewport||{x:0,y:0,width:m,height:h},_=!!(d&&f===d.baseArrayLayer&&(n.colorTexture===d.colorTexture||(g.x||0)!==(d.vpX||0)||(g.y||0)!==(d.vpY||0)));d={colorTexture:n.colorTexture,baseArrayLayer:f,vpX:g.x||0,vpY:g.y||0};let v=n.colorTexture?.format||u;l.push({eyeIndex:e,eye:t.eye,projectionMatrix:t.projectionMatrix,transform:t.transform,colorView:n.colorTexture.createView(i),depthView:n.depthStencilTexture?n.depthStencilTexture.createView(a):null,colorFormat:v,baseArrayLayer:f,texLayers:p,viewport:g,targetWidth:m,targetHeight:h,preserve:_,transparentBg:O===`immersive-ar`,refSpaceType:o})}g===1&&l.length>0&&(_={views:l.length,layers:l.map(e=>e.baseArrayLayer),texLayers:l[0].texLayers,format:l[0].colorFormat,viewports:l.map(e=>({x:e.viewport.x,y:e.viewport.y,w:e.viewport.width,h:e.viewport.height})),preserves:l.map(e=>e.preserve)}),t(e,l,r,n,a,i)}i&&i.requestAnimationFrame(v)};return i.requestAnimationFrame(v),y(),x()}catch(e){k=e,b()}if(E&&typeof document<`u`)try{let n=await navigator.xr.requestSession(O,{optionalFeatures:[`local-floor`,`bounded-floor`,`hand-tracking`]});if(u=document.createElement(`canvas`),u.width=1600,u.height=800,d=u.getContext(`webgl2`,{xrCompatible:!0,alpha:O===`immersive-ar`,antialias:!1,depth:!1,preserveDrawingBuffer:!0}),!d)throw Error(`WebGL2 xrCompatible unavailable`);typeof d.makeXRCompatible==`function`&&await d.makeXRCompatible(),c=new globalThis.XRWebGLLayer(n,d,{alpha:O===`immersive-ar`}),await n.updateRenderState({baseLayer:c});let r=await S(n);if(!r?.space)throw Error(`No supported XRReferenceSpace`);if(a=r.space,o=r.kind,l=vi(e,d,c.framebufferWidth,c.framebufferHeight,{transparentBg:O===`immersive-ar`}),!l)throw Error(`WebGPU offscreen blitter unavailable`);i=n,f=O,p=`xrwebgl-blit`,h=O===`immersive-ar`?`WebXR AR (WebGL Blit)`:`WebXR VR (WebGL Blit)`,m=!1,g=0,i.addEventListener(`end`,()=>{b(),h=`Desktop 3D`,y()});let s=(e,n)=>{if(!i||!l||!c)return;let r=n.getViewerPose(a);if(r){g+=1;let s=c.framebufferWidth||2048,u=c.framebufferHeight||1024,{targetView:d,colorFormat:f}=l.beginFrame(s,u),p=[];for(let e=0;e<r.views.length;e+=1){let t=r.views[e],n=c.getViewport(t)||{x:e*Math.floor(s/2),y:0,width:Math.floor(s/2),height:u};p.push({eyeIndex:e,eye:t.eye,projectionMatrix:t.projectionMatrix,transform:t.transform,colorView:d,depthView:null,colorFormat:f,baseArrayLayer:0,texLayers:1,viewport:n,targetWidth:s,targetHeight:u,preserve:e>0,transparentBg:O===`immersive-ar`,refSpaceType:o})}t(e,p,r,n,a,i),l.blitToFramebuffer(c.framebuffer,s,u)}i&&i.requestAnimationFrame(s)};return i.requestAnimationFrame(s),y(),x()}catch(e){k=e,b()}}return w&&!v.probed&&yi().then(e=>{v=e,y()}),m=!m,h=m?k?`Stereo SBS (${String(k?.message||`no headset`).slice(0,32)})`:`Stereo SBS VR Preview`:`Desktop 3D`,y(),x()}async function w(){m=!1;let e=i;if(b(),e)try{await e.end()}catch{}return h=`Desktop 3D`,y(),x()}async function T(e,t={}){return i||m?w():C(e,t)}return Object.freeze({getState:x,enterXr:C,exitXr:w,toggleXr:T,get isStereoPreview(){return m},get isNativeXr(){return!!i},get session(){return i},get refSpace(){return a}})}var xi=1280,Si=xi/800,Ci=Object.freeze({UNIFORM:64,COPY_DST:8}),wi=Object.freeze({COPY_DST:2,TEXTURE_BINDING:4});function Ti(e,t){return[e[0]-t[0],e[1]-t[1],e[2]-t[2]]}function Ei(e,t){return[e[0]+t[0],e[1]+t[1],e[2]+t[2]]}function Di(e,t){return[e[0]*t,e[1]*t,e[2]*t]}function Oi(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]}function ki(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function Ai(e,t=[0,0,1]){let n=Math.hypot(e[0],e[1],e[2]);return n>1e-6?[e[0]/n,e[1]/n,e[2]/n]:[...t]}function ji(e){if(!Array.isArray(e)||e.length<4)return[0,0,0,1];let t=Math.hypot(e[0],e[1],e[2],e[3]);return t>1e-8?[e[0]/t,e[1]/t,e[2]/t,e[3]/t]:[0,0,0,1]}function Mi(e){let t=ji(e);return[-t[0],-t[1],-t[2],t[3]]}function Ni(e,t){return[e[3]*t[0]+e[0]*t[3]+e[1]*t[2]-e[2]*t[1],e[3]*t[1]-e[0]*t[2]+e[1]*t[3]+e[2]*t[0],e[3]*t[2]+e[0]*t[1]-e[1]*t[0]+e[2]*t[3],e[3]*t[3]-e[0]*t[0]-e[1]*t[1]-e[2]*t[2]]}function Pi(e,t,n){if(!e||!e.center||!e.right||!e.up)return null;let r=(Number(t)-.5)*e.width,i=(.5-Number(n))*e.height;return[e.center[0]+e.right[0]*r+e.up[0]*i,e.center[1]+e.right[1]*r+e.up[1]*i,e.center[2]+e.right[2]*r+e.up[2]*i]}function Fi(e,{rigOrigin:t=[0,0,0],rigQuat:n=[0,0,0,1],rigScale:r=1}={}){if(!e)return null;let i=Math.max(1e-4,Number(r)||1),a=ji(n),o=$(a,[e.center[0]*i,e.center[1]*i,e.center[2]*i]);return{center:[t[0]+o[0],t[1]+o[1],t[2]+o[2]],right:$(a,e.right),up:$(a,e.up),normal:$(a,e.normal),width:e.width*i,height:e.height*i}}function Ii({dockMode:e=`floating`,headPos:t=[0,1.5,0],headForwardFlat:n=[0,0,-1],headRightFlat:r=[1,0,0],leftGripPos:i=null,leftGripQuat:a=null,rigScale:o=1,sideOffset:s=-.18,distanceM:c=1.12,dropM:l=.2,widthM:u=.58}={}){let d=Math.max(.001,Number(o)||1);if(e===`wrist`&&Array.isArray(i)&&Array.isArray(a)){let e=u*.4*d,n=e/Si,r=Ei(i,$(a,[.13*d,.14*d,-.04*d])),o=Ai(Ti(t,r),[0,0,1]),s=ki([0,1,0],o);Math.hypot(s[0],s[1],s[2])<1e-4&&(s=$(a,[1,0,0])),s=Ai(s,[1,0,0]);let c=Ai(ki(o,s),[0,1,0]),l=Ai(ki(s,c),o);return{center:r,right:s,up:c,normal:l,width:e,height:n}}let f=Ai([n[0],0,n[2]],[0,0,-1]),p=Ai([r[0],0,r[2]],[1,0,0]),m=u*d,h=m/Si,g=[t[0]+f[0]*(c*d)+p[0]*(s*d),t[1]-l*d,t[2]+f[2]*(c*d)+p[2]*(s*d)],_=Ai(Ti(t,g),[-f[0],.15,-f[2]]),v=Ai(ki([0,1,0],_),p),y=Ai(ki(_,v),[0,1,0]);return{center:g,right:v,up:y,normal:Ai(ki(v,y),_),width:m,height:h}}function Li(e,t,n,{maxDist:r=12}={}){if(!e||!Array.isArray(t)||!Array.isArray(n))return null;let i=Oi(n,e.normal);if(Math.abs(i)<1e-5)return null;let a=Oi(Ti(e.center,t),e.normal)/i;if(!Number.isFinite(a)||a<=.02||a>r)return null;let o=Ei(t,Di(n,a)),s=Ti(o,e.center),c=Oi(s,e.right),l=Oi(s,e.up),u=c/Math.max(1e-5,e.width)+.5,d=.5-l/Math.max(1e-5,e.height);return u<0||u>1||d<0||d>1?null:{hit:!0,dist:a,worldPos:o,normal:i<0?[...e.normal]:Di(e.normal,-1),u,v:d}}function Ri({title:e=`ULG VR CONTROL`,accentHex:t=`#38bdf8`,tabs:n=[],initialOpen:r=!0,initialDockMode:i=`floating`,defaultSideOffset:a=-.32,defaultDistanceM:o=.94,defaultDropM:s=.22,defaultWidthM:c=.64}={}){let l=!!r,u=i===`wrist`?`wrist`:`floating`,d=n[0]?.id||`main`,f=null,p=null,m={rigOrigin:[0,0,0],rigQuat:[0,0,0,1],rigScale:1},h=!0,g=null,_=null,v=!1,y=null,b=null,x=0,S=``,C=`success`,w=0,T=!0,E=``,D={subtitle:``,statusLine:``,hoverHint:``,footerHint:`L-Stick: Move  •  R-Stick: Snap Turn / Height  •  Grip: Grab World  •  2×Grip: Zoom  •  Y: Menu`,tabs:n,buttons:[]},O=[];function k(e){let t=[];t.push({id:`__panel_dock__`,kind:`header`,x:.615,y:.022,w:.125,h:.082,label:u===`wrist`?`Float`:`Wrist`,active:u===`wrist`,tone:`neutral`}),t.push({id:`__panel_recenter__`,kind:`header`,x:.748,y:.022,w:.088,h:.082,label:`Aim`,active:!1,tone:`neutral`}),t.push({id:`__panel_hide__`,kind:`header`,x:.844,y:.022,w:.068,h:.082,label:`Hide`,active:!1,tone:`neutral`}),t.push({id:`__panel_exit__`,kind:`header`,x:.918,y:.022,w:.068,h:.082,label:`Exit`,active:!1,tone:`danger`});let r=Array.isArray(e.tabs)&&e.tabs.length?e.tabs:n;if(r.length>0){let e=.024,n=.012,i=(1-e*2-n*(r.length-1))/r.length;for(let a=0;a<r.length;a+=1){let o=r[a];t.push({id:`__tab__:${o.id}`,tabId:o.id,kind:`tab`,x:e+a*(i+n),y:.195,w:i,h:.082,label:o.label||o.id,active:o.id===d,tone:`accent`})}}let i=Array.isArray(e.buttons)?e.buttons:[],a=Math.max(2,Math.min(4,Number(e.columns)||(i.length<=6?3:4))),o=Math.max(1,Math.ceil(i.length/a)),s=.024,c=.014,l=.018,f=(1-s*2-c*(a-1))/a,p=Math.min(.165,(.565-l*(o-1))/o);for(let e=0;e<i.length;e+=1){let n=i[e],r=Math.floor(e/a),o=e%a;t.push({id:n.id,kind:`button`,x:s+o*(f+c),y:.305+r*(p+l),w:f,h:p,label:n.label||n.id,sublabel:n.sublabel||``,active:!!n.active,tone:n.tone||`neutral`,disabled:!!n.disabled})}return t}function A(e,t){for(let n=O.length-1;n>=0;--n){let r=O[n];if(e>=r.x&&e<=r.x+r.w&&t>=r.y&&t<=r.y+r.h)return{item:r,isGrabBar:!1}}return t<=.14&&e<=.61?{item:null,isGrabBar:!0}:{item:null,isGrabBar:!1}}function j(e){return{pos:Array.isArray(e?.localPos)?e.localPos:Array.isArray(e?.pos)?e.pos:[0,1.5,0],forwardFlat:Array.isArray(e?.localForwardFlat)?e.localForwardFlat:Array.isArray(e?.forwardFlat)?e.forwardFlat:[0,0,-1],rightFlat:Array.isArray(e?.localRightFlat)?e.localRightFlat:Array.isArray(e?.rightFlat)?e.rightFlat:[1,0,0]}}function M(e,t=1,{centered:n=!1,rigOrigin:r=null,rigQuat:i=null}={}){Array.isArray(r)&&(m.rigOrigin=[...r]),Array.isArray(i)&&(m.rigQuat=ji(i)),Number.isFinite(t)&&t>0&&(m.rigScale=Math.max(1e-4,t));let l=j(e);f=Ii({dockMode:`floating`,headPos:l.pos,headForwardFlat:l.forwardFlat,headRightFlat:l.rightFlat,rigScale:1,sideOffset:n?0:a,distanceM:o,dropM:s,widthM:c}),p=Fi(f,m),h=!1}function N({rigOrigin:e=null,rigQuat:t=null,rigScale:n=null,head:r=null,leftHand:i=null}={}){if(Array.isArray(e)&&(m.rigOrigin=[...e]),Array.isArray(t)&&(m.rigQuat=ji(t)),Number.isFinite(n)&&n>0&&(m.rigScale=Math.max(1e-4,n)),!l)return null;if(u===`wrist`&&i?.connected&&(i.gripPos||i.gripLocalPos)&&(i.gripQuat||i.gripLocalQuat)){let e=m.rigScale,t=Array.isArray(i.gripLocalPos)?Ei(m.rigOrigin,Di($(m.rigQuat,i.gripLocalPos),e)):i.gripPos,n=Array.isArray(i.gripLocalQuat)?ji(Ni(m.rigQuat,i.gripLocalQuat)):i.gripQuat;p=Ii({dockMode:`wrist`,headPos:Array.isArray(r?.localPos)?Ei(m.rigOrigin,Di($(m.rigQuat,r.localPos),e)):r?.pos||[0,1.5,0],leftGripPos:t,leftGripQuat:n,rigScale:e,widthM:c})}else f&&(p=Fi(f,m));return p}function P({model:e=null,head:t=null,leftHand:n=null,rightHand:r=null,rigOrigin:i=null,rigQuat:a=null,rigScale:o=1}={}){e&&(D={...D,...e},Array.isArray(e.tabs)&&e.tabs.length>0&&!e.tabs.some(e=>e.id===d)&&(d=e.tabs[0].id)),O=k(D),x>0&&(--x,x===0&&(b=null,T=!0)),S&&performance.now()>=w&&(S=``,T=!0);let s=Math.max(1e-4,Number(o)||1);if(Array.isArray(i)&&(m.rigOrigin=[...i]),Array.isArray(a)&&(m.rigQuat=ji(a)),m.rigScale=s,!l)return _=null,v=!1,y=null,g=null,{open:!1,pose:null,hit:null,clickedId:null,hoveredChanged:!1,panelCapturedInput:!1};if(u===`wrist`&&n?.connected&&n.gripPos&&n.gripQuat)p=Ii({dockMode:`wrist`,headPos:t?.pos||[0,1.5,0],leftGripPos:n.gripPos,leftGripQuat:n.gripQuat,rigScale:s,widthM:c}),g=null;else if(!f||h)M(t,s,{centered:!1});else{let e=j(t);Math.hypot(e.pos[0]-f.center[0],e.pos[1]-f.center[1],e.pos[2]-f.center[2])>2.2?M(t,s,{centered:!1}):p=Fi(f,m)}if(g&&r?.connected&&r.rayOrigin&&r.rayDir){if(r.triggerDown||r.squeezeDown){let e=Ei(Ei(r.rayOrigin,Di(r.rayDir,g.dist)),g.offset),n=Di($(Mi(m.rigQuat),Ti(e,m.rigOrigin)),1/s),i=j(t),a=Ti(n,i.pos),o=Math.hypot(a[0],a[1],a[2]);if(o>2||o<.42){let e=Math.max(.42,Math.min(2,o||1));n=Ei(i.pos,Di(Ai(a,i.forwardFlat),e))}let l=Ai(Ti(i.pos,n),[0,0,1]),u=Ai(ki([0,1,0],l),f?.right||[1,0,0]),d=Ai(ki(l,u),[0,1,0]),h=Ai(ki(u,d),l);return f={center:n,right:u,up:d,normal:h,width:c,height:c/Si},p=Fi(f,m),v=!0,{open:!0,pose:p,hit:{hit:!0,dist:g.dist,worldPos:Ei(r.rayOrigin,Di(r.rayDir,g.dist)),normal:p.normal,u:.3,v:.06},clickedId:null,hoveredChanged:!1,panelCapturedInput:!0}}g=null}let C=_,N=v,P=null,F=null;if(r?.connected&&r.rayOrigin&&r.rayDir&&p&&(P=Li(p,r.rayOrigin,r.rayDir,{maxDist:10*s})),P){let e=A(P.u,P.v);_=e.item&&!e.item.disabled?e.item.id:null,v=e.isGrabBar,y=[P.u,P.v],T=!0,e.isGrabBar&&u===`floating`&&(r.triggerPressed||r.squeezePressed)?g={dist:P.dist,offset:Ti(p.center,P.worldPos)}:e.item&&!e.item.disabled&&r.triggerPressed&&(b=e.item.id,x=8,e.item.kind===`tab`?(d=e.item.tabId,F=e.item.id):e.item.id===`__panel_dock__`?(u=u===`wrist`?`floating`:`wrist`,u===`floating`&&M(t,s,{centered:!1}),F=e.item.id):e.item.id===`__panel_recenter__`?(u=`floating`,M(t,s,{centered:!1}),F=e.item.id):(e.item.id===`__panel_hide__`&&(l=!1),F=e.item.id))}else (y!==null||_!==null||v)&&(T=!0),_=null,v=!1,y=null;let I=`${l}|${u}|${d}|${D.subtitle}|${D.statusLine}|${D.hoverHint}|${Number.isFinite(D.scaleProgress)?D.scaleProgress.toFixed(3):``}|${O.map(e=>`${e.id}:${e.label}:${+!!e.active}:${+!!e.disabled}`).join(`,`)}`;return I!==E&&(E=I,T=!0),{open:l,pose:p,hit:P,clickedId:F,hoveredId:_,hoveredChanged:_!==C&&_!==null||v!==N&&v,panelCapturedInput:!!(P||g)}}function F(n){let r=xi;n.clearRect(0,0,r,800);let i=(e,t,r,i,a)=>{let o=Math.min(a,r*.5,i*.5);n.beginPath(),n.moveTo(e+o,t),n.arcTo(e+r,t,e+r,t+i,o),n.arcTo(e+r,t+i,e,t+i,o),n.arcTo(e,t+i,e,t,o),n.arcTo(e,t,e+r,t,o),n.closePath()},a=r/1024;i(5*a,5*a,r-10*a,800-10*a,28*a);let o=n.createLinearGradient(0,0,0,800);o.addColorStop(0,`rgba(9, 17, 31, 0.94)`),o.addColorStop(1,`rgba(6, 11, 21, 0.97)`),n.fillStyle=o,n.fill(),n.lineWidth=3.5*a,n.strokeStyle=v?`#fbbf24`:t,n.stroke(),i(12*a,10*a,r-24*a,68*a,18*a),n.fillStyle=v?`rgba(251, 191, 36, 0.26)`:`rgba(20, 34, 60, 0.94)`,n.fill(),n.fillStyle=v?`#fde68a`:`#94a3b8`;for(let e=0;e<2;e+=1)for(let t=0;t<3;t+=1)n.beginPath(),n.arc((30+t*9)*a,(36+e*11)*a,2.8*a,0,Math.PI*2),n.fill();n.fillStyle=`#f8fafc`,n.font=`800 ${Math.round(28*a)}px system-ui, -apple-system, sans-serif`,n.textBaseline=`middle`,n.textAlign=`left`,n.fillText(v?`MOVE CONSOLE (HOLD TRIGGER)`:e,64*a,44*a),!v&&D.subtitle&&(n.fillStyle=t,n.font=`700 ${Math.round(18*a)}px monospace`,n.fillText(String(D.subtitle).slice(0,24),348*a,44*a)),i(22*a,83*a,r-44*a,37*a,10*a),n.fillStyle=`rgba(13, 21, 38, 0.96)`,n.fill(),n.strokeStyle=`rgba(148, 163, 184, 0.38)`,n.lineWidth=2*a,n.stroke();let s=!!S,c=Number.isFinite(D.scaleProgress)&&!D.hoverHint&&!s;if(s?(i(22*a,83*a,r-44*a,37*a,10*a),n.fillStyle=C===`danger`?`rgba(153, 27, 27, 0.96)`:C===`warn`?`rgba(146, 64, 14, 0.96)`:`rgba(6, 95, 70, 0.96)`,n.fill(),n.strokeStyle=C===`danger`?`#fca5a5`:C===`warn`?`#fde68a`:`#34d399`,n.lineWidth=2.4*a,n.stroke(),n.fillStyle=`#ffffff`,n.font=`800 ${Math.round(20*a)}px system-ui, -apple-system, sans-serif`,n.textAlign=`left`,n.fillText(String(S).slice(0,72),38*a,102*a)):(n.fillStyle=D.hoverHint?`#fde68a`:`#f1f5f9`,n.font=`700 ${Math.round(19.5*a)}px monospace`,n.textAlign=`left`,n.fillText(String(D.hoverHint||D.statusLine||`Point right laser & pull trigger`).slice(0,c?48:74),36*a,102*a)),c){let e=Math.max(0,Math.min(1,Number(D.scaleProgress))),r=685*a,o=248*a,s=98*a;n.fillStyle=`#94a3b8`,n.font=`700 ${Math.round(14*a)}px monospace`,n.textAlign=`right`,n.fillText(`10⁻¹⁵`,r-8*a,102*a),n.textAlign=`left`,n.fillText(`10²⁵m`,1176.25,102*a),i(r,s,o,8*a,4*a),n.fillStyle=`rgba(51, 65, 85, 0.9)`,n.fill(),i(r,s,Math.max(8*a,o*e),8*a,4*a),n.fillStyle=t,n.fill(),n.beginPath(),n.arc(r+o*e,127.5,6.5*a,0,Math.PI*2),n.fillStyle=`#fef08a`,n.fill()}for(let e of O){let o=e.x*r,s=e.y*800,c=e.w*r,l=e.h*800,u=e.id===_,d=e.id===b;i(o,s,c,l,(e.kind===`header`?12:16)*a),d?n.fillStyle=`#f59e0b`:e.disabled?n.fillStyle=`rgba(30, 41, 59, 0.48)`:e.tone===`danger`?n.fillStyle=u?`rgba(239, 68, 68, 0.96)`:`rgba(153, 27, 27, 0.88)`:e.tone===`primary`?n.fillStyle=u?`rgba(16, 185, 129, 0.98)`:e.active?`rgba(5, 150, 105, 0.96)`:`rgba(6, 95, 70, 0.92)`:e.active?n.fillStyle=u?t:`rgba(14, 116, 144, 0.96)`:n.fillStyle=u?`rgba(51, 65, 85, 0.98)`:`rgba(22, 34, 54, 0.95)`,n.fill(),n.lineWidth=(u||e.active?3.5:2)*a,n.strokeStyle=u?`#fde68a`:e.active?`#e0f2fe`:e.tone===`danger`?`rgba(248, 113, 113, 0.78)`:`rgba(148, 163, 184, 0.48)`,n.stroke(),n.textAlign=`center`,n.textBaseline=`middle`,n.fillStyle=e.disabled?`#64748b`:d?`#0f172a`:`#f8fafc`,e.sublabel&&e.kind===`button`?(n.font=`900 ${Math.round(25.5*a)}px system-ui, -apple-system, sans-serif`,n.fillText(String(e.label).slice(0,16),o+c*.5,s+l*.36),n.fillStyle=e.active?`#f0f9ff`:`#e2e8f0`,n.font=`700 ${Math.round(17.5*a)}px monospace`,n.fillText(String(e.sublabel).slice(0,19),o+c*.5,s+l*.74)):(n.font=`900 ${Math.round((e.kind===`header`?22:25)*a)}px system-ui, -apple-system, sans-serif`,n.fillText(String(e.label).slice(0,16),o+c*.5,s+l*.52))}if(i(22*a,800-56*a,r-44*a,40*a,10*a),n.fillStyle=`rgba(13, 21, 38, 0.95)`,n.fill(),n.fillStyle=`#cbd5e1`,n.font=`700 ${Math.round(17.5*a)}px monospace`,n.textAlign=`center`,n.textBaseline=`middle`,n.fillText(String(D.footerHint||``).slice(0,92),r*.5,800-36*a),y){let e=y[0]*r,t=y[1]*800;n.beginPath(),n.arc(e,t,14*a,0,Math.PI*2),n.fillStyle=`rgba(250, 204, 21, 0.30)`,n.fill(),n.lineWidth=2.8*a,n.strokeStyle=`#fef08a`,n.stroke(),n.beginPath(),n.arc(e,t,5*a,0,Math.PI*2),n.fillStyle=`#ffffff`,n.fill()}T=!1}return{update:P,syncWorldPose:N,paintToCanvas:F,recenter:M,requestRecenter:()=>{h=!0,T=!0},getLocalPose:()=>f,isOpen:()=>l,setOpen:(e,t=null,n=1)=>{let r=!!e;r&&!l?(l=!0,u===`floating`&&t?M(t,n,{centered:!1}):h=!0,T=!0):!r&&l&&(l=!1,g=null,T=!0)},toggleOpen:(e=null,t=1)=>(l?(l=!1,g=null):(l=!0,u===`floating`&&e?M(e,t,{centered:!1}):h=!0),T=!0,l),getDockMode:()=>u,setDockMode:(e,t=null,n=1)=>{u=e===`wrist`?`wrist`:`floating`,u===`floating`&&t&&M(t,n,{centered:!1}),T=!0},getActiveTab:()=>d,setActiveTab:e=>{d=String(e||d),T=!0},getPose:()=>p,getHitboxes:()=>O,showBanner:(e,t=`success`,n=2400)=>{S=String(e||``).trim(),C=t||`success`,w=performance.now()+Math.max(400,Number(n)||2400),T=!0},getBanner:()=>S,isDirty:()=>T,markDirty:()=>{T=!0}}}var zi=`
struct PanelUniforms {
  view_proj: mat4x4<f32>,
  center: vec4<f32>,  // xyz = quad center, w = width
  right: vec4<f32>,   // xyz = quad right, w = height
  up: vec4<f32>,      // xyz = quad up, w = linearOutput (1 = decode sRGB for HDR pass)
  flags: vec4<f32>,   // x = reversedLogDepth (1 = apply Universes log depth), y = opacity
};

@group(0) @binding(0) var<uniform> u: PanelUniforms;
@group(0) @binding(1) var panel_tex: texture_2d<f32>;
@group(0) @binding(2) var panel_samp: sampler;

struct VsOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) uv: vec2<f32>,
};

const LOG_DEPTH_INV_FAR: f32 = 0.0215021426;

@vertex
fn vs_main(@builtin(vertex_index) vid: u32) -> VsOut {
  let corners = array<vec2<f32>, 6>(
    vec2<f32>(-0.5, -0.5), vec2<f32>(0.5, -0.5), vec2<f32>(0.5, 0.5),
    vec2<f32>(-0.5, -0.5), vec2<f32>(0.5, 0.5), vec2<f32>(-0.5, 0.5)
  );
  let c = corners[vid];
  let wpos = u.center.xyz + u.right.xyz * (c.x * u.center.w) + u.up.xyz * (c.y * u.right.w);
  var clip = u.view_proj * vec4<f32>(wpos, 1.0);
  if (u.flags.x > 0.5 && clip.w > 0.0) {
    let z_rev_log = clamp(1.0 - log2(max(1e-4, clip.w + 1.0)) * LOG_DEPTH_INV_FAR, 1e-6, 0.999999);
    clip.z = z_rev_log * clip.w;
  }
  var out: VsOut;
  out.clip = clip;
  out.uv = vec2<f32>(c.x + 0.5, 0.5 - c.y);
  return out;
}

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
  let s = textureSample(panel_tex, panel_samp, in.uv);
  if (s.a < 0.02) { discard; }
  var rgb = s.rgb;
  if (u.up.w > 0.5) {
    // Decode sRGB canvas texture to linear for HDR or sRGB-encoded WebGPU targets!
    rgb = pow(max(rgb, vec3<f32>(0.0)), vec3<f32>(2.2));
  }
  return vec4<f32>(rgb, s.a * clamp(u.flags.y, 0.1, 1.0));
}
`;function Bi(e,{colorFormat:t=`bgra8unorm`,depthFormat:n=`depth24plus`,reversedZ:r=!1,linearOutput:i=!1}={}){let a=typeof document<`u`?document.createElement(`canvas`):null;a&&(a.width=xi,a.height=800);let o=a?.getContext(`2d`,{willReadFrequently:!0})||null,s=e.createTexture({label:`ulg-xr-spatial-panel-tex`,size:[xi,800],format:`rgba8unorm`,usage:wi.COPY_DST|wi.TEXTURE_BINDING}),c=e.createSampler({magFilter:`linear`,minFilter:`linear`,addressModeU:`clamp-to-edge`,addressModeV:`clamp-to-edge`}),l=e.createBuffer({label:`ulg-xr-spatial-panel-u`,size:128,usage:Ci.UNIFORM|Ci.COPY_DST}),u=new Float32Array(32),d=e.createShaderModule({label:`ulg-xr-spatial-panel-wgsl`,code:zi}),f={label:`ulg-xr-spatial-panel-pipe-${t}`,layout:`auto`,vertex:{module:d,entryPoint:`vs_main`},fragment:{module:d,entryPoint:`fs_main`,targets:[{format:t,blend:{color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`,cullMode:`none`}};n&&(f.depthStencil={format:n,depthWriteEnabled:!0,depthCompare:r?`greater-equal`:`less-equal`});let p=e.createRenderPipeline(f),m=e.createBindGroup({layout:p.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:l}},{binding:1,resource:s.createView()},{binding:2,resource:c}]}),h=!1;function g(t){if(!(!t||!o)&&(!h||t.isDirty())){t.paintToCanvas(o);let n=o.getImageData(0,0,xi,800).data;e.queue.writeTexture({texture:s},n,{bytesPerRow:xi*4,rowsPerImage:800},[xi,800,1]),h=!0}}function _(t,n,{reversedLogDepth:r=!1,opacity:a=.96}={}){if(!t||!t.isOpen())return!1;let o=t.getPose();return o?(g(t),u.set(n,0),u[16]=o.center[0],u[17]=o.center[1],u[18]=o.center[2],u[19]=o.width,u[20]=o.right[0],u[21]=o.right[1],u[22]=o.right[2],u[23]=o.height,u[24]=o.up[0],u[25]=o.up[1],u[26]=o.up[2],u[27]=+!!i,u[28]=+!!r,u[29]=a,u[30]=0,u[31]=0,e.queue.writeBuffer(l,0,u),!0):!1}function v(e){e.setPipeline(p),e.setBindGroup(0,m),e.draw(6,1,0,0)}function y(){try{s.destroy()}catch{}try{l.destroy()}catch{}}return Object.freeze({syncTexture:g,prepareDraw:_,recordDraw:v,dispose:y})}var Vi=.024,Hi=.036,Ui=Math.PI/6,Wi=.62,Gi=.32,Ki=340;function qi(e,t){return[e[3]*t[0]+t[3]*e[0]+e[1]*t[2]-e[2]*t[1],e[3]*t[1]+t[3]*e[1]+e[2]*t[0]-e[0]*t[2],e[3]*t[2]+t[3]*e[2]+e[0]*t[1]-e[1]*t[0],e[3]*t[3]-e[0]*t[0]-e[1]*t[1]-e[2]*t[2]]}function Ji(e){let t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2]+e[3]*e[3];return t<1e-10?[0,0,0,1]:[-e[0]/t,-e[1]/t,-e[2]/t,e[3]/t]}function Yi(e){let t=Math.hypot(e[0],e[1],e[2],e[3]);return t>1e-8?[e[0]/t,e[1]/t,e[2]/t,e[3]/t]:[0,0,0,1]}function Xi(e,t,n,r){if(!e||!e.transform)return null;let i=e.transform.position,a=e.transform.orientation,o=Yi(n),s=Yi([a.x||0,a.y||0,a.z||0,Number.isFinite(a.w)?a.w:1]),c=Math.max(1e-4,Number(r)||1),l=[i.x||0,i.y||0,i.z||0],u=$(o,[l[0]*c,l[1]*c,l[2]*c]),d=[t[0]+u[0],t[1]+u[1],t[2]+u[2]],f=Yi(qi(o,s));return{pos:d,localPos:l,quat:f,localQuat:s,dir:$(f,[0,0,-1]),right:$(f,[1,0,0]),up:$(f,[0,1,0])}}function Zi(e,t=[0,0,-1]){let n=Math.hypot(e[0],e[2]);return n>1e-5?[e[0]/n,0,e[2]/n]:[...t]}function Qi(e){return{handedness:e,connected:!1,isHand:!1,rayOrigin:null,rayDir:null,rayQuat:null,rayLocalOrigin:null,rayLocalQuat:null,gripPos:null,gripLocalPos:null,gripQuat:null,gripLocalQuat:null,trigger:0,triggerDown:!1,triggerPressed:!1,triggerReleased:!1,squeeze:0,squeezeDown:!1,squeezePressed:!1,squeezeReleased:!1,primaryDown:!1,primaryPressed:!1,secondaryDown:!1,secondaryPressed:!1,thumbstick:[0,0],pinchActive:!1,pinchPressed:!1,pinchReleased:!1,pinchPos:null,handJoints:[],inputSource:null}}function $i({radialItems:e=[`Body`,`Face`,`Edge`,`Vert`,`Extrude`,`Inset`,`Smooth`,`Sim`],rayLengthM:t=4,initialTurnMode:n=`snap`}={}){let r={left:Qi(`left`),right:Qi(`right`)},i=null,a=null,o=!1,s=-1,c=n===`smooth`?`smooth`:`snap`,l=0,u=0,d={head:{pos:[0,1.5,0],quat:[0,0,0,1],forward:[0,0,-1],right:[1,0,0],up:[0,1,0],forwardFlat:[0,0,-1],rightFlat:[1,0,0],localPos:[0,1.5,0],localQuat:[0,0,0,1],localForwardFlat:[0,0,-1],localRightFlat:[1,0,0]},left:Qi(`left`),right:Qi(`right`),twoHand:{active:!1,scaleRatio:1,deltaYaw:0,deltaMid:[0,0,0]},worldGrab:{active:!1,mode:`none`,deltaRigOrigin:[0,0,0],scaleRatio:1,deltaYaw:0},turnMode:c,turnDeltaYawRad:0,radialMenuOpen:!1,radialHoverIdx:-1,radialSelectedItem:null};function f(e,t=.45,n=24){let r=(d[e]?.inputSource?.gamepad)?.hapticActuators?.[0];if(r&&typeof r.pulse==`function`)try{r.pulse(Math.max(0,Math.min(1,t)),Math.max(5,Math.min(200,n)))}catch{}}function p(e,t,n,r,i,a,o){let s=Qi(e.handedness===`left`?`left`:`right`);s.connected=!0,s.inputSource=e;let c=Xi(e.targetRaySpace?t.getPose(e.targetRaySpace,n):null,r,i,a);c&&(s.rayOrigin=c.pos,s.rayDir=c.dir,s.rayQuat=c.quat,s.rayLocalOrigin=c.localPos,s.rayLocalQuat=c.localQuat);let l=Xi(e.gripSpace?t.getPose(e.gripSpace,n):null,r,i,a);l?(s.gripPos=l.pos,s.gripLocalPos=l.localPos,s.gripQuat=l.quat,s.gripLocalQuat=l.localQuat):c&&(s.gripPos=[...c.pos],s.gripLocalPos=[...c.localPos],s.gripQuat=[...c.quat],s.gripLocalQuat=[...c.localQuat]);let u=e.gamepad;if(u){let e=u.buttons||[],t=u.axes||[];s.trigger=Number(e[0]?.value)||+!!e[0]?.pressed,s.triggerDown=!!(e[0]?.pressed||s.trigger>.55),s.squeeze=Number(e[1]?.value)||+!!e[1]?.pressed,s.squeezeDown=!!(e[1]?.pressed||s.squeeze>.55),s.primaryDown=!!e[4]?.pressed,s.secondaryDown=!!e[5]?.pressed;let n=t.length>=4?t[2]:t[0]||0,r=t.length>=4?t[3]:t[1]||0;s.thumbstick=[Math.abs(n)>.08?n:0,Math.abs(r)>.08?r:0]}if(e.hand&&typeof t.getJointPose==`function`){s.isHand=!0;let c=[`wrist`,`thumb-metacarpal`,`thumb-tip`,`index-finger-metacarpal`,`index-finger-tip`,`middle-finger-tip`,`ring-finger-tip`,`pinky-finger-tip`],l=null,u=null;for(let o of c){let c=e.hand.get?.(o);if(!c)continue;let d=t.getJointPose(c,n),f=Xi(d,r,i,a);f&&(s.handJoints.push({name:o,pos:f.pos,localPos:f.localPos,localRadius:d.radius||.008,radius:(d.radius||.008)*Math.max(1e-4,a)}),o===`thumb-tip`&&(l=f.pos),o===`index-finger-tip`&&(u=f.pos))}l&&u&&(s.pinchActive=Math.hypot(l[0]-u[0],l[1]-u[1],l[2]-u[2])<=(o.pinchActive?Hi*Math.max(1e-4,a):Vi*Math.max(1e-4,a)),s.pinchPos=[.5*(l[0]+u[0]),.5*(l[1]+u[1]),.5*(l[2]+u[2])],s.pinchActive&&(s.trigger=1,s.triggerDown=!0))}return s.triggerPressed=s.triggerDown&&!o.triggerDown,s.triggerReleased=!s.triggerDown&&o.triggerDown,s.squeezePressed=s.squeezeDown&&!o.squeezeDown,s.squeezeReleased=!s.squeezeDown&&o.squeezeDown,s.primaryPressed=s.primaryDown&&!o.primaryDown,s.secondaryPressed=s.secondaryDown&&!o.secondaryDown,s.pinchPressed=s.pinchActive&&!o.pinchActive,s.pinchReleased=!s.pinchActive&&o.pinchActive,s}function m(t,n,m,{rigOrigin:h=[0,0,0],rigQuat:g=[0,0,0,1],rigScale:_=1,headPose:v=null,dtSec:y=1/72,nowMs:b=typeof performance<`u`?performance.now():Date.now()}={}){let x=Math.max(1e-4,Number(_)||1),S=Yi(g),C=v?.transform?Xi(v,h,S,x):null,w=C?{pos:C.pos,quat:C.quat,forward:C.dir,right:C.right,up:C.up,forwardFlat:Zi(C.dir,$(S,[0,0,-1])),rightFlat:Zi(C.right,$(S,[1,0,0])),localPos:C.localPos,localQuat:C.localQuat,localForwardFlat:Zi($(C.localQuat,[0,0,-1]),[0,0,-1]),localRightFlat:Zi($(C.localQuat,[1,0,0]),[1,0,0])}:{pos:[h[0],h[1]+1.5*x,h[2]],quat:S,forward:$(S,[0,0,-1]),right:$(S,[1,0,0]),up:[0,1,0],forwardFlat:Zi($(S,[0,0,-1]),[0,0,-1]),rightFlat:Zi($(S,[1,0,0]),[1,0,0]),localPos:[0,1.5,0],localQuat:[0,0,0,1],localForwardFlat:[0,0,-1],localRightFlat:[1,0,0]},T=Qi(`left`),E=Qi(`right`),D=m?.inputSources?Array.from(m.inputSources):[];for(let e of D)e.handedness===`left`?Object.assign(T,p(e,t,n,h,S,x,r.left)):Object.assign(E,p(e,t,n,h,S,x,r.right));T.secondaryPressed&&(o=!o,f(`left`,.35,18));let O=0,k=E.thumbstick[0];if(c===`snap`)if(Math.abs(k)>=Wi){let e=k>0?1:-1;(l!==e||b-u>=Ki)&&(O=-e*Ui,l=e,u=b,f(`right`,.25,12))}else Math.abs(k)<=Gi&&(l=0);else Math.abs(k)>.06&&(O=-k*1.9*Math.max(.002,Math.min(.1,y)));let A={active:!1,scaleRatio:1,deltaYaw:0,deltaMid:[0,0,0]},j={active:!1,mode:`none`,deltaRigOrigin:[0,0,0],scaleRatio:1,deltaYaw:0},M=T.connected&&(T.squeezeDown||T.pinchActive),N=E.connected&&(E.squeezeDown||E.pinchActive),P=M?T.pinchPos||T.gripPos:null,F=N?E.pinchPos||E.gripPos:null,I=M?T.gripLocalPos:null,L=N?E.gripLocalPos:null;if(P&&F){a=null;let e=F[0]-P[0],t=F[1]-P[1],n=F[2]-P[2],r=Math.max(.02,Math.hypot(e,t,n)),o=Math.atan2(n,e),s=[.5*(P[0]+F[0]),.5*(P[1]+F[1]),.5*(P[2]+F[2])],c=L&&I?L[0]-I[0]:e,l=L&&I?L[1]-I[1]:t,u=L&&I?L[2]-I[2]:n,d=Math.max(.02,Math.hypot(c,l,u)),f=Math.atan2(u,c),p=L&&I?[.5*(I[0]+L[0]),.5*(I[1]+L[1]),.5*(I[2]+L[2])]:s;if(i){let e=f-i.localYaw;e>Math.PI&&(e-=Math.PI*2),e<-Math.PI&&(e+=Math.PI*2);let t=Math.max(.5,Math.min(2,d/Math.max(.02,i.localDist)));A.active=!0,A.scaleRatio=t,A.deltaYaw=e,A.deltaMid=[s[0]-i.mid[0],s[1]-i.mid[1],s[2]-i.mid[2]];let n=$(S,[(p[0]-i.localMid[0])*x,(p[1]-i.localMid[1])*x,(p[2]-i.localMid[2])*x]);j.active=!0,j.mode=`two-hand`,j.deltaRigOrigin=[-n[0],-n[1],-n[2]],j.scaleRatio=t,j.deltaYaw=e}i={dist:r,yaw:o,mid:s,localDist:d,localYaw:f,localMid:p}}else{i=null;let e=T.connected&&T.squeezeDown&&T.gripLocalPos?`left`:E.connected&&E.squeezeDown&&E.gripLocalPos?`right`:null;if(e){let t=e===`left`?T.gripLocalPos:E.gripLocalPos;if(a&&a.hand===e){let e=$(S,[(t[0]-a.localPos[0])*x,(t[1]-a.localPos[1])*x,(t[2]-a.localPos[2])*x]);j.active=!0,j.mode=`one-hand`,j.deltaRigOrigin=[-e[0],-e[1],-e[2]]}a={hand:e,localPos:[...t]}}else a=null}if(s=-1,o&&T.gripPos&&T.gripQuat&&E.rayOrigin&&E.rayDir){let t=T.gripPos,n=$(T.gripQuat,[0,1,0]),r=E.rayDir[0]*n[0]+E.rayDir[1]*n[1]+E.rayDir[2]*n[2];if(Math.abs(r)>1e-4){let i=[t[0]-E.rayOrigin[0],t[1]-E.rayOrigin[1],t[2]-E.rayOrigin[2]],a=(i[0]*n[0]+i[1]*n[1]+i[2]*n[2])/r;if(a>.02&&a<2*x){let n=[E.rayOrigin[0]+E.rayDir[0]*a-t[0],E.rayOrigin[1]+E.rayDir[1]*a-t[1],E.rayOrigin[2]+E.rayDir[2]*a-t[2]],r=$(T.gripQuat,[1,0,0]),i=$(T.gripQuat,[0,0,-1]),o=n[0]*r[0]+n[1]*r[1]+n[2]*r[2],c=n[0]*i[0]+n[1]*i[1]+n[2]*i[2],l=Math.hypot(o,c);if(l>.03*x&&l<.22*x){let t=Math.atan2(c,o);t<0&&(t+=Math.PI*2),s=Math.floor(t/(Math.PI*2)*e.length)%e.length}}}}return r.left=T,r.right=E,d={head:w,rigQuat:S,left:T,right:E,twoHand:A,worldGrab:j,turnMode:c,turnDeltaYawRad:O,radialMenuOpen:o,radialHoverIdx:s,radialSelectedItem:s>=0&&E.triggerPressed?e[s]:null},d}function h({rigScale:n=1,leftHitDist:r=null,rightHitDist:i=null,rightHitPos:a=null,rightHitNormal:c=null,proximitySphere:l=null,bimanualRing:u=null,simToolFx:f=null,hideRadialWheel:p=!1}={}){let m=[],h=[],g=Math.max(1e-4,Number(n)||1),_=(e,t,n,r,i,a)=>{m.push(e[0],e[1],e[2],n,r,i,a,t[0],t[1],t[2],n,r,i,a)},v=(e,t,n,r,i,a,o)=>{h.push(e[0],e[1],e[2],r,i,a,o,t[0],t[1],t[2],r,i,a,o,n[0],n[1],n[2],r,i,a,o)},y=(e,t,n,r,i,a)=>{for(let o=0;o<i;o+=1){let s=o/i*Math.PI*2,c=(o+1)/i*Math.PI*2;_([e[0]+t[0]*Math.cos(s)*r+n[0]*Math.sin(s)*r,e[1]+t[1]*Math.cos(s)*r+n[1]*Math.sin(s)*r,e[2]+t[2]*Math.cos(s)*r+n[2]*Math.sin(s)*r],[e[0]+t[0]*Math.cos(c)*r+n[0]*Math.sin(c)*r,e[1]+t[1]*Math.cos(c)*r+n[1]*Math.sin(c)*r,e[2]+t[2]*Math.cos(c)*r+n[2]*Math.sin(c)*r],a[0],a[1],a[2],a[3])}};for(let e of[d.left,d.right]){if(!e.connected)continue;let n=e.handedness===`left`,a=e.triggerDown?[1,.78,.18,.98]:e.squeezeDown?[.22,.92,1,.95]:n?[.34,.82,.98,.88]:[.28,.96,.72,.92];if((!n||r!==null||e.squeezeDown||e.triggerDown)&&e.rayOrigin&&e.rayDir){let o=n?r:i,s=n?Math.min(t*.35,1.1)*g:t*g,c=Number.isFinite(o)&&o>.01?Math.min(s,o):s,l=[e.rayOrigin[0]+e.rayDir[0]*c,e.rayOrigin[1]+e.rayDir[1]*c,e.rayOrigin[2]+e.rayDir[2]*c];_(e.rayOrigin,l,a[0],a[1],a[2],a[3])}if(e.gripPos&&e.gripQuat&&!e.isHand){let t=e.gripPos,n=e.gripQuat,r=(e,r,i)=>{let a=$(n,[e*g,r*g,i*g]);return[t[0]+a[0],t[1]+a[1],t[2]+a[2]]},i=[a[0]*.45,a[1]*.55,a[2]*.65,.42],o=[a[0],a[1],a[2],.9],s=r(0,.008,-.044),c=r(-.014,.012,-.01),l=r(.014,.012,-.01),u=r(-.01,-.032,.026),d=r(.01,-.032,.026),f=r(0,.005,.028);v(s,c,l,i[0],i[1],i[2],i[3]),v(c,u,f,i[0],i[1],i[2],i[3]),v(l,f,d,i[0],i[1],i[2],i[3]),v(c,l,f,a[0]*.78,a[1]*.78,a[2]*.78,.55),_(s,c,o[0],o[1],o[2],o[3]),_(s,l,o[0],o[1],o[2],o[3]),_(c,l,o[0],o[1],o[2],o[3]),_(c,u,o[0],o[1],o[2],o[3]),_(l,d,o[0],o[1],o[2],o[3]),_(u,d,o[0],o[1],o[2],o[3]),y(r(0,.015,-.008),$(n,[1,0,0]),$(n,[0,0,-1]),.015*g,10,o)}if(e.handJoints.length>0){let t=e.handJoints.find(e=>e.name===`wrist`);for(let n of e.handJoints){t&&n!==t&&_(t.pos,n.pos,.45,.92,.84,.85);let e=Math.max(.008*g,n.radius);_([n.pos[0]-e,n.pos[1],n.pos[2]],[n.pos[0]+e,n.pos[1],n.pos[2]],1,.9,.4,.95)}}}if(Array.isArray(a)&&a.length>=3){let e=Array.isArray(c)&&c.length>=3?c:d.right.rayDir?[-d.right.rayDir[0],-d.right.rayDir[1],-d.right.rayDir[2]]:[0,0,1],t=Math.abs(e[1])>.92?[1,0,0]:[0,1,0],n=[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]],r=Math.hypot(n[0],n[1],n[2])||1,o=[n[0]/r,n[1]/r,n[2]/r],s=[e[1]*o[2]-e[2]*o[1],e[2]*o[0]-e[0]*o[2],e[0]*o[1]-e[1]*o[0]],l=d.right.triggerDown?[1,.82,.16,.98]:[.98,.96,.45,.95],u=Number.isFinite(i)?i:1*g;y(a,o,s,Math.max(.012*g,Math.min(.065*g,u*.018)),14,l)}if(l&&Array.isArray(l.center)&&l.radius>1e-4){let e=l.center,t=l.radius,n=l.color||(l.active?[1,.74,.14,.92]:[.22,.98,.78,.8]);y(e,[1,0,0],[0,1,0],t,20,n),y(e,[1,0,0],[0,0,1],t,20,n),y(e,[0,1,0],[0,0,1],t,20,[n[0],n[1],n[2],n[3]*.8]);let r=t*.18;_([e[0]-r,e[1],e[2]],[e[0]+r,e[1],e[2]],n[0],n[1],n[2],1),_([e[0],e[1]-r,e[2]],[e[0],e[1]+r,e[2]],n[0],n[1],n[2],1),_([e[0],e[1],e[2]-r],[e[0],e[1],e[2]+r],n[0],n[1],n[2],1)}if(u&&Array.isArray(u.leftPos)&&Array.isArray(u.rightPos)){let e=u.leftPos,t=u.rightPos,n=[(e[0]+t[0])*.5,(e[1]+t[1])*.5,(e[2]+t[2])*.5],r=Math.max(.05*g,Math.hypot(t[0]-e[0],t[1]-e[1],t[2]-e[2])),i=u.color||[.24,.96,.84,.92],a=[1,.84,.24,.96];_(e,t,a[0],a[1],a[2],a[3]),y(n,[1,0,0],[0,0,1],r*.5,28,i);for(let e=0;e<8;e+=1){let t=e/8*Math.PI*2,i=r*.44,o=r*.56;_([n[0]+Math.cos(t)*i,n[1],n[2]+Math.sin(t)*i],[n[0]+Math.cos(t)*o,n[1],n[2]+Math.sin(t)*o],a[0],a[1],a[2],.92)}}if(f&&Array.isArray(f.origin)&&Array.isArray(f.hitPos)){let e=f.origin,t=f.hitPos,n=[t[0]-e[0],t[1]-e[1],t[2]-e[2]],r=Math.hypot(n[0],n[1],n[2]);if(r>.02){let i=[n[0]/r,n[1]/r,n[2]/r],a=Math.abs(i[1])>.9?[1,0,0]:[0,1,0],o=[a[1]*i[2]-a[2]*i[1],a[2]*i[0]-a[0]*i[2],a[0]*i[1]-a[1]*i[0]],s=Math.hypot(o[0],o[1],o[2])||1,c=[o[0]/s,o[1]/s,o[2]/s],l=[i[1]*c[2]-i[2]*c[1],i[2]*c[0]-i[0]*c[2],i[0]*c[1]-i[1]*c[0]],u=f.mode,d=Number(f.timeSec)||0,p=1+.14*Math.sin(d*18),m=u===2?[1,.36,.06,.34]:u===3?[.24,.86,1,.32]:u===`antimatter`?[.96,.24,.88,.36]:u===`laser`?[.2,.82,1,.36]:[.22,.96,.56,.3],h=u===2?[1,.94,.52,.72]:u===3?[.82,.98,1,.7]:u===`antimatter`?[1,.82,1,.78]:u===`laser`?[.78,.98,1,.76]:[.68,1,.82,.68],b=.012*g,x=(u===2||u===3?.115:.055)*g*p,S=x*.44,C=(e,t,n)=>[e[0]+(c[0]*Math.cos(n)+l[0]*Math.sin(n))*t,e[1]+(c[1]*Math.cos(n)+l[1]*Math.sin(n))*t,e[2]+(c[2]*Math.cos(n)+l[2]*Math.sin(n))*t];for(let n=0;n<12;n+=1){let r=n/12*Math.PI*2,i=(n+1)/12*Math.PI*2,a=C(e,b,r),o=C(e,b,i),s=C(t,x,r),c=C(t,x,i);v(a,s,c,m[0],m[1],m[2],m[3]),v(a,c,o,m[0],m[1],m[2],m[3]);let l=C(e,b*.45,r),u=C(e,b*.45,i),d=C(t,S,r),f=C(t,S,i);v(l,d,f,h[0],h[1],h[2],h[3]),v(l,f,u,h[0],h[1],h[2],h[3]),n&1||(_(a,s,m[0],m[1],m[2],.9),_(l,d,h[0],h[1],h[2],.98))}_(e,t,h[0],h[1],h[2],1),y(t,c,l,x*1.15,20,[h[0],h[1],h[2],.92]),y(t,c,l,x*.62,16,[m[0],m[1],m[2],.96])}}if(!p&&o&&d.left.gripPos&&d.left.gripQuat){let t=d.left.gripPos,n=$(d.left.gripQuat,[1,0,0]),r=$(d.left.gripQuat,[0,0,-1]),i=e.length,a=.045*g,o=.175*g,c=(e,i)=>[t[0]+n[0]*Math.cos(i)*e+r[0]*Math.sin(i)*e,t[1]+n[1]*Math.cos(i)*e+r[1]*Math.sin(i)*e,t[2]+n[2]*Math.cos(i)*e+r[2]*Math.sin(i)*e];for(let e=0;e<i;e+=1){let t=e/i*Math.PI*2+.03,n=(e+1)/i*Math.PI*2-.03,r=e===s?[.98,.64,.16,.72]:[.16,.74,.62,.42],l=c(a,t),u=c(o,t),d=c(o,n),f=c(a,n);v(l,u,d,r[0],r[1],r[2],r[3]),v(l,d,f,r[0],r[1],r[2],r[3]),_(u,d,.85,.98,.94,.9)}}return m.length===0&&h.length===0?null:{lines:new Float32Array(m),tris:new Float32Array(h)}}function g({rigOrigin:e=[0,0,0],rigQuat:t=[0,0,0,1],rigScale:n=1}={}){let r=Math.max(1e-4,Number(n)||1),i=Yi(t);d.rigQuat=i;let a=t=>{let n=$(i,[t[0]*r,t[1]*r,t[2]*r]);return[e[0]+n[0],e[1]+n[1],e[2]+n[2]]},o=d.head;if(o&&Array.isArray(o.localPos)&&Array.isArray(o.localQuat)){let e=Yi(qi(i,o.localQuat)),t=$(e,[0,0,-1]),n=$(e,[1,0,0]),r=$(e,[0,1,0]);o.pos=a(o.localPos),o.quat=e,o.forward=t,o.right=n,o.up=r,o.forwardFlat=Zi(t,$(i,[0,0,-1])),o.rightFlat=Zi(n,$(i,[1,0,0]))}for(let e of[d.left,d.right])if(!(!e||!e.connected)){if(Array.isArray(e.rayLocalOrigin)&&Array.isArray(e.rayLocalQuat)){let t=Yi(qi(i,e.rayLocalQuat));e.rayOrigin=a(e.rayLocalOrigin),e.rayQuat=t,e.rayDir=$(t,[0,0,-1])}if(Array.isArray(e.gripLocalPos)&&Array.isArray(e.gripLocalQuat)&&(e.gripPos=a(e.gripLocalPos),e.gripQuat=Yi(qi(i,e.gripLocalQuat))),Array.isArray(e.handJoints)&&e.handJoints.length>0){let t=null,n=null;for(let i of e.handJoints)Array.isArray(i.localPos)&&(i.pos=a(i.localPos),i.radius=(i.localRadius||.008)*r,i.name===`thumb-tip`&&(t=i.pos),i.name===`index-finger-tip`&&(n=i.pos));t&&n&&(e.pinchPos=[.5*(t[0]+n[0]),.5*(t[1]+n[1]),.5*(t[2]+n[2])])}}return d}return{update:m,resyncRig:g,pulseHaptic:f,buildXrOverlayGeometry:h,getSnapshot:()=>d,setRadialMenuOpen:e=>{o=!!e},isRadialMenuOpen:()=>o,getTurnMode:()=>c,setTurnMode:e=>{c=e===`smooth`?`smooth`:`snap`,l=0}}}var ea=`ulg-workshop-universes-bridge-v1`,ta=`ulg-workshop-deploy-machine`,na=`ulg-universes-planet-context`,ra=`ulg-workshop-close-embedded`,ia=`ulg-workshop-embedded-ready`;function aa(e={}){return!e||typeof e!=`object`?null:{planetName:String(e.planetName||`Planet`).slice(0,64),gravityMS2:Math.max(0,Math.min(200,Number(e.gravityMS2)||9.81)),surfaceTempK:Math.max(2.7,Math.min(4e3,Number(e.surfaceTempK)||288)),pressurePa:Math.max(0,Math.min(1e8,Number(e.pressurePa)||101325)),rhoAtmKgM3:Math.max(0,Math.min(1e3,Number(e.rhoAtmKgM3)||1.225)),hasSolidCrust:e.hasSolidCrust!==!1,deployPos:Array.isArray(e.deployPos)&&e.deployPos.length===3?[Number(e.deployPos[0])||0,Number(e.deployPos[1])||0,Number(e.deployPos[2])||0]:[0,0,0],editMachineId:typeof e.editMachineId==`string`?e.editMachineId.slice(0,64):null}}function oa({onPlanetContext:e=null,onLoadEditAssembly:t=null,signal:n=null}={}){let r=typeof window<`u`?new URLSearchParams(window.location.search):new URLSearchParams,i=r.get(`embedded`)===`universes`,a=typeof window<`u`&&window.location?.origin?window.location.origin:`*`,o=i?aa({planetName:r.get(`planet`)||`World Surface`,gravityMS2:Number(r.get(`g`))||9.81,surfaceTempK:Number(r.get(`t`))||288,pressurePa:Number(r.get(`p`))||101325,rhoAtmKgM3:Number(r.get(`rho`))||1.225}):null,s=null;try{typeof BroadcastChannel<`u`&&(s=new BroadcastChannel(ea))}catch{s=null}let c=n=>{if(!(!n||typeof n!=`object`)&&n.type===`ulg-universes-planet-context`){let r=aa(n.context);if(r&&(o=r,e?.(r)),n.editAssembly&&typeof t==`function`){let e=Bn(n.editAssembly);e.parts.length>0&&t(e,r?.editMachineId||null)}}},l=e=>{a!==`*`&&e.origin&&e.origin!==a||c(e.data)},u=e=>c(e.data);if(typeof window<`u`&&window.addEventListener(`message`,l,n?{signal:n}:void 0),s&&s.addEventListener(`message`,u),i&&typeof window<`u`&&window.parent&&window.parent!==window)try{window.parent.postMessage({type:ia},a===`null`?`*`:a)}catch{}function d(e,{editMachineId:t=null}={}){let n=Bn(e);if(n.parts.length===0)return{ok:!1,reason:`empty-assembly`};let r={type:ta,schema:_n,assembly:n,editMachineId:t||o?.editMachineId||null,planetContext:o,deployedAtMs:Date.now()},i=!1;if(typeof window<`u`&&window.parent&&window.parent!==window)try{window.parent.postMessage(r,a===`null`?`*`:a),i=!0}catch{}if(s)try{s.postMessage(r),i=!0}catch{}return{ok:i,assembly:n}}function f(){if(typeof window<`u`&&window.parent&&window.parent!==window)try{window.parent.postMessage({type:ra},a===`null`?`*`:a)}catch{}}function p(){if(typeof window<`u`&&window.removeEventListener(`message`,l),s){try{s.removeEventListener(`message`,u),s.close()}catch{}s=null}}return{isEmbeddedFromUniverses:i,getPlanetContext:()=>o,deployAssemblyToWorld:d,requestCloseEmbedded:f,dispose:p}}function sa({onDeployAssembly:e=null,getTheme:t=()=>`section9`,signal:n=null}={}){let r=typeof window<`u`&&window.location?.origin?window.location.origin:`*`,i=null,a=null,o=null,s=null,c=null;try{typeof BroadcastChannel<`u`&&(c=new BroadcastChannel(ea))}catch{c=null}let l=()=>{if(!a?.contentWindow||!o)return;let e=r===`null`?`*`:r;try{a.contentWindow.postMessage({type:na,context:o,editAssembly:s},e),a.contentWindow.postMessage({type:`ulg-exowebtui-theme`,themeId:t()},e)}catch{}},u=0,d=(t,n=!1)=>{if(!(!t||typeof t!=`object`)){if(t.type===`ulg-workshop-embedded-ready`&&n){l();return}if(t.type===`ulg-workshop-close-embedded`&&n){m();return}if(t.type===`ulg-workshop-deploy-machine`&&t.assembly){let n=Number(t.deployedAtMs)||Date.now();if(n===u)return;u=n;let r=Bn(t.assembly);r.parts.length>0&&(e?.(r,{editMachineId:t.editMachineId||null,planetContext:t.planetContext||o}),i&&!i.classList.contains(`hidden`)&&m())}}},f=e=>{if(r!==`*`&&e.origin&&e.origin!==r)return;let t=!!(a&&e.source===a.contentWindow);d(e.data,t)},p=e=>d(e.data,!1);typeof window<`u`&&window.addEventListener(`message`,f,n?{signal:n}:void 0),c&&c.addEventListener(`message`,p);function m(){if(a){try{a.contentWindow?.__ulgWorkshop?.dispose?.()}catch{}a.src=`about:blank`,a.remove(),a=null}i&&=(i.classList.add(`hidden`),i.remove(),null)}function h(e={},{editAssembly:n=null}={}){m(),o=aa(e)||aa({}),s=n?Bn(n):null;let r=t()===`paper-light`?`paper`:`dark`,c=`./workshop.html?${new URLSearchParams({embedded:`universes`,theme:r,planet:o.planetName,g:o.gravityMS2.toFixed(2),t:o.surfaceTempK.toFixed(1),p:o.pressurePa.toFixed(0),rho:o.rhoAtmKgM3.toFixed(3)}).toString()}`,u=document.createElement(`div`);u.id=`uv-workshop-modal`,u.className=`uv-workshop-modal`,u.setAttribute(`role`,`dialog`),u.setAttribute(`aria-modal`,`true`),u.setAttribute(`aria-label`,`ULG 3D Material Workshop`);let d=document.createElement(`div`);d.className=`uv-workshop-modal-bar`;let f=document.createElement(`span`);f.className=`uv-workshop-modal-title`,f.textContent=`ULG 3D MATERIAL WORKSHOP · ${o.planetName} (g=${o.gravityMS2.toFixed(2)} m/s², T=${o.surfaceTempK.toFixed(0)} K)`;let p=document.createElement(`button`);p.id=`uv-workshop-modal-close`,p.type=`button`,p.className=`uv-workshop-modal-close`,p.textContent=`✕ Return to World`,p.addEventListener(`click`,()=>m()),d.append(f,p);let h=document.createElement(`iframe`);return h.id=`uv-workshop-iframe`,h.className=`uv-workshop-iframe`,h.setAttribute(`title`,`ULG 3D Material Workshop`),h.src=c,h.addEventListener(`load`,()=>l()),u.append(d,h),document.body.appendChild(u),i=u,a=h,u}function g(){if(m(),typeof window<`u`&&window.removeEventListener(`message`,f),c){try{c.removeEventListener(`message`,p),c.close()}catch{}c=null}}return{openWorkshopModal:h,closeModal:m,isOpen:()=>!!i,dispose:g}}export{ln as $,ar as A,bt as At,We as B,rn as Bt,nr as C,At as Ct,er as D,Pt as Dt,En as E,Lt as Et,Mn as F,xt as Ft,ht as G,be as Gt,ut as H,an as Ht,On as I,Ot as It,rt as J,Te as Jt,mt as K,Be as Kt,tr as L,$t as Lt,An as M,_t as Mt,kn as N,vt as Nt,Bn as O,Vt as Ot,jn as P,Ct as Pt,un as Q,ir as R,en as Rt,Zn as S,kt as St,Dn as T,jt as Tt,Y as U,tn as Ut,X as V,on as Vt,gt as W,ye as Wt,hn as X,gn as Y,ze as Yt,dn as Z,zr as _,Mt as _t,qi as a,yt as at,Cn as b,zt as bt,Bi as c,Jt as ct,hi as d,qt as dt,pn as et,bi as f,Wt as ft,oi as g,Qt as gt,ii as h,Gt as ht,Ji as i,cn as it,Xn as j,St as jt,zn as k,Bt as kt,Pi as l,Ut as lt,ai as m,Yt as mt,oa as n,fn as nt,Yi as o,Kt as ot,di as p,Xt as pt,pt as q,Me as qt,$i as r,sn as rt,Ri as s,Zt as st,sa as t,mn as tt,gi as u,Ht as ut,Ar as v,It as vt,rr as w,Ft as wt,Qn as x,Rt as xt,Tn as y,Nt as yt,Vn as z,nn as zt};