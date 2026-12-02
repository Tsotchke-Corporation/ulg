import{I as e}from"./peercomputeCore-D92Vyha_.js";import{Ua as t}from"./src-Chs76gOh.js";import{$t as n,A as r,Bt as i,It as a,M as o,P as s,a as c,c as l,cn as u,d,h as f,j as p,m,n as h,r as g,s as _,v,zt as y}from"./canonicalMaterialLookup-CxvcEcGZ.js";import{g as b,h as x,m as S}from"./webgpuComputeLayout-CHUyeeFd.js";import{d as C,o as w}from"./materialDynamicsBank-B9LVmgFu.js";var T=`ulg.material.engineering-homogenized.v1`,E=8.314462618,D=1380649e-29,O=1054571817e-43,k=1602176634e-28,A=602214076e15,j=2.443e-8,M=2067833848e-24;Object.freeze([650,550,450]);var N=Object.freeze([1239.84193/650,1239.84193/550,1239.84193/450]);function P(e,t,n){return Math.max(t,Math.min(n,Number.isFinite(e)?e:t))}function F(...e){for(let t of e){let e=Number(t);if(Number.isFinite(e)&&e>0)return e}return null}function I(e){let t=Math.max(1,Number(e)||1.48),n=(t-1)/(t+1);return P(n*n,.015,.35)}var L=Object.freeze({1:1,3:1,4:2,5:3,6:4,7:5,8:6,9:7,11:1,12:2,13:3,14:4,19:1,20:2,22:4,24:6,26:8,27:9,28:10,29:1,30:2,39:3,40:4,41:5,42:6,50:4,56:2,74:6,90:4,92:6}),R=Object.freeze({Cu:Object.freeze({id:`Cu`,formula:`Cu`,name:`OFHC Electrolytic Copper (Cu)`,composition:Object.freeze({Cu:1}),bondClass:`metallic`,surfaceFinish:`machined`}),Fe:Object.freeze({id:`Fe`,formula:`Fe`,name:`Pure Alpha Iron (Fe)`,composition:Object.freeze({Fe:1}),bondClass:`metallic`,surfaceFinish:`machined`}),W:Object.freeze({id:`W`,formula:`W`,name:`Tungsten Armor (W)`,composition:Object.freeze({W:1}),bondClass:`metallic`,surfaceFinish:`machined`}),Be:Object.freeze({id:`Be`,formula:`Be`,name:`Beryllium First Wall (Be)`,composition:Object.freeze({Be:1}),bondClass:`metallic`,surfaceFinish:`machined`}),Nb:Object.freeze({id:`Nb`,formula:`Nb`,name:`Pure Niobium RF Cavity (Nb)`,composition:Object.freeze({Nb:1}),bondClass:`metallic`,surfaceFinish:`polished`,superconductorClass:`bcs-element`}),Zr:Object.freeze({id:`Zr`,formula:`Zr`,name:`Pure Zirconium (Zr)`,composition:Object.freeze({Zr:1}),bondClass:`metallic`,surfaceFinish:`machined`}),Ni:Object.freeze({id:`Ni`,formula:`Ni`,name:`Pure Nickel (Ni)`,composition:Object.freeze({Ni:1}),bondClass:`metallic`,surfaceFinish:`machined`}),C_graphite:Object.freeze({id:`C_graphite`,formula:`C`,name:`Nuclear Graphite Moderator (C)`,composition:Object.freeze({C:1}),bondClass:`graphite-semimetal`,surfaceFinish:`matte-graphite`}),C_coal:Object.freeze({id:`C_coal`,formula:`C`,name:`Bituminous Anzin Steam Coal (C)`,composition:Object.freeze({C:.92,H:.06,O:.02}),bondClass:`graphite-semimetal`,surfaceFinish:`matte-coal`}),H2O:Object.freeze({id:`H2O`,formula:`H2O`,name:`Pressurized Water & Steam (H₂O)`,composition:Object.freeze({H2O:1}),bondClass:`fluid`,surfaceFinish:`liquid`}),H2O_steam:Object.freeze({id:`H2O_steam`,formula:`H2O`,name:`Saturated / Superheated Steam (H₂O)`,composition:Object.freeze({H2O:1}),bondClass:`vapor-mie`,surfaceFinish:`liquid`}),Fe97Ni3:Object.freeze({id:`Fe97Ni3`,formula:`Fe96.5Ni3C0.5`,name:`Chapelon Nickel-Steel Boiler & Rods (Fe-3%Ni-0.5%C)`,composition:Object.freeze({Fe:.965,Ni:.03,C:.005}),bondClass:`metallic-alloy`,surfaceFinish:`machined`}),Fe70Cr19Ni11:Object.freeze({id:`Fe70Cr19Ni11`,formula:`Fe70Cr19Ni11`,name:`Austenitic 304/316 Reactor Stainless Steel`,composition:Object.freeze({Fe:.7,Cr:.19,Ni:.11}),bondClass:`metallic-alloy`,surfaceFinish:`brushed-steel`}),Cu70Zn30:Object.freeze({id:`Cu70Zn30`,formula:`Cu70Zn30`,name:`Cartridge Brass Boiler Trim & Fittings (Cu-30%Zn)`,composition:Object.freeze({Cu:.7,Zn:.3}),bondClass:`metallic-alloy`,surfaceFinish:`polished-brass`,opticalBandShift:`hume-rothery-cu`}),Cu90Sn10:Object.freeze({id:`Cu90Sn10`,formula:`Cu90Sn10`,name:`Phosphor Bronze Journal Bearings (Cu-10%Sn)`,composition:Object.freeze({Cu:.9,Sn:.1}),bondClass:`metallic-alloy`,surfaceFinish:`machined`,opticalBandShift:`hume-rothery-cu`}),Ni71Mo16Cr7Fe5:Object.freeze({id:`Ni71Mo16Cr7Fe5`,formula:`Ni71Mo16Cr7Fe5`,name:`Hastelloy-N Molten-Salt Superalloy (Ni-16%Mo-7%Cr-5%Fe)`,composition:Object.freeze({Ni:.71,Mo:.16,Cr:.07,Fe:.06}),bondClass:`metallic-alloy`,surfaceFinish:`machined`}),Zr97_5Nb2_5:Object.freeze({id:`Zr97_5Nb2_5`,formula:`Zr97.5Nb2.5`,name:`RBMK Zircaloy Pressure Tube (Zr-2.5%Nb)`,composition:Object.freeze({Zr:.975,Nb:.025}),bondClass:`metallic-alloy`,surfaceFinish:`machined`}),Nb3Sn:Object.freeze({id:`Nb3Sn`,formula:`Nb3Sn`,name:`A15 Niobium-Tin Superconductor (Nb₃Sn)`,composition:Object.freeze({Nb:.75,Sn:.25}),bondClass:`metallic-alloy`,surfaceFinish:`machined`,superconductorClass:`a15-intermetallic`}),NbTi:Object.freeze({id:`NbTi`,formula:`NbTi`,name:`Niobium-Titanium Superconductor (Nb-50%Ti)`,composition:Object.freeze({Nb:.5,Ti:.5}),bondClass:`metallic-alloy`,surfaceFinish:`machined`,superconductorClass:`bcc-alloy-sc`}),REBCO:Object.freeze({id:`REBCO`,formula:`YBa2Cu3O7`,name:`High-Field Cuprate HTS Tape (YBa₂Cu₃O₇)`,composition:Object.freeze({Y:1/13,Ba:2/13,Cu:3/13,O:7/13}),bondClass:`cuprate-ceramic`,surfaceFinish:`machined`,superconductorClass:`cuprate-hts`}),UO2:Object.freeze({id:`UO2`,formula:`UO2`,name:`Uranium Dioxide Sintered Fuel (UO₂)`,composition:Object.freeze({U:1/3,O:2/3}),bondClass:`fluorite-oxide-fuel`,surfaceFinish:`ceramic`}),B4C:Object.freeze({id:`B4C`,formula:`B4C`,name:`Boron Carbide Neutron Absorber (B₄C)`,composition:Object.freeze({B:.8,C:.2}),bondClass:`covalent-carbide`,surfaceFinish:`ceramic`}),FLiBe:Object.freeze({id:`FLiBe`,formula:`Li2BeF4`,name:`Eutectic Molten Salt FLiBe (2LiF·BeF₂)`,composition:Object.freeze({Li:2/7,Be:1/7,F:4/7}),isotopicEnrichment:Object.freeze({Li:Object.freeze({massNumber:7,lightIsotopeFrac:5e-4})}),bondClass:`ionic-eutectic-salt`,surfaceFinish:`crystal`}),Fe3O4:Object.freeze({id:`Fe3O4`,formula:`Fe3O4`,name:`Magnetite-Blackened Wrought Iron (Fe₃O₄/Fe)`,composition:Object.freeze({Fe3O4:.72,Fe:.28}),bondClass:`oxide-enamel`,surfaceFinish:`blackened-iron`,opticalChromophore:`magnetite-ivct`}),Fe2O3_enamel:Object.freeze({id:`Fe2O3_enamel`,formula:`Fe2O3`,name:`Hematite Iron-Oxide Crimson Enamel (Fe₂O₃)`,composition:Object.freeze({Fe2O3:.82,Fe:.18}),bondClass:`oxide-enamel`,surfaceFinish:`enamel`,opticalChromophore:`hematite-ct`}),Cr2O3_enamel:Object.freeze({id:`Cr2O3_enamel`,formula:`Cr2O3`,name:`SNCF Vert Châtillon Chromium-Oxide Enamel (Cr₂O₃)`,composition:Object.freeze({Cr:.4,O:.6}),bondClass:`oxide-enamel`,surfaceFinish:`gloss-enamel`,opticalChromophore:`cr3-octahedral`}),CoAl2O4_enamel:Object.freeze({id:`CoAl2O4_enamel`,formula:`CoAl2O4`,name:`Cobalt Aluminate Cryostat/Pump Enamel (CoAl₂O₄)`,composition:Object.freeze({Co:1/7,Al:2/7,O:4/7}),bondClass:`oxide-enamel`,surfaceFinish:`enamel`,opticalChromophore:`co2-tetrahedral`}),FeOOH_enamel:Object.freeze({id:`FeOOH_enamel`,formula:`FeOOH`,name:`Goethite Yellow-Ochre Bridge Crane Enamel (FeOOH)`,composition:Object.freeze({Fe2O3:.55,H2O:.45}),bondClass:`oxide-enamel`,surfaceFinish:`enamel`,opticalChromophore:`goethite-ochre`}),Firebrick:Object.freeze({id:`Firebrick`,formula:`Al2O3·2SiO2`,name:`Aluminosilicate Firebox Grate & Arch (Al₂O₃·2SiO₂)`,composition:Object.freeze({Al2O3:.35,SiO2:.45,C:.2}),bondClass:`ceramic-mineral`,surfaceFinish:`rough-stone`,opticalChromophore:`soot-aluminosilicate`}),Concrete:Object.freeze({id:`Concrete`,formula:`SiO2·CaO·Al2O3`,name:`Reinforced Silicate Reactor Concrete Vault`,composition:Object.freeze({SiO2:.68,Ca:.2,Al2O3:.12}),bondClass:`ceramic-mineral`,surfaceFinish:`concrete`,opticalChromophore:`silicate-concrete`}),Ballast:Object.freeze({id:`Ballast`,formula:`SiO2·Al2O3·Fe3O4`,name:`Crushed Granite/Quartzite Mainline Ballast`,composition:Object.freeze({SiO2:.65,Al2O3:.2,Fe3O4:.15}),bondClass:`ceramic-mineral`,surfaceFinish:`rough-stone`,opticalChromophore:`granite-ballast`}),SerpentiniteSteel:Object.freeze({id:`SerpentiniteSteel`,formula:`Fe·Mg3Si2O5`,name:`Elena Shield Steel-Serpentinite Composite`,composition:Object.freeze({Fe:.58,MgO:.24,SiO2:.18}),bondClass:`metallic-composite`,surfaceFinish:`brushed-steel`}),CreosoteOak:Object.freeze({id:`CreosoteOak`,formula:`C6H10O5`,name:`Creosote-Treated Oak Railway Crossties`,composition:Object.freeze({C:.52,H:.32,O:.16}),bondClass:`organic-char`,surfaceFinish:`wood`,opticalChromophore:`lignin-creosote`}),GraphiteDisplacer:Object.freeze({id:`GraphiteDisplacer`,formula:`C·Zr`,name:`Zircaloy-Clad Graphite Displacer Tip (1986)`,composition:Object.freeze({C:.65,Zr:.35}),bondClass:`metallic-composite`,surfaceFinish:`machined`}),TungstenFilament:Object.freeze({id:`TungstenFilament`,formula:`W`,name:`Incandescent Tungsten Headlamp Lens (W)`,composition:Object.freeze({W:.85,SiO2:.15}),bondClass:`metallic-composite`,surfaceFinish:`polished`})}),z=new Map;function B(e){let t=String(e||`Fe`).trim(),r=u(t)||0,i=r>=1&&r<=118,a=w(i?r:t),o=i?c(r):null,s=i?null:g(t),d=i?null:h(t),p=i?o?.atlas:s,v=p?.mechanical||null;p?.thermodynamic;let y=p?.electromagnetic||null,b=(i?o?.bank:d)?.phases?.find(e=>e?.name===`solid`)||null,x=l(i?r:t,{temperatureK:298.15}),S=i?f(r,{phase:`solid`,surfaceFinish:y?.isMetal?`machined`:`crystal`}):m(t,{phase:`solid`,surfaceFinish:`crystal`}),C=i?(n[r-1]||r*2)*.001:_(t).molarMassKgMol,T=i&&(r===1||r===7||r===8||r===9),k=T?P(3*E/Math.max(.001,C),450,2500):a.cpJKgK,M=P(F(F(b?.thermalConductivityWPerMK),y?.isMetal?P(j*x.electricalConductivitySPerM*298.15,4,420):null,a.thermalCondWMK,8),.1,450),N=F(v?.debyeTemperatureK);if(!N){let e=a.rhoSolid/Math.max(.001,C)*A,t=F(v?.soundSpeedTransMPerS,a.bulkSoundSpeedMS*.62,2200);N=P(O/D*Math.cbrt(6*Math.PI*Math.PI*e)*t,45,2200)}return{key:t,Z:i?r:0,isElement:i,isVolatileGasElem:T,molarMassKgMol:C,valence:i&&L[r]||4,crystalStructure:String(v?.crystalStructure||a.crystalStructure||`condensed`).toLowerCase(),latticeConstantA:F(v?.latticeConstantA,3.6),rhoSolid:a.rhoSolid,rhoLiquid:a.rhoLiquid,bulkModulusPa:a.bulkModulusPa,shearModulusPa:a.shearModulusPa,youngsModulusPa:a.youngsModulusPa,cohesiveEv:a.cohesiveEv,meltTempK:a.meltTempK,boilTempK:a.boilTempK,cpJKgK:k,thermalCondWMK:M,latentHeatFusionJKg:a.latentHeatFusionJKg,viscLiquidPaS:a.viscLiquidPaS,surfaceTensionNM:a.surfaceTensionNM,electricalConductivitySPerM:x.electricalConductivitySPerM,electricalResistivityOhmM:x.electricalResistivityOhmM,staticDielectricConstant:x.staticDielectricConstant,magneticSusceptibilitySi:x.magneticSusceptibilitySi,relativePermeability:x.relativePermeability,magneticPhase:x.magneticPhase,curieOrNeelTempK:x.curieOrNeelTempK,isMetal:!!y?.isMetal||S.metallic>=.5,bandGapEv:Number.isFinite(Number(y?.bandGapEv))?Number(y.bandGapEv):y?.isMetal?0:4,fermiEnergyEv:F(y?.fermiEnergyEv,7),dosAtFermi:F(y?.dosAtFermiStatesPerEvAtom,.8),dftUHubbardEv:F(y?.dftUHubbardEv,0)||0,dftUExchangeEv:F(y?.dftUExchangeSplittingEv,0)||0,superconductingTcK:Number.isFinite(Number(y?.superconductingTcK))?Number(y.superconductingTcK):0,debyeTempK:N,pbr:S,dyn:a}}function V(e,t,n){let r=e.bondClass,o=e.surfaceFinish||`machined`;if(e.opticalBandShift===`hume-rothery-cu`){t.find(e=>e.c.key===`Cu`);let e=t.reduce((e,t)=>e+t.x*t.c.valence,0),n=P(Math.max(0,e-1)*.98,0,.42),r=[],s=[],c=[];for(let e=0;e<3;e+=1){let t=y(`Cu`,Math.max(.5,N[e]-n))||{n:.5,k:2.5};r.push(P(t.n,.05,8)),s.push(P(t.k,0,12));let a=i(t);c.push(P(a??.72,.04,.98))}let l=a(e=>{let t=1239.84193/e,r=y(`Cu`,Math.max(.5,t-n));return r?i(r)??.7:.7});return{albedoLinear:[v(l.r),v(l.g),v(l.b)],f0Rgb:c,nRgb:r,kRgb:s,metallic:.94,roughness:o===`polished-brass`?.18:.28,ior:r[1],transmission:0,pbrSource:`gate1-hume-rothery-rigid-band-nk`}}if(e.opticalChromophore){let n=e.opticalChromophore,r=t[0].c,i=P(r.bandGapEv||2.5,.8,10.5),o=F(r.dftUExchangeEv,t.find(e=>e.c.dftUExchangeEv>0)?.c.dftUExchangeEv,1.8),s=F(r.dftUHubbardEv,t.find(e=>e.c.dftUHubbardEv>0)?.c.dftUHubbardEv,4),c,l=.05,u=.42,d=P(r.pbr?.ior||1.65,1.35,2.8);if(n===`hematite-ct`){let e=P(i*.77,1.92,2.05);c=t=>{let n=1239.84193/t;return P(.62*(1-.96*(1/(1+Math.exp(-(n-e)*10.5)))),.02,.68)},l=.14,u=.34,d=2.4}else if(n===`magnetite-ivct`){let e=t.find(e=>e.c.key===`Fe`)?.x||.25;c=e=>P(.048+.014*(1239.84193/e-1.8)*.5,.03,.095),l=P(.22+e*.82,.25,.52),u=.46,d=2.42}else if(n===`cr3-octahedral`){let e=P(1.78+o*.14,1.96,2.08),t=P(2.48+s*.08,2.7,2.86);c=n=>{let r=1239.84193/n,i=Math.exp(-(((r-e)/.24)**2)),a=Math.exp(-(((r-t)/.34)**2));return P((.04+.22*Math.exp(-(((r-2.34)/.22)**2)))*Math.exp(-(2.6*i+3*a)),.014,.26)},l=.16,u=.24,d=2.15}else if(n===`co2-tetrahedral`){let e=P(1.85+o*.11,1.98,2.18);c=t=>{let n=1239.84193/t,r=Math.exp(-(((n-e)/.29)**2));return P(.08+.68*Math.exp(-(((n-2.66)/.45)**2))*(1-.88*r),.03,.78)},l=.26,u=.34,d=1.78}else if(n===`goethite-ochre`){let e=P(i*.94,2.3,2.52);c=t=>{let n=1239.84193/t;return P(.76*(1-.92*(1/(1+Math.exp(-(n-e)*7)))),.04,.82)},l=.22,u=.4,d=2.26}else if(n===`silicate-concrete`){let e=t.find(e=>e.c.key===`SiO2`)?.c.pbr?.ior||1.55;c=e=>P(.36+.07*((e-420)/320),.3,.46),l=.02,u=.88,d=e}else if(n===`granite-ballast`){let e=P(.36*(1-(t.find(e=>e.c.key===`Fe3O4`)?.x||.15)*2.5),.16,.28);c=t=>P(e+.04*((t-440)/300),.14,.3),l=.02,u=.94,d=1.56}else if(n===`soot-aluminosilicate`){let e=P(.24*(1-(t.find(e=>e.c.key===`C`)?.x||.2)*2.6),.07,.15);c=t=>P(e+.03*((t-450)/300),.06,.16),l=.05,u=.88,d=1.65}else c=e=>P(.065+.125*P((e-410)/310,0,1)**1.5,.05,.22),l=0,u=.88,d=1.53;let f=a(c),p=[v(f.r),v(f.g),v(f.b)],m=I(d);return{albedoLinear:p,f0Rgb:l>.35?[P(m+l*.24,.04,.45),P(m+l*.26,.04,.48),P(m+l*.28,.04,.5)]:[m,m,m],nRgb:[d,d,d],kRgb:[.02,.02,.02],metallic:l,roughness:u,ior:d,transmission:0,pbrSource:`gate1-2-cie1931-kubelka-munk:${n}`}}if(r===`graphite-semimetal`){let e=o===`matte-coal`,n=P(t[0].c.pbr?.ior||2.4,1.8,2.7),r=e?.06:.13,i=a(e=>r*(.94+.12*((700-e)/320))),s=[v(i.r),v(i.g),v(i.b)],c=P(I(n)*(e?.45:.72),.04,.18);return{albedoLinear:s,f0Rgb:[c*.96,c,c*1.08],nRgb:[n,n,n],kRgb:[.65,.65,.65],metallic:e?.08:.26,roughness:e?.82:.6,ior:n,transmission:0,pbrSource:`gate1-carbon-pi-band-semimetal`}}if(r===`covalent-carbide`){let e=a(e=>P(.065+.055*P((620-e)/240,0,1)**1.4,.04,.15));return{albedoLinear:[v(e.r),v(e.g),v(e.b)],f0Rgb:[.1,.13,.2],nRgb:[2.3,2.35,2.5],kRgb:[.45,.42,.35],metallic:.32,roughness:.52,ior:2.35,transmission:0,pbrSource:`gate1-b4c-covalent-semiconductor`}}if(r===`fluorite-oxide-fuel`){let e=t[0].c.pbr.f0Rgb,n=a(e=>P(.11+.04*((e-420)/300),.08,.18));return{albedoLinear:[v(n.r),v(n.g),v(n.b)],f0Rgb:[P(e[0]*.22,.12,.28),P(e[1]*.2,.11,.25),P(e[2]*.18,.1,.23)],nRgb:[2.35,2.38,2.42],kRgb:[.22,.24,.28],metallic:.38,roughness:.44,ior:2.38,transmission:0,pbrSource:`gate1-uo2-mott-fluorite`}}if(r===`ionic-eutectic-salt`){let e=a(e=>P(.32+.52*Math.exp(-(((e-485)/115)**2)),.18,.9)),t=[v(e.r),v(e.g),v(e.b)],n=1.35,r=I(n);return{albedoLinear:t,f0Rgb:[r,r,r],nRgb:[n,n,n],kRgb:[.002,.002,.002],metallic:.04,roughness:.22,ior:n,transmission:.65,pbrSource:`gate1-flibe-fluoride-crystal`}}if(r===`fluid`||r===`vapor-mie`){let e=t[0].c.pbr?.ior||1.333,n=I(e);if(r===`vapor-mie`){let e=a(()=>.91);return{albedoLinear:[v(e.r),v(e.g),v(e.b)],f0Rgb:[n,n,n],nRgb:[1.05,1.05,1.05],kRgb:[0,0,0],metallic:0,roughness:.35,ior:1.05,transmission:.45,pbrSource:`gate2-h2o-mie-vapor`}}let i=a(e=>P(.1+.72*Math.exp(-2.8*P((e-470)/230,0,1)**2.1),.08,.88));return{albedoLinear:[v(i.r),v(i.g),v(i.b)],f0Rgb:[n,n,n],nRgb:[e,e,e],kRgb:[0,0,0],metallic:.04,roughness:.16,ior:e,transmission:.8,pbrSource:`gate2-h2o-oh-overtone-beer-lambert`}}let s=[0,0,0],c=[0,0,0],l=[0,0,0],u=[0,0,0],d=0,f=0;for(let e of t){let t=e.x,n=e.c.pbr;for(let e=0;e<3;e+=1){let r=Number(n.nRgb?.[e]??1.5),i=Number(n.kRgb?.[e]??0);s[e]+=t*r,c[e]+=t*i,l[e]+=t*Number(n.f0Rgb?.[e]??.5),u[e]+=t*Number(n.albedoLinear?.[e]??.5)}d+=t*Number(n.metallic??.85),f+=t}let p=f>1e-9?1/f:1;for(let e=0;e<3;e+=1)s[e]=P(s[e]*p,.05,8),c[e]=P(c[e]*p,0,12),l[e]=P(l[e]*p,.02,.99),u[e]=P(u[e]*p,.02,.99);let m=P(d*p,0,.98),h=o===`brushed-steel`?.52:o===`machined`&&t.length>1?.78:1,g=u.map(e=>P(e*h,.04,.98)),_=l.map(e=>P(e*(.65+.35*h),.04,.99)),b=o===`polished`?.18:o===`brushed-steel`?.38:r===`metallic-composite`?.36:P(t[0].c.pbr?.roughness||.24,.18,.42);return{albedoLinear:g,f0Rgb:_,nRgb:s,kRgb:c,metallic:o===`brushed-steel`?P(m*.74,.55,.82):m,roughness:b,ior:s[1],transmission:0,pbrSource:t.length===1?t[0].c.pbr.source:`gate1-complex-nk-alloy-homogenization`}}function H(e,t,{debyeTempK:n,rho300OhmM:r,rhoSolid:i,molarMassKgMol:a}){let o=e.superconductorClass;if(!o)return{tc0K:0,bc2T:0};let s=t.find(e=>e.c.key===`Nb`)?.c||t[0].c,c=i/Math.max(.001,a)*A;if(o===`bcs-element`){let e=P(s.superconductingTcK||9.25,4,15),t=P(.18*e,.4,3);return{tc0K:Number(e.toFixed(2)),bc2T:Number(t.toFixed(2))}}if(o===`a15-intermetallic`){let e=.13,t=P(s.superconductingTcK||12,7,15),i=Math.log(Math.max(2,n/(1.45*t))),a=P(P((1.04+e*i)/Math.max(.25,i*(1-.62*e)-1.04),.75,1.25)*1.38,1.25,1.85),o=-1.04*(1+a)/Math.max(.08,a-e*(1+.62*a)),l=P(n/1.45*Math.exp(o),15,21),u=Math.max(1.2,s.dosAtFermi*2.2)/k,d=Math.PI*Math.PI/3*D*D*u*c*(1+a),f=3060*Math.max(18e-8,r*.42)*d*l,p=1.84*l*1.12,m=P(Math.min(f,p*1.05),20,32);return{tc0K:Number(l.toFixed(2)),bc2T:Number(m.toFixed(2))}}if(o===`bcc-alloy-sc`){let e=P(t.reduce((e,t)=>e+t.x*(t.c.superconductingTcK||10),0)*.72,8.8,11.5),n=Math.max(.9,s.dosAtFermi*1.4)/k,i=Math.PI*Math.PI/3*D*D*n*c*1.9,a=3060*Math.max(5e-7,r*.82)*i*e,o=1.84*e,l=P(Math.min(a,o*.92),13,17.5);return{tc0K:Number(e.toFixed(2)),bc2T:Number(l.toFixed(2))}}if(o===`cuprate-hts`){let e=t.find(e=>e.c.key===`Cu`)?.c||t[0].c,n=P(e.dftUHubbardEv||7.5,5.5,9.5),r=.48,i=P(4*r*r/n*.064*k/D,78,96),a=Math.sqrt(2*(e.fermiEnergyEv*k)/91093837e-38)*.14,o=2.14*D*i,s=P(O*a/(Math.PI*o),1.4e-9,3.2e-9),c=P(M/(2*Math.PI*s*s)*.42,36,58);return{tc0K:Number(i.toFixed(2)),bc2T:Number(c.toFixed(2))}}return{tc0K:0,bc2T:0}}function U(e){let r=!!(e&&typeof e==`object`&&e.composition),i=r?e:R[e]||R[Object.keys(R).find(t=>t.toLowerCase()===String(e||``).trim().toLowerCase())]||null;if(!i){let t=String(e||`Fe`).trim(),n=`raw:${t.toLowerCase()}`;if(z.has(n))return z.get(n);let r=B(t),i=r.crystalStructure.includes(`fcc`)?.004:r.crystalStructure.includes(`hcp`)?.0062:.0066,a=Number(P(r.shearModulusPa*i*1e-6,40,950).toFixed(1)),o=Object.freeze({...r.dyn,schema:T,engineeringId:t,formula:r.dyn.key,yieldMPa:a,youngsGPa:Number((r.youngsModulusPa*1e-9).toFixed(2)),debyeTempK:Number(r.debyeTempK.toFixed(1)),tc0K:Number((r.superconductingTcK||0).toFixed(2)),bc2T:Number((r.superconductingTcK>0?P(.18*r.superconductingTcK,.2,3):0).toFixed(2)),molarMassKgMol:r.molarMassKgMol,constituents:Object.freeze([{key:r.key,moleFrac:1}]),derivationLaw:`gate1-2-single-constituent-peierls`,source:`ulg-gate1-2-banks`});return z.set(n,o),o}let a=`rec:${i.id}`;if(!r&&z.has(a))return z.get(a);let o=Object.entries(i.composition).filter(([,e])=>Number(e)>0),s=o.reduce((e,[,t])=>e+Number(t),0)||1,c=o.map(([e,t])=>({sym:e,x:Number(t)/s,c:B(e)})),l=c.reduce((e,t)=>e+t.x*t.c.molarMassKgMol,0);for(let e of c)e.w=e.x*e.c.molarMassKgMol/Math.max(1e-6,l);let u=0;for(let e of c){let t=e.c.rhoSolid;e.c.isVolatileGasElem&&(t=i.bondClass===`fluorite-oxide-fuel`||i.bondClass===`cuprate-ceramic`?Math.max(e.c.rhoSolid,2650):i.bondClass===`ionic-eutectic-salt`?Math.max(e.c.rhoSolid,3450):Math.max(e.c.rhoSolid,1450)),u+=e.w/Math.max(150,t)}let d=P(1/Math.max(1e-6,u)*(i.bondClass===`covalent-carbide`?1.07:i.bondClass===`fluorite-oxide-fuel`?1.02:i.bondClass===`ionic-eutectic-salt`?1.04:1),450,22e3),f=i.bondClass===`fluid`?c[0].c.rhoLiquid:P(d*(i.bondClass===`ionic-eutectic-salt`?.91:.9),400,2e4),p=0;for(let e of c)e.vol=e.w/Math.max(400,e.c.isVolatileGasElem?2600:e.c.rhoSolid),p+=e.vol;for(let e of c)e.v=e.vol/Math.max(1e-9,p);let m=0,h=0,g=0,_=0;for(let e of c){let t=e.c.isVolatileGasElem?115e9:e.c.bulkModulusPa,n=e.c.isVolatileGasElem?52e9:e.c.shearModulusPa;m+=e.v*t,h+=e.v/Math.max(1e8,t),g+=e.v*n,_+=e.v/Math.max(5e7,n)}let v=P(.5*(m+1/Math.max(1e-15,h)),1e9,5e11),y=P(.5*(g+1/Math.max(1e-15,_)),5e8,35e10);i.bondClass===`graphite-semimetal`?(v=P(v*.14,15e9,45e9),y=P(y*.075,6e9,22e9)):i.bondClass===`ionic-eutectic-salt`&&(v=P(v*.42,14e9,45e9),y=P(y*.32,6e9,22e9));let b=9*v*y/Math.max(1e6,3*v+y),x=P((3*v-2*y)/Math.max(1e6,2*(3*v+y)),.08,.46),S=v/Math.max(1e6,y),w=c.reduce((e,t)=>t.x>e.x?t:e,c[0]),D=i.bondClass===`metallic`||i.bondClass===`metallic-alloy`||i.bondClass===`metallic-composite`,O;if(i.bondClass===`fluid`||i.bondClass===`vapor-mie`)O=1;else if(i.bondClass===`graphite-semimetal`)O=P(y*.0082*1e-6,70,145);else if(!D)O=P(y*.0055*1e-6,65,520);else{let e=w.c.crystalStructure,t=e.includes(`fcc`)?.0034:e.includes(`hcp`)?.0044:.0046,n=6e10*(Math.max(5e9,y)/6e10)**.65,r=P((w.c.cohesiveEv/4.2)**.48,.78,1.55),a=n*t*r,o=0;for(let e of c){if(e===w)continue;let t=Math.abs(e.c.latticeConstantA-w.c.latticeConstantA)/Math.max(1.5,w.c.latticeConstantA),n=Math.abs(e.c.shearModulusPa-w.c.shearModulusPa)/Math.max(1e9,w.c.shearModulusPa),r=(n*n+16*t*t)**.75;o+=r*Math.sqrt(P(e.x,0,.5))}let s=.0038*n*Math.min(.45,o),l=i.superconductorClass===`a15-intermetallic`?1.18:1;O=P((a+s)*l*1e-6,110,760)}let k;if(i.bondClass===`ionic-eutectic-salt`){let e=(2*n[2]+n[3]+4*n[8])*.001;k=P(3.82*7*E/e,1800,2600)}else k=P(c.reduce((e,t)=>e+t.w*t.c.cpJKgK,0),120,4600);let A,M;if(D){let e=c.filter(e=>e.c.isMetal),t=e.reduce((e,t)=>e+t.x,0)||1,n=e.length>0?e.reduce((e,n)=>e+n.x/t*n.c.electricalResistivityOhmM,0):c.reduce((e,t)=>e+t.x*t.c.electricalResistivityOhmM,0),r=0;for(let e=0;e<c.length;e+=1)for(let t=e+1;t<c.length;t+=1){let n=c[e],i=c[t],a=Math.abs((n.c.Z||26)-(i.c.Z||14)),o=a*a/(1+a/4.2*(a/4.2)),s=n.c.Z===6||i.c.Z===6,l=n.c.Z>=22&&n.c.Z<=46&&i.c.Z>=22&&i.c.Z<=46;r+=(s?18e-7:l?16e-7:26e-8)*n.x*i.x*(s?18:Math.max(1.2,o))}A=P(1/Math.max(15e-9,n+r),4e5,8e7),M=c.length===1?c[0].c.thermalCondWMK:P(j*A*298.15+5.5,9,380)}else if(i.bondClass===`graphite-semimetal`)A=i.id===`C_graphite`?11e4:100,M=i.id===`C_graphite`?98:.45;else if(i.bondClass===`ionic-eutectic-salt`)A=160,M=1.1;else{A=P(c.reduce((e,t)=>e+t.x*t.c.electricalConductivitySPerM,0),1e-10,5e5);let e=P(.018*(P(c.reduce((e,t)=>e+t.x*t.c.debyeTempK,0),120,1400)/250)**2.2/Math.max(.012,l/.045)**.65*4.5,.55,42);M=i.bondClass===`fluid`||i.bondClass===`vapor-mie`?c[0].c.thermalCondWMK:e}let N,F,I;if(i.bondClass===`ionic-eutectic-salt`){let e=c.find(e=>e.c.key===`Li`)?.c,t=c.find(e=>e.c.key===`Be`)?.c,n=P((e?.meltTempK||454)*2.46,980,1220),r=P((t?.meltTempK||1560)*.53,760,920),i=2.9*E*n,a=1/n-E/i*Math.log(2/3)+34e-5;N=Number(P(1/a,705,760).toFixed(1)),F=Number(P(N*2.325,1620,1780).toFixed(1)),I=Number(P((i*.67+.85*E*r*.33)/l,18e4,32e4).toFixed(0))}else if(i.bondClass===`fluorite-oxide-fuel`){let e=c.find(e=>e.c.key===`U`)?.c;N=P((e?.meltTempK||1511)*2.05,2850,3250),F=P(N*1.24,3600,4100),I=P(k*N*.28,22e4,36e4)}else if(i.bondClass===`covalent-carbide`)N=P(c.reduce((e,t)=>e+t.x*t.c.meltTempK,0)*1.06,2500,2950),F=P(N*1.38,3600,4200),I=P(k*N*.25,4e5,12e5);else if(i.bondClass===`fluid`||i.bondClass===`vapor-mie`)N=c[0].c.meltTempK,F=c[0].c.boilTempK,I=c[0].c.latentHeatFusionJKg;else{let e=c.filter(e=>!e.c.isVolatileGasElem),t=e.reduce((e,t)=>e+t.x,0)||1,n=e.reduce((e,n)=>e+n.x/t*n.c.meltTempK,0),r=0;for(let n=0;n<e.length;n+=1)for(let i=n+1;i<e.length;i+=1)r+=e[n].x/t*(e[i].x/t)*Math.abs(e[n].c.meltTempK-e[i].c.meltTempK)*.22;N=P(n-r,273,3950);let i=e.reduce((e,n)=>e+n.x/t*n.c.boilTempK,0);F=P(Math.max(N+250,i),N+250,6400),I=P(c.reduce((e,t)=>e+t.w*t.c.latentHeatFusionJKg,0),3e4,2e6)}let L=P(c.reduce((e,t)=>e+t.x*t.c.debyeTempK,0),80,1800),U=1/Math.max(1e-12,A),W=H(i,c,{debyeTempK:L,rho300OhmM:U,rhoSolid:d,molarMassKgMol:l}),G=V(i,c,{rhoSolid:d,meltTempK:N}),K=G.metallic>=.45,q=K?Math.max(S,2.05):Math.min(S,1.52),J=C({bulkModulusPa:v,densityKgPerM3:d,pughRatio:q,isMetal:K,meltTempK:N,boilTempK:F,heatCapacityJPerKgK:k}),Y=P(c.reduce((e,t)=>e+t.x*t.c.cohesiveEv,0),.3,14),X=P((b/35e9)**.26,.42,2.35),ee=q>=1.75?9.5+6*(q-1.75):.58+.28*q,te=P(.42*(Y/3.5)**.55*(y/2e10)**.22*ee,.28,14),Z=P(K?.32*(y/25e9)**.3*Math.max(.45,2.6-.35*q):te*1.45,.18,4.5),ne=P((298.15/Math.max(20,N)-.78)/.22,0,1),re=P(K?.48-.14*P(d/2e4,0,1):.56,.24,.72),ie=P((K?.35:.46)*(1-.76*ne),.09,.75),Q=i.bondClass===`ionic-eutectic-salt`?.0082:P(c.reduce((e,t)=>e+t.x*t.c.viscLiquidPaS,0),3e-4,.05),$=P(c.reduce((e,t)=>e+t.x*t.c.surfaceTensionNM,0),.04,2.5),ae=Object.freeze({schema:T,engineeringId:i.id,key:i.formula,lookupKey:i.id.toLowerCase(),formula:i.formula,name:i.name,family:c.length===1?c[0].c.isElement?`element`:`compound`:`engineering-alloy`,bondClass:i.bondClass,isotopicEnrichment:i.isotopicEnrichment||null,crystalStructure:w.c.crystalStructure,molarMassKgMol:Number(l.toFixed(6)),rhoSolid:Number(d.toFixed(1)),rhoLiquid:Number(f.toFixed(1)),bulkModulusPa:v,shearModulusPa:y,youngsModulusPa:b,youngsGPa:Number((b*1e-9).toFixed(2)),poissonRatio:Number(x.toFixed(3)),pughRatio:Number(q.toFixed(3)),isDuctile:q>=1.75,isMetal:K,cohesiveEv:Number(Y.toFixed(3)),yieldMPa:Number(O.toFixed(1)),meltTempK:Number(N.toFixed(1)),boilTempK:Number(F.toFixed(1)),cpJKgK:Number(k.toFixed(1)),thermalCondWMK:Number(M.toFixed(2)),latentHeatFusionJKg:Number(I.toFixed(0)),viscLiquidPaS:Number(Q.toFixed(5)),surfaceTensionNM:Number($.toFixed(4)),debyeTempK:Number(L.toFixed(1)),tc0K:W.tc0K,bc2T:W.bc2T,electricalConductivitySPerM:A,electricalResistivityOhmM:U,staticDielectricConstant:c.reduce((e,t)=>e+t.x*t.c.staticDielectricConstant,0),magneticSusceptibilitySi:c.reduce((e,t)=>e+t.x*t.c.magneticSusceptibilitySi,0),relativePermeability:Math.max(1e-4,1+c.reduce((e,t)=>e+t.x*t.c.magneticSusceptibilitySi,0)),magneticPhase:w.c.magneticPhase,curieOrNeelTempK:w.c.curieOrNeelTempK,youngsEffNorm:Number(X.toFixed(4)),fractureStressNorm:Number(te.toFixed(4)),yieldStressNorm:Number(Z.toFixed(4)),druckerPragerMu:K?.14:.52,contactAngleCos:K?.38:i.bondClass===`graphite-semimetal`?-.45:.52,gruneisenGamma:Number(J.gamma0.toFixed(3)),hugoniotSlopeS:Number(J.s.toFixed(3)),bulkSoundSpeedMS:Number(J.c0.toFixed(1)),restitution:Number(re.toFixed(3)),frictionMu:Number(ie.toFixed(3)),albedoLinear:Object.freeze(G.albedoLinear),f0Rgb:Object.freeze(G.f0Rgb),nRgb:Object.freeze(G.nRgb),kRgb:Object.freeze(G.kRgb),metallic:Number(G.metallic.toFixed(3)),roughness:Number(G.roughness.toFixed(3)),ior:Number(G.ior.toFixed(3)),transmission:Number(G.transmission.toFixed(3)),pbrSource:G.pbrSource,constituents:Object.freeze(c.map(e=>Object.freeze({key:e.c.key,moleFrac:Number(e.x.toFixed(4)),massFrac:Number(e.w.toFixed(4))}))),derivationLaw:`vegard-vrh-fleischer-nordheim-wf-mcmillan-cie1931`,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,source:`ulg-gate1-2-homogenized-engineering-material`,scientificValidation:!1});return r||z.set(a,ae),ae}function W(e){let t=Array.isArray(e)?e:[],n=new Float32Array(Math.max(1,t.length)*8);for(let e=0;e<t.length;e+=1){let r=typeof t[e]==`object`&&t[e]?.albedoLinear?t[e]:U(t[e]),i=e*8;n[i+0]=Number(r.albedoLinear[0]),n[i+1]=Number(r.albedoLinear[1]),n[i+2]=Number(r.albedoLinear[2]),n[i+3]=Number(r.roughness),n[i+4]=Number(r.f0Rgb[0]),n[i+5]=Number(r.f0Rgb[1]),n[i+6]=Number(r.f0Rgb[2]),n[i+7]=Number(r.metallic)}return n}function G({shape:e=`cylinder`,materialId:t=`Fe97Ni3`,radiusM:n=.5,innerRadiusM:r=0,lengthM:i=1,widthM:a=.2,heightM:o=.2,fillFactor:s=1,count:c=1}={}){let l=U(t),u=l.rhoSolid,d=Math.max(1,Number(c)||1),f=P(Number(s)||1,.05,1),p=0,m=0,h=0;if(e===`cylinder`||e===`ring`){let e=Math.max(.001,Number(n)||.5),t=P(Number(r)||0,0,e*.99),a=Math.max(.001,Number(i)||1);p=Math.PI*(e*e-t*t)*a*f;let o=p*u;m=.5*o*(e*e+t*t),h=.25*o*(e*e+t*t)+1/12*o*a*a}else{let e=Math.max(.001,Number(i)||1),t=Math.max(.001,Number(a)||.2),n=Math.max(.001,Number(o)||.2);p=e*t*n*f;let r=p*u;m=1/12*r*(t*t+n*n),h=1/12*r*(e*e+n*n)}return Object.freeze({materialId:l.engineeringId,rhoSolidKgM3:u,volumeM3:p*d,massKg:p*u*d,iAxisKgM2:m*d,iTransKgM2:h*d})}function K(){let e=d(`H2O`,373.15,101325),t=_(`H2O`).molarMassKgMol,n=E/Math.max(1e-4,t);return Object.freeze({molarMassKgMol:t,rSteamJKgK:Number(n.toFixed(3)),tBoil1AtmK:e.tBoilK,tCritK:e.tCritK,tTripleK:e.tTripleK,pTriplePa:e.pTriplePa,latentHeatVap1AtmJPerKg:e.latentHeatVapJPerKg,cpLiquidJKgK:e.cpJPerKgK,source:e.source})}var q=`peercompute.ulg.universal-material-a3.v1`,J=Object.freeze({EMPTY:0,DIRECT_HETEROGENEOUS:1,FIT_NOW:2,LOOKUP:3,DIRECT_REFUSED:4}),Y=Object.freeze({LOOKUP:0,DIRECT:1,DIRECT_DEBT:2}),X=Object.freeze({exactEvaluations:0,lookups:1,fits:2,refusedFits:3,directRegions:4,debt:5,adoptions:6,invalidMembers:7,verifyViolations:8,verifyMaxRelErrBits:9,verifyChecked:10}),ee=Object.freeze([`Fe97Ni3`,`Fe70Cr19Ni11`,`Cu`,`Nb3Sn`,`NbTi`,`REBCO`,`W`,`Ni71Mo16Cr7Fe5`,`Zr97_5Nb2_5`,`C_graphite`,`UO2`,`B4C`,`FLiBe`,`H2O`,`C_coal`,`Nb`]);function te(e=ee){let t=Array.isArray(e)&&e.length>0?e:ee,i=[],a=new Float32Array(t.length*28),c=new Map;for(let e=0;e<t.length;e+=1){let a=String(t[e]),l=U(a);c.set(a,e),c.set(a.toLowerCase(),e),l.key&&c.set(l.key,e);let d=+!!l.isMetal,f=+(l.bondClass===`ionic-eutectic-salt`),m=+(l.bondClass===`molecular-covalent`||a===`H2O`),h=Math.max(10,Number(l.rhoSolid)||1e3),g=Math.max(10,Number(l.rhoLiquid)||h*.92),_=Math.max(.05,(Number(l.bulkModulusPa)||2e9)*1e-9),v=Math.max(0,(Number(l.shearModulusPa)||0)*1e-9),y=Math.max(0,Number(l.yieldMPa)||0),b=Math.max(14,Number(l.meltTempK)||273.15),x=Math.max(b+20,Number(l.boilTempK)||b*1.8),S=Math.max(80,Number(l.cpJKgK)||500),C=Math.max(.02,Number(l.thermalCondWMK)||1),w=Math.max(1,(Number(l.latentHeatFusionJKg)||1e5)*.001),T=Math.max(40,Number(l.debyeTempK)||300),E=Math.max(.2,Number(l.gruneisenGamma)||1.5),D=Math.max(1e-5,Number(l.viscLiquidPaS)||.001),O=Math.max(1e-12,Number(l.electricalConductivitySPerM)||1e-6),k=Math.max(0,Number(l.tc0K)||0),A=Math.max(0,Number(l.bc2T)||0),j=0;k>1&&A>.2&&(j=Math.min(25e3,Math.max(350,22*A*Math.sqrt(k)*(k>40?1.8:1))));let M=l.family===`element`,N=d>.5?M?95:5.5:1,P=Math.max(0,Number(l.curieOrNeelTempK)||0),F=l.magneticPhase===`ferromagnetic`&&P>50?Math.max(20,Math.min(1800,Number(l.relativePermeability)||450)):Math.max(.999,Number(l.relativePermeability)||1),I=Array.isArray(l.f0Rgb)?(l.f0Rgb[0]+l.f0Rgb[1]+l.f0Rgb[2])/3:.15,L=Math.max(.03,Math.min(.97,1-I)),R=Math.max(.002,Number(l.molarMassKgMol)||.056),z=d>.5?Math.max(11e3,Math.min(4e4,b*10.76)):l.bondClass===`graphite-semimetal`&&C<2?14400:Math.max(11500,Math.min(34e3,b*9.5)),B=Array.isArray(l.constituents)&&l.constituents.length>0?l.constituents:[{key:l.key||a,moleFrac:1}],V=h*602214076e15/R*1e-6,H=l.isotopicEnrichment&&typeof l.isotopicEnrichment==`object`?l.isotopicEnrichment:null,W=0,G=0,K=0;for(let e of B){let t=u(e.key)||26,i=Number(n[t-1])||r(t),a=Math.max(1,Math.round(i)),c=Math.max(0,a-t),l=V*Math.max(0,Number(e.moleFrac)||0),d=o(a)+1.15,f=1+20/a**2.3,m=Math.min(35,4*Math.PI*d*d*.01*f),h=Math.max(0,s(t,c)),g=Math.exp(-.95*h),_=p(t,a),v=Math.max(0,p(t,a+1)-_),y=.035*(a/10)**1.38*g*(t%2==1?1.75:1)*(1+Math.max(0,v-3.5)*.28),b=H?.[e.key]||null,x=Number.isFinite(Number(b?.lightIsotopeFrac))?Math.max(0,Number(b.lightIsotopeFrac)):Math.max(0,a-i);if(t>=3&&t<=5&&t%2==1&&x>.005){let e=Math.exp(-.35*Math.max(0,t-2));y+=650*x*e}let S=t*t/Math.max(1,a),C=S>35.1?18*Math.min(2.5,S-35.1):0;K+=l*m*1e-24,W+=l*(y+.35*C)*1e-24,G+=l*C*1e-24}W=Math.max(1e-4,Math.min(12,W)),G=Math.max(0,Math.min(4,G)),K=Math.max(.02,Math.min(4,K)),i.push(Object.freeze({index:e,id:a,formula:l.formula,name:l.name,rhoSolid:h,rhoLiquid:g,K_GPa:_,G_GPa:v,yieldMPa:y,meltTempK:b,boilTempK:x,cpJKgK:S,thermalCondWMK:C,latentHeatFusionKJKg:w,debyeTempK:T,gruneisenGamma:E,viscLiquidPaS:D,sigma300SPerM:O,rrr:N,tc0K:k,bc2T:A,jc0MAM2:j,curieTempK:P,muR0:F,emissivity0:L,actTempK:z,molarMassKgMol:R,isMetal:d>.5,isIonicMelt:f>.5,isMolecularFluid:m>.5,sigA:W,sigF:G,sigS:K}))}let l=a;for(let e=0;e<i.length;e+=1){let t=i[e],n=e*7*4;l[n+0]=t.rhoSolid,l[n+1]=t.rhoLiquid,l[n+2]=t.K_GPa,l[n+3]=t.G_GPa,l[n+4]=t.yieldMPa,l[n+5]=t.meltTempK,l[n+6]=t.boilTempK,l[n+7]=t.cpJKgK,l[n+8]=t.thermalCondWMK,l[n+9]=t.latentHeatFusionKJKg,l[n+10]=t.debyeTempK,l[n+11]=t.gruneisenGamma,l[n+12]=t.viscLiquidPaS,l[n+13]=t.sigma300SPerM,l[n+14]=t.rrr,l[n+15]=t.tc0K,l[n+16]=t.bc2T,l[n+17]=t.jc0MAM2,l[n+18]=t.curieTempK,l[n+19]=t.muR0,l[n+20]=t.emissivity0,l[n+21]=t.actTempK,l[n+22]=t.molarMassKgMol,l[n+23]=t.isMetal?1:t.isIonicMelt?2:t.isMolecularFluid?3:0,l[n+24]=t.sigA,l[n+25]=t.sigF,l[n+26]=t.sigS,l[n+27]=t.boilTempK*.088/Math.max(.002,t.molarMassKgMol)}return Object.freeze({schema:q,count:i.length,matVec4s:7,rows:Object.freeze(i),indexById:c,data:l})}var Z=`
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
    let rho_tot = rho_zero_b * (1.0 + select(0.0, 0.045 * pow(max(1.0e-6, kohler_x), 1.55), kohler_x > 1.0e-6));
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
        let t_rem = max(0.0, 1.0 - t_r * t_r);
        jc_ma_m2 = select(0.0, jc0 * pow(max(1.0e-6, t_rem), 1.5) * max(0.0, 1.0 - b_frac), t_rem > 1.0e-6);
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
      let c_rem = max(1.0e-6, 1.0 - t_k / t_curie);
      let m_sat = pow(c_rem, 0.36);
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
`;function ne({regionCapacity:e}){return`
${Z}

struct UniA3Params {
  region_count: u32,
  member_count: u32,
  mat_count: u32,
  held_out_per_axis: u32,
  // [margin, rel_tol, safety_factor, verify_slack]
  fit_cfg: vec4<f32>,
  // [tol_T_K, tol_log10P, tol_B_T, policy_f32 (0=async, 1=strict)]
  tols: vec4<f32>,
};

// Member input: 2 vec4<f32> per carrier/solid cell (32 bytes):
//   x_state = [T_K, log10_P_Pa, B_tesla, unused]
//   ids     = [bitcast<f32>(region_id), bitcast<f32>(mat_id), stress_ratio_01, unused]
struct UniA3Member {
  x_state: vec4<f32>,
  ids: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: UniA3Params;
@group(0) @binding(1) var<storage, read> members: array<UniA3Member>;
@group(0) @binding(2) var<storage, read> mat_lut: array<UniversalMatRow>;
@group(0) @binding(3) var<storage, read_write> control: array<atomic<u32>>;
@group(0) @binding(4) var<storage, read_write> region_state: array<u32>;
@group(0) @binding(5) var<storage, read_write> coeff_table: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> out_props: array<vec4<f32>>;
@group(0) @binding(7) var<storage, read_write> out_meta: array<vec4<f32>>;

const PI: f32 = 3.14159265358979;
const N0: u32 = 4u;
const N1: u32 = 3u;
const N2: u32 = 3u;
const TERMS: u32 = 36u;
const REC_V4: u32 = 146u;
const ENV_W: u32 = 12u;
const ST_W: u32 = 8u;
const ENV_BASE: u32 = 16u;
const DEBT_BASE: u32 = 16u + ${e}u * ENV_W;

fn a3_key(v: f32) -> u32 {
  let b = bitcast<u32>(v);
  return select(b ^ 0x80000000u, ~b, (b & 0x80000000u) != 0u);
}

fn a3_unkey(k: u32) -> f32 {
  return bitcast<f32>(select(~k, k ^ 0x80000000u, (k & 0x80000000u) != 0u));
}

fn a3_finite(v: f32) -> bool {
  return abs(v) <= 3.4028234e38;
}

fn a3_cheb4(t: f32) -> vec4<f32> {
  let t2 = 2.0 * t * t - 1.0;
  let t3 = 2.0 * t * t2 - t;
  return vec4<f32>(1.0, t, t2, t3);
}

fn a3_cheb3(t: f32) -> vec3<f32> {
  return vec3<f32>(1.0, t, 2.0 * t * t - 1.0);
}

fn a3_expand_axis(lo: f32, hi: f32, tol: f32) -> vec2<f32> {
  let span = max(hi - lo, min(tol * 0.05, max(abs(hi) * 0.02, 1.0e-3)));
  let pad = span * params.fit_cfg.x;
  return vec2<f32>(lo - pad, hi + pad);
}

fn a3_member_regime(m: UniA3Member) -> u32 {
  let mat_id = min(params.mat_count - 1u, bitcast<u32>(m.ids.y));
  let base_reg = ulg_material_regime_tag(mat_lut[mat_id], mat_id, m.x_state.xyz);
  // Yield-onset guard: stress_ratio >= 0.85 drops region out of homogeneous elastic lookup!
  let yld_flag = select(0u, 1u, m.ids.z >= 0.85);
  return base_reg | (yld_flag << 16u);
}

@compute @workgroup_size(64)
fn clear_a3_regions(@builtin(global_invocation_id) gid: vec3<u32>) {
  let r = gid.x;
  if (r >= params.region_count) { return; }
  let eb = ENV_BASE + r * ENV_W;
  for (var a = 0u; a < 3u; a = a + 1u) {
    atomicStore(&control[eb + a], 0xffffffffu);
    atomicStore(&control[eb + 3u + a], 0u);
  }
  atomicStore(&control[eb + 6u], 0u);          // member count
  atomicStore(&control[eb + 7u], 0xffffffffu); // regime min
  atomicStore(&control[eb + 8u], 0u);          // regime max
  atomicStore(&control[eb + 9u], 0u);          // non-finite flag
  atomicStore(&control[DEBT_BASE + r], 0u);
}

@compute @workgroup_size(64)
fn accumulate_a3_envelopes(@builtin(global_invocation_id) gid: vec3<u32>) {
  let m_idx = gid.x;
  if (m_idx >= params.member_count) { return; }
  let m = members[m_idx];
  let r = bitcast<u32>(m.ids.x);
  if (r >= params.region_count) {
    atomicAdd(&control[${X.invalidMembers}u], 1u);
    return;
  }
  let eb = ENV_BASE + r * ENV_W;
  let xs = m.x_state.xyz;
  for (var a = 0u; a < 3u; a = a + 1u) {
    let v = xs[a];
    if (!a3_finite(v)) { atomicOr(&control[eb + 9u], 1u); }
    atomicMin(&control[eb + a], a3_key(v));
    atomicMax(&control[eb + 3u + a], a3_key(v));
  }
  let reg = a3_member_regime(m);
  atomicMin(&control[eb + 7u], reg);
  atomicMax(&control[eb + 8u], reg);
  atomicAdd(&control[eb + 6u], 1u);
}

@compute @workgroup_size(64)
fn plan_a3_regions(@builtin(global_invocation_id) gid: vec3<u32>) {
  let r = gid.x;
  if (r >= params.region_count) { return; }
  let eb = ENV_BASE + r * ENV_W;
  let sb = r * ST_W;
  region_state[sb + 4u] = 0u;

  let cnt = atomicLoad(&control[eb + 6u]);
  if (cnt == 0u) {
    region_state[sb + 2u] = ${J.EMPTY}u;
    return;
  }

  let reg_min = atomicLoad(&control[eb + 7u]);
  let reg_max = atomicLoad(&control[eb + 8u]);
  let nan_flag = atomicLoad(&control[eb + 9u]);
  // Transition bands (phase 1/3, sc 1, mag 1, or yield_flag == 1) NEVER fit across transition!
  let ph_bits = (reg_min >> 8u) & 0x7u;
  let sc_bits = (reg_min >> 11u) & 0x3u;
  let mg_bits = (reg_min >> 13u) & 0x3u;
  let yl_bits = (reg_min >> 16u) & 0x1u;
  let in_transition = (ph_bits == 1u) || (ph_bits == 3u) || (sc_bits == 1u) || (mg_bits == 1u) || (yl_bits == 1u);

  let lo = vec3<f32>(
    a3_unkey(atomicLoad(&control[eb + 0u])),
    a3_unkey(atomicLoad(&control[eb + 1u])),
    a3_unkey(atomicLoad(&control[eb + 2u]))
  );
  let hi = vec3<f32>(
    a3_unkey(atomicLoad(&control[eb + 3u])),
    a3_unkey(atomicLoad(&control[eb + 4u])),
    a3_unkey(atomicLoad(&control[eb + 5u]))
  );

  var homogeneous = (nan_flag == 0u) && (reg_min == reg_max) && !in_transition;
  if ((hi.x - lo.x) > params.tols.x || (hi.y - lo.y) > params.tols.y || (hi.z - lo.z) > params.tols.z) {
    homogeneous = false;
  }

  if (!homogeneous) {
    region_state[sb + 2u] = ${J.DIRECT_HETEROGENEOUS}u;
    atomicAdd(&control[${X.directRegions}u], 1u);
    return;
  }

  // Reuse accepted fit if same regime AND envelope fits strictly inside existing Chebyshev box!
  let rec_base = r * REC_V4;
  if (region_state[sb + 0u] == 1u && region_state[sb + 3u] == reg_min) {
    let box_lo = coeff_table[rec_base + 0u].xyz;
    let box_hi = coeff_table[rec_base + 1u].xyz;
    let inside = (lo.x >= box_lo.x && hi.x <= box_hi.x)
      && (lo.y >= box_lo.y && hi.y <= box_hi.y)
      && (lo.z >= box_lo.z && hi.z <= box_hi.z);
    if (inside) {
      region_state[sb + 2u] = ${J.LOOKUP}u;
      return;
    }
    // Envelope drifted outside box -> union-expand if union fits within homogeneity tol, else re-center tightly on new window!
    let u_lo = min(lo, box_lo);
    let u_hi = max(hi, box_hi);
    let use_union = (u_hi.x - u_lo.x <= params.tols.x)
      && (u_hi.y - u_lo.y <= params.tols.y)
      && (u_hi.z - u_lo.z <= params.tols.z);
    let fit_lo = select(lo, u_lo, use_union);
    let fit_hi = select(hi, u_hi, use_union);
    let ex0 = a3_expand_axis(fit_lo.x, fit_hi.x, params.tols.x);
    let ex1 = a3_expand_axis(fit_lo.y, fit_hi.y, params.tols.y);
    let ex2 = a3_expand_axis(fit_lo.z, fit_hi.z, params.tols.z);
    coeff_table[rec_base + 0u] = vec4<f32>(max(1.5, ex0.x), max(1.0, ex1.x), max(0.0, ex2.x), bitcast<f32>(reg_min));
    coeff_table[rec_base + 1u] = vec4<f32>(ex0.y, ex1.y, ex2.y, 0.0);
    region_state[sb + 2u] = ${J.FIT_NOW}u;
    return;
  }

  let ex0 = a3_expand_axis(lo.x, hi.x, params.tols.x);
  let ex1 = a3_expand_axis(lo.y, hi.y, params.tols.y);
  let ex2 = a3_expand_axis(lo.z, hi.z, params.tols.z);
  coeff_table[rec_base + 0u] = vec4<f32>(max(1.5, ex0.x), max(1.0, ex1.x), max(0.0, ex2.x), bitcast<f32>(reg_min));
  coeff_table[rec_base + 1u] = vec4<f32>(ex0.y, ex1.y, ex2.y, 0.0);
  region_state[sb + 2u] = ${J.FIT_NOW}u;
}

var<workgroup> wg_a: array<vec4<f32>, 36>;
var<workgroup> wg_b: array<vec4<f32>, 36>;
var<workgroup> wg_go: u32;
var<workgroup> wg_flags: atomic<u32>;
var<workgroup> wg_max_rel: atomic<u32>;

fn a3_node_pos(ts: vec3<f32>, lo: vec3<f32>, hi: vec3<f32>) -> vec3<f32> {
  return lo + (ts + vec3<f32>(1.0)) * (hi - lo) * 0.5;
}

fn a3_eval_wg_vec4(ts: vec3<f32>) -> vec4<f32> {
  let c0 = a3_cheb4(ts.x);
  let c1 = a3_cheb3(ts.y);
  let c2 = a3_cheb3(ts.z);
  var sum = vec4<f32>(0.0);
  for (var i = 0u; i < N0; i = i + 1u) {
    let wi = c0[i];
    for (var j = 0u; j < N1; j = j + 1u) {
      let wij = wi * c1[j];
      let base_ij = (i * N1 + j) * N2;
      for (var k = 0u; k < N2; k = k + 1u) {
        sum = sum + wg_a[base_ij + k] * (wij * c2[k]);
      }
    }
  }
  return sum;
}

fn a3_eval_table_vec4(coeff_base: u32, ts: vec3<f32>) -> vec4<f32> {
  let c0 = a3_cheb4(ts.x);
  let c1 = a3_cheb3(ts.y);
  let c2 = a3_cheb3(ts.z);
  var sum = vec4<f32>(0.0);
  for (var i = 0u; i < N0; i = i + 1u) {
    let wi = c0[i];
    for (var j = 0u; j < N1; j = j + 1u) {
      let wij = wi * c1[j];
      let base_ij = coeff_base + (i * N1 + j) * N2;
      for (var k = 0u; k < N2; k = k + 1u) {
        sum = sum + coeff_table[base_ij + k] * (wij * c2[k]);
      }
    }
  }
  return sum;
}

fn a3_pick_channel(pack: UniversalPropPack, ch: u32) -> vec4<f32> {
  if (ch == 0u) { return pack.mech; }
  if (ch == 1u) { return pack.thermo; }
  if (ch == 2u) { return pack.em; }
  return pack.react;
}

// One @workgroup_size(64) workgroup per homogeneous region!
// Fits ALL 4 vec4 property channels (16 material properties!) simultaneously via 3D tensor DCT
// and validates every single channel on held-out interior & face points before accepting!
@compute @workgroup_size(64)
fn fit_a3_regions_multi(
  @builtin(workgroup_id) wid: vec3<u32>,
  @builtin(local_invocation_id) lid_v: vec3<u32>
) {
  let r = wid.x;
  let lid = lid_v.x;
  if (r >= params.region_count) { return; }
  let sb = r * ST_W;
  if (lid == 0u) {
    wg_go = select(0u, 1u, region_state[sb + 2u] == ${J.FIT_NOW}u);
    atomicStore(&wg_flags, 0u);
    atomicStore(&wg_max_rel, 0u);
  }
  if (workgroupUniformLoad(&wg_go) == 0u) { return; }

  let rec_base = r * REC_V4;
  let box_lo4 = coeff_table[rec_base + 0u];
  let box_hi4 = coeff_table[rec_base + 1u];
  let lo = box_lo4.xyz;
  let hi = box_hi4.xyz;
  let regime = bitcast<u32>(box_lo4.w);
  let mat_id = min(params.mat_count - 1u, regime & 0xffu);
  let mat = mat_lut[mat_id];

  // Sample all 36 tensor Chebyshev nodes ONCE -> evaluate all 16 properties in one direct call!
  var my_pack: UniversalPropPack;
  if (lid < TERMS) {
    let i0 = lid / (N1 * N2);
    let i1 = (lid / N2) % N1;
    let i2 = lid % N2;
    let ts = vec3<f32>(
      cos(PI * (f32(i0) + 0.5) / f32(N0)),
      cos(PI * (f32(i1) + 0.5) / f32(N1)),
      cos(PI * (f32(i2) + 0.5) / f32(N2))
    );
    let xp = a3_node_pos(ts, lo, hi);
    let node_reg = ulg_material_regime_tag(mat, mat_id, xp);
    if (node_reg != (regime & 0xffffu)) {
      atomicOr(&wg_flags, 1u); // Expanded box crossed a phase/quench/Curie/reaction boundary -> refuse!
    }
    my_pack = eval_ulg_material_all_props_direct(mat, xp);
    atomicAdd(&control[${X.exactEvaluations}u], 1u);
  }
  workgroupBarrier();

  // Held-out validation lattice (2^3 = 8 interior + 6 face centers = 14 held-out checks per channel!)
  let ho_n = 14u;
  var ho_ts = vec3<f32>(0.0);
  var ho_pack: UniversalPropPack;
  if (lid < ho_n) {
    if (lid < 8u) {
      let b0 = f32(lid & 1u);
      let b1 = f32((lid >> 1u) & 1u);
      let b2 = f32((lid >> 2u) & 1u);
      ho_ts = vec3<f32>(mix(-0.55, 0.55, b0), mix(-0.55, 0.55, b1), mix(-0.55, 0.55, b2));
    } else {
      let f_i = lid - 8u;
      let sgn = select(-1.0, 1.0, (f_i & 1u) == 1u);
      let ax = f_i >> 1u;
      if (ax == 0u) { ho_ts = vec3<f32>(sgn, 0.0, 0.0); }
      else if (ax == 1u) { ho_ts = vec3<f32>(0.0, sgn, 0.0); }
      else { ho_ts = vec3<f32>(0.0, 0.0, sgn); }
    }
    let xh = a3_node_pos(ho_ts, lo, hi);
    let ho_reg = ulg_material_regime_tag(mat, mat_id, xh);
    if (ho_reg != (regime & 0xffffu)) {
      atomicOr(&wg_flags, 1u);
    }
    ho_pack = eval_ulg_material_all_props_direct(mat, xh);
    atomicAdd(&control[${X.exactEvaluations}u], 1u);
  }
  workgroupBarrier();

  // Transform & validate each of the 4 vec4 channels (all 16 material properties!)
  for (var ch = 0u; ch < 4u; ch = ch + 1u) {
    if (lid < TERMS) {
      wg_a[lid] = a3_pick_channel(my_pack, ch);
    }
    workgroupBarrier();

    // Axis 0 (N0 = 4, stride = N1*N2 = 9)
    if (lid < TERMS) {
      let s_idx = lid % 9u;
      let j = (lid / 9u) % N0;
      var sum = vec4<f32>(0.0);
      for (var k = 0u; k < N0; k = k + 1u) {
        sum = sum + wg_a[k * 9u + s_idx] * cos(PI * f32(j) * (f32(k) + 0.5) / f32(N0));
      }
      wg_b[lid] = sum * (select(2.0, 1.0, j == 0u) / f32(N0));
    }
    workgroupBarrier();

    // Axis 1 (N1 = 3, stride = N2 = 3)
    if (lid < TERMS) {
      let s_idx = lid % 3u;
      let j = (lid / 3u) % N1;
      let o = lid / 9u;
      var sum = vec4<f32>(0.0);
      for (var k = 0u; k < N1; k = k + 1u) {
        sum = sum + wg_b[(o * N1 + k) * 3u + s_idx] * cos(PI * f32(j) * (f32(k) + 0.5) / f32(N1));
      }
      wg_a[lid] = sum * (select(2.0, 1.0, j == 0u) / f32(N1));
    }
    workgroupBarrier();

    // Axis 2 (N2 = 3, stride = 1)
    if (lid < TERMS) {
      let j = lid % N2;
      let o = lid / N2;
      var sum = vec4<f32>(0.0);
      for (var k = 0u; k < N2; k = k + 1u) {
        sum = sum + wg_a[o * N2 + k] * cos(PI * f32(j) * (f32(k) + 0.5) / f32(N2));
      }
      wg_b[lid] = sum * (select(2.0, 1.0, j == 0u) / f32(N2));
    }
    workgroupBarrier();

    if (lid < TERMS) {
      wg_a[lid] = wg_b[lid];
      coeff_table[rec_base + 2u + ch * TERMS + lid] = wg_b[lid];
    }
    workgroupBarrier();

    // Held-out validation across all 4 scalar lanes of this channel!
    if (lid < ho_n) {
      let pred = a3_eval_wg_vec4(ho_ts);
      let truth = a3_pick_channel(ho_pack, ch);
      let diff = abs(pred - truth);
      let denom = max(abs(truth), vec4<f32>(1.0e-3));
      let rel4 = diff / denom;
      let rel_m = max(max(rel4.x, rel4.y), max(rel4.z, rel4.w));
      if (!a3_finite(rel_m)) {
        atomicOr(&wg_flags, 2u);
      } else {
        atomicMax(&wg_max_rel, bitcast<u32>(rel_m));
      }
    }
    workgroupBarrier();
  }

  if (lid == 0u) {
    let flags = atomicLoad(&wg_flags);
    let max_rel = bitcast<f32>(atomicLoad(&wg_max_rel));
    let bound = max_rel * params.fit_cfg.z;
    if (flags == 0u && max_rel <= params.fit_cfg.y) {
      coeff_table[rec_base + 1u].w = bound;
      region_state[sb + 0u] = 1u;
      region_state[sb + 2u] = ${J.LOOKUP}u;
      region_state[sb + 3u] = regime;
      region_state[sb + 5u] = region_state[sb + 5u] + 1u;
      atomicAdd(&control[${X.fits}u], 1u);
    } else {
      region_state[sb + 0u] = 0u;
      region_state[sb + 2u] = ${J.DIRECT_REFUSED}u;
      atomicAdd(&control[${X.refusedFits}u], 1u);
    }
  }
}

@compute @workgroup_size(64)
fn evaluate_a3_members(@builtin(global_invocation_id) gid: vec3<u32>) {
  let m_idx = gid.x;
  if (m_idx >= params.member_count) { return; }
  let m = members[m_idx];
  let r = bitcast<u32>(m.ids.x);
  let ob = m_idx * 4u;
  if (r >= params.region_count) {
    // Fail-closed sentinel for unmapped or inactive members: zero properties & source code 3.0 (>= 2.5)!
    out_props[ob + 0u] = vec4<f32>(0.0);
    out_props[ob + 1u] = vec4<f32>(0.0);
    out_props[ob + 2u] = vec4<f32>(0.0);
    out_props[ob + 3u] = vec4<f32>(0.0);
    out_meta[m_idx] = vec4<f32>(3.0, f32(r), 0.0, 0.0);
    return;
  }
  let mat_id = min(params.mat_count - 1u, bitcast<u32>(m.ids.y));
  let mat = mat_lut[mat_id];
  let reg = a3_member_regime(m);

  var use_lookup = false;
  var is_debt = false;
  var ts = vec3<f32>(0.0);
  var rec_base = 0u;
  var err_bound = 0.0;

  if (r < params.region_count) {
    let sb = r * ST_W;
    let act = region_state[sb + 2u];
    if (act == ${J.LOOKUP}u && region_state[sb + 0u] == 1u) {
      rec_base = r * REC_V4;
      let box_lo = coeff_table[rec_base + 0u].xyz;
      let box_hi = coeff_table[rec_base + 1u].xyz;
      let xs = m.x_state.xyz;
      let in_box = (xs.x >= box_lo.x && xs.x <= box_hi.x)
        && (xs.y >= box_lo.y && xs.y <= box_hi.y)
        && (xs.z >= box_lo.z && xs.z <= box_hi.z);
      if (in_box && reg == region_state[sb + 3u]) {
        use_lookup = true;
        err_bound = coeff_table[rec_base + 1u].w;
        let span = max(box_hi - box_lo, vec3<f32>(1.0e-6));
        ts = clamp(((xs - box_lo) / span) * 2.0 - vec3<f32>(1.0), vec3<f32>(-1.0), vec3<f32>(1.0));
      } else {
        // Member stepped outside accepted Chebyshev envelope -> NEVER extrapolate! Evaluate directly & record debt!
        is_debt = true;
        atomicAdd(&control[DEBT_BASE + r], 1u);
        atomicAdd(&control[${X.debt}u], 1u);
      }
    }
  }

  if (use_lookup) {
    out_props[ob + 0u] = a3_eval_table_vec4(rec_base + 2u + 0u * TERMS, ts);
    out_props[ob + 1u] = a3_eval_table_vec4(rec_base + 2u + 1u * TERMS, ts);
    out_props[ob + 2u] = a3_eval_table_vec4(rec_base + 2u + 2u * TERMS, ts);
    out_props[ob + 3u] = a3_eval_table_vec4(rec_base + 2u + 3u * TERMS, ts);
    out_meta[m_idx] = vec4<f32>(f32(${Y.LOOKUP}u), f32(r), f32(reg), err_bound);
    atomicAdd(&control[${X.lookups}u], 1u);
  } else {
    let pack = eval_ulg_material_all_props_direct(mat, m.x_state.xyz);
    out_props[ob + 0u] = pack.mech;
    out_props[ob + 1u] = pack.thermo;
    out_props[ob + 2u] = pack.em;
    out_props[ob + 3u] = pack.react;
    let src_code = select(${Y.DIRECT}u, ${Y.DIRECT_DEBT}u, is_debt);
    out_meta[m_idx] = vec4<f32>(f32(src_code), f32(r), f32(reg), 0.0);
    atomicAdd(&control[${X.exactEvaluations}u], 1u);
  }
}

@compute @workgroup_size(64)
fn verify_a3_members(@builtin(global_invocation_id) gid: vec3<u32>) {
  let m_idx = gid.x;
  if (m_idx >= params.member_count) { return; }
  let m_meta = out_meta[m_idx];
  if (m_meta.x > 0.5) { return; } // Only verify A3 LOOKUP hits against exact direct Gate 1-2 evaluation!

  let m = members[m_idx];
  let mat_id = min(params.mat_count - 1u, bitcast<u32>(m.ids.y));
  let truth = eval_ulg_material_all_props_direct(mat_lut[mat_id], m.x_state.xyz);
  let ob = m_idx * 4u;

  var max_rel = 0.0;
  for (var ch = 0u; ch < 4u; ch = ch + 1u) {
    let pred = out_props[ob + ch];
    let exact = a3_pick_channel(truth, ch);
    let rel4 = abs(pred - exact) / max(abs(exact), vec4<f32>(1.0e-3));
    max_rel = max(max_rel, max(max(rel4.x, rel4.y), max(rel4.z, rel4.w)));
  }

  atomicAdd(&control[${X.verifyChecked}u], 1u);
  atomicMax(&control[${X.verifyMaxRelErrBits}u], bitcast<u32>(max_rel));
  let allowed = max(params.fit_cfg.y, m_meta.w) * max(1.0, params.fit_cfg.w);
  if (max_rel > allowed) {
    atomicAdd(&control[${X.verifyViolations}u], 1u);
  }
}
`}var re=`
struct PackParams {
  // xyz = domain_min, w = particle_count_f32
  pmin: vec4<f32>,
  // xyz = inv_span, w = region_dim_f32 (e.g. 4.0 -> 4x4x4 = 64 G4 spatial regions)
  pinv: vec4<f32>,
  // x = ambient_log10_p_pa, y = ambient_b_t, z = max_regions_f32, w = max_mats_f32
  penv: vec4<f32>,
};

struct WorldPart {
  pos_r: vec4<f32>,
  vel_b: vec4<f32>,
  thermo: vec4<f32>,
};

struct LocalPart {
  lpos_m: vec4<f32>,
  pmeta: vec4<f32>, // z = mat_idx
};

struct UniA3Member {
  x_state: vec4<f32>,
  ids: vec4<f32>,
};

@group(0) @binding(0) var<uniform> pu: PackParams;
@group(0) @binding(1) var<storage, read> wparts: array<WorldPart>;
@group(0) @binding(2) var<storage, read> lparts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> mat_map: array<u32>;
@group(0) @binding(4) var<storage, read_write> members_out: array<UniA3Member>;

@compute @workgroup_size(64)
fn pack_a3_from_dynamics(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let n = u32(pu.pmin.w);
  if (i >= n) { return; }
  let wp = wparts[i];
  let lp = lparts[i];
  let rdim = max(1.0, pu.pinv.w);
  let uvw = clamp((wp.pos_r.xyz - pu.pmin.xyz) * pu.pinv.xyz, vec3<f32>(0.0), vec3<f32>(0.999));
  let gx = u32(uvw.x * rdim);
  let gy = u32(uvw.y * rdim);
  let gz = u32(uvw.z * rdim);
  let rd = u32(rdim);
  let reg_id = min(u32(pu.penv.z) - 1u, (gz * rd + gy) * rd + gx);
  let dyn_mat = u32(max(0.0, round(lp.pmeta.z)));
  let mapped = min(u32(pu.penv.w) - 1u, mat_map[min(63u, dyn_mat)]);
  let temp_k = clamp(wp.thermo.x, 1.5, 25000.0);
  let damage = clamp(wp.thermo.z, 0.0, 1.0);
  var out: UniA3Member;
  out.x_state = vec4<f32>(temp_k, pu.penv.x, pu.penv.y, 0.0);
  out.ids = vec4<f32>(bitcast<f32>(reg_id), bitcast<f32>(mapped), damage, 0.0);
  members_out[i] = out;
}
`;function ie(t,{materialIds:n=ee,regionCapacity:r=64,memberCapacity:i=16384,margin:a=.22,relativeTolerance:o=5e-4,safetyFactor:s=2,verifySlack:c=1.25,tolerances:l=[80,.85,2.5],label:u=`ulg-universal-material-a3`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createUniversalMaterialA3SamplerWebGpu requires a live WebGPU GPUDevice`);let d=te(n),f=Math.max(1,Math.trunc(r)),p=Math.max(64,Math.trunc(i)),m=new e({name:u,maxKeys:4}),h=m.reserve({key:`universal-a3-epoch`,consumerId:`epoch:0`});if(!h.ok)throw Error(`G5 reservation rejected: ${h.reason}`);m.commit(h.token,{admissionId:`universal-a3-init:0`});let g={MAP_READ:globalThis.GPUBufferUsage?.MAP_READ??1,COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128},_=globalThis.GPUMapMode?.READ??1,v=t.createBuffer({label:`${u}-u`,size:48,usage:g.UNIFORM|g.COPY_DST}),y=t.createBuffer({label:`${u}-members`,size:p*32,usage:g.STORAGE|g.COPY_DST}),C=t.createBuffer({label:`${u}-mat-lut`,size:d.data.byteLength,usage:g.STORAGE|g.COPY_DST});t.queue.writeBuffer(C,0,d.data);let w=16+f*12+f,T=t.createBuffer({label:`${u}-control`,size:w*4,usage:g.STORAGE|g.COPY_SRC|g.COPY_DST}),E=t.createBuffer({label:`${u}-region-state`,size:f*8*4,usage:g.STORAGE|g.COPY_SRC|g.COPY_DST}),D=t.createBuffer({label:`${u}-coeff-table`,size:f*146*16,usage:g.STORAGE|g.COPY_DST}),O=t.createBuffer({label:`${u}-out-props`,size:p*4*16,usage:g.STORAGE|g.COPY_SRC}),k=t.createBuffer({label:`${u}-out-meta`,size:p*16,usage:g.STORAGE|g.COPY_SRC}),A=t.createBuffer({label:`${u}-counter-stage`,size:64,usage:g.MAP_READ|g.COPY_DST}),j=t.createBuffer({label:`${u}-region-stage`,size:f*8*4,usage:g.MAP_READ|g.COPY_DST}),M=ne({regionCapacity:f}),N=[S(0,`uniform`),S(1,`read-only-storage`),S(2,`read-only-storage`),S(3,`storage`),S(4,`storage`),S(5,`storage`),S(6,`storage`),S(7,`storage`)],P=e=>b(t,{cacheKey:`ulg.universal-material-a3.v2:${f}:${e}`,label:`${u}-${e}`,code:M,entryPoint:e,bindings:N}),F=P(`clear_a3_regions`),I=P(`accumulate_a3_envelopes`),L=P(`plan_a3_regions`),R=P(`fit_a3_regions_multi`),z=P(`evaluate_a3_members`),B=P(`verify_a3_members`),V=t.createBuffer({label:`${u}-pack-u`,size:48,usage:g.UNIFORM|g.COPY_DST}),H=t.createBuffer({label:`${u}-mat-map`,size:256,usage:g.STORAGE|g.COPY_DST}),U=new Uint32Array(64);for(let e=0;e<64;e+=1)U[e]=Math.min(d.count-1,e);t.queue.writeBuffer(H,0,U);let W=b(t,{cacheKey:`ulg.universal-material-a3.pack-dynamics.v1`,label:`${u}-pack-dynamics`,code:re,entryPoint:`pack_a3_from_dynamics`,bindings:[S(0,`uniform`),S(1,`read-only-storage`),S(2,`read-only-storage`),S(3,`read-only-storage`),S(4,`storage`)]}),G=new WeakMap,K=new Float32Array(12);function J(e){let n=new Uint32Array(64);for(let t=0;t<Math.min(64,e.length);t+=1)n[t]=Math.max(0,Math.min(d.count-1,Math.trunc(e[t]??0)));t.queue.writeBuffer(H,0,n)}function Y(e,{worldPartsBuf:n,localPartsBuf:r,particleCount:i,domainMin:a=[-5,-5,-5],domainMax:o=[5,5,5],ambientLog10P:s=5.0057,ambientBT:c=0,regionDim:l=4,pass:m=null}){if(ue||!n||!r)return;let h=Math.min(p,Math.max(1,Math.trunc(i))),g=Math.max(1,Math.min(4,Math.trunc(l)));K[0]=a[0],K[1]=a[1],K[2]=a[2],K[3]=h,K[4]=1/Math.max(.001,o[0]-a[0]),K[5]=1/Math.max(.001,o[1]-a[1]),K[6]=1/Math.max(.001,o[2]-a[2]),K[7]=g,K[8]=s,K[9]=c,K[10]=f,K[11]=d.count,t.queue.writeBuffer(V,0,K);let _=G.get(n);_||(_=x(t,{layout:W.bindGroupLayout,label:`${u}-pack-bg`,entries:[{binding:0,resource:{buffer:V}},{binding:1,resource:{buffer:n}},{binding:2,resource:{buffer:r}},{binding:3,resource:{buffer:H}},{binding:4,resource:{buffer:y}}]}),G.set(n,_));let v=!m,b=m||e.beginComputePass({label:`${u}-pack-pass`});b.setPipeline(W.pipeline),b.setBindGroup(0,_),b.dispatchWorkgroups(Math.ceil(h/64)),v&&b.end()}let Z=new WeakMap,ie=e=>{let n=Z.get(e);return n||(n=x(t,{layout:F.bindGroupLayout,label:`${u}-bg`,entries:[{binding:0,resource:{buffer:v}},{binding:1,resource:{buffer:e}},{binding:2,resource:{buffer:C}},{binding:3,resource:{buffer:T}},{binding:4,resource:{buffer:E}},{binding:5,resource:{buffer:D}},{binding:6,resource:{buffer:O}},{binding:7,resource:{buffer:k}}]}),Z.set(e,n)),n},Q=new Uint32Array(12),$=new Float32Array(Q.buffer),ae=new Uint32Array(16),oe=new Uint32Array(f*8),se=0,ce=1,le=0,ue=!1;function de(e,n){let r=Math.min(f,Math.max(1,Math.trunc(e))),i=Math.min(p,Math.max(1,Math.trunc(n)));return Q[0]=r,Q[1]=i,Q[2]=d.count,Q[3]=2,$[4]=a,$[5]=o,$[6]=s,$[7]=c,$[8]=l[0],$[9]=l[1],$[10]=l[2],$[11]=0,t.queue.writeBuffer(v,0,Q),{rc:r,mc:i}}function fe(){t.queue.writeBuffer(T,0,ae)}function pe(){t.queue.writeBuffer(T,0,ae),t.queue.writeBuffer(E,0,oe)}function me(e){let n=Math.min(p,e.length),r=new Float32Array(n*8),i=new Uint32Array(r.buffer);for(let t=0;t<n;t+=1){let n=e[t],a=t*8;r[a+0]=Number(n.T??300),r[a+1]=Number(n.log10P??5.0057),r[a+2]=Number(n.B??0),r[a+3]=0;let o=typeof n.matId==`string`?d.indexById.get(n.matId)??d.indexById.get(n.matId.toLowerCase())??0:Math.max(0,Math.min(d.count-1,Math.trunc(n.matId??0)));i[a+4]=Math.max(0,Math.trunc(n.regionId??0))>>>0,i[a+5]=o>>>0,r[a+6]=Number(n.stressRatio??0),r[a+7]=0}return t.queue.writeBuffer(y,0,r),n}function he(e,{membersBuffer:t=y,regionCount:n=f,memberCount:r=p,verify:i=!1,pass:a=null}={}){if(ue)return!1;let o=se+1,s=m.fence(`universal-a3-epoch`);if(s.state===`reserved`)return le+=1,!1;s.state===`consumed`&&m.retire(`universal-a3-epoch`);let c=m.reserve({key:`universal-a3-epoch`,consumerId:`epoch:${o}`});if(!c.ok)return le+=1,!1;try{let{rc:s,mc:l}=de(n,r),d=ie(t),f=!a,p=a||e.beginComputePass({label:`${u}-pass`}),h=Math.ceil(s/64),g=Math.ceil(l/64);return p.setPipeline(F.pipeline),p.setBindGroup(0,d),p.dispatchWorkgroups(h),p.setPipeline(I.pipeline),p.setBindGroup(0,d),p.dispatchWorkgroups(g),p.setPipeline(L.pipeline),p.setBindGroup(0,d),p.dispatchWorkgroups(h),p.setPipeline(R.pipeline),p.setBindGroup(0,d),p.dispatchWorkgroups(s),p.setPipeline(z.pipeline),p.setBindGroup(0,d),p.dispatchWorkgroups(g),i&&(p.setPipeline(B.pipeline),p.setBindGroup(0,d),p.dispatchWorkgroups(g)),f&&p.end(),m.commit(c.token,{admissionId:`universal-a3:${o}`})?.ok?(ce+=1,se=o,!0):(le+=1,!1)}catch(e){try{m.cancel(c.token)}catch{}throw e}}async function ge(e=f){let n=Math.min(f,Math.max(1,Math.trunc(e))),r=t.createCommandEncoder({label:`${u}-read-stats`});r.copyBufferToBuffer(T,0,A,0,64),r.copyBufferToBuffer(E,0,j,0,n*8*4),t.queue.submit([r.finish()]),await Promise.all([A.mapAsync(_),j.mapAsync(_)]);let i=new Uint32Array(A.getMappedRange()).slice(),a=new Uint32Array(j.getMappedRange()).slice();A.unmap(),j.unmap();let o=new Float32Array(new Uint32Array([i[X.verifyMaxRelErrBits]]).buffer),s=[];for(let e=0;e<n;e+=1){let t=e*8;s.push({regionId:e,accepted:a[t+0]===1,action:a[t+2],regime:a[t+3],fitsCount:a[t+5]})}return{epochOrdinal:se,reservationCommits:ce,reservationConflicts:le,exactEvaluations:i[X.exactEvaluations],lookups:i[X.lookups],fits:i[X.fits],refusedFits:i[X.refusedFits],directRegions:i[X.directRegions],debt:i[X.debt],invalidMembers:i[X.invalidMembers],verifyViolations:i[X.verifyViolations],verifyMaxRelErr:o[0],verifyChecked:i[X.verifyChecked],regions:s}}async function _e(e){let n=Math.min(p,Math.max(1,Math.trunc(e))),r=t.createBuffer({size:n*4*16,usage:g.MAP_READ|g.COPY_DST}),i=t.createBuffer({size:n*16,usage:g.MAP_READ|g.COPY_DST}),a=t.createCommandEncoder({label:`${u}-read-out`});a.copyBufferToBuffer(O,0,r,0,n*4*16),a.copyBufferToBuffer(k,0,i,0,n*16),t.queue.submit([a.finish()]),await Promise.all([r.mapAsync(_),i.mapAsync(_)]);let o=new Float32Array(r.getMappedRange()).slice(),s=new Float32Array(i.getMappedRange()).slice();return r.unmap(),i.unmap(),r.destroy(),i.destroy(),{props:o,meta:s,count:n}}function ve(){return Object.freeze({membersBuf:y,matBuf:C,controlBuf:T,regionStateBuf:E,coeffTableBuf:D,outPropsBuf:O,outMetaBuf:k,matTable:d})}function ye(){if(!ue){ue=!0;for(let e of[v,y,C,T,E,D,O,k,A,j,V,H])try{e.destroy()}catch{}try{m.destroy()}catch{}}}return Object.freeze({schema:q,matTable:d,regionCapacity:f,memberCapacity:p,uploadMembers:me,setDynamicsMaterialMap:J,encodePackFromDynamics:Y,encodeStep:he,resetStats:fe,resetAllRegions:pe,readStats:ge,readMemberOutputs:_e,getResidentBuffers:ve,dispose:ye})}export{W as a,G as i,te as n,U as o,ie as r,K as s,Z as t};