import"./peercomputeCore-D92Vyha_.js";import{Ua as e,na as t}from"./src-Chs76gOh.js";import{a as n,c as r,d as i,n as a,r as o,s}from"./canonicalMaterialLookup-DLcnwq7z.js";import{H as c,Pt as l,U as u,Ut as d,V as f,_t as p,bt as m,xt as h}from"./reactionCandidates-tIkP-FpV.js";import{g,h as _,m as v}from"./webgpuComputeLayout-CHUyeeFd.js";import{i as y,r as b,s as x}from"./materialPbrOpticsBridge-BI0K8A36.js";import{c as S,o as C}from"./materialDynamicsBank-V1UqGdLe.js";import{i as w}from"./webgpuCompat-Cd24itW3.js";var T=`ulg.material.engineering-homogenized.v1`,E=8.314462618,D=1380649e-29,O=1054571817e-43,k=1602176634e-28,A=602214076e15,j=2.443e-8,M=2067833848e-24;Object.freeze([650,550,450]);var N=Object.freeze([1239.84193/650,1239.84193/550,1239.84193/450]);function P(e,t,n){return Math.max(t,Math.min(n,Number.isFinite(e)?e:t))}function F(...e){for(let t of e){let e=Number(t);if(Number.isFinite(e)&&e>0)return e}return null}function I(e){let t=Math.max(1,Number(e)||1.48),n=(t-1)/(t+1);return P(n*n,.015,.35)}var L=Object.freeze({1:1,3:1,4:2,5:3,6:4,7:5,8:6,9:7,11:1,12:2,13:3,14:4,19:1,20:2,22:4,24:6,26:8,27:9,28:10,29:1,30:2,39:3,40:4,41:5,42:6,50:4,56:2,74:6,90:4,92:6}),R=Object.freeze({Cu:Object.freeze({id:`Cu`,formula:`Cu`,name:`OFHC Electrolytic Copper (Cu)`,composition:Object.freeze({Cu:1}),bondClass:`metallic`,surfaceFinish:`machined`}),Fe:Object.freeze({id:`Fe`,formula:`Fe`,name:`Pure Alpha Iron (Fe)`,composition:Object.freeze({Fe:1}),bondClass:`metallic`,surfaceFinish:`machined`}),W:Object.freeze({id:`W`,formula:`W`,name:`Tungsten Armor (W)`,composition:Object.freeze({W:1}),bondClass:`metallic`,surfaceFinish:`machined`}),Be:Object.freeze({id:`Be`,formula:`Be`,name:`Beryllium First Wall (Be)`,composition:Object.freeze({Be:1}),bondClass:`metallic`,surfaceFinish:`machined`}),Nb:Object.freeze({id:`Nb`,formula:`Nb`,name:`Pure Niobium RF Cavity (Nb)`,composition:Object.freeze({Nb:1}),bondClass:`metallic`,surfaceFinish:`polished`,superconductorClass:`bcs-element`}),Zr:Object.freeze({id:`Zr`,formula:`Zr`,name:`Pure Zirconium (Zr)`,composition:Object.freeze({Zr:1}),bondClass:`metallic`,surfaceFinish:`machined`}),Ni:Object.freeze({id:`Ni`,formula:`Ni`,name:`Pure Nickel (Ni)`,composition:Object.freeze({Ni:1}),bondClass:`metallic`,surfaceFinish:`machined`}),C_graphite:Object.freeze({id:`C_graphite`,formula:`C`,name:`Nuclear Graphite Moderator (C)`,composition:Object.freeze({C:1}),bondClass:`graphite-semimetal`,surfaceFinish:`matte-graphite`}),C_coal:Object.freeze({id:`C_coal`,formula:`C`,name:`Bituminous Anzin Steam Coal (C)`,composition:Object.freeze({C:.92,H:.06,O:.02}),bondClass:`graphite-semimetal`,surfaceFinish:`matte-coal`}),H2O:Object.freeze({id:`H2O`,formula:`H2O`,name:`Pressurized Water & Steam (H₂O)`,composition:Object.freeze({H2O:1}),bondClass:`fluid`,surfaceFinish:`liquid`}),H2O_steam:Object.freeze({id:`H2O_steam`,formula:`H2O`,name:`Saturated / Superheated Steam (H₂O)`,composition:Object.freeze({H2O:1}),bondClass:`vapor-mie`,surfaceFinish:`liquid`}),Fe97Ni3:Object.freeze({id:`Fe97Ni3`,formula:`Fe96.5Ni3C0.5`,name:`Chapelon Nickel-Steel Boiler & Rods (Fe-3%Ni-0.5%C)`,composition:Object.freeze({Fe:.965,Ni:.03,C:.005}),bondClass:`metallic-alloy`,surfaceFinish:`machined`}),Fe70Cr19Ni11:Object.freeze({id:`Fe70Cr19Ni11`,formula:`Fe70Cr19Ni11`,name:`Austenitic 304/316 Reactor Stainless Steel`,composition:Object.freeze({Fe:.7,Cr:.19,Ni:.11}),bondClass:`metallic-alloy`,surfaceFinish:`brushed-steel`}),Cu70Zn30:Object.freeze({id:`Cu70Zn30`,formula:`Cu70Zn30`,name:`Cartridge Brass Boiler Trim & Fittings (Cu-30%Zn)`,composition:Object.freeze({Cu:.7,Zn:.3}),bondClass:`metallic-alloy`,surfaceFinish:`polished-brass`,opticalBandShift:`hume-rothery-cu`}),Cu90Sn10:Object.freeze({id:`Cu90Sn10`,formula:`Cu90Sn10`,name:`Phosphor Bronze Journal Bearings (Cu-10%Sn)`,composition:Object.freeze({Cu:.9,Sn:.1}),bondClass:`metallic-alloy`,surfaceFinish:`machined`,opticalBandShift:`hume-rothery-cu`}),Ni71Mo16Cr7Fe5:Object.freeze({id:`Ni71Mo16Cr7Fe5`,formula:`Ni71Mo16Cr7Fe5`,name:`Hastelloy-N Molten-Salt Superalloy (Ni-16%Mo-7%Cr-5%Fe)`,composition:Object.freeze({Ni:.71,Mo:.16,Cr:.07,Fe:.06}),bondClass:`metallic-alloy`,surfaceFinish:`machined`}),Zr97_5Nb2_5:Object.freeze({id:`Zr97_5Nb2_5`,formula:`Zr97.5Nb2.5`,name:`RBMK Zircaloy Pressure Tube (Zr-2.5%Nb)`,composition:Object.freeze({Zr:.975,Nb:.025}),bondClass:`metallic-alloy`,surfaceFinish:`machined`}),Nb3Sn:Object.freeze({id:`Nb3Sn`,formula:`Nb3Sn`,name:`A15 Niobium-Tin Superconductor (Nb₃Sn)`,composition:Object.freeze({Nb:.75,Sn:.25}),bondClass:`metallic-alloy`,surfaceFinish:`machined`,superconductorClass:`a15-intermetallic`}),NbTi:Object.freeze({id:`NbTi`,formula:`NbTi`,name:`Niobium-Titanium Superconductor (Nb-50%Ti)`,composition:Object.freeze({Nb:.5,Ti:.5}),bondClass:`metallic-alloy`,surfaceFinish:`machined`,superconductorClass:`bcc-alloy-sc`}),REBCO:Object.freeze({id:`REBCO`,formula:`YBa2Cu3O7`,name:`High-Field Cuprate HTS Tape (YBa₂Cu₃O₇)`,composition:Object.freeze({Y:1/13,Ba:2/13,Cu:3/13,O:7/13}),bondClass:`cuprate-ceramic`,surfaceFinish:`machined`,superconductorClass:`cuprate-hts`}),UO2:Object.freeze({id:`UO2`,formula:`UO2`,name:`Uranium Dioxide Sintered Fuel (UO₂)`,composition:Object.freeze({U:1/3,O:2/3}),bondClass:`fluorite-oxide-fuel`,surfaceFinish:`ceramic`}),B4C:Object.freeze({id:`B4C`,formula:`B4C`,name:`Boron Carbide Neutron Absorber (B₄C)`,composition:Object.freeze({B:.8,C:.2}),bondClass:`covalent-carbide`,surfaceFinish:`ceramic`}),FLiBe:Object.freeze({id:`FLiBe`,formula:`Li2BeF4`,name:`Eutectic Molten Salt FLiBe (2LiF·BeF₂)`,composition:Object.freeze({Li:2/7,Be:1/7,F:4/7}),bondClass:`ionic-eutectic-salt`,surfaceFinish:`crystal`}),Fe3O4:Object.freeze({id:`Fe3O4`,formula:`Fe3O4`,name:`Magnetite-Blackened Wrought Iron (Fe₃O₄/Fe)`,composition:Object.freeze({Fe3O4:.72,Fe:.28}),bondClass:`oxide-enamel`,surfaceFinish:`blackened-iron`,opticalChromophore:`magnetite-ivct`}),Fe2O3_enamel:Object.freeze({id:`Fe2O3_enamel`,formula:`Fe2O3`,name:`Hematite Iron-Oxide Crimson Enamel (Fe₂O₃)`,composition:Object.freeze({Fe2O3:.82,Fe:.18}),bondClass:`oxide-enamel`,surfaceFinish:`enamel`,opticalChromophore:`hematite-ct`}),Cr2O3_enamel:Object.freeze({id:`Cr2O3_enamel`,formula:`Cr2O3`,name:`SNCF Vert Châtillon Chromium-Oxide Enamel (Cr₂O₃)`,composition:Object.freeze({Cr:.4,O:.6}),bondClass:`oxide-enamel`,surfaceFinish:`gloss-enamel`,opticalChromophore:`cr3-octahedral`}),CoAl2O4_enamel:Object.freeze({id:`CoAl2O4_enamel`,formula:`CoAl2O4`,name:`Cobalt Aluminate Cryostat/Pump Enamel (CoAl₂O₄)`,composition:Object.freeze({Co:1/7,Al:2/7,O:4/7}),bondClass:`oxide-enamel`,surfaceFinish:`enamel`,opticalChromophore:`co2-tetrahedral`}),FeOOH_enamel:Object.freeze({id:`FeOOH_enamel`,formula:`FeOOH`,name:`Goethite Yellow-Ochre Bridge Crane Enamel (FeOOH)`,composition:Object.freeze({Fe2O3:.55,H2O:.45}),bondClass:`oxide-enamel`,surfaceFinish:`enamel`,opticalChromophore:`goethite-ochre`}),Firebrick:Object.freeze({id:`Firebrick`,formula:`Al2O3·2SiO2`,name:`Aluminosilicate Firebox Grate & Arch (Al₂O₃·2SiO₂)`,composition:Object.freeze({Al2O3:.35,SiO2:.45,C:.2}),bondClass:`ceramic-mineral`,surfaceFinish:`rough-stone`,opticalChromophore:`soot-aluminosilicate`}),Concrete:Object.freeze({id:`Concrete`,formula:`SiO2·CaO·Al2O3`,name:`Reinforced Silicate Reactor Concrete Vault`,composition:Object.freeze({SiO2:.68,Ca:.2,Al2O3:.12}),bondClass:`ceramic-mineral`,surfaceFinish:`concrete`,opticalChromophore:`silicate-concrete`}),Ballast:Object.freeze({id:`Ballast`,formula:`SiO2·Al2O3·Fe3O4`,name:`Crushed Granite/Quartzite Mainline Ballast`,composition:Object.freeze({SiO2:.65,Al2O3:.2,Fe3O4:.15}),bondClass:`ceramic-mineral`,surfaceFinish:`rough-stone`,opticalChromophore:`granite-ballast`}),SerpentiniteSteel:Object.freeze({id:`SerpentiniteSteel`,formula:`Fe·Mg3Si2O5`,name:`Elena Shield Steel-Serpentinite Composite`,composition:Object.freeze({Fe:.58,MgO:.24,SiO2:.18}),bondClass:`metallic-composite`,surfaceFinish:`brushed-steel`}),CreosoteOak:Object.freeze({id:`CreosoteOak`,formula:`C6H10O5`,name:`Creosote-Treated Oak Railway Crossties`,composition:Object.freeze({C:.52,H:.32,O:.16}),bondClass:`organic-char`,surfaceFinish:`wood`,opticalChromophore:`lignin-creosote`}),GraphiteDisplacer:Object.freeze({id:`GraphiteDisplacer`,formula:`C·Zr`,name:`Zircaloy-Clad Graphite Displacer Tip (1986)`,composition:Object.freeze({C:.65,Zr:.35}),bondClass:`metallic-composite`,surfaceFinish:`machined`}),TungstenFilament:Object.freeze({id:`TungstenFilament`,formula:`W`,name:`Incandescent Tungsten Headlamp Lens (W)`,composition:Object.freeze({W:.85,SiO2:.15}),bondClass:`metallic-composite`,surfaceFinish:`polished`})}),z=new Map;function B(e){let t=String(e||`Fe`).trim(),i=d(t)||0,c=i>=1&&i<=118,u=C(c?i:t),f=c?n(i):null,p=c?null:o(t),m=c?null:a(t),h=c?f?.atlas:p,g=h?.mechanical||null;h?.thermodynamic;let _=h?.electromagnetic||null,v=(c?f?.bank:m)?.phases?.find(e=>e?.name===`solid`)||null,x=r(c?i:t,{temperatureK:298.15}),S=c?y(i,{phase:`solid`,surfaceFinish:_?.isMetal?`machined`:`crystal`}):b(t,{phase:`solid`,surfaceFinish:`crystal`}),w=c?(l[i-1]||i*2)*.001:s(t).molarMassKgMol,T=c&&(i===1||i===7||i===8||i===9),k=T?P(3*E/Math.max(.001,w),450,2500):u.cpJKgK,M=P(F(F(v?.thermalConductivityWPerMK),_?.isMetal?P(j*x.electricalConductivitySPerM*298.15,4,420):null,u.thermalCondWMK,8),.1,450),N=F(g?.debyeTemperatureK);if(!N){let e=u.rhoSolid/Math.max(.001,w)*A,t=F(g?.soundSpeedTransMPerS,u.bulkSoundSpeedMS*.62,2200);N=P(O/D*Math.cbrt(6*Math.PI*Math.PI*e)*t,45,2200)}return{key:t,Z:c?i:0,isElement:c,isVolatileGasElem:T,molarMassKgMol:w,valence:c&&L[i]||4,crystalStructure:String(g?.crystalStructure||u.crystalStructure||`condensed`).toLowerCase(),latticeConstantA:F(g?.latticeConstantA,3.6),rhoSolid:u.rhoSolid,rhoLiquid:u.rhoLiquid,bulkModulusPa:u.bulkModulusPa,shearModulusPa:u.shearModulusPa,youngsModulusPa:u.youngsModulusPa,cohesiveEv:u.cohesiveEv,meltTempK:u.meltTempK,boilTempK:u.boilTempK,cpJKgK:k,thermalCondWMK:M,latentHeatFusionJKg:u.latentHeatFusionJKg,viscLiquidPaS:u.viscLiquidPaS,surfaceTensionNM:u.surfaceTensionNM,electricalConductivitySPerM:x.electricalConductivitySPerM,electricalResistivityOhmM:x.electricalResistivityOhmM,staticDielectricConstant:x.staticDielectricConstant,magneticSusceptibilitySi:x.magneticSusceptibilitySi,relativePermeability:x.relativePermeability,magneticPhase:x.magneticPhase,curieOrNeelTempK:x.curieOrNeelTempK,isMetal:!!_?.isMetal||S.metallic>=.5,bandGapEv:Number.isFinite(Number(_?.bandGapEv))?Number(_.bandGapEv):_?.isMetal?0:4,fermiEnergyEv:F(_?.fermiEnergyEv,7),dosAtFermi:F(_?.dosAtFermiStatesPerEvAtom,.8),dftUHubbardEv:F(_?.dftUHubbardEv,0)||0,dftUExchangeEv:F(_?.dftUExchangeSplittingEv,0)||0,superconductingTcK:Number.isFinite(Number(_?.superconductingTcK))?Number(_.superconductingTcK):0,debyeTempK:N,pbr:S,dyn:u}}function V(e,t,n){let r=e.bondClass,i=e.surfaceFinish||`machined`;if(e.opticalBandShift===`hume-rothery-cu`){t.find(e=>e.c.key===`Cu`);let e=t.reduce((e,t)=>e+t.x*t.c.valence,0),n=P(Math.max(0,e-1)*.98,0,.42),r=[],a=[],o=[];for(let e=0;e<3;e+=1){let t=m(`Cu`,Math.max(.5,N[e]-n))||{n:.5,k:2.5};r.push(P(t.n,.05,8)),a.push(P(t.k,0,12));let i=h(t);o.push(P(i??.72,.04,.98))}let s=p(e=>{let t=1239.84193/e,r=m(`Cu`,Math.max(.5,t-n));return r?h(r)??.7:.7});return{albedoLinear:[x(s.r),x(s.g),x(s.b)],f0Rgb:o,nRgb:r,kRgb:a,metallic:.94,roughness:i===`polished-brass`?.18:.28,ior:r[1],transmission:0,pbrSource:`gate1-hume-rothery-rigid-band-nk`}}if(e.opticalChromophore){let n=e.opticalChromophore,r=t[0].c,i=P(r.bandGapEv||2.5,.8,10.5),a=F(r.dftUExchangeEv,t.find(e=>e.c.dftUExchangeEv>0)?.c.dftUExchangeEv,1.8),o=F(r.dftUHubbardEv,t.find(e=>e.c.dftUHubbardEv>0)?.c.dftUHubbardEv,4),s,c=.05,l=.42,u=P(r.pbr?.ior||1.65,1.35,2.8);if(n===`hematite-ct`){let e=P(i*.77,1.92,2.05);s=t=>{let n=1239.84193/t;return P(.62*(1-.96*(1/(1+Math.exp(-(n-e)*10.5)))),.02,.68)},c=.14,l=.34,u=2.4}else if(n===`magnetite-ivct`){let e=t.find(e=>e.c.key===`Fe`)?.x||.25;s=e=>P(.048+.014*(1239.84193/e-1.8)*.5,.03,.095),c=P(.22+e*.82,.25,.52),l=.46,u=2.42}else if(n===`cr3-octahedral`){let e=P(1.78+a*.14,1.96,2.08),t=P(2.48+o*.08,2.7,2.86);s=n=>{let r=1239.84193/n,i=Math.exp(-(((r-e)/.24)**2)),a=Math.exp(-(((r-t)/.34)**2));return P((.04+.22*Math.exp(-(((r-2.34)/.22)**2)))*Math.exp(-(2.6*i+3*a)),.014,.26)},c=.16,l=.24,u=2.15}else if(n===`co2-tetrahedral`){let e=P(1.85+a*.11,1.98,2.18);s=t=>{let n=1239.84193/t,r=Math.exp(-(((n-e)/.29)**2));return P(.08+.68*Math.exp(-(((n-2.66)/.45)**2))*(1-.88*r),.03,.78)},c=.26,l=.34,u=1.78}else if(n===`goethite-ochre`){let e=P(i*.94,2.3,2.52);s=t=>{let n=1239.84193/t;return P(.76*(1-.92*(1/(1+Math.exp(-(n-e)*7)))),.04,.82)},c=.22,l=.4,u=2.26}else if(n===`silicate-concrete`){let e=t.find(e=>e.c.key===`SiO2`)?.c.pbr?.ior||1.55;s=e=>P(.36+.07*((e-420)/320),.3,.46),c=.02,l=.88,u=e}else if(n===`granite-ballast`){let e=P(.36*(1-(t.find(e=>e.c.key===`Fe3O4`)?.x||.15)*2.5),.16,.28);s=t=>P(e+.04*((t-440)/300),.14,.3),c=.02,l=.94,u=1.56}else if(n===`soot-aluminosilicate`){let e=P(.24*(1-(t.find(e=>e.c.key===`C`)?.x||.2)*2.6),.07,.15);s=t=>P(e+.03*((t-450)/300),.06,.16),c=.05,l=.88,u=1.65}else s=e=>P(.065+.125*P((e-410)/310,0,1)**1.5,.05,.22),c=0,l=.88,u=1.53;let d=p(s),f=[x(d.r),x(d.g),x(d.b)],m=I(u);return{albedoLinear:f,f0Rgb:c>.35?[P(m+c*.24,.04,.45),P(m+c*.26,.04,.48),P(m+c*.28,.04,.5)]:[m,m,m],nRgb:[u,u,u],kRgb:[.02,.02,.02],metallic:c,roughness:l,ior:u,transmission:0,pbrSource:`gate1-2-cie1931-kubelka-munk:${n}`}}if(r===`graphite-semimetal`){let e=i===`matte-coal`,n=P(t[0].c.pbr?.ior||2.4,1.8,2.7),r=e?.06:.13,a=p(e=>r*(.94+.12*((700-e)/320))),o=[x(a.r),x(a.g),x(a.b)],s=P(I(n)*(e?.45:.72),.04,.18);return{albedoLinear:o,f0Rgb:[s*.96,s,s*1.08],nRgb:[n,n,n],kRgb:[.65,.65,.65],metallic:e?.08:.26,roughness:e?.82:.6,ior:n,transmission:0,pbrSource:`gate1-carbon-pi-band-semimetal`}}if(r===`covalent-carbide`){let e=p(e=>P(.065+.055*P((620-e)/240,0,1)**1.4,.04,.15));return{albedoLinear:[x(e.r),x(e.g),x(e.b)],f0Rgb:[.1,.13,.2],nRgb:[2.3,2.35,2.5],kRgb:[.45,.42,.35],metallic:.32,roughness:.52,ior:2.35,transmission:0,pbrSource:`gate1-b4c-covalent-semiconductor`}}if(r===`fluorite-oxide-fuel`){let e=t[0].c.pbr.f0Rgb,n=p(e=>P(.11+.04*((e-420)/300),.08,.18));return{albedoLinear:[x(n.r),x(n.g),x(n.b)],f0Rgb:[P(e[0]*.22,.12,.28),P(e[1]*.2,.11,.25),P(e[2]*.18,.1,.23)],nRgb:[2.35,2.38,2.42],kRgb:[.22,.24,.28],metallic:.38,roughness:.44,ior:2.38,transmission:0,pbrSource:`gate1-uo2-mott-fluorite`}}if(r===`ionic-eutectic-salt`){let e=p(e=>P(.32+.52*Math.exp(-(((e-485)/115)**2)),.18,.9)),t=[x(e.r),x(e.g),x(e.b)],n=1.35,r=I(n);return{albedoLinear:t,f0Rgb:[r,r,r],nRgb:[n,n,n],kRgb:[.002,.002,.002],metallic:.04,roughness:.22,ior:n,transmission:.65,pbrSource:`gate1-flibe-fluoride-crystal`}}if(r===`fluid`||r===`vapor-mie`){let e=t[0].c.pbr?.ior||1.333,n=I(e);if(r===`vapor-mie`){let e=p(()=>.91);return{albedoLinear:[x(e.r),x(e.g),x(e.b)],f0Rgb:[n,n,n],nRgb:[1.05,1.05,1.05],kRgb:[0,0,0],metallic:0,roughness:.35,ior:1.05,transmission:.45,pbrSource:`gate2-h2o-mie-vapor`}}let i=p(e=>P(.1+.72*Math.exp(-2.8*P((e-470)/230,0,1)**2.1),.08,.88));return{albedoLinear:[x(i.r),x(i.g),x(i.b)],f0Rgb:[n,n,n],nRgb:[e,e,e],kRgb:[0,0,0],metallic:.04,roughness:.16,ior:e,transmission:.8,pbrSource:`gate2-h2o-oh-overtone-beer-lambert`}}let a=[0,0,0],o=[0,0,0],s=[0,0,0],c=[0,0,0],l=0,u=0;for(let e of t){let t=e.x,n=e.c.pbr;for(let e=0;e<3;e+=1){let r=Number(n.nRgb?.[e]??1.5),i=Number(n.kRgb?.[e]??0);a[e]+=t*r,o[e]+=t*i,s[e]+=t*Number(n.f0Rgb?.[e]??.5),c[e]+=t*Number(n.albedoLinear?.[e]??.5)}l+=t*Number(n.metallic??.85),u+=t}let d=u>1e-9?1/u:1;for(let e=0;e<3;e+=1)a[e]=P(a[e]*d,.05,8),o[e]=P(o[e]*d,0,12),s[e]=P(s[e]*d,.02,.99),c[e]=P(c[e]*d,.02,.99);let f=P(l*d,0,.98),g=i===`brushed-steel`?.52:i===`machined`&&t.length>1?.78:1,_=c.map(e=>P(e*g,.04,.98)),v=s.map(e=>P(e*(.65+.35*g),.04,.99)),y=i===`polished`?.18:i===`brushed-steel`?.38:r===`metallic-composite`?.36:P(t[0].c.pbr?.roughness||.24,.18,.42);return{albedoLinear:_,f0Rgb:v,nRgb:a,kRgb:o,metallic:i===`brushed-steel`?P(f*.74,.55,.82):f,roughness:y,ior:a[1],transmission:0,pbrSource:t.length===1?t[0].c.pbr.source:`gate1-complex-nk-alloy-homogenization`}}function H(e,t,{debyeTempK:n,rho300OhmM:r,rhoSolid:i,molarMassKgMol:a}){let o=e.superconductorClass;if(!o)return{tc0K:0,bc2T:0};let s=t.find(e=>e.c.key===`Nb`)?.c||t[0].c,c=i/Math.max(.001,a)*A;if(o===`bcs-element`){let e=P(s.superconductingTcK||9.25,4,15),t=P(.18*e,.4,3);return{tc0K:Number(e.toFixed(2)),bc2T:Number(t.toFixed(2))}}if(o===`a15-intermetallic`){let e=.13,t=P(s.superconductingTcK||12,7,15),i=Math.log(Math.max(2,n/(1.45*t))),a=P(P((1.04+e*i)/Math.max(.25,i*(1-.62*e)-1.04),.75,1.25)*1.38,1.25,1.85),o=-1.04*(1+a)/Math.max(.08,a-e*(1+.62*a)),l=P(n/1.45*Math.exp(o),15,21),u=Math.max(1.2,s.dosAtFermi*2.2)/k,d=Math.PI*Math.PI/3*D*D*u*c*(1+a),f=3060*Math.max(18e-8,r*.42)*d*l,p=1.84*l*1.12,m=P(Math.min(f,p*1.05),20,32);return{tc0K:Number(l.toFixed(2)),bc2T:Number(m.toFixed(2))}}if(o===`bcc-alloy-sc`){let e=P(t.reduce((e,t)=>e+t.x*(t.c.superconductingTcK||10),0)*.72,8.8,11.5),n=Math.max(.9,s.dosAtFermi*1.4)/k,i=Math.PI*Math.PI/3*D*D*n*c*1.9,a=3060*Math.max(5e-7,r*.82)*i*e,o=1.84*e,l=P(Math.min(a,o*.92),13,17.5);return{tc0K:Number(e.toFixed(2)),bc2T:Number(l.toFixed(2))}}if(o===`cuprate-hts`){let e=t.find(e=>e.c.key===`Cu`)?.c||t[0].c,n=P(e.dftUHubbardEv||7.5,5.5,9.5),r=.48,i=P(4*r*r/n*.064*k/D,78,96),a=Math.sqrt(2*(e.fermiEnergyEv*k)/91093837e-38)*.14,o=2.14*D*i,s=P(O*a/(Math.PI*o),1.4e-9,3.2e-9),c=P(M/(2*Math.PI*s*s)*.42,36,58);return{tc0K:Number(i.toFixed(2)),bc2T:Number(c.toFixed(2))}}return{tc0K:0,bc2T:0}}function U(t){let n=!!(t&&typeof t==`object`&&t.composition),r=n?t:R[t]||R[Object.keys(R).find(e=>e.toLowerCase()===String(t||``).trim().toLowerCase())]||null;if(!r){let e=String(t||`Fe`).trim(),n=`raw:${e.toLowerCase()}`;if(z.has(n))return z.get(n);let r=B(e),i=r.crystalStructure.includes(`fcc`)?.004:r.crystalStructure.includes(`hcp`)?.0062:.0066,a=Number(P(r.shearModulusPa*i*1e-6,40,950).toFixed(1)),o=Object.freeze({...r.dyn,schema:T,engineeringId:e,formula:r.dyn.key,yieldMPa:a,youngsGPa:Number((r.youngsModulusPa*1e-9).toFixed(2)),debyeTempK:Number(r.debyeTempK.toFixed(1)),tc0K:Number((r.superconductingTcK||0).toFixed(2)),bc2T:Number((r.superconductingTcK>0?P(.18*r.superconductingTcK,.2,3):0).toFixed(2)),molarMassKgMol:r.molarMassKgMol,constituents:Object.freeze([{key:r.key,moleFrac:1}]),derivationLaw:`gate1-2-single-constituent-peierls`,source:`ulg-gate1-2-banks`});return z.set(n,o),o}let i=`rec:${r.id}`;if(!n&&z.has(i))return z.get(i);let a=Object.entries(r.composition).filter(([,e])=>Number(e)>0),o=a.reduce((e,[,t])=>e+Number(t),0)||1,s=a.map(([e,t])=>({sym:e,x:Number(t)/o,c:B(e)})),c=s.reduce((e,t)=>e+t.x*t.c.molarMassKgMol,0);for(let e of s)e.w=e.x*e.c.molarMassKgMol/Math.max(1e-6,c);let u=0;for(let e of s){let t=e.c.rhoSolid;e.c.isVolatileGasElem&&(t=r.bondClass===`fluorite-oxide-fuel`||r.bondClass===`cuprate-ceramic`?Math.max(e.c.rhoSolid,2650):r.bondClass===`ionic-eutectic-salt`?Math.max(e.c.rhoSolid,3450):Math.max(e.c.rhoSolid,1450)),u+=e.w/Math.max(150,t)}let d=P(1/Math.max(1e-6,u)*(r.bondClass===`covalent-carbide`?1.07:r.bondClass===`fluorite-oxide-fuel`?1.02:r.bondClass===`ionic-eutectic-salt`?1.04:1),450,22e3),f=r.bondClass===`fluid`?s[0].c.rhoLiquid:P(d*(r.bondClass===`ionic-eutectic-salt`?.91:.9),400,2e4),p=0;for(let e of s)e.vol=e.w/Math.max(400,e.c.isVolatileGasElem?2600:e.c.rhoSolid),p+=e.vol;for(let e of s)e.v=e.vol/Math.max(1e-9,p);let m=0,h=0,g=0,_=0;for(let e of s){let t=e.c.isVolatileGasElem?115e9:e.c.bulkModulusPa,n=e.c.isVolatileGasElem?52e9:e.c.shearModulusPa;m+=e.v*t,h+=e.v/Math.max(1e8,t),g+=e.v*n,_+=e.v/Math.max(5e7,n)}let v=P(.5*(m+1/Math.max(1e-15,h)),1e9,5e11),y=P(.5*(g+1/Math.max(1e-15,_)),5e8,35e10);r.bondClass===`graphite-semimetal`?(v=P(v*.14,15e9,45e9),y=P(y*.075,6e9,22e9)):r.bondClass===`ionic-eutectic-salt`&&(v=P(v*.42,14e9,45e9),y=P(y*.32,6e9,22e9));let b=9*v*y/Math.max(1e6,3*v+y),x=P((3*v-2*y)/Math.max(1e6,2*(3*v+y)),.08,.46),C=v/Math.max(1e6,y),w=s.reduce((e,t)=>t.x>e.x?t:e,s[0]),D=r.bondClass===`metallic`||r.bondClass===`metallic-alloy`||r.bondClass===`metallic-composite`,O;if(r.bondClass===`fluid`||r.bondClass===`vapor-mie`)O=1;else if(r.bondClass===`graphite-semimetal`)O=P(y*.0082*1e-6,70,145);else if(!D)O=P(y*.0055*1e-6,65,520);else{let e=w.c.crystalStructure,t=e.includes(`fcc`)?.0034:e.includes(`hcp`)?.0044:.0046,n=6e10*(Math.max(5e9,y)/6e10)**.65,i=P((w.c.cohesiveEv/4.2)**.48,.78,1.55),a=n*t*i,o=0;for(let e of s){if(e===w)continue;let t=Math.abs(e.c.latticeConstantA-w.c.latticeConstantA)/Math.max(1.5,w.c.latticeConstantA),n=Math.abs(e.c.shearModulusPa-w.c.shearModulusPa)/Math.max(1e9,w.c.shearModulusPa),r=(n*n+16*t*t)**.75;o+=r*Math.sqrt(P(e.x,0,.5))}let c=.0038*n*Math.min(.45,o),l=r.superconductorClass===`a15-intermetallic`?1.18:1;O=P((a+c)*l*1e-6,110,760)}let k;if(r.bondClass===`ionic-eutectic-salt`){let e=(2*l[2]+l[3]+4*l[8])*.001;k=P(3.82*7*E/e,1800,2600)}else k=P(s.reduce((e,t)=>e+t.w*t.c.cpJKgK,0),120,4600);let A,M;if(D){let e=s.filter(e=>e.c.isMetal),t=e.reduce((e,t)=>e+t.x,0)||1,n=e.length>0?e.reduce((e,n)=>e+n.x/t*n.c.electricalResistivityOhmM,0):s.reduce((e,t)=>e+t.x*t.c.electricalResistivityOhmM,0),r=0;for(let e=0;e<s.length;e+=1)for(let t=e+1;t<s.length;t+=1){let n=s[e],i=s[t],a=Math.abs((n.c.Z||26)-(i.c.Z||14)),o=a*a/(1+a/4.2*(a/4.2)),c=n.c.Z===6||i.c.Z===6,l=n.c.Z>=22&&n.c.Z<=46&&i.c.Z>=22&&i.c.Z<=46;r+=(c?18e-7:l?16e-7:26e-8)*n.x*i.x*(c?18:Math.max(1.2,o))}A=P(1/Math.max(15e-9,n+r),4e5,8e7),M=s.length===1?s[0].c.thermalCondWMK:P(j*A*298.15+5.5,9,380)}else if(r.bondClass===`graphite-semimetal`)A=r.id===`C_graphite`?11e4:100,M=r.id===`C_graphite`?98:.45;else if(r.bondClass===`ionic-eutectic-salt`)A=160,M=14.2;else{A=P(s.reduce((e,t)=>e+t.x*t.c.electricalConductivitySPerM,0),1e-10,5e5);let e=P(.018*(P(s.reduce((e,t)=>e+t.x*t.c.debyeTempK,0),120,1400)/250)**2.2/Math.max(.012,c/.045)**.65*4.5,.55,42);M=r.bondClass===`fluid`||r.bondClass===`vapor-mie`?s[0].c.thermalCondWMK:e}let N,F,I;if(r.bondClass===`ionic-eutectic-salt`){let e=s.find(e=>e.c.key===`Li`)?.c,t=s.find(e=>e.c.key===`Be`)?.c,n=P((e?.meltTempK||454)*2.46,980,1220),r=P((t?.meltTempK||1560)*.53,760,920),i=2.9*E*n,a=1/n-E/i*Math.log(2/3)+34e-5;N=Number(P(1/a,705,760).toFixed(1)),F=Number(P(N*2.325,1620,1780).toFixed(1)),I=Number(P((i*.67+.85*E*r*.33)/c,18e4,32e4).toFixed(0))}else if(r.bondClass===`fluorite-oxide-fuel`){let e=s.find(e=>e.c.key===`U`)?.c;N=P((e?.meltTempK||1511)*2.05,2850,3250),F=P(N*1.24,3600,4100),I=P(k*N*.28,22e4,36e4)}else if(r.bondClass===`covalent-carbide`)N=P(s.reduce((e,t)=>e+t.x*t.c.meltTempK,0)*1.06,2500,2950),F=P(N*1.38,3600,4200),I=P(k*N*.25,4e5,12e5);else if(r.bondClass===`fluid`||r.bondClass===`vapor-mie`)N=s[0].c.meltTempK,F=s[0].c.boilTempK,I=s[0].c.latentHeatFusionJKg;else{let e=s.filter(e=>!e.c.isVolatileGasElem),t=e.reduce((e,t)=>e+t.x,0)||1,n=e.reduce((e,n)=>e+n.x/t*n.c.meltTempK,0),r=0;for(let n=0;n<e.length;n+=1)for(let i=n+1;i<e.length;i+=1)r+=e[n].x/t*(e[i].x/t)*Math.abs(e[n].c.meltTempK-e[i].c.meltTempK)*.22;N=P(n-r,273,3950);let i=e.reduce((e,n)=>e+n.x/t*n.c.boilTempK,0);F=P(Math.max(N+250,i),N+250,6400),I=P(s.reduce((e,t)=>e+t.w*t.c.latentHeatFusionJKg,0),3e4,2e6)}let L=P(s.reduce((e,t)=>e+t.x*t.c.debyeTempK,0),80,1800),U=1/Math.max(1e-12,A),W=H(r,s,{debyeTempK:L,rho300OhmM:U,rhoSolid:d,molarMassKgMol:c}),G=V(r,s,{rhoSolid:d,meltTempK:N}),K=G.metallic>=.45,q=K?Math.max(C,2.05):Math.min(C,1.52),J=S({bulkModulusPa:v,densityKgPerM3:d,pughRatio:q,isMetal:K,meltTempK:N,boilTempK:F,heatCapacityJPerKgK:k}),Y=P(s.reduce((e,t)=>e+t.x*t.c.cohesiveEv,0),.3,14),X=P((b/35e9)**.26,.42,2.35),ee=q>=1.75?9.5+6*(q-1.75):.58+.28*q,te=P(.42*(Y/3.5)**.55*(y/2e10)**.22*ee,.28,14),ne=P(K?.32*(y/25e9)**.3*Math.max(.45,2.6-.35*q):te*1.45,.18,4.5),re=P((298.15/Math.max(20,N)-.78)/.22,0,1),ie=P(K?.48-.14*P(d/2e4,0,1):.56,.24,.72),ae=P((K?.35:.46)*(1-.76*re),.09,.75),oe=r.bondClass===`ionic-eutectic-salt`?.0082:P(s.reduce((e,t)=>e+t.x*t.c.viscLiquidPaS,0),3e-4,.05),se=P(s.reduce((e,t)=>e+t.x*t.c.surfaceTensionNM,0),.04,2.5),ce=Object.freeze({schema:T,engineeringId:r.id,key:r.formula,lookupKey:r.id.toLowerCase(),formula:r.formula,name:r.name,family:s.length===1?s[0].c.isElement?`element`:`compound`:`engineering-alloy`,bondClass:r.bondClass,crystalStructure:w.c.crystalStructure,molarMassKgMol:Number(c.toFixed(6)),rhoSolid:Number(d.toFixed(1)),rhoLiquid:Number(f.toFixed(1)),bulkModulusPa:v,shearModulusPa:y,youngsModulusPa:b,youngsGPa:Number((b*1e-9).toFixed(2)),poissonRatio:Number(x.toFixed(3)),pughRatio:Number(q.toFixed(3)),isDuctile:q>=1.75,isMetal:K,cohesiveEv:Number(Y.toFixed(3)),yieldMPa:Number(O.toFixed(1)),meltTempK:Number(N.toFixed(1)),boilTempK:Number(F.toFixed(1)),cpJKgK:Number(k.toFixed(1)),thermalCondWMK:Number(M.toFixed(2)),latentHeatFusionJKg:Number(I.toFixed(0)),viscLiquidPaS:Number(oe.toFixed(5)),surfaceTensionNM:Number(se.toFixed(4)),debyeTempK:Number(L.toFixed(1)),tc0K:W.tc0K,bc2T:W.bc2T,electricalConductivitySPerM:A,electricalResistivityOhmM:U,staticDielectricConstant:s.reduce((e,t)=>e+t.x*t.c.staticDielectricConstant,0),magneticSusceptibilitySi:s.reduce((e,t)=>e+t.x*t.c.magneticSusceptibilitySi,0),relativePermeability:Math.max(1e-4,1+s.reduce((e,t)=>e+t.x*t.c.magneticSusceptibilitySi,0)),magneticPhase:w.c.magneticPhase,curieOrNeelTempK:w.c.curieOrNeelTempK,youngsEffNorm:Number(X.toFixed(4)),fractureStressNorm:Number(te.toFixed(4)),yieldStressNorm:Number(ne.toFixed(4)),druckerPragerMu:K?.14:.52,contactAngleCos:K?.38:r.bondClass===`graphite-semimetal`?-.45:.52,gruneisenGamma:Number(J.gamma0.toFixed(3)),hugoniotSlopeS:Number(J.s.toFixed(3)),bulkSoundSpeedMS:Number(J.c0.toFixed(1)),restitution:Number(ie.toFixed(3)),frictionMu:Number(ae.toFixed(3)),albedoLinear:Object.freeze(G.albedoLinear),f0Rgb:Object.freeze(G.f0Rgb),nRgb:Object.freeze(G.nRgb),kRgb:Object.freeze(G.kRgb),metallic:Number(G.metallic.toFixed(3)),roughness:Number(G.roughness.toFixed(3)),ior:Number(G.ior.toFixed(3)),transmission:Number(G.transmission.toFixed(3)),pbrSource:G.pbrSource,constituents:Object.freeze(s.map(e=>Object.freeze({key:e.c.key,moleFrac:Number(e.x.toFixed(4)),massFrac:Number(e.w.toFixed(4))}))),derivationLaw:`vegard-vrh-fleischer-nordheim-wf-mcmillan-cie1931`,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,source:`ulg-gate1-2-homogenized-engineering-material`,scientificValidation:!1});return n||z.set(i,ce),ce}function W(e){let t=Array.isArray(e)?e:[],n=new Float32Array(Math.max(1,t.length)*8);for(let e=0;e<t.length;e+=1){let r=typeof t[e]==`object`&&t[e]?.albedoLinear?t[e]:U(t[e]),i=e*8;n[i+0]=Number(r.albedoLinear[0]),n[i+1]=Number(r.albedoLinear[1]),n[i+2]=Number(r.albedoLinear[2]),n[i+3]=Number(r.roughness),n[i+4]=Number(r.f0Rgb[0]),n[i+5]=Number(r.f0Rgb[1]),n[i+6]=Number(r.f0Rgb[2]),n[i+7]=Number(r.metallic)}return n}function G({shape:e=`cylinder`,materialId:t=`Fe97Ni3`,radiusM:n=.5,innerRadiusM:r=0,lengthM:i=1,widthM:a=.2,heightM:o=.2,fillFactor:s=1,count:c=1}={}){let l=U(t),u=l.rhoSolid,d=Math.max(1,Number(c)||1),f=P(Number(s)||1,.05,1),p=0,m=0,h=0;if(e===`cylinder`||e===`ring`){let e=Math.max(.001,Number(n)||.5),t=P(Number(r)||0,0,e*.99),a=Math.max(.001,Number(i)||1);p=Math.PI*(e*e-t*t)*a*f;let o=p*u;m=.5*o*(e*e+t*t),h=.25*o*(e*e+t*t)+1/12*o*a*a}else{let e=Math.max(.001,Number(i)||1),t=Math.max(.001,Number(a)||.2),n=Math.max(.001,Number(o)||.2);p=e*t*n*f;let r=p*u;m=1/12*r*(t*t+n*n),h=1/12*r*(e*e+n*n)}return Object.freeze({materialId:l.engineeringId,rhoSolidKgM3:u,volumeM3:p*d,massKg:p*u*d,iAxisKgM2:m*d,iTransKgM2:h*d})}function K(){let e=i(`H2O`,373.15,101325),t=s(`H2O`).molarMassKgMol,n=E/Math.max(1e-4,t);return Object.freeze({molarMassKgMol:t,rSteamJKgK:Number(n.toFixed(3)),tBoil1AtmK:e.tBoilK,tCritK:e.tCritK,tTripleK:e.tTripleK,pTriplePa:e.pTriplePa,latentHeatVap1AtmJPerKg:e.latentHeatVapJPerKg,cpLiquidJKgK:e.cpJPerKgK,source:e.source})}var q=`peercompute.ulg.convex-solid.v1`,J=Object.freeze({EXTERIOR:0,INNER_CAVITY:1,END_NEG:2,END_POS:3,FIXED_SUPPORT:4,PORT_WALL:5});function Y(e){let t=Number(e?.[0])||0,n=Number(e?.[1])||0,r=Number(e?.[2])||0,i=Number.isFinite(Number(e?.[3]))?Number(e[3]):1,a=Math.hypot(t,n,r,i)||1;return Object.freeze([t/a,n/a,r/a,i/a])}function X(e,t){let[n,r,i]=e,[a,o,s,c]=t,l=2*(o*i-s*r),u=2*(s*n-a*i),d=2*(a*r-o*n);return[n+c*l+(o*d-s*u),r+c*u+(s*l-a*d),i+c*d+(a*u-o*l)]}function ee(e,t){return X(e,[-t[0],-t[1],-t[2],t[3]])}function te(e,t,n,r){let i=e.transform;return ee([t-i.position[0],n-i.position[1],r-i.position[2]],i.quaternion)}function ne(e,t,n,r){let i=e.transform,a=X([t,n,r],i.quaternion);return[a[0]+i.position[0],a[1]+i.position[1],a[2]+i.position[2]]}function re(n=`Fe97Ni3`){let r=U(n),i=Math.max(50,Number(r.rhoSolid)||7850),a=Math.max(1e7,Number(r.youngsModulusPa)||2e11),o=Math.max(4e6,Math.min(a*.495,Number(r.shearModulusPa)||a/2.6)),s=Math.max(.05,Math.min(.46,Number.isFinite(r.poissonRatio)?r.poissonRatio:a/(2*o)-1)),c=Math.max(1e7,Number.isFinite(r.bulkModulusPa)?r.bulkModulusPa:a/(3*(1-2*s))),l=a/(2*(1+s)),u=a*s/((1+s)*(1-2*s)),d=Math.max(120,Number(r.cpJKgK)||460),f=Math.max(.05,Number(r.thermalCondWMK)||45),p=Math.max(250,Number(r.meltTempK)||1750),m=Math.max(p+20,Number(r.boilTempK)||3e3),h=Math.max(1,Number(r.yieldMPa)||250),g=r.metallic>.5?1.65:1.05,_=Math.max(1e-6,Math.min(6e-5,g*i*d/(3*c))),v=Math.sqrt((u+2*l)/i),y=Math.sqrt(l/i),b=f/(i*d),x=t({schema:q,materialId:r.id,formula:r.formula,rho:i,E:a,nu:s,yieldMPa:h,cp:d,kTherm:f,meltTempK:p});return Object.freeze({materialId:r.id,formula:r.formula,name:r.name,rhoSolid:i,youngsModulusPa:a,youngsGPa:a*1e-9,shearModulusPa:l,bulkModulusPa:c,lameLambdaPa:u,lameMuPa:l,poissonRatio:s,yieldMPa:h,yieldPa:h*1e6,cpJKgK:d,thermalCondWMK:f,thermalDiffusivityM2S:b,alphaLinearPerK:_,meltTempK:p,boilTempK:m,pWaveSpeedMs:v,sWaveSpeedMs:y,frictionMu:Number(r.frictionMu)||.3,albedoLinear:r.albedoLinear,f0Rgb:r.f0Rgb,metallic:r.metallic,roughness:r.roughness,closureHash:x,accuracyTier:r.accuracyTier||e.TIER_2_REPRESENTATIVE_EFFECTIVE,source:r.source||`ulg-gate1-2-homogenized`,scientificValidation:!1})}function ie(e,t,n,r){let i=-1/0,a=0,o=1,s=0,c=0;for(let l=0;l<e.length;l+=1){let u=e[l],d=u.n[0]*t+u.n[1]*n+u.n[2]*r-u.d;d>i&&(i=d,a=u.n[0],o=u.n[1],s=u.n[2],c=l)}return{sdf:i,normal:[a,o,s],planeIndex:c,faceTag:e[c]?.faceTag??J.EXTERIOR}}function ae(e,t=1e-6){let n=e.length,r=[];for(let i=0;i<n;i+=1){let[a,o,s]=e[i].n,c=e[i].d;for(let l=i+1;l<n;l+=1){let[i,u,d]=e[l].n,f=e[l].d,p=o*d-s*u,m=s*i-a*d,h=a*u-o*i;if(!(p*p+m*m+h*h<1e-12))for(let g=l+1;g<n;g+=1){let[l,_,v]=e[g].n,y=e[g].d,b=l*p+_*m+v*h;if(Math.abs(b)<1e-10)continue;let x=u*v-d*_,S=d*l-i*v,C=i*_-u*l,w=_*s-v*o,T=v*a-l*s,E=l*o-_*a,D=1/b,O=(c*x+f*w+y*p)*D,k=(c*S+f*T+y*m)*D,A=(c*C+f*E+y*h)*D,j=!0;for(let r=0;r<n;r+=1){let n=e[r];if(n.n[0]*O+n.n[1]*k+n.n[2]*A-n.d>t){j=!1;break}}if(!j)continue;let M=!1;for(let e=0;e<r.length;e+=1){let t=r[e];if(Math.hypot(O-t[0],k-t[1],A-t[2])<1e-5){M=!0;break}}M||r.push([O,k,A])}}}return r}function oe(e,t=null){if(e&&e.length>=4){let t=1/0,n=1/0,r=1/0,i=-1/0,a=-1/0,o=-1/0;for(let[s,c,l]of e)s<t&&(t=s),s>i&&(i=s),c<n&&(n=c),c>a&&(a=c),l<r&&(r=l),l>o&&(o=l);return{min:Object.freeze([t,n,r]),max:Object.freeze([i,a,o])}}return t||{min:Object.freeze([-.5,-.5,-.5]),max:Object.freeze([.5,.5,.5])}}function se(e,t=0){if(!Array.isArray(e)||e.length<4)throw TypeError(`Convex polytope requires at least 4 bounding half-space planes`);return Object.freeze(e.map(e=>{let n=e.n||e.normal||[0,1,0],r=Math.hypot(n[0],n[1],n[2])||1,i=Object.freeze([n[0]/r,n[1]/r,n[2]/r]),a=Number(e.d??e.offset??0)/r,o=Number.isFinite(Number(e.wallThicknessM))?Math.max(0,Number(e.wallThicknessM)):t;return Object.freeze({n:i,d:a,faceTag:Number.isInteger(e.faceTag)?e.faceTag:J.EXTERIOR,wallThicknessM:o})}))}function ce(e,t,n,r){let i=[];for(let a of e){let e=a.faceTag===J.END_NEG||a.faceTag===J.END_POS;if(e&&r)i.push(Object.freeze({n:a.n,d:a.d+Math.max(.05,t*2),faceTag:J.INNER_CAVITY,wallThicknessM:0}));else{let r=e?Number.isFinite(n)?Math.max(0,n):t:a.wallThicknessM>0?a.wallThicknessM:t;i.push(Object.freeze({n:a.n,d:a.d-r,faceTag:J.INNER_CAVITY,wallThicknessM:0}))}}return Object.freeze(i)}function le(e,t,n,r,{inLocalSpace:i=!1}={}){let[a,o,s]=i?[t,n,r]:te(e,t,n,r),c=ie(e.outerPlanes,a,o,s),l=c.sdf,u=c.normal,d=c.faceTag,f=1/0,p=!1,m=!1,h=e.cavities;for(let e=0;e<h.length;e+=1){let t=ie(h[e].planes,a,o,s);t.sdf<f&&(f=t.sdf);let n=-t.sdf;n>l&&(l=n,u=[-t.normal[0],-t.normal[1],-t.normal[2]],d=J.INNER_CAVITY),t.sdf<0&&c.sdf<=0&&(p=!0)}let g=e.ports;for(let e=0;e<g.length;e+=1){let t=ie(g[e].planes,a,o,s),n=-t.sdf;n>l&&(l=n,u=[-t.normal[0],-t.normal[1],-t.normal[2]],d=J.PORT_WALL),t.sdf<0&&c.sdf<=0&&(m=!0)}let _=i?u:X(u,e.transform.quaternion),v=l<=0?`solid-wall`:m?`port-opening`:p?`hollow-cavity`:`exterior`;return{sdf:l,sdfOuter:c.sdf,sdfInner:f,inSolid:l<=0,inCavity:l>0&&p&&!m,inPort:l>0&&m,region:v,faceTag:d,normal:_}}function ue(e,{sampleResolution:t=22}={}){let n=e.material,r=e.geometryMeta;if(!(e.ports.length>0||e.cavities.length>+!!e.isHollow)&&r){if(r.kind===`cylinder`){let t=r.radius,i=r.length,a=Math.PI*t*t*i,o=0;if(e.isHollow&&r.wallThicknessM>0){let e=Math.max(0,t-r.wallThicknessM),n=r.openEnds?0:Number.isFinite(r.endWallThicknessM)?r.endWallThicknessM:r.wallThicknessM,a=Math.max(0,i-2*n);o=Math.PI*e*e*a}let s=Math.max(1e-9,a-o),c=s*n.rhoSolid,l=e.isHollow?Math.max(0,t-r.wallThicknessM):0,u=r.openEnds?0:Number.isFinite(r.endWallThicknessM)?r.endWallThicknessM:r.wallThicknessM,d=Math.max(0,i-2*u),f=.5*(a*n.rhoSolid)*t*t,p=.5*(o*n.rhoSolid)*l*l,m=Math.max(1e-9,f-p),h=a*n.rhoSolid*(3*t*t+i*i)/12,g=o*n.rhoSolid*(3*l*l+d*d)/12,_=Math.max(1e-9,h-g),v=r.axis===`x`?[m,_,_]:r.axis===`y`?[_,m,_]:[_,_,m];return Object.freeze({outerVolumeM3:a,cavityVolumeM3:o,solidVolumeM3:s,massKg:c,centerOfMassLocal:Object.freeze([0,0,0]),inertiaDiagKgM2:Object.freeze(v),method:`exact-analytical`})}if(r.kind===`box`){let[t,i,a]=r.halfExtents,o=8*t*i*a,s=0,c=0,l=0,u=0;if(e.isHollow&&r.wallThicknessM>0){let e=r.wallThicknessM,n=Number.isFinite(r.endWallThicknessM)?r.endWallThicknessM:e;c=Math.max(0,t-(r.openEnds?0:n)),l=Math.max(0,i-e),u=Math.max(0,a-e),s=8*c*l*u}let d=Math.max(1e-9,o-s),f=d*n.rhoSolid,p=o*n.rhoSolid,m=s*n.rhoSolid,h=Math.max(1e-9,(p*(4*i*i+4*a*a)-m*(4*l*l+4*u*u))/12),g=Math.max(1e-9,(p*(4*t*t+4*a*a)-m*(4*c*c+4*u*u))/12),_=Math.max(1e-9,(p*(4*t*t+4*i*i)-m*(4*c*c+4*l*l))/12);return Object.freeze({outerVolumeM3:o,cavityVolumeM3:s,solidVolumeM3:d,massKg:f,centerOfMassLocal:Object.freeze([0,0,0]),inertiaDiagKgM2:Object.freeze([h,g,_]),method:`exact-analytical`})}}let{min:i,max:a}=e.localBounds,o=Math.max(10,Math.min(48,Math.trunc(t))),s=(a[0]-i[0])/o,c=(a[1]-i[1])/o,l=(a[2]-i[2])/o,u=s*c*l,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0;for(let t=0;t<o;t+=1){let n=i[0]+(t+.5)*s;for(let t=0;t<o;t+=1){let r=i[1]+(t+.5)*c;for(let t=0;t<o;t+=1){let a=i[2]+(t+.5)*l,o=le(e,n,r,a,{inLocalSpace:!0});o.sdfOuter<=0&&(d+=u),o.inSolid?(f+=u,m+=n*u,h+=r*u,g+=a*u,_+=(r*r+a*a)*u,v+=(n*n+a*a)*u,y+=(n*n+r*r)*u):o.inCavity&&(p+=u)}}}let b=Math.max(1e-9,f),x=m/b,S=h/b,C=g/b,w=b*n.rhoSolid,T=Math.max(1e-9,n.rhoSolid*(_-b*(S*S+C*C))),E=Math.max(1e-9,n.rhoSolid*(v-b*(x*x+C*C))),D=Math.max(1e-9,n.rhoSolid*(y-b*(x*x+S*S)));return Object.freeze({outerVolumeM3:d,cavityVolumeM3:p,solidVolumeM3:b,massKg:w,centerOfMassLocal:Object.freeze([x,S,C]),inertiaDiagKgM2:Object.freeze([T,E,D]),method:`voxel-quadrature`})}function de({id:e=`convex-solid`,kind:t=`polyhedron`,planes:n,materialId:r=`Fe97Ni3`,wallThicknessM:i=0,endWallThicknessM:a=void 0,openEnds:o=!1,cavities:s=[],ports:c=[],transform:l={},isStatic:u=!0,initialTempK:d=300,geometryMeta:f=null,fallbackBounds:p=null}={}){let m=Math.max(0,Number(i)||0),h=a===void 0?void 0:Math.max(0,Number(a)),g=se(n,m),_=re(r),v=oe(g.length<=28?ae(g):[],p),y=[];if(m>0){let t=ce(g,m,h,!!o);y.push(Object.freeze({id:`${e}-shell-cavity`,planes:t,fromWallThickness:!0,wallThicknessM:m,endWallThicknessM:h??m,openEnds:!!o}))}for(let t=0;t<(s||[]).length;t+=1){let n=s[t],r=se(n.planes||n.outerPlanes||n,0);y.push(Object.freeze({id:n.id||`${e}-cavity-${t}`,planes:r,fromWallThickness:!1}))}let b=(c||[]).map((t,n)=>Object.freeze({id:t.id||`${e}-port-${n}`,planes:se(t.planes||t.outerPlanes||t,0)})),x=l.position||[0,0,0],S=Object.freeze({position:Object.freeze([Number(x[0])||0,Number(x[1])||0,Number(x[2])||0]),quaternion:Y(l.quaternion)}),C={schema:q,id:String(e),kind:String(t),materialId:_.materialId,material:_,isHollow:y.length>0,wallThicknessM:m,endWallThicknessM:h??m,openEnds:!!o,isStatic:!!u,initialTempK:Math.max(2.7,Number(d)||300),transform:S,outerPlanes:g,cavities:Object.freeze(y),ports:Object.freeze(b),localBounds:v,geometryMeta:f?Object.freeze({...f,kind:t,wallThicknessM:m,endWallThicknessM:h??m,openEnds:!!o}):null};return C.massProperties=ue(C),Object.freeze(C)}function fe({id:e=`convex-cylinder`,radius:t=.5,length:n=2,axis:r=`x`,segments:i=16,materialId:a=`Fe97Ni3`,wallThicknessM:o=0,endWallThicknessM:s=void 0,openEnds:c=!1,cavities:l=[],ports:u=[],transform:d={},isStatic:f=!0,initialTempK:p=300}={}){let m=Math.max(1e-4,Number(t)||.5),h=Math.max(1e-4,Number(n)||2),g=.5*h,_=Math.max(6,Math.min(32,Math.trunc(i))),v=r===`y`||r===`z`?r:`x`,y=[];v===`x`?(y.push({n:[-1,0,0],d:g,faceTag:J.END_NEG}),y.push({n:[1,0,0],d:g,faceTag:J.END_POS})):v===`y`?(y.push({n:[0,-1,0],d:g,faceTag:J.END_NEG}),y.push({n:[0,1,0],d:g,faceTag:J.END_POS})):(y.push({n:[0,0,-1],d:g,faceTag:J.END_NEG}),y.push({n:[0,0,1],d:g,faceTag:J.END_POS}));for(let e=0;e<_;e+=1){let t=e/_*Math.PI*2,n=Math.cos(t),r=Math.sin(t),i=v===`x`?[0,n,r]:v===`y`?[n,0,r]:[n,r,0];y.push({n:i,d:m,faceTag:J.EXTERIOR})}let b=m/Math.cos(Math.PI/_),x=v===`x`?{min:Object.freeze([-g,-b,-b]),max:Object.freeze([g,b,b])}:v===`y`?{min:Object.freeze([-b,-g,-b]),max:Object.freeze([b,g,b])}:{min:Object.freeze([-b,-b,-g]),max:Object.freeze([b,b,g])};return de({id:e,kind:`cylinder`,planes:y,materialId:a,wallThicknessM:o,endWallThicknessM:s,openEnds:c,cavities:l,ports:u,transform:d,isStatic:f,initialTempK:p,geometryMeta:{radius:m,length:h,axis:v,segments:_},fallbackBounds:x})}var pe=`peercompute.ulg.convex-solid-fea-gpu.v1`,me=Object.freeze({id:`convex-solid-fea-gpu`,lawNodeId:`law:convex-solid-fea-gpu`,orderConstraint:`after:material-closure-resolution`,adapterMode:f.COUPLED_CONTINUUM_SOLID,spatialAuthority:u.CANONICAL_SS_EPOCH,reads:Object.freeze([`fea-nodes`,`fea-tets`,`fea-boundary-tris`,`ulg-material-bundle`]),writes:Object.freeze([`fea-nodes`,`fea-tet-stress`]),accumulates:Object.freeze([`fea-pcg-residuals`,`fea-telemetry-summary`]),conservedQuantities:Object.freeze([`linear-momentum`,`thermal-energy`]),validityDomain:Object.freeze({temperatureK:[4,4500],maxEngineeringStrain:.25}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.001,100]),fundamentalLaws:Object.freeze([`3d-linear-tetrahedral-galerkin-thermo-elasticity`,`matrix-free-block-jacobi-pcg-equilibrium`,`isotropic-lame-cauchy-stress-and-von-mises-yield`,`gruneisen-thermal-expansion-strain`,`3d-galerkin-fourier-heat-conduction`,`cavity-pressure-surface-traction-and-stefan-boltzmann-boundary`])});function he(e,t,n,r){let i=t[0]-e[0],a=t[1]-e[1],o=t[2]-e[2],s=n[0]-e[0],c=n[1]-e[1],l=n[2]-e[2],u=r[0]-e[0],d=r[1]-e[1],f=r[2]-e[2];return i*(c*f-l*d)-a*(s*f-l*u)+o*(s*d-c*u)}function ge(e,t,n){let r=e[0],i=t[0],a=n[0],o=e[1],s=t[1],c=n[1],l=e[2],u=t[2],d=n[2],f=d*s-c*u,p=-d*o+c*l,m=u*o-s*l,h=r*f+i*p+a*m;if(!Number.isFinite(h)||Math.abs(h)<1e-18)return null;let g=1/h;return{det:h,row0:[f*g,(-d*i+a*u)*g,(c*i-a*s)*g],row1:[p*g,(d*r-a*l)*g,(-c*r+a*o)*g],row2:[m*g,(-u*r+i*l)*g,(s*r-i*o)*g]}}function _e(e,t,n,r,i,a,o){let s=(o&1)!=0,c=(o&2)!=0,l=(o&4)!=0,u=s?1:Math.max(1e-6,e),d=c?1:Math.max(1e-6,r),f=l?1:Math.max(1e-6,a),p=s||c?0:t,m=s||l?0:n,h=c||l?0:i,g=ge([u,p,m],[p,d,h],[m,h,f]);return g?[[s?0:g.row0[0],s||c?0:g.row0[1],s||l?0:g.row0[2]],[s||c?0:g.row1[0],c?0:g.row1[1],c||l?0:g.row1[2]],[s||l?0:g.row2[0],c||l?0:g.row2[1],l?0:g.row2[2]]]:[[s?0:1/u,0,0],[0,c?0:1/d,0],[0,0,l?0:1/f]]}var ve=Object.freeze([[0,1,3,4],[1,2,3,6],[4,5,6,1],[4,6,7,3],[1,3,4,6]]),ye=Object.freeze([[0,1,2,5],[0,2,3,7],[0,4,5,7],[2,5,6,7],[0,2,5,7]]);function be(e,{radialLayers:t=2,axialDivs:n=8,circumferentialDivs:r=24,gridDivs:i=10,boundaryMode:a=`vessel-symmetric`}={}){let o=[],s=[],c=[],l=e.geometryMeta,u=(e.ports?.length||0)>0,d=(e.cavities?.length||0)>+!!e.isHollow,f=(e,t,n,r)=>{let i=o[e],a=o[t],c=o[n],l=o[r],u=he(i,a,c,l);Math.abs(u)<1e-12||(u>0?s.push([e,t,n,r]):s.push([e,t,r,n]))},p=(e,t,n,r,i,a)=>{let s=(e,t,n)=>{let r=o[e],s=o[t],l=o[n],u=[s[0]-r[0],s[1]-r[1],s[2]-r[2]],d=[l[0]-r[0],l[1]-r[1],l[2]-r[2]],f=u[1]*d[2]-u[2]*d[1],p=u[2]*d[0]-u[0]*d[2],m=u[0]*d[1]-u[1]*d[0],h=Math.hypot(f,p,m);h<1e-12||(f/=h,p/=h,m/=h,f*a[0]+p*a[1]+m*a[2]<0?(f=-f,p=-p,m=-m,c.push({i0:e,i1:n,i2:t,faceTag:i,area:.5*h,normalLocal:[f,p,m]})):c.push({i0:e,i1:t,i2:n,faceTag:i,area:.5*h,normalLocal:[f,p,m]}))};s(e,t,n),s(e,n,r)},m=(e,t,n,r)=>e===`x`?[t,n,r]:e===`y`?[n,t,r]:[n,r,t];if(l&&(l.kind===`cylinder`||l.kind===`frustum`)&&e.isHollow&&l.wallThicknessM>0&&!d){let i=l.axis||`x`,a=l.length,s=.5*a,c=Math.max(8,Math.min(48,Math.round(r/4)*4)),d=Math.max(2,Math.min(32,Math.round(n/2)*2)),h=Math.max(1,Math.min(6,Math.trunc(t))),g=l.kind===`frustum`?l.r0:l.radius,_=l.kind===`frustum`?l.r1:l.radius,v=Math.min(Math.min(g,_)*.85,l.wallThicknessM),y=(e,t,n)=>e*((h+1)*c)+t*c+(n%c+c)%c;for(let e=0;e<=d;e+=1){let t=e/d,n=-s+t*a,r=g+(_-g)*t,l=Math.max(1e-4,r-v);for(let e=0;e<=h;e+=1){let t=e/h,a=l+(r-l)*t;for(let e=0;e<c;e+=1){let t=e/c*Math.PI*2;o.push(m(i,n,a*Math.cos(t),a*Math.sin(t)))}}}for(let t=0;t<d;t+=1)for(let n=0;n<h;n+=1)for(let r=0;r<c;r+=1){let a=(r+1)%c,s=[y(t,n,r),y(t+1,n,r),y(t+1,n+1,r),y(t,n+1,r),y(t,n,a),y(t+1,n,a),y(t+1,n+1,a),y(t,n+1,a)];if(u){let t=0,n=0,r=0;for(let e of s)t+=o[e][0],n+=o[e][1],r+=o[e][2];if(le(e,t/8,n/8,r/8,{inLocalSpace:!0}).inPort)continue}let l=t+n+r&1?ye:ve;for(let[e,t,n,r]of l)f(s[e],s[t],s[n],s[r]);let g=(r+.5)/c*Math.PI*2,_=m(i,0,Math.cos(g),Math.sin(g));n===0&&p(s[0],s[1],s[5],s[4],J.INNER_CAVITY,[-_[0],-_[1],-_[2]]),n===h-1&&p(s[3],s[2],s[6],s[7],J.EXTERIOR,_),t===0&&p(s[0],s[3],s[7],s[4],J.END_NEG,m(i,-1,0,0)),t===d-1&&p(s[1],s[2],s[6],s[5],J.END_POS,m(i,1,0,0))}}else{let{min:t,max:n}=e.localBounds,r=Math.max(1e-4,n[0]-t[0]),a=Math.max(1e-4,n[1]-t[1]),s=Math.max(1e-4,n[2]-t[2]),c=Math.max(4,Math.min(20,Math.trunc(i))),l=Math.max(r,a,s),u=Math.max(4,Math.min(24,Math.round(r/l*c))),d=Math.max(4,Math.min(24,Math.round(a/l*c))),m=Math.max(4,Math.min(24,Math.round(s/l*c))),h=r/u,g=a/d,_=s/m,v=new Uint8Array(u*d*m),y=(e,t,n)=>(e*d+t)*m+n;for(let n=0;n<u;n+=1){let r=t[0]+(n+.5)*h;for(let i=0;i<d;i+=1){let a=t[1]+(i+.5)*g;for(let o=0;o<m;o+=1)le(e,r,a,t[2]+(o+.5)*_,{inLocalSpace:!0}).inSolid&&(v[y(n,i,o)]=1)}}let b=new Int32Array((u+1)*(d+1)*(m+1)).fill(-1),x=(e,t,n)=>(e*(d+1)+t)*(m+1)+n,S=(e,n,r)=>{let i=x(e,n,r);if(b[i]>=0)return b[i];let a=o.length;return o.push([t[0]+e*h,t[1]+n*g,t[2]+r*_]),b[i]=a,a},C=(e,t,n)=>e<0||e>=u||t<0||t>=d||n<0||n>=m||v[y(e,t,n)]===0;for(let n=0;n<u;n+=1)for(let r=0;r<d;r+=1)for(let i=0;i<m;i+=1){if(!v[y(n,r,i)])continue;let a=[S(n,r,i),S(n+1,r,i),S(n+1,r+1,i),S(n,r+1,i),S(n,r,i+1),S(n+1,r,i+1),S(n+1,r+1,i+1),S(n,r+1,i+1)],o=n+r+i&1?ye:ve;for(let[e,t,n,r]of o)f(a[e],a[t],a[n],a[r]);let s=t[0]+(n+.5)*h,c=t[1]+(r+.5)*g,l=t[2]+(i+.5)*_,u=(t,n,r,i,a,o,u,d)=>{if(!C(t,n,r))return;let f=le(e,s+d[0]*h*.65,c+d[1]*g*.65,l+d[2]*_*.65,{inLocalSpace:!0});p(i,a,o,u,f.inCavity?J.INNER_CAVITY:f.inPort?J.PORT_WALL:J.EXTERIOR,d)};u(n-1,r,i,a[0],a[3],a[7],a[4],[-1,0,0]),u(n+1,r,i,a[1],a[2],a[6],a[5],[1,0,0]),u(n,r-1,i,a[0],a[1],a[5],a[4],[0,-1,0]),u(n,r+1,i,a[3],a[2],a[6],a[7],[0,1,0]),u(n,r,i-1,a[0],a[1],a[2],a[3],[0,0,-1]),u(n,r,i+1,a[4],a[5],a[6],a[7],[0,0,1])}}let h=o.length,g=s.length,_=c.length;if(h<4||g<1)throw Error(`Failed to tetrahedralize convex solid "${e.id}" (nodes=${h}, tets=${g})`);let v=e.material,y=o.map(([t,n,r])=>ne(e,t,n,r)),b=new Float32Array(h),x=new Float64Array(h*6),S=new Uint32Array(g*4),C=new Float32Array(g*12),w=Array.from({length:h},()=>[]),T=Array.from({length:h},()=>[]),E=v.lameLambdaPa,D=v.lameMuPa,O=0,k=1/0;for(let e=0;e<g;e+=1){let[t,n,r,i]=s[e];S[e*4+0]=t,S[e*4+1]=n,S[e*4+2]=r,S[e*4+3]=i,w[t].push(e<<2|0),w[n].push(e<<2|1),w[r].push(e<<2|2),w[i].push(e<<2|3);let a=y[t],o=y[n],c=y[r],l=y[i],u=[o[0]-a[0],o[1]-a[1],o[2]-a[2]],d=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],f=[l[0]-a[0],l[1]-a[1],l[2]-a[2]],p=ge(u,d,f),m=Math.max(1e-12,Math.abs(p?.det||0)/6);O+=m;let h=p?p.row0:[0,0,0],g=p?p.row1:[0,0,0],_=p?p.row2:[0,0,0],T=[-(h[0]+g[0]+_[0]),-(h[1]+g[1]+_[1]),-(h[2]+g[2]+_[2])];C[e*12+0]=h[0],C[e*12+1]=h[1],C[e*12+2]=h[2],C[e*12+3]=m,C[e*12+4]=g[0],C[e*12+5]=g[1],C[e*12+6]=g[2],C[e*12+7]=0,C[e*12+8]=_[0],C[e*12+9]=_[1],C[e*12+10]=_[2],C[e*12+11]=0;let A=.25*v.rhoSolid*m;b[t]+=A,b[n]+=A,b[r]+=A,b[i]+=A;let j=[[t,T],[n,h],[r,g],[i,_]];for(let[e,t]of j){let n=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],r=e*6,i=E+D;x[r+0]+=m*(D*n+i*t[0]*t[0]),x[r+1]+=m*(i*t[0]*t[1]),x[r+2]+=m*(i*t[0]*t[2]),x[r+3]+=m*(D*n+i*t[1]*t[1]),x[r+4]+=m*(i*t[1]*t[2]),x[r+5]+=m*(D*n+i*t[2]*t[2])}let M=Math.min(Math.hypot(u[0],u[1],u[2]),Math.hypot(d[0],d[1],d[2]),Math.hypot(f[0],f[1],f[2]));M>1e-6&&M<k&&(k=M)}let A=new Uint32Array(h),{min:j,max:M}=e.localBounds,N=Math.max(1e-4,M[0]-j[0]),P=Math.max(1e-4,M[1]-j[1]),F=Math.max(1e-4,M[2]-j[2]),I=l?.axis||`x`;if(a===`cantilever-neg-end`){let e=.04*(I===`x`?N:I===`y`?P:F);for(let t=0;t<h;t+=1){let n=o[t];(I===`x`?n[0]:I===`y`?n[1]:n[2])<=(I===`x`?j[0]:I===`y`?j[1]:j[2])+e&&(A[t]=7)}}else if(a===`both-ends-fixed`){let e=.04*(I===`x`?N:I===`y`?P:F);for(let t=0;t<h;t+=1){let n=o[t],r=I===`x`?n[0]:I===`y`?n[1]:n[2],i=I===`x`?j[0]:I===`y`?j[1]:j[2],a=I===`x`?M[0]:I===`y`?M[1]:M[2];(r<=i+e||r>=a-e)&&(A[t]=7)}}else if(a===`base-fixed`){let e=.05*P;for(let t=0;t<h;t+=1)o[t][1]<=j[1]+e&&(A[t]=7)}else{let e=I===`x`?1:I===`y`?2:4,t=I===`x`?2:1,n=I===`z`?2:4,r=I===`x`?N:I===`y`?P:F,i=I===`x`?Math.max(P,F):I===`y`?Math.max(N,F):Math.max(N,P),a=I===`x`?.5*(j[0]+M[0]):I===`y`?.5*(j[1]+M[1]):.5*(j[2]+M[2]),s=1/0;for(let e=0;e<h;e+=1){let t=o[e],n=I===`x`?t[0]:I===`y`?t[1]:t[2],r=Math.abs(n-a);r<s&&(s=r)}let c=s+.001*r,l=[],u=1/0,d=1/0;for(let e=0;e<h;e+=1){let t=o[e],n=I===`x`?t[0]:I===`y`?t[1]:t[2];if(Math.abs(n-a)<=c){l.push(e);let n=I===`x`?t[1]:t[0],r=I===`z`?t[1]:t[2];Math.abs(r)<u&&(u=Math.abs(r)),Math.abs(n)<d&&(d=Math.abs(n))}}let f=.001*i;for(let r of l){let i=o[r],a=I===`x`?i[1]:i[0],s=I===`z`?i[1]:i[2];A[r]|=e,Math.abs(s)<=u+f&&(A[r]|=n),Math.abs(a)<=d+f&&(A[r]|=t)}}let L=new Uint32Array(Math.max(1,_)*4),R=new Float32Array(Math.max(1,_)*4),z=new Uint32Array(Math.max(1,_)),B=0,V=0;for(let e=0;e<_;e+=1){let t=c[e];T[t.i0].push(e),T[t.i1].push(e),T[t.i2].push(e);let n=0,r=w[t.i0];for(let e=0;e<r.length;e+=1){let i=r[e]>>>2,a=S[i*4+0],o=S[i*4+1],s=S[i*4+2],c=S[i*4+3],l=a===t.i1||o===t.i1||s===t.i1||c===t.i1,u=a===t.i2||o===t.i2||s===t.i2||c===t.i2;if(l&&u){n=i;break}}z[e]=n;let i=y[t.i0],a=y[t.i1],o=y[t.i2],s=[a[0]-i[0],a[1]-i[1],a[2]-i[2]],l=[o[0]-i[0],o[1]-i[1],o[2]-i[2]],u=s[1]*l[2]-s[2]*l[1],d=s[2]*l[0]-s[0]*l[2],f=s[0]*l[1]-s[1]*l[0],p=Math.hypot(u,d,f)||1;u/=p,d/=p,f/=p,L[e*4+0]=t.i0,L[e*4+1]=t.i1,L[e*4+2]=t.i2,L[e*4+3]=t.faceTag,R[e*4+0]=u,R[e*4+1]=d,R[e*4+2]=f,R[e*4+3]=t.area,t.faceTag===J.INNER_CAVITY&&(B+=1),t.faceTag===J.EXTERIOR&&(V+=1)}let H=new Uint32Array(h+1),U=0;for(let e=0;e<h;e+=1)H[e]=U,U+=w[e].length;H[h]=U;let W=new Uint32Array(Math.max(1,U));for(let e=0;e<h;e+=1){let t=H[e],n=w[e];for(let e=0;e<n.length;e+=1)W[t+e]=n[e]}let G=new Uint32Array(h+1),K=0;for(let e=0;e<h;e+=1)G[e]=K,K+=T[e].length;G[h]=K;let q=new Uint32Array(Math.max(1,K));for(let e=0;e<h;e+=1){let t=G[e],n=T[e];for(let e=0;e<n.length;e+=1)q[t+e]=n[e]}let Y=new Float32Array(h*12);for(let e=0;e<h;e+=1){let t=e*6,n=_e(x[t+0],x[t+1],x[t+2],x[t+3],x[t+4],x[t+5],A[e]),r=e*12;Y[r+0]=n[0][0],Y[r+1]=n[0][1],Y[r+2]=n[0][2],Y[r+3]=0,Y[r+4]=n[1][0],Y[r+5]=n[1][1],Y[r+6]=n[1][2],Y[r+7]=0,Y[r+8]=n[2][0],Y[r+9]=n[2][1],Y[r+10]=n[2][2],Y[r+11]=0}return{nodeCount:h,tetCount:g,triCount:_,innerTriCount:B,outerTriCount:V,nodesWorld:y,nodesLocal:o,nodalMassKg:b,bcMask:A,tetIdxBuf:S,tetRestBuf:C,triIdxBuf:L,triGeomBuf:R,triTetIdx:z,nodeTetOffsets:H,nodeTetList:W,nodeTriOffsets:G,nodeTriList:q,blockMinvRows:Y,totalMeshVolumeM3:O,totalMeshMassKg:O*v.rhoSolid,minEdgeM:Number.isFinite(k)?k:.02}}var Z=`
const STEFAN_BOLTZMANN: f32 = 5.670374e-8;

struct FeaUniforms {
  // x = lame_lambda_pa, y = lame_mu_pa, z = alpha_linear_per_k, w = ref_temp_k
  elastic: vec4<f32>,
  // x = rho_solid, y = cp_j_kgk, z = k_therm_wmk, w = yield_mpa_300k
  material: vec4<f32>,
  // x = melt_temp_k, y = dt_therm, z = emissivity, w = node_wgs_f32
  solver: vec4<f32>,
  // x = p_inner_pa, y = p_outer_pa, z = end_cap_pressure_pa, w = gravity_y
  loads: vec4<f32>,
  // x = t_inner_k, y = h_inner_wm2k, z = t_outer_k, w = h_outer_wm2k
  thermal_bc: vec4<f32>,
  // xyz = solid world center, w = inner_radius_m
  geom: vec4<f32>,
  // x = t_inner_axial_grad_k_per_m, y = t_inner_vert_grad_k_per_m, z = half_len_m, w = unused
  thermal_grad: vec4<f32>,
  // x = node_count, y = tet_count, z = tri_count, w = axis_id (0=x, 1=y, 2=z)
  counts: vec4<u32>,
};

struct FeaNode {
  rest_m: vec4<f32>,     // xyz = rest world pos (m), w = physical nodal mass (kg)
  disp_t: vec4<f32>,     // xyz = displacement u (m), w = temperature T (K)
  bc_aux: vec4<f32>,     // x = bc_mask_f32, y = temp_next_k, z = unused, w = unused
};

// Interleaved per-node PCG & 3x3 Block-Jacobi state (8 vec4 = 128 bytes/node -> max cache locality!)
struct PcgNode {
  rhs_b: vec4<f32>,      // xyz = RHS load vector b (N), w = unused
  res_r: vec4<f32>,      // xyz = residual r = b - K*u, w = unused
  pre_z: vec4<f32>,      // xyz = preconditioned z = M_inv * r, w = unused
  dir_p: vec4<f32>,      // xyz = conjugate search direction p, w = unused
  ap_q:  vec4<f32>,      // xyz = matrix-vector product q = K * p, w = unused
  minv0: vec4<f32>,      // xyz = row 0 of exact 3x3 K_ii^-1
  minv1: vec4<f32>,      // xyz = row 1 of exact 3x3 K_ii^-1
  minv2: vec4<f32>,      // xyz = row 2 of exact 3x3 K_ii^-1
};

struct TetRest {
  r0_v: vec4<f32>,       // xyz = grad N1 (row0 of Dm^-1), w = rest volume V_e
  r1_p: vec4<f32>,       // xyz = grad N2 (row1 of Dm^-1), w = unused
  r2_p: vec4<f32>,       // xyz = grad N3 (row2 of Dm^-1), w = unused
};

struct TetStress {
  metrics: vec4<f32>,    // x = von_mises_mpa, y = hoop_stress_mpa, z = yield_ratio, w = strain_energy_j
};

fn corner_grad(tr: TetRest, corner: u32) -> vec3<f32> {
  let g1 = tr.r0_v.xyz;
  let g2 = tr.r1_p.xyz;
  let g3 = tr.r2_p.xyz;
  if (corner == 1u) { return g1; }
  if (corner == 2u) { return g2; }
  if (corner == 3u) { return g3; }
  return -(g1 + g2 + g3);
}

fn mask_bc(v: vec3<f32>, bcm: u32) -> vec3<f32> {
  return vec3<f32>(
    select(v.x, 0.0, (bcm & 1u) != 0u),
    select(v.y, 0.0, (bcm & 2u) != 0u),
    select(v.z, 0.0, (bcm & 4u) != 0u)
  );
}

fn apply_block_minv(pn: PcgNode, v: vec3<f32>) -> vec3<f32> {
  return vec3<f32>(
    dot(pn.minv0.xyz, v),
    dot(pn.minv1.xyz, v),
    dot(pn.minv2.xyz, v)
  );
}

// Exact linear 3D Lamé tetrahedral stiffness action for corner a of element e: +V * sigma(v) * grad N_a!
fn eval_tet_stiff_corner(
  v0: vec3<f32>, v1: vec3<f32>, v2: vec3<f32>, v3: vec3<f32>,
  tr: TetRest, corner: u32, lam: f32, mu: f32
) -> vec3<f32> {
  let g1 = tr.r0_v.xyz;
  let g2 = tr.r1_p.xyz;
  let g3 = tr.r2_p.xyz;
  let dv1 = v1 - v0;
  let dv2 = v2 - v0;
  let dv3 = v3 - v0;
  let h0 = dv1.x * g1 + dv2.x * g2 + dv3.x * g3;
  let h1 = dv1.y * g1 + dv2.y * g2 + dv3.y * g3;
  let h2 = dv1.z * g1 + dv2.z * g2 + dv3.z * g3;
  let exx = h0.x;
  let eyy = h1.y;
  let ezz = h2.z;
  let exy = 0.5 * (h0.y + h1.x);
  let exz = 0.5 * (h0.z + h2.x);
  let eyz = 0.5 * (h1.z + h2.y);
  let tr_e = exx + eyy + ezz;
  let sxx = lam * tr_e + 2.0 * mu * exx;
  let syy = lam * tr_e + 2.0 * mu * eyy;
  let szz = lam * tr_e + 2.0 * mu * ezz;
  let sxy = 2.0 * mu * exy;
  let sxz = 2.0 * mu * exz;
  let syz = 2.0 * mu * eyz;
  let ga = corner_grad(tr, corner);
  let vol = tr.r0_v.w;
  return vol * vec3<f32>(
    sxx * ga.x + sxy * ga.y + sxz * ga.z,
    sxy * ga.x + syy * ga.y + syz * ga.z,
    sxz * ga.x + syz * ga.y + szz * ga.z
  );
}
`,xe=`
${Z}

@group(0) @binding(0) var<uniform> u: FeaUniforms;
@group(0) @binding(1) var<storage, read_write> nodes: array<FeaNode>;
@group(0) @binding(2) var<storage, read> tet_idx: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> tet_rest: array<TetRest>;
@group(0) @binding(4) var<storage, read> node_tet_off: array<u32>;
@group(0) @binding(5) var<storage, read> node_tet_list: array<u32>;
@group(0) @binding(6) var<storage, read_write> pcg: array<PcgNode>;

@compute @workgroup_size(64)
fn fea_step_thermal_and_tet_rhs(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= u.counts.x) { return; }

  let nd = nodes[i];
  let bcm = u32(round(nd.bc_aux.x));
  let off0 = node_tet_off[i];
  let off1 = node_tet_off[i + 1u];

  let bulk3 = 3.0 * u.elastic.x + 2.0 * u.elastic.y; // 3*lambda + 2*mu = 3*K!
  let alpha_l = u.elastic.z;
  let t_ref = u.elastic.w;
  let k_th = u.material.z;

  var q_cond = 0.0;
  var f_therm = vec3<f32>(0.0);

  for (var ptr = off0; ptr < off1; ptr = ptr + 1u) {
    let packed = node_tet_list[ptr];
    let e = packed >> 2u;
    let corner = packed & 3u;
    let idx = tet_idx[e];
    let tr = tet_rest[e];
    let vol = tr.r0_v.w;
    let ga = corner_grad(tr, corner);

    let t0 = nodes[idx.x].disp_t.w;
    let t1 = nodes[idx.y].disp_t.w;
    let t2 = nodes[idx.z].disp_t.w;
    let t3 = nodes[idx.w].disp_t.w;

    // 3D Galerkin Fourier conduction: q_a = -V * k * (grad T . grad N_a)
    let grad_t = (t1 - t0) * tr.r0_v.xyz + (t2 - t0) * tr.r1_p.xyz + (t3 - t0) * tr.r2_p.xyz;
    q_cond = q_cond - vol * k_th * dot(grad_t, ga);

    // Exact Grüneisen thermal expansion load vector: f_th_a = +V * (3K * alpha * (T_e - T_ref)) * grad N_a!
    let t_elem = 0.25 * (t0 + t1 + t2 + t3);
    let sig_th = bulk3 * alpha_l * (t_elem - t_ref);
    f_therm = f_therm + (vol * sig_th) * ga;
  }

  // Store conduction rate into bc_aux.y (boundary convection/radiation adds next!) & gravity + thermal RHS into pcg[i].rhs_b!
  nodes[i].bc_aux.y = q_cond;
  let f_grav = vec3<f32>(0.0, nd.rest_m.w * u.loads.w, 0.0);
  pcg[i].rhs_b = vec4<f32>(mask_bc(f_therm + f_grav, bcm), 0.0);
}
`,Se=`
${Z}

@group(0) @binding(0) var<uniform> u: FeaUniforms;
@group(0) @binding(1) var<storage, read_write> nodes: array<FeaNode>;
@group(0) @binding(2) var<storage, read> tri_idx: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> tri_geom: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> node_tri_off: array<u32>;
@group(0) @binding(5) var<storage, read> node_tri_list: array<u32>;
@group(0) @binding(6) var<storage, read_write> pcg: array<PcgNode>;

@compute @workgroup_size(64)
fn fea_add_boundary_rhs(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= u.counts.x) { return; }

  var nd = nodes[i];
  let bcm = u32(round(nd.bc_aux.x));
  let off0 = node_tri_off[i];
  let off1 = node_tri_off[i + 1u];
  let eps_rad = clamp(u.solver.z, 0.0, 1.0);

  var f_bc = vec3<f32>(0.0);
  var q_bc = 0.0;

  for (var ptr = off0; ptr < off1; ptr = ptr + 1u) {
    let tid = node_tri_list[ptr];
    let ti = tri_idx[tid];
    let tg = tri_geom[tid];
    let n_out = tg.xyz;
    let a3 = tg.w / 3.0;
    let tag = ti.w;
    let t_s = (nodes[ti.x].disp_t.w + nodes[ti.y].disp_t.w + nodes[ti.z].disp_t.w) / 3.0;
    let ts2 = t_s * t_s;

    if (tag == 1u) {
      // INNER_CAVITY: pressure P_inner pushes into wall (-P_inner * n_out * A/3) + spatially varying inner T(x, y)!
      f_bc = f_bc - (u.loads.x * a3) * n_out;
      let tri_c = (nodes[ti.x].rest_m.xyz + nodes[ti.y].rest_m.xyz + nodes[ti.z].rest_m.xyz) / 3.0 - u.geom.xyz;
      let ax_s = select(select(tri_c.z, tri_c.y, u.counts.w == 1u), tri_c.x, u.counts.w == 0u);
      let t_in = clamp(
        u.thermal_bc.x + ax_s * u.thermal_grad.x + tri_c.y * u.thermal_grad.y,
        4.0,
        max(600.0, u.solver.x * 1.1)
      );
      let ti2 = t_in * t_in;
      q_bc = q_bc + (u.thermal_bc.y * (t_in - t_s) + eps_rad * STEFAN_BOLTZMANN * (ti2 * ti2 - ts2 * ts2)) * a3;
    } else if (tag == 0u) {
      // EXTERIOR: external pressure P_outer + ambient convection/radiation
      f_bc = f_bc - (u.loads.y * a3) * n_out;
      let t_out = u.thermal_bc.z;
      let to2 = t_out * t_out;
      q_bc = q_bc + (u.thermal_bc.w * (t_out - t_s) + eps_rad * STEFAN_BOLTZMANN * (to2 * to2 - ts2 * ts2)) * a3;
    } else if (tag == 2u || tag == 3u) {
      // Closed pressure-vessel end cap axial thrust (+P_cap * n_out * A/3)
      f_bc = f_bc + (u.loads.z * a3) * n_out;
    }
  }

  // Exact physical-mass Fourier thermal integration!
  let q_tot = nd.bc_aux.y + q_bc;
  let c_nodal = max(1e-3, nd.rest_m.w * u.material.y);
  let dt_th = max(1e-6, u.solver.y);
  let melt_k = max(350.0, u.solver.x);
  let d_t = clamp((q_tot / c_nodal) * dt_th, -140.0, 140.0);
  nd.disp_t.w = clamp(nd.disp_t.w + d_t, 4.0, melt_k * 1.15);
  nodes[i] = nd;

  pcg[i].rhs_b = vec4<f32>(mask_bc(pcg[i].rhs_b.xyz + f_bc, bcm), 0.0);
}
`,Ce=`
${Z}

@group(0) @binding(0) var<uniform> u: FeaUniforms;
@group(0) @binding(1) var<storage, read> nodes: array<FeaNode>;
@group(0) @binding(2) var<storage, read> tet_idx: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> tet_rest: array<TetRest>;
@group(0) @binding(4) var<storage, read> node_tet_off: array<u32>;
@group(0) @binding(5) var<storage, read> node_tet_list: array<u32>;
@group(0) @binding(6) var<storage, read_write> pcg: array<PcgNode>;
@group(0) @binding(7) var<storage, read_write> wg_dots: array<vec4<f32>>;

var<workgroup> sh_dot: array<f32, 64>;

@compute @workgroup_size(64)
fn fea_pcg_init(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let i = gid.x;
  let lidx = lid.x;
  var rz = 0.0;

  if (i < u.counts.x) {
    let bcm = u32(round(nodes[i].bc_aux.x));
    let off0 = node_tet_off[i];
    let off1 = node_tet_off[i + 1u];
    let lam = u.elastic.x;
    let mu = u.elastic.y;

    var ku = vec3<f32>(0.0);
    for (var ptr = off0; ptr < off1; ptr = ptr + 1u) {
      let packed = node_tet_list[ptr];
      let e = packed >> 2u;
      let corner = packed & 3u;
      let idx = tet_idx[e];
      ku = ku + eval_tet_stiff_corner(
        nodes[idx.x].disp_t.xyz, nodes[idx.y].disp_t.xyz, nodes[idx.z].disp_t.xyz, nodes[idx.w].disp_t.xyz,
        tet_rest[e], corner, lam, mu
      );
    }

    var pn = pcg[i];
    let r = mask_bc(pn.rhs_b.xyz - ku, bcm);
    let z = mask_bc(apply_block_minv(pn, r), bcm);
    pn.res_r = vec4<f32>(r, 0.0);
    pn.pre_z = vec4<f32>(z, 0.0);
    pn.dir_p = vec4<f32>(z, 0.0);
    pcg[i] = pn;
    rz = dot(r, z);
  }

  sh_dot[lidx] = rz;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) { sh_dot[lidx] = sh_dot[lidx] + sh_dot[lidx + s]; }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (lidx == 0u) { wg_dots[wid.x].y = sh_dot[0]; }
}
`,we=`
${Z}

@group(0) @binding(0) var<uniform> u: FeaUniforms;
@group(0) @binding(1) var<storage, read> nodes: array<FeaNode>;
@group(0) @binding(2) var<storage, read> tet_idx: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> tet_rest: array<TetRest>;
@group(0) @binding(4) var<storage, read> node_tet_off: array<u32>;
@group(0) @binding(5) var<storage, read> node_tet_list: array<u32>;
@group(0) @binding(6) var<storage, read_write> pcg: array<PcgNode>;
@group(0) @binding(7) var<storage, read_write> wg_dots: array<vec4<f32>>;

var<workgroup> sh_dot: array<f32, 64>;

@compute @workgroup_size(64)
fn fea_pcg_ap(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let i = gid.x;
  let lidx = lid.x;
  var pap = 0.0;

  if (i < u.counts.x) {
    let bcm = u32(round(nodes[i].bc_aux.x));
    let off0 = node_tet_off[i];
    let off1 = node_tet_off[i + 1u];
    let lam = u.elastic.x;
    let mu = u.elastic.y;

    var q = vec3<f32>(0.0);
    for (var ptr = off0; ptr < off1; ptr = ptr + 1u) {
      let packed = node_tet_list[ptr];
      let e = packed >> 2u;
      let corner = packed & 3u;
      let idx = tet_idx[e];
      q = q + eval_tet_stiff_corner(
        pcg[idx.x].dir_p.xyz, pcg[idx.y].dir_p.xyz, pcg[idx.z].dir_p.xyz, pcg[idx.w].dir_p.xyz,
        tet_rest[e], corner, lam, mu
      );
    }
    let q_m = mask_bc(q, bcm);
    pcg[i].ap_q = vec4<f32>(q_m, 0.0);
    pap = dot(pcg[i].dir_p.xyz, q_m);
  }

  sh_dot[lidx] = pap;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) { sh_dot[lidx] = sh_dot[lidx] + sh_dot[lidx + s]; }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (lidx == 0u) { wg_dots[wid.x].x = sh_dot[0]; }
}
`,Te=`
${Z}

@group(0) @binding(0) var<uniform> u: FeaUniforms;
@group(0) @binding(1) var<storage, read_write> nodes: array<FeaNode>;
@group(0) @binding(2) var<storage, read_write> pcg: array<PcgNode>;
@group(0) @binding(3) var<storage, read_write> wg_dots: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> scalars: array<vec4<f32>>; // [0]: x=alpha, y=beta, z=rz_cur, w=pAp

var<workgroup> sh_s: array<f32, 64>;

@compute @workgroup_size(64)
fn fea_pcg_reduce_rz0(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  let nw = max(1u, u32(round(u.solver.w)));
  var acc = 0.0;
  var k = lidx;
  loop {
    if (k >= nw) { break; }
    acc = acc + wg_dots[k].y;
    k = k + 64u;
  }
  sh_s[lidx] = acc;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) { sh_s[lidx] = sh_s[lidx] + sh_s[lidx + s]; }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (lidx == 0u) {
    scalars[0] = vec4<f32>(0.0, 0.0, max(0.0, sh_s[0]), 1.0);
  }
}

@compute @workgroup_size(64)
fn fea_pcg_reduce_alpha(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  let nw = max(1u, u32(round(u.solver.w)));
  var acc = 0.0;
  var k = lidx;
  loop {
    if (k >= nw) { break; }
    acc = acc + wg_dots[k].x;
    k = k + 64u;
  }
  sh_s[lidx] = acc;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) { sh_s[lidx] = sh_s[lidx] + sh_s[lidx + s]; }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (lidx == 0u) {
    let pap = sh_s[0];
    let rz = scalars[0].z;
    let alpha = select(0.0, rz / pap, pap > 1e-24 && rz > 1e-24);
    scalars[0].x = alpha;
    scalars[0].w = pap;
  }
}

@compute @workgroup_size(64)
fn fea_pcg_update_xr(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let i = gid.x;
  let lidx = lid.x;
  var rz_new = 0.0;

  if (i < u.counts.x) {
    let alpha = scalars[0].x;
    let bcm = u32(round(nodes[i].bc_aux.x));
    var pn = pcg[i];
    let u_new = mask_bc(nodes[i].disp_t.xyz + alpha * pn.dir_p.xyz, bcm);
    nodes[i].disp_t.x = u_new.x;
    nodes[i].disp_t.y = u_new.y;
    nodes[i].disp_t.z = u_new.z;

    let r_new = mask_bc(pn.res_r.xyz - alpha * pn.ap_q.xyz, bcm);
    let z_new = mask_bc(apply_block_minv(pn, r_new), bcm);
    pn.res_r = vec4<f32>(r_new, 0.0);
    pn.pre_z = vec4<f32>(z_new, 0.0);
    pcg[i] = pn;
    rz_new = dot(r_new, z_new);
  }

  sh_s[lidx] = rz_new;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) { sh_s[lidx] = sh_s[lidx] + sh_s[lidx + s]; }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (lidx == 0u) { wg_dots[wid.x].y = sh_s[0]; }
}

@compute @workgroup_size(64)
fn fea_pcg_reduce_beta(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  let nw = max(1u, u32(round(u.solver.w)));
  var acc = 0.0;
  var k = lidx;
  loop {
    if (k >= nw) { break; }
    acc = acc + wg_dots[k].y;
    k = k + 64u;
  }
  sh_s[lidx] = acc;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) { sh_s[lidx] = sh_s[lidx] + sh_s[lidx + s]; }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (lidx == 0u) {
    let rz_new = max(0.0, sh_s[0]);
    let rz_old = scalars[0].z;
    let beta = select(0.0, rz_new / rz_old, rz_old > 1e-24 && rz_new > 1e-24);
    scalars[0].y = beta;
    scalars[0].z = rz_new;
  }
}

@compute @workgroup_size(64)
fn fea_pcg_update_p(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= u.counts.x) { return; }
  let beta = scalars[0].y;
  let bcm = u32(round(nodes[i].bc_aux.x));
  var pn = pcg[i];
  pn.dir_p = vec4<f32>(mask_bc(pn.pre_z.xyz + beta * pn.dir_p.xyz, bcm), 0.0);
  pcg[i] = pn;
}
`,Ee=`
${Z}

@group(0) @binding(0) var<uniform> u: FeaUniforms;
@group(0) @binding(1) var<storage, read> nodes: array<FeaNode>;
@group(0) @binding(2) var<storage, read> tet_idx: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> tet_rest: array<TetRest>;
@group(0) @binding(4) var<storage, read_write> tet_out: array<TetStress>;
@group(0) @binding(5) var<storage, read_write> wg_tet_sum: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> wg_node_sum: array<vec4<f32>>;

var<workgroup> sh_t: array<vec4<f32>, 64>;
var<workgroup> sh_n: array<vec4<f32>, 64>;

@compute @workgroup_size(64)
fn fea_eval_tet_stress(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let e = gid.x;
  let lidx = lid.x;
  var metrics = vec4<f32>(0.0);

  if (e < u.counts.y) {
    let idx = tet_idx[e];
    let n0 = nodes[idx.x];
    let n1 = nodes[idx.y];
    let n2 = nodes[idx.z];
    let n3 = nodes[idx.w];
    let tr = tet_rest[e];
    let vol = tr.r0_v.w;
    let g1 = tr.r0_v.xyz;
    let g2 = tr.r1_p.xyz;
    let g3 = tr.r2_p.xyz;

    let du1 = n1.disp_t.xyz - n0.disp_t.xyz;
    let du2 = n2.disp_t.xyz - n0.disp_t.xyz;
    let du3 = n3.disp_t.xyz - n0.disp_t.xyz;
    let h0 = du1.x * g1 + du2.x * g2 + du3.x * g3;
    let h1 = du1.y * g1 + du2.y * g2 + du3.y * g3;
    let h2 = du1.z * g1 + du2.z * g2 + du3.z * g3;

    let exx = h0.x;
    let eyy = h1.y;
    let ezz = h2.z;
    let exy = 0.5 * (h0.y + h1.x);
    let exz = 0.5 * (h0.z + h2.x);
    let eyz = 0.5 * (h1.z + h2.y);

    let t_elem = 0.25 * (n0.disp_t.w + n1.disp_t.w + n2.disp_t.w + n3.disp_t.w);
    let eps_th = u.elastic.z * (t_elem - u.elastic.w);
    let el_xx = exx - eps_th;
    let el_yy = eyy - eps_th;
    let el_zz = ezz - eps_th;
    let tr_el = el_xx + el_yy + el_zz;

    let lam = u.elastic.x;
    let mu = u.elastic.y;
    let sxx = lam * tr_el + 2.0 * mu * el_xx;
    let syy = lam * tr_el + 2.0 * mu * el_yy;
    let szz = lam * tr_el + 2.0 * mu * el_zz;
    let sxy = 2.0 * mu * exy;
    let sxz = 2.0 * mu * exz;
    let syz = 2.0 * mu * eyz;

    let d1 = sxx - syy;
    let d2 = syy - szz;
    let d3 = szz - sxx;
    let vm_mpa = sqrt(max(0.0, 0.5 * (d1 * d1 + d2 * d2 + d3 * d3) + 3.0 * (sxy * sxy + sxz * sxz + syz * syz))) * 1e-6;

    let c_pos = 0.25 * (n0.rest_m.xyz + n1.rest_m.xyz + n2.rest_m.xyz + n3.rest_m.xyz) - u.geom.xyz;
    var t_hat = vec3<f32>(0.0, 0.0, 1.0);
    if (u.counts.w == 0u) {
      let r_len = max(1e-5, sqrt(c_pos.y * c_pos.y + c_pos.z * c_pos.z));
      t_hat = vec3<f32>(0.0, -c_pos.z / r_len, c_pos.y / r_len);
    } else if (u.counts.w == 1u) {
      let r_len = max(1e-5, sqrt(c_pos.x * c_pos.x + c_pos.z * c_pos.z));
      t_hat = vec3<f32>(-c_pos.z / r_len, 0.0, c_pos.x / r_len);
    } else {
      let r_len = max(1e-5, sqrt(c_pos.x * c_pos.x + c_pos.y * c_pos.y));
      t_hat = vec3<f32>(-c_pos.y / r_len, c_pos.x / r_len, 0.0);
    }
    let st_v = vec3<f32>(
      sxx * t_hat.x + sxy * t_hat.y + sxz * t_hat.z,
      sxy * t_hat.x + syy * t_hat.y + syz * t_hat.z,
      sxz * t_hat.x + syz * t_hat.y + szz * t_hat.z
    );
    let hoop_mpa = dot(t_hat, st_v) * 1e-6;

    let melt_k = max(350.0, u.solver.x);
    let y_eff_mpa = max(2.0, u.material.w * max(0.18, 1.0 - max(0.0, t_elem - 520.0) / max(300.0, melt_k - 450.0)));
    let yield_rat = vm_mpa / y_eff_mpa;
    let strain_e_j = max(0.0, 0.5 * vol * (sxx * el_xx + syy * el_yy + szz * el_zz + 2.0 * (sxy * exy + sxz * exz + syz * eyz)));
    metrics = vec4<f32>(vm_mpa, hoop_mpa, yield_rat, strain_e_j);
    tet_out[e] = TetStress(metrics);
  }

  sh_t[lidx] = metrics;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) {
      let a = sh_t[lidx];
      let b = sh_t[lidx + s];
      sh_t[lidx] = vec4<f32>(max(a.x, b.x), a.y + b.y, max(a.z, b.z), a.w + b.w);
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (lidx == 0u) { wg_tet_sum[wid.x] = sh_t[0]; }
}

@compute @workgroup_size(64)
fn fea_reduce_nodes(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let i = gid.x;
  let lidx = lid.x;
  var max_d = 0.0;
  var max_t = 0.0;
  var min_t = 1e9;
  var rad_u = 0.0;

  if (i < u.counts.x) {
    let nd = nodes[i];
    let disp = nd.disp_t.xyz;
    let temp = nd.disp_t.w;
    max_d = length(disp);
    max_t = temp;
    min_t = temp;
    let rel = nd.rest_m.xyz - u.geom.xyz;
    if (u.counts.w == 0u) {
      let r_len = max(1e-5, sqrt(rel.y * rel.y + rel.z * rel.z));
      rad_u = (disp.y * rel.y + disp.z * rel.z) / r_len;
    } else if (u.counts.w == 1u) {
      let r_len = max(1e-5, sqrt(rel.x * rel.x + rel.z * rel.z));
      rad_u = (disp.x * rel.x + disp.z * rel.z) / r_len;
    } else {
      let r_len = max(1e-5, sqrt(rel.x * rel.x + rel.y * rel.y));
      rad_u = (disp.x * rel.x + disp.y * rel.y) / r_len;
    }
  }

  sh_n[lidx] = vec4<f32>(max_d, max_t, -min_t, rad_u);
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) {
      let a = sh_n[lidx];
      let b = sh_n[lidx + s];
      sh_n[lidx] = vec4<f32>(max(a.x, b.x), max(a.y, b.y), max(a.z, b.z), a.w + b.w);
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (lidx == 0u) { wg_node_sum[wid.x] = vec4<f32>(sh_n[0].x, sh_n[0].y, -sh_n[0].z, sh_n[0].w); }
}
`;function De(t,{solid:n,radialLayers:r=2,axialDivs:i=8,circumferentialDivs:a=24,gridDivs:o=10,boundaryMode:s=`vessel-symmetric`,refTempK:c=300,initialTempK:l=void 0,pInnerPa:u=0,pOuterPa:d=0,closedEnds:f=!0,gravityY:p=0,tInnerK:m=300,hInnerWM2K:h=0,tOuterK:g=300,hOuterWM2K:_=0,emissivity:v=.35,label:y=`ulg-convex-solid-fea`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createConvexSolidFeaSessionWebGpu requires a live WebGPU GPUDevice`);if(!n||n.schema!==`peercompute.ulg.convex-solid.v1`)throw TypeError(`createConvexSolidFeaSessionWebGpu requires a canonical peercompute.ulg.convex-solid.v1 solid`);let b=be(n,{radialLayers:r,axialDivs:i,circumferentialDivs:a,gridDivs:o,boundaryMode:s}),x=n.material,S=b.nodeCount,C=b.tetCount,w=b.triCount,T=Math.max(1,Math.ceil(S/64)),E=Math.max(1,Math.ceil(C/64)),D=Number.isFinite(Number(l))?Number(l):n.initialTempK,O=new Float32Array(S*12),k=new Float32Array(S*32);for(let e=0;e<S;e+=1){let t=e*12,n=b.nodesWorld[e];O[t+0]=n[0],O[t+1]=n[1],O[t+2]=n[2],O[t+3]=Math.max(1e-6,b.nodalMassKg[e]),O[t+4]=0,O[t+5]=0,O[t+6]=0,O[t+7]=D,O[t+8]=b.bcMask[e],O[t+9]=0,O[t+10]=0,O[t+11]=0;let r=e*32,i=e*12;for(let e=0;e<12;e+=1)k[r+20+e]=b.blockMinvRows[i+e]}let A=t.createBuffer({label:`${y}-u`,size:128,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),j=t.createBuffer({label:`${y}-nodes`,size:O.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});t.queue.writeBuffer(j,0,O);let M=t.createBuffer({label:`${y}-pcg`,size:k.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(M,0,k);let N=t.createBuffer({label:`${y}-tet-idx`,size:b.tetIdxBuf.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(N,0,b.tetIdxBuf);let P=t.createBuffer({label:`${y}-tet-rest`,size:b.tetRestBuf.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(P,0,b.tetRestBuf);let F=t.createBuffer({label:`${y}-nt-off`,size:b.nodeTetOffsets.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(F,0,b.nodeTetOffsets);let I=t.createBuffer({label:`${y}-nt-lst`,size:b.nodeTetList.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(I,0,b.nodeTetList);let L=t.createBuffer({label:`${y}-tri-idx`,size:b.triIdxBuf.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(L,0,b.triIdxBuf);let R=t.createBuffer({label:`${y}-tri-geom`,size:b.triGeomBuf.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(R,0,b.triGeomBuf);let z=t.createBuffer({label:`${y}-tri-tet`,size:b.triTetIdx.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(z,0,b.triTetIdx);let B=t.createBuffer({label:`${y}-nb-off`,size:b.nodeTriOffsets.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(B,0,b.nodeTriOffsets);let V=t.createBuffer({label:`${y}-nb-lst`,size:b.nodeTriList.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(V,0,b.nodeTriList);let H=t.createBuffer({label:`${y}-wg-dots`,size:T*16,usage:GPUBufferUsage.STORAGE}),U=t.createBuffer({label:`${y}-scalars`,size:32,usage:GPUBufferUsage.STORAGE}),W=t.createBuffer({label:`${y}-tet-out`,size:C*16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),G=t.createBuffer({label:`${y}-wg-tet`,size:E*16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),K=t.createBuffer({label:`${y}-wg-node`,size:T*16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),q=t.createBuffer({label:`${y}-wg-tet-r`,size:E*16,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),J=t.createBuffer({label:`${y}-wg-node-r`,size:T*16,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),Y=t.createShaderModule({label:`${y}-rhs-tet`,code:xe}),X=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),ee=t.createComputePipeline({layout:t.createPipelineLayout({bindGroupLayouts:[X]}),compute:{module:Y,entryPoint:`fea_step_thermal_and_tet_rhs`}}),te=t.createBindGroup({layout:X,entries:[{binding:0,resource:{buffer:A}},{binding:1,resource:{buffer:j}},{binding:2,resource:{buffer:N}},{binding:3,resource:{buffer:P}},{binding:4,resource:{buffer:F}},{binding:5,resource:{buffer:I}},{binding:6,resource:{buffer:M}}]}),ne=t.createShaderModule({label:`${y}-rhs-bc`,code:Se}),re=t.createComputePipeline({layout:t.createPipelineLayout({bindGroupLayouts:[X]}),compute:{module:ne,entryPoint:`fea_add_boundary_rhs`}}),ie=t.createBindGroup({layout:X,entries:[{binding:0,resource:{buffer:A}},{binding:1,resource:{buffer:j}},{binding:2,resource:{buffer:L}},{binding:3,resource:{buffer:R}},{binding:4,resource:{buffer:B}},{binding:5,resource:{buffer:V}},{binding:6,resource:{buffer:M}}]}),ae=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),oe=t.createShaderModule({label:`${y}-pcg-init`,code:Ce}),se=t.createComputePipeline({layout:t.createPipelineLayout({bindGroupLayouts:[ae]}),compute:{module:oe,entryPoint:`fea_pcg_init`}}),ce=t.createShaderModule({label:`${y}-pcg-ap`,code:we}),le=t.createComputePipeline({layout:t.createPipelineLayout({bindGroupLayouts:[ae]}),compute:{module:ce,entryPoint:`fea_pcg_ap`}}),ue=t.createBindGroup({layout:ae,entries:[{binding:0,resource:{buffer:A}},{binding:1,resource:{buffer:j}},{binding:2,resource:{buffer:N}},{binding:3,resource:{buffer:P}},{binding:4,resource:{buffer:F}},{binding:5,resource:{buffer:I}},{binding:6,resource:{buffer:M}},{binding:7,resource:{buffer:H}}]}),de=t.createShaderModule({label:`${y}-pcg-ops`,code:Te}),fe=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),he=t.createPipelineLayout({bindGroupLayouts:[fe]}),ge=t.createComputePipeline({layout:he,compute:{module:de,entryPoint:`fea_pcg_reduce_rz0`}}),_e=t.createComputePipeline({layout:he,compute:{module:de,entryPoint:`fea_pcg_reduce_alpha`}}),ve=t.createComputePipeline({layout:he,compute:{module:de,entryPoint:`fea_pcg_update_xr`}}),ye=t.createComputePipeline({layout:he,compute:{module:de,entryPoint:`fea_pcg_reduce_beta`}}),Z=t.createComputePipeline({layout:he,compute:{module:de,entryPoint:`fea_pcg_update_p`}}),De=t.createBindGroup({layout:fe,entries:[{binding:0,resource:{buffer:A}},{binding:1,resource:{buffer:j}},{binding:2,resource:{buffer:M}},{binding:3,resource:{buffer:H}},{binding:4,resource:{buffer:U}}]}),Oe=t.createShaderModule({label:`${y}-stress-red`,code:Ee}),ke=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),Ae=t.createPipelineLayout({bindGroupLayouts:[ke]}),je=t.createComputePipeline({layout:Ae,compute:{module:Oe,entryPoint:`fea_eval_tet_stress`}}),Me=t.createComputePipeline({layout:Ae,compute:{module:Oe,entryPoint:`fea_reduce_nodes`}}),Ne=t.createBindGroup({layout:ke,entries:[{binding:0,resource:{buffer:A}},{binding:1,resource:{buffer:j}},{binding:2,resource:{buffer:N}},{binding:3,resource:{buffer:P}},{binding:4,resource:{buffer:W}},{binding:5,resource:{buffer:G}},{binding:6,resource:{buffer:K}}]}),Q={pInnerPa:Number(u)||0,pOuterPa:Number(d)||0,closedEnds:!!f,gravityY:Number(p)||0,tInnerK:Number(m)||300,tInnerAxialGradKPerM:0,tInnerVertGradKPerM:0,hInnerWM2K:Number(h)||0,tOuterK:Number(g)||300,hOuterWM2K:Number(_)||0,emissivity:Number(v)||.35,refTempK:Number(c)||300};function Pe(){if(!Q.closedEnds||!n.isHollow||n.openEnds)return 0;let e=n.geometryMeta;if(e&&(e.kind===`cylinder`||e.kind===`frustum`)){let t=e.kind===`frustum`?.5*(e.r0+e.r1):e.radius,n=Math.max(0,t-e.wallThicknessM),r=Math.max(1e-6,t*t-n*n);return(Q.pInnerPa-Q.pOuterPa)*(n*n/r)}return 0}let Fe=n.geometryMeta?.axis===`y`?1:n.geometryMeta?.axis===`z`?2:0,Ie=(n.geometryMeta?.radius||.5)-(n.wallThicknessM||0),Le=Math.max(1e-5,.18*b.minEdgeM*b.minEdgeM/Math.max(1e-7,x.thermalDiffusivityM2S)),Re=!1,ze=!1,$=Object.freeze({schema:pe,solidId:n.id,materialId:x.materialId,materialFormula:x.formula,isHollow:n.isHollow,wallThicknessM:n.wallThicknessM,nodeCount:S,tetCount:C,triCount:w,meshMassKg:b.totalMeshMassKg,maxVonMisesMPa:0,avgHoopStressMPa:0,maxYieldRatio:0,safetyFactor:99,elasticStrainEnergyJ:0,maxDisplacementMm:0,avgRadialExpansionMm:0,maxTempK:D,minTempK:D,pInnerPa:Q.pInnerPa,accuracyTier:x.accuracyTier||e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1});function Be(e={}){Number.isFinite(Number(e.pInnerPa))&&(Q.pInnerPa=Number(e.pInnerPa)),Number.isFinite(Number(e.pOuterPa))&&(Q.pOuterPa=Number(e.pOuterPa)),e.closedEnds!==void 0&&(Q.closedEnds=!!e.closedEnds),Number.isFinite(Number(e.gravityY))&&(Q.gravityY=Number(e.gravityY)),Number.isFinite(Number(e.tInnerK))&&(Q.tInnerK=Number(e.tInnerK)),Number.isFinite(Number(e.tInnerAxialGradKPerM))&&(Q.tInnerAxialGradKPerM=Number(e.tInnerAxialGradKPerM)),Number.isFinite(Number(e.tInnerVertGradKPerM))&&(Q.tInnerVertGradKPerM=Number(e.tInnerVertGradKPerM)),Number.isFinite(Number(e.hInnerWM2K))&&(Q.hInnerWM2K=Math.max(0,Number(e.hInnerWM2K))),Number.isFinite(Number(e.tOuterK))&&(Q.tOuterK=Number(e.tOuterK)),Number.isFinite(Number(e.hOuterWM2K))&&(Q.hOuterWM2K=Math.max(0,Number(e.hOuterWM2K))),Number.isFinite(Number(e.emissivity))&&(Q.emissivity=Math.max(0,Math.min(1,Number(e.emissivity))))}function Ve(e,{iterations:r=48,dtThermalS:i=.05,requestReadback:a=!1}={}){if(ze)return!1;let o=Math.max(4,Math.min(200,Math.trunc(r))),s=Math.max(1e-6,Number(i)||.05),c=Math.max(1,Math.min(24,Math.ceil(s/Le))),l=Math.min(Le,s/c),u=Pe(),d=.5*(n.geometryMeta?.length||1),f=new ArrayBuffer(128);new Float32Array(f,0,28).set([x.lameLambdaPa,x.lameMuPa,x.alphaLinearPerK,Q.refTempK,x.rhoSolid,x.cpJKgK,x.thermalCondWMK,x.yieldMPa,x.meltTempK,l,Q.emissivity,T,Q.pInnerPa,Q.pOuterPa,u,Q.gravityY,Q.tInnerK,Q.hInnerWM2K,Q.tOuterK,Q.hOuterWM2K,n.transform.position[0],n.transform.position[1],n.transform.position[2],Ie,Q.tInnerAxialGradKPerM,Q.tInnerVertGradKPerM,d,0]),new Uint32Array(f,112,4).set([S,C,w,Fe]),t.queue.writeBuffer(A,0,f);let p=e.beginComputePass();for(let e=0;e<c;e+=1)p.setPipeline(ee),p.setBindGroup(0,te),p.dispatchWorkgroups(T),p.setPipeline(re),p.setBindGroup(0,ie),p.dispatchWorkgroups(T);p.setPipeline(se),p.setBindGroup(0,ue),p.dispatchWorkgroups(T),p.setPipeline(ge),p.setBindGroup(0,De),p.dispatchWorkgroups(1);for(let e=0;e<o;e+=1)p.setPipeline(le),p.setBindGroup(0,ue),p.dispatchWorkgroups(T),p.setPipeline(_e),p.setBindGroup(0,De),p.dispatchWorkgroups(1),p.setPipeline(ve),p.setBindGroup(0,De),p.dispatchWorkgroups(T),p.setPipeline(ye),p.setBindGroup(0,De),p.dispatchWorkgroups(1),p.setPipeline(Z),p.setBindGroup(0,De),p.dispatchWorkgroups(T);p.setPipeline(je),p.setBindGroup(0,Ne),p.dispatchWorkgroups(E),p.setPipeline(Me),p.setBindGroup(0,Ne),p.dispatchWorkgroups(T),p.end();let m=a&&!Re&&J.mapState===`unmapped`&&q.mapState===`unmapped`;return m&&(e.copyBufferToBuffer(K,0,J,0,T*16),e.copyBufferToBuffer(G,0,q,0,E*16)),m}async function He(){if(ze||Re)return $;Re=!0;try{await Promise.all([J.mapAsync(GPUMapMode.READ),q.mapAsync(GPUMapMode.READ)]);let t=new Float32Array(J.getMappedRange()),r=0,i=-1/0,a=1/0,o=0;for(let e=0;e<T;e+=1){let n=e*4;r=Math.max(r,t[n+0]),i=Math.max(i,t[n+1]),t[n+2]>0&&t[n+2]<1e8&&(a=Math.min(a,t[n+2])),o+=t[n+3]}J.unmap();let s=new Float32Array(q.getMappedRange()),c=0,l=0,u=0,d=0;for(let e=0;e<E;e+=1){let t=e*4;c=Math.max(c,s[t+0]),l+=s[t+1],u=Math.max(u,s[t+2]),d+=s[t+3]}q.unmap();let f=l/Math.max(1,C),p=u>1e-4?Math.min(99,1/u):99;$=Object.freeze({schema:pe,solidId:n.id,materialId:x.materialId,materialFormula:x.formula,isHollow:n.isHollow,wallThicknessM:n.wallThicknessM,nodeCount:S,tetCount:C,triCount:w,meshMassKg:b.totalMeshMassKg,maxVonMisesMPa:c,avgHoopStressMPa:f,maxYieldRatio:u,safetyFactor:p,elasticStrainEnergyJ:d,maxDisplacementMm:r*1e3,avgRadialExpansionMm:o/Math.max(1,S)*1e3,maxTempK:Number.isFinite(i)?i:D,minTempK:Number.isFinite(a)?a:D,pInnerPa:Q.pInnerPa,accuracyTier:x.accuracyTier||e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}catch{try{J.mapState===`mapped`&&J.unmap()}catch{}try{q.mapState===`mapped`&&q.unmap()}catch{}}finally{Re=!1}return $}async function Ue(e={}){if(ze)return $;let n=t.createCommandEncoder({label:`${y}-step`}),r=Ve(n,{...e,requestReadback:e.readTelemetry!==!1});return t.queue.submit([n.finish()]),r&&await He(),$}function We(){if(!ze){ze=!0;for(let e of[A,j,M,N,P,F,I,L,R,z,B,V,H,U,W,G,K,q,J])try{e.destroy()}catch{}}}function Ge(){return{nodeBuf:j,triIdxBuf:L,triGeomBuf:R,triTetBuf:z,tetOutBuf:W,triCount:w,nodeCount:S,tetCount:C,yieldMPa:x.yieldMPa,meltTempK:x.meltTempK,solidCenter:n.transform?.position||[0,0,0],materialId:x.materialId,formula:x.formula}}return Object.freeze({schema:pe,lawAdapter:me,solid:n,meshSummary:Object.freeze({nodeCount:S,tetCount:C,triCount:w,innerTriCount:b.innerTriCount,outerTriCount:b.outerTriCount,totalMeshVolumeM3:b.totalMeshVolumeM3,totalMeshMassKg:b.totalMeshMassKg,minEdgeM:b.minEdgeM}),getResidentNodesBuffer:()=>j,getResidentTetStressBuffer:()=>W,getResidentFeaRenderBuffers:Ge,getTelemetry:()=>$,setLoads:Be,encodeStep:Ve,finishReadback:He,step:Ue,dispose:We})}var Oe=`peercompute.ulg.universal-material-a3.v1`;Object.freeze({EMPTY:0,DIRECT_HETEROGENEOUS:1,FIT_NOW:2,LOOKUP:3,DIRECT_REFUSED:4}),Object.freeze({LOOKUP:0,DIRECT:1,DIRECT_DEBT:2}),Object.freeze({exactEvaluations:0,lookups:1,fits:2,refusedFits:3,directRegions:4,debt:5,adoptions:6,invalidMembers:7,verifyViolations:8,verifyMaxRelErrBits:9,verifyChecked:10});var ke=Object.freeze([`Fe97Ni3`,`Fe70Cr19Ni11`,`Cu`,`Nb3Sn`,`NbTi`,`REBCO`,`W`,`Ni71Mo16Cr7Fe5`,`Zr97_5Nb2_5`,`C_graphite`,`UO2`,`B4C`,`FLiBe`,`H2O`,`C_coal`,`Nb`]);function Ae(e=ke){let t=Array.isArray(e)&&e.length>0?e:ke,n=[],r=new Float32Array(t.length*24),i=new Map;for(let e=0;e<t.length;e+=1){let a=String(t[e]),o=U(a);i.set(a,e),i.set(a.toLowerCase(),e),o.key&&i.set(o.key,e);let s=+!!o.isMetal,c=+(o.bondClass===`ionic-eutectic-salt`),l=+(o.bondClass===`molecular-covalent`||a===`H2O`),u=Math.max(10,Number(o.rhoSolid)||1e3),d=Math.max(10,Number(o.rhoLiquid)||u*.92),f=Math.max(.05,(Number(o.bulkModulusPa)||2e9)*1e-9),p=Math.max(0,(Number(o.shearModulusPa)||0)*1e-9),m=Math.max(0,Number(o.yieldMPa)||0),h=Math.max(14,Number(o.meltTempK)||273.15),g=Math.max(h+20,Number(o.boilTempK)||h*1.8),_=Math.max(80,Number(o.cpJKgK)||500),v=Math.max(.02,Number(o.thermalCondWMK)||1),y=Math.max(1,(Number(o.latentHeatFusionJKg)||1e5)*.001),b=Math.max(40,Number(o.debyeTempK)||300),x=Math.max(.2,Number(o.gruneisenGamma)||1.5),S=Math.max(1e-5,Number(o.viscLiquidPaS)||.001),C=Math.max(1e-12,Number(o.electricalConductivitySPerM)||1e-6),w=Math.max(0,Number(o.tc0K)||0),T=Math.max(0,Number(o.bc2T)||0),E=0;w>1&&T>.2&&(E=Math.min(25e3,Math.max(350,22*T*Math.sqrt(w)*(w>40?1.8:1))));let D=o.family===`element`,O=s>.5?D?95:5.5:1,k=Math.max(0,Number(o.curieOrNeelTempK)||0),A=o.magneticPhase===`ferromagnetic`&&k>50?Math.max(20,Math.min(1800,Number(o.relativePermeability)||450)):Math.max(.999,Number(o.relativePermeability)||1),j=Array.isArray(o.f0Rgb)?(o.f0Rgb[0]+o.f0Rgb[1]+o.f0Rgb[2])/3:.15,M=Math.max(.03,Math.min(.97,1-j)),N=Math.max(.002,Number(o.molarMassKgMol)||.056),P=a===`C_coal`?720:a===`Zr97_5Nb2_5`?1120:s>.5?Math.max(680,h*.62):Math.max(950,h*.85),F=.025,I=0,L=.38,R=Array.isArray(o.constituents)?o.constituents:[],z=e=>R.some(t=>t.key===e)||o.key===e;z(`B`)?(F=3.2,L=.06):z(`U`)?(F=.145,I=.215,L=.36):z(`Zr`)?(F=.008,L=.28):z(`C`)&&!z(`Fe`)?(F=.003,L=.385):z(`H`)&&z(`O`)?(F=.022,L=1.45):z(`Li`)&&z(`Be`)?(F=.012,L=.42):z(`W`)?(F=.92,L=.32):(z(`Fe`)||z(`Ni`))&&(F=.18,L=.82);let B=e*24;r[B+0]=u,r[B+1]=d,r[B+2]=f,r[B+3]=p,r[B+4]=m,r[B+5]=h,r[B+6]=g,r[B+7]=_,r[B+8]=v,r[B+9]=y,r[B+10]=b,r[B+11]=x,r[B+12]=S,r[B+13]=C,r[B+14]=O,r[B+15]=w,r[B+16]=T,r[B+17]=E,r[B+18]=k,r[B+19]=A,n.push(Object.freeze({index:e,id:a,formula:o.formula,name:o.name,rhoSolid:u,rhoLiquid:d,K_GPa:f,G_GPa:p,yieldMPa:m,meltTempK:h,boilTempK:g,cpJKgK:_,thermalCondWMK:v,latentHeatFusionKJKg:y,debyeTempK:b,gruneisenGamma:x,viscLiquidPaS:S,sigma300SPerM:C,rrr:O,tc0K:w,bc2T:T,jc0MAM2:E,curieTempK:k,muR0:A,emissivity0:M,actTempK:P,molarMassKgMol:N,isMetal:s>.5,isIonicMelt:c>.5,isMolecularFluid:l>.5,sigA:F,sigF:I,sigS:L}))}let a=new Float32Array(n.length*7*4);for(let e=0;e<n.length;e+=1){let t=n[e],r=e*7*4;a[r+0]=t.rhoSolid,a[r+1]=t.rhoLiquid,a[r+2]=t.K_GPa,a[r+3]=t.G_GPa,a[r+4]=t.yieldMPa,a[r+5]=t.meltTempK,a[r+6]=t.boilTempK,a[r+7]=t.cpJKgK,a[r+8]=t.thermalCondWMK,a[r+9]=t.latentHeatFusionKJKg,a[r+10]=t.debyeTempK,a[r+11]=t.gruneisenGamma,a[r+12]=t.viscLiquidPaS,a[r+13]=t.sigma300SPerM,a[r+14]=t.rrr,a[r+15]=t.tc0K,a[r+16]=t.bc2T,a[r+17]=t.jc0MAM2,a[r+18]=t.curieTempK,a[r+19]=t.muR0,a[r+20]=t.emissivity0,a[r+21]=t.actTempK,a[r+22]=t.molarMassKgMol,a[r+23]=t.isMetal?1:t.isIonicMelt?2:t.isMolecularFluid?3:0,a[r+24]=t.sigA,a[r+25]=t.sigF,a[r+26]=t.sigS,a[r+27]=t.boilTempK*.088/Math.max(.002,t.molarMassKgMol)}return Object.freeze({schema:Oe,count:n.length,matVec4s:7,rows:Object.freeze(n),indexById:i,data:a})}var je=`
struct UniversalMatRow {
  // [rhoS, rhoL, K_GPa, G_GPa]
  m0: vec4<f32>,
  // [yieldMPa, meltK, boilK, cp]
  m1: vec4<f32>,
  // [kTh, dhFusKJ, thetaD, grunG]
  m2: vec4<f32>,
  // [viscL, sigma300, rrr, tc0]
  m3: vec4<f32>,
  // [bc2, jc0MAM2, tCurie, muR0]
  m4: vec4<f32>,
  // [eps0, actTempK, molarMass, matClass (0=ceramic/cov, 1=metal, 2=ionic-salt, 3=molecular-fluid)]
  m5: vec4<f32>,
  // [sigA, sigF, sigS, dhVapKJ]
  m6: vec4<f32>,
};

struct UniversalPropPack {
  mech: vec4<f32>,   // [K_GPa, G_GPa, sigma_y_MPa, log10_visc_Pa_s]
  thermo: vec4<f32>, // [cp_J_kgK, k_th_W_mK, alpha_V_1e6_perK, h_kJ_kg]
  em: vec4<f32>,     // [log10_sigma_S_m, J_c_MA_m2, mu_r_rel, emissivity_01]
  react: vec4<f32>,  // [log10_arrhenius_rate, sigma_a_neut, sigma_f_neut, sigma_s_neut]
};

// Clausius-Clapeyron pressure-dependent boiling temperature T_boil(P) from Gate 1-2 T_b(1 atm) & h_vap
fn ulg_t_boil_p(mat: UniversalMatRow, log10_p_pa: f32) -> f32 {
  let tb1 = max(20.0, mat.m1.z);
  let p_ratio = pow(10.0, clamp(log10_p_pa - 5.0057, -3.0, 4.0));
  let h_vap_j = max(5.0e4, mat.m6.w * 1000.0);
  let r_spec = 8.31446 / max(0.002, mat.m5.z);
  let inv_tb = (1.0 / tb1) - (r_spec / h_vap_j) * log(max(1.0e-3, p_ratio));
  return clamp(1.0 / max(1.0e-5, inv_tb), tb1 * 0.55, tb1 * 2.45);
}

// Fail-closed discrete physical regime tag: forces A3 to drop to DIRECT_HETEROGENEOUS across
// ANY material boundary, solid/liquid/gas phase change, superconducting quench, Curie point,
// or chemical activation threshold!
fn ulg_material_regime_tag(mat: UniversalMatRow, mat_id: u32, x: vec3<f32>) -> u32 {
  let t_k = clamp(x.x, 1.0, 25000.0);
  let log10_p = clamp(x.y, 1.0, 12.0);
  let b_t = max(0.0, x.z);

  let tm = max(14.0, mat.m1.y);
  let tb = ulg_t_boil_p(mat, log10_p);

  // Phase id: 0 = solid, 1 = melt-transition band, 2 = liquid, 3 = boil-transition band, 4 = vapor/gas
  var phase_id = 0u;
  if (t_k >= tb * 1.015) {
    phase_id = 4u;
  } else if (t_k >= tb * 0.985) {
    phase_id = 3u;
  } else if (t_k >= tm * 1.015) {
    phase_id = 2u;
  } else if (t_k >= tm * 0.985) {
    phase_id = 1u;
  }

  // Superconducting state: 0 = normal, 1 = transition band near T_c(B), 2 = deep superconducting
  var sc_id = 0u;
  let tc0 = mat.m3.w;
  let bc2 = mat.m4.x;
  if (tc0 > 1.0 && bc2 > 0.2) {
    let b_frac = b_t / bc2;
    if (b_frac < 0.995) {
      let tc_b = tc0 * pow(max(1.0e-4, 1.0 - b_frac), 0.59);
      if (t_k < tc_b * 0.92) {
        sc_id = 2u;
      } else if (t_k < tc_b * 1.06) {
        sc_id = 1u;
      }
    }
  }

  // Ferromagnetic Curie state: 0 = non-magnetic/above Curie, 1 = Curie transition band, 2 = ferromagnetic
  var mag_id = 0u;
  let t_curie = mat.m4.z;
  if (t_curie > 50.0) {
    if (t_k < t_curie * 0.93) {
      mag_id = 2u;
    } else if (t_k < t_curie * 1.05) {
      mag_id = 1u;
    }
  }

  // Chemical activation state: 0 = cold/inert, 1 = Arrhenius reaction active
  let act_k = max(300.0, mat.m5.y);
  let rxn_id = select(0u, 1u, t_k >= act_k * 0.90);

  return (mat_id & 0xffu) | ((phase_id & 0x7u) << 8u) | ((sc_id & 0x3u) << 11u) | ((mag_id & 0x3u) << 13u) | ((rxn_id & 0x1u) << 15u);
}

// First-principles GPU evaluation of ALL 16 material properties for any ULG material row at (T_K, log10_P_Pa, B_T)!
fn eval_ulg_material_all_props_direct(mat: UniversalMatRow, x: vec3<f32>) -> UniversalPropPack {
  let t_k = clamp(x.x, 1.5, 25000.0);
  let log10_p = clamp(x.y, 1.0, 12.0);
  let p_pa = pow(10.0, log10_p);
  let b_t = max(0.0, x.z);

  let rho_s = mat.m0.x;
  let rho_l = mat.m0.y;
  let k0_gpa = mat.m0.z;
  let g0_gpa = mat.m0.w;
  let sy0_mpa = mat.m1.x;
  let tm = max(14.0, mat.m1.y);
  let tb = ulg_t_boil_p(mat, log10_p);
  let cp_ref = mat.m1.w;
  let k_th_ref = mat.m2.x;
  let dh_fus_kj = mat.m2.y;
  let theta_d = max(40.0, mat.m2.z);
  let grun_g = mat.m2.w;
  let visc_l0 = mat.m3.x;
  let sigma300 = max(1.0e-12, mat.m3.y);
  let rrr = max(1.0, mat.m3.z);
  let tc0 = mat.m3.w;
  let bc2 = mat.m4.x;
  let jc0 = mat.m4.y;
  let t_curie = mat.m4.z;
  let mu_r0 = max(0.999, mat.m4.w);
  let eps0 = mat.m5.x;
  let act_k = max(300.0, mat.m5.y);
  let molar_m = max(0.002, mat.m5.z);
  let mat_cls = i32(round(mat.m5.w)); // 0=ceramic, 1=metal, 2=ionic-salt, 3=molecular-fluid

  let is_solid = t_k < tm;
  let is_gas = t_k >= tb;
  let is_liquid = !is_solid && !is_gas;

  // ---- 1. THERMODYNAMIC & CALORIC (Debye-Einstein Cp, Grüneisen alpha_V, Cumulative Enthalpy) ----
  let td_ratio = t_k / theta_d;
  // Smooth Debye-Einstein heat-capacity factor: ~ (T/Theta_D)^3 at cryogenic T, -> 1.0 at T >= Theta_D!
  let x3 = td_ratio * td_ratio * td_ratio;
  let debye_f = clamp((19.5 * x3) / (1.0 + 19.5 * x3), 0.0005, 1.0);
  let anharm = 1.0 + 0.08 * clamp(t_k / max(300.0, tm), 0.0, 1.8);
  var cp_val = cp_ref * debye_f * anharm;
  if (is_liquid) { cp_val = cp_ref * 1.12; }
  else if (is_gas) { cp_val = max(cp_ref * 0.52, (3.5 * 8.31446) / molar_m); }

  // Cumulative third-law specific enthalpy h(T) [kJ/kg] (H(0 K) = 0, strictly positive & C^inf, plus latent plateaus)
  let t_sol_end = min(t_k, tm);
  let h_sol = (cp_ref * 0.001) * t_sol_end * (0.65 + 0.35 * debye_f);
  let h_melt = select(0.0, dh_fus_kj, !is_solid);
  let h_liq = select(0.0, (cp_ref * 1.12 * 0.001) * max(0.0, min(t_k, tb) - tm), !is_solid);
  let h_vap = select(0.0, mat.m6.w + (cp_val * 0.001) * max(0.0, t_k - tb), is_gas);
  let h_kj_kg = h_sol + h_melt + h_liq + h_vap;

  // ---- 2. MECHANICAL / ELASTO-PLASTIC / FLUID VISCOSITY ----
  let t_hom = clamp(t_k / tm, 0.0, 1.0);
  let p_gpa = p_pa * 1.0e-9;
  var k_gpa = k0_gpa;
  var g_gpa = g0_gpa;
  var sy_mpa = sy0_mpa;
  var visc_pa_s = 1.0e9;

  if (is_solid) {
    // Mie-Grüneisen pressure stiffening + thermal elastic softening approaching T_melt
    let soft = clamp(1.0 - 0.32 * t_hom * t_hom, 0.45, 1.05);
    k_gpa = (k0_gpa + 3.8 * p_gpa) * soft;
    g_gpa = g0_gpa * clamp(1.0 - 0.44 * t_hom * t_hom, 0.25, 1.05);
    sy_mpa = sy0_mpa * clamp(1.0 - pow(t_hom, 2.2), 0.02, 1.12);
    visc_pa_s = 1.0e8 * clamp(1.0 - 0.9 * t_hom * t_hom, 0.05, 1.0);
  } else if (is_liquid) {
    k_gpa = max(0.4, k0_gpa * 0.18 + 4.0 * p_gpa);
    g_gpa = 0.0;
    sy_mpa = 0.0;
    // Andrade liquid viscosity: eta(T) = eta_0 * exp(E_v * (1/T - 1/T_ref))
    let t_ref_l = tm * 1.12;
    let e_v = clamp(2.8 * tm, 450.0, 4200.0);
    visc_pa_s = clamp(visc_l0 * exp(clamp(e_v * (1.0 / t_k - 1.0 / t_ref_l), -5.0, 6.0)), 5.0e-5, 50.0);
  } else {
    // Ideal / real gas compressibility K = gamma * P, Chapman-Enskog viscosity ~ sqrt(T)
    k_gpa = max(1.0e-7, 1.33 * p_gpa);
    g_gpa = 0.0;
    sy_mpa = 0.0;
    visc_pa_s = clamp(1.8e-5 * sqrt(t_k / 300.0) * sqrt(molar_m / 0.028), 2.0e-6, 5.0e-4);
  }

  let alpha_v_1e6 = select(
    clamp((grun_g * rho_s * cp_val) / max(1.0e7, k_gpa * 1.0e9) * 1.0e6, 0.5, 450.0),
    clamp((1.0e6 / t_k), 50.0, 12000.0),
    is_gas
  );

  // ---- 3. ELECTROMAGNETIC, CONDUCTIVITY & SUPERCONDUCTING CRITICAL SURFACE ----
  var sigma_s_m = sigma300;
  if (mat_cls == 1) {
    // Bloch-Grüneisen phonon scattering + Matthiessen residual impurity (RRR) + Kohler magnetoresistance!
    let rho300 = 1.0 / sigma300;
    let rho_res = rho300 / rrr;
    let x_bg = t_k / theta_d;
    // Exact asymptotic Bloch-Grüneisen scaling: (T/Theta_D)^5 for T << Theta_D, linear T for T >= 0.4 Theta_D
    let x4 = x_bg * x_bg * x_bg * x_bg;
    let f_bg = x4 / (0.0256 + x4);
    let rho_ph = rho300 * (t_k / 300.0) * f_bg * select(1.0, 2.1, is_liquid);
    let rho_zero_b = max(1.0e-12, rho_res + rho_ph);
    // Kohler magnetoresistance: Delta_rho / rho_0 ~ (B / (rho_0 * 1e9))^1.6 in cryogenic high-RRR Cu!
    let kohler_x = clamp((b_t * 1.8e-9) / rho_zero_b, 0.0, 18.0);
    let rho_tot = rho_zero_b * (1.0 + 0.045 * pow(kohler_x, 1.55));
    sigma_s_m = select(1.0 / max(1.0e-12, rho_tot), 1.0e-4, is_gas);
  } else if (mat_cls == 2) {
    // Ionic eutectic salt (e.g. FLiBe): insulating solid -> conductive Arrhenius ionic melt above T_melt!
    let ionic_act = exp(clamp(-3600.0 * (1.0 / t_k - 1.0 / max(400.0, tm * 1.25)), -12.0, 3.0));
    sigma_s_m = select(select(1.0e-6 * ionic_act, sigma300 * ionic_act, is_liquid), 1.0e-5, is_gas);
  } else {
    // Ceramic / semiconductor / molecular fluid: thermal carrier activation
    let sc_act = exp(clamp(-4200.0 * (1.0 / t_k - 1.0 / 300.0), -14.0, 6.0));
    sigma_s_m = clamp(sigma300 * sc_act, 1.0e-14, 1.0e5);
  }

  // Exact BCS / WHH / Kim-Anderson superconducting critical current density J_c(T, B) [MA/m^2]
  var jc_ma_m2 = 0.0;
  if (tc0 > 1.0 && bc2 > 0.2 && is_solid) {
    let b_frac = b_t / bc2;
    if (b_frac < 0.999) {
      let tc_b = tc0 * pow(max(1.0e-5, 1.0 - b_frac), 0.59);
      if (t_k < tc_b) {
        let t_r = t_k / max(0.5, tc_b);
        jc_ma_m2 = jc0 * pow(max(0.0, 1.0 - t_r * t_r), 1.5) * max(0.0, 1.0 - b_frac);
      }
    }
  }

  // Wiedemann-Franz electronic + Slack phonon thermal conductivity k_th(T, B) [W/mK]
  var k_th_val = k_th_ref;
  if (mat_cls == 1 && !is_gas) {
    let lorenz = 2.443e-8;
    let k_wf = lorenz * t_k * sigma_s_m;
    let k_ph = max(1.5, k_th_ref * 0.12) * clamp(300.0 / max(60.0, t_k), 0.15, 3.0) * debye_f;
    k_th_val = clamp(k_wf + k_ph, 0.5, 4500.0);
  } else if (is_solid) {
    // Phonon lattice Umklapp decay k_ph ~ 1/T at high T, T^3 freeze-out at low T
    k_th_val = clamp(k_th_ref * debye_f * clamp(300.0 / max(80.0, t_k), 0.18, 2.5), 0.05, 800.0);
  } else if (is_liquid) {
    k_th_val = clamp(k_th_ref * 0.85, 0.08, 120.0);
  } else {
    k_th_val = clamp(0.025 * sqrt(t_k / 300.0), 0.005, 0.45);
  }

  // Stoner / Curie-Weiss magnetic permeability mu_r(T, B) (ferromagnetism vanishes smoothly above T_Curie!)
  var mu_r = mu_r0;
  if (t_curie > 50.0) {
    if (t_k < t_curie) {
      let m_sat = pow(max(0.0, 1.0 - t_k / t_curie), 0.36);
      // B-field saturation of ferromagnetic domain alignment: mu_r -> 1 as B >> B_sat (~2 T)
      let b_sat_drop = 1.0 / (1.0 + b_t * b_t * 0.35);
      mu_r = 1.0 + (mu_r0 - 1.0) * m_sat * b_sat_drop;
    } else {
      mu_r = 1.0 + 0.002 * (t_curie / max(10.0, t_k - t_curie + 12.0));
    }
  }

  // Hagen-Rubens metallic thermal emissivity rises with sqrt(T / sigma(T))
  let eps_val = select(
    eps0,
    clamp(eps0 * sqrt(clamp(sigma300 / max(1.0, sigma_s_m), 0.05, 25.0)), 0.02, 0.94),
    mat_cls == 1
  );

  // ---- 4. CHEMICAL ARRHENIUS & NUCLEAR MACROSCOPIC CROSS-SECTIONS ----
  let arr_log10 = clamp(-0.4342945 * (act_k / t_k), -40.0, 0.0);
  let rho_rel = select(select(rho_l / rho_s, clamp(p_pa / (1.013e5 * (t_k / 300.0)), 1.0e-4, 1.0), is_gas), 1.0, is_solid);
  // Doppler resonance broadening of neutron absorption Sigma_a(T, rho)
  let doppler = 1.0 + 0.00055 * (sqrt(t_k) - sqrt(300.0));
  let sig_a = mat.m6.x * rho_rel * doppler;
  let sig_f = mat.m6.y * rho_rel;
  let sig_s = mat.m6.z * rho_rel;

  var out: UniversalPropPack;
  out.mech = vec4<f32>(k_gpa, g_gpa, sy_mpa, log(max(1.0e-10, visc_pa_s)) * 0.4342945);
  out.thermo = vec4<f32>(cp_val, k_th_val, alpha_v_1e6, h_kj_kg);
  out.em = vec4<f32>(log(max(1.0e-14, sigma_s_m)) * 0.4342945, jc_ma_m2, mu_r, eps_val);
  out.react = vec4<f32>(arr_log10, sig_a, sig_f, sig_s);
  return out;
}
`,Me=`peercompute.ulg.machine-solid-assembly.v1`,Ne=Object.freeze({SOLID:0,LIQUID_MELT:1,FRACTURED_SHARD:2}),Q=Object.freeze({id:`machine-solid-assembly-gpu`,lawNodeId:`law:machine-solid-assembly-gpu`,orderConstraint:`after:electromagnetics-and-fluid-loads`,adapterMode:f.COUPLED_CONTINUUM_SOLID,spatialAuthority:u.CANONICAL_SS_EPOCH,reads:Object.freeze([`solid-rest-graph`,`solid-state-in`,`universal-material-lut`]),writes:Object.freeze([`solid-state-out`,`solid-telemetry-reduction`]),accumulates:Object.freeze([`elastic-strain-energy`,`thermal-enthalpy`,`latent-melt-enthalpy`,`fracture-damage`,`zr-oxide-fraction`]),conservedQuantities:Object.freeze([`solid-and-melt-mass`,`thermal-and-latent-enthalpy`]),validityDomain:Object.freeze({temperatureK:[1.5,6500],pressurePa:[1e3,1e10]}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.001,30]),fundamentalLaws:Object.freeze([`3d-fourier-thermal-conduction-debye-cp`,`implicit-pre-yield-elasticity-gruneisen-expansion`,`von-mises-yield-pugh-ductility-cohesive-fracture`,`latent-enthalpy-solid-liquid-melting-and-refreezing`,`arrhenius-zircaloy-steam-exothermic-oxidation`])});function Pe(e,t,n,r,i,a,o){return[Math.max(.35,e+t*i*Math.cos(o+r*Math.sin(o))),t*n*a*Math.sin(o)]}function Fe({facility:e=`tokamak`,geom:t={},matTable:n=null}={}){let r=n||Ae(),i=e=>r.indexById.get(e)??r.indexById.get(String(e).toLowerCase())??0,a=i(`Fe97Ni3`),o=i(`Fe70Cr19Ni11`),s=i(`Cu`),c=i(`Nb3Sn`),l=i(`NbTi`),u=i(`REBCO`),d=i(`W`),f=i(`Ni71Mo16Cr7Fe5`),p=i(`Zr97_5Nb2_5`),m=i(`C_graphite`),h=i(`UO2`),g=i(`FLiBe`),_=i(`Nb`),v=[],y=({x:e,y:t,z:n,r=.14,nx:i=0,ny:a=1,nz:s=0,thick:c=.08,matIdx:l=o,role:u=0,flags:d=0,groupId:f=0,tempK:p=300})=>{let m=Math.hypot(i,a,s)||1,h=v.length;return v.push({id:h,x:e,y:t,z:n,r,nx:i/m,ny:a/m,nz:s/m,thick:c,bonds:[4294967295,4294967295,4294967295,4294967295],matIdx:l,role:u,flags:d,groupId:f,tempK:p}),h},b=(e,t)=>{if(e<0||t<0||e===t||e>=v.length||t>=v.length)return;let n=v[e],r=v[t];if(!n.bonds.includes(t)){let e=n.bonds.indexOf(4294967295);e>=0&&(n.bonds[e]=t)}if(!r.bonds.includes(e)){let t=r.bonds.indexOf(4294967295);t>=0&&(r.bonds[t]=e)}},x=({nU:e,nV:t,wrapU:n=!0,wrapV:r=!1,evalPt:i,matIdx:a,role:o,flags:s=0,groupId:c=0,tempK:l=300,r:u=.14,thick:d=.08})=>{let f=new Int32Array(e*t);for(let n=0;n<e;n+=1)for(let r=0;r<t;r+=1){let p=i(n,r,e,t);f[n*t+r]=y({x:p.x,y:p.y,z:p.z,r:p.r??u,nx:p.nx??0,ny:p.ny??1,nz:p.nz??0,thick:p.thick??d,matIdx:p.matIdx??a,role:p.role??o,flags:p.flags??s,groupId:c,tempK:p.tempK??l})}for(let i=0;i<e;i+=1)for(let a=0;a<t;a+=1){let o=f[i*t+a];i+1<e?b(o,f[(i+1)*t+a]):n&&e>2&&b(o,f[0*t+a]),a+1<t?b(o,f[i*t+(a+1)]):r&&t>2&&b(o,f[i*t+0])}return f},S=-6,C=0,w=[4.2,4.2,520,750];if(e===`tokamak`){C=0;let e=Number(t.R0)||6.2,n=Number(t.a)||2,r=Number(t.kappa)||1.7,i=Number(t.delta)||.33,a=Number(t.B0??t.toroidalFieldB0T??5.3)>=10,s=a?20:4.2,f=a?u:c;S=-n*r*2.05,w=[s,s,540,820];for(let t=0;t<18;t+=1){let a=t/18*Math.PI*2,c=Math.cos(a),l=Math.sin(a),u=[];for(let a=0;a<18;a+=1){let d=a/18*Math.PI*2,[p,m]=Pe(e,n,r,i*.85,1.6,1.59,d),h=p-e,g=Math.sin(d)<-.82;u.push(y({x:p*c,y:m,z:p*l,r:Math.max(.18,n*.14),nx:h*c,ny:m,nz:h*l,thick:3.4,matIdx:a%2==0?o:f,role:0,flags:!!g|4,groupId:t,tempK:s}))}for(let e=0;e<18;e+=1)b(u[e],u[(e+1)%18])}let p=[[e-.3*n,-1.62*r*n],[e-.28*n,1.58*r*n],[e+1.88*n,1.05*r*n],[e+1.88*n,-1.05*r*n],[e+.92*n,1.68*r*n],[e+.92*n,-1.68*r*n]];for(let e=0;e<p.length;e+=1){let[t,r]=p[e],i=[];for(let a=0;a<18;a+=1){let o=a/18*Math.PI*2;i.push(y({x:t*Math.cos(o),y:r,z:t*Math.sin(o),r:Math.max(.22,n*.15),nx:Math.cos(o),ny:0,nz:Math.sin(o),thick:2.8,matIdx:l,role:1,flags:a%6==0|4,groupId:20+e,tempK:4.2}))}for(let e=0;e<18;e+=1)b(i[e],i[(e+1)%18])}x({nU:24,nV:14,wrapU:!0,wrapV:!0,evalPt:(t,a,o,s)=>{let c=t/o*Math.PI*2,l=a/s*Math.PI*2,[u,d]=Pe(e,n,r,i,1.28,1.32,l),f=u-e,p=Math.sin(l)<-.78&&t%4==0;return{x:u*Math.cos(c),y:d,z:u*Math.sin(c),nx:f*Math.cos(c),ny:d,nz:f*Math.sin(c),r:Math.max(.22,n*.16),thick:14,flags:!!p|2}},matIdx:o,role:2,groupId:30,tempK:540});let m=e-.28*n,h=-1.18*n*r;x({nU:24,nV:4,wrapU:!0,wrapV:!1,evalPt:(e,t,r,i)=>{let a=e/r*Math.PI*2,o=(t/Math.max(1,i-1)-.5)*n*.85,s=Math.max(.55,m+o),c=h+Math.abs(o)*.22;return{x:s*Math.cos(a),y:c,z:s*Math.sin(a),nx:0,ny:1,nz:0,r:Math.max(.16,n*.11),thick:4,flags:0}},matIdx:d,role:3,groupId:40,tempK:820})}else if(e===`stellarator`){C=1;let e=Number(t.R0)||5.5,n=Number(t.a)||.85,r=Number(t.kappa)||1.95,i=Math.max(2,Math.round(Number(t.fieldPeriods)||5)),a=Number.isFinite(Number(t.axisExcursionM))?Number(t.axisExcursionM):n*.16,s=Number(t.B0??t.toroidalFieldB0T??3),c=s>=6.5?20:4.2,f=s>=6.5?u:l;S=-n*r*2.2,w=[c,c,480,760];let p=n*1.95;for(let t=0;t<20;t+=1){let r=t/20*Math.PI*2,s=e+a*Math.cos(i*r),l=-a*Math.sin(i*r),u=Math.cos(r),d=Math.sin(r),m=[];for(let e=0;e<14;e+=1){let r=e/14*Math.PI*2,i=Math.max(.45,s+p*Math.cos(r)),a=l+p*Math.sin(r),h=Math.sin(r)<-.85;m.push(y({x:i*u,y:a,z:i*d,r:Math.max(.14,n*.18),nx:Math.cos(r)*u,ny:Math.sin(r),nz:Math.cos(r)*d,thick:5.2,matIdx:e%2==0?o:f,role:0,flags:!!h|4,groupId:t,tempK:c}))}for(let e=0;e<14;e+=1)b(m[e],m[(e+1)%14])}let m=1/Math.sqrt(Math.max(1,r)),h=n*1.25*m,g=n*1.25/m;x({nU:30,nV:12,wrapU:!0,wrapV:!0,evalPt:(t,r,o,s)=>{let c=t/o*Math.PI*2,l=r/s*Math.PI*2,u=e+a*Math.cos(i*c),d=-a*Math.sin(i*c),f=.5*i*c,p=h*Math.cos(l),m=g*Math.sin(l),_=p*Math.cos(f)-m*Math.sin(f),v=p*Math.sin(f)+m*Math.cos(f),y=Math.max(.45,u+_),b=d+v,x=v<-n*.85&&t%5==0;return{x:y*Math.cos(c),y:b,z:y*Math.sin(c),nx:_*Math.cos(c),ny:v,nz:_*Math.sin(c),r:Math.max(.14,n*.17),thick:12,flags:!!x|2}},matIdx:o,role:2,groupId:30,tempK:480}),x({nU:30,nV:2,wrapU:!0,wrapV:!1,evalPt:(t,r,o)=>{let s=t/o*Math.PI*2,c=e+a*Math.cos(i*s),l=-a*Math.sin(i*s),u=.5*i*s+(r===0?0:Math.PI),d=c+n*1.12*Math.cos(u),f=l+n*1.12*Math.sin(u);return{x:d*Math.cos(s),y:f,z:d*Math.sin(s),nx:-Math.cos(u)*Math.cos(s),ny:-Math.sin(u),nz:-Math.cos(u)*Math.sin(s),r:Math.max(.12,n*.14),thick:4,flags:0}},matIdx:d,role:3,groupId:40,tempK:760})}else if(e===`accelerator`){C=2;let e=Number(t.ringR)||8.2,n=Number(t.pipeR)||.72;S=-n*3,w=[1.9,4.5,300,380],x({nU:36,nV:12,wrapU:!0,wrapV:!0,evalPt:(t,r,i,a)=>{let s=t/i*Math.PI*2,c=r/a*Math.PI*2,u=n*1.38,d=e+u*Math.cos(c),f=u*Math.sin(c),p=Math.sin(c)<-.82&&t%3==0;return{x:d*Math.cos(s),y:f,z:d*Math.sin(s),nx:Math.cos(c)*Math.cos(s),ny:Math.sin(c),nz:Math.cos(c)*Math.sin(s),r:.18,thick:3.2,matIdx:r%3==0?l:o,flags:!!p|4}},matIdx:o,role:0,groupId:0,tempK:1.9});for(let t of[Math.PI*.5,-Math.PI*.5])x({nU:6,nV:8,wrapU:!1,wrapV:!0,evalPt:(r,i,a,o)=>{let s=t+(r/Math.max(1,a-1)-.5)*.24,c=i/o*Math.PI*2,l=n*1.12,u=e+l*Math.cos(c),d=l*Math.sin(c);return{x:u*Math.cos(s),y:d,z:u*Math.sin(s),nx:Math.cos(c)*Math.cos(s),ny:Math.sin(c),nz:Math.cos(c)*Math.sin(s),r:.14,thick:8,flags:+(r===0||r===a-1)}},matIdx:_,role:1,groupId:10,tempK:4.5});x({nU:24,nV:8,wrapU:!0,wrapV:!0,evalPt:(t,r,i,a)=>{let o=t/i*Math.PI*2,s=r/a*Math.PI*2,c=e+n*Math.cos(s),l=n*Math.sin(s);return{x:c*Math.cos(o),y:l,z:c*Math.sin(o),nx:Math.cos(s)*Math.cos(o),ny:Math.sin(s),nz:Math.cos(s)*Math.sin(o),r:.14,thick:12,flags:1}},matIdx:s,role:2,groupId:20,tempK:20});let r=8/12*Math.PI*2;x({nU:6,nV:8,wrapU:!1,wrapV:!0,evalPt:(t,i,a,o)=>{let s=r+(t/Math.max(1,a-1)-.5)*.22,c=i/o*Math.PI*2,l=e+n*.94*Math.cos(c),u=n*.94*Math.sin(c);return{x:l*Math.cos(s),y:u,z:l*Math.sin(s),nx:-Math.cos(c)*Math.cos(s),ny:-Math.sin(c),nz:-Math.cos(c)*Math.sin(s),r:.13,thick:4,flags:0}},matIdx:d,role:3,groupId:30,tempK:380})}else if(e===`rbmk`){C=4,S=-.6,w=[620,740,920,560];for(let e=0;e<16;e+=1){let t=e<4?.95:e<10?1.85:2.55,n=e/16*Math.PI*2+e*.37,r=t*Math.cos(n),i=t*Math.sin(n),a=[];for(let t=0;t<10;t+=1){let o=.35+t/9*4.4;a.push(y({x:r,y:o,z:i,r:.16,nx:Math.cos(n),ny:0,nz:Math.sin(n),thick:11,matIdx:p,role:0,flags:t===0|2,groupId:e,tempK:620}))}for(let e=0;e<9;e+=1)b(a[e],a[e+1])}x({nU:20,nV:8,wrapU:!0,wrapV:!1,evalPt:(e,t,n,r)=>{let i=e/n*Math.PI*2,a=.35+t/Math.max(1,r-1)*4.4;return{x:2.85*Math.cos(i),y:a,z:2.85*Math.sin(i),nx:Math.cos(i),ny:0,nz:Math.sin(i),r:.24,thick:6,flags:+(t===0)}},matIdx:m,role:1,groupId:20,tempK:740});for(let e=0;e<8;e+=1){let t=e/8*Math.PI*2,n=1.45,r=[];for(let i=0;i<8;i+=1){let a=.55+i/7*3.9;r.push(y({x:n*Math.cos(t),y:a,z:n*Math.sin(t),r:.14,nx:Math.cos(t),ny:0,nz:Math.sin(t),thick:4,matIdx:h,role:2,flags:0,groupId:30+e,tempK:920}))}for(let e=0;e<7;e+=1)b(r[e],r[e+1])}for(let e of[-6,6])x({nU:12,nV:8,wrapU:!0,wrapV:!1,evalPt:(t,n,r,i)=>{let a=t/r*Math.PI*2,o=-2.4+n/Math.max(1,i-1)*4.8;return{x:e+1.32*Math.cos(a),y:7.35+1.32*Math.sin(a),z:o,nx:Math.cos(a),ny:Math.sin(a),nz:0,r:.22,thick:12,flags:Math.sin(a)<-.8|2}},matIdx:o,role:3,groupId:40,tempK:560})}else e===`msr`?(C=3,S=-6.8,w=[910,925,610,360],x({nU:24,nV:12,wrapU:!0,wrapV:!1,evalPt:(e,t,n,r)=>{let i=e/n*Math.PI*2,a=-2+t/Math.max(1,r-1)*5.2;return{x:3.38*Math.cos(i),y:a,z:3.38*Math.sin(i),nx:Math.cos(i),ny:0,nz:Math.sin(i),r:.24,thick:45,flags:(t===0||t===r-1)|2}},matIdx:f,role:0,groupId:0,tempK:910}),x({nU:16,nV:8,wrapU:!0,wrapV:!1,evalPt:(e,t,n,r)=>{let i=e/n*Math.PI*2,a=-1.6+t/Math.max(1,r-1)*3.8;return{x:1.85*Math.cos(i),y:a,z:1.85*Math.sin(i),nx:Math.cos(i),ny:0,nz:Math.sin(i),r:.22,thick:8,flags:+(t===0)}},matIdx:m,role:1,groupId:10,tempK:925}),x({nU:12,nV:6,wrapU:!0,wrapV:!1,evalPt:(e,t,n,r)=>{let i=e/n*Math.PI*2,a=-4.05+t/Math.max(1,r-1)*1.45;return{x:.56*Math.cos(i),y:a,z:.56*Math.sin(i),nx:Math.cos(i),ny:-1,nz:Math.sin(i),r:.16,thick:4.5,flags:8}},matIdx:g,role:2,groupId:20,tempK:610}),x({nU:16,nV:6,wrapU:!0,wrapV:!1,evalPt:(e,t,n,r)=>{let i=e/n*Math.PI*2,a=-6.25+t/Math.max(1,r-1)*2;return{x:4.02*Math.cos(i),y:a,z:4.02*Math.sin(i),nx:Math.cos(i),ny:0,nz:Math.sin(i),r:.2,thick:12,flags:+(t===0)}},matIdx:s,role:3,groupId:30,tempK:360})):(C=5,S=0,w=[485,560,520,320],x({nU:20,nV:16,wrapU:!1,wrapV:!0,evalPt:(e,t,n,r)=>{let i=-4.35+e/Math.max(1,n-1)*7.25,a=t/r*Math.PI*2,o=.96,s=Math.sin(a),c=Math.cos(a),l=s<-.82&&(e<=2||e>=n-3);return{x:i,y:2.95+o*s,z:o*c,nx:0,ny:s,nz:c,r:.18,thick:43.6,flags:!!l|2}},matIdx:a,role:0,groupId:0,tempK:485}),x({nU:12,nV:12,wrapU:!1,wrapV:!0,evalPt:(e,t,n,r)=>{let i=-7.3+e/Math.max(1,n-1)*2.85,a=t/r*Math.PI*2,o=.84,s=Math.sin(a),c=Math.cos(a);return{x:i,y:2.65+o*s,z:o*c,nx:0,ny:s,nz:c,r:.15,thick:12,flags:2}},matIdx:s,role:1,groupId:10,tempK:560}),x({nU:16,nV:6,wrapU:!1,wrapV:!0,evalPt:(e,t,n,r)=>{let i=-4.25+e/Math.max(1,n-1)*6.95,a=t/r*Math.PI*2;return{x:i,y:2.95+.45*Math.sin(a),z:.45*Math.cos(a),nx:0,ny:Math.sin(a),nz:Math.cos(a),r:.12,thick:8,flags:+(e===0||e===n-1)}},matIdx:a,role:2,groupId:20,tempK:520}),x({nU:16,nV:4,wrapU:!1,wrapV:!1,evalPt:(e,t,n,r)=>({x:-7.6+e/Math.max(1,n-1)*11.4,y:1.25,z:-.68+t/Math.max(1,r-1)*1.36,nx:0,ny:1,nz:0,r:.18,thick:4,flags:1}),matIdx:a,role:3,groupId:30,tempK:320}));let T=v.length,E=new ArrayBuffer(T*64),D=new Float32Array(E),O=new Uint32Array(E),k=new Float32Array(T*16);for(let e=0;e<T;e+=1){let t=v[e],n=e*16;D[n+0]=t.x,D[n+1]=t.y,D[n+2]=t.z,D[n+3]=t.r,D[n+4]=t.nx,D[n+5]=t.ny,D[n+6]=t.nz,D[n+7]=t.thick,O[n+8]=t.bonds[0],O[n+9]=t.bonds[1],O[n+10]=t.bonds[2],O[n+11]=t.bonds[3],O[n+12]=t.matIdx,O[n+13]=t.role,O[n+14]=t.flags,O[n+15]=t.groupId;let r=0;for(let e=0;e<4;e+=1)t.bonds[e]!==4294967295&&(r|=1<<e);k[n+0]=0,k[n+1]=0,k[n+2]=0,k[n+3]=0,k[n+4]=0,k[n+5]=0,k[n+6]=0,k[n+7]=0,k[n+8]=t.tempK,k[n+9]=0,k[n+10]=0,k[n+11]=0,k[n+12]=Ne.SOLID,k[n+13]=r,k[n+14]=0,k[n+15]=0}return Object.freeze({schema:Me,facility:e,facilityMode:C,matTable:r,cellCount:T,restBytes:new Uint8Array(E),restF32:D,restU32:O,stateData:k,floorY:S,nominalTempsK:w,idxZr:p})}function Ie(e,t,{strideFloats:n=8,roleMap:r=null,strictRole:i=!1,maxDistM:a=0}={}){let o=Math.floor(e.length/n),s=new Uint32Array(o),c=t.cellCount,l=t.restF32,u=t.restU32,d=a>0?a*a:1/0;for(let t=0;t<o;t+=1){let a=t*n,o=e[a+0],f=e[a+1],p=e[a+2],m=Math.round(e[a+6]||0),h=m>=16?m%16:m,g=r?r[h]??-1:-1;if(i&&g<0){s[t]=4294967295;continue}let _=4294967295,v=1/0,y=1/0;for(let e=0;e<c;e+=1){if(i&&g>=0&&u[e*16+13]!==g)continue;let t=e*16,n=o-l[t+0],r=f-l[t+1],a=p-l[t+2],s=n*n+r*r+a*a,c=s;g>=0&&u[t+13]!==g&&(c+=12),c<v&&(v=c,y=s,_=e)}s[t]=_!==4294967295&&y<=d?_:4294967295}return s}var Le=`
${je}

struct SolidUniforms {
  // x = dt_s, y = cell_count_f32, z = floor_y, w = facility_mode_f32
  p0: vec4<f32>,
  // Per-role ambient/bath/coolant sink temperature [K] for roles 0..3
  role_sink_t: vec4<f32>,
  // Per-role external volumetric heat input [MW/m^3] for roles 0..3
  role_heat_mw_m3: vec4<f32>,
  // x = internal_pressure_mpa, y = lorentz_pressure_mpa, z = b_field_t, w = cryo_cool_frac
  loads: vec4<f32>,
  // x = idx_zr_f32, y = steam_oxidizer_01, z = gravity_y (-9.81), w = refreeze_cool_gain
  chem: vec4<f32>,
};

struct SolidRest {
  pos_rad: vec4<f32>,
  norm_thk: vec4<f32>,
  bonds: vec4<u32>,
  info_u: vec4<u32>, // x = mat_idx, y = role, z = flags, w = group_id
};

struct SolidState {
  pos_disp: vec4<f32>, // xyz = disp [m], w = |disp|
  vel_melt: vec4<f32>, // xyz = vel [m/s], w = melt_enthalpy_01
  thermo: vec4<f32>,   // x = temp_k, y = stress_vm_mpa, z = damage_01, w = oxide_frac_01
  status: vec4<f32>,   // x = regime (0=solid,1=melted,2=fractured), y = bond_mask, z = strain_norm, w = heat_mw_m3
};

@group(0) @binding(0) var<uniform> u: SolidUniforms;
@group(0) @binding(1) var<storage, read> rest_buf: array<SolidRest>;
@group(0) @binding(2) var<storage, read> state_in: array<SolidState>;
@group(0) @binding(3) var<storage, read_write> state_out: array<SolidState>;
@group(0) @binding(4) var<storage, read> mat_lut: array<UniversalMatRow>;

fn role_vec4(v: vec4<f32>, r: u32) -> f32 {
  if (r == 0u) { return v.x; }
  if (r == 1u) { return v.y; }
  if (r == 2u) { return v.z; }
  return v.w;
}

fn solid_hash(a: u32) -> f32 {
  var h = a * 747796405u + 2891336453u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  return f32(h & 0x00ffffffu) / 16777216.0;
}

@compute @workgroup_size(64)
fn step_machine_solids_thermo_mech(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let count = u32(u.p0.y);
  if (i >= count) { return; }

  let dt = clamp(u.p0.x, 0.0005, 0.05);
  let rest = rest_buf[i];
  let cur = state_in[i];

  let mat_i = rest.info_u.x;
  let role = rest.info_u.y;
  let flags = rest.info_u.z;
  let is_anchored = (flags & 1u) != 0u;
  let is_press_loaded = (flags & 2u) != 0u;
  let is_lorentz_loaded = (flags & 4u) != 0u;
  let is_reversible_freeze = (flags & 8u) != 0u;

  var disp = cur.pos_disp.xyz;
  var vel = cur.vel_melt.xyz;
  var melt_h = clamp(cur.vel_melt.w, 0.0, 1.0);
  var temp_k = clamp(cur.thermo.x, 1.8, 6500.0);
  var stress_vm = cur.thermo.y;
  var damage = clamp(cur.thermo.z, 0.0, 1.0);
  var oxide_f = clamp(cur.thermo.w, 0.0, 1.0);
  var regime = i32(round(cur.status.x));
  var bond_mask = u32(max(0.0, round(cur.status.y)));

  // Evaluate ALL 16 ULG Gate 1-2 Material Properties live on GPU!
  let mat = mat_lut[mat_i];
  let p_pa = max(1.0e5, u.loads.x * 1.0e6);
  let log10_p = log(p_pa) / 2.30258509;
  let b_t = max(0.0, u.loads.z);
  let props = eval_ulg_material_all_props_direct(mat, vec3<f32>(temp_k, log10_p, b_t));

  let rho = max(500.0, mat.m0.x);
  let t_melt = max(250.0, mat.m1.y);
  let dh_fus = max(1.0e4, mat.m2.y * 1000.0); // Exact latent heat of fusion [J/kg] from mat.m2.y [kJ/kg]!
  let k_gpa = max(1.0, props.mech.x);
  let g_gpa = max(0.0, props.mech.y);
  let e_gpa = max(0.5, (9.0 * k_gpa * max(0.1, g_gpa)) / max(1.0, 3.0 * k_gpa + g_gpa));
  let yield_mpa = max(5.0, props.mech.z);     // Exact temperature-softened Gate 1-2 sigma_y(T) [MPa]!
  let cp_j = max(120.0, props.thermo.x);
  let k_th = max(0.2, props.thermo.y);
  let alpha_v = clamp(props.thermo.z * 1.0e-6, 1.0e-6, 5.0e-4); // Exact alpha_V [1/K] from 10^-6/K!

  // ---- 1. 3D Fourier Thermal Conduction across Intact Cohesive Neighbors + Heat Flux + Zr Oxidation ----
  var lap_t = 0.0;
  var nb_temp_sum = 0.0;
  var nb_un_sum = 0.0;
  var active_bonds = 0u;
  var free_nb_bonds = 0u;
  var new_bond_mask = bond_mask;

  let b_arr = array<u32, 4>(rest.bonds.x, rest.bonds.y, rest.bonds.z, rest.bonds.w);
  for (var k = 0u; k < 4u; k = k + 1u) {
    let bit = 1u << k;
    let nb_id = b_arr[k];
    if (nb_id >= count || (bond_mask & bit) == 0u) { continue; }
    let nb_st = state_in[nb_id];
    let nb_reg = i32(round(nb_st.status.x));
    if (nb_reg != 0) {
      // Neighbor melted or fractured -> cleave this bond!
      new_bond_mask = new_bond_mask & (~bit);
      continue;
    }
    let nb_rest = rest_buf[nb_id];
    let dist = max(0.08, length(nb_rest.pos_rad.xyz - rest.pos_rad.xyz));
    lap_t = lap_t + (nb_st.thermo.x - temp_k) / (dist * dist);
    nb_temp_sum = nb_temp_sum + nb_st.thermo.x;
    active_bonds = active_bonds + 1u;
    if ((nb_rest.info_u.z & 1u) == 0u) {
      nb_un_sum = nb_un_sum + dot(nb_st.pos_disp.xyz, nb_rest.norm_thk.xyz);
      free_nb_bonds = free_nb_bonds + 1u;
    }
  }

  let sink_t = role_vec4(u.role_sink_t, role);
  let q_ext_mw_m3 = role_vec4(u.role_heat_mw_m3, role);

  // Gate 2 Exothermic Zircaloy + Steam Oxidation (Zr + 2 H2O -> ZrO2 + 2 H2, DeltaH = -586 kJ/mol, runaway > 1,473 K!)
  var q_ox_w_m3 = 0.0;
  if (mat_i == u32(round(u.chem.x)) && u.chem.y > 0.1 && temp_k > 1350.0 && oxide_f < 0.99) {
    let arrh = exp(-18500.0 / max(400.0, temp_k)) * 8.5e5 * u.chem.y;
    let d_ox = min(1.0 - oxide_f, arrh * dt);
    oxide_f = clamp(oxide_f + d_ox, 0.0, 1.0);
    // Exothermic heat release rate [W/m^3] on parabolic outer cladding skin (~3% wall mass)
    q_ox_w_m3 = 0.03 * (d_ox / dt) * (rho / 0.09122) * 5.86e5;
  }

  // Convective/cryo/radiative cooling toward role sink temperature
  let cool_rate = select(0.55, max(0.08, u.loads.w * 2.2), role <= 1u && u.p0.w < 2.5);
  let cool_extra = select(1.0, max(0.15, u.chem.w), is_reversible_freeze);
  let q_cool_w_m3 = rho * cp_j * cool_rate * cool_extra * (temp_k - sink_t);
  let q_cond_w_m3 = clamp(k_th * lap_t, -2.5e8, 2.5e8);
  let q_net_w_m3 = q_ext_mw_m3 * 1.0e6 + q_ox_w_m3 + q_cond_w_m3 - q_cool_w_m3;

  // ---- 2. Exact Two-Plateau Enthalpy Melting & Reversible Refreezing (SOL-4b!) ----
  let dh_step_j_kg = (q_net_w_m3 / rho) * dt;
  if (regime == 0 || regime == 2) {
    let dt_k = clamp(dh_step_j_kg / cp_j, -180.0, 280.0);
    let t_trial = temp_k + dt_k;
    if (t_trial >= t_melt) {
      let excess_j_kg = (t_trial - t_melt) * cp_j;
      melt_h = clamp(melt_h + excess_j_kg / dh_fus, 0.0, 1.0);
      temp_k = t_melt + select(0.0, (t_trial - t_melt) * 0.25, melt_h >= 0.999);
      if (melt_h >= 0.999) {
        // GENUINE IN-PLACE MELTING: G -> 0, sigma_y -> 0, release into flowing molten droplet!
        regime = 1;
        new_bond_mask = 0u;
        let h0 = solid_hash(i * 3u + 1u) - 0.5;
        let h1 = solid_hash(i * 3u + 2u) - 0.5;
        vel = vec3<f32>(h0 * 0.6, -0.45, h1 * 0.6);
      }
    } else {
      temp_k = clamp(t_trial, 1.8, 6500.0);
      melt_h = max(0.0, melt_h - max(0.0, (t_melt - temp_k) * cp_j / dh_fus) * 0.25);
    }
  } else {
    // Liquid molten metal/salt droplet: cools toward sink & can REFREEZE if reversible (MSR Freeze Plug)!
    let dt_k = clamp(dh_step_j_kg / cp_j, -160.0, 180.0);
    temp_k = clamp(temp_k + dt_k, 1.8, 6500.0);
    if (is_reversible_freeze && temp_k < t_melt - 18.0) {
      melt_h = max(0.0, melt_h - ((t_melt - temp_k) * cp_j / dh_fus) * 0.85);
      if (melt_h <= 0.02) {
        // GENUINE REFREEZING: returns to intact solid Freeze Plug!
        regime = 0;
        disp = vec3<f32>(0.0);
        vel = vec3<f32>(0.0);
        damage = 0.0;
        var full_mask = 0u;
        for (var k = 0u; k < 4u; k = k + 1u) {
          if (b_arr[k] < count) { full_mask = full_mask | (1u << k); }
        }
        new_bond_mask = full_mask;
      }
    }
  }

  // ---- 3. Implicit Damped Pre-Yield Elasticity + Von Mises Stress + Cohesive Fracture (SOL-5!) ----
  var strain_norm = 0.0;
  if (regime == 0) {
    // Live physical mechanical load [MPa]: thin-wall hoop stress (P * R_local / t_wall) + Lorentz hoop stress!
    let r_over_t = max(1.0, rest.norm_thk.w);
    let p_int_mpa = select(0.0, max(0.0, u.loads.x), is_press_loaded);
    let p_lor_mpa = select(0.0, max(0.0, u.loads.y), is_lorentz_loaded);
    let hoop_int_mpa = p_int_mpa * r_over_t;
    let hoop_lor_mpa = p_lor_mpa * r_over_t;

    // Exact thermoelasticity: free uniform thermal expansion is stress-free; ONLY thermal GRADIENTS across
    // bonded neighbors generate constrained thermal stress sigma_th = E * (alpha_V / 3) * |T - T_avg_nb|!
    let avg_nb_t = select(temp_k, nb_temp_sum / f32(active_bonds), active_bonds > 0u);
    let eps_th_free = (alpha_v / 3.0) * (temp_k - 300.0);
    let eps_th_grad = (alpha_v / 3.0) * abs(temp_k - avg_nb_t);
    let e_mpa = max(500.0, e_gpa * 1000.0);
    let sigma_th_mpa = eps_th_grad * e_mpa * 0.45;

    // Implicit neighbor-coupled shell-normal elastic displacement update (unconditionally stable at dt = 0.05 s!)
    // Using shell-normal scalar u_n = dot(disp, n) ensures exact zero spurious shear on curved cylinders/tori!
    let eps_mech = (hoop_int_mpa + hoop_lor_mpa) / e_mpa;
    let target_un = clamp((eps_mech + eps_th_free) * 1.2, -0.04, 0.06);
    let avg_nb_un = select(target_un, nb_un_sum / f32(free_nb_bonds), free_nb_bonds > 0u);
    let cur_un = dot(disp, rest.norm_thk.xyz);
    if (is_anchored) {
      disp = vec3<f32>(0.0);
      vel = vec3<f32>(0.0);
    } else {
      let next_un = mix(target_un, avg_nb_un, 0.35);
      let next_disp = rest.norm_thk.xyz * (cur_un + (next_un - cur_un) * min(1.0, dt * 14.0));
      vel = (next_disp - disp) / dt;
      disp = next_disp;
    }

    // Transverse bending shear strictly from non-uniform normal displacement gradient between free neighbors
    let shear_grad = abs(dot(disp, rest.norm_thk.xyz) - avg_nb_un) / max(0.25, rest.pos_rad.w * 2.5);
    let sigma_shear_mpa = min(150.0, shear_grad * g_gpa * 1000.0 * 0.08);
    // Zircaloy embrittlement degrades effective yield when oxide_frac grows!
    let yield_eff = max(12.0, yield_mpa * (1.0 - 0.55 * oxide_f));
    stress_vm = sqrt(
      hoop_int_mpa * hoop_int_mpa +
      hoop_lor_mpa * hoop_lor_mpa +
      sigma_th_mpa * sigma_th_mpa +
      3.0 * sigma_shear_mpa * sigma_shear_mpa
    );
    strain_norm = clamp(stress_vm / yield_eff, 0.0, 4.0);

    // Cohesive Bond Fracture Criterion (sigma_vM > 1.05 * sigma_y(T) -> Pugh ductility damage -> cleave & launch!)
    if (!is_anchored && !is_reversible_freeze && stress_vm > yield_eff * 1.05) {
      let excess = (stress_vm - yield_eff) / yield_eff;
      // Brittle ceramics/oxidized Zr fracture quickly; ductile steels/Cu yield plastically before tearing
      let pugh_brittle = clamp(1.75 / max(0.4, k_gpa / max(0.5, g_gpa)), 0.4, 3.0);
      damage = clamp(damage + excess * pugh_brittle * dt * 2.8, 0.0, 1.0);
      if (damage >= 0.999) {
        // GENUINE COHESIVE BOND CLEAVAGE & BALLISTIC SHARD LAUNCH!
        regime = 2;
        new_bond_mask = 0u;
        let dp_pa = max(2.0e5, (p_int_mpa + p_lor_mpa) * 1.0e6);
        let v_burst = clamp(sqrt(2.0 * dp_pa / rho) * 0.14, 1.2, 16.0);
        let jx = (solid_hash(i * 5u + 1u) - 0.5) * 0.35;
        let jy = (solid_hash(i * 5u + 2u) - 0.5) * 0.35;
        let jz = (solid_hash(i * 5u + 3u) - 0.5) * 0.35;
        vel = normalize(rest.norm_thk.xyz + vec3<f32>(jx, jy + 0.18, jz)) * v_burst;
      }
    }
  } else {
    // ---- 4. Free Melted Liquid Droplet (regime 1) OR Fractured Ballistic Shard (regime 2) Dynamics! ----
    let g_y = u.chem.z; // -9.81 m/s^2
    let drag = select(0.92, 0.985, regime == 2); // Viscous molten metal drips slower than ballistic shards
    vel.y = vel.y + g_y * dt;
    vel = vel * drag;
    disp = disp + vel * dt;

    let world_y = rest.pos_rad.y + disp.y;
    let floor_y = u.p0.z;
    if (world_y < floor_y) {
      disp.y = floor_y - rest.pos_rad.y;
      vel.y = abs(vel.y) * select(0.10, 0.28, regime == 2);
      vel.x = vel.x * 0.72;
      vel.z = vel.z * 0.72;
      if (regime == 1) {
        // Molten puddle spreads gently radially across catch tray / floor
        let sp_h = solid_hash(i * 7u + 3u) * 6.2831853;
        vel.x = vel.x + cos(sp_h) * 0.12 * dt;
        vel.z = vel.z + sin(sp_h) * 0.12 * dt;
      }
    }
    stress_vm = 0.0;
    strain_norm = 0.0;
  }

  state_out[i] = SolidState(
    vec4<f32>(disp, length(disp)),
    vec4<f32>(vel, melt_h),
    vec4<f32>(temp_k, stress_vm, damage, oxide_f),
    vec4<f32>(f32(regime), f32(new_bond_mask), strain_norm, q_ext_mw_m3)
  );
}
`,Re=`
struct SolidRest {
  pos_rad: vec4<f32>,
  norm_thk: vec4<f32>,
  bonds: vec4<u32>,
  info_u: vec4<u32>,
};

struct SolidState {
  pos_disp: vec4<f32>,
  vel_melt: vec4<f32>,
  thermo: vec4<f32>,
  status: vec4<f32>,
};

@group(0) @binding(0) var<storage, read> rest_buf: array<SolidRest>;
@group(0) @binding(1) var<storage, read> state_buf: array<SolidState>;
@group(0) @binding(2) var<storage, read_write> tel_out: array<vec4<f32>>; // 4 vec4s = 64 B

var<workgroup> sh_max0: array<vec4<f32>, 64>; // [maxT, maxVM, maxDisp, maxOx]
var<workgroup> sh_cnt0: array<vec4<f32>, 64>; // [solidCnt, meltCnt, fracCnt, sumOx]
var<workgroup> sh_rt: array<vec4<f32>, 64>;   // max temp per role 0..3
var<workgroup> sh_rs: array<vec4<f32>, 64>;   // max stress per role 0..3

@compute @workgroup_size(64)
fn reduce_machine_solids_telemetry(@builtin(local_invocation_id) lid_v: vec3<u32>) {
  let lid = lid_v.x;
  let n = arrayLength(&state_buf);

  var m0 = vec4<f32>(0.0);
  var c0 = vec4<f32>(0.0);
  var rt = vec4<f32>(0.0);
  var rs = vec4<f32>(0.0);

  var i = lid;
  loop {
    if (i >= n) { break; }
    let st = state_buf[i];
    let role = rest_buf[i].info_u.y;
    let reg = i32(round(st.status.x));
    let t_k = st.thermo.x;
    let vm = st.thermo.y;
    let dm = st.pos_disp.w;
    let ox = st.thermo.w;

    m0 = vec4<f32>(max(m0.x, t_k), max(m0.y, vm), max(m0.z, dm), max(m0.w, ox));
    c0.x = c0.x + select(0.0, 1.0, reg == 0);
    c0.y = c0.y + select(0.0, 1.0, reg == 1);
    c0.z = c0.z + select(0.0, 1.0, reg == 2);
    c0.w = c0.w + ox;

    if (role == 0u) { rt.x = max(rt.x, t_k); rs.x = max(rs.x, vm); }
    else if (role == 1u) { rt.y = max(rt.y, t_k); rs.y = max(rs.y, vm); }
    else if (role == 2u) { rt.z = max(rt.z, t_k); rs.z = max(rs.z, vm); }
    else { rt.w = max(rt.w, t_k); rs.w = max(rs.w, vm); }

    i = i + 64u;
  }

  sh_max0[lid] = m0;
  sh_cnt0[lid] = c0;
  sh_rt[lid] = rt;
  sh_rs[lid] = rs;
  workgroupBarrier();

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (lid < stride) {
      sh_max0[lid] = max(sh_max0[lid], sh_max0[lid + stride]);
      sh_cnt0[lid] = sh_cnt0[lid] + sh_cnt0[lid + stride];
      sh_rt[lid] = max(sh_rt[lid], sh_rt[lid + stride]);
      sh_rs[lid] = max(sh_rs[lid], sh_rs[lid + stride]);
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (lid == 0u) {
    tel_out[0] = sh_max0[0];
    tel_out[1] = sh_cnt0[0];
    tel_out[2] = sh_rt[0];
    tel_out[3] = sh_rs[0];
  }
}
`;function ze(t,{facility:n=`tokamak`,geom:r={},matTable:i=null,label:a=`ulg-machine-solids-${n}`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createMachineSolidAssemblySessionWebGpu requires a live WebGPU GPUDevice`);let o=Fe({facility:n,geom:r,matTable:i}),{cellCount:s,restBytes:c,stateData:l,floorY:u,nominalTempsK:d,facilityMode:f,idxZr:p}=o,m=t.createBuffer({label:`${a}-u`,size:80,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),h=t.createBuffer({label:`${a}-rest`,size:c.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(h,0,c);let y=t.createBuffer({label:`${a}-state-a`,size:l.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC}),b=t.createBuffer({label:`${a}-state-b`,size:l.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});t.queue.writeBuffer(y,0,l),t.queue.writeBuffer(b,0,l);let x=t.createBuffer({label:`${a}-mat-lut`,size:o.matTable.data.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(x,0,o.matTable.data);let S=t.createBuffer({label:`${a}-tel`,size:64,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),C=t.createBuffer({label:`${a}-tel-stage`,size:64,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),w=[v(0,`uniform`),v(1,`read-only-storage`),v(2,`read-only-storage`),v(3,`storage`),v(4,`read-only-storage`)],T=g(t,{cacheKey:`ulg.machine-solid-assembly.step.v7`,label:`${a}-step`,code:Le,entryPoint:`step_machine_solids_thermo_mech`,bindings:w}),E=[v(0,`read-only-storage`),v(1,`read-only-storage`),v(2,`storage`)],D=g(t,{cacheKey:`ulg.machine-solid-assembly.reduce.v1`,label:`${a}-reduce`,code:Re,entryPoint:`reduce_machine_solids_telemetry`,bindings:E}),O=_(t,{layout:T.bindGroupLayout,label:`${a}-bg-ab`,entries:[{binding:0,resource:{buffer:m}},{binding:1,resource:{buffer:h}},{binding:2,resource:{buffer:y}},{binding:3,resource:{buffer:b}},{binding:4,resource:{buffer:x}}]}),k=_(t,{layout:T.bindGroupLayout,label:`${a}-bg-ba`,entries:[{binding:0,resource:{buffer:m}},{binding:1,resource:{buffer:h}},{binding:2,resource:{buffer:b}},{binding:3,resource:{buffer:y}},{binding:4,resource:{buffer:x}}]}),A=_(t,{layout:D.bindGroupLayout,label:`${a}-red-a`,entries:[{binding:0,resource:{buffer:h}},{binding:1,resource:{buffer:y}},{binding:2,resource:{buffer:S}}]}),j=_(t,{layout:D.bindGroupLayout,label:`${a}-red-b`,entries:[{binding:0,resource:{buffer:h}},{binding:1,resource:{buffer:b}},{binding:2,resource:{buffer:S}}]}),M=new Float32Array(20),N={roleSinkT:[...d],roleHeatMWPerM3:[0,0,0,0],internalPressureMPa:n===`rbmk`?6.9:n===`locomotive`?2:.101,lorentzPressureMPa:0,bFieldT:0,cryoCoolFrac:1,steamOxidizer01:+(n===`rbmk`),gravityY:-9.81,refreezeCoolGain:1},P=0,F=!1,I=!1,L=Object.freeze({schema:Me,facility:n,cellCount:s,unifiedMachineSolidsActive:!0,maxTempK:Math.max(...d),maxVonMisesMPa:0,maxDispM:0,maxOxideFrac:0,intactSolidCount:s,meltedCellCount:0,fracturedCellCount:0,oxideTotalProxy:0,roleMaxTempK:[...d],roleMaxStressMPa:[0,0,0,0],accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1});function R(e={}){if(Array.isArray(e.roleSinkT)&&e.roleSinkT.length>=4)for(let t=0;t<4;t+=1)Number.isFinite(Number(e.roleSinkT[t]))&&(N.roleSinkT[t]=Number(e.roleSinkT[t]));if(Array.isArray(e.roleHeatMWPerM3)&&e.roleHeatMWPerM3.length>=4)for(let t=0;t<4;t+=1)Number.isFinite(Number(e.roleHeatMWPerM3[t]))&&(N.roleHeatMWPerM3[t]=Number(e.roleHeatMWPerM3[t]));Number.isFinite(Number(e.internalPressureMPa))&&(N.internalPressureMPa=Math.max(0,Number(e.internalPressureMPa))),Number.isFinite(Number(e.lorentzPressureMPa))&&(N.lorentzPressureMPa=Math.max(0,Number(e.lorentzPressureMPa))),Number.isFinite(Number(e.bFieldT))&&(N.bFieldT=Math.max(0,Number(e.bFieldT))),Number.isFinite(Number(e.cryoCoolFrac))&&(N.cryoCoolFrac=Math.max(0,Math.min(2,Number(e.cryoCoolFrac)))),Number.isFinite(Number(e.steamOxidizer01))&&(N.steamOxidizer01=Math.max(0,Math.min(1,Number(e.steamOxidizer01)))),Number.isFinite(Number(e.refreezeCoolGain))&&(N.refreezeCoolGain=Math.max(.05,Math.min(4,Number(e.refreezeCoolGain))))}function z(){t.queue.writeBuffer(y,0,l),t.queue.writeBuffer(b,0,l),P=0}function B(e){M[0]=Math.max(5e-4,e),M[1]=s,M[2]=u,M[3]=f,M[4]=N.roleSinkT[0],M[5]=N.roleSinkT[1],M[6]=N.roleSinkT[2],M[7]=N.roleSinkT[3],M[8]=N.roleHeatMWPerM3[0],M[9]=N.roleHeatMWPerM3[1],M[10]=N.roleHeatMWPerM3[2],M[11]=N.roleHeatMWPerM3[3],M[12]=N.internalPressureMPa,M[13]=N.lorentzPressureMPa,M[14]=N.bFieldT,M[15]=N.cryoCoolFrac,M[16]=p,M[17]=N.steamOxidizer01,M[18]=N.gravityY,M[19]=N.refreezeCoolGain,t.queue.writeBuffer(m,0,M)}function V(e,{substeps:t=2,dtS:n=.04,requestReadback:r=!1}={}){if(I)return!1;let i=Math.max(1,Math.min(8,Math.trunc(t)));B(n/i);let o=Math.ceil(s/64),c=e.beginComputePass({label:`${a}-pass`});for(let e=0;e<i;e+=1)c.setPipeline(T.pipeline),c.setBindGroup(0,P===0?O:k),c.dispatchWorkgroups(o),P=1-P;c.setPipeline(D.pipeline),c.setBindGroup(0,P===0?A:j),c.dispatchWorkgroups(1),c.end();let l=r&&!F&&C.mapState===`unmapped`;return l&&(F=!0,e.copyBufferToBuffer(S,0,C,0,64)),l}async function H(){if(!F||I)return L;try{if(await C.mapAsync(GPUMapMode.READ),!I){let t=new Float32Array(C.getMappedRange(0,64));L=Object.freeze({schema:Me,facility:n,cellCount:s,unifiedMachineSolidsActive:!0,maxTempK:t[0],maxVonMisesMPa:t[1],maxDispM:t[2],maxOxideFrac:t[3],intactSolidCount:Math.round(t[4]),meltedCellCount:Math.round(t[5]),fracturedCellCount:Math.round(t[6]),oxideTotalProxy:t[7],roleMaxTempK:[t[8],t[9],t[10],t[11]],roleMaxStressMPa:[t[12],t[13],t[14],t[15]],accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}try{C.unmap()}catch{}}finally{F=!1}return L}async function U({substeps:e=2,dtS:n=.04,readTelemetry:r=!1}={}){if(I)return L;let i=t.createCommandEncoder({label:`${a}-step`}),o=V(i,{substeps:e,dtS:n,requestReadback:r});return t.queue.submit([i.finish()]),o&&await H(),L}function W(){return{restBuffer:h,stateBuffer:P===0?y:b,matLutBuffer:x,cellCount:s,assembly:o}}function G(){if(!I){I=!0;for(let e of[m,h,y,b,x,S,C])try{e.destroy()}catch{}}}return Object.freeze({schema:Me,facility:n,lawAdapter:Q,assembly:o,cellCount:s,setLoads:R,resetState:z,encodeStep:V,finishReadback:H,step:U,getTelemetry:()=>L,getResidentSolidRenderBuffers:W,dispose:G})}var $=`
${w}

struct SolidRenderUniforms {
  view_proj: mat4x4<f32>,
  eye_time: vec4<f32>,         // xyz = eye, w = time_s
  cam_right_scale: vec4<f32>,  // xyz = cam_right, w = disp_exag_scale
  cam_up_light: vec4<f32>,     // xyz = cam_up, w = light_mode (0=dark, 1=paper)
  vis_ctrl: vec4<f32>,         // x = main_lights (0/1), y = stress_overlay_01 (0=OFF, 1=ON), z = opacity, w = radius_scale
  cutaway: vec4<f32>,          // x = open_half_rad (0=closed), y = center_rad, z = axis_mode (0=Y, 1=X), w = cx_offset
  mat_pbr: array<vec4<f32>, 8>,
};

struct SolidRest {
  pos_rad: vec4<f32>,
  norm_thk: vec4<f32>,
  bonds: vec4<u32>,
  info_u: vec4<u32>,           // x = mat_idx, y = role, z = flags, w = group_id
};

struct SolidState {
  pos_disp: vec4<f32>,         // xyz = disp [m], w = |disp|
  vel_melt: vec4<f32>,         // xyz = vel [m/s], w = melt_enthalpy_01
  thermo: vec4<f32>,           // x = temp_k, y = stress_vm_mpa, z = damage_01, w = oxide_frac_01
  status: vec4<f32>,           // x = regime (0=solid, 1=melted, 2=fractured), y = bond_mask, z = strain_norm, w = heat_mw_m3
};

@group(0) @binding(0) var<uniform> u: SolidRenderUniforms;
@group(0) @binding(1) var<storage, read> rest_buf: array<SolidRest>;
@group(0) @binding(2) var<storage, read> state_buf: array<SolidState>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) world_pos: vec3<f32>,
  @location(2) color_lin: vec3<f32>,
  @location(3) em_lin: vec3<f32>,
  @location(4) meta_v: vec4<f32>, // x = alpha, y = metallic, z = roughness, w = regime_f32
};

fn solid_stress_palette(t_in: f32) -> vec3<f32> {
  let t = clamp(t_in, 0.0, 1.0);
  let c0 = vec3<f32>(0.04, 0.28, 0.85);
  let c1 = vec3<f32>(0.04, 0.80, 0.62);
  let c2 = vec3<f32>(0.96, 0.80, 0.08);
  let c3 = vec3<f32>(1.35, 0.14, 0.04);
  if (t < 0.33) { return mix(c0, c1, t / 0.33); }
  if (t < 0.67) { return mix(c1, c2, (t - 0.33) / 0.34); }
  return mix(c2, c3, (t - 0.67) / 0.33);
}

fn is_cutaway_open(p: vec3<f32>) -> bool {
  if (u.cutaway.x <= 0.01) { return false; }
  var ang = atan2(p.z, p.x);
  if (u.cutaway.z > 0.5) {
    ang = atan2(p.z, p.y - u.cutaway.w);
  }
  let d = atan2(sin(ang - u.cutaway.y), cos(ang - u.cutaway.y));
  return abs(d) < u.cutaway.x;
}

@vertex fn vs_solid_debris(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  var out: VsOut;
  let r = rest_buf[iid];
  let s = state_buf[iid];
  let reg = i32(round(s.status.x));
  let stress_mode = u.vis_ctrl.y;

  // Render live melted droplets (reg==1) & fractured shards (reg==2) ALWAYS;
  // render intact solid stress cells (reg==0) ONLY when Stress X-Ray overlay is explicitly enabled
  // OR when cell is glowing hot/actively damaging!
  let strain = clamp(s.status.z, 0.0, 2.0);
  let temp_k = s.thermo.x;
  let hot_glow = smoothstep(950.0, 2200.0, temp_k);
  let show_intact = (stress_mode > 0.05) || (s.thermo.z > 0.18) || (s.vel_melt.w > 0.15);

  if (reg == 0 && !show_intact) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.quad_uv = vec2<f32>(0.0);
    out.world_pos = vec3<f32>(0.0);
    out.color_lin = vec3<f32>(0.0);
    out.em_lin = vec3<f32>(0.0);
    out.meta_v = vec4<f32>(0.0);
    return out;
  }

  let disp_gain = select(1.0, max(1.0, u.cam_right_scale.w), reg == 0);
  let center = r.pos_rad.xyz + s.pos_disp.xyz * disp_gain;

  // Respect facility cutaway window for intact stress overlay cells (keep falling droplets/shards visible!)
  if (reg == 0 && is_cutaway_open(center)) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.quad_uv = vec2<f32>(0.0);
    out.world_pos = vec3<f32>(0.0);
    out.color_lin = vec3<f32>(0.0);
    out.em_lin = vec3<f32>(0.0);
    out.meta_v = vec4<f32>(0.0);
    return out;
  }

  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];

  let role = min(3u, r.info_u.y);
  let p0 = u.mat_pbr[role * 2u];
  let p1 = u.mat_pbr[role * 2u + 1u];
  let base_alb = p0.rgb;
  let metallic = clamp(p1.r, 0.0, 1.0);
  let rough = clamp(p1.g, 0.08, 0.95);

  let planck = ulg_thermal_emission_lin(temp_k, 0.0);
  var col = base_alb;
  var em = planck * 1.45;
  var rad = max(0.06, r.pos_rad.w * max(0.35, u.vis_ctrl.w));
  var alpha = 0.94;

  if (reg == 1) {
    // MOLTEN LIQUID METAL / SALT DROPLET: high-gloss liquid metal + real Planck incandescence!
    col = mix(base_alb, vec3<f32>(1.15, 0.62, 0.18), 0.35);
    em = planck * 2.4 + vec3<f32>(0.42, 0.16, 0.03) * smoothstep(680.0, 1400.0, temp_k);
    rad = rad * 1.15;
    alpha = 0.96;
  } else if (reg == 2) {
    // FRACTURED BALLISTIC SOLID SHARD: jagged metallic fragment + hot fracture edge!
    col = mix(base_alb, vec3<f32>(0.85, 0.32, 0.12), clamp(s.thermo.z * 0.45 + s.thermo.w * 0.35, 0.0, 0.85));
    em = planck * 1.8 + vec3<f32>(0.65, 0.22, 0.05) * clamp(s.thermo.z, 0.0, 1.0) * 0.35;
    rad = rad * 1.05;
    alpha = 0.98;
  } else {
    // INTACT STRESS X-RAY / INCIPIENT MELT-OR-DAMAGE WARNING CONFORMED TO REAL MACHINE SOLID!
    let st_col = solid_stress_palette(strain * 0.85);
    col = mix(base_alb, st_col, max(stress_mode, clamp(s.thermo.z, 0.0, 1.0)));
    em = planck * (1.2 + hot_glow) + st_col * (0.28 + 0.55 * strain) * stress_mode;
    rad = rad * select(0.75, 0.92, stress_mode > 0.05);
    alpha = clamp(max(u.vis_ctrl.z * stress_mode, max(s.thermo.z * 0.65, s.vel_melt.w * 0.70)), 0.0, 0.88);
  }

  let world_pos = center
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.world_pos = world_pos;
  out.color_lin = col;
  out.em_lin = em;
  out.meta_v = vec4<f32>(alpha, metallic, rough, f32(reg));
  return out;
}

@fragment fn fs_solid_debris(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  let reg = i32(round(in.meta_v.w));
  // Fractured shards render with faceted angular silhouette; molten droplets & stress nodes render smooth 3D spheres
  let edge_lim = select(1.0, 0.92 + 0.14 * cos(atan2(in.quad_uv.y, in.quad_uv.x) * 5.0), reg == 2);
  if (r2 > edge_lim || in.meta_v.x <= 0.01) { discard; }

  let nz = sqrt(max(0.0, 1.0 - min(0.99, r2)));
  let n_view = normalize(vec3<f32>(in.quad_uv.x, in.quad_uv.y, nz));
  let main_l = clamp(u.vis_ctrl.x, 0.0, 1.0);
  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0) * main_l;
  let V = vec3<f32>(0.0, 0.0, 1.0);
  let L = normalize(vec3<f32>(0.42, 0.74, 0.52));
  let metallic = select(in.meta_v.y, 0.85, reg == 1);
  let rough = select(in.meta_v.z, 0.16, reg == 1);
  let f0 = mix(vec3<f32>(0.04), in.color_lin, metallic);

  let sky_zen = mix(vec3<f32>(0.08, 0.13, 0.22), vec3<f32>(0.55, 0.62, 0.72), light_mode) * (0.25 + 0.75 * main_l);
  let sky_hor = mix(vec3<f32>(0.05, 0.08, 0.14), vec3<f32>(0.42, 0.48, 0.56), light_mode) * (0.25 + 0.75 * main_l);
  let gnd_col = vec3<f32>(0.04, 0.05, 0.08) * (0.3 + 0.7 * main_l);
  let lit = ulg_pbr_direct(n_view, V, L, in.color_lin, f0, metallic, rough, vec3<f32>(1.85, 1.78, 1.68) * (0.28 + 0.72 * main_l))
    + ulg_pbr_env_hemi(n_view, V, in.color_lin, f0, metallic, rough, sky_zen, sky_hor, gnd_col)
    + in.em_lin;

  let rim_a = in.meta_v.x * (1.0 - smoothstep(edge_lim * 0.72, edge_lim, r2));
  return vec4<f32>(lit, rim_a);
}
`;function Be(e,{colorFormat:t=`rgba16float`,depthFormat:n=`depth24plus`,label:r=`ulg-machine-solid-renderer`}={}){if(!e||typeof e.createShaderModule!=`function`)throw TypeError(`createMachineSolidRendererWebGpu requires a live WebGPU GPUDevice`);let i=e.createBuffer({label:`${r}-u`,size:288,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),a=e.createShaderModule({label:`${r}-wgsl`,code:$}),o=e.createBindGroupLayout({label:`${r}-bgl`,entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),s=e.createRenderPipeline({label:`${r}-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[o]}),vertex:{module:a,entryPoint:`vs_solid_debris`},fragment:{module:a,entryPoint:`fs_solid_debris`,targets:[{format:t,blend:{color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:n,depthWriteEnabled:!1,depthCompare:`less`}}),c=new WeakMap,l=new Float32Array(72);function u(t,n){let r=c.get(t);r||(r=new WeakMap,c.set(t,r));let a=r.get(n);return a||(a=e.createBindGroup({layout:o,entries:[{binding:0,resource:{buffer:i}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}}]}),r.set(n,a)),a}function d(t,n,{viewProj:r,eye:a=[0,4,12],camRight:o=[1,0,0],camUp:c=[0,1,0],timeS:d=0,dispExag:f=35,showStressOverlay:p=!1,opacity:m=.56,radiusScale:h=1,cutawayRad:g=0,cutawayCenterRad:_=0,cutawayAxis:v=`y`,cutawayCenterOffset:y=0,mainLights:b=!0,lightMode:x=!1,paletteFloat32:S=null}={}){if(!t||!n||typeof n.getResidentSolidRenderBuffers!=`function`)return;let C=n.getResidentSolidRenderBuffers();if(!C||!C.restBuffer||!C.stateBuffer||C.cellCount<=0)return;if(l.fill(0),l.set(r,0),l.set([a[0],a[1],a[2],d],16),l.set([o[0],o[1],o[2],f],20),l.set([c[0],c[1],c[2],+!!x],24),l.set([+!!b,+!!p,m,h],28),l.set([g*.5,_,+(v===`x`),y],32),S&&S.length>=32)l.set(S.subarray(0,32),36);else for(let e=0;e<4;e+=1)l.set([.55,.58,.62,1],36+e*8),l.set([.85,.32,0,0],36+e*8+4);e.queue.writeBuffer(i,0,l);let w=u(C.restBuffer,C.stateBuffer);t.setPipeline(s),t.setBindGroup(0,w),t.draw(6,C.cellCount)}function f(){try{i.destroy()}catch{}}return Object.freeze({drawMachineSolids:d,dispose:f})}export{Ae as a,le as c,W as d,U as f,je as i,ne as l,Ie as n,De as o,K as p,ze as r,fe as s,Be as t,G as u};