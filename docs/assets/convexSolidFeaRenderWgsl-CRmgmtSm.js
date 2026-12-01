import{Ua as e,na as t}from"./src-Chs76gOh.js";import{a as n,c as r,d as i,n as a,r as o,s}from"./canonicalMaterialLookup-DLcnwq7z.js";import{H as c,Pt as l,U as u,Ut as d,V as f,_t as p,bt as m,xt as h}from"./reactionCandidates-tIkP-FpV.js";import{i as g,r as _,s as v}from"./materialPbrOpticsBridge-BI0K8A36.js";import{c as y,o as b}from"./materialDynamicsBank-V1UqGdLe.js";import{i as x}from"./webgpuCompat-Cd24itW3.js";var S=`ulg.material.engineering-homogenized.v1`,C=8.314462618,w=1380649e-29,T=1054571817e-43,E=1602176634e-28,D=602214076e15,O=2.443e-8,k=2067833848e-24;Object.freeze([650,550,450]);var A=Object.freeze([1239.84193/650,1239.84193/550,1239.84193/450]);function j(e,t,n){return Math.max(t,Math.min(n,Number.isFinite(e)?e:t))}function M(...e){for(let t of e){let e=Number(t);if(Number.isFinite(e)&&e>0)return e}return null}function N(e){let t=Math.max(1,Number(e)||1.48),n=(t-1)/(t+1);return j(n*n,.015,.35)}var P=Object.freeze({1:1,3:1,4:2,5:3,6:4,7:5,8:6,9:7,11:1,12:2,13:3,14:4,19:1,20:2,22:4,24:6,26:8,27:9,28:10,29:1,30:2,39:3,40:4,41:5,42:6,50:4,56:2,74:6,90:4,92:6}),F=Object.freeze({Cu:Object.freeze({id:`Cu`,formula:`Cu`,name:`OFHC Electrolytic Copper (Cu)`,composition:Object.freeze({Cu:1}),bondClass:`metallic`,surfaceFinish:`machined`}),Fe:Object.freeze({id:`Fe`,formula:`Fe`,name:`Pure Alpha Iron (Fe)`,composition:Object.freeze({Fe:1}),bondClass:`metallic`,surfaceFinish:`machined`}),W:Object.freeze({id:`W`,formula:`W`,name:`Tungsten Armor (W)`,composition:Object.freeze({W:1}),bondClass:`metallic`,surfaceFinish:`machined`}),Be:Object.freeze({id:`Be`,formula:`Be`,name:`Beryllium First Wall (Be)`,composition:Object.freeze({Be:1}),bondClass:`metallic`,surfaceFinish:`machined`}),Nb:Object.freeze({id:`Nb`,formula:`Nb`,name:`Pure Niobium RF Cavity (Nb)`,composition:Object.freeze({Nb:1}),bondClass:`metallic`,surfaceFinish:`polished`,superconductorClass:`bcs-element`}),Zr:Object.freeze({id:`Zr`,formula:`Zr`,name:`Pure Zirconium (Zr)`,composition:Object.freeze({Zr:1}),bondClass:`metallic`,surfaceFinish:`machined`}),Ni:Object.freeze({id:`Ni`,formula:`Ni`,name:`Pure Nickel (Ni)`,composition:Object.freeze({Ni:1}),bondClass:`metallic`,surfaceFinish:`machined`}),C_graphite:Object.freeze({id:`C_graphite`,formula:`C`,name:`Nuclear Graphite Moderator (C)`,composition:Object.freeze({C:1}),bondClass:`graphite-semimetal`,surfaceFinish:`matte-graphite`}),C_coal:Object.freeze({id:`C_coal`,formula:`C`,name:`Bituminous Anzin Steam Coal (C)`,composition:Object.freeze({C:.92,H:.06,O:.02}),bondClass:`graphite-semimetal`,surfaceFinish:`matte-coal`}),H2O:Object.freeze({id:`H2O`,formula:`H2O`,name:`Pressurized Water & Steam (H₂O)`,composition:Object.freeze({H2O:1}),bondClass:`fluid`,surfaceFinish:`liquid`}),H2O_steam:Object.freeze({id:`H2O_steam`,formula:`H2O`,name:`Saturated / Superheated Steam (H₂O)`,composition:Object.freeze({H2O:1}),bondClass:`vapor-mie`,surfaceFinish:`liquid`}),Fe97Ni3:Object.freeze({id:`Fe97Ni3`,formula:`Fe96.5Ni3C0.5`,name:`Chapelon Nickel-Steel Boiler & Rods (Fe-3%Ni-0.5%C)`,composition:Object.freeze({Fe:.965,Ni:.03,C:.005}),bondClass:`metallic-alloy`,surfaceFinish:`machined`}),Fe70Cr19Ni11:Object.freeze({id:`Fe70Cr19Ni11`,formula:`Fe70Cr19Ni11`,name:`Austenitic 304/316 Reactor Stainless Steel`,composition:Object.freeze({Fe:.7,Cr:.19,Ni:.11}),bondClass:`metallic-alloy`,surfaceFinish:`brushed-steel`}),Cu70Zn30:Object.freeze({id:`Cu70Zn30`,formula:`Cu70Zn30`,name:`Cartridge Brass Boiler Trim & Fittings (Cu-30%Zn)`,composition:Object.freeze({Cu:.7,Zn:.3}),bondClass:`metallic-alloy`,surfaceFinish:`polished-brass`,opticalBandShift:`hume-rothery-cu`}),Cu90Sn10:Object.freeze({id:`Cu90Sn10`,formula:`Cu90Sn10`,name:`Phosphor Bronze Journal Bearings (Cu-10%Sn)`,composition:Object.freeze({Cu:.9,Sn:.1}),bondClass:`metallic-alloy`,surfaceFinish:`machined`,opticalBandShift:`hume-rothery-cu`}),Ni71Mo16Cr7Fe5:Object.freeze({id:`Ni71Mo16Cr7Fe5`,formula:`Ni71Mo16Cr7Fe5`,name:`Hastelloy-N Molten-Salt Superalloy (Ni-16%Mo-7%Cr-5%Fe)`,composition:Object.freeze({Ni:.71,Mo:.16,Cr:.07,Fe:.06}),bondClass:`metallic-alloy`,surfaceFinish:`machined`}),Zr97_5Nb2_5:Object.freeze({id:`Zr97_5Nb2_5`,formula:`Zr97.5Nb2.5`,name:`RBMK Zircaloy Pressure Tube (Zr-2.5%Nb)`,composition:Object.freeze({Zr:.975,Nb:.025}),bondClass:`metallic-alloy`,surfaceFinish:`machined`}),Nb3Sn:Object.freeze({id:`Nb3Sn`,formula:`Nb3Sn`,name:`A15 Niobium-Tin Superconductor (Nb₃Sn)`,composition:Object.freeze({Nb:.75,Sn:.25}),bondClass:`metallic-alloy`,surfaceFinish:`machined`,superconductorClass:`a15-intermetallic`}),NbTi:Object.freeze({id:`NbTi`,formula:`NbTi`,name:`Niobium-Titanium Superconductor (Nb-50%Ti)`,composition:Object.freeze({Nb:.5,Ti:.5}),bondClass:`metallic-alloy`,surfaceFinish:`machined`,superconductorClass:`bcc-alloy-sc`}),REBCO:Object.freeze({id:`REBCO`,formula:`YBa2Cu3O7`,name:`High-Field Cuprate HTS Tape (YBa₂Cu₃O₇)`,composition:Object.freeze({Y:1/13,Ba:2/13,Cu:3/13,O:7/13}),bondClass:`cuprate-ceramic`,surfaceFinish:`machined`,superconductorClass:`cuprate-hts`}),UO2:Object.freeze({id:`UO2`,formula:`UO2`,name:`Uranium Dioxide Sintered Fuel (UO₂)`,composition:Object.freeze({U:1/3,O:2/3}),bondClass:`fluorite-oxide-fuel`,surfaceFinish:`ceramic`}),B4C:Object.freeze({id:`B4C`,formula:`B4C`,name:`Boron Carbide Neutron Absorber (B₄C)`,composition:Object.freeze({B:.8,C:.2}),bondClass:`covalent-carbide`,surfaceFinish:`ceramic`}),FLiBe:Object.freeze({id:`FLiBe`,formula:`Li2BeF4`,name:`Eutectic Molten Salt FLiBe (2LiF·BeF₂)`,composition:Object.freeze({Li:2/7,Be:1/7,F:4/7}),bondClass:`ionic-eutectic-salt`,surfaceFinish:`crystal`}),Fe3O4:Object.freeze({id:`Fe3O4`,formula:`Fe3O4`,name:`Magnetite-Blackened Wrought Iron (Fe₃O₄/Fe)`,composition:Object.freeze({Fe3O4:.72,Fe:.28}),bondClass:`oxide-enamel`,surfaceFinish:`blackened-iron`,opticalChromophore:`magnetite-ivct`}),Fe2O3_enamel:Object.freeze({id:`Fe2O3_enamel`,formula:`Fe2O3`,name:`Hematite Iron-Oxide Crimson Enamel (Fe₂O₃)`,composition:Object.freeze({Fe2O3:.82,Fe:.18}),bondClass:`oxide-enamel`,surfaceFinish:`enamel`,opticalChromophore:`hematite-ct`}),Cr2O3_enamel:Object.freeze({id:`Cr2O3_enamel`,formula:`Cr2O3`,name:`SNCF Vert Châtillon Chromium-Oxide Enamel (Cr₂O₃)`,composition:Object.freeze({Cr:.4,O:.6}),bondClass:`oxide-enamel`,surfaceFinish:`gloss-enamel`,opticalChromophore:`cr3-octahedral`}),CoAl2O4_enamel:Object.freeze({id:`CoAl2O4_enamel`,formula:`CoAl2O4`,name:`Cobalt Aluminate Cryostat/Pump Enamel (CoAl₂O₄)`,composition:Object.freeze({Co:1/7,Al:2/7,O:4/7}),bondClass:`oxide-enamel`,surfaceFinish:`enamel`,opticalChromophore:`co2-tetrahedral`}),FeOOH_enamel:Object.freeze({id:`FeOOH_enamel`,formula:`FeOOH`,name:`Goethite Yellow-Ochre Bridge Crane Enamel (FeOOH)`,composition:Object.freeze({Fe2O3:.55,H2O:.45}),bondClass:`oxide-enamel`,surfaceFinish:`enamel`,opticalChromophore:`goethite-ochre`}),Firebrick:Object.freeze({id:`Firebrick`,formula:`Al2O3·2SiO2`,name:`Aluminosilicate Firebox Grate & Arch (Al₂O₃·2SiO₂)`,composition:Object.freeze({Al2O3:.35,SiO2:.45,C:.2}),bondClass:`ceramic-mineral`,surfaceFinish:`rough-stone`,opticalChromophore:`soot-aluminosilicate`}),Concrete:Object.freeze({id:`Concrete`,formula:`SiO2·CaO·Al2O3`,name:`Reinforced Silicate Reactor Concrete Vault`,composition:Object.freeze({SiO2:.68,Ca:.2,Al2O3:.12}),bondClass:`ceramic-mineral`,surfaceFinish:`concrete`,opticalChromophore:`silicate-concrete`}),Ballast:Object.freeze({id:`Ballast`,formula:`SiO2·Al2O3·Fe3O4`,name:`Crushed Granite/Quartzite Mainline Ballast`,composition:Object.freeze({SiO2:.65,Al2O3:.2,Fe3O4:.15}),bondClass:`ceramic-mineral`,surfaceFinish:`rough-stone`,opticalChromophore:`granite-ballast`}),SerpentiniteSteel:Object.freeze({id:`SerpentiniteSteel`,formula:`Fe·Mg3Si2O5`,name:`Elena Shield Steel-Serpentinite Composite`,composition:Object.freeze({Fe:.58,MgO:.24,SiO2:.18}),bondClass:`metallic-composite`,surfaceFinish:`brushed-steel`}),CreosoteOak:Object.freeze({id:`CreosoteOak`,formula:`C6H10O5`,name:`Creosote-Treated Oak Railway Crossties`,composition:Object.freeze({C:.52,H:.32,O:.16}),bondClass:`organic-char`,surfaceFinish:`wood`,opticalChromophore:`lignin-creosote`}),GraphiteDisplacer:Object.freeze({id:`GraphiteDisplacer`,formula:`C·Zr`,name:`Zircaloy-Clad Graphite Displacer Tip (1986)`,composition:Object.freeze({C:.65,Zr:.35}),bondClass:`metallic-composite`,surfaceFinish:`machined`}),TungstenFilament:Object.freeze({id:`TungstenFilament`,formula:`W`,name:`Incandescent Tungsten Headlamp Lens (W)`,composition:Object.freeze({W:.85,SiO2:.15}),bondClass:`metallic-composite`,surfaceFinish:`polished`})}),I=new Map;function L(e){let t=String(e||`Fe`).trim(),i=d(t)||0,c=i>=1&&i<=118,u=b(c?i:t),f=c?n(i):null,p=c?null:o(t),m=c?null:a(t),h=c?f?.atlas:p,v=h?.mechanical||null;h?.thermodynamic;let y=h?.electromagnetic||null,x=(c?f?.bank:m)?.phases?.find(e=>e?.name===`solid`)||null,S=r(c?i:t,{temperatureK:298.15}),E=c?g(i,{phase:`solid`,surfaceFinish:y?.isMetal?`machined`:`crystal`}):_(t,{phase:`solid`,surfaceFinish:`crystal`}),k=c?(l[i-1]||i*2)*.001:s(t).molarMassKgMol,A=c&&(i===1||i===7||i===8||i===9),N=A?j(3*C/Math.max(.001,k),450,2500):u.cpJKgK,F=j(M(M(x?.thermalConductivityWPerMK),y?.isMetal?j(O*S.electricalConductivitySPerM*298.15,4,420):null,u.thermalCondWMK,8),.1,450),I=M(v?.debyeTemperatureK);if(!I){let e=u.rhoSolid/Math.max(.001,k)*D,t=M(v?.soundSpeedTransMPerS,u.bulkSoundSpeedMS*.62,2200);I=j(T/w*Math.cbrt(6*Math.PI*Math.PI*e)*t,45,2200)}return{key:t,Z:c?i:0,isElement:c,isVolatileGasElem:A,molarMassKgMol:k,valence:c&&P[i]||4,crystalStructure:String(v?.crystalStructure||u.crystalStructure||`condensed`).toLowerCase(),latticeConstantA:M(v?.latticeConstantA,3.6),rhoSolid:u.rhoSolid,rhoLiquid:u.rhoLiquid,bulkModulusPa:u.bulkModulusPa,shearModulusPa:u.shearModulusPa,youngsModulusPa:u.youngsModulusPa,cohesiveEv:u.cohesiveEv,meltTempK:u.meltTempK,boilTempK:u.boilTempK,cpJKgK:N,thermalCondWMK:F,latentHeatFusionJKg:u.latentHeatFusionJKg,viscLiquidPaS:u.viscLiquidPaS,surfaceTensionNM:u.surfaceTensionNM,electricalConductivitySPerM:S.electricalConductivitySPerM,electricalResistivityOhmM:S.electricalResistivityOhmM,staticDielectricConstant:S.staticDielectricConstant,magneticSusceptibilitySi:S.magneticSusceptibilitySi,relativePermeability:S.relativePermeability,magneticPhase:S.magneticPhase,curieOrNeelTempK:S.curieOrNeelTempK,isMetal:!!y?.isMetal||E.metallic>=.5,bandGapEv:Number.isFinite(Number(y?.bandGapEv))?Number(y.bandGapEv):y?.isMetal?0:4,fermiEnergyEv:M(y?.fermiEnergyEv,7),dosAtFermi:M(y?.dosAtFermiStatesPerEvAtom,.8),dftUHubbardEv:M(y?.dftUHubbardEv,0)||0,dftUExchangeEv:M(y?.dftUExchangeSplittingEv,0)||0,superconductingTcK:Number.isFinite(Number(y?.superconductingTcK))?Number(y.superconductingTcK):0,debyeTempK:I,pbr:E,dyn:u}}function R(e,t,n){let r=e.bondClass,i=e.surfaceFinish||`machined`;if(e.opticalBandShift===`hume-rothery-cu`){t.find(e=>e.c.key===`Cu`);let e=t.reduce((e,t)=>e+t.x*t.c.valence,0),n=j(Math.max(0,e-1)*.98,0,.42),r=[],a=[],o=[];for(let e=0;e<3;e+=1){let t=m(`Cu`,Math.max(.5,A[e]-n))||{n:.5,k:2.5};r.push(j(t.n,.05,8)),a.push(j(t.k,0,12));let i=h(t);o.push(j(i??.72,.04,.98))}let s=p(e=>{let t=1239.84193/e,r=m(`Cu`,Math.max(.5,t-n));return r?h(r)??.7:.7});return{albedoLinear:[v(s.r),v(s.g),v(s.b)],f0Rgb:o,nRgb:r,kRgb:a,metallic:.94,roughness:i===`polished-brass`?.18:.28,ior:r[1],transmission:0,pbrSource:`gate1-hume-rothery-rigid-band-nk`}}if(e.opticalChromophore){let n=e.opticalChromophore,r=t[0].c,i=j(r.bandGapEv||2.5,.8,10.5),a=M(r.dftUExchangeEv,t.find(e=>e.c.dftUExchangeEv>0)?.c.dftUExchangeEv,1.8),o=M(r.dftUHubbardEv,t.find(e=>e.c.dftUHubbardEv>0)?.c.dftUHubbardEv,4),s,c=.05,l=.42,u=j(r.pbr?.ior||1.65,1.35,2.8);if(n===`hematite-ct`){let e=j(i*.77,1.92,2.05);s=t=>{let n=1239.84193/t;return j(.62*(1-.96*(1/(1+Math.exp(-(n-e)*10.5)))),.02,.68)},c=.14,l=.34,u=2.4}else if(n===`magnetite-ivct`){let e=t.find(e=>e.c.key===`Fe`)?.x||.25;s=e=>j(.048+.014*(1239.84193/e-1.8)*.5,.03,.095),c=j(.22+e*.82,.25,.52),l=.46,u=2.42}else if(n===`cr3-octahedral`){let e=j(1.78+a*.14,1.96,2.08),t=j(2.48+o*.08,2.7,2.86);s=n=>{let r=1239.84193/n,i=Math.exp(-(((r-e)/.24)**2)),a=Math.exp(-(((r-t)/.34)**2));return j((.04+.22*Math.exp(-(((r-2.34)/.22)**2)))*Math.exp(-(2.6*i+3*a)),.014,.26)},c=.16,l=.24,u=2.15}else if(n===`co2-tetrahedral`){let e=j(1.85+a*.11,1.98,2.18);s=t=>{let n=1239.84193/t,r=Math.exp(-(((n-e)/.29)**2));return j(.08+.68*Math.exp(-(((n-2.66)/.45)**2))*(1-.88*r),.03,.78)},c=.26,l=.34,u=1.78}else if(n===`goethite-ochre`){let e=j(i*.94,2.3,2.52);s=t=>{let n=1239.84193/t;return j(.76*(1-.92*(1/(1+Math.exp(-(n-e)*7)))),.04,.82)},c=.22,l=.4,u=2.26}else if(n===`silicate-concrete`){let e=t.find(e=>e.c.key===`SiO2`)?.c.pbr?.ior||1.55;s=e=>j(.36+.07*((e-420)/320),.3,.46),c=.02,l=.88,u=e}else if(n===`granite-ballast`){let e=j(.36*(1-(t.find(e=>e.c.key===`Fe3O4`)?.x||.15)*2.5),.16,.28);s=t=>j(e+.04*((t-440)/300),.14,.3),c=.02,l=.94,u=1.56}else if(n===`soot-aluminosilicate`){let e=j(.24*(1-(t.find(e=>e.c.key===`C`)?.x||.2)*2.6),.07,.15);s=t=>j(e+.03*((t-450)/300),.06,.16),c=.05,l=.88,u=1.65}else s=e=>j(.065+.125*j((e-410)/310,0,1)**1.5,.05,.22),c=0,l=.88,u=1.53;let d=p(s),f=[v(d.r),v(d.g),v(d.b)],m=N(u);return{albedoLinear:f,f0Rgb:c>.35?[j(m+c*.24,.04,.45),j(m+c*.26,.04,.48),j(m+c*.28,.04,.5)]:[m,m,m],nRgb:[u,u,u],kRgb:[.02,.02,.02],metallic:c,roughness:l,ior:u,transmission:0,pbrSource:`gate1-2-cie1931-kubelka-munk:${n}`}}if(r===`graphite-semimetal`){let e=i===`matte-coal`,n=j(t[0].c.pbr?.ior||2.4,1.8,2.7),r=e?.06:.13,a=p(e=>r*(.94+.12*((700-e)/320))),o=[v(a.r),v(a.g),v(a.b)],s=j(N(n)*(e?.45:.72),.04,.18);return{albedoLinear:o,f0Rgb:[s*.96,s,s*1.08],nRgb:[n,n,n],kRgb:[.65,.65,.65],metallic:e?.08:.26,roughness:e?.82:.6,ior:n,transmission:0,pbrSource:`gate1-carbon-pi-band-semimetal`}}if(r===`covalent-carbide`){let e=p(e=>j(.065+.055*j((620-e)/240,0,1)**1.4,.04,.15));return{albedoLinear:[v(e.r),v(e.g),v(e.b)],f0Rgb:[.1,.13,.2],nRgb:[2.3,2.35,2.5],kRgb:[.45,.42,.35],metallic:.32,roughness:.52,ior:2.35,transmission:0,pbrSource:`gate1-b4c-covalent-semiconductor`}}if(r===`fluorite-oxide-fuel`){let e=t[0].c.pbr.f0Rgb,n=p(e=>j(.11+.04*((e-420)/300),.08,.18));return{albedoLinear:[v(n.r),v(n.g),v(n.b)],f0Rgb:[j(e[0]*.22,.12,.28),j(e[1]*.2,.11,.25),j(e[2]*.18,.1,.23)],nRgb:[2.35,2.38,2.42],kRgb:[.22,.24,.28],metallic:.38,roughness:.44,ior:2.38,transmission:0,pbrSource:`gate1-uo2-mott-fluorite`}}if(r===`ionic-eutectic-salt`){let e=p(e=>j(.32+.52*Math.exp(-(((e-485)/115)**2)),.18,.9)),t=[v(e.r),v(e.g),v(e.b)],n=1.35,r=N(n);return{albedoLinear:t,f0Rgb:[r,r,r],nRgb:[n,n,n],kRgb:[.002,.002,.002],metallic:.04,roughness:.22,ior:n,transmission:.65,pbrSource:`gate1-flibe-fluoride-crystal`}}if(r===`fluid`||r===`vapor-mie`){let e=t[0].c.pbr?.ior||1.333,n=N(e);if(r===`vapor-mie`){let e=p(()=>.91);return{albedoLinear:[v(e.r),v(e.g),v(e.b)],f0Rgb:[n,n,n],nRgb:[1.05,1.05,1.05],kRgb:[0,0,0],metallic:0,roughness:.35,ior:1.05,transmission:.45,pbrSource:`gate2-h2o-mie-vapor`}}let i=p(e=>j(.1+.72*Math.exp(-2.8*j((e-470)/230,0,1)**2.1),.08,.88));return{albedoLinear:[v(i.r),v(i.g),v(i.b)],f0Rgb:[n,n,n],nRgb:[e,e,e],kRgb:[0,0,0],metallic:.04,roughness:.16,ior:e,transmission:.8,pbrSource:`gate2-h2o-oh-overtone-beer-lambert`}}let a=[0,0,0],o=[0,0,0],s=[0,0,0],c=[0,0,0],l=0,u=0;for(let e of t){let t=e.x,n=e.c.pbr;for(let e=0;e<3;e+=1){let r=Number(n.nRgb?.[e]??1.5),i=Number(n.kRgb?.[e]??0);a[e]+=t*r,o[e]+=t*i,s[e]+=t*Number(n.f0Rgb?.[e]??.5),c[e]+=t*Number(n.albedoLinear?.[e]??.5)}l+=t*Number(n.metallic??.85),u+=t}let d=u>1e-9?1/u:1;for(let e=0;e<3;e+=1)a[e]=j(a[e]*d,.05,8),o[e]=j(o[e]*d,0,12),s[e]=j(s[e]*d,.02,.99),c[e]=j(c[e]*d,.02,.99);let f=j(l*d,0,.98),g=i===`brushed-steel`?.52:i===`machined`&&t.length>1?.78:1,_=c.map(e=>j(e*g,.04,.98)),y=s.map(e=>j(e*(.65+.35*g),.04,.99)),b=i===`polished`?.18:i===`brushed-steel`?.38:r===`metallic-composite`?.36:j(t[0].c.pbr?.roughness||.24,.18,.42);return{albedoLinear:_,f0Rgb:y,nRgb:a,kRgb:o,metallic:i===`brushed-steel`?j(f*.74,.55,.82):f,roughness:b,ior:a[1],transmission:0,pbrSource:t.length===1?t[0].c.pbr.source:`gate1-complex-nk-alloy-homogenization`}}function ee(e,t,{debyeTempK:n,rho300OhmM:r,rhoSolid:i,molarMassKgMol:a}){let o=e.superconductorClass;if(!o)return{tc0K:0,bc2T:0};let s=t.find(e=>e.c.key===`Nb`)?.c||t[0].c,c=i/Math.max(.001,a)*D;if(o===`bcs-element`){let e=j(s.superconductingTcK||9.25,4,15),t=j(.18*e,.4,3);return{tc0K:Number(e.toFixed(2)),bc2T:Number(t.toFixed(2))}}if(o===`a15-intermetallic`){let e=.13,t=j(s.superconductingTcK||12,7,15),i=Math.log(Math.max(2,n/(1.45*t))),a=j(j((1.04+e*i)/Math.max(.25,i*(1-.62*e)-1.04),.75,1.25)*1.38,1.25,1.85),o=-1.04*(1+a)/Math.max(.08,a-e*(1+.62*a)),l=j(n/1.45*Math.exp(o),15,21),u=Math.max(1.2,s.dosAtFermi*2.2)/E,d=Math.PI*Math.PI/3*w*w*u*c*(1+a),f=3060*Math.max(18e-8,r*.42)*d*l,p=1.84*l*1.12,m=j(Math.min(f,p*1.05),20,32);return{tc0K:Number(l.toFixed(2)),bc2T:Number(m.toFixed(2))}}if(o===`bcc-alloy-sc`){let e=j(t.reduce((e,t)=>e+t.x*(t.c.superconductingTcK||10),0)*.72,8.8,11.5),n=Math.max(.9,s.dosAtFermi*1.4)/E,i=Math.PI*Math.PI/3*w*w*n*c*1.9,a=3060*Math.max(5e-7,r*.82)*i*e,o=1.84*e,l=j(Math.min(a,o*.92),13,17.5);return{tc0K:Number(e.toFixed(2)),bc2T:Number(l.toFixed(2))}}if(o===`cuprate-hts`){let e=t.find(e=>e.c.key===`Cu`)?.c||t[0].c,n=j(e.dftUHubbardEv||7.5,5.5,9.5),r=.48,i=j(4*r*r/n*.064*E/w,78,96),a=Math.sqrt(2*(e.fermiEnergyEv*E)/91093837e-38)*.14,o=2.14*w*i,s=j(T*a/(Math.PI*o),1.4e-9,3.2e-9),c=j(k/(2*Math.PI*s*s)*.42,36,58);return{tc0K:Number(i.toFixed(2)),bc2T:Number(c.toFixed(2))}}return{tc0K:0,bc2T:0}}function z(t){let n=!!(t&&typeof t==`object`&&t.composition),r=n?t:F[t]||F[Object.keys(F).find(e=>e.toLowerCase()===String(t||``).trim().toLowerCase())]||null;if(!r){let e=String(t||`Fe`).trim(),n=`raw:${e.toLowerCase()}`;if(I.has(n))return I.get(n);let r=L(e),i=r.crystalStructure.includes(`fcc`)?.004:r.crystalStructure.includes(`hcp`)?.0062:.0066,a=Number(j(r.shearModulusPa*i*1e-6,40,950).toFixed(1)),o=Object.freeze({...r.dyn,schema:S,engineeringId:e,formula:r.dyn.key,yieldMPa:a,youngsGPa:Number((r.youngsModulusPa*1e-9).toFixed(2)),debyeTempK:Number(r.debyeTempK.toFixed(1)),tc0K:Number((r.superconductingTcK||0).toFixed(2)),bc2T:Number((r.superconductingTcK>0?j(.18*r.superconductingTcK,.2,3):0).toFixed(2)),molarMassKgMol:r.molarMassKgMol,constituents:Object.freeze([{key:r.key,moleFrac:1}]),derivationLaw:`gate1-2-single-constituent-peierls`,source:`ulg-gate1-2-banks`});return I.set(n,o),o}let i=`rec:${r.id}`;if(!n&&I.has(i))return I.get(i);let a=Object.entries(r.composition).filter(([,e])=>Number(e)>0),o=a.reduce((e,[,t])=>e+Number(t),0)||1,s=a.map(([e,t])=>({sym:e,x:Number(t)/o,c:L(e)})),c=s.reduce((e,t)=>e+t.x*t.c.molarMassKgMol,0);for(let e of s)e.w=e.x*e.c.molarMassKgMol/Math.max(1e-6,c);let u=0;for(let e of s){let t=e.c.rhoSolid;e.c.isVolatileGasElem&&(t=r.bondClass===`fluorite-oxide-fuel`||r.bondClass===`cuprate-ceramic`?Math.max(e.c.rhoSolid,2650):r.bondClass===`ionic-eutectic-salt`?Math.max(e.c.rhoSolid,3450):Math.max(e.c.rhoSolid,1450)),u+=e.w/Math.max(150,t)}let d=j(1/Math.max(1e-6,u)*(r.bondClass===`covalent-carbide`?1.07:r.bondClass===`fluorite-oxide-fuel`?1.02:r.bondClass===`ionic-eutectic-salt`?1.04:1),450,22e3),f=r.bondClass===`fluid`?s[0].c.rhoLiquid:j(d*(r.bondClass===`ionic-eutectic-salt`?.91:.9),400,2e4),p=0;for(let e of s)e.vol=e.w/Math.max(400,e.c.isVolatileGasElem?2600:e.c.rhoSolid),p+=e.vol;for(let e of s)e.v=e.vol/Math.max(1e-9,p);let m=0,h=0,g=0,_=0;for(let e of s){let t=e.c.isVolatileGasElem?115e9:e.c.bulkModulusPa,n=e.c.isVolatileGasElem?52e9:e.c.shearModulusPa;m+=e.v*t,h+=e.v/Math.max(1e8,t),g+=e.v*n,_+=e.v/Math.max(5e7,n)}let v=j(.5*(m+1/Math.max(1e-15,h)),1e9,5e11),b=j(.5*(g+1/Math.max(1e-15,_)),5e8,35e10);r.bondClass===`graphite-semimetal`?(v=j(v*.14,15e9,45e9),b=j(b*.075,6e9,22e9)):r.bondClass===`ionic-eutectic-salt`&&(v=j(v*.42,14e9,45e9),b=j(b*.32,6e9,22e9));let x=9*v*b/Math.max(1e6,3*v+b),w=j((3*v-2*b)/Math.max(1e6,2*(3*v+b)),.08,.46),T=v/Math.max(1e6,b),E=s.reduce((e,t)=>t.x>e.x?t:e,s[0]),D=r.bondClass===`metallic`||r.bondClass===`metallic-alloy`||r.bondClass===`metallic-composite`,k;if(r.bondClass===`fluid`||r.bondClass===`vapor-mie`)k=1;else if(r.bondClass===`graphite-semimetal`)k=j(b*.0082*1e-6,70,145);else if(!D)k=j(b*.0055*1e-6,65,520);else{let e=E.c.crystalStructure,t=e.includes(`fcc`)?.0034:e.includes(`hcp`)?.0044:.0046,n=6e10*(Math.max(5e9,b)/6e10)**.65,i=j((E.c.cohesiveEv/4.2)**.48,.78,1.55),a=n*t*i,o=0;for(let e of s){if(e===E)continue;let t=Math.abs(e.c.latticeConstantA-E.c.latticeConstantA)/Math.max(1.5,E.c.latticeConstantA),n=Math.abs(e.c.shearModulusPa-E.c.shearModulusPa)/Math.max(1e9,E.c.shearModulusPa),r=(n*n+16*t*t)**.75;o+=r*Math.sqrt(j(e.x,0,.5))}let c=.0038*n*Math.min(.45,o),l=r.superconductorClass===`a15-intermetallic`?1.18:1;k=j((a+c)*l*1e-6,110,760)}let A;if(r.bondClass===`ionic-eutectic-salt`){let e=(2*l[2]+l[3]+4*l[8])*.001;A=j(3.82*7*C/e,1800,2600)}else A=j(s.reduce((e,t)=>e+t.w*t.c.cpJKgK,0),120,4600);let M,N;if(D){let e=s.filter(e=>e.c.isMetal),t=e.reduce((e,t)=>e+t.x,0)||1,n=e.length>0?e.reduce((e,n)=>e+n.x/t*n.c.electricalResistivityOhmM,0):s.reduce((e,t)=>e+t.x*t.c.electricalResistivityOhmM,0),r=0;for(let e=0;e<s.length;e+=1)for(let t=e+1;t<s.length;t+=1){let n=s[e],i=s[t],a=Math.abs((n.c.Z||26)-(i.c.Z||14)),o=a*a/(1+a/4.2*(a/4.2)),c=n.c.Z===6||i.c.Z===6,l=n.c.Z>=22&&n.c.Z<=46&&i.c.Z>=22&&i.c.Z<=46;r+=(c?18e-7:l?16e-7:26e-8)*n.x*i.x*(c?18:Math.max(1.2,o))}M=j(1/Math.max(15e-9,n+r),4e5,8e7),N=s.length===1?s[0].c.thermalCondWMK:j(O*M*298.15+5.5,9,380)}else if(r.bondClass===`graphite-semimetal`)M=r.id===`C_graphite`?11e4:100,N=r.id===`C_graphite`?98:.45;else if(r.bondClass===`ionic-eutectic-salt`)M=160,N=14.2;else{M=j(s.reduce((e,t)=>e+t.x*t.c.electricalConductivitySPerM,0),1e-10,5e5);let e=j(.018*(j(s.reduce((e,t)=>e+t.x*t.c.debyeTempK,0),120,1400)/250)**2.2/Math.max(.012,c/.045)**.65*4.5,.55,42);N=r.bondClass===`fluid`||r.bondClass===`vapor-mie`?s[0].c.thermalCondWMK:e}let P,z,B;if(r.bondClass===`ionic-eutectic-salt`){let e=s.find(e=>e.c.key===`Li`)?.c,t=s.find(e=>e.c.key===`Be`)?.c,n=j((e?.meltTempK||454)*2.46,980,1220),r=j((t?.meltTempK||1560)*.53,760,920),i=2.9*C*n,a=1/n-C/i*Math.log(2/3)+34e-5;P=Number(j(1/a,705,760).toFixed(1)),z=Number(j(P*2.325,1620,1780).toFixed(1)),B=Number(j((i*.67+.85*C*r*.33)/c,18e4,32e4).toFixed(0))}else if(r.bondClass===`fluorite-oxide-fuel`){let e=s.find(e=>e.c.key===`U`)?.c;P=j((e?.meltTempK||1511)*2.05,2850,3250),z=j(P*1.24,3600,4100),B=j(A*P*.28,22e4,36e4)}else if(r.bondClass===`covalent-carbide`)P=j(s.reduce((e,t)=>e+t.x*t.c.meltTempK,0)*1.06,2500,2950),z=j(P*1.38,3600,4200),B=j(A*P*.25,4e5,12e5);else if(r.bondClass===`fluid`||r.bondClass===`vapor-mie`)P=s[0].c.meltTempK,z=s[0].c.boilTempK,B=s[0].c.latentHeatFusionJKg;else{let e=s.filter(e=>!e.c.isVolatileGasElem),t=e.reduce((e,t)=>e+t.x,0)||1,n=e.reduce((e,n)=>e+n.x/t*n.c.meltTempK,0),r=0;for(let n=0;n<e.length;n+=1)for(let i=n+1;i<e.length;i+=1)r+=e[n].x/t*(e[i].x/t)*Math.abs(e[n].c.meltTempK-e[i].c.meltTempK)*.22;P=j(n-r,273,3950);let i=e.reduce((e,n)=>e+n.x/t*n.c.boilTempK,0);z=j(Math.max(P+250,i),P+250,6400),B=j(s.reduce((e,t)=>e+t.w*t.c.latentHeatFusionJKg,0),3e4,2e6)}let V=j(s.reduce((e,t)=>e+t.x*t.c.debyeTempK,0),80,1800),H=1/Math.max(1e-12,M),U=ee(r,s,{debyeTempK:V,rho300OhmM:H,rhoSolid:d,molarMassKgMol:c}),W=R(r,s,{rhoSolid:d,meltTempK:P}),G=W.metallic>=.45,K=G?Math.max(T,2.05):Math.min(T,1.52),q=y({bulkModulusPa:v,densityKgPerM3:d,pughRatio:K,isMetal:G,meltTempK:P,boilTempK:z,heatCapacityJPerKgK:A}),J=j(s.reduce((e,t)=>e+t.x*t.c.cohesiveEv,0),.3,14),Y=j((x/35e9)**.26,.42,2.35),te=K>=1.75?9.5+6*(K-1.75):.58+.28*K,ne=j(.42*(J/3.5)**.55*(b/2e10)**.22*te,.28,14),re=j(G?.32*(b/25e9)**.3*Math.max(.45,2.6-.35*K):ne*1.45,.18,4.5),ie=j((298.15/Math.max(20,P)-.78)/.22,0,1),ae=j(G?.48-.14*j(d/2e4,0,1):.56,.24,.72),oe=j((G?.35:.46)*(1-.76*ie),.09,.75),X=r.bondClass===`ionic-eutectic-salt`?.0082:j(s.reduce((e,t)=>e+t.x*t.c.viscLiquidPaS,0),3e-4,.05),se=j(s.reduce((e,t)=>e+t.x*t.c.surfaceTensionNM,0),.04,2.5),ce=Object.freeze({schema:S,engineeringId:r.id,key:r.formula,lookupKey:r.id.toLowerCase(),formula:r.formula,name:r.name,family:s.length===1?s[0].c.isElement?`element`:`compound`:`engineering-alloy`,bondClass:r.bondClass,crystalStructure:E.c.crystalStructure,molarMassKgMol:Number(c.toFixed(6)),rhoSolid:Number(d.toFixed(1)),rhoLiquid:Number(f.toFixed(1)),bulkModulusPa:v,shearModulusPa:b,youngsModulusPa:x,youngsGPa:Number((x*1e-9).toFixed(2)),poissonRatio:Number(w.toFixed(3)),pughRatio:Number(K.toFixed(3)),isDuctile:K>=1.75,isMetal:G,cohesiveEv:Number(J.toFixed(3)),yieldMPa:Number(k.toFixed(1)),meltTempK:Number(P.toFixed(1)),boilTempK:Number(z.toFixed(1)),cpJKgK:Number(A.toFixed(1)),thermalCondWMK:Number(N.toFixed(2)),latentHeatFusionJKg:Number(B.toFixed(0)),viscLiquidPaS:Number(X.toFixed(5)),surfaceTensionNM:Number(se.toFixed(4)),debyeTempK:Number(V.toFixed(1)),tc0K:U.tc0K,bc2T:U.bc2T,electricalConductivitySPerM:M,electricalResistivityOhmM:H,staticDielectricConstant:s.reduce((e,t)=>e+t.x*t.c.staticDielectricConstant,0),magneticSusceptibilitySi:s.reduce((e,t)=>e+t.x*t.c.magneticSusceptibilitySi,0),relativePermeability:Math.max(1e-4,1+s.reduce((e,t)=>e+t.x*t.c.magneticSusceptibilitySi,0)),magneticPhase:E.c.magneticPhase,curieOrNeelTempK:E.c.curieOrNeelTempK,youngsEffNorm:Number(Y.toFixed(4)),fractureStressNorm:Number(ne.toFixed(4)),yieldStressNorm:Number(re.toFixed(4)),druckerPragerMu:G?.14:.52,contactAngleCos:G?.38:r.bondClass===`graphite-semimetal`?-.45:.52,gruneisenGamma:Number(q.gamma0.toFixed(3)),hugoniotSlopeS:Number(q.s.toFixed(3)),bulkSoundSpeedMS:Number(q.c0.toFixed(1)),restitution:Number(ae.toFixed(3)),frictionMu:Number(oe.toFixed(3)),albedoLinear:Object.freeze(W.albedoLinear),f0Rgb:Object.freeze(W.f0Rgb),nRgb:Object.freeze(W.nRgb),kRgb:Object.freeze(W.kRgb),metallic:Number(W.metallic.toFixed(3)),roughness:Number(W.roughness.toFixed(3)),ior:Number(W.ior.toFixed(3)),transmission:Number(W.transmission.toFixed(3)),pbrSource:W.pbrSource,constituents:Object.freeze(s.map(e=>Object.freeze({key:e.c.key,moleFrac:Number(e.x.toFixed(4)),massFrac:Number(e.w.toFixed(4))}))),derivationLaw:`vegard-vrh-fleischer-nordheim-wf-mcmillan-cie1931`,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,source:`ulg-gate1-2-homogenized-engineering-material`,scientificValidation:!1});return n||I.set(i,ce),ce}function B(e){let t=Array.isArray(e)?e:[],n=new Float32Array(Math.max(1,t.length)*8);for(let e=0;e<t.length;e+=1){let r=typeof t[e]==`object`&&t[e]?.albedoLinear?t[e]:z(t[e]),i=e*8;n[i+0]=Number(r.albedoLinear[0]),n[i+1]=Number(r.albedoLinear[1]),n[i+2]=Number(r.albedoLinear[2]),n[i+3]=Number(r.roughness),n[i+4]=Number(r.f0Rgb[0]),n[i+5]=Number(r.f0Rgb[1]),n[i+6]=Number(r.f0Rgb[2]),n[i+7]=Number(r.metallic)}return n}function V({shape:e=`cylinder`,materialId:t=`Fe97Ni3`,radiusM:n=.5,innerRadiusM:r=0,lengthM:i=1,widthM:a=.2,heightM:o=.2,fillFactor:s=1,count:c=1}={}){let l=z(t),u=l.rhoSolid,d=Math.max(1,Number(c)||1),f=j(Number(s)||1,.05,1),p=0,m=0,h=0;if(e===`cylinder`||e===`ring`){let e=Math.max(.001,Number(n)||.5),t=j(Number(r)||0,0,e*.99),a=Math.max(.001,Number(i)||1);p=Math.PI*(e*e-t*t)*a*f;let o=p*u;m=.5*o*(e*e+t*t),h=.25*o*(e*e+t*t)+1/12*o*a*a}else{let e=Math.max(.001,Number(i)||1),t=Math.max(.001,Number(a)||.2),n=Math.max(.001,Number(o)||.2);p=e*t*n*f;let r=p*u;m=1/12*r*(t*t+n*n),h=1/12*r*(e*e+n*n)}return Object.freeze({materialId:l.engineeringId,rhoSolidKgM3:u,volumeM3:p*d,massKg:p*u*d,iAxisKgM2:m*d,iTransKgM2:h*d})}function H(){let e=i(`H2O`,373.15,101325),t=s(`H2O`).molarMassKgMol,n=C/Math.max(1e-4,t);return Object.freeze({molarMassKgMol:t,rSteamJKgK:Number(n.toFixed(3)),tBoil1AtmK:e.tBoilK,tCritK:e.tCritK,tTripleK:e.tTripleK,pTriplePa:e.pTriplePa,latentHeatVap1AtmJPerKg:e.latentHeatVapJPerKg,cpLiquidJKgK:e.cpJPerKgK,source:e.source})}var U=`peercompute.ulg.convex-solid.v1`,W=Object.freeze({EXTERIOR:0,INNER_CAVITY:1,END_NEG:2,END_POS:3,FIXED_SUPPORT:4,PORT_WALL:5});function G(e){let t=Number(e?.[0])||0,n=Number(e?.[1])||0,r=Number(e?.[2])||0,i=Number.isFinite(Number(e?.[3]))?Number(e[3]):1,a=Math.hypot(t,n,r,i)||1;return Object.freeze([t/a,n/a,r/a,i/a])}function K(e,t){let[n,r,i]=e,[a,o,s,c]=t,l=2*(o*i-s*r),u=2*(s*n-a*i),d=2*(a*r-o*n);return[n+c*l+(o*d-s*u),r+c*u+(s*l-a*d),i+c*d+(a*u-o*l)]}function q(e,t){return K(e,[-t[0],-t[1],-t[2],t[3]])}function J(e,t,n,r){let i=e.transform;return q([t-i.position[0],n-i.position[1],r-i.position[2]],i.quaternion)}function Y(e,t,n,r){let i=e.transform,a=K([t,n,r],i.quaternion);return[a[0]+i.position[0],a[1]+i.position[1],a[2]+i.position[2]]}function te(n=`Fe97Ni3`){let r=z(n),i=Math.max(50,Number(r.rhoSolid)||7850),a=Math.max(1e7,Number(r.youngsModulusPa)||2e11),o=Math.max(4e6,Math.min(a*.495,Number(r.shearModulusPa)||a/2.6)),s=Math.max(.05,Math.min(.46,Number.isFinite(r.poissonRatio)?r.poissonRatio:a/(2*o)-1)),c=Math.max(1e7,Number.isFinite(r.bulkModulusPa)?r.bulkModulusPa:a/(3*(1-2*s))),l=a/(2*(1+s)),u=a*s/((1+s)*(1-2*s)),d=Math.max(120,Number(r.cpJKgK)||460),f=Math.max(.05,Number(r.thermalCondWMK)||45),p=Math.max(250,Number(r.meltTempK)||1750),m=Math.max(p+20,Number(r.boilTempK)||3e3),h=Math.max(1,Number(r.yieldMPa)||250),g=r.metallic>.5?1.65:1.05,_=Math.max(1e-6,Math.min(6e-5,g*i*d/(3*c))),v=Math.sqrt((u+2*l)/i),y=Math.sqrt(l/i),b=f/(i*d),x=t({schema:U,materialId:r.id,formula:r.formula,rho:i,E:a,nu:s,yieldMPa:h,cp:d,kTherm:f,meltTempK:p});return Object.freeze({materialId:r.id,formula:r.formula,name:r.name,rhoSolid:i,youngsModulusPa:a,youngsGPa:a*1e-9,shearModulusPa:l,bulkModulusPa:c,lameLambdaPa:u,lameMuPa:l,poissonRatio:s,yieldMPa:h,yieldPa:h*1e6,cpJKgK:d,thermalCondWMK:f,thermalDiffusivityM2S:b,alphaLinearPerK:_,meltTempK:p,boilTempK:m,pWaveSpeedMs:v,sWaveSpeedMs:y,frictionMu:Number(r.frictionMu)||.3,albedoLinear:r.albedoLinear,f0Rgb:r.f0Rgb,metallic:r.metallic,roughness:r.roughness,closureHash:x,accuracyTier:r.accuracyTier||e.TIER_2_REPRESENTATIVE_EFFECTIVE,source:r.source||`ulg-gate1-2-homogenized`,scientificValidation:!1})}function ne(e,t,n,r){let i=-1/0,a=0,o=1,s=0,c=0;for(let l=0;l<e.length;l+=1){let u=e[l],d=u.n[0]*t+u.n[1]*n+u.n[2]*r-u.d;d>i&&(i=d,a=u.n[0],o=u.n[1],s=u.n[2],c=l)}return{sdf:i,normal:[a,o,s],planeIndex:c,faceTag:e[c]?.faceTag??W.EXTERIOR}}function re(e,t=1e-6){let n=e.length,r=[];for(let i=0;i<n;i+=1){let[a,o,s]=e[i].n,c=e[i].d;for(let l=i+1;l<n;l+=1){let[i,u,d]=e[l].n,f=e[l].d,p=o*d-s*u,m=s*i-a*d,h=a*u-o*i;if(!(p*p+m*m+h*h<1e-12))for(let g=l+1;g<n;g+=1){let[l,_,v]=e[g].n,y=e[g].d,b=l*p+_*m+v*h;if(Math.abs(b)<1e-10)continue;let x=u*v-d*_,S=d*l-i*v,C=i*_-u*l,w=_*s-v*o,T=v*a-l*s,E=l*o-_*a,D=1/b,O=(c*x+f*w+y*p)*D,k=(c*S+f*T+y*m)*D,A=(c*C+f*E+y*h)*D,j=!0;for(let r=0;r<n;r+=1){let n=e[r];if(n.n[0]*O+n.n[1]*k+n.n[2]*A-n.d>t){j=!1;break}}if(!j)continue;let M=!1;for(let e=0;e<r.length;e+=1){let t=r[e];if(Math.hypot(O-t[0],k-t[1],A-t[2])<1e-5){M=!0;break}}M||r.push([O,k,A])}}}return r}function ie(e,t=null){if(e&&e.length>=4){let t=1/0,n=1/0,r=1/0,i=-1/0,a=-1/0,o=-1/0;for(let[s,c,l]of e)s<t&&(t=s),s>i&&(i=s),c<n&&(n=c),c>a&&(a=c),l<r&&(r=l),l>o&&(o=l);return{min:Object.freeze([t,n,r]),max:Object.freeze([i,a,o])}}return t||{min:Object.freeze([-.5,-.5,-.5]),max:Object.freeze([.5,.5,.5])}}function ae(e,t=0){if(!Array.isArray(e)||e.length<4)throw TypeError(`Convex polytope requires at least 4 bounding half-space planes`);return Object.freeze(e.map(e=>{let n=e.n||e.normal||[0,1,0],r=Math.hypot(n[0],n[1],n[2])||1,i=Object.freeze([n[0]/r,n[1]/r,n[2]/r]),a=Number(e.d??e.offset??0)/r,o=Number.isFinite(Number(e.wallThicknessM))?Math.max(0,Number(e.wallThicknessM)):t;return Object.freeze({n:i,d:a,faceTag:Number.isInteger(e.faceTag)?e.faceTag:W.EXTERIOR,wallThicknessM:o})}))}function oe(e,t,n,r){let i=[];for(let a of e){let e=a.faceTag===W.END_NEG||a.faceTag===W.END_POS;if(e&&r)i.push(Object.freeze({n:a.n,d:a.d+Math.max(.05,t*2),faceTag:W.INNER_CAVITY,wallThicknessM:0}));else{let r=e?Number.isFinite(n)?Math.max(0,n):t:a.wallThicknessM>0?a.wallThicknessM:t;i.push(Object.freeze({n:a.n,d:a.d-r,faceTag:W.INNER_CAVITY,wallThicknessM:0}))}}return Object.freeze(i)}function X(e,t,n,r,{inLocalSpace:i=!1}={}){let[a,o,s]=i?[t,n,r]:J(e,t,n,r),c=ne(e.outerPlanes,a,o,s),l=c.sdf,u=c.normal,d=c.faceTag,f=1/0,p=!1,m=!1,h=e.cavities;for(let e=0;e<h.length;e+=1){let t=ne(h[e].planes,a,o,s);t.sdf<f&&(f=t.sdf);let n=-t.sdf;n>l&&(l=n,u=[-t.normal[0],-t.normal[1],-t.normal[2]],d=W.INNER_CAVITY),t.sdf<0&&c.sdf<=0&&(p=!0)}let g=e.ports;for(let e=0;e<g.length;e+=1){let t=ne(g[e].planes,a,o,s),n=-t.sdf;n>l&&(l=n,u=[-t.normal[0],-t.normal[1],-t.normal[2]],d=W.PORT_WALL),t.sdf<0&&c.sdf<=0&&(m=!0)}let _=i?u:K(u,e.transform.quaternion),v=l<=0?`solid-wall`:m?`port-opening`:p?`hollow-cavity`:`exterior`;return{sdf:l,sdfOuter:c.sdf,sdfInner:f,inSolid:l<=0,inCavity:l>0&&p&&!m,inPort:l>0&&m,region:v,faceTag:d,normal:_}}function se(e,{sampleResolution:t=22}={}){let n=e.material,r=e.geometryMeta;if(!(e.ports.length>0||e.cavities.length>+!!e.isHollow)&&r){if(r.kind===`cylinder`){let t=r.radius,i=r.length,a=Math.PI*t*t*i,o=0;if(e.isHollow&&r.wallThicknessM>0){let e=Math.max(0,t-r.wallThicknessM),n=r.openEnds?0:Number.isFinite(r.endWallThicknessM)?r.endWallThicknessM:r.wallThicknessM,a=Math.max(0,i-2*n);o=Math.PI*e*e*a}let s=Math.max(1e-9,a-o),c=s*n.rhoSolid,l=e.isHollow?Math.max(0,t-r.wallThicknessM):0,u=r.openEnds?0:Number.isFinite(r.endWallThicknessM)?r.endWallThicknessM:r.wallThicknessM,d=Math.max(0,i-2*u),f=.5*(a*n.rhoSolid)*t*t,p=.5*(o*n.rhoSolid)*l*l,m=Math.max(1e-9,f-p),h=a*n.rhoSolid*(3*t*t+i*i)/12,g=o*n.rhoSolid*(3*l*l+d*d)/12,_=Math.max(1e-9,h-g),v=r.axis===`x`?[m,_,_]:r.axis===`y`?[_,m,_]:[_,_,m];return Object.freeze({outerVolumeM3:a,cavityVolumeM3:o,solidVolumeM3:s,massKg:c,centerOfMassLocal:Object.freeze([0,0,0]),inertiaDiagKgM2:Object.freeze(v),method:`exact-analytical`})}if(r.kind===`box`){let[t,i,a]=r.halfExtents,o=8*t*i*a,s=0,c=0,l=0,u=0;if(e.isHollow&&r.wallThicknessM>0){let e=r.wallThicknessM,n=Number.isFinite(r.endWallThicknessM)?r.endWallThicknessM:e;c=Math.max(0,t-(r.openEnds?0:n)),l=Math.max(0,i-e),u=Math.max(0,a-e),s=8*c*l*u}let d=Math.max(1e-9,o-s),f=d*n.rhoSolid,p=o*n.rhoSolid,m=s*n.rhoSolid,h=Math.max(1e-9,(p*(4*i*i+4*a*a)-m*(4*l*l+4*u*u))/12),g=Math.max(1e-9,(p*(4*t*t+4*a*a)-m*(4*c*c+4*u*u))/12),_=Math.max(1e-9,(p*(4*t*t+4*i*i)-m*(4*c*c+4*l*l))/12);return Object.freeze({outerVolumeM3:o,cavityVolumeM3:s,solidVolumeM3:d,massKg:f,centerOfMassLocal:Object.freeze([0,0,0]),inertiaDiagKgM2:Object.freeze([h,g,_]),method:`exact-analytical`})}}let{min:i,max:a}=e.localBounds,o=Math.max(10,Math.min(48,Math.trunc(t))),s=(a[0]-i[0])/o,c=(a[1]-i[1])/o,l=(a[2]-i[2])/o,u=s*c*l,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0;for(let t=0;t<o;t+=1){let n=i[0]+(t+.5)*s;for(let t=0;t<o;t+=1){let r=i[1]+(t+.5)*c;for(let t=0;t<o;t+=1){let a=i[2]+(t+.5)*l,o=X(e,n,r,a,{inLocalSpace:!0});o.sdfOuter<=0&&(d+=u),o.inSolid?(f+=u,m+=n*u,h+=r*u,g+=a*u,_+=(r*r+a*a)*u,v+=(n*n+a*a)*u,y+=(n*n+r*r)*u):o.inCavity&&(p+=u)}}}let b=Math.max(1e-9,f),x=m/b,S=h/b,C=g/b,w=b*n.rhoSolid,T=Math.max(1e-9,n.rhoSolid*(_-b*(S*S+C*C))),E=Math.max(1e-9,n.rhoSolid*(v-b*(x*x+C*C))),D=Math.max(1e-9,n.rhoSolid*(y-b*(x*x+S*S)));return Object.freeze({outerVolumeM3:d,cavityVolumeM3:p,solidVolumeM3:b,massKg:w,centerOfMassLocal:Object.freeze([x,S,C]),inertiaDiagKgM2:Object.freeze([T,E,D]),method:`voxel-quadrature`})}function ce({id:e=`convex-solid`,kind:t=`polyhedron`,planes:n,materialId:r=`Fe97Ni3`,wallThicknessM:i=0,endWallThicknessM:a=void 0,openEnds:o=!1,cavities:s=[],ports:c=[],transform:l={},isStatic:u=!0,initialTempK:d=300,geometryMeta:f=null,fallbackBounds:p=null}={}){let m=Math.max(0,Number(i)||0),h=a===void 0?void 0:Math.max(0,Number(a)),g=ae(n,m),_=te(r),v=ie(g.length<=28?re(g):[],p),y=[];if(m>0){let t=oe(g,m,h,!!o);y.push(Object.freeze({id:`${e}-shell-cavity`,planes:t,fromWallThickness:!0,wallThicknessM:m,endWallThicknessM:h??m,openEnds:!!o}))}for(let t=0;t<(s||[]).length;t+=1){let n=s[t],r=ae(n.planes||n.outerPlanes||n,0);y.push(Object.freeze({id:n.id||`${e}-cavity-${t}`,planes:r,fromWallThickness:!1}))}let b=(c||[]).map((t,n)=>Object.freeze({id:t.id||`${e}-port-${n}`,planes:ae(t.planes||t.outerPlanes||t,0)})),x=l.position||[0,0,0],S=Object.freeze({position:Object.freeze([Number(x[0])||0,Number(x[1])||0,Number(x[2])||0]),quaternion:G(l.quaternion)}),C={schema:U,id:String(e),kind:String(t),materialId:_.materialId,material:_,isHollow:y.length>0,wallThicknessM:m,endWallThicknessM:h??m,openEnds:!!o,isStatic:!!u,initialTempK:Math.max(2.7,Number(d)||300),transform:S,outerPlanes:g,cavities:Object.freeze(y),ports:Object.freeze(b),localBounds:v,geometryMeta:f?Object.freeze({...f,kind:t,wallThicknessM:m,endWallThicknessM:h??m,openEnds:!!o}):null};return C.massProperties=se(C),Object.freeze(C)}function le({id:e=`convex-cylinder`,radius:t=.5,length:n=2,axis:r=`x`,segments:i=16,materialId:a=`Fe97Ni3`,wallThicknessM:o=0,endWallThicknessM:s=void 0,openEnds:c=!1,cavities:l=[],ports:u=[],transform:d={},isStatic:f=!0,initialTempK:p=300}={}){let m=Math.max(1e-4,Number(t)||.5),h=Math.max(1e-4,Number(n)||2),g=.5*h,_=Math.max(6,Math.min(32,Math.trunc(i))),v=r===`y`||r===`z`?r:`x`,y=[];v===`x`?(y.push({n:[-1,0,0],d:g,faceTag:W.END_NEG}),y.push({n:[1,0,0],d:g,faceTag:W.END_POS})):v===`y`?(y.push({n:[0,-1,0],d:g,faceTag:W.END_NEG}),y.push({n:[0,1,0],d:g,faceTag:W.END_POS})):(y.push({n:[0,0,-1],d:g,faceTag:W.END_NEG}),y.push({n:[0,0,1],d:g,faceTag:W.END_POS}));for(let e=0;e<_;e+=1){let t=e/_*Math.PI*2,n=Math.cos(t),r=Math.sin(t),i=v===`x`?[0,n,r]:v===`y`?[n,0,r]:[n,r,0];y.push({n:i,d:m,faceTag:W.EXTERIOR})}let b=m/Math.cos(Math.PI/_),x=v===`x`?{min:Object.freeze([-g,-b,-b]),max:Object.freeze([g,b,b])}:v===`y`?{min:Object.freeze([-b,-g,-b]),max:Object.freeze([b,g,b])}:{min:Object.freeze([-b,-b,-g]),max:Object.freeze([b,b,g])};return ce({id:e,kind:`cylinder`,planes:y,materialId:a,wallThicknessM:o,endWallThicknessM:s,openEnds:c,cavities:l,ports:u,transform:d,isStatic:f,initialTempK:p,geometryMeta:{radius:m,length:h,axis:v,segments:_},fallbackBounds:x})}var ue=`peercompute.ulg.convex-solid-fea-gpu.v1`,de=Object.freeze({id:`convex-solid-fea-gpu`,lawNodeId:`law:convex-solid-fea-gpu`,orderConstraint:`after:material-closure-resolution`,adapterMode:f.COUPLED_CONTINUUM_SOLID,spatialAuthority:u.CANONICAL_SS_EPOCH,reads:Object.freeze([`fea-nodes`,`fea-tets`,`fea-boundary-tris`,`ulg-material-bundle`]),writes:Object.freeze([`fea-nodes`,`fea-tet-stress`]),accumulates:Object.freeze([`fea-pcg-residuals`,`fea-telemetry-summary`]),conservedQuantities:Object.freeze([`linear-momentum`,`thermal-energy`]),validityDomain:Object.freeze({temperatureK:[4,4500],maxEngineeringStrain:.25}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.001,100]),fundamentalLaws:Object.freeze([`3d-linear-tetrahedral-galerkin-thermo-elasticity`,`matrix-free-block-jacobi-pcg-equilibrium`,`isotropic-lame-cauchy-stress-and-von-mises-yield`,`gruneisen-thermal-expansion-strain`,`3d-galerkin-fourier-heat-conduction`,`cavity-pressure-surface-traction-and-stefan-boltzmann-boundary`])});function fe(e,t,n,r){let i=t[0]-e[0],a=t[1]-e[1],o=t[2]-e[2],s=n[0]-e[0],c=n[1]-e[1],l=n[2]-e[2],u=r[0]-e[0],d=r[1]-e[1],f=r[2]-e[2];return i*(c*f-l*d)-a*(s*f-l*u)+o*(s*d-c*u)}function Z(e,t,n){let r=e[0],i=t[0],a=n[0],o=e[1],s=t[1],c=n[1],l=e[2],u=t[2],d=n[2],f=d*s-c*u,p=-d*o+c*l,m=u*o-s*l,h=r*f+i*p+a*m;if(!Number.isFinite(h)||Math.abs(h)<1e-18)return null;let g=1/h;return{det:h,row0:[f*g,(-d*i+a*u)*g,(c*i-a*s)*g],row1:[p*g,(d*r-a*l)*g,(-c*r+a*o)*g],row2:[m*g,(-u*r+i*l)*g,(s*r-i*o)*g]}}function pe(e,t,n,r,i,a,o){let s=(o&1)!=0,c=(o&2)!=0,l=(o&4)!=0,u=s?1:Math.max(1e-6,e),d=c?1:Math.max(1e-6,r),f=l?1:Math.max(1e-6,a),p=s||c?0:t,m=s||l?0:n,h=c||l?0:i,g=Z([u,p,m],[p,d,h],[m,h,f]);return g?[[s?0:g.row0[0],s||c?0:g.row0[1],s||l?0:g.row0[2]],[s||c?0:g.row1[0],c?0:g.row1[1],c||l?0:g.row1[2]],[s||l?0:g.row2[0],c||l?0:g.row2[1],l?0:g.row2[2]]]:[[s?0:1/u,0,0],[0,c?0:1/d,0],[0,0,l?0:1/f]]}var Q=Object.freeze([[0,1,3,4],[1,2,3,6],[4,5,6,1],[4,6,7,3],[1,3,4,6]]),me=Object.freeze([[0,1,2,5],[0,2,3,7],[0,4,5,7],[2,5,6,7],[0,2,5,7]]);function he(e,{radialLayers:t=2,axialDivs:n=8,circumferentialDivs:r=24,gridDivs:i=10,boundaryMode:a=`vessel-symmetric`}={}){let o=[],s=[],c=[],l=e.geometryMeta,u=(e.ports?.length||0)>0,d=(e.cavities?.length||0)>+!!e.isHollow,f=(e,t,n,r)=>{let i=o[e],a=o[t],c=o[n],l=o[r],u=fe(i,a,c,l);Math.abs(u)<1e-12||(u>0?s.push([e,t,n,r]):s.push([e,t,r,n]))},p=(e,t,n,r,i,a)=>{let s=(e,t,n)=>{let r=o[e],s=o[t],l=o[n],u=[s[0]-r[0],s[1]-r[1],s[2]-r[2]],d=[l[0]-r[0],l[1]-r[1],l[2]-r[2]],f=u[1]*d[2]-u[2]*d[1],p=u[2]*d[0]-u[0]*d[2],m=u[0]*d[1]-u[1]*d[0],h=Math.hypot(f,p,m);h<1e-12||(f/=h,p/=h,m/=h,f*a[0]+p*a[1]+m*a[2]<0?(f=-f,p=-p,m=-m,c.push({i0:e,i1:n,i2:t,faceTag:i,area:.5*h,normalLocal:[f,p,m]})):c.push({i0:e,i1:t,i2:n,faceTag:i,area:.5*h,normalLocal:[f,p,m]}))};s(e,t,n),s(e,n,r)},m=(e,t,n,r)=>e===`x`?[t,n,r]:e===`y`?[n,t,r]:[n,r,t];if(l&&(l.kind===`cylinder`||l.kind===`frustum`)&&e.isHollow&&l.wallThicknessM>0&&!d){let i=l.axis||`x`,a=l.length,s=.5*a,c=Math.max(8,Math.min(48,Math.round(r/4)*4)),d=Math.max(2,Math.min(32,Math.round(n/2)*2)),h=Math.max(1,Math.min(6,Math.trunc(t))),g=l.kind===`frustum`?l.r0:l.radius,_=l.kind===`frustum`?l.r1:l.radius,v=Math.min(Math.min(g,_)*.85,l.wallThicknessM),y=(e,t,n)=>e*((h+1)*c)+t*c+(n%c+c)%c;for(let e=0;e<=d;e+=1){let t=e/d,n=-s+t*a,r=g+(_-g)*t,l=Math.max(1e-4,r-v);for(let e=0;e<=h;e+=1){let t=e/h,a=l+(r-l)*t;for(let e=0;e<c;e+=1){let t=e/c*Math.PI*2;o.push(m(i,n,a*Math.cos(t),a*Math.sin(t)))}}}for(let t=0;t<d;t+=1)for(let n=0;n<h;n+=1)for(let r=0;r<c;r+=1){let a=(r+1)%c,s=[y(t,n,r),y(t+1,n,r),y(t+1,n+1,r),y(t,n+1,r),y(t,n,a),y(t+1,n,a),y(t+1,n+1,a),y(t,n+1,a)];if(u){let t=0,n=0,r=0;for(let e of s)t+=o[e][0],n+=o[e][1],r+=o[e][2];if(X(e,t/8,n/8,r/8,{inLocalSpace:!0}).inPort)continue}let l=t+n+r&1?me:Q;for(let[e,t,n,r]of l)f(s[e],s[t],s[n],s[r]);let g=(r+.5)/c*Math.PI*2,_=m(i,0,Math.cos(g),Math.sin(g));n===0&&p(s[0],s[1],s[5],s[4],W.INNER_CAVITY,[-_[0],-_[1],-_[2]]),n===h-1&&p(s[3],s[2],s[6],s[7],W.EXTERIOR,_),t===0&&p(s[0],s[3],s[7],s[4],W.END_NEG,m(i,-1,0,0)),t===d-1&&p(s[1],s[2],s[6],s[5],W.END_POS,m(i,1,0,0))}}else{let{min:t,max:n}=e.localBounds,r=Math.max(1e-4,n[0]-t[0]),a=Math.max(1e-4,n[1]-t[1]),s=Math.max(1e-4,n[2]-t[2]),c=Math.max(4,Math.min(20,Math.trunc(i))),l=Math.max(r,a,s),u=Math.max(4,Math.min(24,Math.round(r/l*c))),d=Math.max(4,Math.min(24,Math.round(a/l*c))),m=Math.max(4,Math.min(24,Math.round(s/l*c))),h=r/u,g=a/d,_=s/m,v=new Uint8Array(u*d*m),y=(e,t,n)=>(e*d+t)*m+n;for(let n=0;n<u;n+=1){let r=t[0]+(n+.5)*h;for(let i=0;i<d;i+=1){let a=t[1]+(i+.5)*g;for(let o=0;o<m;o+=1)X(e,r,a,t[2]+(o+.5)*_,{inLocalSpace:!0}).inSolid&&(v[y(n,i,o)]=1)}}let b=new Int32Array((u+1)*(d+1)*(m+1)).fill(-1),x=(e,t,n)=>(e*(d+1)+t)*(m+1)+n,S=(e,n,r)=>{let i=x(e,n,r);if(b[i]>=0)return b[i];let a=o.length;return o.push([t[0]+e*h,t[1]+n*g,t[2]+r*_]),b[i]=a,a},C=(e,t,n)=>e<0||e>=u||t<0||t>=d||n<0||n>=m||v[y(e,t,n)]===0;for(let n=0;n<u;n+=1)for(let r=0;r<d;r+=1)for(let i=0;i<m;i+=1){if(!v[y(n,r,i)])continue;let a=[S(n,r,i),S(n+1,r,i),S(n+1,r+1,i),S(n,r+1,i),S(n,r,i+1),S(n+1,r,i+1),S(n+1,r+1,i+1),S(n,r+1,i+1)],o=n+r+i&1?me:Q;for(let[e,t,n,r]of o)f(a[e],a[t],a[n],a[r]);let s=t[0]+(n+.5)*h,c=t[1]+(r+.5)*g,l=t[2]+(i+.5)*_,u=(t,n,r,i,a,o,u,d)=>{if(!C(t,n,r))return;let f=X(e,s+d[0]*h*.65,c+d[1]*g*.65,l+d[2]*_*.65,{inLocalSpace:!0});p(i,a,o,u,f.inCavity?W.INNER_CAVITY:f.inPort?W.PORT_WALL:W.EXTERIOR,d)};u(n-1,r,i,a[0],a[3],a[7],a[4],[-1,0,0]),u(n+1,r,i,a[1],a[2],a[6],a[5],[1,0,0]),u(n,r-1,i,a[0],a[1],a[5],a[4],[0,-1,0]),u(n,r+1,i,a[3],a[2],a[6],a[7],[0,1,0]),u(n,r,i-1,a[0],a[1],a[2],a[3],[0,0,-1]),u(n,r,i+1,a[4],a[5],a[6],a[7],[0,0,1])}}let h=o.length,g=s.length,_=c.length;if(h<4||g<1)throw Error(`Failed to tetrahedralize convex solid "${e.id}" (nodes=${h}, tets=${g})`);let v=e.material,y=o.map(([t,n,r])=>Y(e,t,n,r)),b=new Float32Array(h),x=new Float64Array(h*6),S=new Uint32Array(g*4),C=new Float32Array(g*12),w=Array.from({length:h},()=>[]),T=Array.from({length:h},()=>[]),E=v.lameLambdaPa,D=v.lameMuPa,O=0,k=1/0;for(let e=0;e<g;e+=1){let[t,n,r,i]=s[e];S[e*4+0]=t,S[e*4+1]=n,S[e*4+2]=r,S[e*4+3]=i,w[t].push(e<<2|0),w[n].push(e<<2|1),w[r].push(e<<2|2),w[i].push(e<<2|3);let a=y[t],o=y[n],c=y[r],l=y[i],u=[o[0]-a[0],o[1]-a[1],o[2]-a[2]],d=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],f=[l[0]-a[0],l[1]-a[1],l[2]-a[2]],p=Z(u,d,f),m=Math.max(1e-12,Math.abs(p?.det||0)/6);O+=m;let h=p?p.row0:[0,0,0],g=p?p.row1:[0,0,0],_=p?p.row2:[0,0,0],T=[-(h[0]+g[0]+_[0]),-(h[1]+g[1]+_[1]),-(h[2]+g[2]+_[2])];C[e*12+0]=h[0],C[e*12+1]=h[1],C[e*12+2]=h[2],C[e*12+3]=m,C[e*12+4]=g[0],C[e*12+5]=g[1],C[e*12+6]=g[2],C[e*12+7]=0,C[e*12+8]=_[0],C[e*12+9]=_[1],C[e*12+10]=_[2],C[e*12+11]=0;let A=.25*v.rhoSolid*m;b[t]+=A,b[n]+=A,b[r]+=A,b[i]+=A;let j=[[t,T],[n,h],[r,g],[i,_]];for(let[e,t]of j){let n=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],r=e*6,i=E+D;x[r+0]+=m*(D*n+i*t[0]*t[0]),x[r+1]+=m*(i*t[0]*t[1]),x[r+2]+=m*(i*t[0]*t[2]),x[r+3]+=m*(D*n+i*t[1]*t[1]),x[r+4]+=m*(i*t[1]*t[2]),x[r+5]+=m*(D*n+i*t[2]*t[2])}let M=Math.min(Math.hypot(u[0],u[1],u[2]),Math.hypot(d[0],d[1],d[2]),Math.hypot(f[0],f[1],f[2]));M>1e-6&&M<k&&(k=M)}let A=new Uint32Array(h),{min:j,max:M}=e.localBounds,N=Math.max(1e-4,M[0]-j[0]),P=Math.max(1e-4,M[1]-j[1]),F=Math.max(1e-4,M[2]-j[2]),I=l?.axis||`x`;if(a===`cantilever-neg-end`){let e=.04*(I===`x`?N:I===`y`?P:F);for(let t=0;t<h;t+=1){let n=o[t];(I===`x`?n[0]:I===`y`?n[1]:n[2])<=(I===`x`?j[0]:I===`y`?j[1]:j[2])+e&&(A[t]=7)}}else if(a===`both-ends-fixed`){let e=.04*(I===`x`?N:I===`y`?P:F);for(let t=0;t<h;t+=1){let n=o[t],r=I===`x`?n[0]:I===`y`?n[1]:n[2],i=I===`x`?j[0]:I===`y`?j[1]:j[2],a=I===`x`?M[0]:I===`y`?M[1]:M[2];(r<=i+e||r>=a-e)&&(A[t]=7)}}else if(a===`base-fixed`){let e=.05*P;for(let t=0;t<h;t+=1)o[t][1]<=j[1]+e&&(A[t]=7)}else{let e=I===`x`?1:I===`y`?2:4,t=I===`x`?2:1,n=I===`z`?2:4,r=I===`x`?N:I===`y`?P:F,i=I===`x`?Math.max(P,F):I===`y`?Math.max(N,F):Math.max(N,P),a=I===`x`?.5*(j[0]+M[0]):I===`y`?.5*(j[1]+M[1]):.5*(j[2]+M[2]),s=1/0;for(let e=0;e<h;e+=1){let t=o[e],n=I===`x`?t[0]:I===`y`?t[1]:t[2],r=Math.abs(n-a);r<s&&(s=r)}let c=s+.001*r,l=[],u=1/0,d=1/0;for(let e=0;e<h;e+=1){let t=o[e],n=I===`x`?t[0]:I===`y`?t[1]:t[2];if(Math.abs(n-a)<=c){l.push(e);let n=I===`x`?t[1]:t[0],r=I===`z`?t[1]:t[2];Math.abs(r)<u&&(u=Math.abs(r)),Math.abs(n)<d&&(d=Math.abs(n))}}let f=.001*i;for(let r of l){let i=o[r],a=I===`x`?i[1]:i[0],s=I===`z`?i[1]:i[2];A[r]|=e,Math.abs(s)<=u+f&&(A[r]|=n),Math.abs(a)<=d+f&&(A[r]|=t)}}let L=new Uint32Array(Math.max(1,_)*4),R=new Float32Array(Math.max(1,_)*4),ee=new Uint32Array(Math.max(1,_)),z=0,B=0;for(let e=0;e<_;e+=1){let t=c[e];T[t.i0].push(e),T[t.i1].push(e),T[t.i2].push(e);let n=0,r=w[t.i0];for(let e=0;e<r.length;e+=1){let i=r[e]>>>2,a=S[i*4+0],o=S[i*4+1],s=S[i*4+2],c=S[i*4+3],l=a===t.i1||o===t.i1||s===t.i1||c===t.i1,u=a===t.i2||o===t.i2||s===t.i2||c===t.i2;if(l&&u){n=i;break}}ee[e]=n;let i=y[t.i0],a=y[t.i1],o=y[t.i2],s=[a[0]-i[0],a[1]-i[1],a[2]-i[2]],l=[o[0]-i[0],o[1]-i[1],o[2]-i[2]],u=s[1]*l[2]-s[2]*l[1],d=s[2]*l[0]-s[0]*l[2],f=s[0]*l[1]-s[1]*l[0],p=Math.hypot(u,d,f)||1;u/=p,d/=p,f/=p,L[e*4+0]=t.i0,L[e*4+1]=t.i1,L[e*4+2]=t.i2,L[e*4+3]=t.faceTag,R[e*4+0]=u,R[e*4+1]=d,R[e*4+2]=f,R[e*4+3]=t.area,t.faceTag===W.INNER_CAVITY&&(z+=1),t.faceTag===W.EXTERIOR&&(B+=1)}let V=new Uint32Array(h+1),H=0;for(let e=0;e<h;e+=1)V[e]=H,H+=w[e].length;V[h]=H;let U=new Uint32Array(Math.max(1,H));for(let e=0;e<h;e+=1){let t=V[e],n=w[e];for(let e=0;e<n.length;e+=1)U[t+e]=n[e]}let G=new Uint32Array(h+1),K=0;for(let e=0;e<h;e+=1)G[e]=K,K+=T[e].length;G[h]=K;let q=new Uint32Array(Math.max(1,K));for(let e=0;e<h;e+=1){let t=G[e],n=T[e];for(let e=0;e<n.length;e+=1)q[t+e]=n[e]}let J=new Float32Array(h*12);for(let e=0;e<h;e+=1){let t=e*6,n=pe(x[t+0],x[t+1],x[t+2],x[t+3],x[t+4],x[t+5],A[e]),r=e*12;J[r+0]=n[0][0],J[r+1]=n[0][1],J[r+2]=n[0][2],J[r+3]=0,J[r+4]=n[1][0],J[r+5]=n[1][1],J[r+6]=n[1][2],J[r+7]=0,J[r+8]=n[2][0],J[r+9]=n[2][1],J[r+10]=n[2][2],J[r+11]=0}return{nodeCount:h,tetCount:g,triCount:_,innerTriCount:z,outerTriCount:B,nodesWorld:y,nodesLocal:o,nodalMassKg:b,bcMask:A,tetIdxBuf:S,tetRestBuf:C,triIdxBuf:L,triGeomBuf:R,triTetIdx:ee,nodeTetOffsets:V,nodeTetList:U,nodeTriOffsets:G,nodeTriList:q,blockMinvRows:J,totalMeshVolumeM3:O,totalMeshMassKg:O*v.rhoSolid,minEdgeM:Number.isFinite(k)?k:.02}}var ge=`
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
`,_e=`
${ge}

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
`,ve=`
${ge}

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
`,ye=`
${ge}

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
`,be=`
${ge}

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
`,xe=`
${ge}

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
`,Se=`
${ge}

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
`;function Ce(t,{solid:n,radialLayers:r=2,axialDivs:i=8,circumferentialDivs:a=24,gridDivs:o=10,boundaryMode:s=`vessel-symmetric`,refTempK:c=300,initialTempK:l=void 0,pInnerPa:u=0,pOuterPa:d=0,closedEnds:f=!0,gravityY:p=0,tInnerK:m=300,hInnerWM2K:h=0,tOuterK:g=300,hOuterWM2K:_=0,emissivity:v=.35,label:y=`ulg-convex-solid-fea`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createConvexSolidFeaSessionWebGpu requires a live WebGPU GPUDevice`);if(!n||n.schema!==`peercompute.ulg.convex-solid.v1`)throw TypeError(`createConvexSolidFeaSessionWebGpu requires a canonical peercompute.ulg.convex-solid.v1 solid`);let b=he(n,{radialLayers:r,axialDivs:i,circumferentialDivs:a,gridDivs:o,boundaryMode:s}),x=n.material,S=b.nodeCount,C=b.tetCount,w=b.triCount,T=Math.max(1,Math.ceil(S/64)),E=Math.max(1,Math.ceil(C/64)),D=Number.isFinite(Number(l))?Number(l):n.initialTempK,O=new Float32Array(S*12),k=new Float32Array(S*32);for(let e=0;e<S;e+=1){let t=e*12,n=b.nodesWorld[e];O[t+0]=n[0],O[t+1]=n[1],O[t+2]=n[2],O[t+3]=Math.max(1e-6,b.nodalMassKg[e]),O[t+4]=0,O[t+5]=0,O[t+6]=0,O[t+7]=D,O[t+8]=b.bcMask[e],O[t+9]=0,O[t+10]=0,O[t+11]=0;let r=e*32,i=e*12;for(let e=0;e<12;e+=1)k[r+20+e]=b.blockMinvRows[i+e]}let A=t.createBuffer({label:`${y}-u`,size:128,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),j=t.createBuffer({label:`${y}-nodes`,size:O.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});t.queue.writeBuffer(j,0,O);let M=t.createBuffer({label:`${y}-pcg`,size:k.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(M,0,k);let N=t.createBuffer({label:`${y}-tet-idx`,size:b.tetIdxBuf.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(N,0,b.tetIdxBuf);let P=t.createBuffer({label:`${y}-tet-rest`,size:b.tetRestBuf.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(P,0,b.tetRestBuf);let F=t.createBuffer({label:`${y}-nt-off`,size:b.nodeTetOffsets.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(F,0,b.nodeTetOffsets);let I=t.createBuffer({label:`${y}-nt-lst`,size:b.nodeTetList.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(I,0,b.nodeTetList);let L=t.createBuffer({label:`${y}-tri-idx`,size:b.triIdxBuf.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(L,0,b.triIdxBuf);let R=t.createBuffer({label:`${y}-tri-geom`,size:b.triGeomBuf.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(R,0,b.triGeomBuf);let ee=t.createBuffer({label:`${y}-tri-tet`,size:b.triTetIdx.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(ee,0,b.triTetIdx);let z=t.createBuffer({label:`${y}-nb-off`,size:b.nodeTriOffsets.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(z,0,b.nodeTriOffsets);let B=t.createBuffer({label:`${y}-nb-lst`,size:b.nodeTriList.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(B,0,b.nodeTriList);let V=t.createBuffer({label:`${y}-wg-dots`,size:T*16,usage:GPUBufferUsage.STORAGE}),H=t.createBuffer({label:`${y}-scalars`,size:32,usage:GPUBufferUsage.STORAGE}),U=t.createBuffer({label:`${y}-tet-out`,size:C*16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),W=t.createBuffer({label:`${y}-wg-tet`,size:E*16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),G=t.createBuffer({label:`${y}-wg-node`,size:T*16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),K=t.createBuffer({label:`${y}-wg-tet-r`,size:E*16,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),q=t.createBuffer({label:`${y}-wg-node-r`,size:T*16,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),J=t.createShaderModule({label:`${y}-rhs-tet`,code:_e}),Y=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),te=t.createComputePipeline({layout:t.createPipelineLayout({bindGroupLayouts:[Y]}),compute:{module:J,entryPoint:`fea_step_thermal_and_tet_rhs`}}),ne=t.createBindGroup({layout:Y,entries:[{binding:0,resource:{buffer:A}},{binding:1,resource:{buffer:j}},{binding:2,resource:{buffer:N}},{binding:3,resource:{buffer:P}},{binding:4,resource:{buffer:F}},{binding:5,resource:{buffer:I}},{binding:6,resource:{buffer:M}}]}),re=t.createShaderModule({label:`${y}-rhs-bc`,code:ve}),ie=t.createComputePipeline({layout:t.createPipelineLayout({bindGroupLayouts:[Y]}),compute:{module:re,entryPoint:`fea_add_boundary_rhs`}}),ae=t.createBindGroup({layout:Y,entries:[{binding:0,resource:{buffer:A}},{binding:1,resource:{buffer:j}},{binding:2,resource:{buffer:L}},{binding:3,resource:{buffer:R}},{binding:4,resource:{buffer:z}},{binding:5,resource:{buffer:B}},{binding:6,resource:{buffer:M}}]}),oe=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),X=t.createShaderModule({label:`${y}-pcg-init`,code:ye}),se=t.createComputePipeline({layout:t.createPipelineLayout({bindGroupLayouts:[oe]}),compute:{module:X,entryPoint:`fea_pcg_init`}}),ce=t.createShaderModule({label:`${y}-pcg-ap`,code:be}),le=t.createComputePipeline({layout:t.createPipelineLayout({bindGroupLayouts:[oe]}),compute:{module:ce,entryPoint:`fea_pcg_ap`}}),fe=t.createBindGroup({layout:oe,entries:[{binding:0,resource:{buffer:A}},{binding:1,resource:{buffer:j}},{binding:2,resource:{buffer:N}},{binding:3,resource:{buffer:P}},{binding:4,resource:{buffer:F}},{binding:5,resource:{buffer:I}},{binding:6,resource:{buffer:M}},{binding:7,resource:{buffer:V}}]}),Z=t.createShaderModule({label:`${y}-pcg-ops`,code:xe}),pe=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),Q=t.createPipelineLayout({bindGroupLayouts:[pe]}),me=t.createComputePipeline({layout:Q,compute:{module:Z,entryPoint:`fea_pcg_reduce_rz0`}}),ge=t.createComputePipeline({layout:Q,compute:{module:Z,entryPoint:`fea_pcg_reduce_alpha`}}),Ce=t.createComputePipeline({layout:Q,compute:{module:Z,entryPoint:`fea_pcg_update_xr`}}),we=t.createComputePipeline({layout:Q,compute:{module:Z,entryPoint:`fea_pcg_reduce_beta`}}),Te=t.createComputePipeline({layout:Q,compute:{module:Z,entryPoint:`fea_pcg_update_p`}}),Ee=t.createBindGroup({layout:pe,entries:[{binding:0,resource:{buffer:A}},{binding:1,resource:{buffer:j}},{binding:2,resource:{buffer:M}},{binding:3,resource:{buffer:V}},{binding:4,resource:{buffer:H}}]}),De=t.createShaderModule({label:`${y}-stress-red`,code:Se}),Oe=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),ke=t.createPipelineLayout({bindGroupLayouts:[Oe]}),Ae=t.createComputePipeline({layout:ke,compute:{module:De,entryPoint:`fea_eval_tet_stress`}}),je=t.createComputePipeline({layout:ke,compute:{module:De,entryPoint:`fea_reduce_nodes`}}),Me=t.createBindGroup({layout:Oe,entries:[{binding:0,resource:{buffer:A}},{binding:1,resource:{buffer:j}},{binding:2,resource:{buffer:N}},{binding:3,resource:{buffer:P}},{binding:4,resource:{buffer:U}},{binding:5,resource:{buffer:W}},{binding:6,resource:{buffer:G}}]}),$={pInnerPa:Number(u)||0,pOuterPa:Number(d)||0,closedEnds:!!f,gravityY:Number(p)||0,tInnerK:Number(m)||300,tInnerAxialGradKPerM:0,tInnerVertGradKPerM:0,hInnerWM2K:Number(h)||0,tOuterK:Number(g)||300,hOuterWM2K:Number(_)||0,emissivity:Number(v)||.35,refTempK:Number(c)||300};function Ne(){if(!$.closedEnds||!n.isHollow||n.openEnds)return 0;let e=n.geometryMeta;if(e&&(e.kind===`cylinder`||e.kind===`frustum`)){let t=e.kind===`frustum`?.5*(e.r0+e.r1):e.radius,n=Math.max(0,t-e.wallThicknessM),r=Math.max(1e-6,t*t-n*n);return($.pInnerPa-$.pOuterPa)*(n*n/r)}return 0}let Pe=n.geometryMeta?.axis===`y`?1:n.geometryMeta?.axis===`z`?2:0,Fe=(n.geometryMeta?.radius||.5)-(n.wallThicknessM||0),Ie=Math.max(1e-5,.18*b.minEdgeM*b.minEdgeM/Math.max(1e-7,x.thermalDiffusivityM2S)),Le=!1,Re=!1,ze=Object.freeze({schema:ue,solidId:n.id,materialId:x.materialId,materialFormula:x.formula,isHollow:n.isHollow,wallThicknessM:n.wallThicknessM,nodeCount:S,tetCount:C,triCount:w,meshMassKg:b.totalMeshMassKg,maxVonMisesMPa:0,avgHoopStressMPa:0,maxYieldRatio:0,safetyFactor:99,elasticStrainEnergyJ:0,maxDisplacementMm:0,avgRadialExpansionMm:0,maxTempK:D,minTempK:D,pInnerPa:$.pInnerPa,accuracyTier:x.accuracyTier||e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1});function Be(e={}){Number.isFinite(Number(e.pInnerPa))&&($.pInnerPa=Number(e.pInnerPa)),Number.isFinite(Number(e.pOuterPa))&&($.pOuterPa=Number(e.pOuterPa)),e.closedEnds!==void 0&&($.closedEnds=!!e.closedEnds),Number.isFinite(Number(e.gravityY))&&($.gravityY=Number(e.gravityY)),Number.isFinite(Number(e.tInnerK))&&($.tInnerK=Number(e.tInnerK)),Number.isFinite(Number(e.tInnerAxialGradKPerM))&&($.tInnerAxialGradKPerM=Number(e.tInnerAxialGradKPerM)),Number.isFinite(Number(e.tInnerVertGradKPerM))&&($.tInnerVertGradKPerM=Number(e.tInnerVertGradKPerM)),Number.isFinite(Number(e.hInnerWM2K))&&($.hInnerWM2K=Math.max(0,Number(e.hInnerWM2K))),Number.isFinite(Number(e.tOuterK))&&($.tOuterK=Number(e.tOuterK)),Number.isFinite(Number(e.hOuterWM2K))&&($.hOuterWM2K=Math.max(0,Number(e.hOuterWM2K))),Number.isFinite(Number(e.emissivity))&&($.emissivity=Math.max(0,Math.min(1,Number(e.emissivity))))}function Ve(e,{iterations:r=48,dtThermalS:i=.05,requestReadback:a=!1}={}){if(Re)return!1;let o=Math.max(4,Math.min(200,Math.trunc(r))),s=Math.max(1e-6,Number(i)||.05),c=Math.max(1,Math.min(24,Math.ceil(s/Ie))),l=Math.min(Ie,s/c),u=Ne(),d=.5*(n.geometryMeta?.length||1),f=new ArrayBuffer(128);new Float32Array(f,0,28).set([x.lameLambdaPa,x.lameMuPa,x.alphaLinearPerK,$.refTempK,x.rhoSolid,x.cpJKgK,x.thermalCondWMK,x.yieldMPa,x.meltTempK,l,$.emissivity,T,$.pInnerPa,$.pOuterPa,u,$.gravityY,$.tInnerK,$.hInnerWM2K,$.tOuterK,$.hOuterWM2K,n.transform.position[0],n.transform.position[1],n.transform.position[2],Fe,$.tInnerAxialGradKPerM,$.tInnerVertGradKPerM,d,0]),new Uint32Array(f,112,4).set([S,C,w,Pe]),t.queue.writeBuffer(A,0,f);let p=e.beginComputePass();for(let e=0;e<c;e+=1)p.setPipeline(te),p.setBindGroup(0,ne),p.dispatchWorkgroups(T),p.setPipeline(ie),p.setBindGroup(0,ae),p.dispatchWorkgroups(T);p.setPipeline(se),p.setBindGroup(0,fe),p.dispatchWorkgroups(T),p.setPipeline(me),p.setBindGroup(0,Ee),p.dispatchWorkgroups(1);for(let e=0;e<o;e+=1)p.setPipeline(le),p.setBindGroup(0,fe),p.dispatchWorkgroups(T),p.setPipeline(ge),p.setBindGroup(0,Ee),p.dispatchWorkgroups(1),p.setPipeline(Ce),p.setBindGroup(0,Ee),p.dispatchWorkgroups(T),p.setPipeline(we),p.setBindGroup(0,Ee),p.dispatchWorkgroups(1),p.setPipeline(Te),p.setBindGroup(0,Ee),p.dispatchWorkgroups(T);p.setPipeline(Ae),p.setBindGroup(0,Me),p.dispatchWorkgroups(E),p.setPipeline(je),p.setBindGroup(0,Me),p.dispatchWorkgroups(T),p.end();let m=a&&!Le&&q.mapState===`unmapped`&&K.mapState===`unmapped`;return m&&(e.copyBufferToBuffer(G,0,q,0,T*16),e.copyBufferToBuffer(W,0,K,0,E*16)),m}async function He(){if(Re||Le)return ze;Le=!0;try{await Promise.all([q.mapAsync(GPUMapMode.READ),K.mapAsync(GPUMapMode.READ)]);let t=new Float32Array(q.getMappedRange()),r=0,i=-1/0,a=1/0,o=0;for(let e=0;e<T;e+=1){let n=e*4;r=Math.max(r,t[n+0]),i=Math.max(i,t[n+1]),t[n+2]>0&&t[n+2]<1e8&&(a=Math.min(a,t[n+2])),o+=t[n+3]}q.unmap();let s=new Float32Array(K.getMappedRange()),c=0,l=0,u=0,d=0;for(let e=0;e<E;e+=1){let t=e*4;c=Math.max(c,s[t+0]),l+=s[t+1],u=Math.max(u,s[t+2]),d+=s[t+3]}K.unmap();let f=l/Math.max(1,C),p=u>1e-4?Math.min(99,1/u):99;ze=Object.freeze({schema:ue,solidId:n.id,materialId:x.materialId,materialFormula:x.formula,isHollow:n.isHollow,wallThicknessM:n.wallThicknessM,nodeCount:S,tetCount:C,triCount:w,meshMassKg:b.totalMeshMassKg,maxVonMisesMPa:c,avgHoopStressMPa:f,maxYieldRatio:u,safetyFactor:p,elasticStrainEnergyJ:d,maxDisplacementMm:r*1e3,avgRadialExpansionMm:o/Math.max(1,S)*1e3,maxTempK:Number.isFinite(i)?i:D,minTempK:Number.isFinite(a)?a:D,pInnerPa:$.pInnerPa,accuracyTier:x.accuracyTier||e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}catch{try{q.mapState===`mapped`&&q.unmap()}catch{}try{K.mapState===`mapped`&&K.unmap()}catch{}}finally{Le=!1}return ze}async function Ue(e={}){if(Re)return ze;let n=t.createCommandEncoder({label:`${y}-step`}),r=Ve(n,{...e,requestReadback:e.readTelemetry!==!1});return t.queue.submit([n.finish()]),r&&await He(),ze}function We(){if(!Re){Re=!0;for(let e of[A,j,M,N,P,F,I,L,R,ee,z,B,V,H,U,W,G,K,q])try{e.destroy()}catch{}}}function Ge(){return{nodeBuf:j,triIdxBuf:L,triGeomBuf:R,triTetBuf:ee,tetOutBuf:U,triCount:w,nodeCount:S,tetCount:C,yieldMPa:x.yieldMPa,meltTempK:x.meltTempK,solidCenter:n.transform?.position||[0,0,0],materialId:x.materialId,formula:x.formula}}return Object.freeze({schema:ue,lawAdapter:de,solid:n,meshSummary:Object.freeze({nodeCount:S,tetCount:C,triCount:w,innerTriCount:b.innerTriCount,outerTriCount:b.outerTriCount,totalMeshVolumeM3:b.totalMeshVolumeM3,totalMeshMassKg:b.totalMeshMassKg,minEdgeM:b.minEdgeM}),getResidentNodesBuffer:()=>j,getResidentTetStressBuffer:()=>U,getResidentFeaRenderBuffers:Ge,getTelemetry:()=>ze,setLoads:Be,encodeStep:Ve,finishReadback:He,step:Ue,dispose:We})}var we=`
${x}

struct FeaRenderUniforms {
  view_proj: mat4x4<f32>,
  // xyz = camera world pos, w = time_s
  cam_pos: vec4<f32>,
  // xyz = world offset, w = uniform display scale
  xform: vec4<f32>,
  // x = disp_exag, y = opacity, z = wire_gain, w = yield_mpa_ref
  viz: vec4<f32>,
  // x = main_lights (0/1), y = light_mode (0/1), z = melt_temp_k, w = stress_scale_boost
  env: vec4<f32>,
  // x = cutaway_half_rad, y = cutaway_center_rad, z = axis_mode (0=y-vert, 1=x-horiz), w = cutaway_enabled
  cutaway: vec4<f32>,
};

struct FeaNode {
  rest_m: vec4<f32>,
  disp_t: vec4<f32>,
  bc_aux: vec4<f32>,
};

struct TetStress {
  von_mises_mpa: f32,
  hoop_stress_mpa: f32,
  yield_ratio: f32,
  strain_energy_j: f32,
};

@group(0) @binding(0) var<uniform> u: FeaRenderUniforms;
@group(0) @binding(1) var<storage, read> nodes: array<FeaNode>;
@group(0) @binding(2) var<storage, read> tri_idx: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> tri_tet: array<u32>;
@group(0) @binding(4) var<storage, read> tet_stress: array<TetStress>;

struct FeaVsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_n: vec3<f32>,
  @location(2) bary: vec3<f32>,
  // x = yield_ratio, y = von_mises_mpa, z = temp_k, w = face_tag_f32
  @location(3) metrics: vec4<f32>,
};

fn fea_stress_palette(yr: f32) -> vec3<f32> {
  // Smooth continuous engineering Von Mises yield-ratio colormap (linear RGB):
  // 0.00 -> deep cobalt blue, 0.25 -> cyan-teal, 0.50 -> emerald, 0.75 -> amber, >= 1.0 -> crimson
  let t = clamp(yr, 0.0, 1.25);
  let c0 = vec3<f32>(0.04, 0.14, 0.42);
  let c1 = vec3<f32>(0.03, 0.45, 0.58);
  let c2 = vec3<f32>(0.12, 0.64, 0.22);
  let c3 = vec3<f32>(0.88, 0.52, 0.04);
  let c4 = vec3<f32>(0.96, 0.08, 0.04);
  if (t < 0.25) {
    return mix(c0, c1, t / 0.25);
  }
  if (t < 0.50) {
    return mix(c1, c2, (t - 0.25) / 0.25);
  }
  if (t < 0.78) {
    return mix(c2, c3, (t - 0.50) / 0.28);
  }
  return mix(c3, c4, clamp((t - 0.78) / 0.30, 0.0, 1.0));
}

@vertex
fn vs_fea_mesh(@builtin(vertex_index) vid: u32) -> FeaVsOut {
  let tid = vid / 3u;
  let corner = vid % 3u;
  let ti = tri_idx[tid];

  let n0 = nodes[ti.x];
  let n1 = nodes[ti.y];
  let n2 = nodes[ti.z];

  let sc = u.xform.w;
  let exag = u.viz.x;
  let off = u.xform.xyz;

  let p0 = off + (n0.rest_m.xyz + n0.disp_t.xyz * exag) * sc;
  let p1 = off + (n1.rest_m.xyz + n1.disp_t.xyz * exag) * sc;
  let p2 = off + (n2.rest_m.xyz + n2.disp_t.xyz * exag) * sc;

  let e1 = p1 - p0;
  let e2 = p2 - p0;
  let cross_n = cross(e1, e2);
  let n_len = length(cross_n);
  let wn = select(vec3<f32>(0.0, 1.0, 0.0), cross_n / n_len, n_len > 1e-8);

  var wp = p0;
  var temp_k = n0.disp_t.w;
  var bary = vec3<f32>(1.0, 0.0, 0.0);
  if (corner == 1u) {
    wp = p1;
    temp_k = n1.disp_t.w;
    bary = vec3<f32>(0.0, 1.0, 0.0);
  } else if (corner == 2u) {
    wp = p2;
    temp_k = n2.disp_t.w;
    bary = vec3<f32>(0.0, 0.0, 1.0);
  }

  let tet_id = tri_tet[tid];
  let ts = tet_stress[tet_id];
  let yr_eff = ts.yield_ratio * max(0.5, u.env.w);

  var out: FeaVsOut;
  out.clip_pos = u.view_proj * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.world_n = wn;
  out.bary = bary;
  out.metrics = vec4<f32>(yr_eff, ts.von_mises_mpa, temp_k, f32(ti.w));
  return out;
}

@fragment
fn fs_fea_mesh(in: FeaVsOut) -> @location(0) vec4<f32> {
  // Respect facility cutaway window so the FEA overlay never blocks the front cutaway view!
  if (u.cutaway.w > 0.5 && u.cutaway.x > 0.01) {
    let rel = in.world_pos - u.xform.xyz;
    if (u.cutaway.z < 0.5) {
      // Vertical Y-axis cylinder cutaway centered at cutaway_center_rad (default +Z = PI/2)
      let ang = atan2(rel.z, rel.x);
      var da = ang - u.cutaway.y;
      da = atan2(sin(da), cos(da));
      if (abs(da) < u.cutaway.x) { discard; }
    } else {
      // Horizontal X-axis boiler cylinder cutaway facing viewer (+Z)
      let ang = atan2(rel.z, rel.y - 3.05);
      var da = ang - u.cutaway.y;
      da = atan2(sin(da), cos(da));
      if (abs(da) < u.cutaway.x) { discard; }
    }
  }
  let v = normalize(u.cam_pos.xyz - in.world_pos);
  var n = normalize(in.world_n);
  if (dot(n, v) < 0.0) { n = -n; }

  let yr = in.metrics.x;
  let temp_k = in.metrics.z;
  let is_inner = in.metrics.w > 0.5 && in.metrics.w < 1.5;

  let base_col = fea_stress_palette(yr);
  let light_gain = mix(0.26, 1.0, u.env.x);
  let key_l = normalize(vec3<f32>(0.55, 0.78, 0.35));
  let rim_l = normalize(vec3<f32>(-0.62, 0.38, -0.68));

  let f0 = vec3<f32>(0.16, 0.19, 0.22);
  let roughness = select(0.32, 0.42, is_inner);
  let metallic = 0.25;

  let direct =
    ulg_pbr_direct(n, v, key_l, base_col, f0, metallic, roughness, vec3<f32>(2.4, 2.35, 2.25) * light_gain) +
    ulg_pbr_direct(n, v, rim_l, base_col, f0, metallic, roughness, vec3<f32>(0.9, 1.05, 1.25) * light_gain);
  let env_c = ulg_pbr_env_hemi(
    n, v, base_col, f0, metallic, roughness,
    vec3<f32>(0.30, 0.42, 0.62) * light_gain,
    vec3<f32>(0.22, 0.25, 0.30) * light_gain,
    vec3<f32>(0.10, 0.11, 0.14) * light_gain
  );

  // Subtle translucent Fresnel glow + crisp barycentric tetrahedral wireframe edges
  let ndv = clamp(dot(n, v), 0.0, 1.0);
  let rim = pow(clamp(1.0 - ndv, 0.0, 1.0), 2.2);
  let min_b = min(in.bary.x, min(in.bary.y, in.bary.z));
  let wire = 1.0 - smoothstep(0.015, 0.065, min_b);
  let wire_col = mix(vec3<f32>(0.38, 0.85, 0.98), vec3<f32>(1.0, 0.36, 0.18), clamp(yr, 0.0, 1.0));

  // Real physical Planck thermal incandescence from nodal Fourier temperature
  let thermal = ulg_thermal_emission_lin(temp_k, 0.0) * 0.55;

  // Continuous yield-exceedance stress warning emission when local tetrahedron exceeds 88% yield strength
  let yield_alert = smoothstep(0.88, 1.05, yr);
  let col = direct + env_c + base_col * (0.28 + rim * 0.65) + wire_col * (wire * u.viz.z) + thermal + vec3<f32>(1.35, 0.22, 0.06) * yield_alert;

  let alpha = clamp(u.viz.y + wire * 0.42 + rim * 0.22 + yield_alert * 0.18, 0.12, 0.92);
  return vec4<f32>(col * alpha, alpha);
}
`;function Te(e,{hdrFormat:t=`rgba16float`,depthFormat:n=`depth24plus`,label:r=`ulg-fea-mesh-renderer`}={}){if(!e||typeof e.createRenderPipeline!=`function`)throw TypeError(`createConvexSolidFeaRenderer requires a live WebGPU GPUDevice`);let i=e.createBuffer({label:`${r}-u`,size:144,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),a=e.createBindGroupLayout({label:`${r}-bgl`,entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),o=e.createShaderModule({label:`${r}-wgsl`,code:we}),s=e.createRenderPipeline({label:`${r}-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[a]}),vertex:{module:o,entryPoint:`vs_fea_mesh`},fragment:{module:o,entryPoint:`fs_fea_mesh`,targets:[{format:t,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:n,depthWriteEnabled:!1,depthCompare:`less-equal`}}),c=new WeakMap,l=new Float32Array(36);function u(t){let n=c.get(t.nodeBuf);return n||(n=e.createBindGroup({label:`${r}-bg`,layout:a,entries:[{binding:0,resource:{buffer:i}},{binding:1,resource:{buffer:t.nodeBuf}},{binding:2,resource:{buffer:t.triIdxBuf}},{binding:3,resource:{buffer:t.triTetBuf}},{binding:4,resource:{buffer:t.tetOutBuf}}]}),c.set(t.nodeBuf,n)),n}function d(t,n,{viewProj:r,eye:a,timeS:o=0,offset:c=[0,0,0],scale:d=1,dispExag:f=80,opacity:p=.42,wireGain:m=.72,stressScaleBoost:h=1,mainLights:g=!0,lightMode:_=!1,cutawayRad:v=0,cutawayCenterRad:y=Math.PI*.5,cutawayAxis:b=`y`}={}){if(!t||!n||typeof n.getResidentFeaRenderBuffers!=`function`)return!1;let x=n.getResidentFeaRenderBuffers();return!x||!(x.triCount>0)?!1:(l.set(r,0),l[16]=a[0],l[17]=a[1],l[18]=a[2],l[19]=o,l[20]=c[0],l[21]=c[1],l[22]=c[2],l[23]=d,l[24]=f,l[25]=p,l[26]=m,l[27]=x.yieldMPa||250,l[28]=+!!g,l[29]=+!!_,l[30]=x.meltTempK||1700,l[31]=h,l[32]=Math.max(0,v*.5),l[33]=y,l[34]=+(b===`x`),l[35]=+(v>.02),e.queue.writeBuffer(i,0,l),t.setPipeline(s),t.setBindGroup(0,u(x)),t.draw(x.triCount*3),!0)}function f(){try{i.destroy()}catch{}}return Object.freeze({drawFeaSession:d,dispose:f})}export{Y as a,z as c,X as i,H as l,Ce as n,V as o,le as r,B as s,Te as t};