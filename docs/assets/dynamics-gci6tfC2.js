import{x as e}from"./peercomputeCore-CtCMAkcT.js";import{c as t,i as n,u as r}from"./managedGpuDevice-DF0MDGvr.js";import{Ua as i,na as a,s_ as o}from"./src-BrKxCx2p.js";import{t as s}from"./ClosureRegistry-DJeJlc39.js";import{t as c}from"./ulgExoWebTuiBridge-DW0aE1qc.js";import{f as l,it as u,m as d,p as f,st as p}from"./nuclearStructureGpu-CXt_y7O7.js";import{g as m,h,m as g}from"./webgpuComputeLayout-CHUyeeFd.js";import{g as _,i as v,s as y}from"./reactionCandidates-CXAcWjCv.js";import{n as b}from"./radiationClosure-CzfZBgwa.js";import{r as x}from"./standardFormationEnthalpy-Bko6to6A.js";import{i as S,o as C,r as w}from"./materialPbrOpticsBridge-XpVwveaz.js";import{c as T,d as E,h as D,l as O,n as k}from"./particleRigidDynamicsGpu-Cb4l3S6W.js";import{i as A,n as ee,r as j,t as te}from"./webgpuCompat-Cd24itW3.js";import{t as M}from"./simulationModuleRegistry-CmKcwXyG.js";var N=`peercompute.ulg.dynamics-material-bank.v1`,P=`peercompute.ulg.dynamics-reaction-lut.v1`;function F(e,t,n){return Math.max(t,Math.min(n,Number.isFinite(e)?e:t))}function I(...e){for(let t of e){let e=Number(t);if(Number.isFinite(e)&&e>0)return e}return null}var ne=Object.freeze([Object.freeze({key:`H2O`,label:`Ice / Water (H₂O)`,family:`compound`,category:`volatile`}),Object.freeze({key:`Li`,label:`Lithium (Li · Floats)`,family:`element`,Z:3,category:`light-metal`}),Object.freeze({key:`K`,label:`Potassium (K · Floats)`,family:`element`,Z:19,category:`low-melt-metal`}),Object.freeze({key:`Na`,label:`Sodium (Na · Floats)`,family:`element`,Z:11,category:`low-melt-metal`}),Object.freeze({key:`Cs`,label:`Cesium (Cs)`,family:`element`,Z:55,category:`low-melt-metal`}),Object.freeze({key:`Ca`,label:`Calcium (Ca)`,family:`element`,Z:20,category:`light-metal`}),Object.freeze({key:`Mg`,label:`Magnesium (Mg)`,family:`element`,Z:12,category:`light-metal`}),Object.freeze({key:`SiO2`,label:`Silica Glass (SiO₂)`,family:`compound`,category:`brittle-ceramic`}),Object.freeze({key:`NaCl`,label:`Halite Salt (NaCl)`,family:`compound`,category:`ionic-crystal`}),Object.freeze({key:`Al2O3`,label:`Corundum (Al₂O₃)`,family:`compound`,category:`brittle-ceramic`}),Object.freeze({key:`Sn`,label:`Tin (Sn)`,family:`element`,Z:50,category:`low-melt-metal`}),Object.freeze({key:`Pb`,label:`Lead (Pb)`,family:`element`,Z:82,category:`dense-metal`}),Object.freeze({key:`Al`,label:`Aluminum (Al)`,family:`element`,Z:13,category:`light-metal`}),Object.freeze({key:`Cu`,label:`Copper (Cu)`,family:`element`,Z:29,category:`noble-metal`}),Object.freeze({key:`Au`,label:`Gold (Au)`,family:`element`,Z:79,category:`noble-metal`}),Object.freeze({key:`Fe`,label:`Iron (Fe)`,family:`element`,Z:26,category:`structural-metal`}),Object.freeze({key:`W`,label:`Tungsten (W)`,family:`element`,Z:74,category:`refractory-metal`}),Object.freeze({key:`Si`,label:`Silicon (Si)`,family:`element`,Z:14,category:`semiconductor`}),Object.freeze({key:`C`,label:`Carbon / Diamond (C)`,family:`element`,Z:6,category:`covalent`}),Object.freeze({key:`Fe2O3`,label:`Hematite (Fe₂O₃)`,family:`compound`,category:`oxide`})]),L=new Map;function R(e){let t=String(e??`Fe`).trim().toLowerCase();if(L.has(t))return L.get(t);let n=Math.trunc(Number(e)),r=!(n>=1&&n<=118)&&typeof e==`string`?O(e):null,a=!(n>=1&&n<=118)&&typeof e==`string`?T(e):null,o=null;if(n>=1&&n<=118)o=E(n);else if(typeof e==`string`&&!r&&!a){let t=e.trim();o=E(t),n=o?.Z||p(t)||0}let s=n>=1&&n<=118,c=s&&o?.bank||null,l=s?o?.atlas||null:r,d=s?null:a,f=!s&&[`h2o`,`ch4`,`nh3`,`co2`,`h2so4`].includes(t)?D(t,298.15):null,m=s?u(n)||c?.symbol||`Z${n}`:l?.formula||d?.formula||String(e),h=s?c?.name||m:d?.name||l?.formula||m,g=(s?c:d)?.phases?.find(e=>e.name===`solid`)||null,v=(s?c:d)?.phases?.find(e=>e.name===`liquid`)||null,b=(s?c:d)?.transitions?.find(e=>e.name===`melting`)||null,x=(s?c:d)?.transitions?.find(e=>e.name===`boiling`)||null,k=l?.mechanical||null,A=l?.thermodynamic||null,ee=l?.electromagnetic||null,j=null;if(!s&&!g&&!k)try{j=y(m)}catch{j=null}let te=!!(j&&j.atomCounts?.[1]&&j.atomCounts?.[8]&&j.elementCount>=3),M=!!(j&&[9,17,35,53].some(e=>j.atomCounts?.[e])),P=!!(j&&j.atomCounts?.[8]),ne=2500,R=900,z=650;if(j&&j.elements?.length){let e=0,t=0,n=0;for(let r of j.elements){let i=E(r.Z),a=i?.bank||null,o=i?.atlas||null,s=I(a?.phases?.find(e=>e.name===`solid`)?.densityKgPerM3,o?.mechanical?.densityKgPerM3,1800),c=_({[r.Z]:1});e+=r.count*c,t+=r.count*(c/Math.max(400,s)),n+=r.count}e>0&&t>0&&(ne=F(e/t*(te?1.25:1.35),900,9500),z=F(3*8.31446*n/e,220,2600)),te?R=610:M?R=980:P&&(R=1950)}let B=F(I(g?.densityKgPerM3,k?.densityKgPerM3,v?.densityKgPerM3,f?.densityKgM3,ne),80,25e3),V=F(I(v?.densityKgPerM3,A?.liquidDensityKgPerM3,f?.densityKgM3,B*.9),60,24e3),re=F(I(k?.bulkModulusPa,g?.bulkModulusPa,te?18e9:28e9),1e8,6e11),H=F(I(k?.shearModulusPa,g?.shearModulusPa,re*.42),5e7,5e11),ie=9*re*H/Math.max(1e6,3*re+H),U=F(Number.isFinite(Number(k?.poissonRatio))?Number(k.poissonRatio):(3*re-2*H)/Math.max(1e6,2*(3*re+H)),.05,.48),ae=re/Math.max(1e6,H),W=F(I(k?.cohesiveEnergyEv,te?2.8:3.2),.1,20),oe=F(I(b?.temperatureK,A?.meltingPointK,f?.tMeltK,R),14,4200),se=F(Math.max(oe+6,I(x?.temperatureK,A?.boilingPointK,f?.tBoilK,oe*1.9)),oe+6,7e3),ce=F(I(g?.heatCapacityJPerKgK,A?.heatCapacityCpJPerKgK,v?.heatCapacityJPerKgK,f?.cpJPerKgK,z),100,15e3),le=F(I(g?.thermalConductivityWPerMK,A?.thermalConductivityWPerMK,v?.thermalConductivityWPerMK,8),.04,550),ue=F(I(b?.latentHeatJPerKg,A?.latentHeatFusionJPerKg,ce*oe*.28),15e3,25e5),G=F(I(v?.dynamicViscosityPaS,A?.dynamicViscosityLiquidPaS,f?.viscosityPaS,.0012),1e-4,1),de=F(I(v?.surfaceTensionNPerM,A?.surfaceTensionNPerM,.072),.01,3.5),fe=260/Math.max(20,oe),pe=ee?.isMetal?`machined`:fe>.88?`ice`:`crystal`,me=s?S(n,{phase:`solid`,surfaceFinish:pe}):w(m,{phase:`solid`,surfaceFinish:pe}),he=me.metallic>=.45||ee?.isMetal===!0,ge=he?Math.max(ae,2.05):Math.min(ae,1.48),K=Number(ee?.bandGapEv),_e=Number(me.kRgb?.[1]??0),ve=!he&&_e<.04&&(!Number.isFinite(K)||K>2.8),ye=!s&&v?C(m):null,be=F(Number(ye&&Math.abs(Number(me.ior||1.45)-1.48)<.09?ye:me.ior||1.45),1.05,3.5),xe=ve?F(.86-.14*Math.max(0,be-1.33)-_e*12,.25,.9):0,Se=F((ie/35e9)**.26,.42,2.35),Ce=ge>=1.75?9.5+6*(ge-1.75):.58+.28*ge,q=F(.42*(W/3.5)**.55*(H/2e10)**.22*Ce,.28,14),J=F((fe-.78)/.22,0,1),we=F(he?.48-.14*F(B/2e4,0,1):.62-.1*xe,.24,.72),Te=F((he?.38:.46)*(1-.76*J),.09,.75),Ee=[...me.albedoLinear];if(ve&&Ee[0]>.88&&Ee[1]>.84&&Ee[2]>.8){let e=F((be-1.3)/1.1,0,1);Ee=[F(.42+.38*e,.25,.92),F(.76+.14*e,.55,.94),F(.92-.06*e,.72,.96)]}let De=Object.freeze({schema:N,key:m,lookupKey:t,name:h,family:s?`element`:`compound`,atomicNumber:s?n:null,crystalStructure:k?.crystalStructure||(s?`condensed`:`molecular-crystal`),rhoSolid:B,rhoLiquid:V,bulkModulusPa:re,shearModulusPa:H,youngsModulusPa:ie,poissonRatio:U,pughRatio:Number(ge.toFixed(3)),isDuctile:ge>=1.75,isMetal:he,cohesiveEv:W,meltTempK:oe,boilTempK:se,cpJKgK:ce,thermalCondWMK:le,latentHeatFusionJKg:ue,viscLiquidPaS:G,surfaceTensionNM:de,youngsEffNorm:Number(Se.toFixed(4)),fractureStressNorm:Number(q.toFixed(4)),restitution:Number(we.toFixed(3)),frictionMu:Number(Te.toFixed(3)),albedoLinear:Object.freeze(Ee),f0Rgb:me.f0Rgb,nRgb:me.nRgb,kRgb:me.kRgb,metallic:me.metallic,roughness:me.roughness,ior:be,transmission:Number(xe.toFixed(3)),pbrSource:me.source,accuracyTier:l?.accuracyTier||i.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1});return L.set(t,De),De}function z(e=ne.map(e=>e.key)){let t=(Array.isArray(e)&&e.length>0?e:[`Fe`,`H2O`]).map(e=>typeof e==`object`&&e?.rhoSolid?e:R(e?.key??e)),n=t.length,r=new Float32Array(Math.max(1,n)*24),i=new Map;for(let e=0;e<n;e+=1){let n=t[e];i.set(n.lookupKey,e),i.set(n.key.toLowerCase(),e);let a=e*24;r[a+0]=n.rhoSolid,r[a+1]=n.rhoLiquid,r[a+2]=n.youngsEffNorm,r[a+3]=n.pughRatio,r[a+4]=n.meltTempK,r[a+5]=n.boilTempK,r[a+6]=n.cpJKgK,r[a+7]=n.thermalCondWMK,r[a+8]=n.latentHeatFusionJKg,r[a+9]=n.viscLiquidPaS,r[a+10]=n.surfaceTensionNM,r[a+11]=n.fractureStressNorm,r[a+12]=n.albedoLinear[0],r[a+13]=n.albedoLinear[1],r[a+14]=n.albedoLinear[2],r[a+15]=n.metallic,r[a+16]=n.f0Rgb[0],r[a+17]=n.f0Rgb[1],r[a+18]=n.f0Rgb[2],r[a+19]=n.roughness,r[a+20]=n.ior,r[a+21]=n.transmission,r[a+22]=n.restitution,r[a+23]=n.frictionMu}return Object.freeze({schema:N,count:n,materials:Object.freeze(t),indexByKey:i,data:r})}function B(e){let t=e?.familyId||``;return t===`active-metal-water-hydroxide`?{activationTempK:235,rateScale:2.8,impulseScale:1.35}:t===`metal-oxide-redox-displacement`?{activationTempK:860,rateScale:3.4,impulseScale:.72}:t===`binary-ionic-synthesis`?(e.reactants||[]).some(e=>[9,17,35,53].some(t=>e.atomCounts?.[t]))?{activationTempK:255,rateScale:2.6,impulseScale:1.1}:{activationTempK:680,rateScale:2,impulseScale:.6}:t===`acid-base-neutralization`||t===`metal-acid-displacement`?{activationTempK:245,rateScale:2.5,impulseScale:.95}:{activationTempK:720,rateScale:2.1,impulseScale:.85}}function V(e){return String(e||``).trim().toLowerCase()}function re(e=ne.map(e=>e.key)){let t=Array.isArray(e)&&e.length>0?e:[`Fe`,`H2O`],n=[],r=new Set,i=e=>{let t=typeof e==`object`&&e?.key?e.key:String(e??``).trim();if(!t)return;let i=R(t),a=i.key.toLowerCase();r.has(a)||n.length>=48||(r.add(a),n.push(i.key))};for(let e of t)i(e);let a=[],o=n.length;for(let e=0;e<o;e+=1)for(let t=e+1;t<o;t+=1){let r=n[e],o=n[t],s=null;try{s=v(r,o)}catch{s=null}let c=s?.candidates?.[0]||null;if(!c||!c.atomBalance?.balanced)continue;let l=x(c),u=Number.isFinite(l?.reactionEnthalpyJPerBalancedEquation)?l.reactionEnthalpyJPerBalancedEquation:Number(c.energetics?.reactionEnthalpyJPerBalancedEquation);if(u<-1e4){for(let e of c.products||[])e?.formula&&i(e.formula);a.push({keyA:r,keyB:o,cand:c,ref:l,enthalpyJ:u})}}let s=z(n),c=s.count,l=new Float32Array(Math.max(1,c*c)*4);for(let e=0;e<c*c;e+=1)l[e*4+0]=-1,l[e*4+1]=99999,l[e*4+2]=0,l[e*4+3]=0;let u=[];for(let e of a){let t=s.indexByKey.get(V(e.keyA)),n=s.indexByKey.get(V(e.keyB));if(t===void 0||n===void 0||t===n)continue;let r=e.cand.products||[];if(!r.length)continue;let i=s.indexByKey.get(V(r[0].formula)),a=r[1]?s.indexByKey.get(V(r[1].formula)):i;if(i===void 0||a===void 0)continue;let o=V(e.cand.reactants?.[0]?.formula)===V(e.keyA),d=o?i:a,f=o?a:i,p=0;for(let t of e.cand.reactants||[])p+=(Number(t.coefficient)||1)*_(t.atomCounts||{});let m=F(Math.abs(e.enthalpyJ)/Math.max(.005,p),18e4,14e6),h=B(e.cand),g=(e,t,n)=>{let r=(e*c+t)*4;l[r+0]=n,l[r+1]=h.activationTempK,l[r+2]=m,l[r+3]=h.rateScale+h.impulseScale*.01};g(t,n,d),g(n,t,f),u.push(Object.freeze({equation:e.cand.equation,familyId:e.cand.familyId,leftKey:e.keyA,rightKey:e.keyB,productForLeft:s.materials[d].key,productForRight:s.materials[f].key,activationTempK:h.activationTempK,enthalpyKJPerEq:Number((e.enthalpyJ/1e3).toFixed(1)),specificExothermKJPerKg:Number((m/1e3).toFixed(0)),energeticsSource:e.ref?`nist-janaf-standard-enthalpy`:`ulg-reaction-candidates-stoichiometric`}))}return Object.freeze({materialTable:s,reactionTable:Object.freeze({schema:P,matCount:c,reactionCount:u.length,reactions:Object.freeze(u),data:l})})}var H=`peercompute.ulg.hybrid-rigid-sph-dynamics-gpu.v1`,ie=Object.freeze({Box:0,Cylinder:1,Sphere:2,Tetris_I:3,Tetris_J:4,Tetris_L:5,Tetris_O:6,Tetris_S:7,Tetris_T:8,Tetris_Z:9}),U=Object.freeze([`I`,`J`,`L`,`O`,`S`,`T`,`Z`]);function ae(e){let t={I:[[-1.5,.5,.5],[-.5,.5,.5],[.5,.5,.5],[1.5,.5,.5]],J:[[-1.5,1.5,.5],[-1.5,.5,.5],[-.5,.5,.5],[.5,.5,.5]],L:[[1.5,1.5,.5],[1.5,.5,.5],[.5,.5,.5],[-.5,.5,.5]],O:[[-.5,1.5,.5],[.5,1.5,.5],[-.5,.5,.5],[.5,.5,.5]],S:[[.5,1.5,.5],[-.5,1.5,.5],[-.5,.5,.5],[-1.5,.5,.5]],T:[[-.5,1.5,.5],[-1.5,.5,.5],[-.5,.5,.5],[.5,.5,.5]],Z:[[-1.5,1.5,.5],[-.5,1.5,.5],[-.5,.5,.5],[.5,.5,.5]]};return t[e]||t.T}var W=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),oe=Object.freeze({id:`hybrid-rigid-sph-dynamics`,lawNodeId:`law:hybrid-rigid-sph-dynamics`,orderConstraint:`after:material-polytope-lut-pack`,adapterMode:l.COUPLED_CONTINUUM_SOLID,spatialAuthority:d.CANONICAL_SS_EPOCH,reads:Object.freeze([`hybrid-rigid-frames`,`hybrid-world-particles`,`gate12-material-lut`,`ss-csr-cell-directory`]),writes:Object.freeze([`hybrid-rigid-frames`,`hybrid-world-particles`,`sph-density-pressure`]),accumulates:Object.freeze([`particle-wrenches`,`hybrid-dynamics-telemetry`]),pairedVolumeState:Object.freeze({v0Lane:`local-particles.rest_vol`,jLane:`sph-density-pressure.rho`}),conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`angular-momentum`]),validityDomain:Object.freeze({requiresNonDegenerateInertia:!0,maxCflDisplacementRadii:.45}),fallbackPolicy:f.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.01,100]),fundamentalLaws:Object.freeze([`rigid-body-se3-dlm-symplectic`,`hertz-mindlin-reduced-mass-coulomb-contact`,`localized-wcsph-poly6-spiky-akinci-buoyancy`,`fourier-heat-conduction-latent-melting`,`pugh-ductility-brittle-fracture`,`gate2-arrhenius-exothermic-chemical-reactions`])});function se({shape:e=`Box`,resolution:t=2,particleRadius:n=.14,material:r=null}={}){let i=typeof r==`object`&&r?.rhoSolid?r:R(r||`Fe`),a=Math.max(1,Math.min(4,Math.trunc(Number(t)||2))),o=Math.max(.03,Number(n)||.14),s=(2*o)**3*.96,c=i.rhoSolid*s,l=[],u=a*o;if(e===`Sphere`)if(a<=1)l.push({localPos:[0,0,0],radius:o,mass:c,restVol:s}),u=o;else{let e=a*o,t=(a-1)*o;for(let n=0;n<a;n+=1)for(let r=0;r<a;r+=1)for(let i=0;i<a;i+=1){let a=n*2*o-t,u=r*2*o-t,d=i*2*o-t;a*a+u*u+d*d<=e*e*.98&&l.push({localPos:[a,u,d],radius:o,mass:c,restVol:s})}l.length||l.push({localPos:[0,0,0],radius:o,mass:c,restVol:s}),u=e}else if(e===`Cylinder`){let e=a*o,t=(a-1)*o;for(let n=0;n<a;n+=1)for(let r=0;r<a;r+=1)for(let i=0;i<a;i+=1){let a=n*2*o-t,u=r*2*o-t,d=i*2*o-t;a*a+d*d<=e*e*1.15&&l.push({localPos:[a,u,d],radius:o,mass:c,restVol:s})}l.length||l.push({localPos:[0,0,0],radius:o,mass:c,restVol:s}),u=e}else if(e.startsWith(`Tetris_`)){let t=ae(e.slice(7)),n=a*2*o,r=(a-1)*o,i=[],d=0,f=0,p=0;for(let e of t){let t=e[0]*n,s=e[1]*n,c=e[2]*n;for(let e=0;e<a;e+=1)for(let n=0;n<a;n+=1)for(let l=0;l<a;l+=1){let a=t+e*2*o-r,u=s+n*2*o-r,m=c+l*2*o-r;i.push([a,u,m]),d+=a,f+=u,p+=m}}d/=i.length,f/=i.length,p/=i.length;for(let e of i)l.push({localPos:[e[0]-d,e[1]-f,e[2]-p],radius:o,mass:c,restVol:s});u=n}else{let e=(a-1)*o;for(let t=0;t<a;t+=1)for(let n=0;n<a;n+=1)for(let r=0;r<a;r+=1)a>=4&&t>0&&t<a-1&&n>0&&n<a-1&&r>0&&r<a-1||l.push({localPos:[t*2*o-e,n*2*o-e,r*2*o-e],radius:o,mass:c,restVol:s});u=a*o}return{particles:l,renderScale:u,restVol:s,particleMass:c}}function ce(e){return[-e[0],-e[1],-e[2],e[3]]}function le(e,t){return[e[3]*t[0]+t[3]*e[0]+(e[1]*t[2]-e[2]*t[1]),e[3]*t[1]+t[3]*e[1]+(e[2]*t[0]-e[0]*t[2]),e[3]*t[2]+t[3]*e[2]+(e[0]*t[1]-e[1]*t[0]),e[3]*t[3]-(e[0]*t[0]+e[1]*t[1]+e[2]*t[2])]}function ue({rigidBodySpecs:e=[],freeFluidParticles:t=[],materialTable:n=null}={}){let r=n||z(),i=e=>{if(typeof e==`number`&&Number.isInteger(e)&&e>=0&&e<r.count)return e;let t=String(e??`fe`).trim().toLowerCase();return r.indexByKey.get(t)??0},a=k(e.map(e=>({...e,materialId:i(e.materialId??e.materialKey??`Fe`)}))),o=a.bodyCount,s=a.particleCount,c=t.length,l=s+c,u=new Float32Array(Math.max(1,o)*32),d=new Float32Array(Math.max(1,l)*8),f=new Float32Array(Math.max(1,l)*12),p=a.maxParticleRadius||.14;for(let t=0;t<o;t+=1){let n=e[t],o=t*24,s=t*32,c=i(n.materialId??n.materialKey??`Fe`),l=r.materials[c],p=Number.isFinite(Number(n.temperatureK))?Number(n.temperatureK):293.15,m=Number.isFinite(Number(n.shapeId))?Number(n.shapeId):ie[n.shape]??0,h=Number(n.renderScale)||.28;for(let e=0;e<20;e+=1)u[s+e]=a.bodiesBufData[o+e];let g=a.bodiesBufData[o+3];u[s+20]=c,u[s+21]=m,u[s+22]=a.bodiesBufData[o+22],u[s+23]=a.bodiesBufData[o+23],u[s+24]=p,u[s+25]=1,u[s+26]=h,u[s+27]=g;let _=[a.bodiesBufData[o+4],a.bodiesBufData[o+5],a.bodiesBufData[o+6],a.bodiesBufData[o+7]],v=n.quaternion||[0,0,0,1],y=Math.hypot(...v)||1,b=v.map(e=>e/y),x=le(ce(_),b),S=Math.hypot(...x)||1;u[s+28]=x[0]/S,u[s+29]=x[1]/S,u[s+30]=x[2]/S,u[s+31]=x[3]/S;let C=Math.trunc(a.bodiesBufData[o+22]),w=Math.trunc(a.bodiesBufData[o+23]),T=+(p>=l.meltTempK),E=+(T===1);T===1&&(u[s+3]=0,u[s+25]=0);for(let e=0;e<w;e+=1){let r=C+e,i=a.localPosBufData[r*4+3],o=a.localMetaBufData[r*4+1],s=Number(n.particles?.[e]?.restVol)||(2*i)**3*.96,l=r*8;d[l+0]=a.localPosBufData[r*4+0],d[l+1]=a.localPosBufData[r*4+1],d[l+2]=a.localPosBufData[r*4+2],d[l+3]=i,d[l+4]=t,d[l+5]=o,d[l+6]=c,d[l+7]=s;let u=r*12,m=r*8;f[u+0]=a.worldParticlesInit[m+0],f[u+1]=a.worldParticlesInit[m+1],f[u+2]=a.worldParticlesInit[m+2],f[u+3]=i,f[u+4]=a.worldParticlesInit[m+4],f[u+5]=a.worldParticlesInit[m+5],f[u+6]=a.worldParticlesInit[m+6],f[u+7]=t,f[u+8]=p,f[u+9]=E,f[u+10]=0,f[u+11]=T}}for(let e=0;e<c;e+=1){let n=t[e],a=s+e,o=i(n.materialId??n.materialKey??`H2O`),c=r.materials[o],l=Math.max(.03,Number(n.radius)||.14);l>p&&(p=l);let u=Number(n.restVol)||(2*l)**3*.96,m=Number.isFinite(Number(n.regime))?Number(n.regime):1,h=m===1?c.rhoLiquid:c.rhoSolid,g=Number(n.mass)||h*u,_=Number.isFinite(Number(n.temperatureK))?Number(n.temperatureK):m===1?Math.max(295,c.meltTempK+20):293.15,v=a*8;d[v+0]=0,d[v+1]=0,d[v+2]=0,d[v+3]=l,d[v+4]=n.isBath?-2:-1,d[v+5]=g,d[v+6]=o,d[v+7]=u;let y=a*12;f[y+0]=Number(n.position?.[0])||0,f[y+1]=Number(n.position?.[1])||0,f[y+2]=Number(n.position?.[2])||0,f[y+3]=l,f[y+4]=Number(n.velocity?.[0])||0,f[y+5]=Number(n.velocity?.[1])||0,f[y+6]=Number(n.velocity?.[2])||0,f[y+7]=-1,f[y+8]=_,f[y+9]=m===3?2:+(m===1),f[y+10]=0,f[y+11]=m}return Object.freeze({bodyCount:o,rigidParticleCount:s,freeParticleCount:c,particleCount:l,maxParticleRadius:p,materialTable:r,bodiesData:u,localPartData:d,worldPartData:f})}var G=`
struct HybridParams {
  body_count: u32,
  particle_count: u32,
  grid_x: u32,
  grid_y: u32,
  grid_z: u32,
  cell_count: u32,
  mat_count: u32,
  step_index: u32,

  dt: f32,
  contact_omega: f32,    // natural contact frequency sqrt(k / m_eff) -> CFL-stable across 20x density contrast!
  sph_h: f32,            // SPH smoothing kernel radius (~2.65 * r)
  sph_c_sound: f32,      // WCSPH speed of sound (~20 m/s)

  thermal_gain: f32,     // visual/interactive Fourier thermal conduction rate
  fracture_gain: f32,    // impact stress -> brittle fracture sensitivity
  drag_linear: f32,
  max_speed: f32,

  gravity: vec4<f32>,    // xyz = gravity m/s^2, w = enable_box_bounds (1 or 0)
  box_min: vec4<f32>,    // xyz = domain min corner, w = sph_visc_scale
  box_max: vec4<f32>,    // xyz = domain max corner, w = sph_tension_scale
  grid_origin_inv: vec4<f32>, // xyz = grid min corner, w = inv_cell_size
  sphere_pos_r: vec4<f32>,    // xyz = wrecking sphere world pos, w = sphere radius (<=0 disables)
  sphere_vel_t: vec4<f32>,    // xyz = wrecking sphere velocity, w = sphere temperature K
  env_thermo: vec4<f32>,      // x = floor temp K, y = ambient temp K, z = floor_heat_gain, w = general_rxn_gain
  bath_flags: vec4<f32>,      // x = bath_thermal_on (1/0), y = bath_chem_gain, z = bath_conv_nu, w = ceiling_temp_k
};

struct MaterialRow {
  mech: vec4<f32>,    // x=rho_solid, y=rho_liquid, z=youngs_eff_norm, w=pugh_ratio
  thermo: vec4<f32>,  // x=melt_temp_k, y=boil_temp_k, z=cp_j_kg_k, w=thermal_cond_w_mk
  phase: vec4<f32>,   // x=latent_fus_j_kg, y=visc_liq_pa_s, z=surf_tension_n_m, w=fracture_stress_norm
  albedo: vec4<f32>,  // xyz=albedo_linear, w=metallic
  optics: vec4<f32>,  // xyz=f0_rgb, w=roughness
  surf: vec4<f32>,    // x=ior, y=transmission, z=restitution, w=friction_mu
};

struct HybridBody {
  pos_m: vec4<f32>,        // xyz = COM, w = mass_eff (<=0 inactive/static)
  quat: vec4<f32>,         // principal -> world
  lin_mom_drag: vec4<f32>, // xyz = world linear momentum P, w = linear_drag
  ang_mom_drag: vec4<f32>, // xyz = world angular momentum L, w = angular_drag
  inertia_r: vec4<f32>,    // xyz = principal moments I1,I2,I3, w = bounding radius
  info: vec4<f32>,         // x=mat_id, y=shape_id, z=p_off, w=p_cnt
  thermo_scale: vec4<f32>, // x=avg_temp_k, y=intact_frac, z=render_scale, w=init_mass
  mesh_q_off: vec4<f32>,   // principal -> mesh quat
};

struct LocalPart {
  lpos_r: vec4<f32>,  // xyz = principal-frame local pos, w = radius
  pmeta: vec4<f32>,   // x = body_id (-1 if free), y = mass_i, z = mat_id, w = rest_vol_i
};

struct WorldPart {
  pos_r: vec4<f32>,   // xyz = world pos, w = radius
  vel_b: vec4<f32>,   // xyz = world vel, w = body_id (-1 if free)
  thermo: vec4<f32>,  // x = temp_k, y = melt_frac [0..1], z = damage [0..1], w = regime (0=rigid,1=sph,2=fractured,3=vapor)
};

struct PartWrench {
  force_dt: vec4<f32>,   // xyz = total force (N), w = dT (K) thermal increment
  torque_str: vec4<f32>, // xyz = body contact torque (N*m), w = peak impact stress norm
  rxn_out: vec4<f32>,    // x = next_mat_id (-1 if unchanged), y = exothermic rxn_dT (K), z = impulse flag, w = reacted (0 or 1)
};

const PI_F: f32 = 3.14159265359;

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

fn world_omega_from_L(q: vec4<f32>, I_prin: vec3<f32>, L_world: vec3<f32>) -> vec3<f32> {
  let L_b = quat_rotate_inv(q, L_world);
  let w_b = L_b / max(I_prin, vec3<f32>(1e-6));
  return quat_rotate(q, w_b);
}

// Dullweber-Leimkuhler-McLachlan (1997) 5-stage symmetric symplectic principal-axis free rotation
fn dlm_free_rotate(q_in: vec4<f32>, I_prin: vec3<f32>, L_world: vec3<f32>, dt: f32) -> vec4<f32> {
  var q = normalize(q_in);
  var L_b = quat_rotate_inv(q, L_world);

  let r0a = axis_quat(0u, (L_b.x / max(1e-6, I_prin.x)) * (0.5 * dt));
  q = quat_mul(q, r0a); L_b = quat_rotate_inv(r0a, L_b);

  let r1a = axis_quat(1u, (L_b.y / max(1e-6, I_prin.y)) * (0.5 * dt));
  q = quat_mul(q, r1a); L_b = quat_rotate_inv(r1a, L_b);

  let r2 = axis_quat(2u, (L_b.z / max(1e-6, I_prin.z)) * dt);
  q = quat_mul(q, r2); L_b = quat_rotate_inv(r2, L_b);

  let r1b = axis_quat(1u, (L_b.y / max(1e-6, I_prin.y)) * (0.5 * dt));
  q = quat_mul(q, r1b); L_b = quat_rotate_inv(r1b, L_b);

  let r0b = axis_quat(0u, (L_b.x / max(1e-6, I_prin.x)) * (0.5 * dt));
  q = normalize(quat_mul(q, r0b));
  return q;
}

fn cell_coords_for_pos(p: vec3<f32>, params: HybridParams) -> vec3<i32> {
  let rel = (p - params.grid_origin_inv.xyz) * params.grid_origin_inv.w;
  return clamp(
    vec3<i32>(floor(rel)),
    vec3<i32>(0),
    vec3<i32>(i32(params.grid_x) - 1, i32(params.grid_y) - 1, i32(params.grid_z) - 1)
  );
}

fn cell_linear_idx(c: vec3<i32>, params: HybridParams) -> u32 {
  return u32(c.x) + u32(c.y) * params.grid_x + u32(c.z) * params.grid_x * params.grid_y;
}
`,de=`
${G}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> bodies: array<HybridBody>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read_write> world_parts: array<WorldPart>;
@group(0) @binding(4) var<storage, read_write> cell_counts: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read_write> active_counters: array<atomic<u32>>;

@compute @workgroup_size(64)
fn clear_cells(@builtin(global_invocation_id) gid: vec3<u32>) {
  let c = gid.x;
  if (c < params.cell_count + 1u) {
    atomicStore(&cell_counts[c], 0u);
  }
  if (c < 5u) {
    // Clear per-substep regime counts [0..3] and step reaction count [4]; preserve [5] cumulative reaction count!
    atomicStore(&active_counters[c], 0u);
  }
}

@compute @workgroup_size(64)
fn scatter_and_count(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }

  let lp = local_parts[i];
  var wp = world_parts[i];
  let reg = u32(round(wp.thermo.w));

  if (reg == 0u && lp.pmeta.x >= 0.0) {
    let bi = u32(round(lp.pmeta.x));
    if (bi < params.body_count) {
      let b = bodies[bi];
      let m = b.pos_m.w;
      if (m > 0.0) {
        let r_w = quat_rotate(b.quat, lp.lpos_r.xyz);
        let pos_w = b.pos_m.xyz + r_w;
        let v_cm = b.lin_mom_drag.xyz / m;
        let omega = world_omega_from_L(b.quat, b.inertia_r.xyz, b.ang_mom_drag.xyz);
        let vel_w = v_cm + cross(omega, r_w);
        wp.pos_r = vec4<f32>(pos_w, lp.lpos_r.w);
        wp.vel_b = vec4<f32>(vel_w, lp.pmeta.x);
        world_parts[i] = wp;
      } else {
        // Parent body dissolved -> ensure particle runs as free continuum/granular!
        wp.thermo.w = select(2.0, 1.0, wp.thermo.y >= 0.5);
        wp.vel_b.w = -1.0;
        world_parts[i] = wp;
      }
    }
  }

  let final_reg = u32(round(wp.thermo.w));
  if (final_reg == 0u) {
    atomicAdd(&active_counters[0], 1u);
  } else if (final_reg == 1u) {
    atomicAdd(&active_counters[1], 1u);
  } else if (final_reg == 2u) {
    atomicAdd(&active_counters[2], 1u);
  } else {
    atomicAdd(&active_counters[3], 1u);
  }

  let cc = cell_coords_for_pos(wp.pos_r.xyz, params);
  let cid = cell_linear_idx(cc, params);
  atomicAdd(&cell_counts[cid], 1u);
}
`,fe=`
${G}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> cell_counts: array<u32>;
@group(0) @binding(2) var<storage, read_write> cell_offsets: array<u32>;
@group(0) @binding(3) var<storage, read_write> cell_cursors: array<u32>;
@group(0) @binding(4) var<storage, read_write> block_sums: array<u32>;

var<workgroup> smem: array<u32, 512>;

@compute @workgroup_size(256)
fn scan_cells_local(
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let tid = lid.x;
  let base = wid.x * 512u;
  let total = params.cell_count + 1u;
  let i0 = base + tid;
  let i1 = base + tid + 256u;

  smem[tid] = select(0u, cell_counts[i0], i0 < total);
  smem[tid + 256u] = select(0u, cell_counts[i1], i1 < total);

  // Up-sweep (reduce)
  var offset = 1u;
  for (var d = 256u; d > 0u; d = d >> 1u) {
    workgroupBarrier();
    if (tid < d) {
      let ai = offset * (2u * tid + 1u) - 1u;
      let bi = offset * (2u * tid + 2u) - 1u;
      smem[bi] = smem[bi] + smem[ai];
    }
    offset = offset << 1u;
  }

  if (tid == 0u) {
    block_sums[wid.x] = smem[511];
    smem[511] = 0u;
  }

  // Down-sweep
  for (var d = 1u; d < 512u; d = d << 1u) {
    offset = offset >> 1u;
    workgroupBarrier();
    if (tid < d) {
      let ai = offset * (2u * tid + 1u) - 1u;
      let bi = offset * (2u * tid + 2u) - 1u;
      let t = smem[ai];
      smem[ai] = smem[bi];
      smem[bi] = smem[bi] + t;
    }
  }
  workgroupBarrier();

  if (i0 < total) { cell_offsets[i0] = smem[tid]; }
  if (i1 < total) { cell_offsets[i1] = smem[tid + 256u]; }
}

@compute @workgroup_size(256)
fn scan_block_sums(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let n_blocks = (params.cell_count + 1u + 511u) / 512u;
  smem[tid] = select(0u, block_sums[tid], tid < n_blocks);
  smem[tid + 256u] = select(0u, block_sums[tid + 256u], tid + 256u < n_blocks);

  var offset = 1u;
  for (var d = 256u; d > 0u; d = d >> 1u) {
    workgroupBarrier();
    if (tid < d) {
      let ai = offset * (2u * tid + 1u) - 1u;
      let bi = offset * (2u * tid + 2u) - 1u;
      smem[bi] = smem[bi] + smem[ai];
    }
    offset = offset << 1u;
  }
  if (tid == 0u) { smem[511] = 0u; }
  for (var d = 1u; d < 512u; d = d << 1u) {
    offset = offset >> 1u;
    workgroupBarrier();
    if (tid < d) {
      let ai = offset * (2u * tid + 1u) - 1u;
      let bi = offset * (2u * tid + 2u) - 1u;
      let t = smem[ai];
      smem[ai] = smem[bi];
      smem[bi] = smem[bi] + t;
    }
  }
  workgroupBarrier();

  if (tid < n_blocks) { block_sums[tid] = smem[tid]; }
  if (tid + 256u < n_blocks) { block_sums[tid + 256u] = smem[tid + 256u]; }
}

@compute @workgroup_size(256)
fn scan_cells_add(
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let tid = lid.x;
  let base = wid.x * 512u;
  let total = params.cell_count + 1u;
  let add_val = block_sums[wid.x];
  let i0 = base + tid;
  let i1 = base + tid + 256u;
  if (i0 < total) {
    let v = cell_offsets[i0] + add_val;
    cell_offsets[i0] = v;
    cell_cursors[i0] = v;
  }
  if (i1 < total) {
    let v = cell_offsets[i1] + add_val;
    cell_offsets[i1] = v;
    cell_cursors[i1] = v;
  }
}
`,pe=`
${G}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(2) var<storage, read_write> cell_cursors: array<atomic<u32>>;
@group(0) @binding(3) var<storage, read_write> sorted_indices: array<u32>;

@compute @workgroup_size(64)
fn bin_particles_csr(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  let cc = cell_coords_for_pos(world_parts[i].pos_r.xyz, params);
  let cid = cell_linear_idx(cc, params);
  let slot = atomicAdd(&cell_cursors[cid], 1u);
  if (slot < params.particle_count) {
    sorted_indices[slot] = i;
  }
}
`,me=`
${G}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(4) var<storage, read> cell_offsets: array<u32>;
@group(0) @binding(5) var<storage, read> sorted_indices: array<u32>;
@group(0) @binding(6) var<storage, read_write> sph_state: array<vec4<f32>>; // (rho, pressure, neighbor_cnt, boundary_psi)
@group(0) @binding(7) var<storage, read> active_counters: array<u32>;

@compute @workgroup_size(64)
fn sph_density_pressure(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }

  // Scale-adaptive dormancy: 0 fluid/vapor work when no continuum particles exist!
  if (active_counters[1] == 0u && active_counters[3] == 0u) {
    sph_state[i] = vec4<f32>(0.0);
    return;
  }

  let wp_i = world_parts[i];
  let reg_i = u32(round(wp_i.thermo.w));
  if (reg_i != 1u && reg_i != 3u) {
    sph_state[i] = vec4<f32>(0.0);
    return;
  }

  let lp_i = local_parts[i];
  let mat_i = materials[min(u32(round(lp_i.pmeta.z)), params.mat_count - 1u)];
  let rho0 = max(100.0, mat_i.mech.y); // Gate 1-2 liquid density rho_liquid!
  let h = params.sph_h;
  let h2 = h * h;
  let h9 = h2 * h2 * h2 * h2 * h;
  let poly6_c = 315.0 / (64.0 * PI_F * max(1e-9, h9));

  let pi = wp_i.pos_r.xyz;
  let cc = cell_coords_for_pos(pi, params);

  var rho = 0.0;
  var n_cnt = 0.0;

  for (var dz = -1; dz <= 1; dz = dz + 1) {
    let nz = cc.z + dz;
    if (nz < 0 || nz >= i32(params.grid_z)) { continue; }
    for (var dy = -1; dy <= 1; dy = dy + 1) {
      let ny = cc.y + dy;
      if (ny < 0 || ny >= i32(params.grid_y)) { continue; }
      for (var dx = -1; dx <= 1; dx = dx + 1) {
        let nx = cc.x + dx;
        if (nx < 0 || nx >= i32(params.grid_x)) { continue; }
        let cid = cell_linear_idx(vec3<i32>(nx, ny, nz), params);
        let start = cell_offsets[cid];
        let end = cell_offsets[cid + 1u];
        for (var s = start; s < end; s = s + 1u) {
          let j = sorted_indices[s];
          let d = pi - world_parts[j].pos_r.xyz;
          let r2 = dot(d, d);
          if (r2 >= h2) { continue; }
          let diff = h2 - r2;
          let w = poly6_c * diff * diff * diff;
          let lp_j = local_parts[j];
          let reg_j = u32(round(world_parts[j].thermo.w));
          // Akinci (2012) rigid-boundary virtual mass contribution psi_j = rho0_i * V_j * 1.05
          // (smooth boundary completeness so solids exert crisp volume displacement & exact buoyancy without spray!)
          let m_eff = select(rho0 * lp_j.pmeta.w * 1.05, lp_j.pmeta.y, reg_j == 1u || reg_j == 3u);
          rho = rho + m_eff * w;
          n_cnt = n_cnt + 1.0;
        }
      }
    }
  }

  // Analytical boundary volume displacement from the moving Actuator / Wrecking Sphere -> smooth bow wave & wake!
  let sp_r = params.sphere_pos_r.w;
  if (sp_r > 0.0) {
    let d_surf = length(pi - params.sphere_pos_r.xyz) - sp_r;
    if (d_surf < h) {
      let q_s = clamp(1.0 - max(0.0, d_surf) / max(1e-4, h), 0.0, 1.0);
      rho = rho + rho0 * 0.52 * q_s * q_s * q_s;
    }
  }

  let rho_safe = max(rho, rho0 * 0.5);
  let ratio = clamp(rho_safe / rho0, 0.5, 2.2);
  // Weakly-Compressible Tait EOS (gamma = 3, strictly non-negative -> zero tensile gnocchi clumping!)
  let c_s = params.sph_c_sound * sqrt(clamp(mat_i.mech.z, 0.45, 2.2));
  let B = (rho0 * c_s * c_s) / 3.0;
  let pressure = max(0.0, B * (ratio * ratio * ratio - 1.0));
  sph_state[i] = vec4<f32>(rho_safe, pressure, n_cnt, 0.0);
}
`,he=`
${`
${G}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read> bodies: array<HybridBody>;
@group(0) @binding(3) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(4) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(5) var<storage, read> cell_offsets: array<u32>;
@group(0) @binding(6) var<storage, read> sorted_indices: array<u32>;
@group(0) @binding(7) var<storage, read> sph_state: array<vec4<f32>>;
@group(0) @binding(8) var<storage, read_write> part_wrench: array<PartWrench>;
`}

fn zeta_from_restitution(e: f32) -> f32 {
  let ec = clamp(e, 0.08, 0.95);
  let ln_e = log(ec);
  return clamp(-ln_e / sqrt(PI_F * PI_F + ln_e * ln_e), 0.05, 0.95);
}

@compute @workgroup_size(64)
fn solve_coupled_forces(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }

  let wp_i = world_parts[i];
  let lp_i = local_parts[i];
  let pi = wp_i.pos_r.xyz;
  let ri = wp_i.pos_r.w;
  let vi = wp_i.vel_b.xyz;
  let bi_f = wp_i.vel_b.w;
  let reg_i = u32(round(wp_i.thermo.w));
  let Ti = wp_i.thermo.x;
  let mi = max(1e-4, lp_i.pmeta.y);
  let Vi = max(1e-6, lp_i.pmeta.w);
  let mat_i = materials[min(u32(round(lp_i.pmeta.z)), params.mat_count - 1u)];

  let is_rigid_i = (reg_i == 0u && bi_f >= 0.0);
  var lever_i = vec3<f32>(0.0);
  var omega_i = vec3<f32>(0.0);
  if (is_rigid_i) {
    let b_i = bodies[u32(round(bi_f))];
    lever_i = pi - b_i.pos_m.xyz;
    if (b_i.pos_m.w > 0.0) {
      omega_i = world_omega_from_L(b_i.quat, b_i.inertia_r.xyz, b_i.ang_mom_drag.xyz);
    }
  }

  let h = params.sph_h;
  let h2 = h * h;
  let h6 = h2 * h2 * h2;
  let spiky_grad_c = -45.0 / (PI_F * max(1e-9, h6));
  let visc_lap_c = 45.0 / (PI_F * max(1e-9, h6));
  let sph_i = sph_state[i];
  let rho_i = max(100.0, select(mat_i.mech.y, sph_i.x, sph_i.x > 10.0));
  let p_i = sph_i.y;

  var f_sum = vec3<f32>(0.0);
  var t_sum = vec3<f32>(0.0);
  var heat_power_w = 0.0; // Watts (J/s)
  var peak_stress = 0.0;

  let cc = cell_coords_for_pos(pi, params);
  let omega_n = params.contact_omega;
  let k_cond_i = mat_i.thermo.w;
  let is_bath_i = (lp_i.pmeta.x < -1.5);
  let bath_thermo_on = (params.bath_flags.x > 0.5);
  let bath_nu = max(1.0, params.bath_flags.z);
  let thermo_active_i = (!is_bath_i) || bath_thermo_on;

  for (var dz = -1; dz <= 1; dz = dz + 1) {
    let nz = cc.z + dz;
    if (nz < 0 || nz >= i32(params.grid_z)) { continue; }
    for (var dy = -1; dy <= 1; dy = dy + 1) {
      let ny = cc.y + dy;
      if (ny < 0 || ny >= i32(params.grid_y)) { continue; }
      for (var dx = -1; dx <= 1; dx = dx + 1) {
        let nx = cc.x + dx;
        if (nx < 0 || nx >= i32(params.grid_x)) { continue; }
        let cid = cell_linear_idx(vec3<i32>(nx, ny, nz), params);
        let start = cell_offsets[cid];
        let end = cell_offsets[cid + 1u];

        for (var s = start; s < end; s = s + 1u) {
          let j = sorted_indices[s];
          if (j == i) { continue; }

          let wp_j = world_parts[j];
          let bj_f = wp_j.vel_b.w;
          let reg_j = u32(round(wp_j.thermo.w));
          // Skip rigid intra-body pairs except internal Fourier thermal diffusion!
          let same_rigid_body = (is_rigid_i && reg_j == 0u && bi_f == bj_f);

          let dp = pi - wp_j.pos_r.xyz;
          let dist2 = dot(dp, dp);
          let rj = wp_j.pos_r.w;
          let r_sum = ri + rj;
          if (dist2 >= h2 || dist2 < 1e-10) { continue; }
          let dist = sqrt(dist2);
          let n = dp / dist;

          let lp_j = local_parts[j];
          let mat_j = materials[min(u32(round(lp_j.pmeta.z)), params.mat_count - 1u)];
          let Tj = wp_j.thermo.x;
          let is_bath_j = (lp_j.pmeta.x < -1.5);
          let thermo_pair_ok = thermo_active_i && ((!is_bath_j) || bath_thermo_on);

          // 1. Fourier + convective Nusselt heat conduction across contacting / close neighbors
          if (thermo_pair_ok && dist < r_sum * 1.38) {
            let k_eff = (2.0 * k_cond_i * mat_j.thermo.w) / max(0.05, k_cond_i + mat_j.thermo.w);
            let area_eff = PI_F * ri * ri;
            let contact_w = clamp(1.38 - dist / max(1e-4, r_sum), 0.0, 1.0);
            let v_rel_th = length(vi - wp_j.vel_b.xyz);
            let conv_mult = select(1.0, bath_nu * (1.0 + clamp(v_rel_th * 0.25, 0.0, 1.2)), is_bath_i || is_bath_j);
            heat_power_w = heat_power_w + k_eff * area_eff * (Tj - Ti) / max(0.04, dist) * contact_w * conv_mult;
          }

          if (same_rigid_body) { continue; }

          let mj = max(1e-4, lp_j.pmeta.y);
          let Vj = max(1e-6, lp_j.pmeta.w);
          let is_fluid_i = (reg_i == 1u);
          let is_fluid_j = (reg_j == 1u);

          // 2. LOCALIZED SPH FLUID <-> FLUID
          if (is_fluid_i && is_fluid_j) {
            let sph_j = sph_state[j];
            let rho_j = max(100.0, select(mat_j.mech.y, sph_j.x, sph_j.x > 10.0));
            let p_j = sph_j.y;
            let q = h - dist;
            // Symmetric Spiky pressure force: -m_i * m_j * (P_i/rho_i^2 + P_j/rho_j^2) * gradW
            let grad_w_mag = spiky_grad_c * q * q; // negative
            let f_press = -mi * mj * (p_i / (rho_i * rho_i) + p_j / (rho_j * rho_j)) * grad_w_mag * n;

            // Physical dynamic viscosity Laplacian + Andrade sub-melting thickening when cooling near T_m!
            let cool_factor = clamp((mat_i.thermo.x - Ti) / 35.0, 0.0, 1.0);
            let mu_eff = (0.5 * (mat_i.phase.y + mat_j.phase.y) * 20.0 + 0.09 + 0.90 * cool_factor) * params.box_min.w;
            let lap_w = visc_lap_c * q;
            let f_visc = mi * mj * (mu_eff / (rho_i * rho_j)) * (wp_j.vel_b.xyz - vi) * lap_w;

            // Akinci (2013) surface tension cohesion scaled by real Gate 1-2 gamma_surf (N/m)!
            let gamma_pair = 0.5 * (mat_i.phase.z + mat_j.phase.z) * params.box_max.w;
            let u = dist / h;
            let coh_k = select(
              2.0 * pow(max(0.0, 1.0 - u), 3.0) * pow(u, 3.0) - (1.0 / 64.0),
              pow(max(0.0, 1.0 - u), 3.0) * pow(u, 3.0),
              u > 0.5
            );
            let f_coh = -gamma_pair * mi * 22.0 * clamp(coh_k, -0.012, 0.045) * n;

            // Mild core separation preventing complete overlap under heavy compression
            var f_core = vec3<f32>(0.0);
            if (dist < r_sum * 0.72) {
              let ov = r_sum * 0.72 - dist;
              f_core = n * (mi * omega_n * omega_n * 0.35 * ov);
            }
            f_sum = f_sum + f_press + f_visc + f_coh + f_core;
            continue;
          }

          // 3. TWO-WAY FLUID <-> SOLID COUPLING (Exact Akinci 2012 Eq. 6 Symmetric 2*P/rho^2 Buoyancy + Critically-Damped Displacement!)
          if (is_fluid_i && !is_fluid_j) {
            // Fluid particle i displaced cleanly out of solid j's volume (critically damped -> zero elastic spray!)
            let q = h - dist;
            let psi_j = mat_i.mech.y * Vj;
            let grad_w_mag = spiky_grad_c * q * q;
            let f_p = -mi * psi_j * (2.0 * p_i / (rho_i * rho_i)) * grad_w_mag * n;
            var f_rep = vec3<f32>(0.0);
            let r_excl = r_sum * 1.06;
            if (dist < r_excl) {
              let ov = min(r_excl - dist, 0.65 * r_sum);
              let m_eff_sf = (mi * mj) / max(1e-5, mi + mj);
              let k_sf = m_eff_sf * omega_n * omega_n * 0.95;
              let c_sf = 2.0 * sqrt(max(1e-6, k_sf * m_eff_sf));
              let v_rel = vi - wp_j.vel_b.xyz;
              let vn = dot(v_rel, n);
              let f_n = max(0.0, k_sf * ov - c_sf * vn);
              let f_d = -(v_rel - vn * n) * (m_eff_sf * 4.8);
              f_rep = f_n * n + f_d;
            }
            f_sum = f_sum + f_p + f_rep;
            continue;
          }
          if (!is_fluid_i && is_fluid_j) {
            // Solid particle i receives EXACT EQUAL-AND-OPPOSITE reaction force + Archimedes buoyancy + hydrodynamic torque!
            let sph_j = sph_state[j];
            let rho_j = max(100.0, select(mat_j.mech.y, sph_j.x, sph_j.x > 10.0));
            let p_j = sph_j.y;
            let q = h - dist;
            let psi_i = mat_j.mech.y * Vi;
            let grad_w_mag = spiky_grad_c * q * q;
            let f_p = -mj * psi_i * (2.0 * p_j / (rho_j * rho_j)) * grad_w_mag * n;
            var f_rep = vec3<f32>(0.0);
            let r_excl = r_sum * 1.06;
            if (dist < r_excl) {
              let ov = min(r_excl - dist, 0.65 * r_sum);
              let m_eff_sf = (mi * mj) / max(1e-5, mi + mj);
              let k_sf = m_eff_sf * omega_n * omega_n * 0.95;
              let c_sf = 2.0 * sqrt(max(1e-6, k_sf * m_eff_sf));
              let v_rel = vi - wp_j.vel_b.xyz;
              let vn = dot(v_rel, n);
              let f_n = max(0.0, k_sf * ov - c_sf * vn);
              let f_d = -(v_rel - vn * n) * (m_eff_sf * 4.8);
              f_rep = f_n * n + f_d;
            }
            let f_fluid = f_p + f_rep;
            f_sum = f_sum + f_fluid;
            if (is_rigid_i) {
              t_sum = t_sum + cross(lever_i - ri * n, f_fluid);
            }
            continue;
          }

          // 4. SOLID <-> SOLID REDUCED-MASS HERTZ-MINDLIN + COULOMB FRICTION + IMPACT STRESS
          if (dist < r_sum && reg_i != 3u && reg_j != 3u) {
            let overlap = min(r_sum - dist, 0.55 * r_sum);
            let m_eff = (mi * mj) / max(1e-5, mi + mj);
            // Pairwise effective Young's modulus scale from Gate 1-2 bank
            let e_pair = (2.0 * mat_i.mech.z * mat_j.mech.z) / max(0.1, mat_i.mech.z + mat_j.mech.z);
            let k_pair = m_eff * omega_n * omega_n * e_pair;
            let e_rest = 0.5 * (mat_i.surf.z + mat_j.surf.z);
            let zeta = zeta_from_restitution(e_rest);
            let c_pair = 2.0 * zeta * sqrt(max(1e-6, k_pair * m_eff));
            let mu_pair = 0.5 * (mat_i.surf.w + mat_j.surf.w);

            var omega_j = vec3<f32>(0.0);
            if (reg_j == 0u && bj_f >= 0.0) {
              let b_j = bodies[u32(round(bj_f))];
              if (b_j.pos_m.w > 0.0) {
                omega_j = world_omega_from_L(b_j.quat, b_j.inertia_r.xyz, b_j.ang_mom_drag.xyz);
              }
            }
            let r_arm_i = ri - 0.5 * overlap;
            let r_arm_j = rj - 0.5 * overlap;
            let vc_i = vi + cross(omega_i, -r_arm_i * n);
            let vc_j = wp_j.vel_b.xyz + cross(omega_j, r_arm_j * n);
            let v_rel = vc_i - vc_j;
            let vn = dot(v_rel, n);

            // Nonlinear Hertzian softening near zero overlap + full stiffness on deep impact
            let strain = overlap / max(1e-4, r_sum);
            let f_spring = k_pair * overlap * (0.65 + 0.70 * sqrt(strain));
            let f_damp = select(0.0, -c_pair * vn, vn < 0.0);
            let f_n = max(0.0, f_spring + f_damp);

            let vt = v_rel - vn * n;
            let vtm = length(vt);
            var f_t = vec3<f32>(0.0);
            if (vtm > 1e-5) {
              let f_t_mag = min(mu_pair * f_n, c_pair * 1.6 * vtm);
              f_t = -(vt / vtm) * f_t_mag;
            }
            let f_c = f_n * n + f_t;
            f_sum = f_sum + f_c;
            if (is_rigid_i) {
              t_sum = t_sum + cross(lever_i - r_arm_i * n, f_c);
            }

            // Normalized impact stress sigma ~ (impact_speed * sqrt(rho_j / rho_i) + strain * E_pair) for brittle fracture!
            let impact_v = max(0.0, -vn);
            let mass_imp = sqrt(clamp(mat_j.mech.x / max(100.0, mat_i.mech.x), 0.15, 12.0));
            let stress_ij = (impact_v * 0.16 * mass_imp + strain * 1.4 * e_pair) * params.fracture_gain;
            peak_stress = max(peak_stress, stress_ij);
          }
        }
      }
    }
  }

  // 5. INTERACTIVE THERMAL / KINETIC WRECKING SPHERE COLLISION + FOURIER HEATING
  let sp_r = params.sphere_pos_r.w;
  if (sp_r > 0.0) {
    let dp_s = pi - params.sphere_pos_r.xyz;
    let d_s = length(dp_s);
    let touch_r = sp_r + ri;
    if (d_s > 1e-5 && d_s < touch_r + ri * 0.85) {
      let n_s = dp_s / d_s;
      let T_sphere = params.sphere_vel_t.w;
      // Direct thermal conduction + convective boundary-layer heating from the sphere
      if (thermo_active_i) {
        let prox = clamp(1.0 - max(0.0, d_s - touch_r) / max(0.05, ri * 0.85), 0.0, 1.0);
        let k_sp = max(25.0, k_cond_i);
        let sp_conv = select(1.0, bath_nu * 0.65, is_bath_i);
        heat_power_w = heat_power_w + k_sp * (PI_F * ri * ri) * (T_sphere - Ti) / max(0.06, ri) * prox * 2.4 * sp_conv;
      }

      let touch_eff = select(touch_r, sp_r + ri * 1.06, reg_i == 1u);
      if (d_s < touch_eff) {
        let ov = min(touch_eff - d_s, 0.72 * ri);
        let v_rel = (vi + cross(omega_i, -ri * n_s)) - params.sphere_vel_t.xyz;
        let vn = dot(v_rel, n_s);
        let k_w = select(
          mi * omega_n * omega_n * clamp(mat_i.mech.z, 0.5, 2.2) * 1.25,
          mi * omega_n * omega_n * 1.15,
          reg_i == 1u
        );
        let c_w = select(
          2.0 * zeta_from_restitution(mat_i.surf.z) * sqrt(max(1e-6, k_w * mi)),
          2.0 * sqrt(max(1e-6, k_w * mi)),
          reg_i == 1u
        );
        let f_n = select(
          max(0.0, k_w * ov + select(0.0, -c_w * vn, vn < 0.0)),
          max(0.0, k_w * ov - c_w * vn),
          reg_i == 1u
        );
        let vt = v_rel - vn * n_s;
        let vtm = length(vt);
        let f_t = select(
          select(vec3<f32>(0.0), -(vt / max(1e-5, vtm)) * min(mat_i.surf.w * f_n, c_w * 1.4 * vtm), vtm > 1e-5),
          -vt * (mi * 4.2),
          reg_i == 1u
        );
        let f_sp = f_n * n_s + f_t;
        f_sum = f_sum + f_sp;
        if (is_rigid_i) {
          t_sum = t_sum + cross(lever_i - ri * n_s, f_sp);
        }
        let impact_v = max(0.0, -vn);
        peak_stress = max(peak_stress, (impact_v * 0.22 + (ov / max(1e-4, ri)) * 0.8) * params.fracture_gain);
      }
    }
  }

  // 6. CONTAINMENT BOX WALLS + HEATED/COOLED LABORATORY FLOOR PLATE
  if (params.gravity.w > 0.5) {
    let bmin = params.box_min.xyz;
    let bmax = params.box_max.xyz;
    let k_wall = mi * omega_n * omega_n * clamp(mat_i.mech.z, 0.5, 2.0);
    let c_wall = 2.0 * zeta_from_restitution(mat_i.surf.z) * sqrt(max(1e-6, k_wall * mi));
    let mu_wall = mat_i.surf.w;

    // Floor thermal conduction when particle rests within 1.8*r of floor y = bmin.y,
    // plus convective / radiative heat exchange with heated/cryogenic laboratory plate,
    // AND cold condenser ceiling plate at y = bmax.y so rising steam condenses and rains back down!
    if (thermo_active_i) {
      let floor_gap = max(0.0, pi.y - (bmin.y + ri));
      let T_floor = params.env_thermo.x;
      let fl_conv = select(1.0, bath_nu * 0.55, is_bath_i);
      if (floor_gap < ri * 1.8) {
        let f_prox = clamp(1.0 - floor_gap / max(0.04, ri * 1.8), 0.0, 1.0);
        let k_fl = max(18.0, k_cond_i);
        heat_power_w = heat_power_w + k_fl * (PI_F * ri * ri) * (T_floor - Ti) / max(0.05, ri) * f_prox * params.env_thermo.z * fl_conv;
      }
      if (floor_gap < 3.5) {
        let rad_view = 1.0 / (1.0 + floor_gap * floor_gap * 0.65);
        heat_power_w = heat_power_w + 22.0 * (PI_F * ri * ri) * (T_floor - Ti) * rad_view * select(1.0, 2.2, is_bath_i);
      }

      // Cold condenser ceiling plate at y = bmax.y (Nusselt film condensation for rising vapor reg == 3u!)
      let T_ceil = params.bath_flags.w;
      let ceil_gap = max(0.0, (bmax.y - ri) - pi.y);
      if (ceil_gap < ri * 3.0) {
        let c_prox = clamp(1.0 - ceil_gap / max(0.05, ri * 3.0), 0.0, 1.0);
        let k_cl = max(24.0, k_cond_i);
        let cl_conv = select(1.0, max(5.5, bath_nu) * 2.4, reg_i == 3u);
        heat_power_w = heat_power_w + k_cl * (PI_F * ri * ri) * (T_ceil - Ti) / max(0.05, ri) * c_prox * params.env_thermo.z * cl_conv;
      }
      if (ceil_gap < 4.0) {
        let ceil_view = 1.0 / (1.0 + ceil_gap * ceil_gap * 0.45);
        heat_power_w = heat_power_w + 42.0 * (PI_F * ri * ri) * (T_ceil - Ti) * ceil_view * select(1.0, 3.6, reg_i == 3u);
      }
    }

    for (var ax = 0u; ax < 3u; ax = ax + 1u) {
      let c = pi[ax];
      if (c - ri < bmin[ax]) {
        let ov = min((bmin[ax] + ri) - c, ri);
        var n = vec3<f32>(0.0); n[ax] = 1.0;
        let vc = vi + cross(omega_i, -ri * n);
        let vn = dot(vc, n);
        let fn_w = max(0.0, k_wall * ov + select(0.0, -c_wall * vn, vn < 0.0));
        let vt = vc - vn * n;
        let vtm = length(vt);
        let ft = select(vec3<f32>(0.0), -(vt / max(1e-5, vtm)) * min(mu_wall * fn_w, c_wall * 1.4 * vtm), vtm > 1e-5);
        let fw = fn_w * n + ft;
        f_sum = f_sum + fw;
        if (is_rigid_i) {
          t_sum = t_sum + cross(lever_i - ri * n, fw);
        }
        if (ax == 1u) {
          peak_stress = max(peak_stress, max(0.0, -vn) * 0.14 * params.fracture_gain);
        }
      } else if (c + ri > bmax[ax]) {
        let ov = min((c + ri) - bmax[ax], ri);
        var n = vec3<f32>(0.0); n[ax] = -1.0;
        let vc = vi + cross(omega_i, -ri * n);
        let vn = dot(vc, n);
        let fn_w = max(0.0, k_wall * ov + select(0.0, -c_wall * vn, vn < 0.0));
        let vt = vc - vn * n;
        let vtm = length(vt);
        let ft = select(vec3<f32>(0.0), -(vt / max(1e-5, vtm)) * min(mu_wall * fn_w, c_wall * 1.4 * vtm), vtm > 1e-5);
        let fw = fn_w * n + ft;
        f_sum = f_sum + fw;
        if (is_rigid_i) {
          t_sum = t_sum + cross(lever_i - ri * n, fw);
        }
      }
    }
  }

  // Gentle ambient convective relaxation toward env_thermo.y (ambient room air)
  if (thermo_active_i) {
    let T_amb = params.env_thermo.y;
    heat_power_w = heat_power_w + 1.8 * (PI_F * ri * ri) * (T_amb - Ti);
  }

  // Convert heat power (W) -> temperature / enthalpy step dT = (P * dt / (m * C_p)) * thermal_gain * tabletop_fourier_scale
  // (Tabletop 10 cm/unit laboratory specimen scale: Fourier diffusivity k/(rho*C_p*L^2) scales as 1/L^2!)
  let heat_cap_j_k = max(0.05, mi * mat_i.thermo.z);
  let dT = clamp((heat_power_w * params.dt / heat_cap_j_k) * params.thermal_gain * 26.2, -65.0, 65.0);

  part_wrench[i].force_dt = vec4<f32>(f_sum, dT);
  part_wrench[i].torque_str = vec4<f32>(t_sum, peak_stress);
  part_wrench[i].rxn_out = vec4<f32>(-1.0, 0.0, 0.0, 0.0);
}
`,ge=`
${G}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read> reaction_lut: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(4) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(5) var<storage, read> cell_offsets: array<u32>;
@group(0) @binding(6) var<storage, read> sorted_indices: array<u32>;
@group(0) @binding(7) var<storage, read_write> part_wrench: array<PartWrench>;
@group(0) @binding(8) var<storage, read_write> active_counters: array<atomic<u32>>;

fn rxn_hash01(a: u32, b: u32, s: u32) -> f32 {
  var h = a * 747796405u + b * 2891336453u + s * 1664525u + 1013904223u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  return f32(h & 0x00ffffffu) / 16777216.0;
}

@compute @workgroup_size(64)
fn evaluate_chemical_reactions(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  let general_rxn_gain = params.env_thermo.w;
  let bath_rxn_gain = params.bath_flags.y;
  if (general_rxn_gain <= 0.0001 && bath_rxn_gain <= 0.0001) { return; }

  let wp_i = world_parts[i];
  let lp_i = local_parts[i];
  let is_bath_i = (lp_i.pmeta.x < -1.5);
  let mi_id = min(u32(round(lp_i.pmeta.z)), params.mat_count - 1u);
  let mi = max(1e-4, lp_i.pmeta.y);
  let mat_i = materials[mi_id];
  let pi = wp_i.pos_r.xyz;
  let ri = wp_i.pos_r.w;
  let Ti = wp_i.thermo.x;
  let cc = cell_coords_for_pos(pi, params);

  var triggered = false;
  var chosen_mat = -1.0;
  var chosen_dT = 0.0;
  var recoil_f = vec3<f32>(0.0);

  for (var dz = -1; dz <= 1 && !triggered; dz = dz + 1) {
    let nz = cc.z + dz;
    if (nz < 0 || nz >= i32(params.grid_z)) { continue; }
    for (var dy = -1; dy <= 1 && !triggered; dy = dy + 1) {
      let ny = cc.y + dy;
      if (ny < 0 || ny >= i32(params.grid_y)) { continue; }
      for (var dx = -1; dx <= 1 && !triggered; dx = dx + 1) {
        let nx = cc.x + dx;
        if (nx < 0 || nx >= i32(params.grid_x)) { continue; }
        let cid = cell_linear_idx(vec3<i32>(nx, ny, nz), params);
        let start = cell_offsets[cid];
        let end = cell_offsets[cid + 1u];
        for (var s = start; s < end; s = s + 1u) {
          let j = sorted_indices[s];
          if (j == i) { continue; }
          let lp_j = local_parts[j];
          let is_bath_j = (lp_j.pmeta.x < -1.5);
          let pair_rxn_gain = select(general_rxn_gain, bath_rxn_gain, is_bath_i || is_bath_j);
          if (pair_rxn_gain <= 0.0001) { continue; }
          let mj_id = min(u32(round(lp_j.pmeta.z)), params.mat_count - 1u);
          let rxn = reaction_lut[mi_id * params.mat_count + mj_id];
          if (rxn.x < -0.5) { continue; }

          let wp_j = world_parts[j];
          let dp = pi - wp_j.pos_r.xyz;
          let dist2 = dot(dp, dp);
          let r_contact = (ri + wp_j.pos_r.w) * 1.34;
          if (dist2 > r_contact * r_contact || dist2 < 1e-10) { continue; }

          let T_act = rxn.y;
          let Tj = wp_j.thermo.x;
          let T_iface = max(Ti, Tj) + 0.15 * abs(Ti - Tj);
          // Strict Arrhenius ignition gate (e.g., Thermite stays inert at 293 K until heated past ~860 K!)
          if (T_iface < T_act * 0.88) { continue; }

          let arrh = clamp((T_iface - T_act * 0.86) / max(35.0, T_act * 0.18), 0.0, 1.0);
          let rate_k = rxn.w;
          let p_react = clamp(arrh * rate_k * pair_rxn_gain * params.dt * 22.0, 0.0, 0.92);
          if (rxn_hash01(i, j, params.step_index) < p_react) {
            let dist = sqrt(dist2);
            let n = dp / dist;
            chosen_mat = rxn.x;
            let prod_mat = materials[min(u32(round(rxn.x)), params.mat_count - 1u)];
            // Exothermic enthalpy release Delta H_rxn / C_p -> local temperature surge!
            chosen_dT = clamp((rxn.z / max(220.0, mat_i.thermo.z)) * 0.62, 140.0, 2850.0);
            // Physical gas-generation vs condensed-phase recoil:
            // Reactions evolving low-boiling gas (e.g., H2 T_b=20 K, CO2) drive vigorous expansion recoil,
            // while gasless condensed redox (e.g., Thermite Al+Fe2O3 -> Al2O3 + molten Fe) stays in contact and propagates!
            let partner_rxn = reaction_lut[mj_id * params.mat_count + mi_id];
            let partner_prod_tb = select(9999.0, materials[min(u32(round(partner_rxn.x)), params.mat_count - 1u)].thermo.y, partner_rxn.x >= 0.0);
            let gas_evolving = (prod_mat.thermo.y < 600.0) || (partner_prod_tb < 600.0);
            let imp_mag = select(
              mi * 2.2,
              mi * clamp(sqrt(rxn.z * 1e-4) * 28.0, 14.0, 180.0),
              gas_evolving
            );
            recoil_f = n * imp_mag;
            triggered = true;
            break;
          }
        }
      }
    }
  }

  if (triggered) {
    let pw = part_wrench[i];
    part_wrench[i].force_dt = vec4<f32>(pw.force_dt.xyz + recoil_f, pw.force_dt.w);
    part_wrench[i].rxn_out = vec4<f32>(chosen_mat, chosen_dT, 1.0, 1.0);
    atomicAdd(&active_counters[4], 1u);
    atomicAdd(&active_counters[5], 1u);
  }
}
`,K=`
${G}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read_write> bodies: array<HybridBody>;
@group(0) @binding(3) var<storage, read_write> local_parts: array<LocalPart>;
@group(0) @binding(4) var<storage, read_write> world_parts: array<WorldPart>;
@group(0) @binding(5) var<storage, read> part_wrench: array<PartWrench>;

@compute @workgroup_size(64)
fn update_particles_and_phase(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }

  var wp = world_parts[i];
  var lp = local_parts[i];
  let pw = part_wrench[i];

  var mat_idx = min(u32(round(lp.pmeta.z)), params.mat_count - 1u);
  let is_bath = (lp.pmeta.x < -1.5);
  let bath_thermo_on = (params.bath_flags.x > 0.5);
  var dT = select(pw.force_dt.w, 0.0, is_bath && !bath_thermo_on);
  var reacted = false;
  if (pw.rxn_out.w > 0.5 && pw.rxn_out.x >= 0.0) {
    let next_mat = min(u32(round(pw.rxn_out.x)), params.mat_count - 1u);
    if (is_bath) {
      lp.pmeta.x = -1.0; // Reacted bath product (e.g. H2 gas) detaches from bath thermal/chem tag
    }
    lp.pmeta.z = f32(next_mat);
    local_parts[i] = lp;
    mat_idx = next_mat;
    dT = dT + pw.rxn_out.y;
    reacted = true;
  }
  let mat = materials[mat_idx];

  let Tm = mat.thermo.x;
  let Tb = mat.thermo.y;
  let cp = max(100.0, mat.thermo.z);
  let dH_fus = max(1e4, mat.phase.x);
  let dT_latent = max(8.0, dH_fus / cp);         // Equivalent temperature width of latent heat of fusion (melt: 0 -> 1)
  let dT_vap = max(120.0, dT_latent * 6.5);      // Trouton vaporization enthalpy plateau at T_b (melt: 1 -> 2)
  let sigma_frac = max(0.2, mat.phase.w);

  var T = wp.thermo.x;
  var melt = wp.thermo.y; // [0..1] fusion solid->liquid, [1..2] vaporization liquid->vapor
  var dmg = wp.thermo.z;
  var reg = u32(round(wp.thermo.w));

  // 1. Exact Two-Plateau Enthalpy-Method Melting, Boiling, Condensation & Freezing!
  //    Holds T isothermally at T_m while absorbing/releasing dH_fus, and at T_b while absorbing/releasing dH_vap!
  if (dT > 0.0) {
    var rem = dT;
    if (melt < 1.0) {
      if (T + rem < Tm) {
        T = T + rem;
        rem = 0.0;
      } else {
        rem = (T + rem) - Tm;
        T = Tm;
        let dm = rem / dT_latent;
        if (melt + dm >= 1.0) {
          rem = (melt + dm - 1.0) * dT_latent;
          melt = 1.0;
        } else {
          melt = melt + dm;
          rem = 0.0;
        }
      }
    }
    if (rem > 0.0 && melt >= 1.0 && melt < 2.0) {
      if (T + rem < Tb) {
        T = T + rem;
        rem = 0.0;
      } else {
        rem = (T + rem) - Tb;
        T = Tb;
        let dv = rem / dT_vap;
        if (melt + dv >= 2.0) {
          rem = (melt + dv - 2.0) * dT_vap;
          melt = 2.0;
        } else {
          melt = melt + dv;
          rem = 0.0;
        }
      }
    }
    if (rem > 0.0) {
      T = T + rem;
    }
  } else if (dT < 0.0) {
    var rem = -dT;
    if (melt > 1.0) {
      if (T - rem > Tb) {
        T = T - rem;
        rem = 0.0;
      } else {
        rem = Tb - (T - rem);
        T = Tb;
        let dv = rem / dT_vap;
        if (melt - dv <= 1.0) {
          rem = (dv - (melt - 1.0)) * dT_vap;
          melt = 1.0;
        } else {
          melt = melt - dv;
          rem = 0.0;
        }
      }
    }
    if (rem > 0.0 && melt > 0.0 && melt <= 1.0) {
      if (T - rem > Tm) {
        T = T - rem;
        rem = 0.0;
      } else {
        rem = Tm - (T - rem);
        T = Tm;
        let dm = rem / dT_latent;
        if (melt - dm <= 0.0) {
          rem = (dm - melt) * dT_latent;
          melt = 0.0;
        } else {
          melt = melt - dm;
          rem = 0.0;
        }
      }
    }
    if (rem > 0.0) {
      T = T - rem;
    }
  }
  T = clamp(T, 20.0, 5500.0);

  // 2. Pugh-Ratio Brittle Impact Fracture Accumulation (strictly from material fracture_stress_norm!)
  let stress = pw.torque_str.w;
  if (reg == 0u && stress > sigma_frac) {
    dmg = min(1.0, dmg + (stress - sigma_frac) * 0.85);
  }

  // 3. Regime State Transitions (ZERO material-name checks!)
  if (reacted) {
    wp.vel_b.w = -1.0;
    if (T >= Tb || melt >= 1.92) {
      melt = 2.0;
      reg = 3u; // Exothermic gas product (e.g., H2 bubbles / CO2) rises buoyantly!
    } else if (T >= Tm || melt >= 0.85) {
      melt = max(melt, 1.0);
      reg = 1u; // Exothermic molten product enters localized SPH liquid!
    } else {
      reg = 2u; // Solid granular reaction product (slag/salt) detaches cleanly!
    }
  } else if (reg == 3u) {
    // Rising vapor condenses on the cold condenser ceiling back into falling liquid SPH rain droplets!
    if (melt <= 1.65) {
      reg = 1u;
      wp.vel_b = vec4<f32>(wp.vel_b.x * 0.5, min(wp.vel_b.y, -0.5), wp.vel_b.z * 0.5, -1.0);
    }
  } else if (melt >= 1.98) {
    reg = 3u; // Boiling vapor plume after absorbing full Trouton vaporization enthalpy!
    wp.vel_b.w = -1.0;
  } else if (melt >= 0.95) {
    reg = 1u; // LOCALIZED SPH LIQUID ACTIVATED! (Inherits exact rigid velocity v_cm + omega x r!)
    wp.vel_b.w = -1.0;
  } else if (reg == 1u && melt <= 0.05) {
    reg = 2u; // Re-solidified frozen grain
    wp.vel_b.w = -1.0;
  } else if (reg == 0u && dmg >= 1.0) {
    reg = 2u; // Brittle shattered solid fragment!
    wp.vel_b.w = -1.0;
  }

  // 4. Advect Free Particles (Localized SPH Liquid, Fractured Debris, or Vapor!)
  if (reg != 0u) {
    let dt = params.dt;
    let mi = max(1e-4, lp.pmeta.y);
    // Vapor rises buoyantly (-0.45 * g); liquid & solid experience true gravity (+1.0 * g)
    let g_scale = select(1.0, -0.45, reg == 3u);
    let acc = pw.force_dt.xyz / mi + params.gravity.xyz * g_scale;
    let drag = select(params.drag_linear, params.drag_linear + 0.65, reg == 3u);
    var v_new = (wp.vel_b.xyz + acc * dt) / (1.0 + drag * dt);
    let vm = length(v_new);
    if (params.max_speed > 0.0 && vm > params.max_speed) {
      v_new = v_new * (params.max_speed / vm);
    }
    var p_new = wp.pos_r.xyz + v_new * dt;
    if (params.gravity.w > 0.5) {
      let ri = wp.pos_r.w;
      p_new = clamp(p_new, params.box_min.xyz + vec3<f32>(ri * 0.5), params.box_max.xyz - vec3<f32>(ri * 0.5));
    }
    wp.pos_r = vec4<f32>(p_new, wp.pos_r.w);
    wp.vel_b = vec4<f32>(v_new, -1.0);
  }

  wp.thermo = vec4<f32>(T, melt, dmg, f32(reg));
  world_parts[i] = wp;
}

@compute @workgroup_size(64)
fn integrate_rigid_bodies(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= params.body_count) { return; }

  var b = bodies[bi];
  let m_prev = b.pos_m.w;
  if (!(m_prev > 0.0)) { return; } // Already dissolved or static

  let p_off = u32(round(b.info.z));
  let p_cnt = u32(round(b.info.w));

  var f_tot = vec3<f32>(0.0);
  var t_tot = vec3<f32>(0.0);
  var intact_cnt = 0u;
  var m_intact = 0.0;
  var t_sum = 0.0;

  for (var k = 0u; k < p_cnt; k = k + 1u) {
    let idx = p_off + k;
    let wp = world_parts[idx];
    let reg = u32(round(wp.thermo.w));
    if (reg == 0u) {
      intact_cnt = intact_cnt + 1u;
      m_intact = m_intact + local_parts[idx].pmeta.y;
      t_sum = t_sum + wp.thermo.x;
      let pw = part_wrench[idx];
      f_tot = f_tot + pw.force_dt.xyz;
      t_tot = t_tot + pw.torque_str.xyz;
    }
  }

  let intact_frac = f32(intact_cnt) / max(1.0, f32(p_cnt));
  // Dissolve rigid shell when > 85% of particles have melted/shattered -> release remaining core cleanly!
  if (intact_cnt == 0u || (p_cnt > 1u && intact_frac < 0.16)) {
    for (var k = 0u; k < p_cnt; k = k + 1u) {
      let idx = p_off + k;
      var wp = world_parts[idx];
      if (u32(round(wp.thermo.w)) == 0u) {
        wp.thermo.w = select(2.0, 1.0, wp.thermo.y >= 0.45);
        wp.vel_b.w = -1.0;
        world_parts[idx] = wp;
      }
    }
    b.pos_m.w = 0.0;
    b.thermo_scale.y = 0.0;
    bodies[bi] = b;
    return;
  }

  // Conserve velocity cleanly when outer particles peel off: scale P and L by (m_intact / m_prev)!
  let mass_ratio = clamp(m_intact / max(1e-5, m_prev), 0.1, 1.0);
  var P = b.lin_mom_drag.xyz * mass_ratio;
  var L = b.ang_mom_drag.xyz * mass_ratio;
  let I_eff = b.inertia_r.xyz * max(0.15, m_intact / max(1e-5, b.thermo_scale.w));

  let dt = params.dt;
  f_tot = f_tot + params.gravity.xyz * m_intact;

  let drag_l = 1.0 / (1.0 + max(0.0, b.lin_mom_drag.w + params.drag_linear) * dt);
  let drag_a = 1.0 / (1.0 + max(0.0, b.ang_mom_drag.w + params.drag_linear * 1.2) * dt);
  P = (P + f_tot * dt) * drag_l;
  L = (L + t_tot * dt) * drag_a;

  let v_new = P / m_intact;
  let vm = length(v_new);
  if (params.max_speed > 0.0 && vm > params.max_speed) {
    P = v_new * (params.max_speed / vm) * m_intact;
  }

  var pos_new = b.pos_m.xyz + (P / m_intact) * dt;
  if (params.gravity.w > 0.5) {
    pos_new = clamp(pos_new, params.box_min.xyz, params.box_max.xyz);
  }
  let q_new = dlm_free_rotate(b.quat, I_eff, L, dt);

  b.pos_m = vec4<f32>(pos_new, m_intact);
  b.quat = q_new;
  b.lin_mom_drag = vec4<f32>(P, b.lin_mom_drag.w);
  b.ang_mom_drag = vec4<f32>(L, b.ang_mom_drag.w);
  b.thermo_scale.x = t_sum / f32(intact_cnt);
  b.thermo_scale.y = intact_frac;
  bodies[bi] = b;
}
`,_e=`
${G}

@group(0) @binding(0) var<uniform> params: HybridParams;
@group(0) @binding(1) var<storage, read> bodies: array<HybridBody>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(4) var<storage, read> active_counters: array<u32>;
@group(0) @binding(5) var<storage, read_write> telemetry: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read> materials: array<MaterialRow>;

var<workgroup> wg_ke: array<f32, 64>;
var<workgroup> wg_t: array<f32, 64>;
var<workgroup> wg_intact: array<f32, 64>;
var<workgroup> wg_px: array<f32, 64>;
var<workgroup> wg_py: array<f32, 64>;
var<workgroup> wg_pz: array<f32, 64>;
var<workgroup> wg_hx: array<f32, 64>;
var<workgroup> wg_hy: array<f32, 64>;
var<workgroup> wg_hz: array<f32, 64>;
var<workgroup> wg_hw: array<f32, 64>;
var<workgroup> wg_ht: array<f32, 64>;

@compute @workgroup_size(64)
fn reduce_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var ke = 0.0;
  var t_acc = 0.0;
  var intact_b = 0.0;
  var px = 0.0; var py = 0.0; var pz = 0.0;
  var hx = 0.0; var hy = 0.0; var hz = 0.0;
  var hw = 0.0; var ht = 0.0;

  var b = tid;
  loop {
    if (b >= params.body_count) { break; }
    let body = bodies[b];
    if (body.pos_m.w > 0.0) {
      intact_b = intact_b + 1.0;
      let P = body.lin_mom_drag.xyz;
      ke = ke + 0.5 * dot(P, P) / body.pos_m.w;
      px = px + P.x; py = py + P.y; pz = pz + P.z;
    }
    b = b + 64u;
  }

  var p = tid;
  loop {
    if (p >= params.particle_count) { break; }
    let wp = world_parts[p];
    let lp = local_parts[p];
    let T_p = wp.thermo.x;
    t_acc = t_acc + T_p;
    if (u32(round(wp.thermo.w)) != 0u) {
      let m = lp.pmeta.y;
      let v = wp.vel_b.xyz;
      ke = ke + 0.5 * m * dot(v, v);
      px = px + m * v.x; py = py + m * v.y; pz = pz + m * v.z;
    }
    // Kirchhoff-weighted glowing-material point light centroid (opaque emitters above 760 K Draper point!)
    if (T_p > 760.0) {
      let mid = min(u32(round(lp.pmeta.z)), params.mat_count - 1u);
      let trans_p = materials[mid].surf.y;
      let eps_vis = pow(clamp(1.0 - trans_p, 0.0, 1.0), 3.0);
      if (eps_vis > 0.12) {
        let dt_draper = T_p - 760.0;
        let w_em = eps_vis * dt_draper * dt_draper;
        hx = hx + wp.pos_r.x * w_em;
        hy = hy + wp.pos_r.y * w_em;
        hz = hz + wp.pos_r.z * w_em;
        hw = hw + w_em;
        ht = ht + T_p * w_em;
      }
    }
    p = p + 64u;
  }

  wg_ke[tid] = ke;
  wg_t[tid] = t_acc;
  wg_intact[tid] = intact_b;
  wg_px[tid] = px; wg_py[tid] = py; wg_pz[tid] = pz;
  wg_hx[tid] = hx; wg_hy[tid] = hy; wg_hz[tid] = hz;
  wg_hw[tid] = hw; wg_ht[tid] = ht;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg_ke[tid] += wg_ke[tid + s];
      wg_t[tid] += wg_t[tid + s];
      wg_intact[tid] += wg_intact[tid + s];
      wg_px[tid] += wg_px[tid + s];
      wg_py[tid] += wg_py[tid + s];
      wg_pz[tid] += wg_pz[tid + s];
      wg_hx[tid] += wg_hx[tid + s];
      wg_hy[tid] += wg_hy[tid + s];
      wg_hz[tid] += wg_hz[tid + s];
      wg_hw[tid] += wg_hw[tid + s];
      wg_ht[tid] += wg_ht[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }

  if (tid == 0u) {
    let n_p = max(1.0, f32(params.particle_count));
    telemetry[0] = vec4<f32>(wg_ke[0], wg_t[0] / n_p, wg_intact[0], f32(params.particle_count));
    telemetry[1] = vec4<f32>(
      f32(active_counters[0]), // rigid particle count
      f32(active_counters[1]), // localized SPH liquid count
      f32(active_counters[2]), // brittle fractured solid count
      f32(active_counters[3])  // boiling vapor count
    );
    telemetry[2] = vec4<f32>(wg_px[0], wg_py[0], wg_pz[0], f32(active_counters[5]));
    if (wg_hw[0] > 1e-4) {
      let inv_w = 1.0 / wg_hw[0];
      telemetry[3] = vec4<f32>(wg_hx[0] * inv_w, wg_hy[0] * inv_w, wg_hz[0] * inv_w, wg_ht[0] * inv_w);
    } else {
      telemetry[3] = vec4<f32>(0.0, 0.0, 0.0, 0.0);
    }
  }
}
`;function ve(e,{rigidBodySpecs:t=[],freeFluidParticles:n=[],materialTable:r=null,reactionTable:a=null,boxMin:o=[-6.5,0,-6.5],boxMax:s=[6.5,16,6.5],enableBoxBounds:c=!0,gravity:l=[0,-9.81,0],contactOmega:u=62,sphSoundSpeed:d=22,sphViscScale:f=1,sphTensionScale:p=1,thermalGain:_=12,fractureGain:v=1,reactionGain:y=0,waterBathThermal:b=!0,waterBathChemical:x=null,bathConvectionNu:S=6.5,dragLinear:C=.08,maxSpeed:w=36,floorTempK:T=293.15,ceilingTempK:E=180,ambientTempK:D=293.15,floorHeatGain:O=2.6,spherePos:k=[0,2.2,0],sphereRadius:A=2.2,sphereTempK:ee=293.15,label:j=`ulg-hybrid-dynamics`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createHybridRigidSphSessionWebGpu requires a live WebGPU GPUDevice`);let te=r,M=a;if(!te&&!M){let e=re();te=e.materialTable,M=e.reactionTable}else if(te&&!M){let e=te.count,t=new Float32Array(Math.max(1,e*e)*4);for(let n=0;n<e*e;n+=1)t[n*4+0]=-1,t[n*4+1]=99999;M={matCount:e,reactionCount:0,reactions:[],data:t}}let N=ue({rigidBodySpecs:t,freeFluidParticles:n,materialTable:te}),P=N.bodyCount,F=N.particleCount,I=N.materialTable.count,ne=N.maxParticleRadius,L=Math.max(.14,ne*3.15),R=Math.max(1,s[0]-o[0]+L*2),z=Math.max(1,s[1]-o[1]+L*2),B=Math.max(1,s[2]-o[2]+L*2),V=L,ie=Math.max(4,Math.ceil(R/V)),U=Math.max(4,Math.ceil(z/V)),ae=Math.max(4,Math.ceil(B/V));for(;ie*U*ae>13e4;)V*=1.12,ie=Math.max(4,Math.ceil(R/V)),U=Math.max(4,Math.ceil(z/V)),ae=Math.max(4,Math.ceil(B/V));let se=ie*U*ae,ce=[o[0]-L,o[1]-L,o[2]-L],le=Math.ceil((se+1)/512),G={enableBoxBounds:!!c,gravity:[...l],boxMin:[...o],boxMax:[...s],contactOmega:u,sphSoundSpeed:d,sphViscScale:f,sphTensionScale:p,thermalGain:_,fractureGain:v,reactionGain:y,waterBathThermal:!!b,waterBathChemical:x==null?null:!!x,bathConvectionNu:Math.max(1,Number(S)||6.5),dragLinear:C,maxSpeed:w,floorTempK:T,ceilingTempK:E,ambientTempK:D,floorHeatGain:O,spherePos:[...k],spherePrevPos:[...k],sphereVel:[0,0,0],sphereRadius:A,sphereTempK:ee},ve=[g(0,`uniform`),g(1,`read-only-storage`),g(2,`read-only-storage`),g(3,`storage`),g(4,`storage`),g(5,`storage`)],ye=m(e,{cacheKey:`ulg-hybrid-clear-cells.v3`,label:`${j}-clear-cells`,code:de,entryPoint:`clear_cells`,bindings:ve}),be=m(e,{cacheKey:`ulg-hybrid-scatter-count.v3`,label:`${j}-scatter-count`,code:de,entryPoint:`scatter_and_count`,bindings:ve}),xe=[g(0,`uniform`),g(1,`read-only-storage`),g(2,`storage`),g(3,`storage`),g(4,`storage`)],Se=m(e,{cacheKey:`ulg-hybrid-scan-local.v3`,label:`${j}-scan-local`,code:fe,entryPoint:`scan_cells_local`,bindings:xe}),Ce=m(e,{cacheKey:`ulg-hybrid-scan-blocks.v3`,label:`${j}-scan-blocks`,code:fe,entryPoint:`scan_block_sums`,bindings:xe}),q=m(e,{cacheKey:`ulg-hybrid-scan-add.v3`,label:`${j}-scan-add`,code:fe,entryPoint:`scan_cells_add`,bindings:xe}),J=m(e,{cacheKey:`ulg-hybrid-bin-csr.v3`,label:`${j}-bin-csr`,code:pe,entryPoint:`bin_particles_csr`,bindings:[g(0,`uniform`),g(1,`read-only-storage`),g(2,`storage`),g(3,`storage`)]}),we=m(e,{cacheKey:`ulg-hybrid-sph-dens.v4`,label:`${j}-sph-dens`,code:me,entryPoint:`sph_density_pressure`,bindings:[g(0,`uniform`),g(1,`read-only-storage`),g(2,`read-only-storage`),g(3,`read-only-storage`),g(4,`read-only-storage`),g(5,`read-only-storage`),g(6,`storage`),g(7,`read-only-storage`)]}),Te=m(e,{cacheKey:`ulg-hybrid-coupled-forces.v6`,label:`${j}-coupled-forces`,code:he,entryPoint:`solve_coupled_forces`,bindings:[g(0,`uniform`),g(1,`read-only-storage`),g(2,`read-only-storage`),g(3,`read-only-storage`),g(4,`read-only-storage`),g(5,`read-only-storage`),g(6,`read-only-storage`),g(7,`read-only-storage`),g(8,`storage`)]}),Ee=m(e,{cacheKey:`ulg-hybrid-chem-rxn.v3`,label:`${j}-chem-rxn`,code:ge,entryPoint:`evaluate_chemical_reactions`,bindings:[g(0,`uniform`),g(1,`read-only-storage`),g(2,`read-only-storage`),g(3,`read-only-storage`),g(4,`read-only-storage`),g(5,`read-only-storage`),g(6,`read-only-storage`),g(7,`storage`),g(8,`storage`)]}),De=[g(0,`uniform`),g(1,`read-only-storage`),g(2,`storage`),g(3,`storage`),g(4,`storage`),g(5,`read-only-storage`)],Oe=m(e,{cacheKey:`ulg-hybrid-update-parts.v4`,label:`${j}-update-parts`,code:K,entryPoint:`update_particles_and_phase`,bindings:De}),Y=m(e,{cacheKey:`ulg-hybrid-integrate-bodies.v3`,label:`${j}-integrate-bodies`,code:K,entryPoint:`integrate_rigid_bodies`,bindings:De}),ke=m(e,{cacheKey:`ulg-hybrid-telemetry.v4`,label:`${j}-telemetry`,code:_e,entryPoint:`reduce_telemetry`,bindings:[g(0,`uniform`),g(1,`read-only-storage`),g(2,`read-only-storage`),g(3,`read-only-storage`),g(4,`read-only-storage`),g(5,`storage`),g(6,`read-only-storage`)]}),X=Math.max(16*1024*1024,Number(e.limits?.maxStorageBufferBindingSize)||128*1024*1024),Z=(e,t)=>Math.min(X,Math.max(t,e)),Ae=e.createBuffer({label:`${j}-params`,size:256,usage:W.UNIFORM|W.COPY_DST}),Q=e.createBuffer({label:`${j}-mat-lut`,size:Z(N.materialTable.data.byteLength,96),usage:W.STORAGE|W.COPY_DST}),je=e.createBuffer({label:`${j}-rxn-lut`,size:Z(M.data.byteLength,16),usage:W.STORAGE|W.COPY_DST}),Me=e.createBuffer({label:`${j}-bodies`,size:Z(N.bodiesData.byteLength,128),usage:W.STORAGE|W.COPY_DST|W.COPY_SRC}),Ne=e.createBuffer({label:`${j}-local-parts`,size:Z(N.localPartData.byteLength,32),usage:W.STORAGE|W.COPY_DST|W.COPY_SRC}),Pe=e.createBuffer({label:`${j}-world-parts`,size:Z(N.worldPartData.byteLength,48),usage:W.STORAGE|W.VERTEX|W.COPY_DST|W.COPY_SRC}),Fe=e.createBuffer({label:`${j}-cell-counts`,size:Z((se+1)*4,16),usage:W.STORAGE}),Ie=e.createBuffer({label:`${j}-cell-offsets`,size:Z((se+1)*4,16),usage:W.STORAGE}),Le=e.createBuffer({label:`${j}-cell-cursors`,size:Z((se+1)*4,16),usage:W.STORAGE}),Re=e.createBuffer({label:`${j}-block-sums`,size:Math.max(2048,le*4),usage:W.STORAGE}),ze=e.createBuffer({label:`${j}-sorted-idx`,size:Z(F*4,16),usage:W.STORAGE}),Be=e.createBuffer({label:`${j}-sph-state`,size:Z(F*16,16),usage:W.STORAGE}),Ve=e.createBuffer({label:`${j}-part-wrench`,size:Z(F*48,48),usage:W.STORAGE}),He=e.createBuffer({label:`${j}-active-cnt`,size:32,usage:W.STORAGE|W.COPY_DST}),Ue=e.createBuffer({label:`${j}-tel`,size:64,usage:W.STORAGE|W.COPY_SRC}),We=e.createBuffer({label:`${j}-tel-read`,size:64,usage:W.MAP_READ|W.COPY_DST}),$=null,Ge=null,Ke=null;e.queue.writeBuffer(Q,0,N.materialTable.data),e.queue.writeBuffer(je,0,M.data),e.queue.writeBuffer(Me,0,N.bodiesData),e.queue.writeBuffer(Ne,0,N.localPartData),e.queue.writeBuffer(Pe,0,N.worldPartData),e.queue.writeBuffer(He,0,new Uint32Array(8));let qe=h(e,{layout:ye.bindGroupLayout,label:`${j}-bg-cs`,entries:[{binding:0,resource:{buffer:Ae}},{binding:1,resource:{buffer:Me}},{binding:2,resource:{buffer:Ne}},{binding:3,resource:{buffer:Pe}},{binding:4,resource:{buffer:Fe}},{binding:5,resource:{buffer:He}}]}),Je=h(e,{layout:Se.bindGroupLayout,label:`${j}-bg-scan`,entries:[{binding:0,resource:{buffer:Ae}},{binding:1,resource:{buffer:Fe}},{binding:2,resource:{buffer:Ie}},{binding:3,resource:{buffer:Le}},{binding:4,resource:{buffer:Re}}]}),Ye=h(e,{layout:J.bindGroupLayout,label:`${j}-bg-bin`,entries:[{binding:0,resource:{buffer:Ae}},{binding:1,resource:{buffer:Pe}},{binding:2,resource:{buffer:Le}},{binding:3,resource:{buffer:ze}}]}),Xe=h(e,{layout:we.bindGroupLayout,label:`${j}-bg-sph`,entries:[{binding:0,resource:{buffer:Ae}},{binding:1,resource:{buffer:Q}},{binding:2,resource:{buffer:Ne}},{binding:3,resource:{buffer:Pe}},{binding:4,resource:{buffer:Ie}},{binding:5,resource:{buffer:ze}},{binding:6,resource:{buffer:Be}},{binding:7,resource:{buffer:He}}]}),Ze=h(e,{layout:Te.bindGroupLayout,label:`${j}-bg-forces`,entries:[{binding:0,resource:{buffer:Ae}},{binding:1,resource:{buffer:Q}},{binding:2,resource:{buffer:Me}},{binding:3,resource:{buffer:Ne}},{binding:4,resource:{buffer:Pe}},{binding:5,resource:{buffer:Ie}},{binding:6,resource:{buffer:ze}},{binding:7,resource:{buffer:Be}},{binding:8,resource:{buffer:Ve}}]}),Qe=h(e,{layout:Ee.bindGroupLayout,label:`${j}-bg-rxn`,entries:[{binding:0,resource:{buffer:Ae}},{binding:1,resource:{buffer:Q}},{binding:2,resource:{buffer:je}},{binding:3,resource:{buffer:Ne}},{binding:4,resource:{buffer:Pe}},{binding:5,resource:{buffer:Ie}},{binding:6,resource:{buffer:ze}},{binding:7,resource:{buffer:Ve}},{binding:8,resource:{buffer:He}}]}),$e=h(e,{layout:Oe.bindGroupLayout,label:`${j}-bg-int`,entries:[{binding:0,resource:{buffer:Ae}},{binding:1,resource:{buffer:Q}},{binding:2,resource:{buffer:Me}},{binding:3,resource:{buffer:Ne}},{binding:4,resource:{buffer:Pe}},{binding:5,resource:{buffer:Ve}}]}),et=h(e,{layout:ke.bindGroupLayout,label:`${j}-bg-tel`,entries:[{binding:0,resource:{buffer:Ae}},{binding:1,resource:{buffer:Me}},{binding:2,resource:{buffer:Ne}},{binding:3,resource:{buffer:Pe}},{binding:4,resource:{buffer:He}},{binding:5,resource:{buffer:Ue}},{binding:6,resource:{buffer:Q}}]}),tt=Math.max(1,Math.ceil((se+1)/64)),nt=Math.max(1,Math.ceil(F/64)),rt=Math.max(1,Math.ceil(Math.max(1,P)/64)),it=0,at=0,ot=!1,st=!1,ct=Object.freeze({schema:H,stepIndex:0,simTime:0,bodyCount:P,intactBodyCount:P,particleCount:F,rigidParticleCount:N.rigidParticleCount,sphLiquidCount:N.freeParticleCount,fracturedCount:0,vaporCount:0,reactionEventCount:0,kineticEnergy:0,avgTempK:293.15,linearMomentum:Object.freeze([0,0,0]),hotLightPos:Object.freeze([0,0,0]),hotLightTempK:0,cellCount:se,accuracyTier:i.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1});function lt(){return M.reactionCount<=0?0:G.waterBathChemical===null?G.reactionGain:G.waterBathChemical?Math.max(1.5,G.reactionGain):0}function ut(t){let n=new ArrayBuffer(256);new Uint32Array(n,0,8).set([P,F,ie,U,ae,se,I,it]);let r=lt();new Float32Array(n,32,40).set([t,G.contactOmega,L,G.sphSoundSpeed,G.thermalGain,G.fractureGain,G.dragLinear,G.maxSpeed,G.gravity[0],G.gravity[1],G.gravity[2],+!!G.enableBoxBounds,G.boxMin[0],G.boxMin[1],G.boxMin[2],G.sphViscScale,G.boxMax[0],G.boxMax[1],G.boxMax[2],G.sphTensionScale,ce[0],ce[1],ce[2],1/V,G.spherePos[0],G.spherePos[1],G.spherePos[2],G.sphereRadius,G.sphereVel[0],G.sphereVel[1],G.sphereVel[2],G.sphereTempK,G.floorTempK,G.ambientTempK,G.floorHeatGain,M.reactionCount>0?G.reactionGain:0,+!!G.waterBathThermal,r,G.waterBathThermal?G.bathConvectionNu:1,G.ceilingTempK]),e.queue.writeBuffer(Ae,0,n)}function dt(e={}){if(Array.isArray(e.gravity)&&(G.gravity=[...e.gravity]),Array.isArray(e.boxMin)&&(G.boxMin=[...e.boxMin]),Array.isArray(e.boxMax)&&(G.boxMax=[...e.boxMax]),e.enableBoxBounds!==void 0&&(G.enableBoxBounds=!!e.enableBoxBounds),Number.isFinite(Number(e.contactOmega))&&(G.contactOmega=Number(e.contactOmega)),Number.isFinite(Number(e.sphSoundSpeed))&&(G.sphSoundSpeed=Number(e.sphSoundSpeed)),Number.isFinite(Number(e.sphViscScale))&&(G.sphViscScale=Number(e.sphViscScale)),Number.isFinite(Number(e.sphTensionScale))&&(G.sphTensionScale=Number(e.sphTensionScale)),Number.isFinite(Number(e.thermalGain))&&(G.thermalGain=Number(e.thermalGain)),Number.isFinite(Number(e.fractureGain))&&(G.fractureGain=Number(e.fractureGain)),Number.isFinite(Number(e.reactionGain))&&(G.reactionGain=Number(e.reactionGain)),e.waterBathThermal!==void 0&&(G.waterBathThermal=!!e.waterBathThermal),e.waterBathChemical!==void 0&&(G.waterBathChemical=e.waterBathChemical===null?null:!!e.waterBathChemical),Number.isFinite(Number(e.bathConvectionNu))&&(G.bathConvectionNu=Math.max(1,Number(e.bathConvectionNu))),Number.isFinite(Number(e.dragLinear))&&(G.dragLinear=Number(e.dragLinear)),Number.isFinite(Number(e.floorTempK))&&(G.floorTempK=Number(e.floorTempK)),Number.isFinite(Number(e.ceilingTempK))&&(G.ceilingTempK=Number(e.ceilingTempK)),Number.isFinite(Number(e.ambientTempK))&&(G.ambientTempK=Number(e.ambientTempK)),Number.isFinite(Number(e.floorHeatGain))&&(G.floorHeatGain=Number(e.floorHeatGain)),Number.isFinite(Number(e.sphereRadius))&&(G.sphereRadius=Number(e.sphereRadius)),Number.isFinite(Number(e.sphereTempK))&&(G.sphereTempK=Number(e.sphereTempK)),Array.isArray(e.spherePos)){let t=Math.max(.001,Number(e.sphereDt)||1/60);G.sphereVel=[(e.spherePos[0]-G.spherePos[0])/t,(e.spherePos[1]-G.spherePos[1])/t,(e.spherePos[2]-G.spherePos[2])/t],G.spherePrevPos=[...G.spherePos],G.spherePos=[...e.spherePos]}Array.isArray(e.sphereVel)&&(G.sphereVel=[...e.sphereVel])}async function ft({dt:t=1/240,substeps:n=4,readTelemetry:r=!1}={}){if(ot||F===0)return ct;let a=Math.max(1,Math.min(24,Math.trunc(n))),o=Math.max(1e-4,Math.min(.012,Number(t)||1/240));ut(o);let s=e.createCommandEncoder({label:`${j}-step-${it}`}),c=s.beginComputePass({label:`${j}-pass`});for(let e=0;e<a;e+=1)c.setBindGroup(0,qe),c.setPipeline(ye.pipeline),c.dispatchWorkgroups(tt),c.setPipeline(be.pipeline),c.dispatchWorkgroups(nt),c.setBindGroup(0,Je),c.setPipeline(Se.pipeline),c.dispatchWorkgroups(le),c.setPipeline(Ce.pipeline),c.dispatchWorkgroups(1),c.setPipeline(q.pipeline),c.dispatchWorkgroups(le),c.setBindGroup(0,Ye),c.setPipeline(J.pipeline),c.dispatchWorkgroups(nt),c.setBindGroup(0,Xe),c.setPipeline(we.pipeline),c.dispatchWorkgroups(nt),c.setBindGroup(0,Ze),c.setPipeline(Te.pipeline),c.dispatchWorkgroups(nt),M.reactionCount>0&&(G.reactionGain>0||lt()>0)&&(c.setBindGroup(0,Qe),c.setPipeline(Ee.pipeline),c.dispatchWorkgroups(nt)),c.setBindGroup(0,$e),c.setPipeline(Oe.pipeline),c.dispatchWorkgroups(nt),P>0&&(c.setPipeline(Y.pipeline),c.dispatchWorkgroups(rt)),it+=1,at+=o;c.setBindGroup(0,qe),c.setPipeline(ye.pipeline),c.dispatchWorkgroups(tt),c.setPipeline(be.pipeline),c.dispatchWorkgroups(nt),c.setBindGroup(0,et),c.setPipeline(ke.pipeline),c.dispatchWorkgroups(1),c.end();let l=r&&!st&&We.mapState===`unmapped`;if(l&&(st=!0,s.copyBufferToBuffer(Ue,0,We,0,64)),e.queue.submit([s.finish()]),l)try{if(await We.mapAsync(W.MAP_READ),!ot){let e=new Float32Array(We.getMappedRange(0,64));ct=Object.freeze({schema:H,stepIndex:it,simTime:at,bodyCount:P,intactBodyCount:Math.round(e[2]),particleCount:F,rigidParticleCount:Math.round(e[4]),sphLiquidCount:Math.round(e[5]),fracturedCount:Math.round(e[6]),vaporCount:Math.round(e[7]),reactionEventCount:Math.round(e[11]),kineticEnergy:e[0],avgTempK:e[1],linearMomentum:Object.freeze([e[8],e[9],e[10]]),hotLightPos:Object.freeze([e[12],e[13],e[14]]),hotLightTempK:e[15],cellCount:se,accuracyTier:i.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}try{We.unmap()}catch{}}catch(e){if(!ot&&e?.name!==`AbortError`)throw e}finally{st=!1}return ct}async function pt(){if(ot||F===0)return{bodies:new Float32Array,worldParticles:new Float32Array,localParticles:new Float32Array};$||($=e.createBuffer({label:`${j}-bodies-read`,size:Z(N.bodiesData.byteLength,128),usage:W.MAP_READ|W.COPY_DST}),Ge=e.createBuffer({label:`${j}-world-read`,size:Z(N.worldPartData.byteLength,48),usage:W.MAP_READ|W.COPY_DST}),Ke=e.createBuffer({label:`${j}-local-read`,size:Z(N.localPartData.byteLength,32),usage:W.MAP_READ|W.COPY_DST}));let t=e.createCommandEncoder({label:`${j}-snapshot`});t.copyBufferToBuffer(Me,0,$,0,N.bodiesData.byteLength),t.copyBufferToBuffer(Pe,0,Ge,0,N.worldPartData.byteLength),t.copyBufferToBuffer(Ne,0,Ke,0,N.localPartData.byteLength),e.queue.submit([t.finish()]),await Promise.all([$.mapAsync(W.MAP_READ),Ge.mapAsync(W.MAP_READ),Ke.mapAsync(W.MAP_READ)]);let n=new Float32Array($.getMappedRange().slice(0)),r=new Float32Array(Ge.getMappedRange().slice(0)),i=new Float32Array(Ke.getMappedRange().slice(0));try{$.unmap()}catch{}try{Ge.unmap()}catch{}try{Ke.unmap()}catch{}return{bodies:n,worldParticles:r,localParticles:i}}function mt(){if(!ot){ot=!0;for(let e of[Ae,Q,je,Me,Ne,Pe,Fe,Ie,Le,Re,ze,Be,Ve,He,Ue,We,$,Ge,Ke])try{e?.destroy()}catch{}}}return Object.freeze({schema:H,lawAdapter:oe,get bodyCount(){return P},get particleCount(){return F},get materialTable(){return N.materialTable},get reactionTable(){return M},get maxParticleRadius(){return ne},get stepIndex(){return it},get simTime(){return at},getStateParams:()=>({...G,hotLightPos:ct.hotLightPos,hotLightTempK:ct.hotLightTempK}),getResidentBodiesBuffer:()=>Me,getResidentLocalParticlesBuffer:()=>Ne,getResidentWorldParticlesBuffer:()=>Pe,getResidentMaterialLutBuffer:()=>Q,getResidentSphStateBuffer:()=>Be,getTelemetry:()=>ct,setRuntimeParams:dt,readSnapshot:pt,step:ft,dispose:mt})}function ye(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`hybrid-rigid-sph-dynamics@1`)?e.resolveModule(`hybrid-rigid-sph-dynamics@1`)?.descriptor||null:e.registerModule({method:{model:`hybrid-rigid-sph-dynamics`,version:1},kernel:{sourceModule:`src/runtime/sph/hybridRigidSphDynamicsGpu.js`,entryPoint:`solve_coupled_forces`,workgroupSize:64},parameterSchema:{dt:{type:`number`,min:1e-4,max:.012,required:!1},substeps:{type:`number`,min:1,max:24,required:!1},floorTempK:{type:`number`,min:20,max:5e3,required:!1}},stateLayout:{tensorId:`hybrid-world-particles`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`wx`,`wy`,`wz`,`radius`,`vx`,`vy`,`vz`,`bodyId`,`tempK`,`meltFrac`,`damage`,`regime`]},scaleRangeM:[.01,100],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=z([`Fe`,`H2O`]),a=se({shape:`Box`,resolution:2,particleRadius:.14,material:`Fe`}),o=se({shape:`Box`,resolution:2,particleRadius:.14,material:`H2O`}),s=ve(n,{materialTable:i,rigidBodySpecs:[{position:[-.8,1.5,0],velocity:[1.5,0,0],materialKey:`Fe`,shape:`Box`,renderScale:a.renderScale,particles:a.particles},{position:[.8,1.5,0],velocity:[-1.5,0,0],materialKey:`H2O`,shape:`Box`,renderScale:o.renderScale,particles:o.particles}],floorTempK:r.floorTempK??293.15}),c=await s.step({dt:r.dt??1/240,substeps:r.substeps??4,readTelemetry:!0});return s.dispose(),t({artifactId:`${e.taskId}:hybrid-rigid-sph:${c.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/sph/hybridRigidSphDynamicsGpu.js`,entryPoint:`createHybridRigidSphSessionWebGpu`,kernelEntryPoint:`solve_coupled_forces`},representation:`se3-dlm-localized-sph-f32`,outputs:{telemetry:c},execution:{backend:`webgpu-hybrid-rigid-sph`,placement:`local`},validity:{finite:Number.isFinite(c.kineticEnergy)},validation:{status:`pass`,validationMode:`gpu-hybrid-rigid-sph`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}async function be(e,{materialTable:t=null,reactionTable:n=null}={}){if(!e||typeof e.store!=`function`)return Object.freeze({refs:[],closureIds:[],count:0});let r=Array.isArray(t?.materials)?t.materials.map(e=>e.key):[],i=Array.isArray(n?.reactions)?n.reactions.map(e=>e.equation):[],s=b(),c={temperatureK:[20,5500]},l={bankSchema:N,materialCount:r.length,materialKeys:r,lookupSource:`canonicalMaterialLookup+materialPbrOpticsBridge`},u=o({closureFamily:`material`,closureId:`hybrid-dynamics-material-bank-closure`,material:r.join(`,`)||`multi-material`,producer:{service:`ulg-runtime`,toolchain:`gate1-gate2-canonical-material-lookup`,commit:null},validityDomain:c,units:{density:`kg/m3`,modulus:`Pa`,temperature:`K`,thermalConductivity:`W/(m*K)`},properties:l,derivatives:!1,provenance:{source:`canonical-material-lookup`,notes:[`Derived from ULG Gate 1-2 banks via canonicalMaterialLookup.js + materialPbrOpticsBridge.js.`]}}),d=a({closureId:u.closureId,materialKeys:r}),f=a({bankSchema:N}),p={...u,inputHash:d,methodHash:f,execution:{mode:`webgpu-material-lut-closure`,backend:`webgpu-hybrid-rigid-sph`},validity:{temperatureK:c.temperatureK},provenance:{...u.provenance,inputHash:d,methodHash:f}},m={temperatureK:[20,5500]},h={lutSchema:P,reactionCount:i.length,equations:i,discoverySource:`discoverReactionCandidates+standardReactionEnthalpyReference`},g=o({closureFamily:`phase-equilibrium`,closureId:`hybrid-dynamics-arrhenius-reaction-closure`,material:r.slice(0,8).join(`,`)||`reactive-mix`,producer:{service:`ulg-runtime`,toolchain:`gate2-arrhenius-reaction-lut`,commit:null},validityDomain:m,units:{activationTemp:`K`,specificExotherm:`J/kg`},properties:h,derivatives:!1,provenance:{source:`gate2-reaction-discovery`,notes:[`Compiled into N x N GPU Arrhenius reaction matrix evaluated by evaluate_chemical_reactions.`]}}),_=a({closureId:g.closureId,equations:i}),v=a({lutSchema:P}),y=[s,p,{...g,inputHash:_,methodHash:v,execution:{mode:`webgpu-arrhenius-reaction-closure`,backend:`webgpu-hybrid-rigid-sph`},validity:{temperatureK:m.temperatureK},provenance:{...g.provenance,inputHash:_,methodHash:v}}],x=new Set((e.list?.()||[]).map(e=>`${e.closureKind}|${e.inputHash}|${e.methodHash}`)),S=[],C=[];for(let t of y){C.push(t.closureId);let n=`${t.closureKind}|${t.inputHash}|${t.methodHash}`;if(!x.has(n)){let r=await e.store(t);S.push(r),x.add(n)}}return Object.freeze({refs:Object.freeze(S),closureIds:Object.freeze(C),count:C.length})}function xe(){return{vertices:new Float32Array([-1,-1,1,0,0,1,1,-1,1,0,0,1,1,1,1,0,0,1,-1,1,1,0,0,1,1,-1,-1,0,0,-1,-1,-1,-1,0,0,-1,-1,1,-1,0,0,-1,1,1,-1,0,0,-1,-1,1,1,0,1,0,1,1,1,0,1,0,1,1,-1,0,1,0,-1,1,-1,0,1,0,-1,-1,-1,0,-1,0,1,-1,-1,0,-1,0,1,-1,1,0,-1,0,-1,-1,1,0,-1,0,1,-1,1,1,0,0,1,-1,-1,1,0,0,1,1,-1,1,0,0,1,1,1,1,0,0,-1,-1,-1,-1,0,0,-1,-1,1,-1,0,0,-1,1,1,-1,0,0,-1,1,-1,-1,0,0]),indices:new Uint16Array([0,1,2,0,2,3,4,5,6,4,6,7,8,9,10,8,10,11,12,13,14,12,14,15,16,17,18,16,18,19,20,21,22,20,22,23])}}function Se(e=1,t=20,n=14){let r=[],i=[];for(let i=0;i<=n;i+=1){let a=i/n*Math.PI;for(let n=0;n<=t;n+=1){let i=n/t*Math.PI*2,o=-Math.sin(a)*Math.cos(i),s=Math.cos(a),c=Math.sin(a)*Math.sin(i);r.push(o*e,s*e,c*e,o,s,c)}}let a=t+1;for(let e=0;e<n;e+=1)for(let r=0;r<t;r+=1){let t=e*a+r,o=t+1,s=t+a,c=s+1;e!==0&&i.push(t,c,o),e!==n-1&&i.push(t,s,c)}return{vertices:new Float32Array(r),indices:new Uint16Array(i)}}function Ce(e=20){let t=[],n=[];t.push(0,1,0,0,1,0);for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2;t.push(Math.sin(r),1,Math.cos(r),0,1,0)}for(let t=0;t<e;t+=1)n.push(0,t+1,(t+1)%e+1);let r=t.length/6;t.push(0,-1,0,0,-1,0);for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2;t.push(Math.sin(r),-1,Math.cos(r),0,-1,0)}for(let t=0;t<e;t+=1)n.push(r,r+(t+1)%e+1,r+t+1);let i=t.length/6;for(let n=0;n<=e;n+=1){let r=n/e*Math.PI*2,i=Math.sin(r),a=Math.cos(r);t.push(i,1,a,i,0,a,i,-1,a,i,0,a)}for(let t=0;t<e;t+=1){let e=i+t*2,r=e+1,a=e+2,o=e+3;n.push(e,r,o,e,o,a)}return{vertices:new Float32Array(t),indices:new Uint16Array(n)}}function q(){let e=(1+Math.sqrt(5))*.5,t=[[-1,e,0],[1,e,0],[-1,-e,0],[1,-e,0],[0,-1,e],[0,1,e],[0,-1,-e],[0,1,-e],[e,0,-1],[e,0,1],[-e,0,-1],[-e,0,1]].map(([e,t,n],r)=>{let i=Math.hypot(e,t,n)||1,a=.84+.34*(Math.sin(r*4.17+.7)*.5+.5);return[e/i*a*1.12,t/i*a*.92,n/i*a*1.06]}),n=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]],r=[],i=[];for(let e=0;e<n.length;e+=1){let[a,o,s]=n[e],c=t[a],l=t[o],u=t[s],d=l[0]-c[0],f=l[1]-c[1],p=l[2]-c[2],m=u[0]-c[0],h=u[1]-c[1],g=u[2]-c[2],_=f*g-p*h,v=p*m-d*g,y=d*h-f*m;if(_*(c[0]+l[0]+u[0])+v*(c[1]+l[1]+u[1])+y*(c[2]+l[2]+u[2])<0){let e=l;l=u,u=e,_=-_,v=-v,y=-y}let b=Math.hypot(_,v,y)||1;_/=b,v/=b,y/=b;let x=e*3;r.push(c[0],c[1],c[2],_,v,y),r.push(l[0],l[1],l[2],_,v,y),r.push(u[0],u[1],u[2],_,v,y),i.push(x,x+1,x+2)}return{vertices:new Float32Array(r),indices:new Uint16Array(i)}}function J(e){let t=ae(e),n=xe(),r=n.vertices.length/6,i=n.indices.length,a=new Float32Array(r*4*6),o=new Uint16Array(i*4),s=0,c=0,l=0;for(let e of t)s+=e[0],c+=e[1],l+=e[2];s/=4,c/=4,l/=4;for(let e=0;e<4;e+=1){let u=t[e][0]-s,d=t[e][1]-c,f=t[e][2]-l;for(let t=0;t<r;t+=1){let i=(e*r+t)*6;a[i+0]=n.vertices[t*6+0]*.495+u,a[i+1]=n.vertices[t*6+1]*.495+d,a[i+2]=n.vertices[t*6+2]*.495+f,a[i+3]=n.vertices[t*6+3],a[i+4]=n.vertices[t*6+4],a[i+5]=n.vertices[t*6+5]}for(let t=0;t<i;t+=1)o[e*i+t]=n.indices[t]+e*r}return{vertices:a,indices:o}}function we(e,t,n,r){let i=1/Math.tan(e*.5),a=1/(n-r),o=new Float32Array(16);return o[0]=i/Math.max(1e-4,t),o[5]=i,o[10]=r*a,o[11]=-1,o[14]=r*n*a,o}function Te(e,t,n,r,i,a){let o=new Float32Array(16),s=1/(e-t),c=1/(n-r),l=1/(i-a);return o[0]=-2*s,o[5]=-2*c,o[10]=l,o[12]=(e+t)*s,o[13]=(r+n)*c,o[14]=i*l,o[15]=1,o}function Ee(e,t,n=[0,1,0]){let r=e[0]-t[0],i=e[1]-t[1],a=e[2]-t[2],o=Math.hypot(r,i,a)||1;r/=o,i/=o,a/=o;let s=n[1]*a-n[2]*i,c=n[2]*r-n[0]*a,l=n[0]*i-n[1]*r;o=Math.hypot(s,c,l)||1,s/=o,c/=o,l/=o;let u=i*l-a*c,d=a*s-r*l,f=r*c-i*s,p=new Float32Array(16);return p[0]=s,p[1]=u,p[2]=r,p[3]=0,p[4]=c,p[5]=d,p[6]=i,p[7]=0,p[8]=l,p[9]=f,p[10]=a,p[11]=0,p[12]=-(s*e[0]+c*e[1]+l*e[2]),p[13]=-(u*e[0]+d*e[1]+f*e[2]),p[14]=-(r*e[0]+i*e[1]+a*e[2]),p[15]=1,p}function De(e,t){let n=new Float32Array(16);for(let r=0;r<4;r+=1){let i=t[r*4+0],a=t[r*4+1],o=t[r*4+2],s=t[r*4+3];n[r*4+0]=e[0]*i+e[4]*a+e[8]*o+e[12]*s,n[r*4+1]=e[1]*i+e[5]*a+e[9]*o+e[13]*s,n[r*4+2]=e[2]*i+e[6]*a+e[10]*o+e[14]*s,n[r*4+3]=e[3]*i+e[7]*a+e[11]*o+e[15]*s}return n}function Oe(e){let t=new Float32Array(16),n=e[0],r=e[1],i=e[2],a=e[3],o=e[4],s=e[5],c=e[6],l=e[7],u=e[8],d=e[9],f=e[10],p=e[11],m=e[12],h=e[13],g=e[14],_=e[15],v=n*s-r*o,y=n*c-i*o,b=n*l-a*o,x=r*c-i*s,S=r*l-a*s,C=i*l-a*c,w=u*h-d*m,T=u*g-f*m,E=u*_-p*m,D=d*g-f*h,O=d*_-p*h,k=f*_-p*g,A=v*k-y*O+b*D+x*E-S*T+C*w;return Math.abs(A)<1e-12?(t[0]=t[5]=t[10]=t[15]=1,t):(A=1/A,t[0]=(s*k-c*O+l*D)*A,t[1]=(i*O-r*k-a*D)*A,t[2]=(h*C-g*S+_*x)*A,t[3]=(f*S-d*C-p*x)*A,t[4]=(c*E-o*k-l*T)*A,t[5]=(n*k-i*E+a*T)*A,t[6]=(g*b-m*C-_*y)*A,t[7]=(u*C-f*b+p*y)*A,t[8]=(o*O-s*E+l*w)*A,t[9]=(r*E-n*O-a*w)*A,t[10]=(m*S-h*b+_*v)*A,t[11]=(d*b-u*S-p*v)*A,t[12]=(s*T-o*D-c*w)*A,t[13]=(n*D-r*T+i*w)*A,t[14]=(h*y-m*x-g*v)*A,t[15]=(u*x-d*y+f*v)*A,t)}var Y=`
${A}

struct RenderUniforms {
  view_proj: mat4x4<f32>,
  view: mat4x4<f32>,
  proj: mat4x4<f32>,
  inv_proj: mat4x4<f32>,
  inv_view: mat4x4<f32>,
  light_vp: mat4x4<f32>,
  cam_pos_mode: vec4<f32>,    // xyz = camera world pos, w = render_mode (0=PBR,1=Thermal,2=Phase,3=Particles)
  light_dir_amb: vec4<f32>,   // xyz = key light dir (to light), w = light_theme (0=dark, 1=paper)
  sphere_pos_r: vec4<f32>,    // xyz = wrecking sphere pos, w = radius
  sphere_thermo: vec4<f32>,   // x = T_sphere, y = T_floor, z = time_s, w = particle_scale
  box_min: vec4<f32>,         // xyz = container min, w = screen_w
  box_max: vec4<f32>,         // xyz = container max, w = screen_h
  sky_zen_lin: vec4<f32>,
  sky_hor_lin: vec4<f32>,
  ground_lin: vec4<f32>,
  hot_mat_light: vec4<f32>,   // xyz = live GPU glowing-material emission centroid, w = effective radiating temp_k
};

struct MaterialRow {
  mech: vec4<f32>,
  thermo: vec4<f32>,
  phase: vec4<f32>,
  albedo: vec4<f32>,
  optics: vec4<f32>,
  surf: vec4<f32>,
};

struct HybridBody {
  pos_m: vec4<f32>,
  quat: vec4<f32>,
  lin_mom_drag: vec4<f32>,
  ang_mom_drag: vec4<f32>,
  inertia_r: vec4<f32>,
  info: vec4<f32>,
  thermo_scale: vec4<f32>,
  mesh_q_off: vec4<f32>,
};

struct LocalPart {
  lpos_r: vec4<f32>,
  pmeta: vec4<f32>,
};

struct WorldPart {
  pos_r: vec4<f32>,
  vel_b: vec4<f32>,
  thermo: vec4<f32>,
};

fn quat_mul_r(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {
  return vec4<f32>(
    a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz),
    a.w * b.w - dot(a.xyz, b.xyz)
  );
}

fn quat_rot_r(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

// Scientific inferno/plasma thermal diagnostic colormap (only for Thermal View mode == 1)
fn thermal_colormap_lin(temp_k: f32) -> vec3<f32> {
  let t = clamp((temp_k - 150.0) / 1550.0, 0.0, 1.0);
  let c0 = vec3<f32>(0.03, 0.14, 0.65); // 150 K cryo blue
  let c1 = vec3<f32>(0.05, 0.58, 0.68); // 300 K ambient teal
  let c2 = vec3<f32>(0.88, 0.42, 0.04); // 800 K warm amber
  let c3 = vec3<f32>(1.00, 0.92, 0.68); // 1700+ K white-hot
  if (t < 0.25) { return mix(c0, c1, t / 0.25); }
  if (t < 0.65) { return mix(c1, c2, (t - 0.25) / 0.40); }
  return mix(c2, c3, (t - 0.65) / 0.35);
}

// 3x3 PCF Directional Shadow Map lookup via universal textureLoad (100% Vulkan + Metal + D3D12 safe!)
fn sample_shadow_pcf(shadow_tex: texture_depth_2d, light_vp: mat4x4<f32>, world_pos: vec3<f32>, n: vec3<f32>, l_dir: vec3<f32>) -> f32 {
  let bias_pos = world_pos + n * 0.045;
  let clip = light_vp * vec4<f32>(bias_pos, 1.0);
  let ndc = clip.xyz / max(1e-5, clip.w);
  let uv = vec2<f32>(ndc.x * 0.5 + 0.5, 0.5 - ndc.y * 0.5);
  if (uv.x <= 0.002 || uv.x >= 0.998 || uv.y <= 0.002 || uv.y >= 0.998 || ndc.z <= 0.0 || ndc.z >= 1.0) {
    return 1.0;
  }
  let dims = vec2<i32>(textureDimensions(shadow_tex));
  let base_px = vec2<i32>(uv * vec2<f32>(dims));
  let slope_bias = max(0.0012, 0.004 * (1.0 - max(0.0, dot(n, l_dir))));
  let ref_z = ndc.z - slope_bias;
  var lit = 0.0;
  for (var dy = -1; dy <= 1; dy = dy + 1) {
    for (var dx = -1; dx <= 1; dx = dx + 1) {
      let c = clamp(base_px + vec2<i32>(dx, dy), vec2<i32>(0), dims - vec2<i32>(1));
      let d = textureLoad(shadow_tex, c, 0);
      lit = lit + select(0.0, 1.0, ref_z <= d);
    }
  }
  return lit / 9.0;
}

// Shared 3-point studio PBR lighting in linear HDR space with dedicated bright softbox IBL
// so metallic surfaces (Au, Cu, Al, Fe, W, molten Sn/Pb) gleam authentically even on a dark lab backdrop!
fn shade_studio_pbr(
  n: vec3<f32>,
  v: vec3<f32>,
  world_pos: vec3<f32>,
  albedo_lin: vec3<f32>,
  f0_rgb: vec3<f32>,
  metallic: f32,
  roughness: f32,
  transmission: f32,
  temp_k: f32,
  shadow: f32,
  u: RenderUniforms
) -> vec3<f32> {
  let l_key = normalize(u.light_dir_amb.xyz);
  let l_fill = normalize(vec3<f32>(-0.72, 0.48, -0.50));
  let l_rim = normalize(vec3<f32>(0.22, 0.55, -0.80));
  let main_l = clamp(u.sky_zen_lin.w, 0.0, 1.0);

  let key_rad = vec3<f32>(3.35, 3.22, 3.04) * (0.24 + 0.76 * shadow) * main_l;
  let fill_rad = vec3<f32>(1.05, 1.18, 1.38) * main_l;
  let rim_rad = vec3<f32>(1.35, 1.42, 1.56) * main_l;

  var col = ulg_pbr_direct(n, v, l_key, albedo_lin, f0_rgb, metallic, roughness, key_rad);
  col = col + ulg_pbr_direct(n, v, l_fill, albedo_lin, f0_rgb, metallic, roughness, fill_rad);
  col = col + ulg_pbr_direct(n, v, l_rim, albedo_lin, f0_rgb, metallic, roughness, rim_rad);

  // Overhead studio softbox IBL (dims cleanly to ultra-subtle dark-room silhouette when main light is OFF!)
  let is_light = u.light_dir_amb.w > 0.5;
  let ibl_zen = select(vec3<f32>(0.24, 0.30, 0.42), vec3<f32>(0.76, 0.82, 0.90), is_light);
  let ibl_hor = select(vec3<f32>(0.36, 0.38, 0.44), vec3<f32>(0.94, 0.92, 0.86), is_light);
  let ibl_gnd = select(vec3<f32>(0.09, 0.11, 0.14), vec3<f32>(0.50, 0.48, 0.44), is_light);
  let ibl_boost = mix(0.62, 0.96, metallic) * mix(0.035, 1.0, main_l);
  col = col + ulg_pbr_env_hemi(
    n, v, albedo_lin, f0_rgb, metallic, roughness,
    ibl_zen, ibl_hor, ibl_gnd
  ) * ibl_boost * (0.64 + 0.36 * shadow);

  // Subtle translucent crystal/ice internal scatter glow for wide-bandgap dielectrics (scales with main light!)
  if (transmission > 0.05 && main_l > 0.01) {
    let ndv = max(0.0, dot(n, v));
    let back_scatter = pow(clamp(dot(-l_key, v) * 0.5 + 0.5, 0.0, 1.0), 2.5);
    let rim_glaze = pow(clamp(1.0 - ndv, 0.0, 1.0), 3.0);
    col = col + albedo_lin * transmission * (0.28 * back_scatter + 0.44 * rim_glaze) * main_l;
  }

  // Real floor incandescent bounce when heater plate exceeds Draper point
  if (u.sphere_thermo.y > 760.0) {
    let floor_glow = ulg_planck_emission_lin(u.sphere_thermo.y) * 0.65;
    let h_floor = max(0.0, world_pos.y - u.box_min.y);
    let atten = 0.38 / (1.0 + h_floor * h_floor * 0.25);
    let down_w = max(0.0, -n.y * 0.5 + 0.5);
    col = col + floor_glow * mix(albedo_lin, f0_rgb, metallic) * atten * down_w;
  }

  // True Physical Blackbody Point Light Sources via shared ULG_MATERIAL_PBR_WGSL:
  //   1. Glowing Thermal/Reaction Actuator Sphere
  //   2. Live GPU-reduced Glowing-Material Emission Centroid (molten metals / Thermite iron pools!)
  col = col + ulg_pbr_blackbody_point_light(
    world_pos, n, v, u.sphere_pos_r.xyz, u.sphere_pos_r.w, u.sphere_thermo.x,
    albedo_lin, f0_rgb, metallic, roughness, transmission
  );
  if (u.hot_mat_light.w > 760.0) {
    col = col + ulg_pbr_blackbody_point_light(
      world_pos, n, v, u.hot_mat_light.xyz, 1.45, u.hot_mat_light.w,
      albedo_lin, f0_rgb, metallic, roughness, transmission
    ) * 0.72;
  }

  // Kirchhoff's Law of Thermal Radiation via shared ulg_thermal_emission_lin (ULG_MATERIAL_PBR_WGSL):
  // Opaque metals & ceramics radiate full Planck incandescence; transparent dielectrics emit near-zero visible glow!
  col = col + ulg_thermal_emission_lin(temp_k, transmission);
  return col;
}
`,ke=`
${Y}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<HybridBody>;
@group(0) @binding(2) var<storage, read> shape_indices: array<u32>;

@vertex
fn vs_shadow_mesh(
  @location(0) pos: vec3<f32>,
  @builtin(instance_index) inst: u32
) -> @builtin(position) vec4<f32> {
  let bi = shape_indices[inst];
  let b = bodies[bi];
  if (b.pos_m.w <= 0.0 || b.thermo_scale.y <= 0.05 || u.cam_pos_mode.w > 2.5) {
    return vec4<f32>(2.0, 2.0, 2.0, 1.0);
  }
  let q_vis = quat_mul_r(b.quat, b.mesh_q_off);
  let erode = pow(clamp(b.thermo_scale.y, 0.25, 1.0), 0.3333);
  let wp = b.pos_m.xyz + quat_rot_r(q_vis, pos * (b.thermo_scale.z * erode));
  return u.light_vp * vec4<f32>(wp, 1.0);
}

@vertex
fn vs_shadow_sphere(@location(0) pos: vec3<f32>) -> @builtin(position) vec4<f32> {
  if (u.sphere_pos_r.w <= 0.0) { return vec4<f32>(2.0, 2.0, 2.0, 1.0); }
  let wp = u.sphere_pos_r.xyz + pos * u.sphere_pos_r.w;
  return u.light_vp * vec4<f32>(wp, 1.0);
}
`,X=`
${Y}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var<storage, read> world_parts: array<WorldPart>;

@vertex
fn vs_shadow_part(
  @location(0) pos: vec3<f32>,
  @builtin(instance_index) inst: u32
) -> @builtin(position) vec4<f32> {
  let wp = world_parts[inst];
  let reg = u32(round(wp.thermo.w));
  let show_all = u.cam_pos_mode.w > 2.5;
  if (!show_all && reg == 0u) {
    return vec4<f32>(2.0, 2.0, 2.0, 1.0);
  }
  if (reg == 3u) { return vec4<f32>(2.0, 2.0, 2.0, 1.0); }
  let r = wp.pos_r.w * u.sphere_thermo.w;
  return u.light_vp * vec4<f32>(wp.pos_r.xyz + pos * r, 1.0);
}
`,Z=`
${Y}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var shadow_tex: texture_depth_2d;

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
};

@vertex
fn vs_bg(@builtin(vertex_index) vid: u32) -> VsOut {
  var p = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: VsOut;
  out.pos = vec4<f32>(p[vid], 0.9999, 1.0);
  out.uv = p[vid] * 0.5 + 0.5;
  return out;
}

@fragment
fn fs_bg(in: VsOut) -> @location(0) vec4<f32> {
  let ndc = vec4<f32>(in.uv.x * 2.0 - 1.0, in.uv.y * 2.0 - 1.0, 1.0, 1.0);
  let vp = u.inv_proj * ndc;
  let dir_v = normalize(vp.xyz / max(1e-5, vp.w));
  let dir_w = normalize((u.inv_view * vec4<f32>(dir_v, 0.0)).xyz);
  let up = clamp(dir_w.y, -1.0, 1.0);
  let col = select(
    mix(u.sky_hor_lin.xyz, u.ground_lin.xyz * 0.75, clamp(-up * 1.8, 0.0, 1.0)),
    mix(u.sky_hor_lin.xyz, u.sky_zen_lin.xyz, pow(clamp(up, 0.0, 1.0), 0.65)),
    up >= 0.0
  );
  return vec4<f32>(col, 1.0);
}

struct FloorOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) normal: vec3<f32>,
};

@vertex
fn vs_floor(@builtin(vertex_index) vid: u32) -> FloorOut {
  let y = u.box_min.y;
  let ext = max(22.0, max(abs(u.box_max.x - u.box_min.x), abs(u.box_max.z - u.box_min.z)) * 2.4);
  let cx = 0.5 * (u.box_min.x + u.box_max.x);
  let cz = 0.5 * (u.box_min.z + u.box_max.z);
  var pts = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let p = pts[vid];
  let wp = vec3<f32>(cx + p.x * ext, y, cz + p.y * ext);
  var out: FloorOut;
  out.pos = u.view_proj * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.normal = vec3<f32>(0.0, 1.0, 0.0);
  return out;
}

@fragment
fn fs_floor(in: FloorOut) -> @location(0) vec4<f32> {
  let wp = in.world_pos;
  let n = vec3<f32>(0.0, 1.0, 0.0);
  let v = normalize(u.cam_pos_mode.xyz - wp);

  let in_box = wp.x >= u.box_min.x && wp.x <= u.box_max.x && wp.z >= u.box_min.z && wp.z <= u.box_max.z;
  let gx = abs(fract(wp.x + 0.5) - 0.5);
  let gz = abs(fract(wp.z + 0.5) - 0.5);
  let line_w = clamp(length(u.cam_pos_mode.xyz - wp) * 0.0024, 0.014, 0.055);
  let grid = max(1.0 - smoothstep(0.0, line_w, gx), 1.0 - smoothstep(0.0, line_w, gz));

  // Crisp perimeter border for the physics containment footprint
  let dx_edge = min(abs(wp.x - u.box_min.x), abs(wp.x - u.box_max.x));
  let dz_edge = min(abs(wp.z - u.box_min.z), abs(wp.z - u.box_max.z));
  let on_border = (
    (dx_edge < 0.08 && wp.z >= u.box_min.z - 0.08 && wp.z <= u.box_max.z + 0.08) ||
    (dz_edge < 0.08 && wp.x >= u.box_min.x - 0.08 && wp.x <= u.box_max.x + 0.08)
  );

  let is_light = u.light_dir_amb.w > 0.5;
  var base_alb = select(vec3<f32>(0.042, 0.052, 0.070), vec3<f32>(0.48, 0.46, 0.42), is_light);
  if (in_box) {
    base_alb = select(vec3<f32>(0.068, 0.082, 0.108), vec3<f32>(0.58, 0.56, 0.51), is_light);
  }
  let line_col = select(vec3<f32>(0.14, 0.22, 0.30), vec3<f32>(0.24, 0.26, 0.30), is_light);
  base_alb = mix(base_alb, line_col, grid * select(0.55, 0.35, is_light));
  if (on_border) {
    base_alb = select(vec3<f32>(0.18, 0.72, 0.58), vec3<f32>(0.06, 0.32, 0.52), is_light);
  }

  // Cryo frost sheen on laboratory plate when floor < 255 K
  let T_floor = u.sphere_thermo.y;
  let cryo_w = select(0.0, clamp((255.0 - T_floor) / 95.0, 0.0, 1.0), in_box);
  base_alb = mix(base_alb, vec3<f32>(0.46, 0.74, 0.94), cryo_w * 0.55);

  let shadow = sample_shadow_pcf(shadow_tex, u.light_vp, wp, n, normalize(u.light_dir_amb.xyz));
  let rough = select(0.54, 0.22, cryo_w > 0.25);
  var col = shade_studio_pbr(
    n, v, wp, base_alb, vec3<f32>(0.04), 0.06, rough, 0.0,
    293.0, shadow, u
  );
  // Textured forge heating-coil hearth glow on hot floor plate (preserves crisp shadows & liquid contrast!)
  if (in_box && T_floor > 780.0) {
    let coil = 0.52 + 0.48 * (1.0 - grid) * (0.65 + 0.35 * sin(wp.x * 3.14159) * sin(wp.z * 3.14159));
    let radial = 1.0 - smoothstep(1.5, max(3.5, 0.58 * (u.box_max.x - u.box_min.x)), length(wp.xz - 0.5 * (u.box_min.xz + u.box_max.xz)));
    let hearth = (0.34 + 0.36 * radial) * coil * (0.45 + 0.55 * shadow);
    col = col + ulg_planck_emission_lin(T_floor) * hearth * 0.48;
  }

  // Smooth distance fade into studio horizon (scales dynamically with 10x arena footprint!)
  let dist = length(wp.xz - 0.5 * (u.box_min.xz + u.box_max.xz));
  let box_r = max(11.0, length(0.5 * (u.box_max.xz - u.box_min.xz)) * 1.45);
  let fade = 1.0 - smoothstep(box_r, box_r * 2.25, dist);
  col = mix(u.ground_lin.xyz * 0.75, col, fade);
  return vec4<f32>(col, 1.0);
}
`,Ae=`
${Y}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read> bodies: array<HybridBody>;
@group(0) @binding(3) var<storage, read> shape_indices: array<u32>;
@group(0) @binding(4) var shadow_tex: texture_depth_2d;

struct MeshOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_n: vec3<f32>,
  @location(2) @interpolate(flat) mat_id: u32,
  @location(3) temp_k: f32,
  @location(4) intact_frac: f32,
};

@vertex
fn vs_rigid_mesh(
  @location(0) local_pos: vec3<f32>,
  @location(1) local_n: vec3<f32>,
  @builtin(instance_index) inst: u32
) -> MeshOut {
  var out: MeshOut;
  let bi = shape_indices[inst];
  let b = bodies[bi];
  if (b.pos_m.w <= 0.0 || b.thermo_scale.y <= 0.05 || u.cam_pos_mode.w > 2.5) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.world_pos = vec3<f32>(0.0);
    out.world_n = vec3<f32>(0.0, 1.0, 0.0);
    out.mat_id = 0u;
    out.temp_k = 293.15;
    out.intact_frac = 0.0;
    return out;
  }
  let q_vis = quat_mul_r(b.quat, b.mesh_q_off);
  let erode = pow(clamp(b.thermo_scale.y, 0.25, 1.0), 0.3333);
  let wp = b.pos_m.xyz + quat_rot_r(q_vis, local_pos * (b.thermo_scale.z * erode));
  let wn = normalize(quat_rot_r(q_vis, local_n));
  out.pos = u.view_proj * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.world_n = wn;
  out.mat_id = u32(round(b.info.x));
  out.temp_k = b.thermo_scale.x;
  out.intact_frac = b.thermo_scale.y;
  return out;
}

@fragment
fn fs_rigid_mesh(in: MeshOut) -> @location(0) vec4<f32> {
  let mat = materials[in.mat_id];
  let n = normalize(in.world_n);
  let v = normalize(u.cam_pos_mode.xyz - in.world_pos);
  let mode = u32(round(u.cam_pos_mode.w));

  var alb = mat.albedo.xyz;
  var f0 = mat.optics.xyz;
  var met = mat.albedo.w;
  var rough = mat.optics.w;
  var trans = mat.surf.y;

  if (mode == 1u) {
    alb = thermal_colormap_lin(in.temp_k);
    f0 = vec3<f32>(0.04); met = 0.0; rough = 0.35; trans = 0.0;
  } else if (mode == 2u) {
    // Phase / Regime view: cool steel-blue = coherent rigid solid
    alb = vec3<f32>(0.12, 0.38, 0.72);
    f0 = vec3<f32>(0.05); met = 0.15; rough = 0.32; trans = 0.0;
  }

  let shadow = sample_shadow_pcf(shadow_tex, u.light_vp, in.world_pos, n, normalize(u.light_dir_amb.xyz));
  let col = shade_studio_pbr(
    n, v, in.world_pos, alb, f0, met, rough, trans,
    select(in.temp_k, 293.0, mode == 1u || mode == 2u), shadow, u
  );
  return vec4<f32>(col, 1.0);
}

@vertex
fn vs_wrecking_sphere(
  @location(0) local_pos: vec3<f32>,
  @location(1) local_n: vec3<f32>
) -> MeshOut {
  var out: MeshOut;
  if (u.sphere_pos_r.w <= 0.0) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.world_pos = vec3<f32>(0.0);
    out.world_n = vec3<f32>(0.0, 1.0, 0.0);
    out.mat_id = 0u;
    out.temp_k = 293.15;
    out.intact_frac = 1.0;
    return out;
  }
  let wp = u.sphere_pos_r.xyz + local_pos * u.sphere_pos_r.w;
  out.pos = u.view_proj * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.world_n = normalize(local_n);
  out.mat_id = 0u;
  out.temp_k = u.sphere_thermo.x;
  out.intact_frac = 1.0;
  return out;
}

@fragment
fn fs_wrecking_sphere(in: MeshOut) -> @location(0) vec4<f32> {
  let n = normalize(in.world_n);
  let v = normalize(u.cam_pos_mode.xyz - in.world_pos);
  let T_sp = in.temp_k;
  let cryo = clamp((255.0 - T_sp) / 140.0, 0.0, 1.0);
  let hot = clamp((T_sp - 450.0) / 900.0, 0.0, 1.0);

  // Machined forged tungsten/steel thermal actuator sphere (frosts icy blue when cryogenic, glows Planck incandescent when hot!)
  var alb = mix(vec3<f32>(0.24, 0.27, 0.32), vec3<f32>(0.32, 0.68, 0.96), cryo);
  alb = mix(alb, vec3<f32>(0.18, 0.14, 0.12), hot);
  let f0 = mix(vec3<f32>(0.62, 0.64, 0.68), vec3<f32>(0.14, 0.32, 0.48), cryo);
  let met = mix(0.88, 0.22, cryo);
  let rough = mix(0.24, 0.16, cryo);

  let shadow = sample_shadow_pcf(shadow_tex, u.light_vp, in.world_pos, n, normalize(u.light_dir_amb.xyz));
  let col = shade_studio_pbr(n, v, in.world_pos, alb, f0, met, rough, 0.0, T_sp, shadow, u);
  return vec4<f32>(col, 1.0);
}
`,Q=`
${Y}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(4) var shadow_tex: texture_depth_2d;

struct ShardOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_n: vec3<f32>,
  @location(2) @interpolate(flat) mat_id: u32,
  @location(3) temp_k: f32,
};

fn shard_hash(n: u32) -> f32 {
  var h = n * 747796405u + 2891336453u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  return f32(h & 0x00ffffffu) / 16777216.0;
}

fn axis_angle_quat(axis: vec3<f32>, angle: f32) -> vec4<f32> {
  let half_a = angle * 0.5;
  return vec4<f32>(axis * sin(half_a), cos(half_a));
}

@vertex
fn vs_shard_mesh(
  @location(0) local_pos: vec3<f32>,
  @location(1) local_n: vec3<f32>,
  @builtin(instance_index) inst: u32
) -> ShardOut {
  var out: ShardOut;
  let wp = world_parts[inst];
  let reg = u32(round(wp.thermo.w));
  let mode = u32(round(u.cam_pos_mode.w));
  if (reg != 2u || mode > 2u) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.world_pos = vec3<f32>(0.0);
    out.world_n = vec3<f32>(0.0, 1.0, 0.0);
    out.mat_id = 0u;
    out.temp_k = 293.15;
    return out;
  }

  let h0 = shard_hash(inst * 3u + 11u);
  let h1 = shard_hash(inst * 3u + 53u);
  let h2 = shard_hash(inst * 3u + 97u);

  // Per-shard deterministic crystal/chunk aspect ratio & kinematic rolling tumble (zero rest jitter!)
  let aspect = vec3<f32>(0.80 + 0.42 * h0, 0.72 + 0.44 * h1, 0.80 + 0.42 * h2);
  let base_axis = normalize(vec3<f32>(h0 - 0.5, h1 - 0.5, h2 - 0.5) + vec3<f32>(0.01, 0.02, 0.03));
  let q_base = axis_angle_quat(base_axis, h2 * 6.2831853);
  // Rolling angle advances purely from physical spatial displacement (p / r), stopping cleanly at rest!
  let roll_ang = (wp.pos_r.x + wp.pos_r.z * 0.7 - wp.pos_r.y * 0.5) / max(0.08, wp.pos_r.w);
  let roll_axis = normalize(vec3<f32>(h1 - 0.5, 0.35, 0.5 - h0));
  let q_vis = quat_mul_r(axis_angle_quat(roll_axis, roll_ang * 0.55), q_base);

  let r = wp.pos_r.w * u.sphere_thermo.w * 0.96;
  let p_local = local_pos * aspect * r;
  let n_local = normalize(local_n / aspect);
  let p_world = wp.pos_r.xyz + quat_rot_r(q_vis, p_local);
  let n_world = normalize(quat_rot_r(q_vis, n_local));

  out.pos = u.view_proj * vec4<f32>(p_world, 1.0);
  out.world_pos = p_world;
  out.world_n = n_world;
  out.mat_id = u32(round(local_parts[inst].pmeta.z));
  out.temp_k = wp.thermo.x;
  return out;
}

@fragment
fn fs_shard_mesh(in: ShardOut) -> @location(0) vec4<f32> {
  // Identical Gate 1-2 PBR optics & lighting path as intact parent rigid bodies (fs_rigid_mesh)!
  let mat = materials[in.mat_id];
  let n = normalize(in.world_n);
  let v = normalize(u.cam_pos_mode.xyz - in.world_pos);
  let mode = u32(round(u.cam_pos_mode.w));

  var alb = mat.albedo.xyz;
  var f0 = mat.optics.xyz;
  var met = mat.albedo.w;
  var rough = mat.optics.w;
  var trans = mat.surf.y;

  if (mode == 1u) {
    alb = thermal_colormap_lin(in.temp_k);
    f0 = vec3<f32>(0.04); met = 0.0; rough = 0.35; trans = 0.0;
  } else if (mode == 2u) {
    alb = vec3<f32>(0.92, 0.44, 0.08);
    f0 = vec3<f32>(0.05); met = 0.1; rough = 0.35; trans = 0.0;
  }

  let shadow = sample_shadow_pcf(shadow_tex, u.light_vp, in.world_pos, n, normalize(u.light_dir_amb.xyz));
  let col = shade_studio_pbr(
    n, v, in.world_pos, alb, f0, met, rough, trans,
    select(in.temp_k, 293.0, mode == 1u || mode == 2u), shadow, u
  );
  return vec4<f32>(col, 1.0);
}
`,je=`
${Y}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(4) var shadow_tex: texture_depth_2d;

struct PartOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) view_center: vec3<f32>,
  @location(2) radius: f32,
  @location(3) @interpolate(flat) mat_id: u32,
  @location(4) @interpolate(flat) regime: u32,
  @location(5) temp_k: f32,
};

@vertex
fn vs_part_impostor(
  @builtin(vertex_index) vid: u32,
  @builtin(instance_index) inst: u32
) -> PartOut {
  var out: PartOut;
  let wp = world_parts[inst];
  let reg = u32(round(wp.thermo.w));
  let mode = u32(round(u.cam_pos_mode.w));
  // Raw Particle View (mode == 3) renders all non-vapor particles as PBR spheres;
  // fractured shards (reg == 2) in modes 0/1/2 render as real faceted 3D PBR meshes via shardMeshPipe!
  let visible = (mode == 3u && reg != 3u);
  if (!visible) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.view_center = vec3<f32>(0.0);
    out.radius = 0.0;
    out.mat_id = 0u;
    out.regime = 0u;
    out.temp_k = 293.15;
    return out;
  }

  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let c = corners[vid];
  let r = wp.pos_r.w * u.sphere_thermo.w * select(0.92, 1.0, mode == 3u);
  let vc = (u.view * vec4<f32>(wp.pos_r.xyz, 1.0)).xyz;
  let corner_v = vc + vec3<f32>(c * r, 0.0);
  out.pos = u.proj * vec4<f32>(corner_v, 1.0);
  out.uv = c;
  out.view_center = vc;
  out.radius = r;
  out.mat_id = u32(round(local_parts[inst].pmeta.z));
  out.regime = reg;
  out.temp_k = wp.thermo.x;
  return out;
}

struct FragOut {
  @location(0) color: vec4<f32>,
  @builtin(frag_depth) depth: f32,
};

@fragment
fn fs_part_impostor(in: PartOut) -> FragOut {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  let nz = sqrt(max(0.0, 1.0 - r2));
  let n_view = vec3<f32>(in.uv.x, in.uv.y, nz);
  let p_view = in.view_center + n_view * in.radius;
  let clip = u.proj * vec4<f32>(p_view, 1.0);
  let frag_z = clip.z / max(1e-5, clip.w);
  if (frag_z <= 0.0 || frag_z >= 1.0) { discard; }

  let p_world = (u.inv_view * vec4<f32>(p_view, 1.0)).xyz;
  let n_world = normalize((u.inv_view * vec4<f32>(n_view, 0.0)).xyz);
  let v_world = normalize(u.cam_pos_mode.xyz - p_world);
  let mat = materials[in.mat_id];
  let mode = u32(round(u.cam_pos_mode.w));

  var alb = mat.albedo.xyz;
  var f0 = mat.optics.xyz;
  var met = mat.albedo.w;
  var rough = mat.optics.w;
  var trans = mat.surf.y;

  if (mode == 1u) {
    alb = thermal_colormap_lin(in.temp_k);
    f0 = vec3<f32>(0.04); met = 0.0; rough = 0.35; trans = 0.0;
  } else if (mode == 2u) {
    // Phase / Regime view: amber-orange = brittle fractured granular shard!
    alb = vec3<f32>(0.92, 0.44, 0.08);
    f0 = vec3<f32>(0.05); met = 0.1; rough = 0.35; trans = 0.0;
  } else if (mode == 3u && in.regime == 1u) {
    rough = 0.08;
  }

  let shadow = sample_shadow_pcf(shadow_tex, u.light_vp, p_world, n_world, normalize(u.light_dir_amb.xyz));
  let col = shade_studio_pbr(
    n_world, v_world, p_world, alb, f0, met, rough, trans,
    select(in.temp_k, 293.0, mode == 1u || mode == 2u), shadow, u
  );
  var out: FragOut;
  out.color = vec4<f32>(col, 1.0);
  out.depth = frag_z;
  return out;
}
`,Me=`
${Y}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> materials: array<MaterialRow>;

struct VaporOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) wisp_uv: vec2<f32>,
  @location(2) temp_k: f32,
  @location(3) world_pos: vec3<f32>,
  @location(4) seed: f32,
  @location(5) rad_ratio: f32,
};

fn vapor_hash(n: u32) -> f32 {
  var h = n * 747796405u + 2891336453u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  return f32(h & 0x00ffffffu) / 16777216.0;
}

@vertex
fn vs_vapor(
  @builtin(vertex_index) vid: u32,
  @builtin(instance_index) inst: u32
) -> VaporOut {
  var out: VaporOut;
  let wp = world_parts[inst];
  let reg = u32(round(wp.thermo.w));
  if (reg != 3u) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.wisp_uv = vec2<f32>(0.0);
    out.temp_k = 293.15;
    out.world_pos = vec3<f32>(0.0);
    out.seed = 0.0;
    out.rad_ratio = 1.0;
    return out;
  }
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let c = corners[vid];
  let h0 = vapor_hash(inst * 2u + 1u);
  let h1 = vapor_hash(inst * 2u + 7919u);

  // First-principles Ideal-Gas Liquid->Vapor 3D Volumetric Expansion:
  //   V_vap / V_liq = rho_liq / rho_gas(T, 1 atm) (~160x..1600x volume => r_vap / r_liq = (V_vap / V_liq)^(1/3) ~ 5.4x..8.5x!)
  //   Smoothly contracts as the vapor cools toward condensation (melt: 2.0 -> 1.65) on the cold ceiling!
  let mat_id = u32(round(local_parts[inst].pmeta.z));
  let rho_liq = max(50.0, materials[mat_id].mech.y);
  let rho_gas = max(0.12, 220.0 / max(180.0, wp.thermo.x));
  let vol_ratio = clamp(rho_liq / rho_gas, 125.0, 1800.0);
  let full_rad_ratio = clamp(pow(vol_ratio, 0.333333) * 0.68, 4.6, 8.2);
  let cond_frac = smoothstep(1.62, 1.96, wp.thermo.y);
  let rad_ratio = mix(2.2, full_rad_ratio, cond_frac) * (0.84 + 0.32 * h0);
  let r_phys = min(wp.pos_r.w, 0.21);
  let r = min(1.75, r_phys * rad_ratio) * u.sphere_thermo.w;

  // Subtle physical plume elongation along the parcel's live view-space velocity vector
  let v_view = (u.view * vec4<f32>(wp.vel_b.xyz, 0.0)).xy;
  let v_len = length(v_view);
  var offset_v = c * r;
  if (v_len > 0.25) {
    let v_dir = v_view / v_len;
    let stretch = clamp(v_len * 0.045, 0.0, 0.28);
    offset_v = offset_v + v_dir * (dot(offset_v, v_dir) * stretch);
  }
  let vc = (u.view * vec4<f32>(wp.pos_r.xyz, 1.0)).xyz;
  out.pos = u.proj * vec4<f32>(vc + vec3<f32>(offset_v, 0.0), 1.0);
  out.uv = c;
  let ang = h1 * 6.2831853;
  let ca = cos(ang);
  let sa = sin(ang);
  out.wisp_uv = vec2<f32>(c.x * ca - c.y * sa, c.x * sa + c.y * ca);
  out.temp_k = wp.thermo.x;
  out.world_pos = wp.pos_r.xyz;
  out.seed = h0;
  out.rad_ratio = rad_ratio;
  return out;
}

@fragment
fn fs_vapor(in: VaporOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.uv, in.uv);
  if (r2 >= 1.0) { discard; }
  // Wide soft Gaussian cloud + C1-zero outer boundary + 2-octave rotated curl breakup -> continuous billowing steam!
  let one_m = max(0.0, 1.0 - r2);
  let gauss = exp(-2.5 * r2) * (one_m * one_m);
  let p = in.wisp_uv * 2.35;
  let w1 = 0.5 + 0.5 * sin(p.x * 1.65 + cos(p.y * 1.85 + in.seed * 6.28318));
  let w2 = 0.5 + 0.5 * cos(p.y * 2.20 - sin(p.x * 2.05 - in.seed * 4.71239));
  let wisp = mix(0.45, 1.18, 0.62 * w1 + 0.38 * w2);
  let soft = clamp(gauss * wisp, 0.0, 1.0);
  let is_light = u.light_dir_amb.w > 0.5;
  let main_l = clamp(u.sky_zen_lin.w, 0.0, 1.0);
  // Transparent steam / H2 mist lit physically by Studio Main Light + Glowing Blackbody Point Lights!
  let base_plume = select(vec3<f32>(0.76, 0.88, 0.98), vec3<f32>(0.50, 0.65, 0.82), is_light);
  var lit_plume = base_plume * mix(0.035, 1.0, main_l);
  lit_plume = lit_plume + ulg_volumetric_blackbody_scatter(
    in.world_pos, u.sphere_pos_r.xyz, u.sphere_pos_r.w, u.sphere_thermo.x, base_plume
  );
  if (u.hot_mat_light.w > 760.0) {
    lit_plume = lit_plume + ulg_volumetric_blackbody_scatter(
      in.world_pos, u.hot_mat_light.xyz, 1.45, u.hot_mat_light.w, base_plume
    ) * 0.72;
  }
  let hot_flash = clamp((in.temp_k - 1850.0) / 1400.0, 0.0, 1.0);
  let spark = ulg_planck_emission_lin(in.temp_k) * hot_flash * 0.22;
  // Optical mass conservation: larger expanded steam clouds spread the same H2O mass thinner (~1 / rad_ratio)!
  let mass_atten = clamp(3.6 / max(2.2, in.rad_ratio), 0.32, 1.25);
  let alpha = clamp(soft * select(0.052, 0.045, is_light) * mass_atten, 0.0, 0.085);
  return vec4<f32>((lit_plume + spark) * alpha, alpha);
}
`,Ne=`
${Y}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(4) var solid_depth_tex: texture_depth_2d;
@group(0) @binding(5) var front_fluid_depth_tex: texture_2d<f32>;
@group(0) @binding(6) var<storage, read> sph_state: array<vec4<f32>>;

struct FluidVsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) view_center: vec3<f32>,
  @location(2) radius: f32,
  @location(3) @interpolate(flat) mat_id: u32,
  @location(4) temp_k: f32,
};

@vertex
fn vs_fluid_splat(
  @builtin(vertex_index) vid: u32,
  @builtin(instance_index) inst: u32
) -> FluidVsOut {
  var out: FluidVsOut;
  let wp = world_parts[inst];
  let reg = u32(round(wp.thermo.w));
  // Render smooth fluid surface for localized SPH liquid particles (reg == 1) whenever not in raw Particle View!
  if (reg != 1u || u.cam_pos_mode.w > 2.5) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.view_center = vec3<f32>(0.0);
    out.radius = 0.0;
    out.mat_id = 0u;
    out.temp_k = 293.15;
    return out;
  }
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let c = corners[vid];
  let mat_id = u32(round(local_parts[inst].pmeta.z));
  let rho_rest = max(100.0, materials[mat_id].mech.y);
  let rho_live = sph_state[inst].x;
  // Density-adaptive fluid splat radius:
  //   - Dense connected liquid pool (rho ~ rho_rest): 1.54x overlap for a glass-smooth continuous surface
  //   - Isolated airborne condensing raindrop / splash droplet (low rho): crisp 0.48x physical droplet radius!
  let rho_ratio = select(0.0, rho_live / rho_rest, rho_live > 1.0);
  let r_scale = mix(0.48, 1.54, smoothstep(0.18, 0.72, rho_ratio));
  let r = wp.pos_r.w * r_scale * u.sphere_thermo.w;
  let vc = (u.view * vec4<f32>(wp.pos_r.xyz, 1.0)).xyz;
  out.pos = u.proj * vec4<f32>(vc + vec3<f32>(c * r, 0.0), 1.0);
  out.uv = c;
  out.view_center = vc;
  out.radius = r;
  out.mat_id = mat_id;
  out.temp_k = wp.thermo.x;
  return out;
}

struct DepthSplatOut {
  @location(0) linear_depth: vec4<f32>,
  @builtin(frag_depth) depth: f32,
};

@fragment
fn fs_fluid_depth(in: FluidVsOut) -> DepthSplatOut {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  let nz = sqrt(max(0.0, 1.0 - r2));
  let p_view = in.view_center + vec3<f32>(in.uv * in.radius, nz * in.radius);
  let clip = u.proj * vec4<f32>(p_view, 1.0);
  let frag_z = clip.z / max(1e-5, clip.w);
  if (frag_z <= 0.0 || frag_z >= 1.0) { discard; }

  // Reject fluid occluded behind opaque solid bodies!
  let px = vec2<i32>(in.pos.xy);
  let solid_z = textureLoad(solid_depth_tex, px, 0);
  if (frag_z >= solid_z) { discard; }

  var out: DepthSplatOut;
  out.linear_depth = vec4<f32>(-p_view.z, frag_z, 0.0, 1.0);
  out.depth = frag_z;
  return out;
}

struct ThickSplatOut {
  @location(0) thick_meta: vec4<f32>, // (thickness, tempK * w, metallic * w, w)
  @location(1) opt_alb: vec4<f32>,    // (albedo.rgb * w, ior * w)
  @location(2) opt_f0: vec4<f32>,     // (f0.rgb * w, trans * w)
};

@fragment
fn fs_fluid_thick(in: FluidVsOut) -> ThickSplatOut {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  let nz = sqrt(max(0.0, 1.0 - r2));
  let p_view = in.view_center + vec3<f32>(in.uv * in.radius, nz * in.radius);
  let clip = u.proj * vec4<f32>(p_view, 1.0);
  let frag_z = clip.z / max(1e-5, clip.w);
  let px = vec2<i32>(in.pos.xy);
  let solid_z = textureLoad(solid_depth_tex, px, 0);
  if (frag_z >= solid_z) { discard; }

  let mat = materials[in.mat_id];
  let thick = 2.0 * nz * in.radius;
  // Isolate front-surface fluid optical properties (albedo, metallic, temp, IOR, transmission)
  // so foreground clear condensing water raindrops never inherit glowing molten droplets behind them!
  let front_lin_z = textureLoad(front_fluid_depth_tex, px, 0).r;
  let dz_front = max(0.0, (-p_view.z) - front_lin_z);
  let front_w = exp(-dz_front / max(0.22, in.radius * 1.35));
  let w = (nz * nz + 0.05) * max(0.002, front_w);
  var out: ThickSplatOut;
  out.thick_meta = vec4<f32>(thick, in.temp_k * w, mat.albedo.w * w, w);
  out.opt_alb = vec4<f32>(mat.albedo.xyz * w, mat.surf.x * w);
  out.opt_f0 = vec4<f32>(mat.optics.xyz * w, mat.surf.y * w);
  return out;
}
`,Pe=`
struct BlurParams {
  blur_dir: vec2<f32>,
  radius_px: f32,
  depth_thresh: f32,
};

@group(0) @binding(0) var<uniform> bp: BlurParams;
@group(0) @binding(1) var depth_in: texture_2d<f32>;

@vertex
fn vs_full(@builtin(vertex_index) vid: u32) -> @builtin(position) vec4<f32> {
  var p = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  return vec4<f32>(p[vid], 0.0, 1.0);
}

@fragment
fn fs_bilateral(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
  let dims = vec2<i32>(textureDimensions(depth_in));
  let px = vec2<i32>(pos.xy);
  let center = textureLoad(depth_in, clamp(px, vec2<i32>(0), dims - vec2<i32>(1)), 0);
  let d0 = center.r;
  if (d0 <= 0.001 || d0 > 5000.0) {
    return center;
  }

  let r_px = clamp(i32(bp.radius_px), 1, 14);
  let inv_2s2 = 1.0 / max(1.0, 2.0 * (f32(r_px) * 0.52) * (f32(r_px) * 0.52));
  let inv_2r2 = 1.0 / max(1e-4, 2.0 * bp.depth_thresh * bp.depth_thresh);
  let step_dir = vec2<i32>(i32(round(bp.blur_dir.x)), i32(round(bp.blur_dir.y)));

  var sum = d0;
  var wsum = 1.0;
  for (var k = -r_px; k <= r_px; k = k + 1) {
    if (k == 0) { continue; }
    let sc = clamp(px + step_dir * k, vec2<i32>(0), dims - vec2<i32>(1));
    let sample_d = textureLoad(depth_in, sc, 0).r;
    if (sample_d <= 0.001 || sample_d > 5000.0) { continue; }
    let dd = sample_d - d0;
    let w = exp(-f32(k * k) * inv_2s2 - (dd * dd) * inv_2r2);
    sum = sum + sample_d * w;
    wsum = wsum + w;
  }
  return vec4<f32>(sum / wsum, center.g, center.b, 1.0);
}
`,Fe=`
${Y}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var scene_color_tex: texture_2d<f32>;
@group(0) @binding(2) var solid_depth_tex: texture_depth_2d;
@group(0) @binding(3) var fluid_depth_tex: texture_2d<f32>;
@group(0) @binding(4) var fluid_thick_tex: texture_2d<f32>;
@group(0) @binding(5) var fluid_alb_tex: texture_2d<f32>;
@group(0) @binding(6) var fluid_f0_tex: texture_2d<f32>;
@group(0) @binding(7) var shadow_tex: texture_depth_2d;

struct CompOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
};

@vertex
fn vs_comp(@builtin(vertex_index) vid: u32) -> CompOut {
  var p = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: CompOut;
  out.pos = vec4<f32>(p[vid], 0.0, 1.0);
  out.uv = vec2<f32>(p[vid].x * 0.5 + 0.5, 0.5 - p[vid].y * 0.5);
  return out;
}

fn view_pos_from_linear_z(uv: vec2<f32>, lin_z: f32, inv_proj: mat4x4<f32>) -> vec3<f32> {
  let ndc = vec4<f32>(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0, 0.5, 1.0);
  let ray = inv_proj * ndc;
  let ray_dir = ray.xyz / max(1e-5, abs(ray.z)); // z == -1
  return ray_dir * lin_z;
}

@fragment
fn fs_comp(in: CompOut) -> @location(0) vec4<f32> {
  let dims = vec2<i32>(textureDimensions(scene_color_tex));
  let px = clamp(vec2<i32>(in.pos.xy), vec2<i32>(0), dims - vec2<i32>(1));
  let base_hdr = textureLoad(scene_color_tex, px, 0).rgb;

  let fd = textureLoad(fluid_depth_tex, px, 0);
  let lin_z = fd.r;
  let fluid_clip_z = fd.g;
  let thick_meta = textureLoad(fluid_thick_tex, px, 0);
  let w_sum = thick_meta.a;

  if (lin_z <= 0.001 || lin_z > 5000.0 || w_sum <= 0.001) {
    return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(base_hdr)), 1.0);
  }

  // Reconstruct smooth 3D view-space & world-space fluid normal from bilateral-smoothed depth
  let p_c = view_pos_from_linear_z(in.uv, lin_z, u.inv_proj);
  let inv_dims = 1.0 / vec2<f32>(dims);

  let d_r = textureLoad(fluid_depth_tex, clamp(px + vec2<i32>(1, 0), vec2<i32>(0), dims - vec2<i32>(1)), 0).r;
  let d_l = textureLoad(fluid_depth_tex, clamp(px - vec2<i32>(1, 0), vec2<i32>(0), dims - vec2<i32>(1)), 0).r;
  let d_u = textureLoad(fluid_depth_tex, clamp(px - vec2<i32>(0, 1), vec2<i32>(0), dims - vec2<i32>(1)), 0).r;
  let d_d = textureLoad(fluid_depth_tex, clamp(px + vec2<i32>(0, 1), vec2<i32>(0), dims - vec2<i32>(1)), 0).r;

  var dx = vec3<f32>(1.0, 0.0, 0.0);
  let use_r = d_r > 0.001 && abs(d_r - lin_z) < 0.75;
  let use_l = d_l > 0.001 && abs(d_l - lin_z) < 0.75;
  if (use_r && use_l) {
    dx = view_pos_from_linear_z(in.uv + vec2<f32>(inv_dims.x, 0.0), d_r, u.inv_proj)
       - view_pos_from_linear_z(in.uv - vec2<f32>(inv_dims.x, 0.0), d_l, u.inv_proj);
  } else if (use_r) {
    dx = view_pos_from_linear_z(in.uv + vec2<f32>(inv_dims.x, 0.0), d_r, u.inv_proj) - p_c;
  } else if (use_l) {
    dx = p_c - view_pos_from_linear_z(in.uv - vec2<f32>(inv_dims.x, 0.0), d_l, u.inv_proj);
  }

  var dy = vec3<f32>(0.0, 1.0, 0.0);
  let use_u = d_u > 0.001 && abs(d_u - lin_z) < 0.75;
  let use_d = d_d > 0.001 && abs(d_d - lin_z) < 0.75;
  if (use_u && use_d) {
    dy = view_pos_from_linear_z(in.uv - vec2<f32>(0.0, inv_dims.y), d_u, u.inv_proj)
       - view_pos_from_linear_z(in.uv + vec2<f32>(0.0, inv_dims.y), d_d, u.inv_proj);
  } else if (use_u) {
    dy = view_pos_from_linear_z(in.uv - vec2<f32>(0.0, inv_dims.y), d_u, u.inv_proj) - p_c;
  } else if (use_d) {
    dy = p_c - view_pos_from_linear_z(in.uv + vec2<f32>(0.0, inv_dims.y), d_d, u.inv_proj);
  }

  var n_view = cross(dx, dy);
  let n_len = length(n_view);
  n_view = select(vec3<f32>(0.0, 0.0, 1.0), n_view / max(1e-6, n_len), n_len > 1e-6);
  if (n_view.z < 0.0) { n_view = -n_view; }

  let p_world = (u.inv_view * vec4<f32>(p_c, 1.0)).xyz;
  let n_world = normalize((u.inv_view * vec4<f32>(n_view, 0.0)).xyz);
  let v_world = normalize(u.cam_pos_mode.xyz - p_world);

  let thickness = clamp(thick_meta.r, 0.05, 6.0);
  let temp_k = thick_meta.g / w_sum;
  let metallic = clamp(thick_meta.b / w_sum, 0.0, 1.0);
  let alb_ior = textureLoad(fluid_alb_tex, px, 0) / w_sum;
  let f0_tr = textureLoad(fluid_f0_tex, px, 0) / w_sum;
  let alb_lin = alb_ior.rgb;
  let ior = clamp(alb_ior.a, 1.05, 3.0);
  let f0_rgb = f0_tr.rgb;
  let trans = clamp(f0_tr.a, 0.0, 0.95);
  let mode = u32(round(u.cam_pos_mode.w));

  let shadow = sample_shadow_pcf(shadow_tex, u.light_vp, p_world, n_world, normalize(u.light_dir_amb.xyz));

  if (mode == 1u) {
    let t_alb = thermal_colormap_lin(temp_k);
    let col = shade_studio_pbr(n_world, v_world, p_world, t_alb, vec3<f32>(0.04), 0.0, 0.14, 0.0, 293.0, shadow, u);
    return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(col)), 1.0);
  }
  if (mode == 2u) {
    // Phase / Regime view: luminous cyan-aqua = Localized SPH Liquid!
    let col = shade_studio_pbr(n_world, v_world, p_world, vec3<f32>(0.04, 0.82, 0.92), vec3<f32>(0.05), 0.05, 0.08, 0.25, 293.0, shadow, u);
    return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(col)), 1.0);
  }

  // Real Physical Liquid Shading:
  // 1. Dielectric Snell Refraction + FOREGROUND DEPTH REJECTION (Gate 4 anti-bleed!)
  let refract_strength = (1.0 - 1.0 / ior) * clamp(thickness * 0.35, 0.16, 0.95) * 0.068;
  let refr_uv = clamp(in.uv + vec2<f32>(n_view.x, -n_view.y) * refract_strength, vec2<f32>(0.001), vec2<f32>(0.999));
  let refr_px = clamp(vec2<i32>(refr_uv * vec2<f32>(dims)), vec2<i32>(0), dims - vec2<i32>(1));
  let refr_solid_z = textureLoad(solid_depth_tex, refr_px, 0);
  // Reject refracted sample if it hits a foreground solid object closer than the liquid surface!
  let valid_refr = refr_solid_z >= fluid_clip_z - 0.0005;
  let refr_bg = select(base_hdr, textureLoad(scene_color_tex, refr_px, 0).rgb, valid_refr);

  // 2. Beer-Lambert spectral transmission through liquid thickness (crystal-clear blue H2O / molten glass)
  let absorb_coeff = (vec3<f32>(1.0) - clamp(alb_lin, vec3<f32>(0.08), vec3<f32>(0.96))) * 1.15;
  let transmittance = exp(-absorb_coeff * clamp(thickness * 0.55, 0.08, 3.2));
  let refracted_col = refr_bg * transmittance;

  // 3. Pure specular GGX + Fresnel studio reflection (albedo=0 => ZERO milky diffuse clay on clear water!)
  // Clear transparent dielectrics (H2O, condensing rain) have near-zero continuum blackbody glow -> pass 293 K
  // to pure_spec_refl while opaque molten metals keep full live Planck incandescence via opaque_liquid!
  let liquid_rough = mix(0.032, 0.095, metallic);
  let pure_spec_refl = shade_studio_pbr(
    n_world, v_world, p_world, vec3<f32>(0.0), f0_rgb, metallic, liquid_rough, 0.0, 293.0, 1.0, u
  );
  // Pass real trans into opaque_liquid so Kirchhoff's Law suppresses orange blackbody bleed on transparent dielectrics!
  let opaque_liquid = shade_studio_pbr(
    n_world, v_world, p_world, alb_lin, f0_rgb, metallic, liquid_rough, trans, temp_k, shadow, u
  );
  let ndv = max(1e-4, dot(n_world, v_world));
  let F = ulg_fresnel_schlick(ndv, f0_rgb);

  // Exact Fresnel energy split:
  //   - Dielectric transparent liquids (H2O, condensing rain, aqueous solutions): 100% clear blue refracted fluid + crisp Fresnel!
  //   - Molten metals (Sn, Pb, Na, Al, Fe, Au): 100% complex-Fresnel liquid metal mirror + full Planck blackbody glow!
  let main_l = clamp(u.sky_zen_lin.w, 0.0, 1.0);
  let dielec_weight = smoothstep(0.15, 0.68, trans * (1.0 - metallic));
  let rim_blue = pow(clamp(1.0 - ndv, 0.0, 1.0), 2.2);
  var water_scatter = alb_lin * (0.08 + (1.0 - transmittance.r) * 0.22 + rim_blue * 0.14) * (0.55 + 0.45 * shadow) * mix(0.06, 1.0, main_l);
  water_scatter = water_scatter + ulg_volumetric_blackbody_scatter(
    p_world, u.sphere_pos_r.xyz, u.sphere_pos_r.w, u.sphere_thermo.x, alb_lin
  ) * 0.16;
  if (u.hot_mat_light.w > 760.0) {
    water_scatter = water_scatter + ulg_volumetric_blackbody_scatter(
      p_world, u.hot_mat_light.xyz, 1.45, u.hot_mat_light.w, alb_lin
    ) * 0.12;
  }
  let clear_fluid_hdr = refracted_col * (vec3<f32>(1.0) - F) + pure_spec_refl + water_scatter;
  let final_hdr = mix(opaque_liquid, clear_fluid_hdr, dielec_weight);

  return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(final_hdr)), 1.0);
}
`;function Ie(e,t,n){let r=1024,i=t.getContext(`webgpu`);n=te(i,e,{preferCopySrc:!1}).format||n;let a=e.createBuffer({label:`ulg-dyn-render-uniforms`,size:544,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),o=e.createBuffer({label:`ulg-dyn-blur-h`,size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),s=e.createBuffer({label:`ulg-dyn-blur-v`,size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(o,0,new Float32Array([1,0,8,.45])),e.queue.writeBuffer(s,0,new Float32Array([0,1,8,.45]));let c=new Map,l=(t,n)=>{let r=e.createBuffer({label:`ulg-dyn-vb-${t}`,size:n.vertices.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),i=e.createBuffer({label:`ulg-dyn-ib-${t}`,size:Math.ceil(n.indices.byteLength/4)*4,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(r,0,n.vertices),e.queue.writeBuffer(i,0,n.indices),c.set(t,{vb:r,ib:i,indexCount:n.indices.length})};l(ie.Box,xe()),l(ie.Cylinder,Ce(20)),l(ie.Sphere,Se(1,20,14));for(let e of U)l(ie[`Tetris_${e}`],J(e));let u=Se(1,32,24),d=e.createBuffer({label:`ulg-dyn-hisp-vb`,size:u.vertices.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),f=e.createBuffer({label:`ulg-dyn-hisp-ib`,size:Math.ceil(u.indices.byteLength/4)*4,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(d,0,u.vertices),e.queue.writeBuffer(f,0,u.indices);let p=q(),m=e.createBuffer({label:`ulg-dyn-shard-vb`,size:p.vertices.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),h=e.createBuffer({label:`ulg-dyn-shard-ib`,size:Math.ceil(p.indices.byteLength/4)*4,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(m,0,p.vertices),e.queue.writeBuffer(h,0,p.indices);let g=e.createTexture({label:`ulg-dyn-shadow-tex`,size:[r,r],format:`depth32float`,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),_=g.createView(),v=0,y=0,b=null,x=null,S=null,C=null,w=null,T=null,E=null,D=null,O=null,k=[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`}]}],A=[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:`float32x3`}]}],ee=e.createShaderModule({label:`ulg-dyn-shadow-mesh`,code:ke}),j=e.createShaderModule({label:`ulg-dyn-shadow-part`,code:X}),M=e.createShaderModule({label:`ulg-dyn-studio-env`,code:Z}),N=e.createShaderModule({label:`ulg-dyn-solid-pbr`,code:Ae}),P=e.createShaderModule({label:`ulg-dyn-shard-mesh`,code:Q}),F=e.createShaderModule({label:`ulg-dyn-part-imp`,code:je}),I=e.createShaderModule({label:`ulg-dyn-vapor`,code:Me}),ne=e.createShaderModule({label:`ulg-dyn-fluid-splat`,code:Ne}),L=e.createShaderModule({label:`ulg-dyn-fluid-blur`,code:Pe}),R=e.createShaderModule({label:`ulg-dyn-fluid-comp`,code:Fe}),z=e.createRenderPipeline({label:`ulg-dyn-pipe-sh-mesh`,layout:`auto`,vertex:{module:ee,entryPoint:`vs_shadow_mesh`,buffers:A},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth32float`,depthWriteEnabled:!0,depthCompare:`less`}}),B=e.createRenderPipeline({label:`ulg-dyn-pipe-sh-sp`,layout:`auto`,vertex:{module:ee,entryPoint:`vs_shadow_sphere`,buffers:A},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth32float`,depthWriteEnabled:!0,depthCompare:`less`}}),V=e.createRenderPipeline({label:`ulg-dyn-pipe-sh-part`,layout:`auto`,vertex:{module:j,entryPoint:`vs_shadow_part`,buffers:A},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth32float`,depthWriteEnabled:!0,depthCompare:`less`}}),re=e.createRenderPipeline({label:`ulg-dyn-pipe-bg`,layout:`auto`,vertex:{module:M,entryPoint:`vs_bg`},fragment:{module:M,entryPoint:`fs_bg`,targets:[{format:`rgba16float`}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`always`}}),H=e.createRenderPipeline({label:`ulg-dyn-pipe-floor`,layout:`auto`,vertex:{module:M,entryPoint:`vs_floor`},fragment:{module:M,entryPoint:`fs_floor`,targets:[{format:`rgba16float`}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),ae=e.createRenderPipeline({label:`ulg-dyn-pipe-rigid`,layout:`auto`,vertex:{module:N,entryPoint:`vs_rigid_mesh`,buffers:k},fragment:{module:N,entryPoint:`fs_rigid_mesh`,targets:[{format:`rgba16float`}]},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),W=e.createRenderPipeline({label:`ulg-dyn-pipe-wreck`,layout:`auto`,vertex:{module:N,entryPoint:`vs_wrecking_sphere`,buffers:k},fragment:{module:N,entryPoint:`fs_wrecking_sphere`,targets:[{format:`rgba16float`}]},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),oe=e.createRenderPipeline({label:`ulg-dyn-pipe-shard-mesh`,layout:`auto`,vertex:{module:P,entryPoint:`vs_shard_mesh`,buffers:k},fragment:{module:P,entryPoint:`fs_shard_mesh`,targets:[{format:`rgba16float`}]},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),se=e.createRenderPipeline({label:`ulg-dyn-pipe-part-imp`,layout:`auto`,vertex:{module:F,entryPoint:`vs_part_impostor`},fragment:{module:F,entryPoint:`fs_part_impostor`,targets:[{format:`rgba16float`}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),ce=e.createRenderPipeline({label:`ulg-dyn-pipe-vapor`,layout:`auto`,vertex:{module:I,entryPoint:`vs_vapor`},fragment:{module:I,entryPoint:`fs_vapor`,targets:[{format:`rgba16float`,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less`}}),le=e.createRenderPipeline({label:`ulg-dyn-pipe-fl-depth`,layout:`auto`,vertex:{module:ne,entryPoint:`vs_fluid_splat`},fragment:{module:ne,entryPoint:`fs_fluid_depth`,targets:[{format:`rg32float`}]},primitive:{topology:`triangle-list`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),ue={color:{srcFactor:`one`,dstFactor:`one`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one`,operation:`add`}},G=e.createRenderPipeline({label:`ulg-dyn-pipe-fl-thick`,layout:`auto`,vertex:{module:ne,entryPoint:`vs_fluid_splat`},fragment:{module:ne,entryPoint:`fs_fluid_thick`,targets:[{format:`rgba16float`,blend:ue},{format:`rgba16float`,blend:ue},{format:`rgba16float`,blend:ue}]},primitive:{topology:`triangle-list`}}),de=e.createRenderPipeline({label:`ulg-dyn-pipe-fl-blur`,layout:`auto`,vertex:{module:L,entryPoint:`vs_full`},fragment:{module:L,entryPoint:`fs_bilateral`,targets:[{format:`rg32float`}]},primitive:{topology:`triangle-list`}}),fe=e.createRenderPipeline({label:`ulg-dyn-pipe-fl-comp`,layout:`auto`,vertex:{module:R,entryPoint:`vs_comp`},fragment:{module:R,entryPoint:`fs_comp`,targets:[{format:n}]},primitive:{topology:`triangle-list`}}),pe=e.createBindGroup({layout:re.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}}]}),me=e.createBindGroup({layout:H.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:_}]}),he=e.createBindGroup({layout:B.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}}]}),ge=e.createBindGroup({layout:W.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:4,resource:_}]}),K=null,_e=[],ve=null,ye=null,be=null,Y=null,Ie=null,Le=null,Re=null,ze=null,Be=null,Ve=null;function He(t,n){if(t===v&&n===y&&b)return;v=Math.max(1,Math.trunc(t)),y=Math.max(1,Math.trunc(n));for(let e of[b,x,S,C,w,T,E,D,O])try{e?.destroy()}catch{}let r=t=>e.createTexture({label:t,size:[v,y],format:`rgba16float`,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),i=t=>e.createTexture({label:t,size:[v,y],format:`rg32float`,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),c=t=>e.createTexture({label:t,size:[v,y],format:`depth24plus`,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING});b=r(`ulg-dyn-scene-col`),x=c(`ulg-dyn-scene-depth`),S=i(`ulg-dyn-fl-depth`),C=c(`ulg-dyn-fl-hwdepth`),w=i(`ulg-dyn-fl-blur-tmp`),T=i(`ulg-dyn-fl-depth-smooth`),E=r(`ulg-dyn-fl-thick`),D=r(`ulg-dyn-fl-alb`),O=r(`ulg-dyn-fl-f0`),Re=e.createBindGroup({layout:de.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:o}},{binding:1,resource:S.createView()}]}),ze=e.createBindGroup({layout:de.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:o}},{binding:1,resource:T.createView()}]}),Be=e.createBindGroup({layout:de.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:s}},{binding:1,resource:w.createView()}]}),Ve=e.createBindGroup({layout:fe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:b.createView()},{binding:2,resource:x.createView()},{binding:3,resource:T.createView()},{binding:4,resource:E.createView()},{binding:5,resource:D.createView()},{binding:6,resource:O.createView()},{binding:7,resource:_}]}),K&&Ue()}function Ue(){if(!K||!x)return;let t=K.getResidentMaterialLutBuffer(),n=K.getResidentLocalParticlesBuffer(),r=K.getResidentWorldParticlesBuffer(),i=K.getResidentSphStateBuffer();Ie=e.createBindGroup({layout:le.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:r}},{binding:4,resource:x.createView()},{binding:6,resource:{buffer:i}}]}),Le=e.createBindGroup({layout:G.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:r}},{binding:4,resource:x.createView()},{binding:5,resource:S.createView()},{binding:6,resource:{buffer:i}}]})}function We(n,r=[]){for(let e of _e)try{e.idxBuf.destroy()}catch{}if(_e=[],K=n,!n)return;let i=n.getResidentBodiesBuffer(),o=n.getResidentMaterialLutBuffer(),s=n.getResidentLocalParticlesBuffer(),c=n.getResidentWorldParticlesBuffer(),l=new Map;for(let e=0;e<r.length;e+=1){let t=Number.isFinite(Number(r[e].shapeId))?Number(r[e].shapeId):ie[r[e].shape]??0;l.has(t)||l.set(t,[]),l.get(t).push(e)}for(let[t,n]of l.entries()){let r=new Uint32Array(n),s=e.createBuffer({label:`ulg-dyn-shape-idx-${t}`,size:Math.max(4,r.byteLength),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(s,0,r);let c=e.createBindGroup({layout:z.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:i}},{binding:2,resource:{buffer:s}}]}),l=e.createBindGroup({layout:ae.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:o}},{binding:2,resource:{buffer:i}},{binding:3,resource:{buffer:s}},{binding:4,resource:_}]});_e.push({shapeId:t,idxBuf:s,count:n.length,bgShadow:c,bgRigid:l})}ve=e.createBindGroup({layout:V.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:c}}]}),ye=e.createBindGroup({layout:oe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:o}},{binding:2,resource:{buffer:s}},{binding:3,resource:{buffer:c}},{binding:4,resource:_}]}),be=e.createBindGroup({layout:se.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:o}},{binding:2,resource:{buffer:s}},{binding:3,resource:{buffer:c}},{binding:4,resource:_}]}),Y=e.createBindGroup({layout:ce.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:c}},{binding:2,resource:{buffer:s}},{binding:3,resource:{buffer:o}}]}),He(t.width,t.height),Ue()}function $({cameraPos:n=[12,9,14],cameraTarget:r=[0,2.5,0],renderMode:o=0,isLightTheme:s=!1,mainLight:l=!0,particleScale:g=1,timeSec:k=0}={}){if(!K)return;He(t.width,t.height);let A=Math.max(.2,t.width/Math.max(1,t.height)),ee=Ee(n,r,[0,1,0]),j=we(44*Math.PI/180,A,.15,480),te=De(j,ee),M=Oe(j),N=Oe(ee),P=K.getStateParams(),F=.5*(P.boxMin[0]+P.boxMax[0]),I=.5*(P.boxMin[1]+P.boxMax[1]),ne=.5*(P.boxMin[2]+P.boxMax[2]),L=[.46,.8,.38],R=Math.hypot(...L),U=L.map(e=>e/R),ue=Math.max(11,Math.max(P.boxMax[0]-P.boxMin[0],P.boxMax[2]-P.boxMin[2])*.95),xe=Math.max(26,ue*2.35),Se=Ee([F+U[0]*xe,I+U[1]*xe,ne+U[2]*xe],[F,Math.max(1.5,P.boxMin[1]+2),ne],[0,1,0]),Ce=De(Te(-ue,ue,-ue,ue,2,Math.max(62,xe*2.5)),Se),q=l?s?[.68,.74,.8]:[.028,.052,.095]:[.004,.006,.012],J=l?s?[.88,.86,.8]:[.082,.125,.19]:[.008,.012,.02],ke=l?s?[.58,.55,.5]:[.032,.042,.056]:[.003,.004,.007],X=new Float32Array(136);X.set(te,0),X.set(ee,16),X.set(j,32),X.set(M,48),X.set(N,64),X.set(Ce,80),X.set([n[0],n[1],n[2],o],96),X.set([U[0],U[1],U[2],+!!s],100),X.set([P.spherePos[0],P.spherePos[1],P.spherePos[2],P.sphereRadius],104),X.set([P.sphereTempK,P.floorTempK,k,g],108),X.set([P.boxMin[0],P.boxMin[1],P.boxMin[2],v],112),X.set([P.boxMax[0],P.boxMax[1],P.boxMax[2],y],116),X.set([q[0],q[1],q[2],+!!l],120),X.set([J[0],J[1],J[2],1],124),X.set([ke[0],ke[1],ke[2],1],128);let Z=Array.isArray(P.hotLightPos)?P.hotLightPos:[0,0,0],Ae=Number(P.hotLightTempK)||0;X.set([Z[0],Z[1],Z[2],Ae],132),e.queue.writeBuffer(a,0,X);let Q=e.createCommandEncoder({label:`ulg-dyn-render`});{let e=Q.beginRenderPass({label:`ulg-dyn-shadow-pass`,colorAttachments:[],depthStencilAttachment:{view:_,depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});if(o!==3){e.setPipeline(z);for(let t of _e){let n=c.get(t.shapeId);!n||t.count<=0||(e.setBindGroup(0,t.bgShadow),e.setVertexBuffer(0,n.vb),e.setIndexBuffer(n.ib,`uint16`),e.drawIndexed(n.indexCount,t.count))}}if(P.sphereRadius>0&&(e.setPipeline(B),e.setBindGroup(0,he),e.setVertexBuffer(0,d),e.setIndexBuffer(f,`uint16`),e.drawIndexed(u.indices.length,1)),K.particleCount>0&&ve){let t=c.get(ie.Sphere);e.setPipeline(V),e.setBindGroup(0,ve),e.setVertexBuffer(0,t.vb),e.setIndexBuffer(t.ib,`uint16`),e.drawIndexed(t.indexCount,K.particleCount)}e.end()}{let e=Q.beginRenderPass({label:`ulg-dyn-scene-pass`,colorAttachments:[{view:b.createView(),clearValue:{r:.02,g:.03,b:.05,a:1},loadOp:`clear`,storeOp:`store`}],depthStencilAttachment:{view:x.createView(),depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});if(e.setPipeline(re),e.setBindGroup(0,pe),e.draw(3),e.setPipeline(H),e.setBindGroup(0,me),e.draw(6),o!==3){e.setPipeline(ae);for(let t of _e){let n=c.get(t.shapeId);!n||t.count<=0||(e.setBindGroup(0,t.bgRigid),e.setVertexBuffer(0,n.vb),e.setIndexBuffer(n.ib,`uint16`),e.drawIndexed(n.indexCount,t.count))}}P.sphereRadius>0&&(e.setPipeline(W),e.setBindGroup(0,ge),e.setVertexBuffer(0,d),e.setIndexBuffer(f,`uint16`),e.drawIndexed(u.indices.length,1)),o!==3&&K.particleCount>0&&ye&&(e.setPipeline(oe),e.setBindGroup(0,ye),e.setVertexBuffer(0,m),e.setIndexBuffer(h,`uint16`),e.drawIndexed(p.indices.length,K.particleCount)),o===3&&K.particleCount>0&&be&&(e.setPipeline(se),e.setBindGroup(0,be),e.draw(6,K.particleCount)),K.particleCount>0&&Y&&(e.setPipeline(ce),e.setBindGroup(0,Y),e.draw(6,K.particleCount)),e.end()}let je=o!==3&&K.particleCount>0&&Ie&&Le;{let e=Q.beginRenderPass({label:`ulg-dyn-fluid-depth`,colorAttachments:[{view:S.createView(),clearValue:{r:0,g:1,b:0,a:0},loadOp:`clear`,storeOp:`store`}],depthStencilAttachment:{view:C.createView(),depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});je&&(e.setPipeline(le),e.setBindGroup(0,Ie),e.draw(6,K.particleCount)),e.end();let t=Q.beginRenderPass({label:`ulg-dyn-fluid-thick`,colorAttachments:[{view:E.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:`clear`,storeOp:`store`},{view:D.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:`clear`,storeOp:`store`},{view:O.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:`clear`,storeOp:`store`}]});je&&(t.setPipeline(G),t.setBindGroup(0,Le),t.draw(6,K.particleCount)),t.end();for(let e=0;e<2;e+=1){let t=Q.beginRenderPass({label:`ulg-dyn-blur-h-${e}`,colorAttachments:[{view:w.createView(),clearValue:{r:0,g:1,b:0,a:0},loadOp:`clear`,storeOp:`store`}]});t.setPipeline(de),t.setBindGroup(0,e===0?Re:ze),t.draw(3),t.end();let n=Q.beginRenderPass({label:`ulg-dyn-blur-v-${e}`,colorAttachments:[{view:T.createView(),clearValue:{r:0,g:1,b:0,a:0},loadOp:`clear`,storeOp:`store`}]});n.setPipeline(de),n.setBindGroup(0,Be),n.draw(3),n.end()}}{let e=Q.beginRenderPass({label:`ulg-dyn-composite`,colorAttachments:[{view:i.getCurrentTexture().createView(),clearValue:{r:.02,g:.03,b:.05,a:1},loadOp:`clear`,storeOp:`store`}]});e.setPipeline(fe),e.setBindGroup(0,Ve),e.draw(3),e.end()}e.queue.submit([Q.finish()])}function Ge(){for(let e of _e)try{e.idxBuf.destroy()}catch{}_e=[];for(let e of c.values())try{e.vb.destroy(),e.ib.destroy()}catch{}for(let e of[a,o,s,d,f,m,h])try{e.destroy()}catch{}for(let e of[g,b,x,S,C,w,T,E,D,O])try{e?.destroy()}catch{}}return Object.freeze({bindSession:We,render:$,dispose:Ge})}var Le=20284884,Re=new Set([`Mix`,`Box`,`Cylinder`,`Sphere`,`Tetris`]),ze=new Set([`preset-mix`,`selected-only`]),Be=Object.freeze([`preset`,`count`,`res`,`shape`,`matMode`,`mat`,`view`,`light`,`bath`,`bathDepth`,`bathThermo`,`bathChem`,`floorT`,`ceilT`,`sphereT`,`sphereR`,`osc`,`grav`,`therm`,`frac`,`rxn`,`paused`,`seed`]);function Ve(e,t,n,r){if(e==null||e===``)return r;let i=Number(e);return Number.isFinite(i)?Math.max(t,Math.min(n,i)):r}function He(e,t,n,r){let i=Ve(e,t,n,r);return Math.trunc(Math.round(i))}function Ue(e,t){if(e==null||e===``)return t;let n=String(e).trim().toLowerCase();return n===`1`||n===`true`||n===`yes`||n===`on`?!0:n===`0`||n===`false`||n===`no`||n===`off`?!1:t}function We(e,t,n=.001){return Math.abs(Number(e)-Number(t))<=n}function $(e,t=2){let n=Number(e);return Number.isFinite(n)?Number(n.toFixed(t)).toString():`0`}function Ge(e,{maxBodyCount:t=3200,isMobile:n=!1}={}){return{presetId:e.id,objectCount:Math.min(t,e.objectCount),resolution:n?1:e.resolution,spawnShape:e.shape,selectedMaterial:e.materials?.[0]||`H2O`,spawnMaterialMode:`preset-mix`,renderMode:0,mainLight:!0,waterBath:!!e.initialFluidPool,waterBathLayers:n?Math.min(8,e.poolLayers||8):e.poolLayers||8,waterBathThermal:!!e.waterBathThermal,waterBathChemical:!!e.waterBathChemical,floorTempK:e.floorTempK,ceilingTempK:Number.isFinite(Number(e.ceilingTempK))?Number(e.ceilingTempK):180,sphereTempK:e.sphereTempK,sphereRadius:e.sphereRadius,oscillate:!!e.oscillate,gravityY:e.gravityY,thermalGain:e.thermalGain,fractureGain:e.fractureGain,reactionGain:Number(e.reactionGain)||0,paused:!1,seed:Le}}function Ke(e,t,{maxBodyCount:n=3200,resolveMaterialKey:r=null}={}){let i=e instanceof URLSearchParams?e:new URLSearchParams(typeof e==`string`?e:``),a={...t};if(i.has(`count`)&&(a.objectCount=He(i.get(`count`),8,n,a.objectCount)),i.has(`res`)&&(a.resolution=He(i.get(`res`),1,3,a.resolution)),i.has(`shape`)){let e=String(i.get(`shape`)||``).trim();Re.has(e)&&(a.spawnShape=e)}if(i.has(`matMode`)){let e=String(i.get(`matMode`)||``).trim();ze.has(e)&&(a.spawnMaterialMode=e)}if(i.has(`mat`)){let e=String(i.get(`mat`)||``).trim();e&&(a.selectedMaterial=typeof r==`function`?r(e)||a.selectedMaterial:e)}if(i.has(`view`)&&(a.renderMode=He(i.get(`view`),0,3,a.renderMode)),i.has(`light`)&&(a.mainLight=Ue(i.get(`light`),a.mainLight)),i.has(`bath`)&&(a.waterBath=Ue(i.get(`bath`),a.waterBath)),i.has(`bathDepth`)&&(a.waterBathLayers=He(i.get(`bathDepth`),3,24,a.waterBathLayers)),i.has(`bathThermo`)&&(a.waterBathThermal=Ue(i.get(`bathThermo`),a.waterBathThermal)),i.has(`bathChem`)&&(a.waterBathChemical=Ue(i.get(`bathChem`),a.waterBathChemical)),!i.has(`bath`)&&(a.waterBathThermal||a.waterBathChemical)&&(a.waterBath=!0),i.has(`floorT`)&&(a.floorTempK=Ve(i.get(`floorT`),100,2200,a.floorTempK)),i.has(`ceilT`)&&(a.ceilingTempK=Ve(i.get(`ceilT`),80,1200,a.ceilingTempK)),i.has(`sphereT`)&&(a.sphereTempK=Ve(i.get(`sphereT`),80,2400,a.sphereTempK)),i.has(`sphereR`)&&(a.sphereRadius=Ve(i.get(`sphereR`),0,4.5,a.sphereRadius)),i.has(`osc`)&&(a.oscillate=Ue(i.get(`osc`),a.oscillate)),i.has(`grav`)&&(a.gravityY=Ve(i.get(`grav`),-24,6,a.gravityY)),i.has(`therm`)&&(a.thermalGain=Ve(i.get(`therm`),1,120,a.thermalGain)),i.has(`frac`)&&(a.fractureGain=Ve(i.get(`frac`),0,4,a.fractureGain)),i.has(`rxn`)&&(a.reactionGain=Ve(i.get(`rxn`),0,3,a.reactionGain)),i.has(`paused`)&&(a.paused=Ue(i.get(`paused`),a.paused)),i.has(`seed`)){let e=Number(i.get(`seed`));Number.isFinite(e)&&e>=0&&(a.seed=Math.trunc(e)>>>0)}return a}function qe(e,t,n=``){let r=new URLSearchParams(typeof n==`string`?n:``);for(let e of Be)r.delete(e);r.set(`preset`,String(e.presetId||t.presetId||`toychest-mix`)),Math.trunc(e.objectCount)!==Math.trunc(t.objectCount)&&r.set(`count`,String(Math.trunc(e.objectCount))),Math.trunc(e.resolution)!==Math.trunc(t.resolution)&&r.set(`res`,String(Math.trunc(e.resolution))),e.spawnShape!==t.spawnShape&&r.set(`shape`,String(e.spawnShape)),e.spawnMaterialMode!==t.spawnMaterialMode&&r.set(`matMode`,String(e.spawnMaterialMode)),String(e.selectedMaterial||``).toLowerCase()!==String(t.selectedMaterial||``).toLowerCase()&&r.set(`mat`,String(e.selectedMaterial)),Math.trunc(e.renderMode)!==Math.trunc(t.renderMode)&&r.set(`view`,String(Math.trunc(e.renderMode))),!!e.mainLight!=!!t.mainLight&&r.set(`light`,e.mainLight?`1`:`0`),!!e.waterBath!=!!t.waterBath&&r.set(`bath`,e.waterBath?`1`:`0`),e.waterBath&&Math.trunc(e.waterBathLayers)!==Math.trunc(t.waterBathLayers)&&r.set(`bathDepth`,String(Math.trunc(e.waterBathLayers))),!!e.waterBathThermal!=!!t.waterBathThermal&&r.set(`bathThermo`,e.waterBathThermal?`1`:`0`),!!e.waterBathChemical!=!!t.waterBathChemical&&r.set(`bathChem`,e.waterBathChemical?`1`:`0`),We(e.floorTempK,t.floorTempK,.5)||r.set(`floorT`,$(e.floorTempK,0)),We(e.ceilingTempK,t.ceilingTempK,.5)||r.set(`ceilT`,$(e.ceilingTempK,0)),We(e.sphereTempK,t.sphereTempK,.5)||r.set(`sphereT`,$(e.sphereTempK,0)),We(e.sphereRadius,t.sphereRadius,.02)||r.set(`sphereR`,$(e.sphereRadius,2)),!!e.oscillate!=!!t.oscillate&&r.set(`osc`,e.oscillate?`1`:`0`),We(e.gravityY,t.gravityY,.05)||r.set(`grav`,$(e.gravityY,2)),We(e.thermalGain,t.thermalGain,.2)||r.set(`therm`,$(e.thermalGain,1)),We(e.fractureGain,t.fractureGain,.02)||r.set(`frac`,$(e.fractureGain,2)),We(e.reactionGain,t.reactionGain,.02)||r.set(`rxn`,$(e.reactionGain,2)),e.paused&&r.set(`paused`,`1`),e.seed>>>0!=t.seed>>>0&&r.set(`seed`,String(e.seed>>>0));let i=r.toString();return i?`?${i}`:``}var Je=Object.freeze([{id:`toychest-mix`,name:`Toychest Mix (Multi-Material)`,tag:`WATER + RXN`,summary:`512 Gate 1-2 buoyant floaters (Li, K, Ice, Na) & dense metals (Ca, Fe, Au, Cu, Al, SiO₂, Sn, NaCl) immersed in a 24-layer thermodynamic & reactive H₂O bath stirred by a 960 K glowing sphere — steam expands into billowing clouds, condenses on the cold 180 K ceiling & rains back down!`,materials:[`Li`,`H2O`,`K`,`Na`,`Ca`,`Fe`,`Au`,`Cu`,`Al`,`SiO2`,`Sn`,`NaCl`],shape:`Mix`,objectCount:512,resolution:2,initTempK:262,floorTempK:293,ceilingTempK:180,ambientTempK:293,sphereTempK:960,sphereRadius:2.1,oscillate:!0,ampX:3.4,ampY:1.4,ampZ:3.4,gravityY:-9.81,boxHalfX:6.2,boxHeight:15,boxHalfZ:6.2,thermalGain:60,fractureGain:.5,reactionGain:1,initialFluidPool:!0,poolLayers:24,poolMaterial:`H2O`,poolTempK:295,waterBathThermal:!0,waterBathChemical:!0},{id:`alkali-water-rxn`,name:`Alkali + Water Reaction (Na/Cs + H₂O)`,tag:`RXN + SPH`,summary:`Gate 2 chemistry live on GPU: Sodium (Na) & Cesium (Cs) ignite on contact with the H₂O SPH pool (2 M + 2 H₂O → 2 MOH + H₂), releasing exothermic heat, rising H₂ gas plumes & molten hydroxide while Fe & Au stay inert!`,materials:[`Na`,`Cs`,`Fe`,`Au`],shape:`Box`,objectCount:44,resolution:2,initTempK:295,floorTempK:295,ambientTempK:295,sphereTempK:295,sphereRadius:1.5,oscillate:!0,ampX:3,ampY:.6,ampZ:2.2,gravityY:-9.81,boxHalfX:5.4,boxHeight:14,boxHalfZ:5.4,thermalGain:16,fractureGain:.35,reactionGain:1.5,initialFluidPool:!0,waterBathThermal:!0,waterBathChemical:!0,poolMaterial:`H2O`,poolTempK:296},{id:`thermite-ignition`,name:`Thermite Ignition (Al + Fe₂O₃)`,tag:`THERMITE`,summary:`Aluminum (Al) & Hematite (Fe₂O₃) sit safely inert below 860 K until the 1,950 K actuator sphere sweeps through — triggering 2 Al + Fe₂O₃ → Al₂O₃ + 2 Fe and pouring blazing molten Iron SPH!`,materials:[`Al`,`Fe2O3`,`Al`,`Fe2O3`,`W`],shape:`Box`,objectCount:84,resolution:2,initTempK:420,floorTempK:480,ambientTempK:360,sphereTempK:1950,sphereRadius:2.2,oscillate:!0,ampX:2.8,ampY:.7,ampZ:2.8,gravityY:-9.81,boxHalfX:5,boxHeight:14,boxHalfZ:5,thermalGain:48,fractureGain:.25,reactionGain:2.2,initialFluidPool:!1},{id:`mega-toychest-1k`,name:`Mega Swarm (1,200 Bodies)`,tag:`10× SCALE`,summary:`High-density 10× GPU scaling showcase: 1,200 multi-material Gate 1–2 rigid shapes (incl. buoyant Li, K, Ice, Na & reactive Ca — crank slider up to 3,200!) densely packed inside the fixed laboratory container with exact Blelloch-scan CSR & instanced PBR.`,materials:[`Li`,`H2O`,`K`,`Na`,`Ca`,`Fe`,`Au`,`Cu`,`Al`,`SiO2`,`Sn`,`NaCl`],shape:`Mix`,objectCount:1200,resolution:1,initTempK:262,floorTempK:293,ambientTempK:293,sphereTempK:340,sphereRadius:2.1,oscillate:!0,ampX:3.4,ampY:1.4,ampZ:3.4,gravityY:-9.81,boxHalfX:6.2,boxHeight:15,boxHalfZ:6.2,thermalGain:10,fractureGain:.2,reactionGain:0,initialFluidPool:!1,waterBathThermal:!1,waterBathChemical:!1},{id:`thermal-forge`,name:`Thermal Forge Melt → Localized SPH`,tag:`MELT → SPH`,summary:`A 1,450 K forge floor & 1,650 K glowing tungsten sphere melt H₂O Ice (273 K), Na (371 K), Sn (505 K) & Pb (601 K) into live localized SPH pools while Fe, Au & SiO₂ stay solid!`,materials:[`H2O`,`Na`,`Sn`,`Pb`,`Al`,`Au`,`Fe`,`SiO2`],shape:`Mix`,objectCount:84,resolution:2,initTempK:262,floorTempK:1450,ambientTempK:420,sphereTempK:1650,sphereRadius:2,oscillate:!0,ampX:3.2,ampY:1,ampZ:3.2,gravityY:-9.81,boxHalfX:5.8,boxHeight:14,boxHalfZ:5.8,thermalGain:38,fractureGain:.7,initialFluidPool:!1},{id:`brittle-impact`,name:`Brittle vs Ductile Impact Lab`,tag:`PUGH K/G`,summary:`High-energy drop & fast Tungsten sphere: low-Pugh-ratio brittle SiO₂ Glass, Halite NaCl & H₂O Ice shatter into granular shards while ductile Gold, Copper, Iron & Tungsten rebound!`,materials:[`SiO2`,`NaCl`,`H2O`,`Au`,`Cu`,`Fe`,`W`],shape:`Mix`,objectCount:80,resolution:2,initTempK:258,floorTempK:258,ambientTempK:258,sphereTempK:293,sphereRadius:2.35,oscillate:!0,ampX:4.4,ampY:2.4,ampZ:4.4,gravityY:-14.5,boxHalfX:6.4,boxHeight:18,boxHalfZ:6.4,thermalGain:8,fractureGain:2.2,initialFluidPool:!1},{id:`buoyancy-tank`,name:`Localized SPH Buoyancy Tank`,tag:`ARCHIMEDES`,summary:`Real localized H₂O SPH liquid pool (1,000 kg/m³) with exact Akinci buoyancy & displacement: Lithium (534), Potassium (862), Ice (917) & Sodium (968) bob and float while Calcium (1,550), Al (2,700), Fe (7,874) & Au (19,300) plunge and displace water!`,materials:[`Li`,`H2O`,`K`,`Na`,`Ca`,`Al`,`Cu`,`Fe`,`Au`],shape:`Box`,objectCount:36,resolution:2,initTempK:262,floorTempK:293,ambientTempK:293,sphereTempK:293,sphereRadius:1.5,oscillate:!0,ampX:3.2,ampY:.7,ampZ:2.4,gravityY:-9.81,boxHalfX:5.2,boxHeight:14,boxHalfZ:5.2,thermalGain:6,fractureGain:.5,initialFluidPool:!0,waterBathThermal:!1,waterBathChemical:!1,poolMaterial:`H2O`,poolTempK:295},{id:`cryo-quench`,name:`Cryo-Quench & Solidification`,tag:`FREEZE`,summary:`Hot molten Tin (680 K) & liquid Water (315 K) pour onto a 140 K cryogenic floor plate and LN₂ sphere, freezing via real Gate 1-2 latent heat extraction into solid grains!`,materials:[`H2O`,`Sn`,`Fe`,`SiO2`],shape:`Mix`,objectCount:30,resolution:2,initTempK:265,floorTempK:140,ambientTempK:175,sphereTempK:120,sphereRadius:1.85,oscillate:!0,ampX:2.6,ampY:.8,ampZ:2.6,gravityY:-9.81,boxHalfX:5.4,boxHeight:14,boxHalfZ:5.4,thermalGain:32,fractureGain:.6,initialFluidPool:!0,waterBathThermal:!0,waterBathChemical:!1,poolMaterial:`H2O`,poolTempK:305,secondPoolMaterial:`Sn`,secondPoolTempK:640}]);function Ye(e=Le){let t=e>>>0||1;return()=>(t=Math.imul(1664525,t)+1013904223>>>0,t/4294967296)}function Xe(e){let t=e(),n=e()*Math.PI*2,r=e()*Math.PI*2,i=Math.sqrt(Math.max(0,1-t)),a=Math.sqrt(Math.max(0,t));return[i*Math.sin(n),i*Math.cos(n),a*Math.sin(r),a*Math.cos(r)]}async function Ze(){let i=c({labId:`dynamics`}),a=document.getElementById(`dyn-canvas`),o=document.getElementById(`dyn-error`),l=document.getElementById(`dyn-preset-list`),u=document.getElementById(`dyn-mat-grid`),d=document.getElementById(`dyn-mat-inspect`),f=new URLSearchParams(window.location.search),p=f.get(`preset`)||`toychest-mix`,m=e=>Je.find(t=>t.id===e)||Je[0],h=r(),g=await t({overrides:h}),_=n(g.tier)||{},v=Math.min(2,Number(_.maxDpr||_.pixelRatioCap||window.devicePixelRatio||1.5));e({kind:`count`,name:`ulg-dynamics-toychest`,baseCount:g.tier===`mobile`?48:112,minCount:24,maxCount:3600,multiple:16,strideBytes:256,buffersCount:4,memoryFraction:.35},{capabilities:g,overrides:h});let y=g.tier===`mobile`?1200:3200,b=null,x=`bgra8unorm`;try{let e=await j({label:`ulg-dynamics-toychest`});b=e.device,x=e.format||navigator.gpu.getPreferredCanvasFormat()}catch(e){return o&&(o.hidden=!1,o.textContent=e?.message||`WebGPU is not available in this browser.`),null}let S=[];b.addEventListener(`uncapturederror`,e=>{S.push(String(e.error?.message||e)),console.error(`[ulg-dynamics] WebGPU error:`,e.error)});let C=M();ye(C);let w=new Map,T=0,E=new s({artifactCache:{async put(e){T+=1;let t=`ulg-dynamics://closure/${e.closureId||`item`}#${T}`;return w.set(t,e),{uri:t,hash:e.inputHash||String(T)}},async get(e){return w.get(e?.uri)||null}}}),D=[],O=Promise.resolve(),k=Ie(b,a,x),A={yaw:.62,pitch:.36,dist:24.5,target:[0,4.6,0]},te=()=>[A.target[0]+A.dist*Math.cos(A.pitch)*Math.sin(A.yaw),A.target[1]+A.dist*Math.sin(A.pitch),A.target[2]+A.dist*Math.cos(A.pitch)*Math.cos(A.yaw)],N=m(p),P=g.tier===`mobile`,F=e=>Ge(e,{maxBodyCount:y,isMobile:P}),I=Ke(f,F(N),{maxBodyCount:y,resolveMaterialKey:e=>R(e).key}),L={presetId:N.id,objectCount:I.objectCount,resolution:I.resolution,spawnShape:I.spawnShape,selectedMaterial:I.selectedMaterial,spawnMaterialMode:I.spawnMaterialMode,particleRadius:.175,gravityY:I.gravityY,floorTempK:I.floorTempK,ceilingTempK:I.ceilingTempK,ambientTempK:N.ambientTempK,sphereTempK:I.sphereTempK,sphereRadius:I.sphereRadius,oscillate:I.oscillate,ampX:N.ampX,ampY:N.ampY,ampZ:N.ampZ,thermalGain:I.thermalGain,fractureGain:I.fractureGain,reactionGain:I.reactionGain,waterBath:I.waterBath,waterBathLayers:I.waterBathLayers,waterBathThermal:I.waterBathThermal,waterBathChemical:I.waterBathChemical,boxHalfX:N.boxHalfX,boxHeight:N.boxHeight,boxHalfZ:N.boxHalfZ,renderMode:I.renderMode,mainLight:I.mainLight,paused:I.paused,seed:I.seed??20284884};function z(){if(typeof window>`u`||!window.history?.replaceState)return``;try{let e=qe(L,F(m(L.presetId)),window.location.search),t=`${window.location.pathname}${e}${window.location.hash||``}`;return t!==`${window.location.pathname}${window.location.search}${window.location.hash||``}`&&window.history.replaceState(null,``,t),e}catch{return window.location.search||``}}let B=null,V=[],H={halfX:L.boxHalfX,height:L.boxHeight,halfZ:L.boxHalfZ},ae=[],W=0,oe=!1,ce=`orbit`,le=0,ue=0,G=[0,2.4,0],de=60,fe=0,pe=performance.now(),me=performance.now(),he=0,ge=!1,K=()=>document.documentElement.getAttribute(`data-ulg-theme-mode`)===`light`;function _e(){return{halfX:L.boxHalfX,height:L.boxHeight,halfZ:L.boxHalfZ}}function xe(){let e=m(L.presetId),t=Ye(L.seed),{materialTable:n,reactionTable:r}=re([...new Set([...ne.map(e=>e.key),...e.materials,...L.waterBath?[`H2O`]:[],...e.poolMaterial?[e.poolMaterial]:[],...e.secondPoolMaterial?[e.secondPoolMaterial]:[],L.selectedMaterial])]);ae=r.reactions;let i=L.spawnMaterialMode===`selected-only`?[L.selectedMaterial]:e.materials,a=L.resolution,o=_e();H=o;let s=[],c=[],l=L.waterBath?.65:1,u=L.spawnShape===`Mix`||L.spawnShape===`Tetris`?2.15:1.32,d=Math.max(.09,Math.min(.24,L.particleRadius*(2/Math.max(1,a)))),f=Math.max(2*d*a*u,.36),p=.45,h=Math.max(2,2*(o.halfX-p)),_=Math.max(2,2*(o.halfZ-p)),v=Math.max(2,o.height-l-p),y=Math.cbrt(h*_*v*.78/Math.max(1,L.objectCount));if(f>y){let e=y/f;d=Math.max(.036,d*e),f=Math.max(2*d*a*u,y*.96)}let b=f,x=Math.max(.25,Math.min(.75,b*.55)),S=Math.max(2,2*(o.halfX-x)),C=Math.max(2,2*(o.halfZ-x)),w=Math.max(2,o.height-l-x),T=Math.max(2,Math.floor(S/b)),E=Math.max(2,Math.floor(C/b)),D=T*E,O=S/T,k=C/E,A=Math.max(1,Math.ceil(L.objectCount/D)),ee=Math.min(b*1.12,w/A),j=new Map,te=(e,t)=>{let n=`${e}|${t}|${a}|${d}`;if(j.has(n))return j.get(n);let r=se({shape:e,resolution:a,particleRadius:d,material:R(t)});return j.set(n,r),r},M=Math.max(1.5,b*1.2),N=new Map,P=(e,t,n)=>`${e},${t},${n}`,F=[0,Math.max(L.sphereRadius+.35,2.2),0];for(let n=0;n<L.objectCount;n+=1){let r=L.spawnShape;if(r===`Mix`){let e=t();r=e<.3?`Box`:e<.56?`Cylinder`:e<.78?`Sphere`:`Tetris_${U[Math.floor(t()*U.length)]}`}else r===`Tetris`&&(r=`Tetris_${U[Math.floor(t()*U.length)]}`);let a=i[n%i.length],c=te(r,a),u=Math.floor(n/D),d=n%D,f=d%T,p=Math.floor(d/T),m=(t()-.5)*Math.min(.28,O*.22),h=(t()-.5)*Math.min(.28,k*.22),g=(t()-.5)*Math.min(.18,ee*.14),_=-o.halfX+x+(f+.5)*O+m,v=-o.halfZ+x+(p+.5)*k+h,y=l+(u+.5)*ee+g,b=L.presetId===`brittle-impact`?-(3.5+t()*3.5):(t()-.5)*.6,S=r.startsWith(`Tetris_`)?c.renderScale*1.15:c.renderScale*1.22;if(s.push({position:[_,y,v],quaternion:Xe(t),velocity:[(t()-.5)*.9,b,(t()-.5)*.9],angularVelocity:[(t()-.5)*1.2,(t()-.5)*1.2,(t()-.5)*1.2],materialKey:a,shape:r,shapeId:ie[r]??0,renderScale:c.renderScale,temperatureK:e.initTempK,particles:c.particles}),L.waterBath){let e=P(Math.floor(_/M),Math.floor(y/M),Math.floor(v/M));N.has(e)||N.set(e,[]),N.get(e).push({x:_,y,z:v,r:S})}}if(L.waterBath){let n=Math.max(2.2,o.halfX-.45),r=Math.max(2.2,o.halfZ-.45),i=Math.max(2,Math.min(24,Math.trunc(Number(L.waterBathLayers)||8))),a=g.tier===`mobile`?1800:4800,s=Math.round(a*Math.max(1,i/12)),l=L.particleRadius,u=2*n/(l*1.98)*(2*r/(l*1.98))*i,d=u>s*1.15?Math.cbrt(u/(s*1.05)):1,f=Math.min(.32,l*d),p=f*2.02,m=e.initialFluidPool&&e.poolMaterial?e.poolMaterial:`H2O`,h=e.initialFluidPool&&e.poolTempK!=null?e.poolTempK:295,_=e.initialFluidPool&&e.secondPoolMaterial?e.secondPoolMaterial:null,v=e.initialFluidPool&&e.secondPoolTempK!=null?e.secondPoolTempK:640,y=(e,t,n)=>{if(L.sphereRadius>0){let r=e-F[0],i=t-F[1],a=n-F[2],o=L.sphereRadius+f*1.28;if(r*r+i*i+a*a<o*o)return!0}let r=Math.floor(e/M),i=Math.floor(t/M),a=Math.floor(n/M);for(let o=-1;o<=1;o+=1)for(let s=-1;s<=1;s+=1)for(let c=-1;c<=1;c+=1){let l=N.get(P(r+c,i+s,a+o));if(l)for(let r=0;r<l.length;r+=1){let i=l[r],a=e-i.x,o=t-i.y,s=n-i.z,c=i.r+f*1.15;if(a*a+o*o+s*s<c*c)return!0}}return!1};for(let e=0;e<i;e+=1){let i=f+.08+e*p;if(i>H.height-f)break;for(let a=-n+f;a<=n-f;a+=p)for(let n=-r+f;n<=r-f&&!(c.length>=s);n+=p){if(y(a,i,n))continue;let r=!!_&&a>.2&&e>=2;c.push({position:[a+(t()-.5)*.04,i+(t()-.5)*.02,n+(t()-.5)*.04],velocity:[0,0,0],radius:f,materialKey:r?_:m,temperatureK:r?v:h,regime:1,isBath:!r})}}}return{materialTable:n,reactionTable:r,rigidBodySpecs:s,freeFluidParticles:c}}function Se(){let e=Math.max(1,H.halfX/6.2);A.dist=Math.min(92,24.5*e),A.target=[0,Math.min(14,4.6*e),0]}function Ce(){let e=document.getElementById(`dyn-rxn-list`);if(!e)return;let t=ae.filter(e=>{let t=m(L.presetId),n=new Set([...L.spawnMaterialMode===`selected-only`?[L.selectedMaterial]:t.materials,...L.waterBath?[`H2O`]:[],...t.poolMaterial?[t.poolMaterial]:[],...t.secondPoolMaterial?[t.secondPoolMaterial]:[]].map(e=>String(e).toLowerCase()));return n.has(e.leftKey.toLowerCase())&&n.has(e.rightKey.toLowerCase())}),n=t.length?t:ae.slice(0,6);if(!n.length){e.innerHTML=`<div>No exothermic pairs in current material set.</div>`;return}let r=m(L.presetId),i=String(r.initialFluidPool&&r.poolMaterial?r.poolMaterial:`H2O`).toLowerCase();e.innerHTML=(L.waterBath&&L.waterBathChemical&&!t.some(e=>e.leftKey.toLowerCase()===i||e.rightKey.toLowerCase()===i)?`<div style="padding:4px 6px;border:1px dashed var(--accent);border-radius:4px;color:var(--text);">Water Chemistry ON — current solids are water-inert. Pick <b>Li</b>, <b>K</b>, <b>Na</b>, <b>Cs</b> or <b>Ca</b> to react!</div>`:``)+n.slice(0,8).map(e=>{let t=(e.leftKey.toLowerCase()===i||e.rightKey.toLowerCase()===i)&&L.waterBath,n=t?!!L.waterBathChemical:L.reactionGain>0,r=t?L.waterBathChemical?`ACTIVE (WATER BATH)`:`OFF (Water Chem OFF)`:L.reactionGain>0?`ACTIVE`:`OFF (gain=0)`;return`
      <div style="padding:4px 6px;border:1px solid var(--border);border-radius:4px;opacity:${n?`1`:`0.62`};">
        <div style="color:var(--text);font-weight:700;">${e.equation}</div>
        <div>T_ign ≥ ${e.activationTempK} K · ΔH = ${e.enthalpyKJPerEq} kJ · ${r}</div>
      </div>
    `}).join(``)}function q(){B&&=(B.dispose(),null);let e=H.halfX,{materialTable:t,reactionTable:n,rigidBodySpecs:r,freeFluidParticles:i}=xe();V=r,W=0,G=[0,Math.max(L.sphereRadius+.35,2.2),0],B=ve(b,{rigidBodySpecs:r,freeFluidParticles:i,materialTable:t,reactionTable:n,boxMin:[-H.halfX,0,-H.halfZ],boxMax:[H.halfX,H.height,H.halfZ],enableBoxBounds:!0,gravity:[0,L.gravityY,0],floorTempK:L.floorTempK,ceilingTempK:L.ceilingTempK,ambientTempK:L.ambientTempK,spherePos:G,sphereRadius:L.sphereRadius,sphereTempK:L.sphereTempK,thermalGain:L.thermalGain,fractureGain:L.fractureGain,reactionGain:L.reactionGain,waterBathThermal:L.waterBathThermal,waterBathChemical:L.waterBathChemical}),Math.abs(H.halfX-e)>2&&Se(),k.bindSession(B,V),O=be(E,{materialTable:t,reactionTable:n}).then(e=>{D=[...e?.closureIds||[]]}).catch(()=>{}),Ee(B.getTelemetry()),Te(L.selectedMaterial),Ce()}function J(){B&&(B.setRuntimeParams({gravity:[0,L.gravityY,0],boxMin:[-H.halfX,0,-H.halfZ],boxMax:[H.halfX,H.height,H.halfZ],floorTempK:L.floorTempK,ceilingTempK:L.ceilingTempK,ambientTempK:L.ambientTempK,sphereRadius:L.sphereRadius,sphereTempK:L.sphereTempK,thermalGain:L.thermalGain,fractureGain:L.fractureGain,reactionGain:L.reactionGain,waterBathThermal:L.waterBathThermal,waterBathChemical:L.waterBathChemical}),Ce())}function we(e,t=1){return Number.isFinite(e)?Math.abs(e)>=1e9?`${(e/1e9).toFixed(1)} GPa`:Math.abs(e)>=1e6?`${(e/1e6).toFixed(1)} MPa`:e.toFixed(t):`—`}function Te(e){let t=R(e),n=document.getElementById(`ctrl-z-picker`);if(n&&Number.isFinite(t.atomicNumber)&&t.atomicNumber>=1&&t.atomicNumber<=118&&(n.value=String(t.atomicNumber)),!d)return;let r=t.albedoLinear.map(e=>Math.round(Math.max(0,Math.min(1,e))**(1/2.2)*255)),i=t.f0Rgb.map(e=>Math.round(Math.max(0,Math.min(1,e))**(1/2.2)*255)),a=t.metallic>.45?i:r;d.innerHTML=`
      <div class="mat-hdr">
        <span class="mat-swatch" style="background:rgb(${a[0]},${a[1]},${a[2]});"></span>
        <div>
          <strong>${t.name} (${t.key})</strong>
          <small>${t.crystalStructure} · ${t.isDuctile?`Ductile`:`Brittle`} (K/G=${t.pughRatio}) · ${t.pbrSource}</small>
        </div>
      </div>
      <div class="kv-grid">
        <div class="kv"><span>Density (solid/liq)</span><b>${Math.round(t.rhoSolid)} / ${Math.round(t.rhoLiquid)} kg/m³</b></div>
        <div class="kv"><span>Young's E / Shear G</span><b>${we(t.youngsModulusPa)} / ${we(t.shearModulusPa)}</b></div>
        <div class="kv"><span>Melt Tₘ / Boil T_b</span><b>${Math.round(t.meltTempK)} K / ${Math.round(t.boilTempK)} K</b></div>
        <div class="kv"><span>Latent ΔH_fus / C_p</span><b>${(t.latentHeatFusionJKg/1e3).toFixed(0)} kJ/kg · ${Math.round(t.cpJKgK)} J/kg·K</b></div>
        <div class="kv"><span>Conductivity k / γ</span><b>${t.thermalCondWMK.toFixed(1)} W/m·K · ${t.surfaceTensionNM.toFixed(2)} N/m</b></div>
        <div class="kv"><span>PBR (M / R / IOR)</span><b>${t.metallic.toFixed(2)} / ${t.roughness.toFixed(2)} / n=${t.ior.toFixed(2)}</b></div>
      </div>
    `}function Ee(e){if(!e)return;let t=(e,t)=>{let n=document.getElementById(e);n&&(n.textContent=String(t))};t(`hud-fps`,`${Math.round(de)}`),t(`hud-bodies`,`${e.intactBodyCount}/${e.bodyCount}`),t(`hud-particles`,`${e.particleCount}`),t(`hud-rigid`,`${e.rigidParticleCount}`),t(`hud-sph`,`${e.sphLiquidCount}`),t(`hud-frac`,`${e.fracturedCount}`),t(`hud-vapor`,`${e.vaporCount}`),t(`hud-rxn`,`${e.reactionEventCount||0}`),t(`hud-rxn-badge`,`${e.reactionEventCount||0}`),t(`hud-temp`,`${Math.round(e.avgTempK)} K`),t(`hud-ke`,e.kineticEnergy>=1e6?`${(e.kineticEnergy/1e6).toFixed(2)} MJ`:`${(e.kineticEnergy/1e3).toFixed(1)} kJ`);let n=document.getElementById(`hud-sph-status`);if(n){let t=e.sphLiquidCount>0||e.vaporCount>0;n.textContent=t?`SPH ACTIVE (${e.sphLiquidCount})`:`SPH DORMANT (0)`,n.dataset.active=t?`1`:`0`}let r=document.getElementById(`hud-rxn-chip`);r&&(r.dataset.active=(e.reactionEventCount||0)>0?`1`:`0`)}function De(){if(l){l.innerHTML=``;for(let e of Je){let t=document.createElement(`button`);t.type=`button`,t.className=`mode-btn${e.id===L.presetId?` active`:``}`,t.dataset.presetId=e.id,t.innerHTML=`<span>${e.name}</span><small>${e.tag}</small>`,t.addEventListener(`click`,()=>ke(e.id)),l.appendChild(t)}}}function Oe(){if(u){u.innerHTML=``;for(let e of ne){let t=R(e.key),n=(t.metallic>.45?t.f0Rgb:t.albedoLinear).map(e=>Math.round(Math.max(0,Math.min(1,e))**(1/2.2)*255)),r=document.createElement(`button`);r.type=`button`,r.className=`mat-chip${e.key===L.selectedMaterial?` active`:``}`,r.title=`${e.label} — ρ=${Math.round(t.rhoSolid)} kg/m³, T_m=${Math.round(t.meltTempK)} K`,r.innerHTML=`<span class="dot" style="background:rgb(${n[0]},${n[1]},${n[2]});"></span><span>${t.key}</span>`,r.addEventListener(`click`,()=>{L.selectedMaterial=e.key,Te(e.key),Oe(),z(),L.spawnMaterialMode===`selected-only`&&q()}),u.appendChild(r)}}}function Y(){let e=(e,t,n,r)=>{let i=document.getElementById(e);i&&(i.value=String(t));let a=document.getElementById(n);a&&(a.textContent=r?r(t):String(t))};e(`ctrl-count`,L.objectCount,`val-count`),e(`ctrl-res`,L.resolution,`val-res`,e=>`${e}³`),e(`ctrl-shape`,L.spawnShape),e(`ctrl-mat-mode`,L.spawnMaterialMode),e(`ctrl-render-mode`,L.renderMode),e(`ctrl-floor-temp`,L.floorTempK,`val-floor-temp`,e=>`${Math.round(e)} K`),e(`ctrl-ceil-temp`,L.ceilingTempK,`val-ceil-temp`,e=>`${Math.round(e)} K`),e(`ctrl-sphere-temp`,L.sphereTempK,`val-sphere-temp`,e=>`${Math.round(e)} K`),e(`ctrl-sphere-rad`,L.sphereRadius,`val-sphere-rad`,e=>`${Number(e).toFixed(1)} m`),e(`ctrl-gravity`,L.gravityY,`val-gravity`,e=>`${Number(e).toFixed(1)} m/s²`),e(`ctrl-thermal`,L.thermalGain,`val-thermal`,e=>`${Number(e).toFixed(0)}×`),e(`ctrl-fracture`,L.fractureGain,`val-fracture`,e=>`${Number(e).toFixed(1)}×`),e(`ctrl-rxn-gain`,L.reactionGain,`val-rxn-gain`,e=>`${Number(e).toFixed(1)}×`),e(`ctrl-water-depth`,L.waterBathLayers,`val-water-depth`,e=>`${Math.round(e)} layers`);let t=document.getElementById(`ctrl-main-light`);t&&(t.checked=L.mainLight);let n=document.getElementById(`btn-stage-main-light`);n&&(n.dataset.on=L.mainLight?`1`:`0`,n.setAttribute(`aria-pressed`,L.mainLight?`true`:`false`),n.textContent=L.mainLight?`💡 Light ON`:`🌙 Light OFF`);let r=document.getElementById(`ctrl-water-bath`);r&&(r.checked=L.waterBath);let i=document.getElementById(`ctrl-water-thermo`);i&&(i.checked=L.waterBathThermal);let a=document.getElementById(`ctrl-water-chem`);a&&(a.checked=L.waterBathChemical);let o=document.getElementById(`water-bath-subopts`);o&&(o.style.opacity=L.waterBath?`1`:`0.62`);let s=document.getElementById(`ctrl-oscillate`);s&&(s.checked=L.oscillate);let c=document.getElementById(`btn-pause`);c&&(c.textContent=L.paused?`▶ Play`:`⏸ Pause`);let l=document.getElementById(`dyn-preset-pill`),u=m(L.presetId);l&&(l.innerHTML=`${u.name} <span class="pill-tag">${u.tag}</span>`);let d=document.getElementById(`dyn-preset-desc`);d&&(d.textContent=u.summary),z()}function ke(e){let t=m(e),n=F(t);L.presetId=t.id,L.objectCount=n.objectCount,L.resolution=n.resolution,L.spawnShape=n.spawnShape,L.spawnMaterialMode=n.spawnMaterialMode,L.renderMode=n.renderMode,L.mainLight=n.mainLight,L.floorTempK=n.floorTempK,L.ceilingTempK=n.ceilingTempK,L.ambientTempK=t.ambientTempK,L.sphereTempK=n.sphereTempK,L.sphereRadius=n.sphereRadius,L.oscillate=n.oscillate,L.ampX=t.ampX,L.ampY=t.ampY,L.ampZ=t.ampZ,L.gravityY=n.gravityY,L.boxHalfX=t.boxHalfX,L.boxHeight=t.boxHeight,L.boxHalfZ=t.boxHalfZ,L.thermalGain=n.thermalGain,L.fractureGain=n.fractureGain,L.reactionGain=n.reactionGain,L.waterBath=n.waterBath,L.waterBathLayers=n.waterBathLayers,L.waterBathThermal=n.waterBathThermal,L.waterBathChemical=n.waterBathChemical,L.selectedMaterial=n.selectedMaterial,L.seed=n.seed,De(),Oe(),Y(),q()}function X(){let e=(e,t,n)=>document.getElementById(e)?.addEventListener(t,n),t=e=>{L.objectCount=Math.max(8,Math.min(y,Math.trunc(Number(e)||96))),L.objectCount>=1e3&&L.resolution>=3&&(L.resolution=1),Y(),q()};e(`ctrl-count`,`change`,e=>t(e.target.value));for(let e of document.querySelectorAll(`.count-quick`))e.addEventListener(`click`,()=>{let n=Number(e.dataset.count)||96;n>=1e3&&L.resolution>1&&(L.resolution=1),t(n)});e(`ctrl-res`,`change`,e=>{L.resolution=Math.max(1,Math.min(3,Number(e.target.value)||2)),Y(),q()}),e(`ctrl-shape`,`change`,e=>{L.spawnShape=e.target.value,z(),q()}),e(`ctrl-mat-mode`,`change`,e=>{L.spawnMaterialMode=e.target.value,z(),q()}),e(`ctrl-render-mode`,`change`,e=>{L.renderMode=Number(e.target.value)||0,z()}),e(`ctrl-main-light`,`change`,e=>{L.mainLight=!!e.target.checked,Y()}),e(`btn-stage-main-light`,`click`,()=>{L.mainLight=!L.mainLight,Y()}),e(`ctrl-water-bath`,`change`,e=>{L.waterBath=!!e.target.checked,Y(),q()}),e(`ctrl-water-depth`,`change`,e=>{L.waterBathLayers=Math.max(3,Math.min(24,Math.trunc(Number(e.target.value)||8))),L.waterBath||=!0,Y(),q()}),e(`ctrl-water-thermo`,`change`,e=>{L.waterBathThermal=!!e.target.checked;let t=L.waterBathThermal&&!L.waterBath;t&&(L.waterBath=!0),Y(),t?q():J()}),e(`ctrl-water-chem`,`change`,e=>{L.waterBathChemical=!!e.target.checked;let t=L.waterBathChemical&&!L.waterBath;t&&(L.waterBath=!0),Y(),t?q():J()}),e(`ctrl-floor-temp`,`input`,e=>{L.floorTempK=Number(e.target.value),Y(),J()}),e(`ctrl-ceil-temp`,`input`,e=>{L.ceilingTempK=Number(e.target.value),Y(),J()}),e(`ctrl-sphere-temp`,`input`,e=>{L.sphereTempK=Number(e.target.value),Y(),J()}),e(`ctrl-sphere-rad`,`input`,e=>{L.sphereRadius=Number(e.target.value),Y(),J()}),e(`ctrl-gravity`,`input`,e=>{L.gravityY=Number(e.target.value),Y(),J()}),e(`ctrl-thermal`,`input`,e=>{L.thermalGain=Number(e.target.value),Y(),J()}),e(`ctrl-fracture`,`input`,e=>{L.fractureGain=Number(e.target.value),Y(),J()}),e(`ctrl-rxn-gain`,`input`,e=>{L.reactionGain=Number(e.target.value),Y(),J()}),e(`ctrl-oscillate`,`change`,e=>{L.oscillate=!!e.target.checked,z()}),e(`ctrl-z-picker`,`change`,e=>{let t=R(Math.max(1,Math.min(118,Math.trunc(Number(e.target.value)||26))));L.selectedMaterial=t.key,Te(t.key),Oe(),z(),L.spawnMaterialMode===`selected-only`&&q()}),e(`btn-pause`,`click`,()=>{L.paused=!L.paused,Y()}),e(`btn-step`,`click`,()=>{L.paused=!0,Y(),Q(1/60,!0)}),e(`btn-reset`,`click`,()=>{L.seed=L.seed+7919>>>0,z(),q()}),e(`btn-reset-cam`,`click`,()=>{A.yaw=.62,A.pitch=.36,Se()});let n=async e=>{z();let t=window.location.href,n=document.getElementById(e),r=n?.textContent||``;try{await navigator.clipboard?.writeText?.(t),n&&(n.textContent=`✓ Copied`,setTimeout(()=>{n&&(n.textContent=r)},1400))}catch{n&&(n.textContent=`✓ URL Ready`,setTimeout(()=>{n&&(n.textContent=r)},1400))}};e(`btn-share-link`,`click`,()=>{n(`btn-share-link`)}),e(`btn-copy-url`,`click`,()=>{n(`btn-copy-url`)}),e(`btn-drop-selected`,`click`,()=>{L.spawnMaterialMode=`selected-only`,Y(),q()}),e(`btn-heat-blast`,`click`,()=>{L.floorTempK=1550,L.sphereTempK=1850,L.thermalGain=42,Y(),J()}),e(`btn-cryo-blast`,`click`,()=>{L.floorTempK=120,L.sphereTempK=95,L.thermalGain=36,Y(),J()});let r=document.getElementById(`dyn-shell`);e(`btn-mobile-controls`,`click`,()=>r?.classList.toggle(`mobile-controls-open`)),e(`btn-mobile-telemetry`,`click`,()=>r?.classList.toggle(`mobile-right-open`)),e(`btn-help`,`click`,()=>{let e=document.getElementById(`dyn-help-modal`);e&&(e.hidden=!e.hidden)}),e(`btn-help-close`,`click`,()=>{let e=document.getElementById(`dyn-help-modal`);e&&(e.hidden=!0)});let i=e=>Math.max(2.8,Math.min(115,e)),o=e=>{A.dist=i(A.dist*e)};window.addEventListener(`keydown`,e=>{e.target&&/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)||(e.key===`+`||e.key===`=`?o(.84):e.key===`-`||e.key===`_`?o(1.19):(e.key===`l`||e.key===`L`)&&(L.mainLight=!L.mainLight,Y()))});let s=new Map,c=0,l=0,u=0,d=()=>{let e=[...s.values()];if(e.length<2)return null;let t=e[0],n=e[1];return{dist:Math.max(12,Math.hypot(n.x-t.x,n.y-t.y)),midX:.5*(t.x+n.x),midY:.5*(t.y+n.y)}};a.addEventListener(`touchstart`,e=>{e.touches.length>=2&&e.preventDefault()},{passive:!1}),a.addEventListener(`touchmove`,e=>{e.preventDefault()},{passive:!1}),a.addEventListener(`pointerdown`,e=>{s.set(e.pointerId,{x:e.clientX,y:e.clientY});try{a.setPointerCapture?.(e.pointerId)}catch{}if(s.size>=2){let e=d();e&&(c=e.dist,l=e.midX,u=e.midY),oe=!0,ce=`pinch`;return}oe=!0,le=e.clientX,ue=e.clientY,ce=e.shiftKey?`sphere`:e.button===2||e.altKey?`pan`:`orbit`}),a.addEventListener(`pointermove`,e=>{if(s.has(e.pointerId)&&s.set(e.pointerId,{x:e.clientX,y:e.clientY}),!oe)return;if(s.size>=2){let e=d();if(e){if(c>0){let t=c/e.dist;o(Math.max(.75,Math.min(1.33,t)))}let t=e.midX-l,n=e.midY-u,r=.0014*A.dist,i=Math.cos(A.yaw),a=-Math.sin(A.yaw);A.target[0]-=i*t*r,A.target[2]-=a*t*r,A.target[1]=Math.max(.5,Math.min(H.height,A.target[1]+n*r)),c=e.dist,l=e.midX,u=e.midY}return}let t=e.clientX-le,n=e.clientY-ue;if(le=e.clientX,ue=e.clientY,ce===`orbit`)A.yaw-=t*.007,A.pitch=Math.max(.06,Math.min(1.48,A.pitch+n*.007));else if(ce===`pan`){let e=.0014*A.dist,r=Math.cos(A.yaw),i=-Math.sin(A.yaw);A.target[0]-=r*t*e,A.target[2]-=i*t*e,A.target[1]=Math.max(.5,Math.min(H.height,A.target[1]+n*e))}else if(ce===`sphere`){if(L.oscillate){L.oscillate=!1;let e=document.getElementById(`ctrl-oscillate`);e&&(e.checked=!1),z()}let e=Math.cos(A.yaw),r=-Math.sin(A.yaw);G[0]=Math.max(-H.halfX,Math.min(H.halfX,G[0]+e*t*.04)),G[2]=Math.max(-H.halfZ,Math.min(H.halfZ,G[2]+r*t*.04)),G[1]=Math.max(L.sphereRadius*.6,Math.min(H.height-1,G[1]-n*.04))}});let f=e=>{if(s.delete(e.pointerId),s.size>=2){let e=d();e&&(c=e.dist,l=e.midX,u=e.midY);return}if(c=0,s.size===1){let[e]=s.values();le=e.x,ue=e.y,ce=`orbit`,oe=!0}else oe=!1};a.addEventListener(`pointerup`,f),a.addEventListener(`pointercancel`,f),a.addEventListener(`lostpointercapture`,f),a.addEventListener(`contextmenu`,e=>e.preventDefault()),a.addEventListener(`wheel`,e=>{e.preventDefault();let t=ee(e);o(Math.exp(t*.0012))},{passive:!1})}function Z(){let e=a.getBoundingClientRect(),t=Math.max(2,Math.floor((e.width||window.innerWidth)*v)),n=Math.max(2,Math.floor((e.height||window.innerHeight)*v));(a.width!==t||a.height!==n)&&(a.width=t,a.height=n)}window.addEventListener(`resize`,Z),Z();let Ae=0;async function Q(e,t=!1){if(!B||ge)return;if(W+=e,L.oscillate&&L.sphereRadius>0){let t=Math.sin(W*1.9)*L.ampX,n=Math.cos(W*1.35)*L.ampZ,r=Math.max(L.sphereRadius*.82,1.4+Math.sin(W*2.8)*L.ampY);B.setRuntimeParams({spherePos:[t,r,n],sphereDt:e})}else B.setRuntimeParams({spherePos:G,sphereDt:e});Ae+=1;let n=t||Ae%6==0,r=B.particleCount>18e3,i=await B.step({dt:r?1/180:1/240,substeps:r?3:4,readTelemetry:n});n&&Ee(i),Z(),k.render({cameraPos:te(),cameraTarget:A.target,renderMode:L.renderMode,isLightTheme:K(),mainLight:L.mainLight,particleScale:1,timeSec:W})}function je(e){if(ge)return;he=requestAnimationFrame(je);let t=Math.min(.05,Math.max(.004,(e-me)*.001));me=e,fe+=1,e-pe>=500&&(de=fe*1e3/Math.max(1,e-pe),fe=0,pe=e),!L.paused&&B?Q(t,!1):B&&(Z(),k.render({cameraPos:te(),cameraTarget:A.target,renderMode:L.renderMode,isLightTheme:K(),mainLight:L.mainLight,particleScale:1,timeSec:W}))}X(),De(),Oe(),Y(),q(),await O,he=requestAnimationFrame(je);let Me=Object.freeze({getState:()=>({presetId:L.presetId,params:{...L},telemetry:B?.getTelemetry()||null,gpuErrors:[...S],hardwareTier:g.tier,maxBodyCount:y,arena:{...H},cameraDist:A.dist,discoveredReactions:ae,moduleRegistered:C.hasModule(`hybrid-rigid-sph-dynamics@1`),closureCount:E.list().length,closureIds:[...D]}),getTelemetry:()=>B?.getTelemetry()||null,zoomBy:e=>(A.dist=Math.max(2.8,Math.min(115,A.dist*Number(e||1))),A.dist),setPreset:e=>(ke(e),Me.getState()),setParams:(e={})=>(Object.assign(L,e),Y(),J(),(e.objectCount!==void 0||e.resolution!==void 0||e.spawnShape!==void 0||e.spawnMaterialMode!==void 0||e.selectedMaterial!==void 0||e.waterBath!==void 0||e.waterBathLayers!==void 0||e.seed!==void 0)&&(Te(L.selectedMaterial),Oe(),q()),Me.getState()),stepOnce:async(e=1)=>{for(let t=0;t<e;t+=1)await Q(1/60,t===e-1);return B?.getTelemetry()||null},capturePng:()=>(B&&k.render({cameraPos:te(),cameraTarget:A.target,renderMode:L.renderMode,isLightTheme:K(),mainLight:L.mainLight,particleScale:1,timeSec:W}),a.toDataURL(`image/png`)),dispose:()=>{ge=!0,cancelAnimationFrame(he),B?.dispose(),k.dispose(),i?.dispose?.()}});return window.__ulgDynamicsDemo=Me,Me}typeof document<`u`&&document.getElementById(`dyn-canvas`)&&Ze().catch(e=>{let t=document.getElementById(`dyn-error`);t&&(t.hidden=!1,t.textContent=`Initialization error: ${e?.message||e}`),console.error(`[ulg-dynamics] fatal:`,e)});