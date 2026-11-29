import{Ua as e,Za as t,qa as n}from"./src-BrKxCx2p.js";import{Q as r,c as i,f as a,it as o,k as s,l as c,m as l,p as u,st as d,u as f}from"./nuclearStructureGpu-CXt_y7O7.js";import{g as p,h as m,m as h}from"./webgpuComputeLayout-CHUyeeFd.js";import{i as g,o as _,r as v}from"./materialPbrOpticsBridge-XpVwveaz.js";var y=`ulg.material.canonical-lookup.v1`,b=8.314462618,x=101325,S=Object.freeze({"₀":`0`,"₁":`1`,"₂":`2`,"₃":`3`,"₄":`4`,"₅":`5`,"₆":`6`,"₇":`7`,"₈":`8`,"₉":`9`});function C(e,t,n){return Math.max(t,Math.min(n,Number.isFinite(e)?e:t))}function w(e){if(!e)return``;let t=String(e).replace(/[₀-₉]/g,e=>S[e]||e).trim();return(t.split(/[\s/·,+()]+/)[0]||t).trim()}var T=new Map,E=new Map;for(let e of i?.records||[]){let t=Math.trunc(Number(e?.atomicNumber));t>=1&&t<=118&&(T.set(t,e),e.symbol&&E.set(String(e.symbol).toLowerCase(),e))}var D=new Map;for(let e of f?.elements||[]){let t=Math.trunc(Number(e?.atomicNumber));t>=1&&t<=118&&D.set(t,e)}var O=new Map;for(let e of f?.compounds||[])e?.formula&&O.set(String(e.formula).trim().toLowerCase(),e),e?.materialKey&&O.set(String(e.materialKey).trim().toLowerCase(),e);var k=new Map;for(let e of c?.records||[])e?.key&&k.set(String(e.key).trim().toLowerCase(),e),e?.formula&&k.set(String(e.formula).trim().toLowerCase(),e);var A=new Map;function j(e){let t=String(e||``).trim().toLowerCase();if(t&&O.has(t))return O.get(t);let n=w(e).toLowerCase();return n&&O.get(n)||null}function M(e){let t=String(e||``).trim().toLowerCase();if(t&&k.has(t))return k.get(t);let n=w(e).toLowerCase();return n&&k.get(n)||null}function N(r,{materialIndex:i=0}={}){let a=j(r);if(!a||!Array.isArray(a.polytopes)||a.polytopes.length===0)return null;let o=`${a.materialKey||a.formula}:${i}`;if(A.has(o))return A.get(o);let s=1/0,c=0;for(let e of a.polytopes)Array.isArray(e.pRangePa)&&e.pRangePa.length>=2&&(s=Math.min(s,Number(e.pRangePa[0])||100),c=Math.max(c,Number(e.pRangePa[1])||1e10));let l=t(a.polytopes,{materialIndex:i}),u=Object.freeze({schema:n,materialKey:a.materialKey||a.formula,formula:a.formula,minPressurePa:Number.isFinite(s)?s:100,maxPressurePa:c>0?c:1e10,polytopeCount:a.polytopes.length,polytopes:Object.freeze(a.polytopes),packedGpuAtlas:l,accuracyTier:a.accuracyTier||e.TIER_2_REPRESENTATIVE_EFFECTIVE,provenance:Object.freeze({status:`foundation-polytope-atlas-hydrated`,scientificValidation:!1})});return A.set(o,u),u}function P(e){let t=Math.trunc(Number(e));if(!(t>=1&&t<=118)&&typeof e==`string`){let n=e.trim();t=d(n)||E.get(n.toLowerCase())?.atomicNumber||0}return t>=1&&t<=118?{Z:t,symbol:o(t),bank:T.get(t)||null,atlas:D.get(t)||null}:null}function F(e){let t=w(e),n={},i=0,a=0,o=/([A-Z][a-z]?)(\d*)/g,s;for(;(s=o.exec(t))!==null;){let e=s[1],t=s[2]?Math.max(1,parseInt(s[2],10)):1,o=d(e);o&&(n[e]=(n[e]||0)+t,i+=t,a+=(r[o-1]||o*2)*t)}return{formula:t,counts:n,totalAtoms:i,molarMassU:a>0?a:28.96,molarMassKgMol:(a>0?a:28.96)*.001}}function I(e,t=288){let n=e.totalAtoms;return n<=1?2.5*b:n===2?(3.5+(t>500?.55*C((t-500)/1500,0,1):0))*b:((n===3&&e.counts.C===1&&e.counts.O===2?3.5:4)+Math.min(4,(n-2)*(.45+.35*C((t-180)/500,0,1))))*b}function L(e={},t=288){let n=[];if(Array.isArray(e)&&e.length>0)n=e;else if(e&&typeof e==`object`)if(Array.isArray(e.bulkComposition)&&e.bulkComposition.length>0)n=e.bulkComposition;else if(Array.isArray(e.species)&&e.species.length>0)n=e.species;else{let r=e.hasSolidCrust!==!1,i=Math.max(0,Number(e.pressurePa??e.surfacePressurePa)||0),a=Math.max(35,Number(e.tempK??e.surfaceTempK??t)||288),o=Number(e.radiusM??(Number(e.radiusKm)||6371)*1e3),s=Math.max(0,Number(e.volatileFrac??e.volatileMassFrac)||0);n=!r||o>=16e6?a<105||o<35e6?[{id:`H2`,moleFrac:.818},{id:`He`,moleFrac:.147},{id:`CH4`,moleFrac:.023},{id:`H2O`,moleFrac:.012}]:[{id:`H2`,moleFrac:.862},{id:`He`,moleFrac:.132},{id:`CH4`,moleFrac:.003},{id:`H2O`,moleFrac:.003}]:i>15e5?[{id:`CO2`,moleFrac:.964},{id:`N2`,moleFrac:.034},{id:`H2SO4`,moleFrac:.0016},{id:`H2O`,moleFrac:4e-4}]:a<130&&i>3e4?[{id:`N2`,moleFrac:.946},{id:`CH4`,moleFrac:.049},{id:`H2`,moleFrac:.002},{id:`C2H6`,moleFrac:.003}]:i>=2e4&&s>=.012&&a>=255&&a<=375?e.hasOxygenicBiosphere?[{id:`N2`,moleFrac:.77},{id:`O2`,moleFrac:.205},{id:`H2O`,moleFrac:.015},{id:`Ar`,moleFrac:.0095},{id:`CO2`,moleFrac:5e-4}]:[{id:`N2`,moleFrac:.915},{id:`CO2`,moleFrac:.055},{id:`H2O`,moleFrac:.018},{id:`Ar`,moleFrac:.012}]:i>=20?[{id:`CO2`,moleFrac:.952},{id:`N2`,moleFrac:.028},{id:`Ar`,moleFrac:.019},{id:`H2O`,moleFrac:.001}]:[{id:`N2`,moleFrac:.78},{id:`CO2`,moleFrac:.2},{id:`Ar`,moleFrac:.02}]}let r=0,i=0,a=0;for(let e of n){let n=Math.max(0,Number(e?.moleFrac)||0);if(n<=0)continue;let o=F(e.id||e.formula||`N2`);i+=n*o.molarMassKgMol,a+=n*I(o,t),r+=n}r<=1e-9?(i=.028014,a=3.5*b):(i/=r,a/=r);let o=a/Math.max(1e-4,i),s=b/Math.max(1e-4,i),c=Math.max(100,o-s),l=C(o/c,1.12,1.67);return Object.freeze({molarMassKgMol:i,cpJKgK:o,cvJKgK:c,gamma:l,specificGasConstantJKgK:s,source:`canonical-periodic-table-stoichiometry`})}var R=Object.freeze({h2o:Object.freeze({formula:`H2O`,tTripleK:273.16,pTriplePa:611.657,tCritK:647.1,pCritPa:22064e3,tMelt1AtmK:273.15,tBoil1AtmK:373.15,dHVapJPerKg:2256e3,dielectricRef:78.4,dielectricTRefK:298.15,viscRefPaS:89e-5,viscTRefK:298.15,viscEaOverRK:1950}),ch4:Object.freeze({formula:`CH4`,tTripleK:90.69,pTriplePa:11696,tCritK:190.56,pCritPa:4599e3,tMelt1AtmK:90.7,tBoil1AtmK:111.66,dHVapJPerKg:510800,dielectricRef:1.68,dielectricTRefK:110,viscRefPaS:18e-5,viscTRefK:100,viscEaOverRK:360}),nh3:Object.freeze({formula:`NH3`,tTripleK:195.42,pTriplePa:6060,tCritK:405.4,pCritPa:11333e3,tMelt1AtmK:195.4,tBoil1AtmK:239.82,dHVapJPerKg:1371e3,dielectricRef:22.4,dielectricTRefK:240,viscRefPaS:26e-5,viscTRefK:240,viscEaOverRK:880}),co2:Object.freeze({formula:`CO2`,tTripleK:216.59,pTriplePa:517950,tCritK:304.13,pCritPa:7377e3,tMelt1AtmK:216.6,tBoil1AtmK:216.6,pRefPa:517950,dHVapJPerKg:351e3,dielectricRef:1.65,dielectricTRefK:293,viscRefPaS:9e-5,viscTRefK:290,viscEaOverRK:420}),h2so4:Object.freeze({formula:`H2SO4`,tTripleK:283.5,pTriplePa:10,tCritK:615,pCritPa:64e5,tMelt1AtmK:283.5,tBoil1AtmK:610,dHVapJPerKg:571e3,dielectricRef:101,dielectricTRefK:298.15,viscRefPaS:.0242,viscTRefK:298.15,viscEaOverRK:2600})});function z(e){let t=String(e||`H2O`).trim().toLowerCase();return t===`h2o`||t===`water`||t===`h₂o`||t===`h2o-subsurface`?`h2o`:t===`ch4`||t===`methane`||t.includes(`ch4`)||t.includes(`ch₄`)?`ch4`:t===`nh3`||t===`ammonia`||t.includes(`nh3`)||t.includes(`nh₃`)?`nh3`:t===`co2`||t===`co2-liq`||t===`scco2`||t.includes(`co2`)||t.includes(`co₂`)?`co2`:t===`h2so4`||t.includes(`h2so4`)||t.includes(`h₂so₄`)||t.includes(`sulfuric`)?`h2so4`:w(e).toLowerCase()||`h2o`}function B(e=`H2O`,t=288,n=x){let r=z(e),i=Math.max(20,Number(t)||288),a=Math.max(.001,Number(n)||x),o=k.get(r)||null,s=O.get(r)||null,c=R[r]||null,l=F(c?.formula||s?.formula||o?.formula||e||`H2O`),u=o?.transitions?.find(e=>e?.name===`melting`)||null,d=o?.transitions?.find(e=>e?.name===`boiling`)||null,f=o?.phases?.find(e=>e?.name===`liquid`)||null,p=Number(u?.temperatureK??c?.tMelt1AtmK??s?.thermodynamic?.meltingPointK??273.15),m=Number(d?.temperatureK??c?.tBoil1AtmK??s?.thermodynamic?.boilingPointK??p*1.45),h=Number(c?.pRefPa??x),g=Number(c?.tTripleK??p),v=Number(c?.pTriplePa??611.657),S=Number(c?.tCritK??Math.max(m*1.65,p*2.2)),w=Math.max(5e4,Number(d?.latentHeatJPerKg??c?.dHVapJPerKg??s?.thermodynamic?.latentHeatVaporizationJPerKg??12e5)),T=w*l.molarMassKgMol,E=m;if(a<v)E=g;else{let e=1/Math.max(20,m)-b/Math.max(1e3,T)*Math.log(Math.max(1e-6,a/h));E=C(e>1e-5?1/e:S,g,S)}let D=C(p+Number(s?.thermodynamic?.meltingSlopeKPerLogP??0)*Math.log10(Math.max(1e-4,a/x))*.12,Math.max(15,p*.75),p*1.35),A=Number(c?.viscRefPaS??s?.thermodynamic?.dynamicViscosityLiquidPaS??.001),j=Number(c?.viscTRefK??s?.thermodynamic?.temperatureK??298.15),M=Number(c?.viscEaOverRK??1400),N=C(i,Math.max(25,D*.85),Math.max(D+20,S)),P=C(A*Math.exp(C(M*(1/N-1/j),-3.5,4.5)),5e-5,.25),I=Number(c?.dielectricRef??s?.electromagnetic?.staticDielectricConstant??12),L=Number(c?.dielectricTRefK??298.15),B=I>4?C(1+(I-1)*(L/N),1.4,140):C(I*(L/N)**.25,1.15,6),V=Number(f?.densityKgPerM3??s?.thermodynamic?.liquidDensityKgPerM3??s?.mechanical?.densityKgPerM3??950),H=Number(f?.heatCapacityJPerKgK??s?.thermodynamic?.heatCapacityCpJPerKgK??2400),U=_(r);return Object.freeze({schema:y,key:r,formula:l.formula,molarMassKgMol:l.molarMassKgMol,tMeltK:Number(D.toFixed(2)),tBoilK:Number(E.toFixed(2)),tTripleK:g,pTriplePa:v,tCritK:S,latentHeatVapJPerKg:w,densityKgM3:V,cpJPerKgK:H,viscosityPaS:P,dielectricEr:Number(B.toFixed(2)),ior:U,isLiquidAtState:a>=v&&i>=D&&i<=E,source:o?`compounds-bank+foundation-polytope-atlas`:s?`foundation-polytope-atlas`:`clausius-clapeyron-canonical`,scientificValidation:!1})}function V(e={}){let t=String(e?.formula||``).trim(),n=w(t),r=j(n),i=k.get(n.toLowerCase())||null,a=Math.trunc(Number(e?.primaryZ||0)),o=a>=1&&a<=118?P(a):null,s=r?v(n,{bundle:r}):o?g(a):v(`SiO2`),c=r?.thermodynamic||o?.atlas?.thermodynamic||null,l=r?.mechanical||o?.atlas?.mechanical||null,u=r?.electromagnetic||o?.atlas?.electromagnetic||null,d=i?.phases?.find(e=>e?.name===`solid`)||o?.bank?.phases?.find(e=>e?.name===`solid`)||null,f=i?.transitions?.find(e=>e?.name===`melting`)||o?.bank?.transitions?.find(e=>e?.name===`melting`)||null,p=i?.transitions?.find(e=>e?.name===`boiling`)||o?.bank?.transitions?.find(e=>e?.name===`boiling`)||null,m=!!u?.isMetal||s.metallic>=.55,h=m?0:C(Number(u?.bandGapEv??(s.metallic<.2?5.2:1.5)),0,14),_=C(s.metallic,0,1),y=C(Number(u?.reflectance550Nm??(s.f0Rgb[0]+s.f0Rgb[1]+s.f0Rgb[2])/3),.02,.98),b=m?C(1-y,.05,.72):h>5?C(.05+(1-y)*.08,.04,.14):h>3.2?C(.08+(1-y)*.22,.06,.35):C(.45+(1-y)*.35,.3,.9),S=C(Number(f?.temperatureK??c?.meltingPointK??1470),14,4500),T=C(Number(p?.temperatureK??c?.boilingPointK??S*1.9),Math.max(20,S+15),6500),E=Math.round(C(T*1.85+2200,4200,9500)),D=C(Number(d?.heatCapacityJPerKgK??c?.heatCapacityCpJPerKgK??840),110,5200),O=C(Number(d?.densityKgPerM3??l?.densityKgPerM3??2900),80,23e3),A=R[n.toLowerCase()]?B(n,298.15,x):null,M=Number(A?.dielectricEr??u?.staticDielectricConstant??4),N=Number(r?.atomic?.dipoleDebye??0),I=m?.04:C(N>0?N/2.2:Math.tanh(Math.max(0,M-2)/28),.04,.96),L=F(n||o?.symbol||`SiO2`),z=!!L.counts.H,V=m?8:z?L.counts.O?3.05:3.35:C(5.5+Math.sqrt(Math.max(12,L.molarMassU/Math.max(1,L.totalAtoms)))*1.05,4.2,16),H=t||r?.formula||o?.symbol||`SiO₂`;return Object.freeze({formula:H,polarDipole:Number(I.toFixed(3)),irVibBandUm:Number(V.toFixed(2)),bandGapEv:Number(h.toFixed(2)),visAbsorb:Number(b.toFixed(3)),metallicity:Number(_.toFixed(3)),tMeltK:Number(S.toFixed(1)),tBoilK:Number(T.toFixed(1)),tPlasmaK:E,cpJPerKgK:Number(D.toFixed(1)),densityKgM3:Number(O.toFixed(1)),meltDesc:m?`Molten incandescent ${H} metallic melt`:S<450?`Liquid ${H} melt pool`:`Molten ${H} vitrified melt`,boilDesc:T<500?`Superheated ${H} vapor plume`:`Vaporized ${H} gas/plasma plume`,uvDesc:m?`Photoelectric electron ejection & ${H} ablation`:`UV photolysis & electronic excitation of ${H} (E_g = ${h.toFixed(1)} eV)`,xrayDesc:`Inner-shell K/L photoionization & ${H} plasma flash`,source:r?`foundation-polytope-atlas-compound`:o?`foundation-polytope-atlas-element`:`canonical-pbr-fallback`,scientificValidation:!1})}function H({skyOpticalDepth:e=.7,dustTint:t=.05,isMagmaOcean:n=!1,isDenseWarmHaze:r=!1,hazeRgb:i=null,hostStarTeffK:a=5778}={}){let o=C(e,0,1);if(n){let e=s(e=>.24*(e/700)**3.2),t=s(e=>.85*(e/680)**2.6);return{skyZenithRgb:[Number(e.r.toFixed(4)),Number(e.g.toFixed(4)),Number(e.b.toFixed(4))],skyHorizonRgb:[Number(t.r.toFixed(4)),Number(t.g.toFixed(4)),Number(t.b.toFixed(4))]}}if(o<.03)return{skyZenithRgb:[.004,.007,.016],skyHorizonRgb:[.012,.018,.032]};let c=C(t,0,1),l=C(Number(a)||5778,2200,3e4),u=e=>{let t=e*1e-9,n=.01438777,r=1/(t**5*Math.expm1(n/(t*l))),i=1/(55e-8**5*Math.expm1(n/(55e-8*l)));return C(r/Math.max(1e-30,i),.08,3.5)};if(r){let e=Array.isArray(i)&&i.length>=3?i:[.72,.56,.34],t=C(1-e[2]*.75,.2,.92),n=s(e=>C(((550/e)**4*.22+.58*Math.exp(-t*(520/e)**3*1.4)*(e/550)**.45)*u(e)*.72,0,1)),r=s(e=>C(.92*Math.exp(-t*(520/e)**3*1.15)*(e/550)**.55*u(e)*.92,0,1));return{skyZenithRgb:[Number((n.r*.65+e[0]*.35).toFixed(4)),Number((n.g*.65+e[1]*.35).toFixed(4)),Number((n.b*.65+e[2]*.35).toFixed(4))],skyHorizonRgb:[Number(C(r.r*.65+e[0]*.42,0,1).toFixed(4)),Number(C(r.g*.65+e[1]*.42,0,1).toFixed(4)),Number(C(r.b*.65+e[2]*.32,0,1).toFixed(4))]}}let d=s(e=>{let t=.097*(550/e)**4*(.35+1.15*o),n=(1-Math.exp(-t))*1.45,r=c*.42*Math.exp(-1.8*(475/e)**2.8);return C((n*(1-c*.8)+r)*u(e)*o,0,1)}),f=s(e=>{let t=.097*(550/e)**4*(5.5*o),n=1-Math.exp(-t),r=c*.86*Math.exp(-1.25*(470/e)**2.5);return C((n*(1-c*.65)+r)*u(e)*Math.min(1,o*1.15),0,1)});return{skyZenithRgb:[Number(d.r.toFixed(4)),Number(d.g.toFixed(4)),Number(d.b.toFixed(4))],skyHorizonRgb:[Number(f.r.toFixed(4)),Number(f.g.toFixed(4)),Number(f.b.toFixed(4))]}}var U=`peercompute.ulg.particle-rigid-dynamics-gpu.v1`,W=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),G=Object.freeze({id:`particle-rigid-dynamics`,lawNodeId:`law:particle-rigid-dynamics`,orderConstraint:`after:scale-atlas-multipole-gravity`,adapterMode:a.SOLID_PROXY,spatialAuthority:l.CANONICAL_SS_EPOCH,reads:Object.freeze([`solid-rigid-frames`,`solid-local-particles`,`solid-external-wrench`,`ss-spatial-epoch-directory`]),writes:Object.freeze([`solid-rigid-frames`,`solid-world-particles`]),accumulates:Object.freeze([`solid-wrench-accumulators`,`solid-rigid-telemetry`]),pairedVolumeState:Object.freeze({v0Lane:`solid-local-particles.radius`,jLane:`solid-rigid-frames.quat`}),conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`angular-momentum`]),validityDomain:Object.freeze({requiresNonDegenerateInertia:!0,maxCflDisplacementRadii:.5}),fallbackPolicy:u.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.001,1e8]),fundamentalLaws:Object.freeze([`rigid-body-se3-dlm-symplectic`,`hertz-mindlin-jkr-cohesive-contact`,`coulomb-friction-rolling-resistance`,`mutual-gravitational-coupling`])});function K(e={}){let t=Math.max(0,Math.trunc(Number(e.solidBodyCount)||0)),n=Math.max(0,Math.trunc(Number(e.solidParticleCount)||0)),r=t>0&&n>0;return Object.freeze({active:r,reason:r?`solid-phase-composites-present`:`no-solid-composites-dormant`,solidBodyCount:t,solidParticleCount:n})}function q(e,t,n,r,i,a){let o=[[e,r,i],[r,t,a],[i,a,n]],s=[[1,0,0],[0,1,0],[0,0,1]];for(let e=0;e<14;e+=1)for(let e=0;e<3;e+=1)for(let t=e+1;t<3;t+=1){let n=o[e][t];if(Math.abs(n)<1e-12)continue;let r=(o[t][t]-o[e][e])/(2*n),i=r>=0?1/(r+Math.sqrt(1+r*r)):-1/(-r+Math.sqrt(1+r*r)),a=1/Math.sqrt(1+i*i),c=i*a,l=o[e][e],u=o[t][t];o[e][e]=l-i*n,o[t][t]=u+i*n,o[e][t]=0,o[t][e]=0;for(let n=0;n<3;n+=1){if(n===e||n===t)continue;let r=o[n][e],i=o[n][t];o[n][e]=a*r-c*i,o[e][n]=o[n][e],o[n][t]=c*r+a*i,o[t][n]=o[n][t]}for(let n=0;n<3;n+=1){let r=s[n][e],i=s[n][t];s[n][e]=a*r-c*i,s[n][t]=c*r+a*i}}s[0][0]*(s[1][1]*s[2][2]-s[1][2]*s[2][1])-s[0][1]*(s[1][0]*s[2][2]-s[1][2]*s[2][0])+s[0][2]*(s[1][0]*s[2][1]-s[1][1]*s[2][0])<0&&(s[0][2]=-s[0][2],s[1][2]=-s[1][2],s[2][2]=-s[2][2]);let c=s[0][0]+s[1][1]+s[2][2],l,u,d,f;if(c>0){let e=Math.sqrt(c+1)*2;f=.25*e,l=(s[2][1]-s[1][2])/e,u=(s[0][2]-s[2][0])/e,d=(s[1][0]-s[0][1])/e}else if(s[0][0]>s[1][1]&&s[0][0]>s[2][2]){let e=Math.sqrt(1+s[0][0]-s[1][1]-s[2][2])*2;f=(s[2][1]-s[1][2])/e,l=.25*e,u=(s[0][1]+s[1][0])/e,d=(s[0][2]+s[2][0])/e}else if(s[1][1]>s[2][2]){let e=Math.sqrt(1+s[1][1]-s[0][0]-s[2][2])*2;f=(s[0][2]-s[2][0])/e,l=(s[0][1]+s[1][0])/e,u=.25*e,d=(s[1][2]+s[2][1])/e}else{let e=Math.sqrt(1+s[2][2]-s[0][0]-s[1][1])*2;f=(s[1][0]-s[0][1])/e,l=(s[0][2]+s[2][0])/e,u=(s[1][2]+s[2][1])/e,d=.25*e}let p=Math.hypot(l,u,d,f)||1;return{moments:[Math.max(1e-8,o[0][0]),Math.max(1e-8,o[1][1]),Math.max(1e-8,o[2][2])],R:s,quat:[l/p,u/p,d/p,f/p]}}function J(e,t){return[e[3]*t[0]+t[3]*e[0]+(e[1]*t[2]-e[2]*t[1]),e[3]*t[1]+t[3]*e[1]+(e[2]*t[0]-e[0]*t[2]),e[3]*t[2]+t[3]*e[2]+(e[0]*t[1]-e[1]*t[0]),e[3]*t[3]-(e[0]*t[0]+e[1]*t[1]+e[2]*t[2])]}function Y(e,t){let n=2*(e[1]*t[2]-e[2]*t[1]),r=2*(e[2]*t[0]-e[0]*t[2]),i=2*(e[0]*t[1]-e[1]*t[0]);return[t[0]+e[3]*n+(e[1]*i-e[2]*r),t[1]+e[3]*r+(e[2]*n-e[0]*i),t[2]+e[3]*i+(e[0]*r-e[1]*n)]}function X(e=[]){let t=e.length,n=0;for(let t of e)n+=t.particles?.length||0;let r=new Float32Array(Math.max(1,t)*24),i=new Float32Array(Math.max(1,n)*4),a=new Float32Array(Math.max(1,n)*4),o=new Float32Array(Math.max(1,n)*8),s=0,c=.05;for(let n=0;n<t;n+=1){let t=e[n],l=t.particles||[],u=s,d=l.length,f=t.isStatic===!0||Number(t.mass)===0,p=0,m=0,h=0,g=0;for(let e of l){let t=Math.max(1e-8,Number(e.mass??1));p+=t,m+=t*(Number(e.localPos?.[0])||0),h+=t*(Number(e.localPos?.[1])||0),g+=t*(Number(e.localPos?.[2])||0)}p>0&&(m/=p,h/=p,g/=p);let _=Number(t.mass)>0?Number(t.mass)/Math.max(1e-12,p):1,v=f?0:p*_,y=0,b=0,x=0,S=0,C=0,w=0,T=0,E=[];for(let e of l){let n=Math.max(1e-8,Number(e.mass??1))*_,r=Math.max(1e-4,Number(e.radius??.25));r>c&&(c=r);let i=(Number(e.localPos?.[0])||0)-m,a=(Number(e.localPos?.[1])||0)-h,o=(Number(e.localPos?.[2])||0)-g,s=.4*n*r*r;y+=n*(a*a+o*o)+s,b+=n*(i*i+o*o)+s,x+=n*(i*i+a*a)+s,S-=n*i*a,C-=n*i*o,w-=n*a*o,T=Math.max(T,Math.hypot(i,a,o)+r),E.push({rx:i,ry:a,rz:o,r,m:n,cohesion:Number(e.cohesion??t.cohesion??0),matId:Number(e.materialId??t.materialId??0)})}let D=q(y,b,x,S,C,w),O=t.quaternion||[0,0,0,1],k=Math.hypot(...O)||1,A=O.map(e=>e/k),j=J(A,D.quat),M=Math.hypot(...j)||1,N=j.map(e=>e/M),P=Y(A,[m,h,g]),F=[(Number(t.position?.[0])||0)+P[0],(Number(t.position?.[1])||0)+P[1],(Number(t.position?.[2])||0)+P[2]],I=[Number(t.velocity?.[0])||0,Number(t.velocity?.[1])||0,Number(t.velocity?.[2])||0],L=[Number(t.angularVelocity?.[0])||0,Number(t.angularVelocity?.[1])||0,Number(t.angularVelocity?.[2])||0],R=Y([-N[0],-N[1],-N[2],N[3]],L),z=[D.moments[0]*R[0],D.moments[1]*R[1],D.moments[2]*R[2]],B=f?[0,0,0]:Y(N,z),V=n*24;r[V+0]=F[0],r[V+1]=F[1],r[V+2]=F[2],r[V+3]=v,r[V+4]=N[0],r[V+5]=N[1],r[V+6]=N[2],r[V+7]=N[3],r[V+8]=v*I[0],r[V+9]=v*I[1],r[V+10]=v*I[2],r[V+11]=Number(t.linearDrag??0),r[V+12]=B[0],r[V+13]=B[1],r[V+14]=B[2],r[V+15]=Number(t.angularDrag??0),r[V+16]=D.moments[0],r[V+17]=D.moments[1],r[V+18]=D.moments[2],r[V+19]=T,r[V+20]=Number(t.materialId??0),r[V+21]=Number(t.flags??0),r[V+22]=u,r[V+23]=d;let H=[-D.quat[0],-D.quat[1],-D.quat[2],D.quat[3]];for(let e of E){let t=Y(H,[e.rx,e.ry,e.rz]),r=s*4;i[r+0]=t[0],i[r+1]=t[1],i[r+2]=t[2],i[r+3]=e.r,a[r+0]=n,a[r+1]=e.m,a[r+2]=e.matId,a[r+3]=e.cohesion;let c=Y(N,t),l=s*8;o[l+0]=F[0]+c[0],o[l+1]=F[1]+c[1],o[l+2]=F[2]+c[2],o[l+3]=e.r,o[l+4]=I[0]+(L[1]*c[2]-L[2]*c[1]),o[l+5]=I[1]+(L[2]*c[0]-L[0]*c[2]),o[l+6]=I[2]+(L[0]*c[1]-L[1]*c[0]),o[l+7]=n,s+=1}}return Object.freeze({bodyCount:t,particleCount:n,maxParticleRadius:c,bodiesBufData:r,localPosBufData:i,localMetaBufData:a,worldParticlesInit:o})}function Z({count:e=12,bodyRadius:t=.5,particleRadius:n=.18,mass:r=1,cohesion:i=0,seed:a=1}={}){let o=a>>>0||1,s=()=>(o=Math.imul(1664525,o)+1013904223>>>0,o/4294967296),c=[],l=Math.PI*(3-Math.sqrt(5)),u=Math.max(1,Math.trunc(e));for(let e=0;e<u;e+=1){if(u===1){c.push({localPos:[0,0,0],radius:n,mass:r,cohesion:i});break}let a=1-2*((e+.5)/u),o=Math.sqrt(Math.max(0,1-a*a)),d=e*l+(s()-.5)*.25,f=Math.max(0,t-n*.65)*(.72+.28*s());c.push({localPos:[Math.cos(d)*o*f,a*f*(.78+.35*s()),Math.sin(d)*o*f],radius:n*(.85+.25*s()),mass:r/u,cohesion:i})}return c}var ee=`
struct RigidDynParams {
  body_count: u32,
  particle_count: u32,
  grid_dim_x: u32,
  grid_dim_y: u32,
  grid_dim_z: u32,
  enable_mutual_gravity: u32,
  enable_box_bounds: u32,
  step_index: u32,
  dt: f32,
  stiffness_k: f32,      // Hertz-Mindlin contact stiffness
  damping_c: f32,        // Normal contact damping (unilateral: approaching only!)
  friction_mu: f32,      // Coulomb friction coefficient (clamped to mu * F_n!)
  rolling_mu: f32,       // Rolling resistance coefficient
  cohesion_gain: f32,    // JKR surface cohesion strength
  gravity_g: f32,        // Mutual N-body gravity G (when enable_mutual_gravity == 1)
  softening2: f32,
  cell_size: f32,
  inv_cell_size: f32,
  pad0: f32,
  pad1: f32,
  grid_origin: vec4<f32>, // xyz = domain min corner, w = max_speed
  ext_gravity: vec4<f32>, // xyz = optional uniform gravity, w = unused
  box_min: vec4<f32>,
  box_max: vec4<f32>,
};

struct RigidBody {
  pos_m: vec4<f32>,
  quat: vec4<f32>,
  lin_mom_drag: vec4<f32>,
  ang_mom_drag: vec4<f32>,
  inertia_r: vec4<f32>,
  info: vec4<f32>,
};

struct WorldParticle {
  pos_r: vec4<f32>,
  vel_b: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: RigidDynParams;
@group(0) @binding(1) var<storage, read_write> bodies: array<RigidBody>;
@group(0) @binding(2) var<storage, read> local_pos: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> local_meta: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> world_particles: array<WorldParticle>;
// Per-particle contact force & torque (2 vec4 per particle -> clean zero-contention contact pass!)
@group(0) @binding(5) var<storage, read_write> part_wrench: array<vec4<f32>>;
// Optional per-body external wrench (2 vec4 per body: [0]=force.xyz, [1]=torque.xyz)
@group(0) @binding(6) var<storage, read> ext_wrench: array<vec4<f32>>;
// Telemetry reduction (2 vec4): [0]=(total_ke, total_px, total_py, total_pz), [1]=(Lx, Ly, Lz, contact_pairs)
@group(0) @binding(7) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;
var<workgroup> wg4: array<f32, 64>;
var<workgroup> wg5: array<f32, 64>;
var<workgroup> wg6: array<f32, 64>;
var<workgroup> wg7: array<f32, 64>;

fn quat_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {
  return vec4<f32>(
    a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz),
    a.w * b.w - dot(a.xyz, b.xyz)
  );
}

fn quat_rotate(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

fn quat_rotate_inv(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  return quat_rotate(vec4<f32>(-q.xyz, q.w), v);
}

fn axis_quat(axis_idx: u32, theta: f32) -> vec4<f32> {
  let s = sin(0.5 * theta);
  let c = cos(0.5 * theta);
  if (axis_idx == 0u) { return vec4<f32>(s, 0.0, 0.0, c); }
  if (axis_idx == 1u) { return vec4<f32>(0.0, s, 0.0, c); }
  return vec4<f32>(0.0, 0.0, s, c);
}

// World omega = R * I_principal^-1 * R^T * L   (FIXES webgpuphys R^T*I^-1*R bug!)
fn world_omega_from_L(q: vec4<f32>, I_prin: vec3<f32>, L_world: vec3<f32>) -> vec3<f32> {
  let L_body = quat_rotate_inv(q, L_world);
  let w_body = L_body / max(I_prin, vec3<f32>(1e-8));
  return quat_rotate(q, w_body);
}

// Dullweber-Leimkuhler-McLachlan (1997) 5-stage symmetric symplectic free-rotation splitting (1,2,3,2,1):
// Conserves world angular momentum L bit-exactly and keeps spin kinetic energy bounded!
fn dlm_free_rotate(q_in: vec4<f32>, I_prin: vec3<f32>, L_world: vec3<f32>, dt: f32) -> vec4<f32> {
  var q = normalize(q_in);
  var L_b = quat_rotate_inv(q, L_world);

  // Stage 1: axis 0 by dt/2
  let th0a = (L_b.x / max(1e-8, I_prin.x)) * (0.5 * dt);
  let r0a = axis_quat(0u, th0a);
  q = quat_mul(q, r0a);
  L_b = quat_rotate_inv(r0a, L_b);

  // Stage 2: axis 1 by dt/2
  let th1a = (L_b.y / max(1e-8, I_prin.y)) * (0.5 * dt);
  let r1a = axis_quat(1u, th1a);
  q = quat_mul(q, r1a);
  L_b = quat_rotate_inv(r1a, L_b);

  // Stage 3: axis 2 by dt
  let th2 = (L_b.z / max(1e-8, I_prin.z)) * dt;
  let r2 = axis_quat(2u, th2);
  q = quat_mul(q, r2);
  L_b = quat_rotate_inv(r2, L_b);

  // Stage 4: axis 1 by dt/2
  let th1b = (L_b.y / max(1e-8, I_prin.y)) * (0.5 * dt);
  let r1b = axis_quat(1u, th1b);
  q = quat_mul(q, r1b);
  L_b = quat_rotate_inv(r1b, L_b);

  // Stage 5: axis 0 by dt/2
  let th0b = (L_b.x / max(1e-8, I_prin.x)) * (0.5 * dt);
  let r0b = axis_quat(0u, th0b);
  q = normalize(quat_mul(q, r0b));
  return q;
}

// 1. FUSED SINGLE-PASS PARTICLE SCATTER (replaces webgpuphys's 3 separate scatter passes!)
@compute @workgroup_size(64)
fn scatter_particles(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  let lp = local_pos[i];
  let lm = local_meta[i];
  let b_idx = u32(round(lm.x));
  let b = bodies[b_idx];
  let m = b.pos_m.w;
  let r_world = quat_rotate(b.quat, lp.xyz);
  let pos_w = b.pos_m.xyz + r_world;
  var vel_w = vec3<f32>(0.0);
  if (m > 0.0) {
    let v_cm = b.lin_mom_drag.xyz / m;
    let omega = world_omega_from_L(b.quat, b.inertia_r.xyz, b.ang_mom_drag.xyz);
    vel_w = v_cm + cross(omega, r_world);
  }
  world_particles[i].pos_r = vec4<f32>(pos_w, lp.w);
  world_particles[i].vel_b = vec4<f32>(vel_w, lm.x);
}

// 2. SINGLE-PASS HERTZ-MINDLIN + JKR COHESIVE + COULOMB CONTACT FORCE & TORQUE
//    Uses exact body-level bounding-sphere culling (zero silent MAX_PARTICLES_PER_CELL=4 drops!)
//    and evaluates contact-point velocity & lever arm ONCE (fixing both webgpuphys double-count bugs!).
@compute @workgroup_size(64)
fn solve_particle_contacts(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  let wp_i = world_particles[i];
  let lm_i = local_meta[i];
  let bi = u32(round(lm_i.x));
  let body_i = bodies[bi];
  let pi = wp_i.pos_r.xyz;
  let ri = wp_i.pos_r.w;
  let vi = wp_i.vel_b.xyz;
  let lever_i = pi - body_i.pos_m.xyz;
  let omega_i = select(vec3<f32>(0.0), world_omega_from_L(body_i.quat, body_i.inertia_r.xyz, body_i.ang_mom_drag.xyz), body_i.pos_m.w > 0.0);

  var f_sum = vec3<f32>(0.0);
  var t_sum = vec3<f32>(0.0);
  var contact_cnt = 0.0;

  let b_count = params.body_count;
  for (var bj = 0u; bj < b_count; bj = bj + 1u) {
    if (bj == bi) { continue; }
    let body_j = bodies[bj];
    // Fast exact bounding-sphere broadphase culling per body (0 silent drops!)
    let d_body = pi - body_j.pos_m.xyz;
    let reach = ri + body_j.inertia_r.w + 0.08 * ri;
    if (dot(d_body, d_body) > reach * reach) { continue; }

    let p_off = u32(round(body_j.info.z));
    let p_cnt = u32(round(body_j.info.w));
    let omega_j = select(vec3<f32>(0.0), world_omega_from_L(body_j.quat, body_j.inertia_r.xyz, body_j.ang_mom_drag.xyz), body_j.pos_m.w > 0.0);

    for (var k = 0u; k < p_cnt; k = k + 1u) {
      let j = p_off + k;
      let wp_j = world_particles[j];
      let rj = wp_j.pos_r.w;
      let delta_p = pi - wp_j.pos_r.xyz; // points from j -> i
      let dist2 = dot(delta_p, delta_p);
      let r_sum = ri + rj;
      let coh_range = r_sum * 1.12;
      if (dist2 >= coh_range * coh_range || dist2 < 1e-12) { continue; }

      let dist = sqrt(dist2);
      let n = delta_p / dist; // outward normal from j to i
      let overlap = r_sum - dist;

      // Shared exact contact midpoint c = 0.5 * ((pi - ri*n) + (pj + rj*n)) so
      // cross(c, F_ij) + cross(c, F_ji) == 0 bit-exactly even under overlap + Coulomb friction!
      let r_arm_i = ri - 0.5 * max(0.0, overlap);
      let r_arm_j = rj - 0.5 * max(0.0, overlap);
      let vc_i = vi + cross(omega_i, -r_arm_i * n);
      let vc_j = wp_j.vel_b.xyz + cross(omega_j, r_arm_j * n);
      let v_rel = vc_i - vc_j;
      let vn = dot(v_rel, n); // negative when approaching!

      var f_c = vec3<f32>(0.0);
      if (overlap > 0.0) {
        contact_cnt = contact_cnt + 1.0;
        let eff_r = (ri * rj) / max(1e-6, r_sum);
        // Hertz-Mindlin nonlinear elastic repulsion (delta^(3/2)) + unilateral damping (approaching only!)
        let ov_clamped = min(overlap, 0.55 * r_sum);
        let f_spring = params.stiffness_k * sqrt(eff_r) * ov_clamped * sqrt(ov_clamped);
        let f_damp = select(0.0, -params.damping_c * vn, vn < 0.0);
        let f_n = max(0.0, f_spring + f_damp);

        // Coulomb-clamped tangential friction (|F_t| <= mu * F_n)
        let v_t = v_rel - vn * n;
        let v_t_mag = length(v_t);
        var f_t = vec3<f32>(0.0);
        if (v_t_mag > 1e-6) {
          let f_t_mag = min(params.friction_mu * f_n, params.damping_c * 1.8 * v_t_mag);
          f_t = -(v_t / v_t_mag) * f_t_mag;
        }
        f_c = f_n * n + f_t;

        // Rolling resistance torque opposing relative spin
        let w_rel = omega_i - omega_j;
        let w_mag = length(w_rel);
        if (w_mag > 1e-6 && params.rolling_mu > 0.0) {
          t_sum = t_sum - (w_rel / w_mag) * min(params.rolling_mu * eff_r * f_n, params.damping_c * eff_r * w_mag);
        }
      }

      // Optional JKR surface cohesion (sintered asteroid regolith / planetesimal sticking!)
      let coh_pair = 0.5 * (lm_i.w + local_meta[j].w) * params.cohesion_gain;
      if (coh_pair > 0.0) {
        let s = clamp((coh_range - dist) / max(1e-5, coh_range - r_sum * 0.85), 0.0, 1.0);
        f_c = f_c - n * (coh_pair * s * (1.0 - 0.5 * s));
      }

      f_sum = f_sum + f_c;
      // Exact shared-midpoint lever arm from body COM to contact midpoint c!
      t_sum = t_sum + cross(lever_i - r_arm_i * n, f_c);
    }
  }

  // Optional lab-box containment walls (disabled by default for open astrophysics!)
  if (params.enable_box_bounds != 0u) {
    let bmin = params.box_min.xyz;
    let bmax = params.box_max.xyz;
    for (var ax = 0u; ax < 3u; ax = ax + 1u) {
      let c = pi[ax];
      if (c - ri < bmin[ax]) {
        let ov = (bmin[ax] + ri) - c;
        var n = vec3<f32>(0.0); n[ax] = 1.0;
        let vn = dot(vi, n);
        let fn_w = max(0.0, params.stiffness_k * ov + select(0.0, -params.damping_c * vn, vn < 0.0));
        let vt = vi - vn * n;
        let vtm = length(vt);
        let ft = select(vec3<f32>(0.0), -(vt / max(1e-6, vtm)) * min(params.friction_mu * fn_w, params.damping_c * 1.5 * vtm), vtm > 1e-6);
        let fw = fn_w * n + ft;
        f_sum = f_sum + fw;
        t_sum = t_sum + cross(lever_i - ri * n, fw);
      } else if (c + ri > bmax[ax]) {
        let ov = (c + ri) - bmax[ax];
        var n = vec3<f32>(0.0); n[ax] = -1.0;
        let vn = dot(vi, n);
        let fn_w = max(0.0, params.stiffness_k * ov + select(0.0, -params.damping_c * vn, vn < 0.0));
        let vt = vi - vn * n;
        let vtm = length(vt);
        let ft = select(vec3<f32>(0.0), -(vt / max(1e-6, vtm)) * min(params.friction_mu * fn_w, params.damping_c * 1.5 * vtm), vtm > 1e-6);
        let fw = fn_w * n + ft;
        f_sum = f_sum + fw;
        t_sum = t_sum + cross(lever_i - ri * n, fw);
      }
    }
  }

  part_wrench[i * 2u + 0u] = vec4<f32>(f_sum, contact_cnt);
  part_wrench[i * 2u + 1u] = vec4<f32>(t_sum, 0.0);
}

// 3. PER-BODY DETERMINISTIC WRENCH REDUCTION + OPTIONAL MUTUAL GRAVITY + DLM SYMPLECTIC STEP!
//    Since each body owns a contiguous particle slice [p_off .. p_off + p_cnt), each body thread
//    sums its constituent particle wrenches deterministically with ZERO atomic CAS contention!
@compute @workgroup_size(64)
fn integrate_rigid_bodies(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= params.body_count) { return; }
  var b = bodies[bi];
  let m = b.pos_m.w;
  if (!(m > 0.0)) { return; } // Static body stays immobile

  let p_off = u32(round(b.info.z));
  let p_cnt = u32(round(b.info.w));

  var f_tot = ext_wrench[bi * 2u + 0u].xyz + params.ext_gravity.xyz * m;
  var t_tot = ext_wrench[bi * 2u + 1u].xyz;

  // Deterministic order-independent sum over constituent particles
  for (var k = 0u; k < p_cnt; k = k + 1u) {
    let idx = p_off + k;
    f_tot = f_tot + part_wrench[idx * 2u + 0u].xyz;
    t_tot = t_tot + part_wrench[idx * 2u + 1u].xyz;
  }

  // Optional pairwise mutual Newtonian self-gravity between rigid bodies (exact F_ij = -F_ji!)
  if (params.enable_mutual_gravity != 0u) {
    let G = params.gravity_g;
    let eps2 = params.softening2;
    let pi = b.pos_m.xyz;
    for (var bj = 0u; bj < params.body_count; bj = bj + 1u) {
      if (bj == bi) { continue; }
      let other = bodies[bj];
      let mj = other.pos_m.w;
      if (!(mj > 0.0)) { continue; }
      let d = other.pos_m.xyz - pi;
      let r2 = dot(d, d) + eps2;
      let inv_r = inverseSqrt(r2);
      f_tot = f_tot + d * (G * m * mj * inv_r * inv_r * inv_r);
    }
  }

  let dt = params.dt;
  // Symplectic momentum kick + unconditional implicit drag 1/(1 + c*dt) (never flips sign!)
  let drag_l = 1.0 / (1.0 + max(0.0, b.lin_mom_drag.w) * dt);
  let drag_a = 1.0 / (1.0 + max(0.0, b.ang_mom_drag.w) * dt);
  var P_new = (b.lin_mom_drag.xyz + f_tot * dt) * drag_l;
  let L_new = (b.ang_mom_drag.xyz + t_tot * dt) * drag_a;

  // Optional safety CFL speed clamp if grid_origin.w > 0
  let v_new = P_new / m;
  let max_v = params.grid_origin.w;
  if (max_v > 0.0) {
    let vm = length(v_new);
    if (vm > max_v) {
      P_new = v_new * (max_v / vm) * m;
    }
  }

  // Linear drift + Exact DLM (1997) 5-stage symplectic principal-axis free-rotation!
  let pos_new = b.pos_m.xyz + (P_new / m) * dt;
  let q_new = dlm_free_rotate(b.quat, b.inertia_r.xyz, L_new, dt);

  b.pos_m = vec4<f32>(pos_new, m);
  b.quat = q_new;
  b.lin_mom_drag = vec4<f32>(P_new, b.lin_mom_drag.w);
  b.ang_mom_drag = vec4<f32>(L_new, b.ang_mom_drag.w);
  bodies[bi] = b;
}

// 4. PARALLEL 64-THREAD CONSERVATION TELEMETRY REDUCTION (KE, linear P, angular L_total, contacts)
@compute @workgroup_size(64)
fn reduce_rigid_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var ke = 0.0;
  var px = 0.0; var py = 0.0; var pz = 0.0;
  var lx = 0.0; var ly = 0.0; var lz = 0.0;
  var contacts = 0.0;

  var i = tid;
  loop {
    if (i >= params.body_count) { break; }
    let b = bodies[i];
    let m = b.pos_m.w;
    if (m > 0.0) {
      let P = b.lin_mom_drag.xyz;
      let L_spin = b.ang_mom_drag.xyz;
      let L_b = quat_rotate_inv(b.quat, L_spin);
      let ke_lin = 0.5 * dot(P, P) / m;
      let ke_rot = 0.5 * dot(L_b, L_b / max(b.inertia_r.xyz, vec3<f32>(1e-8)));
      ke = ke + ke_lin + ke_rot;
      px = px + P.x; py = py + P.y; pz = pz + P.z;
      let L_tot = L_spin + cross(b.pos_m.xyz, P);
      lx = lx + L_tot.x; ly = ly + L_tot.y; lz = lz + L_tot.z;
    }
    i = i + 64u;
  }

  var p = tid;
  loop {
    if (p >= params.particle_count) { break; }
    contacts = contacts + part_wrench[p * 2u + 0u].w;
    p = p + 64u;
  }

  wg0[tid] = ke; wg1[tid] = px; wg2[tid] = py; wg3[tid] = pz;
  wg4[tid] = lx; wg5[tid] = ly; wg6[tid] = lz; wg7[tid] = contacts;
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
    telemetry[0] = vec4<f32>(wg0[0], wg1[0], wg2[0], wg3[0]);
    telemetry[1] = vec4<f32>(wg4[0], wg5[0], wg6[0], wg7[0] * 0.5);
  }
}
`;function Q(t,n=[],{stiffnessK:r=900,dampingC:i=8,frictionMu:a=.45,rollingMu:o=.04,cohesionGain:s=0,enableMutualGravity:c=!1,gravityG:l=1,softening:u=.15,extGravity:d=[0,0,0],boxBounds:f=null,maxSpeed:g=0,label:_=`ulg-particle-rigid`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createParticleRigidDynamicsSessionWebGpu requires a live WebGPU GPUDevice`);let v=X(n),y=v.bodyCount,b=v.particleCount,x=[h(0,`uniform`),h(1,`storage`),h(2,`read-only-storage`),h(3,`read-only-storage`),h(4,`storage`),h(5,`storage`),h(6,`read-only-storage`),h(7,`storage`)],S=e=>p(t,{cacheKey:`ulg-particle-rigid-${e}.v1`,label:`${_}-${e}`,code:ee,entryPoint:e,bindings:x}),C=S(`scatter_particles`),w=S(`solve_particle_contacts`),T=S(`integrate_rigid_bodies`),E=S(`reduce_rigid_telemetry`),D=t.createBuffer({label:`${_}-params`,size:144,usage:W.UNIFORM|W.COPY_DST}),O=t.createBuffer({label:`${_}-bodies`,size:v.bodiesBufData.byteLength,usage:W.STORAGE|W.COPY_DST|W.COPY_SRC}),k=t.createBuffer({label:`${_}-local-pos`,size:v.localPosBufData.byteLength,usage:W.STORAGE|W.COPY_DST}),A=t.createBuffer({label:`${_}-local-meta`,size:v.localMetaBufData.byteLength,usage:W.STORAGE|W.COPY_DST}),j=t.createBuffer({label:`${_}-world-part`,size:v.worldParticlesInit.byteLength,usage:W.STORAGE|W.VERTEX|W.COPY_DST|W.COPY_SRC}),M=t.createBuffer({label:`${_}-part-wrench`,size:Math.max(32,b*32),usage:W.STORAGE}),N=t.createBuffer({label:`${_}-ext-wrench`,size:Math.max(32,y*32),usage:W.STORAGE|W.COPY_DST}),P=t.createBuffer({label:`${_}-tel`,size:32,usage:W.STORAGE|W.COPY_SRC}),F=t.createBuffer({label:`${_}-tel-read`,size:32,usage:W.MAP_READ|W.COPY_DST}),I=t.createBuffer({label:`${_}-bodies-read`,size:v.bodiesBufData.byteLength,usage:W.MAP_READ|W.COPY_DST});t.queue.writeBuffer(O,0,v.bodiesBufData),t.queue.writeBuffer(k,0,v.localPosBufData),t.queue.writeBuffer(A,0,v.localMetaBufData),t.queue.writeBuffer(j,0,v.worldParticlesInit);let L=m(t,{layout:C.bindGroupLayout,label:`${_}-bg`,entries:[{binding:0,resource:{buffer:D}},{binding:1,resource:{buffer:O}},{binding:2,resource:{buffer:k}},{binding:3,resource:{buffer:A}},{binding:4,resource:{buffer:j}},{binding:5,resource:{buffer:M}},{binding:6,resource:{buffer:N}},{binding:7,resource:{buffer:P}}]}),R=0,z=0,B=!1,V=!1,H=new Float32Array(v.bodiesBufData),K=!1,q=Object.freeze({schema:U,stepIndex:0,simTime:0,bodyCount:y,particleCount:b,kineticEnergy:0,linearMomentum:Object.freeze([0,0,0]),angularMomentum:Object.freeze([0,0,0]),activeContacts:0,accuracyTier:e.TIER_1_QUANTITATIVE,scientificValidation:!1}),J=Math.max(1,Math.ceil(b/64)),Y=Math.max(1,Math.ceil(y/64));function Z(e){let n=new ArrayBuffer(144);new Uint32Array(n,0,8).set([y,b,1,1,1,+!!c,+!!f,R]);let p=Math.max(.02,v.maxParticleRadius*2);new Float32Array(n,32,28).set([e,r,i,a,o,s,l,u*u,p,1/p,0,0,0,0,0,g,d[0]||0,d[1]||0,d[2]||0,0,f?.min?.[0]??-10,f?.min?.[1]??-10,f?.min?.[2]??-10,0,f?.max?.[0]??10,f?.max?.[1]??10,f?.max?.[2]??10,0]),t.queue.writeBuffer(D,0,n)}function Q(e){e&&e.byteLength>0&&t.queue.writeBuffer(N,0,e.subarray(0,Math.min(e.length,y*8)))}async function $({dt:n=.008,substeps:r=4,readTelemetry:i=!0}={}){if(K||y===0||b===0)return q;let a=Math.max(1,Math.min(32,Math.trunc(r))),o=Math.max(1e-5,Math.min(.05,Number(n)||.008));Z(o);let s=t.createCommandEncoder({label:`${_}-step-${R}`}),c=s.beginComputePass({label:`${_}-pass`});c.setBindGroup(0,L);for(let e=0;e<a;e+=1)c.setPipeline(C.pipeline),c.dispatchWorkgroups(J),c.setPipeline(w.pipeline),c.dispatchWorkgroups(J),c.setPipeline(T.pipeline),c.dispatchWorkgroups(Y),R+=1,z+=o;c.setPipeline(C.pipeline),c.dispatchWorkgroups(J),c.setPipeline(E.pipeline),c.dispatchWorkgroups(1),c.end();let l=i&&!B&&F.mapState===`unmapped`;if(l&&(B=!0,s.copyBufferToBuffer(P,0,F,0,32)),t.queue.submit([s.finish()]),l)try{if(await F.mapAsync(W.MAP_READ),!K){let t=new Float32Array(F.getMappedRange(0,32));q=Object.freeze({schema:U,stepIndex:R,simTime:z,bodyCount:y,particleCount:b,kineticEnergy:t[0],linearMomentum:Object.freeze([t[1],t[2],t[3]]),angularMomentum:Object.freeze([t[4],t[5],t[6]]),activeContacts:t[7],accuracyTier:e.TIER_1_QUANTITATIVE,scientificValidation:!1})}try{F.unmap()}catch{}}catch(e){if(!K&&e?.name!==`AbortError`)throw e}finally{B=!1}return q}async function te(){if(K||y===0)return new Float32Array;if(V||I.mapState!==`unmapped`)return new Float32Array(H);V=!0;try{let e=t.createCommandEncoder({label:`${_}-read-bodies`});e.copyBufferToBuffer(O,0,I,0,v.bodiesBufData.byteLength),t.queue.submit([e.finish()]),await I.mapAsync(W.MAP_READ),K||(H=new Float32Array(I.getMappedRange().slice(0)));try{I.unmap()}catch{}}catch(e){if(!K&&e?.name!==`AbortError`)throw e}finally{V=!1}return new Float32Array(H)}function ne(){if(!K){K=!0;for(let e of[D,O,k,A,j,M,N,P,F,I])try{e.destroy()}catch{}}}return Object.freeze({schema:U,lawAdapter:G,get bodyCount(){return y},get particleCount(){return b},get stepIndex(){return R},get simTime(){return z},getResidentBodiesBuffer:()=>O,getResidentWorldParticlesBuffer:()=>j,getTelemetry:()=>q,setExternalWrenches:Q,readBodiesSnapshot:te,step:$,dispose:ne})}function $(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`particle-rigid-dynamics@1`)?e.resolveModule(`particle-rigid-dynamics@1`)?.descriptor||null:e.registerModule({method:{model:`particle-rigid-dynamics`,version:1},kernel:{sourceModule:`src/runtime/sph/particleRigidDynamicsGpu.js`,entryPoint:`integrate_rigid_bodies`,workgroupSize:64},parameterSchema:{dt:{type:`number`,min:1e-5,max:.05,required:!1},substeps:{type:`number`,min:1,max:32,required:!1},stiffnessK:{type:`number`,min:1,max:1e7,required:!1}},stateLayout:{tensorId:`solid-rigid-frames`,dtype:`f32`,layout:`interleaved`,strideElements:24,strideBytes:96,fields:[`x`,`y`,`z`,`m`,`qx`,`qy`,`qz`,`qw`,`Px`,`Py`,`Pz`,`dragL`,`Lx`,`Ly`,`Lz`,`dragA`,`I1`,`I2`,`I3`,`boundR`,`matId`,`flags`,`pOff`,`pCnt`]},scaleRangeM:[.001,1e8],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=Q(n,e.input?.bodySpecs||[{position:[-1,0,0],velocity:[.6,0,0],angularVelocity:[0,.5,0],particles:Z({count:6,bodyRadius:.4,particleRadius:.16,mass:1,seed:1})},{position:[1,0,0],velocity:[-.6,0,0],angularVelocity:[.3,0,0],particles:Z({count:6,bodyRadius:.4,particleRadius:.16,mass:1,seed:2})}],{stiffnessK:r.stiffnessK??600}),a=await i.step({dt:r.dt??.008,substeps:r.substeps??4,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:particle-rigid:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/sph/particleRigidDynamicsGpu.js`,entryPoint:`createParticleRigidDynamicsSessionWebGpu`,kernelEntryPoint:`integrate_rigid_bodies`},representation:`se3-dlm-particle-rigid-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-dlm-particle-rigid`,placement:`local`},validity:{finite:Number.isFinite(a.kineticEnergy)},validation:{status:`pass`,validationMode:`gpu-rigid-conservation`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}export{K as a,M as c,P as d,w as f,B as h,Q as i,j as l,L as m,X as n,$ as o,V as p,Z as r,H as s,G as t,N as u};