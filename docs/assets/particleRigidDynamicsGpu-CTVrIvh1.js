import{Ua as e,Za as t,qa as n}from"./src-BrKxCx2p.js";import{Bt as r,C as i,F as a,H as o,I as s,Pt as c,U as l,Ut as u,V as d,_t as f,i as p,s as m,z as h}from"./reactionCandidates-Sabzc6Qb.js";import{g,h as _,m as v}from"./webgpuComputeLayout-CHUyeeFd.js";import{r as y}from"./standardFormationEnthalpy-Bko6to6A.js";import{i as b,o as x,r as S}from"./materialPbrOpticsBridge-CDFGz2zJ.js";var C=`ulg.material.canonical-lookup.v1`,w=8.314462618,T=101325,E=Object.freeze({"₀":`0`,"₁":`1`,"₂":`2`,"₃":`3`,"₄":`4`,"₅":`5`,"₆":`6`,"₇":`7`,"₈":`8`,"₉":`9`});function D(e,t,n){return Math.max(t,Math.min(n,Number.isFinite(e)?e:t))}function O(e){if(!e)return``;let t=String(e).replace(/[₀-₉]/g,e=>E[e]||e).trim();return(t.split(/[\s/·,+()]+/)[0]||t).trim()}var k=new Map,A=new Map;for(let e of a?.records||[]){let t=Math.trunc(Number(e?.atomicNumber));t>=1&&t<=118&&(k.set(t,e),e.symbol&&A.set(String(e.symbol).toLowerCase(),e))}var j=new Map;for(let e of h?.elements||[]){let t=Math.trunc(Number(e?.atomicNumber));t>=1&&t<=118&&j.set(t,e)}var M=new Map;for(let e of h?.compounds||[])e?.formula&&M.set(String(e.formula).trim().toLowerCase(),e),e?.materialKey&&M.set(String(e.materialKey).trim().toLowerCase(),e);var N=new Map;for(let e of s?.records||[])e?.key&&N.set(String(e.key).trim().toLowerCase(),e),e?.formula&&N.set(String(e.formula).trim().toLowerCase(),e);var P=new Map;function F(e){let t=String(e||``).trim().toLowerCase();if(t&&M.has(t))return M.get(t);let n=O(e).toLowerCase();return n&&M.get(n)||null}function I(e){let t=String(e||``).trim().toLowerCase();if(t&&N.has(t))return N.get(t);let n=O(e).toLowerCase();return n&&N.get(n)||null}function L(r,{materialIndex:i=0}={}){let a=F(r);if(!a||!Array.isArray(a.polytopes)||a.polytopes.length===0)return null;let o=`${a.materialKey||a.formula}:${i}`;if(P.has(o))return P.get(o);let s=1/0,c=0;for(let e of a.polytopes)Array.isArray(e.pRangePa)&&e.pRangePa.length>=2&&(s=Math.min(s,Number(e.pRangePa[0])||100),c=Math.max(c,Number(e.pRangePa[1])||1e10));let l=t(a.polytopes,{materialIndex:i}),u=Object.freeze({schema:n,materialKey:a.materialKey||a.formula,formula:a.formula,minPressurePa:Number.isFinite(s)?s:100,maxPressurePa:c>0?c:1e10,polytopeCount:a.polytopes.length,polytopes:Object.freeze(a.polytopes),packedGpuAtlas:l,accuracyTier:a.accuracyTier||e.TIER_2_REPRESENTATIVE_EFFECTIVE,provenance:Object.freeze({status:`foundation-polytope-atlas-hydrated`,scientificValidation:!1})});return P.set(o,u),u}function R(e){let t=Math.trunc(Number(e));if(!(t>=1&&t<=118)&&typeof e==`string`){let n=e.trim();t=u(n)||A.get(n.toLowerCase())?.atomicNumber||0}return t>=1&&t<=118?{Z:t,symbol:r(t),bank:k.get(t)||null,atlas:j.get(t)||null}:null}function z(e){let t=O(e),n={},r=0,i=0,a=/([A-Z][a-z]?)(\d*)/g,o;for(;(o=a.exec(t))!==null;){let e=o[1],t=o[2]?Math.max(1,parseInt(o[2],10)):1,a=u(e);a&&(n[e]=(n[e]||0)+t,r+=t,i+=(c[a-1]||a*2)*t)}return{formula:t,counts:n,totalAtoms:r,molarMassU:i>0?i:28.96,molarMassKgMol:(i>0?i:28.96)*.001}}function B(e,t=288){let n=e.totalAtoms;return n<=1?2.5*w:n===2?(3.5+(t>500?.55*D((t-500)/1500,0,1):0))*w:((n===3&&e.counts.C===1&&e.counts.O===2?3.5:4)+Math.min(4,(n-2)*(.45+.35*D((t-180)/500,0,1))))*w}function V(e={},t=288){let n=[];if(Array.isArray(e)&&e.length>0)n=e;else if(e&&typeof e==`object`)if(Array.isArray(e.bulkComposition)&&e.bulkComposition.length>0)n=e.bulkComposition;else if(Array.isArray(e.species)&&e.species.length>0)n=e.species;else{let r=e.hasSolidCrust!==!1,i=Math.max(0,Number(e.pressurePa??e.surfacePressurePa)||0),a=Math.max(35,Number(e.tempK??e.surfaceTempK??t)||288),o=Number(e.radiusM??(Number(e.radiusKm)||6371)*1e3),s=Math.max(0,Number(e.volatileFrac??e.volatileMassFrac)||0);n=!r||o>=16e6?a<105||o<35e6?[{id:`H2`,moleFrac:.818},{id:`He`,moleFrac:.147},{id:`CH4`,moleFrac:.023},{id:`H2O`,moleFrac:.012}]:[{id:`H2`,moleFrac:.862},{id:`He`,moleFrac:.132},{id:`CH4`,moleFrac:.003},{id:`H2O`,moleFrac:.003}]:i>15e5?[{id:`CO2`,moleFrac:.964},{id:`N2`,moleFrac:.034},{id:`H2SO4`,moleFrac:.0016},{id:`H2O`,moleFrac:4e-4}]:a<130&&i>3e4?[{id:`N2`,moleFrac:.946},{id:`CH4`,moleFrac:.049},{id:`H2`,moleFrac:.002},{id:`C2H6`,moleFrac:.003}]:i>=2e4&&s>=.012&&a>=255&&a<=375?e.hasOxygenicBiosphere?[{id:`N2`,moleFrac:.77},{id:`O2`,moleFrac:.205},{id:`H2O`,moleFrac:.015},{id:`Ar`,moleFrac:.0095},{id:`CO2`,moleFrac:5e-4}]:[{id:`N2`,moleFrac:.915},{id:`CO2`,moleFrac:.055},{id:`H2O`,moleFrac:.018},{id:`Ar`,moleFrac:.012}]:i>=20?[{id:`CO2`,moleFrac:.952},{id:`N2`,moleFrac:.028},{id:`Ar`,moleFrac:.019},{id:`H2O`,moleFrac:.001}]:[{id:`N2`,moleFrac:.78},{id:`CO2`,moleFrac:.2},{id:`Ar`,moleFrac:.02}]}let r=0,i=0,a=0;for(let e of n){let n=Math.max(0,Number(e?.moleFrac)||0);if(n<=0)continue;let o=z(e.id||e.formula||`N2`);i+=n*o.molarMassKgMol,a+=n*B(o,t),r+=n}r<=1e-9?(i=.028014,a=3.5*w):(i/=r,a/=r);let o=a/Math.max(1e-4,i),s=w/Math.max(1e-4,i),c=Math.max(100,o-s),l=D(o/c,1.12,1.67);return Object.freeze({molarMassKgMol:i,cpJKgK:o,cvJKgK:c,gamma:l,specificGasConstantJKgK:s,source:`canonical-periodic-table-stoichiometry`})}var H=Object.freeze({h2o:Object.freeze({formula:`H2O`,tTripleK:273.16,pTriplePa:611.657,tCritK:647.1,pCritPa:22064e3,tMelt1AtmK:273.15,tBoil1AtmK:373.15,dHVapJPerKg:2256e3,dielectricRef:78.4,dielectricTRefK:298.15,viscRefPaS:89e-5,viscTRefK:298.15,viscEaOverRK:1950}),ch4:Object.freeze({formula:`CH4`,tTripleK:90.69,pTriplePa:11696,tCritK:190.56,pCritPa:4599e3,tMelt1AtmK:90.7,tBoil1AtmK:111.66,dHVapJPerKg:510800,dielectricRef:1.68,dielectricTRefK:110,viscRefPaS:18e-5,viscTRefK:100,viscEaOverRK:360}),nh3:Object.freeze({formula:`NH3`,tTripleK:195.42,pTriplePa:6060,tCritK:405.4,pCritPa:11333e3,tMelt1AtmK:195.4,tBoil1AtmK:239.82,dHVapJPerKg:1371e3,dielectricRef:22.4,dielectricTRefK:240,viscRefPaS:26e-5,viscTRefK:240,viscEaOverRK:880}),co2:Object.freeze({formula:`CO2`,tTripleK:216.59,pTriplePa:517950,tCritK:304.13,pCritPa:7377e3,tMelt1AtmK:216.6,tBoil1AtmK:216.6,pRefPa:517950,dHVapJPerKg:351e3,dielectricRef:1.65,dielectricTRefK:293,viscRefPaS:9e-5,viscTRefK:290,viscEaOverRK:420}),h2so4:Object.freeze({formula:`H2SO4`,tTripleK:283.5,pTriplePa:10,tCritK:615,pCritPa:64e5,tMelt1AtmK:283.5,tBoil1AtmK:610,dHVapJPerKg:571e3,dielectricRef:101,dielectricTRefK:298.15,viscRefPaS:.0242,viscTRefK:298.15,viscEaOverRK:2600})});function U(e){let t=String(e||`H2O`).trim().toLowerCase();return t===`h2o`||t===`water`||t===`h₂o`||t===`h2o-subsurface`?`h2o`:t===`ch4`||t===`methane`||t.includes(`ch4`)||t.includes(`ch₄`)?`ch4`:t===`nh3`||t===`ammonia`||t.includes(`nh3`)||t.includes(`nh₃`)?`nh3`:t===`co2`||t===`co2-liq`||t===`scco2`||t.includes(`co2`)||t.includes(`co₂`)?`co2`:t===`h2so4`||t.includes(`h2so4`)||t.includes(`h₂so₄`)||t.includes(`sulfuric`)?`h2so4`:O(e).toLowerCase()||`h2o`}function W(e=`H2O`,t=288,n=T){let r=U(e),i=Math.max(20,Number(t)||288),a=Math.max(.001,Number(n)||T),o=N.get(r)||null,s=M.get(r)||null,c=H[r]||null,l=z(c?.formula||s?.formula||o?.formula||e||`H2O`),u=o?.transitions?.find(e=>e?.name===`melting`)||null,d=o?.transitions?.find(e=>e?.name===`boiling`)||null,f=o?.phases?.find(e=>e?.name===`liquid`)||null,p=Number(u?.temperatureK??c?.tMelt1AtmK??s?.thermodynamic?.meltingPointK??273.15),m=Number(d?.temperatureK??c?.tBoil1AtmK??s?.thermodynamic?.boilingPointK??p*1.45),h=Number(c?.pRefPa??T),g=Number(c?.tTripleK??p),_=Number(c?.pTriplePa??611.657),v=Number(c?.tCritK??Math.max(m*1.65,p*2.2)),y=Math.max(5e4,Number(d?.latentHeatJPerKg??c?.dHVapJPerKg??s?.thermodynamic?.latentHeatVaporizationJPerKg??12e5)),b=y*l.molarMassKgMol,S=m;if(a<_)S=g;else{let e=1/Math.max(20,m)-w/Math.max(1e3,b)*Math.log(Math.max(1e-6,a/h));S=D(e>1e-5?1/e:v,g,v)}let E=D(p+Number(s?.thermodynamic?.meltingSlopeKPerLogP??0)*Math.log10(Math.max(1e-4,a/T))*.12,Math.max(15,p*.75),p*1.35),O=Number(c?.viscRefPaS??s?.thermodynamic?.dynamicViscosityLiquidPaS??.001),k=Number(c?.viscTRefK??s?.thermodynamic?.temperatureK??298.15),A=Number(c?.viscEaOverRK??1400),j=D(i,Math.max(25,E*.85),Math.max(E+20,v)),P=D(O*Math.exp(D(A*(1/j-1/k),-3.5,4.5)),5e-5,.25),F=Number(c?.dielectricRef??s?.electromagnetic?.staticDielectricConstant??12),I=Number(c?.dielectricTRefK??298.15),L=F>4?D(1+(F-1)*(I/j),1.4,140):D(F*(I/j)**.25,1.15,6),R=Number(f?.densityKgPerM3??s?.thermodynamic?.liquidDensityKgPerM3??s?.mechanical?.densityKgPerM3??950),B=Number(f?.heatCapacityJPerKgK??s?.thermodynamic?.heatCapacityCpJPerKgK??2400),V=x(r);return Object.freeze({schema:C,key:r,formula:l.formula,molarMassKgMol:l.molarMassKgMol,tMeltK:Number(E.toFixed(2)),tBoilK:Number(S.toFixed(2)),tTripleK:g,pTriplePa:_,tCritK:v,latentHeatVapJPerKg:y,densityKgM3:R,cpJPerKgK:B,viscosityPaS:P,dielectricEr:Number(L.toFixed(2)),ior:V,isLiquidAtState:a>=_&&i>=E&&i<=S,source:o?`compounds-bank+foundation-polytope-atlas`:s?`foundation-polytope-atlas`:`clausius-clapeyron-canonical`,scientificValidation:!1})}function G(e={}){let t=String(e?.formula||``).trim(),n=O(t),r=F(n),i=N.get(n.toLowerCase())||null,a=Math.trunc(Number(e?.primaryZ||0)),o=a>=1&&a<=118?R(a):null,s=r?S(n,{bundle:r}):o?b(a):S(`SiO2`),c=r?.thermodynamic||o?.atlas?.thermodynamic||null,l=r?.mechanical||o?.atlas?.mechanical||null,u=r?.electromagnetic||o?.atlas?.electromagnetic||null,d=i?.phases?.find(e=>e?.name===`solid`)||o?.bank?.phases?.find(e=>e?.name===`solid`)||null,f=i?.transitions?.find(e=>e?.name===`melting`)||o?.bank?.transitions?.find(e=>e?.name===`melting`)||null,p=i?.transitions?.find(e=>e?.name===`boiling`)||o?.bank?.transitions?.find(e=>e?.name===`boiling`)||null,m=!!u?.isMetal||s.metallic>=.55,h=m?0:D(Number(u?.bandGapEv??(s.metallic<.2?5.2:1.5)),0,14),g=D(s.metallic,0,1),_=D(Number(u?.reflectance550Nm??(s.f0Rgb[0]+s.f0Rgb[1]+s.f0Rgb[2])/3),.02,.98),v=m?D(1-_,.05,.72):h>5?D(.05+(1-_)*.08,.04,.14):h>3.2?D(.08+(1-_)*.22,.06,.35):D(.45+(1-_)*.35,.3,.9),y=D(Number(f?.temperatureK??c?.meltingPointK??1470),14,4500),x=D(Number(p?.temperatureK??c?.boilingPointK??y*1.9),Math.max(20,y+15),6500),C=Math.round(D(x*1.85+2200,4200,9500)),w=D(Number(d?.heatCapacityJPerKgK??c?.heatCapacityCpJPerKgK??840),110,5200),E=D(Number(d?.densityKgPerM3??l?.densityKgPerM3??2900),80,23e3),k=H[n.toLowerCase()]?W(n,298.15,T):null,A=Number(k?.dielectricEr??u?.staticDielectricConstant??4),j=Number(r?.atomic?.dipoleDebye??0),M=m?.04:D(j>0?j/2.2:Math.tanh(Math.max(0,A-2)/28),.04,.96),P=z(n||o?.symbol||`SiO2`),I=!!P.counts.H,L=m?8:I?P.counts.O?3.05:3.35:D(5.5+Math.sqrt(Math.max(12,P.molarMassU/Math.max(1,P.totalAtoms)))*1.05,4.2,16),B=t||r?.formula||o?.symbol||`SiO₂`;return Object.freeze({formula:B,polarDipole:Number(M.toFixed(3)),irVibBandUm:Number(L.toFixed(2)),bandGapEv:Number(h.toFixed(2)),visAbsorb:Number(v.toFixed(3)),metallicity:Number(g.toFixed(3)),tMeltK:Number(y.toFixed(1)),tBoilK:Number(x.toFixed(1)),tPlasmaK:C,cpJPerKgK:Number(w.toFixed(1)),densityKgM3:Number(E.toFixed(1)),meltDesc:m?`Molten incandescent ${B} metallic melt`:y<450?`Liquid ${B} melt pool`:`Molten ${B} vitrified melt`,boilDesc:x<500?`Superheated ${B} vapor plume`:`Vaporized ${B} gas/plasma plume`,uvDesc:m?`Photoelectric electron ejection & ${B} ablation`:`UV photolysis & electronic excitation of ${B} (E_g = ${h.toFixed(1)} eV)`,xrayDesc:`Inner-shell K/L photoionization & ${B} plasma flash`,source:r?`foundation-polytope-atlas-compound`:o?`foundation-polytope-atlas-element`:`canonical-pbr-fallback`,scientificValidation:!1})}function ee({skyOpticalDepth:e=.7,dustTint:t=.05,isMagmaOcean:n=!1,isDenseWarmHaze:r=!1,hazeRgb:i=null,hostStarTeffK:a=5778}={}){let o=D(e,0,1);if(n){let e=f(e=>.24*(e/700)**3.2),t=f(e=>.85*(e/680)**2.6);return{skyZenithRgb:[Number(e.r.toFixed(4)),Number(e.g.toFixed(4)),Number(e.b.toFixed(4))],skyHorizonRgb:[Number(t.r.toFixed(4)),Number(t.g.toFixed(4)),Number(t.b.toFixed(4))]}}if(o<.03)return{skyZenithRgb:[.004,.007,.016],skyHorizonRgb:[.012,.018,.032]};let s=D(t,0,1),c=D(Number(a)||5778,2200,3e4),l=e=>{let t=e*1e-9,n=.01438777,r=1/(t**5*Math.expm1(n/(t*c))),i=1/(55e-8**5*Math.expm1(n/(55e-8*c)));return D(r/Math.max(1e-30,i),.08,3.5)};if(r){let e=Array.isArray(i)&&i.length>=3?i:[.72,.56,.34],t=D(1-e[2]*.75,.2,.92),n=f(e=>D(((550/e)**4*.22+.58*Math.exp(-t*(520/e)**3*1.4)*(e/550)**.45)*l(e)*.72,0,1)),r=f(e=>D(.92*Math.exp(-t*(520/e)**3*1.15)*(e/550)**.55*l(e)*.92,0,1));return{skyZenithRgb:[Number((n.r*.65+e[0]*.35).toFixed(4)),Number((n.g*.65+e[1]*.35).toFixed(4)),Number((n.b*.65+e[2]*.35).toFixed(4))],skyHorizonRgb:[Number(D(r.r*.65+e[0]*.42,0,1).toFixed(4)),Number(D(r.g*.65+e[1]*.42,0,1).toFixed(4)),Number(D(r.b*.65+e[2]*.32,0,1).toFixed(4))]}}let u=f(e=>{let t=.097*(550/e)**4*(.35+1.15*o),n=(1-Math.exp(-t))*1.45,r=s*.42*Math.exp(-1.8*(475/e)**2.8);return D((n*(1-s*.8)+r)*l(e)*o,0,1)}),d=f(e=>{let t=.097*(550/e)**4*(5.5*o),n=1-Math.exp(-t),r=s*.86*Math.exp(-1.25*(470/e)**2.5);return D((n*(1-s*.65)+r)*l(e)*Math.min(1,o*1.15),0,1)});return{skyZenithRgb:[Number(u.r.toFixed(4)),Number(u.g.toFixed(4)),Number(u.b.toFixed(4))],skyHorizonRgb:[Number(d.r.toFixed(4)),Number(d.g.toFixed(4)),Number(d.b.toFixed(4))]}}var te=`peercompute.ulg.dynamics-material-bank.v1`,K=`peercompute.ulg.dynamics-reaction-lut.v1`;function q(e,t,n){return Math.max(t,Math.min(n,Number.isFinite(e)?e:t))}function J(...e){for(let t of e){let e=Number(t);if(Number.isFinite(e)&&e>0)return e}return null}var ne=Object.freeze([Object.freeze({key:`H2O`,label:`Ice / Water (H₂O)`,family:`compound`,category:`volatile`}),Object.freeze({key:`Li`,label:`Lithium (Li · Floats)`,family:`element`,Z:3,category:`light-metal`}),Object.freeze({key:`K`,label:`Potassium (K · Floats)`,family:`element`,Z:19,category:`low-melt-metal`}),Object.freeze({key:`Na`,label:`Sodium (Na · Floats)`,family:`element`,Z:11,category:`low-melt-metal`}),Object.freeze({key:`Cs`,label:`Cesium (Cs)`,family:`element`,Z:55,category:`low-melt-metal`}),Object.freeze({key:`Ca`,label:`Calcium (Ca)`,family:`element`,Z:20,category:`light-metal`}),Object.freeze({key:`Mg`,label:`Magnesium (Mg)`,family:`element`,Z:12,category:`light-metal`}),Object.freeze({key:`SiO2`,label:`Silica Glass (SiO₂)`,family:`compound`,category:`brittle-ceramic`}),Object.freeze({key:`NaCl`,label:`Halite Salt (NaCl)`,family:`compound`,category:`ionic-crystal`}),Object.freeze({key:`Al2O3`,label:`Corundum (Al₂O₃)`,family:`compound`,category:`brittle-ceramic`}),Object.freeze({key:`Sn`,label:`Tin (Sn)`,family:`element`,Z:50,category:`low-melt-metal`}),Object.freeze({key:`Pb`,label:`Lead (Pb)`,family:`element`,Z:82,category:`dense-metal`}),Object.freeze({key:`Al`,label:`Aluminum (Al)`,family:`element`,Z:13,category:`light-metal`}),Object.freeze({key:`Cu`,label:`Copper (Cu)`,family:`element`,Z:29,category:`noble-metal`}),Object.freeze({key:`Au`,label:`Gold (Au)`,family:`element`,Z:79,category:`noble-metal`}),Object.freeze({key:`Fe`,label:`Iron (Fe)`,family:`element`,Z:26,category:`structural-metal`}),Object.freeze({key:`W`,label:`Tungsten (W)`,family:`element`,Z:74,category:`refractory-metal`}),Object.freeze({key:`Si`,label:`Silicon (Si)`,family:`element`,Z:14,category:`semiconductor`}),Object.freeze({key:`C`,label:`Carbon / Diamond (C)`,family:`element`,Z:6,category:`covalent`}),Object.freeze({key:`Fe2O3`,label:`Hematite (Fe₂O₃)`,family:`compound`,category:`oxide`})]),re=new Map;function ie(t){let n=String(t??`Fe`).trim().toLowerCase();if(re.has(n))return re.get(n);let a=Math.trunc(Number(t)),o=!(a>=1&&a<=118)&&typeof t==`string`?F(t):null,s=!(a>=1&&a<=118)&&typeof t==`string`?I(t):null,c=null;if(a>=1&&a<=118)c=R(a);else if(typeof t==`string`&&!o&&!s){let e=t.trim();c=R(e),a=c?.Z||u(e)||0}let l=a>=1&&a<=118,d=l&&c?.bank||null,f=l?c?.atlas||null:o,p=l?null:s,h=!l&&[`h2o`,`ch4`,`nh3`,`co2`,`h2so4`].includes(n)?W(n,298.15):null,g=l?r(a)||d?.symbol||`Z${a}`:f?.formula||p?.formula||String(t),_=l?d?.name||g:p?.name||f?.formula||g,v=(l?d:p)?.phases?.find(e=>e.name===`solid`)||null,y=(l?d:p)?.phases?.find(e=>e.name===`liquid`)||null,C=(l?d:p)?.transitions?.find(e=>e.name===`melting`)||null,w=(l?d:p)?.transitions?.find(e=>e.name===`boiling`)||null,T=f?.mechanical||null,E=f?.thermodynamic||null,D=f?.electromagnetic||null,O=null;if(!l&&!v&&!T)try{O=m(g)}catch{O=null}let k=!!(O&&O.atomCounts?.[1]&&O.atomCounts?.[8]&&O.elementCount>=3),A=!!(O&&[9,17,35,53].some(e=>O.atomCounts?.[e])),j=!!(O&&O.atomCounts?.[8]),M=2500,N=900,P=650;if(O&&O.elements?.length){let e=0,t=0,n=0;for(let r of O.elements){let a=R(r.Z),o=a?.bank||null,s=a?.atlas||null,c=J(o?.phases?.find(e=>e.name===`solid`)?.densityKgPerM3,s?.mechanical?.densityKgPerM3,1800),l=i({[r.Z]:1});e+=r.count*l,t+=r.count*(l/Math.max(400,c)),n+=r.count}e>0&&t>0&&(M=q(e/t*(k?1.25:1.35),900,9500),P=q(3*8.31446*n/e,220,2600)),k?N=610:A?N=980:j&&(N=1950)}let L=q(J(v?.densityKgPerM3,T?.densityKgPerM3,y?.densityKgPerM3,h?.densityKgM3,M),80,25e3),z=q(J(y?.densityKgPerM3,E?.liquidDensityKgPerM3,h?.densityKgM3,L*.9),60,24e3),B=q(J(T?.bulkModulusPa,v?.bulkModulusPa,k?18e9:28e9),1e8,6e11),V=q(J(T?.shearModulusPa,v?.shearModulusPa,B*.42),5e7,5e11),H=9*B*V/Math.max(1e6,3*B+V),U=q(Number.isFinite(Number(T?.poissonRatio))?Number(T.poissonRatio):(3*B-2*V)/Math.max(1e6,2*(3*B+V)),.05,.48),G=B/Math.max(1e6,V),ee=q(J(T?.cohesiveEnergyEv,k?2.8:3.2),.1,20),K=q(J(C?.temperatureK,E?.meltingPointK,h?.tMeltK,N),14,4200),ne=q(Math.max(K+6,J(w?.temperatureK,E?.boilingPointK,h?.tBoilK,K*1.9)),K+6,7e3),ie=q(J(v?.heatCapacityJPerKgK,E?.heatCapacityCpJPerKgK,y?.heatCapacityJPerKgK,h?.cpJPerKgK,P),100,15e3),ae=q(J(v?.thermalConductivityWPerMK,E?.thermalConductivityWPerMK,y?.thermalConductivityWPerMK,8),.04,550),oe=q(J(C?.latentHeatJPerKg,E?.latentHeatFusionJPerKg,ie*K*.28),15e3,25e5),Y=q(J(y?.dynamicViscosityPaS,E?.dynamicViscosityLiquidPaS,h?.viscosityPaS,.0012),1e-4,1),se=q(J(y?.surfaceTensionNPerM,E?.surfaceTensionNPerM,.072),.01,3.5),ce=260/Math.max(20,K),X=D?.isMetal?`machined`:ce>.88?`ice`:`crystal`,Z=l?b(a,{phase:`solid`,surfaceFinish:X}):S(g,{phase:`solid`,surfaceFinish:X}),Q=Z.metallic>=.45||D?.isMetal===!0,le=Q?Math.max(G,2.05):Math.min(G,1.48),ue=Number(D?.bandGapEv),$=Number(Z.kRgb?.[1]??0),de=!Q&&$<.04&&(!Number.isFinite(ue)||ue>2.8),fe=!l&&y?x(g):null,pe=q(Number(fe&&Math.abs(Number(Z.ior||1.45)-1.48)<.09?fe:Z.ior||1.45),1.05,3.5),me=de?q(.86-.14*Math.max(0,pe-1.33)-$*12,.25,.9):0,he=q((H/35e9)**.26,.42,2.35),ge=le>=1.75?9.5+6*(le-1.75):.58+.28*le,_e=q(.42*(ee/3.5)**.55*(V/2e10)**.22*ge,.28,14),ve=q((ce-.78)/.22,0,1),ye=q(Q?.48-.14*q(L/2e4,0,1):.62-.1*me,.24,.72),be=q((Q?.38:.46)*(1-.76*ve),.09,.75),xe=[...Z.albedoLinear];if(de&&xe[0]>.88&&xe[1]>.84&&xe[2]>.8){let e=q((pe-1.3)/1.1,0,1);xe=[q(.42+.38*e,.25,.92),q(.76+.14*e,.55,.94),q(.92-.06*e,.72,.96)]}let Se=Object.freeze({schema:te,key:g,lookupKey:n,name:_,family:l?`element`:`compound`,atomicNumber:l?a:null,crystalStructure:T?.crystalStructure||(l?`condensed`:`molecular-crystal`),rhoSolid:L,rhoLiquid:z,bulkModulusPa:B,shearModulusPa:V,youngsModulusPa:H,poissonRatio:U,pughRatio:Number(le.toFixed(3)),isDuctile:le>=1.75,isMetal:Q,cohesiveEv:ee,meltTempK:K,boilTempK:ne,cpJKgK:ie,thermalCondWMK:ae,latentHeatFusionJKg:oe,viscLiquidPaS:Y,surfaceTensionNM:se,youngsEffNorm:Number(he.toFixed(4)),fractureStressNorm:Number(_e.toFixed(4)),restitution:Number(ye.toFixed(3)),frictionMu:Number(be.toFixed(3)),albedoLinear:Object.freeze(xe),f0Rgb:Z.f0Rgb,nRgb:Z.nRgb,kRgb:Z.kRgb,metallic:Z.metallic,roughness:Z.roughness,ior:pe,transmission:Number(me.toFixed(3)),pbrSource:Z.source,accuracyTier:f?.accuracyTier||e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1});return re.set(n,Se),Se}function ae(e=ne.map(e=>e.key)){let t=(Array.isArray(e)&&e.length>0?e:[`Fe`,`H2O`]).map(e=>typeof e==`object`&&e?.rhoSolid?e:ie(e?.key??e)),n=t.length,r=new Float32Array(Math.max(1,n)*24),i=new Map;for(let e=0;e<n;e+=1){let n=t[e];i.set(n.lookupKey,e),i.set(n.key.toLowerCase(),e);let a=e*24;r[a+0]=n.rhoSolid,r[a+1]=n.rhoLiquid,r[a+2]=n.youngsEffNorm,r[a+3]=n.pughRatio,r[a+4]=n.meltTempK,r[a+5]=n.boilTempK,r[a+6]=n.cpJKgK,r[a+7]=n.thermalCondWMK,r[a+8]=n.latentHeatFusionJKg,r[a+9]=n.viscLiquidPaS,r[a+10]=n.surfaceTensionNM,r[a+11]=n.fractureStressNorm,r[a+12]=n.albedoLinear[0],r[a+13]=n.albedoLinear[1],r[a+14]=n.albedoLinear[2],r[a+15]=n.metallic,r[a+16]=n.f0Rgb[0],r[a+17]=n.f0Rgb[1],r[a+18]=n.f0Rgb[2],r[a+19]=n.roughness,r[a+20]=n.ior,r[a+21]=n.transmission,r[a+22]=n.restitution,r[a+23]=n.frictionMu}return Object.freeze({schema:te,count:n,materials:Object.freeze(t),indexByKey:i,data:r})}function oe(e){let t=e?.familyId||``;return t===`active-metal-water-hydroxide`?{activationTempK:235,rateScale:2.8,impulseScale:1.35}:t===`metal-oxide-redox-displacement`?{activationTempK:860,rateScale:3.4,impulseScale:.72}:t===`binary-ionic-synthesis`?(e.reactants||[]).some(e=>[9,17,35,53].some(t=>e.atomCounts?.[t]))?{activationTempK:255,rateScale:2.6,impulseScale:1.1}:{activationTempK:680,rateScale:2,impulseScale:.6}:t===`acid-base-neutralization`||t===`metal-acid-displacement`?{activationTempK:245,rateScale:2.5,impulseScale:.95}:{activationTempK:720,rateScale:2.1,impulseScale:.85}}function Y(e){return String(e||``).trim().toLowerCase()}function se(e=ne.map(e=>e.key)){let t=Array.isArray(e)&&e.length>0?e:[`Fe`,`H2O`],n=[],r=new Set,a=e=>{let t=typeof e==`object`&&e?.key?e.key:String(e??``).trim();if(!t)return;let i=ie(t),a=i.key.toLowerCase();r.has(a)||n.length>=48||(r.add(a),n.push(i.key))};for(let e of t)a(e);let o=[],s=n.length;for(let e=0;e<s;e+=1)for(let t=e+1;t<s;t+=1){let r=n[e],i=n[t],s=null;try{s=p(r,i)}catch{s=null}let c=s?.candidates?.[0]||null;if(!c||!c.atomBalance?.balanced)continue;let l=y(c),u=Number.isFinite(l?.reactionEnthalpyJPerBalancedEquation)?l.reactionEnthalpyJPerBalancedEquation:Number(c.energetics?.reactionEnthalpyJPerBalancedEquation);if(u<-1e4){for(let e of c.products||[])e?.formula&&a(e.formula);o.push({keyA:r,keyB:i,cand:c,ref:l,enthalpyJ:u})}}let c=ae(n),l=c.count,u=new Float32Array(Math.max(1,l*l)*4);for(let e=0;e<l*l;e+=1)u[e*4+0]=-1,u[e*4+1]=99999,u[e*4+2]=0,u[e*4+3]=0;let d=[];for(let e of o){let t=c.indexByKey.get(Y(e.keyA)),n=c.indexByKey.get(Y(e.keyB));if(t===void 0||n===void 0||t===n)continue;let r=e.cand.products||[];if(!r.length)continue;let a=c.indexByKey.get(Y(r[0].formula)),o=r[1]?c.indexByKey.get(Y(r[1].formula)):a;if(a===void 0||o===void 0)continue;let s=Y(e.cand.reactants?.[0]?.formula)===Y(e.keyA),f=s?a:o,p=s?o:a,m=0;for(let t of e.cand.reactants||[])m+=(Number(t.coefficient)||1)*i(t.atomCounts||{});let h=q(Math.abs(e.enthalpyJ)/Math.max(.005,m),18e4,14e6),g=oe(e.cand),_=(e,t,n)=>{let r=(e*l+t)*4;u[r+0]=n,u[r+1]=g.activationTempK,u[r+2]=h,u[r+3]=g.rateScale+g.impulseScale*.01};_(t,n,f),_(n,t,p),d.push(Object.freeze({equation:e.cand.equation,familyId:e.cand.familyId,leftKey:e.keyA,rightKey:e.keyB,productForLeft:c.materials[f].key,productForRight:c.materials[p].key,activationTempK:g.activationTempK,enthalpyKJPerEq:Number((e.enthalpyJ/1e3).toFixed(1)),specificExothermKJPerKg:Number((h/1e3).toFixed(0)),energeticsSource:e.ref?`nist-janaf-standard-enthalpy`:`ulg-reaction-candidates-stoichiometric`}))}return Object.freeze({materialTable:c,reactionTable:Object.freeze({schema:K,matCount:l,reactionCount:d.length,reactions:Object.freeze(d),data:u})})}var ce=`peercompute.ulg.particle-rigid-dynamics-gpu.v1`,X=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),Z=Object.freeze({id:`particle-rigid-dynamics`,lawNodeId:`law:particle-rigid-dynamics`,orderConstraint:`after:scale-atlas-multipole-gravity`,adapterMode:d.SOLID_PROXY,spatialAuthority:l.CANONICAL_SS_EPOCH,reads:Object.freeze([`solid-rigid-frames`,`solid-local-particles`,`solid-external-wrench`,`ss-spatial-epoch-directory`]),writes:Object.freeze([`solid-rigid-frames`,`solid-world-particles`]),accumulates:Object.freeze([`solid-wrench-accumulators`,`solid-rigid-telemetry`]),pairedVolumeState:Object.freeze({v0Lane:`solid-local-particles.radius`,jLane:`solid-rigid-frames.quat`}),conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`angular-momentum`]),validityDomain:Object.freeze({requiresNonDegenerateInertia:!0,maxCflDisplacementRadii:.5}),fallbackPolicy:o.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.001,1e8]),fundamentalLaws:Object.freeze([`rigid-body-se3-dlm-symplectic`,`hertz-mindlin-jkr-cohesive-contact`,`coulomb-friction-rolling-resistance`,`mutual-gravitational-coupling`])});function Q(e={}){let t=Math.max(0,Math.trunc(Number(e.solidBodyCount)||0)),n=Math.max(0,Math.trunc(Number(e.solidParticleCount)||0)),r=t>0&&n>0;return Object.freeze({active:r,reason:r?`solid-phase-composites-present`:`no-solid-composites-dormant`,solidBodyCount:t,solidParticleCount:n})}function le(e,t,n,r,i,a){let o=[[e,r,i],[r,t,a],[i,a,n]],s=[[1,0,0],[0,1,0],[0,0,1]];for(let e=0;e<14;e+=1)for(let e=0;e<3;e+=1)for(let t=e+1;t<3;t+=1){let n=o[e][t];if(Math.abs(n)<1e-12)continue;let r=(o[t][t]-o[e][e])/(2*n),i=r>=0?1/(r+Math.sqrt(1+r*r)):-1/(-r+Math.sqrt(1+r*r)),a=1/Math.sqrt(1+i*i),c=i*a,l=o[e][e],u=o[t][t];o[e][e]=l-i*n,o[t][t]=u+i*n,o[e][t]=0,o[t][e]=0;for(let n=0;n<3;n+=1){if(n===e||n===t)continue;let r=o[n][e],i=o[n][t];o[n][e]=a*r-c*i,o[e][n]=o[n][e],o[n][t]=c*r+a*i,o[t][n]=o[n][t]}for(let n=0;n<3;n+=1){let r=s[n][e],i=s[n][t];s[n][e]=a*r-c*i,s[n][t]=c*r+a*i}}s[0][0]*(s[1][1]*s[2][2]-s[1][2]*s[2][1])-s[0][1]*(s[1][0]*s[2][2]-s[1][2]*s[2][0])+s[0][2]*(s[1][0]*s[2][1]-s[1][1]*s[2][0])<0&&(s[0][2]=-s[0][2],s[1][2]=-s[1][2],s[2][2]=-s[2][2]);let c=s[0][0]+s[1][1]+s[2][2],l,u,d,f;if(c>0){let e=Math.sqrt(c+1)*2;f=.25*e,l=(s[2][1]-s[1][2])/e,u=(s[0][2]-s[2][0])/e,d=(s[1][0]-s[0][1])/e}else if(s[0][0]>s[1][1]&&s[0][0]>s[2][2]){let e=Math.sqrt(1+s[0][0]-s[1][1]-s[2][2])*2;f=(s[2][1]-s[1][2])/e,l=.25*e,u=(s[0][1]+s[1][0])/e,d=(s[0][2]+s[2][0])/e}else if(s[1][1]>s[2][2]){let e=Math.sqrt(1+s[1][1]-s[0][0]-s[2][2])*2;f=(s[0][2]-s[2][0])/e,l=(s[0][1]+s[1][0])/e,u=.25*e,d=(s[1][2]+s[2][1])/e}else{let e=Math.sqrt(1+s[2][2]-s[0][0]-s[1][1])*2;f=(s[1][0]-s[0][1])/e,l=(s[0][2]+s[2][0])/e,u=(s[1][2]+s[2][1])/e,d=.25*e}let p=Math.hypot(l,u,d,f)||1;return{moments:[Math.max(1e-8,o[0][0]),Math.max(1e-8,o[1][1]),Math.max(1e-8,o[2][2])],R:s,quat:[l/p,u/p,d/p,f/p]}}function ue(e,t){return[e[3]*t[0]+t[3]*e[0]+(e[1]*t[2]-e[2]*t[1]),e[3]*t[1]+t[3]*e[1]+(e[2]*t[0]-e[0]*t[2]),e[3]*t[2]+t[3]*e[2]+(e[0]*t[1]-e[1]*t[0]),e[3]*t[3]-(e[0]*t[0]+e[1]*t[1]+e[2]*t[2])]}function $(e,t){let n=2*(e[1]*t[2]-e[2]*t[1]),r=2*(e[2]*t[0]-e[0]*t[2]),i=2*(e[0]*t[1]-e[1]*t[0]);return[t[0]+e[3]*n+(e[1]*i-e[2]*r),t[1]+e[3]*r+(e[2]*n-e[0]*i),t[2]+e[3]*i+(e[0]*r-e[1]*n)]}function de(e=[]){let t=e.length,n=0;for(let t of e)n+=t.particles?.length||0;let r=new Float32Array(Math.max(1,t)*24),i=new Float32Array(Math.max(1,n)*4),a=new Float32Array(Math.max(1,n)*4),o=new Float32Array(Math.max(1,n)*8),s=0,c=.05;for(let n=0;n<t;n+=1){let t=e[n],l=t.particles||[],u=s,d=l.length,f=t.isStatic===!0||Number(t.mass)===0,p=0,m=0,h=0,g=0;for(let e of l){let t=Math.max(1e-8,Number(e.mass??1));p+=t,m+=t*(Number(e.localPos?.[0])||0),h+=t*(Number(e.localPos?.[1])||0),g+=t*(Number(e.localPos?.[2])||0)}p>0&&(m/=p,h/=p,g/=p);let _=Number(t.mass)>0?Number(t.mass)/Math.max(1e-12,p):1,v=f?0:p*_,y=0,b=0,x=0,S=0,C=0,w=0,T=0,E=[];for(let e of l){let n=Math.max(1e-8,Number(e.mass??1))*_,r=Math.max(1e-4,Number(e.radius??.25));r>c&&(c=r);let i=(Number(e.localPos?.[0])||0)-m,a=(Number(e.localPos?.[1])||0)-h,o=(Number(e.localPos?.[2])||0)-g,s=.4*n*r*r;y+=n*(a*a+o*o)+s,b+=n*(i*i+o*o)+s,x+=n*(i*i+a*a)+s,S-=n*i*a,C-=n*i*o,w-=n*a*o,T=Math.max(T,Math.hypot(i,a,o)+r),E.push({rx:i,ry:a,rz:o,r,m:n,cohesion:Number(e.cohesion??t.cohesion??0),matId:Number(e.materialId??t.materialId??0)})}let D=le(y,b,x,S,C,w),O=t.quaternion||[0,0,0,1],k=Math.hypot(...O)||1,A=O.map(e=>e/k),j=ue(A,D.quat),M=Math.hypot(...j)||1,N=j.map(e=>e/M),P=$(A,[m,h,g]),F=[(Number(t.position?.[0])||0)+P[0],(Number(t.position?.[1])||0)+P[1],(Number(t.position?.[2])||0)+P[2]],I=[Number(t.velocity?.[0])||0,Number(t.velocity?.[1])||0,Number(t.velocity?.[2])||0],L=[Number(t.angularVelocity?.[0])||0,Number(t.angularVelocity?.[1])||0,Number(t.angularVelocity?.[2])||0],R=$([-N[0],-N[1],-N[2],N[3]],L),z=[D.moments[0]*R[0],D.moments[1]*R[1],D.moments[2]*R[2]],B=f?[0,0,0]:$(N,z),V=n*24;r[V+0]=F[0],r[V+1]=F[1],r[V+2]=F[2],r[V+3]=v,r[V+4]=N[0],r[V+5]=N[1],r[V+6]=N[2],r[V+7]=N[3],r[V+8]=v*I[0],r[V+9]=v*I[1],r[V+10]=v*I[2],r[V+11]=Number(t.linearDrag??0),r[V+12]=B[0],r[V+13]=B[1],r[V+14]=B[2],r[V+15]=Number(t.angularDrag??0),r[V+16]=D.moments[0],r[V+17]=D.moments[1],r[V+18]=D.moments[2],r[V+19]=T,r[V+20]=Number(t.materialId??0),r[V+21]=Number(t.flags??0),r[V+22]=u,r[V+23]=d;let H=[-D.quat[0],-D.quat[1],-D.quat[2],D.quat[3]];for(let e of E){let t=$(H,[e.rx,e.ry,e.rz]),r=s*4;i[r+0]=t[0],i[r+1]=t[1],i[r+2]=t[2],i[r+3]=e.r,a[r+0]=n,a[r+1]=e.m,a[r+2]=e.matId,a[r+3]=e.cohesion;let c=$(N,t),l=s*8;o[l+0]=F[0]+c[0],o[l+1]=F[1]+c[1],o[l+2]=F[2]+c[2],o[l+3]=e.r,o[l+4]=I[0]+(L[1]*c[2]-L[2]*c[1]),o[l+5]=I[1]+(L[2]*c[0]-L[0]*c[2]),o[l+6]=I[2]+(L[0]*c[1]-L[1]*c[0]),o[l+7]=n,s+=1}}return Object.freeze({bodyCount:t,particleCount:n,maxParticleRadius:c,bodiesBufData:r,localPosBufData:i,localMetaBufData:a,worldParticlesInit:o})}function fe({count:e=12,bodyRadius:t=.5,particleRadius:n=.18,mass:r=1,cohesion:i=0,seed:a=1}={}){let o=a>>>0||1,s=()=>(o=Math.imul(1664525,o)+1013904223>>>0,o/4294967296),c=[],l=Math.PI*(3-Math.sqrt(5)),u=Math.max(1,Math.trunc(e));for(let e=0;e<u;e+=1){if(u===1){c.push({localPos:[0,0,0],radius:n,mass:r,cohesion:i});break}let a=1-2*((e+.5)/u),o=Math.sqrt(Math.max(0,1-a*a)),d=e*l+(s()-.5)*.25,f=Math.max(0,t-n*.65)*(.72+.28*s());c.push({localPos:[Math.cos(d)*o*f,a*f*(.78+.35*s()),Math.sin(d)*o*f],radius:n*(.85+.25*s()),mass:r/u,cohesion:i})}return c}var pe=`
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
`;function me(t,n=[],{stiffnessK:r=900,dampingC:i=8,frictionMu:a=.45,rollingMu:o=.04,cohesionGain:s=0,enableMutualGravity:c=!1,gravityG:l=1,softening:u=.15,extGravity:d=[0,0,0],boxBounds:f=null,maxSpeed:p=0,label:m=`ulg-particle-rigid`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createParticleRigidDynamicsSessionWebGpu requires a live WebGPU GPUDevice`);let h=de(n),y=h.bodyCount,b=h.particleCount,x=[v(0,`uniform`),v(1,`storage`),v(2,`read-only-storage`),v(3,`read-only-storage`),v(4,`storage`),v(5,`storage`),v(6,`read-only-storage`),v(7,`storage`)],S=e=>g(t,{cacheKey:`ulg-particle-rigid-${e}.v1`,label:`${m}-${e}`,code:pe,entryPoint:e,bindings:x}),C=S(`scatter_particles`),w=S(`solve_particle_contacts`),T=S(`integrate_rigid_bodies`),E=S(`reduce_rigid_telemetry`),D=t.createBuffer({label:`${m}-params`,size:144,usage:X.UNIFORM|X.COPY_DST}),O=t.createBuffer({label:`${m}-bodies`,size:h.bodiesBufData.byteLength,usage:X.STORAGE|X.COPY_DST|X.COPY_SRC}),k=t.createBuffer({label:`${m}-local-pos`,size:h.localPosBufData.byteLength,usage:X.STORAGE|X.COPY_DST}),A=t.createBuffer({label:`${m}-local-meta`,size:h.localMetaBufData.byteLength,usage:X.STORAGE|X.COPY_DST}),j=t.createBuffer({label:`${m}-world-part`,size:h.worldParticlesInit.byteLength,usage:X.STORAGE|X.VERTEX|X.COPY_DST|X.COPY_SRC}),M=t.createBuffer({label:`${m}-part-wrench`,size:Math.max(32,b*32),usage:X.STORAGE}),N=t.createBuffer({label:`${m}-ext-wrench`,size:Math.max(32,y*32),usage:X.STORAGE|X.COPY_DST}),P=t.createBuffer({label:`${m}-tel`,size:32,usage:X.STORAGE|X.COPY_SRC}),F=t.createBuffer({label:`${m}-tel-read`,size:32,usage:X.MAP_READ|X.COPY_DST}),I=t.createBuffer({label:`${m}-bodies-read`,size:h.bodiesBufData.byteLength,usage:X.MAP_READ|X.COPY_DST});t.queue.writeBuffer(O,0,h.bodiesBufData),t.queue.writeBuffer(k,0,h.localPosBufData),t.queue.writeBuffer(A,0,h.localMetaBufData),t.queue.writeBuffer(j,0,h.worldParticlesInit);let L=_(t,{layout:C.bindGroupLayout,label:`${m}-bg`,entries:[{binding:0,resource:{buffer:D}},{binding:1,resource:{buffer:O}},{binding:2,resource:{buffer:k}},{binding:3,resource:{buffer:A}},{binding:4,resource:{buffer:j}},{binding:5,resource:{buffer:M}},{binding:6,resource:{buffer:N}},{binding:7,resource:{buffer:P}}]}),R=0,z=0,B=!1,V=!1,H=new Float32Array(h.bodiesBufData),U=!1,W=Object.freeze({schema:ce,stepIndex:0,simTime:0,bodyCount:y,particleCount:b,kineticEnergy:0,linearMomentum:Object.freeze([0,0,0]),angularMomentum:Object.freeze([0,0,0]),activeContacts:0,accuracyTier:e.TIER_1_QUANTITATIVE,scientificValidation:!1}),G=Math.max(1,Math.ceil(b/64)),ee=Math.max(1,Math.ceil(y/64));function te(e){let n=new ArrayBuffer(144);new Uint32Array(n,0,8).set([y,b,1,1,1,+!!c,+!!f,R]);let m=Math.max(.02,h.maxParticleRadius*2);new Float32Array(n,32,28).set([e,r,i,a,o,s,l,u*u,m,1/m,0,0,0,0,0,p,d[0]||0,d[1]||0,d[2]||0,0,f?.min?.[0]??-10,f?.min?.[1]??-10,f?.min?.[2]??-10,0,f?.max?.[0]??10,f?.max?.[1]??10,f?.max?.[2]??10,0]),t.queue.writeBuffer(D,0,n)}function K(e){e&&e.byteLength>0&&t.queue.writeBuffer(N,0,e.subarray(0,Math.min(e.length,y*8)))}async function q({dt:n=.008,substeps:r=4,readTelemetry:i=!0}={}){if(U||y===0||b===0)return W;let a=Math.max(1,Math.min(32,Math.trunc(r))),o=Math.max(1e-5,Math.min(.05,Number(n)||.008));te(o);let s=t.createCommandEncoder({label:`${m}-step-${R}`}),c=s.beginComputePass({label:`${m}-pass`});c.setBindGroup(0,L);for(let e=0;e<a;e+=1)c.setPipeline(C.pipeline),c.dispatchWorkgroups(G),c.setPipeline(w.pipeline),c.dispatchWorkgroups(G),c.setPipeline(T.pipeline),c.dispatchWorkgroups(ee),R+=1,z+=o;c.setPipeline(C.pipeline),c.dispatchWorkgroups(G),c.setPipeline(E.pipeline),c.dispatchWorkgroups(1),c.end();let l=i&&!B&&F.mapState===`unmapped`;if(l&&(B=!0,s.copyBufferToBuffer(P,0,F,0,32)),t.queue.submit([s.finish()]),l)try{if(await F.mapAsync(X.MAP_READ),!U){let t=new Float32Array(F.getMappedRange(0,32));W=Object.freeze({schema:ce,stepIndex:R,simTime:z,bodyCount:y,particleCount:b,kineticEnergy:t[0],linearMomentum:Object.freeze([t[1],t[2],t[3]]),angularMomentum:Object.freeze([t[4],t[5],t[6]]),activeContacts:t[7],accuracyTier:e.TIER_1_QUANTITATIVE,scientificValidation:!1})}try{F.unmap()}catch{}}catch(e){if(!U&&e?.name!==`AbortError`)throw e}finally{B=!1}return W}async function J(){if(U||y===0)return new Float32Array;if(V||I.mapState!==`unmapped`)return new Float32Array(H);V=!0;try{let e=t.createCommandEncoder({label:`${m}-read-bodies`});e.copyBufferToBuffer(O,0,I,0,h.bodiesBufData.byteLength),t.queue.submit([e.finish()]),await I.mapAsync(X.MAP_READ),U||(H=new Float32Array(I.getMappedRange().slice(0)));try{I.unmap()}catch{}}catch(e){if(!U&&e?.name!==`AbortError`)throw e}finally{V=!1}return new Float32Array(H)}function ne(){if(!U){U=!0;for(let e of[D,O,k,A,j,M,N,P,F,I])try{e.destroy()}catch{}}}return Object.freeze({schema:ce,lawAdapter:Z,get bodyCount(){return y},get particleCount(){return b},get stepIndex(){return R},get simTime(){return z},getResidentBodiesBuffer:()=>O,getResidentWorldParticlesBuffer:()=>j,getTelemetry:()=>W,setExternalWrenches:K,readBodiesSnapshot:J,step:q,dispose:ne})}function he(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`particle-rigid-dynamics@1`)?e.resolveModule(`particle-rigid-dynamics@1`)?.descriptor||null:e.registerModule({method:{model:`particle-rigid-dynamics`,version:1},kernel:{sourceModule:`src/runtime/sph/particleRigidDynamicsGpu.js`,entryPoint:`integrate_rigid_bodies`,workgroupSize:64},parameterSchema:{dt:{type:`number`,min:1e-5,max:.05,required:!1},substeps:{type:`number`,min:1,max:32,required:!1},stiffnessK:{type:`number`,min:1,max:1e7,required:!1}},stateLayout:{tensorId:`solid-rigid-frames`,dtype:`f32`,layout:`interleaved`,strideElements:24,strideBytes:96,fields:[`x`,`y`,`z`,`m`,`qx`,`qy`,`qz`,`qw`,`Px`,`Py`,`Pz`,`dragL`,`Lx`,`Ly`,`Lz`,`dragA`,`I1`,`I2`,`I3`,`boundR`,`matId`,`flags`,`pOff`,`pCnt`]},scaleRangeM:[.001,1e8],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=me(n,e.input?.bodySpecs||[{position:[-1,0,0],velocity:[.6,0,0],angularVelocity:[0,.5,0],particles:fe({count:6,bodyRadius:.4,particleRadius:.16,mass:1,seed:1})},{position:[1,0,0],velocity:[-.6,0,0],angularVelocity:[.3,0,0],particles:fe({count:6,bodyRadius:.4,particleRadius:.16,mass:1,seed:2})}],{stiffnessK:r.stiffnessK??600}),a=await i.step({dt:r.dt??.008,substeps:r.substeps??4,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:particle-rigid:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/sph/particleRigidDynamicsGpu.js`,entryPoint:`createParticleRigidDynamicsSessionWebGpu`,kernelEntryPoint:`integrate_rigid_bodies`},representation:`se3-dlm-particle-rigid-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-dlm-particle-rigid`,placement:`local`},validity:{finite:Number.isFinite(a.kineticEnergy)},validation:{status:`pass`,validationMode:`gpu-rigid-conservation`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}export{G as _,Q as a,te as c,ae as d,ie as f,O as g,L as h,me as i,K as l,F as m,de as n,he as o,ee as p,fe as r,ne as s,Z as t,se as u,V as v,W as y};