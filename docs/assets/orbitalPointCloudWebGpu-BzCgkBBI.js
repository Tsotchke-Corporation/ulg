import{Ja as e,Ua as t}from"./src-CRkCE8TS.js";import{At as n,Et as r,Mt as i,St as a,Tt as o,jt as s,wt as c}from"./lawAdapterContract-BD2LSImo.js";import{Bt as l,Kt as u,R as d,W as f,ht as p,vt as m}from"./materialDynamicsBank-DLKCAJ9c.js";import{_ as h,d as g,f as _,l as v,m as y,u as b}from"./ulgEngineeringMaterialResolver-BXCtk9Wv.js";import{u as x}from"./organicMolecularGraphGpu-CoTCrfdr.js";var S=`ulg.thermodynamic.element-md-webgpu.v1`,C=1380649e-29,w=602214076e15,T=1602176634e-28,E=8.314462618,D=2.44300455e-8;function O(e,t,n){let r=Math.max(.5,Number(e)),i=Math.max(1,Number(t)),a=i/r,o=0,s=a/32;for(let e=0;e<32;e+=1){let t=(e+.5)*s;if(t>60)continue;let n=Math.exp(t);o+=t*t*t*t*n/((n-1)*(n-1))*s}return 9*C*(r/i)**3*o/Math.max(1e-30,n)}function k({Z:e,bulkResult:t,targetVolumePerSiteA3:n=null,mdCellsPerSide:i=3}){let a=t.crystalStructure,o=t.bondingTopology||``,s=Math.max(.005,t.cohesiveEnergyEv),c=t.coordinationNumber||12,l=a===`bcc`||a===`bcc-A2`||o===p.METALLIC_BCC,u=a===`vdw-fcc`||o===p.VDW_MOLECULAR||o===p.HBOND_NETWORK,d=a===`diamond`||a===`diamond-A4`||a===`lonsdaleite-2H`||o===p.COVALENT_SP3||o===p.COVALENT_NETWORK,f=o===p.COVALENT_SP2_LAYERED||o===p.AMORPHOUS_SP2_SP3||a===`graphite-A9`||a===`amorphous-coal`,m=Number.isFinite(Number(n))&&Number(n)>0?Number(n):Number.isFinite(Number(t.wignerSeitzRadiusBohr))&&t.wignerSeitzRadiusBohr>0?4*Math.PI/3*(t.wignerSeitzRadiusBohr*.529177210903)**3:null,y=g({crystalStructure:a,latticeConstantA:Math.max(2,t.latticeConstantA),targetVolumePerSiteA3:m}),b=h(a),x=y.latticeConstantA,S=y.rNearestNeighborA,C=_(a,Math.max(2,Math.trunc(Number(i)||3)),1.25),w=Math.min(C[0]*b.cellScale[0],C[1]*b.cellScale[1],C[2]*b.cellScale[2]),T=Math.max(1.2,.48*w*x);if(u){let e=S/2**(1/6),t=Math.max(5e-4,s/8.61);return Object.freeze({potentialModel:v.LENNARD_JONES,modelName:`shifted-force-lj-london`,epsilonEv:t,sigmaOrR0A:e,alphaOrLambda:0,rcutA:Math.min(x*1.45,e*2.5,T),eamAEv:0,eamBeta:0,swGamma:0,rNearestNeighborA:S,mdLatticeConstantA:x,mdCellsVec:Object.freeze(C)})}if(d||f){let e=S/1.1225,t=Math.max(.2,s/(f?2.4:2));return Object.freeze({potentialModel:v.STILLINGER_WEBER,modelName:f?`stillinger-weber-sp2-network`:`stillinger-weber-sp3`,epsilonEv:t,sigmaOrR0A:e,alphaOrLambda:f?14:21,rcutA:Math.min(x*1.35,e*1.8,T),eamAEv:0,eamBeta:0,swGamma:1.2,rNearestNeighborA:S,mdLatticeConstantA:x,mdCellsVec:Object.freeze(C)})}let E=(t.bulkModulusPa||5e10)/160217663400,D=m||x**3/(l?2:y.basisCount),O=.55*s/(.5*c),k=.45*s/Math.sqrt(c),A=r(Math.max(1,Math.min(118,Math.trunc(Number(e)||1)))),j=A.reduce((e,t)=>Math.max(e,t.n),1),M=A.find(e=>e.n===j-2&&e.l===3)?.occupancy??0,N=M>0&&M<14?j>=7?.78:.88:1,P=Math.sqrt(Math.max(.08,9*E*D/Math.max(1e-4,2*c*O*S*S))),F=Math.max(.85,Math.min(2.25,P*N)),I=Math.min(x*1.45,S*1.85,T),L=F*1.05,R=new Map,[z,B,V]=b.cellScale,H=Math.max(1,Math.ceil(I/Math.max(.5,z*x))),U=Math.max(1,Math.ceil(I/Math.max(.5,B*x))),W=Math.max(1,Math.ceil(I/Math.max(.5,V*x))),G=Math.max(1,b.basis.length);for(let e=0;e<G;e+=1){let t=b.basis[e];for(let n=0;n<G;n+=1){let r=b.basis[n];for(let i=-H;i<=H;i+=1)for(let a=-U;a<=U;a+=1)for(let o=-W;o<=W;o+=1){if(e===n&&i===0&&a===0&&o===0)continue;let s=(r[0]+i-t[0])*z*x,c=(r[1]+a-t[1])*B*x,l=(r[2]+o-t[2])*V*x,u=Math.hypot(s,c,l);if(u>1e-4&&u<I-1e-4){let e=Math.round(u*1e3),t=R.get(e);t?(t.sumR+=u,t.totalPairs+=1):R.set(e,{sumR:u,totalPairs:1})}}}}let K=[...R.values()].map(e=>({count:e.totalPairs/G,r:e.sumR/e.totalPairs}));K.length===0&&K.push({count:Math.max(4,c),r:S});let ee=e=>{let t=0;for(let n of K){let r=1-n.r/I;t+=n.count*Math.exp(-L*(n.r-e))*r*r}let n=-k/(2*Math.sqrt(Math.max(t,1e-8))),r=0;for(let t of K){let i=1-t.r/I,a=i*i,o=Math.exp(-F*(t.r-e)),s=O*(o*o-2*o),c=2*O*F*(o-o*o)*a-s*(2*i/I),l=Math.exp(-L*(t.r-e))*(-L*a-2*i/I),u=-c-2*n*l;r+=t.count*t.r*u}return r},q=S+.01/F,J=S+1.8/F;for(;ee(J)<0&&J<S+4/F;)J+=.6/F;for(let e=0;e<24;e+=1){let e=.5*(q+J);ee(e)<0?q=e:J=e}let te=.5*(q+J);return Object.freeze({potentialModel:v.MORSE_EAM,modelName:`morse-finnis-sinclair-eam`,epsilonEv:O,sigmaOrR0A:te,alphaOrLambda:F,rcutA:I,eamAEv:k,eamBeta:L,swGamma:0,rNearestNeighborA:S,mdLatticeConstantA:x,mdCellsVec:Object.freeze(C),fShellSoftness:N})}async function A(e,{Z:n,atomicMassU:r=null,bulkResult:i,emResult:o,temperatureK:s=300,runLiveMd:l=!0,mdSteps:u=20,mdCellsPerSide:d=3}={}){let f=Number(r),m=Number.isFinite(f)&&f>0?f:a[n-1]||c(n)/16605390666e-37,h=m*16605390666e-37,g=m*.001,_=h/Math.max(1,i.densityKgPerM3)*1e30,v=k({Z:n,bulkResult:i,targetVolumePerSiteA3:_,mdCellsPerSide:d}),x=i.crystalStructure===`vdw-fcc`||i.bondingTopology===p.VDW_MOLECULAR||i.bondingTopology===p.HBOND_NETWORK,A=i.crystalStructure===`diamond`||i.crystalStructure===`diamond-A4`||i.crystalStructure===`lonsdaleite-2H`||i.bondingTopology===p.COVALENT_SP3,j=Math.max(15,i.debyeTemperatureK),M=i.cohesiveEnergyEv*T,N=v.rNearestNeighborA*1e-10,P=h*(C*j/1054571817e-43)**2*(.095*N)**2/(9*C),F=x?.68*v.epsilonEv*T/C:.032*M/C,I=Math.min(.35*F,.085*j),L;if(x){let e=Math.max(1e-24,v.epsilonEv*T),t=662607015e-42/(Math.max(15e-11,v.sigmaOrR0A*1e-10)*Math.sqrt(Math.max(1e-50,h*e)));L=Math.max(1.06,F*Math.exp(-.48*t))}else L=Math.max(1.5,.62*F+.38*Math.min(F*1.65,P)-.15*I);let R=Math.max(1.05,Math.min(4200,L)),z=Math.max(50,M*w*(x?.92:.88)),B=x?88:104,V=Math.max(R*1.15+2,z/B),H=E*1.15*R/g,U=z/g,W=O(s,j,h)+(o?.isMetal?Math.PI*Math.PI/3*C*C*((i.dosAtFermiStatesPerEvAtom||.5)/T)/h:0)*s,G=A?.85:1.75,K=G*W*i.densityKgPerM3/Math.max(1e6,i.bulkModulusPa),ee=W+s*i.bulkModulusPa*K*K/Math.max(1,i.densityKgPerM3),q=null;if(l&&e&&typeof e.createBuffer==`function`){let t=Math.max(10,Math.min(s,.65*R)),n=y(e,{...b({crystalStructure:i.crystalStructure,cellsVec:v.mdCellsVec,cellsPerSide:d,latticeConstantA:v.mdLatticeConstantA||Math.max(2.2,i.latticeConstantA),targetVolumePerSiteA3:_,massU:m,temperatureK:t}),potentialModel:v.potentialModel,epsilonEv:v.epsilonEv,sigmaOrR0A:v.sigmaOrR0A,alphaOrLambda:v.alphaOrLambda,rcutA:v.rcutA,eamAEv:v.eamAEv,eamBeta:v.eamBeta,swGamma:v.swGamma,dtFs:Math.min(2,Math.max(.4,.08*Math.sqrt(m))),targetTemperatureK:t,thermostatCouplingFs:40});try{q=await n.stepBatch(u,{readTelemetry:!0,temperatureK:t})}finally{n.destroy()}}let J=R;if(q&&Number.isFinite(q.temperatureK)&&q.temperatureK>0){let e=Math.max(0,Number(q.msdA2)||0),t=Math.max(1.2,v.rNearestNeighborA),n=Math.sqrt(e)/t;if(n>1e-4&&n<.45){let e=q.temperatureK*(.1/Math.max(.015,n))**2,t=Math.max(.85,Math.min(1.15,e/Math.max(1,R)));J=Math.max(1,Math.min(4200,R*t))}}let te=J,ne=Math.max(te*1.15+2,V),Y=i.densityKgPerM3*(A?1.05:.92),re=Math.max(s,R*1.05),ie=Math.max(1e-5,18e-8*Math.sqrt(m*R)/(g/Math.max(1,Y)*1e6)**(2/3)*Math.exp(2.6*(R/re-1))),ae=Math.max(18e-11,v.rNearestNeighborA*92e-12),oe=5/(16*Math.sqrt(Math.PI))*Math.sqrt(h*C*Math.max(s,V))/(ae*ae),se=(h/Math.max(1,Y))**(2/3),ce=Math.max(.001,.16*M/Math.max(1e-21,se)),le=o?.isMetal?D*(o.electricalConductivitySPerM||0)*s:0,ue=Number(i.disorderCorrelationLengthA),X=Number.isFinite(ue)&&ue>0?Math.max(.015,Math.min(1,ue/32*(ue/32))):1,Z=Math.max(.02,31e-9*m*Math.cbrt(h/Math.max(1,i.densityKgPerM3))*1e10*j**3/Math.max(1,G*G*s)*X),Q=Math.min(2500,le+Math.min(400,Z)),$=1/Y-1/i.densityKgPerM3,de=Math.max(-60,Math.min(180,R*$/Math.max(1e3,H)*101325*Math.LN10)),fe=Math.max(5,Math.min(900,E*V*V*Math.LN10/Math.max(1e3,z)));return Object.freeze({schema:S,backend:q?`webgpu-md+qha`:`qha-analytical`,Z:n,temperatureK:s,potential:v,heatCapacityCvJPerKgK:W,heatCapacityCpJPerKgK:ee,thermalExpansionVolPerK:K,meltingPointK:te,boilingPointK:ne,latentHeatFusionJPerKg:H,latentHeatVaporizationJPerKg:U,meltingSlopeKPerLogP:de,boilingSlopeKPerLogP:fe,liquidDensityKgPerM3:Y,dynamicViscosityLiquidPaS:ie,dynamicViscosityGasPaS:oe,surfaceTensionNPerM:ce,thermalConductivityWPerMK:Q,kElectronicWPerMK:le,kPhononWPerMK:Math.min(400,Z),mdTelemetry:q,accuracyTier:n<=100?t.TIER_2_REPRESENTATIVE_EFFECTIVE:t.TIER_3_THEORETICAL_ENVELOPE,provenance:Object.freeze({status:q?`webgpu-derived`:`reduced-estimate`,scientificValidation:!1,model:`dft-fitted-md-qha-wiedemann-franz-andrade`})})}var j=`ulg-periodic-table-engine-webgpu.v1`,M=Object.freeze({1:{symbol:`H`,bPerAMeV:0,rhoKgM3:88,meltingK:14.01,boilingK:20.28,mag:`diamagnetic`},2:{symbol:`He`,bPerAMeV:7.074,rhoKgM3:145,meltingK:.95,boilingK:4.22,mag:`diamagnetic`},6:{symbol:`C`,bPerAMeV:7.68,rhoKgM3:3515,meltingK:3823,boilingK:4300,mag:`diamagnetic`},10:{symbol:`Ne`,bPerAMeV:8.032,rhoKgM3:1444,meltingK:24.56,boilingK:27.07,mag:`diamagnetic`},11:{symbol:`Na`,bPerAMeV:8.111,rhoKgM3:968,meltingK:370.9,boilingK:1156,mag:`paramagnetic`},13:{symbol:`Al`,bPerAMeV:8.332,rhoKgM3:2700,meltingK:933.5,boilingK:2792,mag:`paramagnetic`},14:{symbol:`Si`,bPerAMeV:8.448,rhoKgM3:2329,meltingK:1687,boilingK:3538,mag:`diamagnetic`},18:{symbol:`Ar`,bPerAMeV:8.595,rhoKgM3:1623,meltingK:83.8,boilingK:87.3,mag:`diamagnetic`},26:{symbol:`Fe`,bPerAMeV:8.79,rhoKgM3:7874,meltingK:1811,boilingK:3134,mag:`ferromagnetic`},29:{symbol:`Cu`,bPerAMeV:8.752,rhoKgM3:8960,meltingK:1358,boilingK:2835,mag:`diamagnetic`},47:{symbol:`Ag`,bPerAMeV:8.554,rhoKgM3:10490,meltingK:1235,boilingK:2435,mag:`diamagnetic`},79:{symbol:`Au`,bPerAMeV:8,rhoKgM3:19300,meltingK:1337,boilingK:3129,mag:`diamagnetic`},80:{symbol:`Hg`,bPerAMeV:7.921,rhoKgM3:13534,meltingK:234.3,boilingK:629.9,mag:`diamagnetic`},82:{symbol:`Pb`,bPerAMeV:7.867,rhoKgM3:11340,meltingK:600.6,boilingK:2022,mag:`diamagnetic`},92:{symbol:`U`,bPerAMeV:7.57,rhoKgM3:19050,meltingK:1405,boilingK:4404,mag:`paramagnetic`}});function N(e,t){let n=M[e]||null;if(!n)return Object.freeze({g7Advisory:!0,hasReference:!1,note:e>100?`Superheavy element: no experimental bulk properties exist (tier-3 theoretical prediction).`:`No checked-in G7 snapshot benchmark row for this Z.`});let r=(e,t)=>t>0?Math.abs(e-t)/t:Math.abs(e-t);return Object.freeze({g7Advisory:!0,hasReference:!0,bindingPerNucleonRelErr:r(t.nuclear.bindingPerNucleonMeV,n.bPerAMeV),densityRelErr:r(t.mechanical.densityKgPerM3,n.rhoKgM3),meltingRelErr:r(t.thermodynamic.meltingPointK,n.meltingK),boilingRelErr:r(t.thermodynamic.boilingPointK,n.boilingK),magneticPhaseMatch:t.electromagnetic.magneticPhase===n.mag,reference:n})}async function P(a,c,{massNumberA:p=null,temperatureK:h=300,runNuclearGpuVolume:g=!0,runLiveMd:_=!0,mdSteps:v=16,mdCellsPerSide:y=3,atomicMaxScf:b=55,atomicGridPointsN:S=256,nuclearVolDim:C=24,blochGridN:w=16,functional:T=`pbe`,scalarRelativistic:E=!0,spinOrbit:D=!0,returnOrbitalWavefunctions:O=!1,crystalStructureId:k=null,ice9Structure:M=null,oxideFilmThicknessNm:P=null,closureRegistry:F=null}={}){let I=Math.trunc(Number(c));if(!(I>=1&&I<=118))throw RangeError(`Element atomicNumberZ out of range 1..118: ${c}`);let L=s(I),R=g?await u(a,I,p,{volDim:C}):l(I,p),z=r(I),B=z.map(e=>({...e})),V=(e,t)=>{let n=Math.max(e,t+1);for(;B.some(e=>e.n===n&&e.l===t);)n+=1;B.push({n,l:t,occupancy:0})};for(let e of z)e.occupancy>0&&e.l>=2&&(e.l-1>=0&&V(e.n+1,e.l-1),e.l+1<=4&&V(e.n+1,e.l+1));B.sort((e,t)=>e.n+e.l-(t.n+t.l)||e.n-t.n||e.l-t.l);let H=await x(a,I,{functional:T,spinOrbit:D,scalarRelativistic:E,configuration:B,nuclearChargeRadiusBohr:R.chargeRadiusBohr,nuclearMassU:R.atomicMassU,nuclearSpinI:R.spinI,nuclearMagneticMomentMuN:R.magneticMomentMuN,gridPointsN:S,rMinBohr:Math.min(1e-4,Math.max(1e-5,R.chargeRadiusBohr*.5)),maxScf:b,returnRadialDensity:!0,returnOrbitalWavefunctions:O}),U=await f(a,I,H,{densityGridN:w,atomicMassU:R.atomicMassU,crystalStructureId:k,ice9Structure:M}),W=await d(a,{Z:I,atomResult:H,bulkResult:U,temperatureK:h,oxideFilmThicknessNm:P}),G=null;F&&U.ice9StructureId&&(G=await m().registerIce9ClosureArtifact(F,U.ice9StructureId,L));let K=await A(a,{Z:I,atomicMassU:R.atomicMassU,bulkResult:U,emResult:W,temperatureK:h,runLiveMd:_,mdSteps:v,mdCellsPerSide:y}),ee=I>100?t.TIER_3_THEORETICAL_ENVELOPE:U.accuracyTier===t.TIER_1_QUANTITATIVE?t.TIER_1_QUANTITATIVE:t.TIER_2_REPRESENTATIVE_EFFECTIVE,q=e({materialKey:p==null?L:R.isotope,symbol:L,atomicNumber:I,massNumberA:R.A,isotope:R.isotope,family:`element`,accuracyTier:ee,generatorFingerprint:j,nuclear:{isotope:R.isotope,Z:R.Z,N:R.N,A:R.A,bindingEnergyMeV:R.bindingEnergyMeV,bindingPerNucleonMeV:R.bindingPerNucleonMeV,atomicMassU:R.atomicMassU,massExcessMeV:R.massExcessMeV,chargeRadiusFm:R.chargeRadiusFm,chargeRadiusBohr:R.chargeRadiusBohr,spinI:R.spinI,parity:R.parity,shellLabel:R.shellLabel,magneticMomentMuN:R.magneticMomentMuN,fissility:R.fissility,fissionBarrierMeV:R.fissionBarrierMeV,qAlphaMeV:R.qAlphaMeV,qBetaMinusMeV:R.qBetaMinusMeV,qElectronCaptureMeV:R.qElectronCaptureMeV,dominantMode:R.dominantMode,daughterZ:R.daughterZ,daughterA:R.daughterA,log10HalfLifeS:R.log10HalfLifeS},atomic:{configurationString:o(I),configuration:r(I),spinConfiguration:n(I),unpairedElectrons:i(I),totalEnergyHa:H.totalEnergyHa,qedRadiativeShiftHa:H.qedRadiativeShiftHa??0,reducedMassFactor:H.reducedMassFactor??1,isotopeMassShiftHa:H.isotopeMassShiftHa??0,hyperfineSplittingHz:H.hyperfineSplittingHz??0,finiteNucleusUsed:!!H.finiteNucleusUsed,dirac4Component:!!H.dirac4Component,totalSmallComponentNormSq:H.totalSmallComponentNormSq??0,relativisticMethod:H.relativisticMethod,resolverStatus:H.resolverStatus,perScfCpuReadbacks:H.perScfCpuReadbacks,integratedElectrons:H.integratedElectrons,orbitals:H.orbitals},electromagnetic:{isMetal:W.isMetal,bandGapEv:W.bandGapEv,mbjCParameter:U.mbjCParameter??W.mbjCParameter??null,dftUHubbardEv:U.dftUHubbardEv??W.dftUHubbardEv??0,dftUExchangeSplittingEv:U.dftUExchangeSplittingEv??0,fermiEnergyEv:U.fermiEnergyEv,dosAtFermiStatesPerEvAtom:U.dosAtFermiStatesPerEvAtom,plasmaEnergyEv:W.plasmaEnergyEv,drudeDampingEv:W.drudeDampingEv,interbandOscillators:W.interbandOscillators,workFunctionEv:W.workFunctionEv,electricalConductivitySPerM:W.electricalConductivitySPerM,electricalResistivityOhmM:W.electricalResistivityOhmM,mottSdKasuyaApplied:!!W.mottSdKasuyaApplied,staticDielectricConstant:W.staticDielectricConstant,magneticPhase:W.magneticPhase,stonerProduct:W.stonerProduct,magneticMomentMuB:W.magneticMomentMuB,curieOrNeelTempK:W.curieOrNeelTempK,magneticSusceptibilitySi:W.magneticSusceptibilitySi,superconductingTcK:W.superconductingTcK,opticalSrgb:W.opticalSrgb,refractiveIndex550Nm:W.refractiveIndex550Nm,reflectance550Nm:W.reflectance550Nm,thinFilmOptics:W.thinFilmOptics??null,spectralWavelengthsNm:W.spectralWavelengthsNm,spectralReflectance:W.spectralReflectance,spectralNRe:W.spectralNRe,spectralAbsorptionPerM:W.spectralAbsorptionPerM,oscillatorSource:W.provenance?.oscillatorSource??`none`},mechanical:{bulkDftVersion:U.bulkDftVersion??2,crystalStructure:U.crystalStructure,ice9StructureId:U.ice9StructureId??null,ice9StructureName:U.ice9StructureName??null,bondingTopology:U.bondingTopology??null,disorderCorrelationLengthA:U.disorderCorrelationLengthA??null,opticallyIsotropic:!!(U.opticallyIsotropic??!0),habitKind:U.wulffHabit?.habitKind??null,spaceGroup:U.spaceGroup,coordinationNumber:U.coordinationNumber,latticeConstantA:U.latticeConstantA,wignerSeitzRadiusBohr:U.wignerSeitzRadiusBohr,densityKgPerM3:U.densityKgPerM3,cohesiveEnergyEv:U.cohesiveEnergyEv,bulkModulusPa:U.bulkModulusPa,shearModulusPa:U.shearModulusPa,poissonRatio:U.poissonRatio,elasticConstantsGPa:U.elasticConstantsGPa,soundSpeedLongMPerS:U.soundSpeedLongMPerS,soundSpeedTransMPerS:U.soundSpeedTransMPerS,debyeTemperatureK:U.debyeTemperatureK},thermodynamic:{temperatureK:h,heatCapacityCvJPerKgK:K.heatCapacityCvJPerKgK,heatCapacityCpJPerKgK:K.heatCapacityCpJPerKgK,thermalExpansionVolPerK:K.thermalExpansionVolPerK,meltingPointK:K.meltingPointK,boilingPointK:K.boilingPointK,latentHeatFusionJPerKg:K.latentHeatFusionJPerKg,latentHeatVaporizationJPerKg:K.latentHeatVaporizationJPerKg,meltingSlopeKPerLogP:K.meltingSlopeKPerLogP,boilingSlopeKPerLogP:K.boilingSlopeKPerLogP,liquidDensityKgPerM3:K.liquidDensityKgPerM3,dynamicViscosityLiquidPaS:K.dynamicViscosityLiquidPaS,dynamicViscosityGasPaS:K.dynamicViscosityGasPaS,surfaceTensionNPerM:K.surfaceTensionNPerM,thermalConductivityWPerMK:K.thermalConductivityWPerMK,potentialModel:K.potential.modelName,mdEnergyEv:K.mdTelemetry?.totalEnergyEv??null,mdTempK:K.mdTelemetry?.temperatureK??null,mdPressureGPa:K.mdTelemetry?.pressureGPa??null,mdMsdA2:K.mdTelemetry?.msdA2??null},provenance:{status:W.provenance?.status===`hybrid-webgpu-spectral-cpu-oscillators`?`hybrid-webgpu-spectral-cpu-oscillators`:`webgpu-derived`,scientificValidation:!1,extrapolationPolicy:`fail-closed`}}),J=N(I,q);return Object.freeze({bundle:q,g7Advisory:J,ice9ClosureRef:G,visualData:Object.freeze({nuclear:R,atom:H,bulk:U,em:W,thermo:K})})}var F=`ulg.optics.photon-shell-fdtd-2d-webgpu.v1`,I=`ulg.nuclear.tunneling-tdse-webgpu.v1`,L=16384,R=2e-8,z=.5,B=z*R/299792458,V=6582119569e-25,H=1239.841984,U=.36,W=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128});function G(e={},{probeWavelengthNm:t=535}={}){let n=!!e?.isMetal,r=n?Math.max(.5,Math.min(24,Number(e?.plasmaEnergyEv)||8)):0,i=n?Math.max(.05,Math.min(4,Number(e?.drudeDampingEv)||Math.max(.15,r/25))):0,a=[];if(n){let t=Array.isArray(e?.interbandOscillators)?e.interbandOscillators:[],n=r*r;for(let e=0;e<Math.min(4,t.length);e+=1){let r=t[e],i=Math.max(.25,Math.min(18,Number(r.energyEv)||3)),o=Math.max(.12,Math.min(6,Number(r.dampingEv)||.45)),s=Math.max(0,Math.min(8,Number(r.strengthWeight)||0)),c=U*n*s/(i*i);a.push({energyEv:i,dampingEv:o,deltaEps:Math.min(25,c),label:r.transitionLabel||`Interband #${e+1}`})}}else{let t=Math.max(.25,Math.min(18,Number(e?.bandGapEv)||5)),n=Number(e?.refractiveIndex550Nm),r=Number.isFinite(n)&&n>=1.005?Math.min(3.8,n):Math.min(3.8,Math.sqrt(1+(13.6/(t+3.47))**2)),i=H/550,o=Math.max(i*1.48,t+1.65),s=Math.max(.02,r*r-1)*(1-i*i/(o*o));if(a.push({energyEv:o,dampingEv:t<3.4?.42:.06,deltaEps:Math.min(16,Math.max(.02,s)),label:`Valence→Cond UV (${o.toFixed(1)} eV)`}),t<3.35){let e=Math.max(.6,t+.35);a.push({energyEv:e,dampingEv:Math.max(.25,.22*t),deltaEps:Math.min(4,Math.max(.15,(3.4-t)*.6)),label:`Band-Edge (${e.toFixed(2)} eV)`})}}for(;a.length<4;)a.push({energyEv:10,dampingEv:1,deltaEps:0,label:`inactive`});let o=B/V,s=r*o,c=i*o,l=n?(1-.5*c)/(1+.5*c):0,u=n?s*s/(1+.5*c):0,d=a.map(e=>{let t=e.energyEv*o,n=1.35/Math.sqrt(1+Math.max(0,e.deltaEps)),r=Math.min(t,n),i=e.dampingEv*o,a=1+.5*i;return{a:(1-.5*i)/a,b:r*r/a,c:e.deltaEps,active:+(e.deltaEps>1e-6),...e}}),f=[610,535,440,Math.max(380,Math.min(780,Number(t)||535))],p=f.map(e=>H/e*o);return Object.freeze({isMetal:n,plasmaEv:r,drudeGammaEv:i,kDrude:l,betaDrude:u,oscillators:Object.freeze(d),wavelengthsNm:Object.freeze(f),omegaDtChannels:Object.freeze(p),expectedIor550:Number(e?.refractiveIndex550Nm)||1,slabX0:64,slabX1:104,incidenceDeg:24})}function K(e){let t=Math.max(0,Math.min(1,Number(e)||0));return t<=.0031308?12.92*t:1.055*t**(1/2.4)-.055}function ee(e,t){let n=H/Math.max(200,t),r=1,i=0;if(e.isMetal&&e.plasmaEv>0){let t=e.plasmaEv*e.plasmaEv,a=n*n,o=n*e.drudeGammaEv,s=Math.max(1e-30,a*a+o*o);r-=t*a/s,i+=t*o/s}for(let t of e.oscillators){if(!(t.deltaEps>1e-6))continue;let e=t.deltaEps*t.energyEv*t.energyEv,a=t.energyEv*t.energyEv-n*n,o=-t.dampingEv*n,s=Math.max(1e-30,a*a+o*o);r+=e*a/s,i-=e*o/s}let a=Math.hypot(r,i),o=Math.sqrt(Math.max(0,.5*(a+r))),s=Math.sqrt(Math.max(0,.5*(a-r))),c=(o-1)*(o-1)+s*s,l=Math.max(1e-30,(o+1)*(o+1)+s*s);return{nRe:o,kIm:s,reflectance:Math.max(0,Math.min(1,c/l))}}var q=`
struct Fdtd2dParams {
  nx: u32,
  ny: u32,
  n_channels: u32,
  step_index: u32,

  slab_x0: u32,
  slab_x1: u32,
  src_x: u32,
  sensor_x: u32,

  tr_sensor_x: u32,
  src_y_center: u32,
  pml_width: u32,
  pad0: u32,

  courant: f32,
  k_drude: f32,
  beta_drude: f32,
  pulse_t0: f32,

  pulse_width: f32,
  sin_theta: f32,
  cos_theta: f32,
  beam_waist: f32,

  omega_dt: vec4<f32>,
  osc_a: vec4<f32>,
  osc_b: vec4<f32>,
  osc_c: vec4<f32>,
};

@group(0) @binding(0) var<uniform> p: Fdtd2dParams;
@group(0) @binding(1) var<storage, read_write> ez_field: array<f32>;
@group(0) @binding(2) var<storage, read_write> hx_field: array<f32>;
@group(0) @binding(3) var<storage, read_write> hy_field: array<f32>;
@group(0) @binding(4) var<storage, read_write> j_drude: array<f32>;
@group(0) @binding(5) var<storage, read_write> p_curr: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> p_prev: array<vec4<f32>>;
@group(0) @binding(7) var<storage, read_write> shell_state: array<vec4<f32>>; // (P_tot, J_D, abs_inst, Ez)
@group(0) @binding(8) var<storage, read_write> obs_accum: array<vec4<f32>>;

fn boundary_damp(x: u32, y: u32) -> f32 {
  let w = f32(p.pml_width);
  let dx_l = max(0.0, w - f32(x)) / w;
  let dx_r = max(0.0, f32(x) - (f32(p.nx - 1u) - w)) / w;
  let dy_b = max(0.0, w - f32(y)) / w;
  let dy_t = max(0.0, f32(y) - (f32(p.ny - 1u) - w)) / w;
  let d = max(max(dx_l, dx_r), max(dy_b, dy_t));
  if (d <= 0.0) { return 1.0; }
  return exp(-0.24 * d * d * d);
}

fn slab_mask(x: u32, y: u32) -> f32 {
  if (x < p.slab_x0 || x > p.slab_x1 || y < p.pml_width || y > p.ny - 1u - p.pml_width) {
    return 0.0;
  }
  if (x == p.slab_x0 || x == p.slab_x1) { return 0.5; }
  return 1.0;
}

fn oblique_packet_source(ch: u32, y: u32, t_step: f32) -> f32 {
  let dy = f32(y) - f32(p.src_y_center);
  let waist = max(4.0, p.beam_waist);
  let spat = exp(-0.5 * (dy / waist) * (dy / waist));
  if (spat < 1e-4) { return 0.0; }
  // Phase lag along Y launches a crisp collimated photon wavepacket at oblique angle theta_inc!
  let k_vac = p.omega_dt[ch] / max(0.05, p.courant);
  let t_delay = (dy * p.sin_theta) / max(0.05, p.courant);
  let dt_rel = (t_step - t_delay) - p.pulse_t0;
  let env = exp(-0.5 * (dt_rel / max(4.0, p.pulse_width)) * (dt_rel / max(4.0, p.pulse_width)));
  if (env < 1e-5) { return 0.0; }
  return spat * env * sin(p.omega_dt[ch] * (t_step - p.pulse_t0) - k_vac * dy * p.sin_theta);
}

@compute @workgroup_size(64)
fn fdtd2d_step_h(@builtin(global_invocation_id) gid: vec3<u32>) {
  let cells_per_ch = p.nx * p.ny;
  let total = cells_per_ch * p.n_channels;
  let idx = gid.x;
  if (idx >= total) { return; }

  let ch = idx / cells_per_ch;
  let rem = idx % cells_per_ch;
  let x = rem % p.nx;
  let y = rem / p.nx;
  let base = ch * cells_per_ch;
  let damp = boundary_damp(x, y);

  if (y + 1u < p.ny) {
    let dez_dy = ez_field[base + (y + 1u) * p.nx + x] - ez_field[idx];
    hx_field[idx] = damp * (hx_field[idx] - p.courant * dez_dy);
  }
  if (x + 1u < p.nx) {
    let dez_dx = ez_field[base + y * p.nx + (x + 1u)] - ez_field[idx];
    var hy_new = damp * (hy_field[idx] + p.courant * dez_dx);
    // Unidirectional rightward TF/SF magnetic injection along x = src_x - 1
    if (x + 1u == p.src_x && y >= p.pml_width && y < p.ny - p.pml_width) {
      let e_inc = oblique_packet_source(ch, y, f32(p.step_index));
      hy_new = hy_new - p.courant * e_inc;
    }
    hy_field[idx] = hy_new;
  }

  // Exact time-symmetric half-step polarization current updates (n-1/2 -> n+1/2)
  // using integer-step E^n and P^n (zero spurious phase lead; 100% passive for any gamma >= 0!):
  //   p_prev stores J_k^{n+1/2} = dP_k/dt * dt; p_curr stores P_k^n!
  let mask = slab_mask(x, y);
  if (mask > 0.0) {
    let e_n = ez_field[idx];
    let p_n = p_curr[idx];
    let j_k_old = p_prev[idx];
    let j_d_new = damp * (p.k_drude * j_drude[idx] + (p.beta_drude * mask) * e_n);
    let j_k_new = damp * (p.osc_a * j_k_old + p.osc_b * ((p.osc_c * mask) * e_n - p_n));
    j_drude[idx] = j_d_new;
    p_prev[idx] = j_k_new;
  }
}

@compute @workgroup_size(64)
fn fdtd2d_step_e_and_shells(@builtin(global_invocation_id) gid: vec3<u32>) {
  let cells_per_ch = p.nx * p.ny;
  let total = cells_per_ch * p.n_channels;
  let idx = gid.x;
  if (idx >= total) { return; }

  let ch = idx / cells_per_ch;
  let rem = idx % cells_per_ch;
  let x = rem % p.nx;
  let y = rem / p.nx;
  if (x == 0u || y == 0u || x + 1u >= p.nx || y + 1u >= p.ny) {
    ez_field[idx] = 0.0;
    shell_state[idx] = vec4<f32>(0.0);
    return;
  }

  let base = ch * cells_per_ch;
  let damp = boundary_damp(x, y);
  let e_old = ez_field[idx];
  let dhy_dx = hy_field[idx] - hy_field[base + y * p.nx + (x - 1u)];
  let dhx_dy = hx_field[idx] - hx_field[base + (y - 1u) * p.nx + x];
  let curl_h = dhy_dx - dhx_dy;

  var src_corr = 0.0;
  if (x == p.src_x && y >= p.pml_width && y < p.ny - p.pml_width) {
    let t_h = f32(p.step_index) + 0.5 + (0.5 * p.cos_theta) / max(0.05, p.courant);
    let e_inc_h = oblique_packet_source(ch, y, t_h);
    src_corr = p.courant * p.cos_theta * e_inc_h;
  }

  let mask = slab_mask(x, y);
  if (mask <= 0.0) {
    let e_new = damp * (e_old + p.courant * curl_h + src_corr);
    ez_field[idx] = e_new;
    shell_state[idx] = vec4<f32>(0.0, 0.0, 0.0, e_new);
    return;
  }

  // Exact integer-step update E^{n+1} & P_k^{n+1} from half-step H^{n+1/2}, J_D^{n+1/2}, J_k^{n+1/2}!
  let j_d = j_drude[idx];
  let j_k = p_prev[idx];
  let j_k_sum = j_k.x + j_k.y + j_k.z + j_k.w;
  let p_new = damp * (p_curr[idx] + j_k);
  let e_new = damp * (e_old + p.courant * curl_h + src_corr - j_d - j_k_sum);

  ez_field[idx] = e_new;
  p_curr[idx] = p_new;

  let e_mid = 0.5 * (e_new + e_old);
  let p_tot = p_new.x + p_new.y + p_new.z + p_new.w;
  let abs_inst = e_mid * (j_d + j_k_sum);
  shell_state[idx] = vec4<f32>(p_tot, j_d, abs_inst, e_new);
}

var<workgroup> sh_inc: array<f32, 64>;
var<workgroup> sh_ref: array<f32, 64>;
var<workgroup> sh_tr: array<f32, 64>;
var<workgroup> sh_abs: array<f32, 64>;
var<workgroup> sh_e2: array<f32, 64>;
var<workgroup> sh_grad2: array<f32, 64>;
var<workgroup> sh_sx_slab: array<f32, 64>;
var<workgroup> sh_sy_slab: array<f32, 64>;

@compute @workgroup_size(64)
fn fdtd2d_reduce_observables(
  @builtin(workgroup_id) wg_id: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let ch = wg_id.x;
  let tid = lid.x;
  if (ch >= p.n_channels) { return; }
  let cells_per_ch = p.nx * p.ny;
  let base = ch * cells_per_ch;

  var loc_inc = 0.0;
  var loc_ref = 0.0;
  var loc_tr = 0.0;
  var loc_abs = 0.0;
  var loc_e2 = 0.0;
  var loc_grad2 = 0.0;
  var loc_sx_slab = 0.0;
  var loc_sy_slab = 0.0;

  // 1. Poynting flux across vertical sensor lines (S_x = -E_z * H_y)
  for (var y = p.pml_width + tid; y < p.ny - p.pml_width; y = y + 64u) {
    // Left sensor plane x = sensor_x: rightward (+S_x) = incident, leftward (-S_x) = reflected!
    let idx_l = base + y * p.nx + p.sensor_x;
    let ez_l = ez_field[idx_l];
    let hy_l = 0.5 * (hy_field[idx_l] + hy_field[idx_l - 1u]);
    let sx_l = -ez_l * hy_l * p.courant;
    if (sx_l > 0.0) {
      loc_inc = loc_inc + sx_l;
    } else {
      loc_ref = loc_ref + (-sx_l);
    }

    // Right exit sensor plane x = tr_sensor_x: rightward (+S_x) = transmitted!
    let idx_r = base + y * p.nx + p.tr_sensor_x;
    let ez_r = ez_field[idx_r];
    let hy_r = 0.5 * (hy_field[idx_r] + hy_field[idx_r - 1u]);
    let sx_r = -ez_r * hy_r * p.courant;
    if (sx_r > 0.0) {
      loc_tr = loc_tr + sx_r;
    }
  }

  // 2. Interior slab absorption, 2D spatial wavevector compression k_slab^2, and Snell Poynting angle!
  let sx0 = p.slab_x0;
  let sx1 = p.slab_x1;
  let slab_w = sx1 - sx0 + 1u;
  let y0 = p.pml_width + 2u;
  let y1 = p.ny - p.pml_width - 2u;
  let slab_h = y1 - y0;
  let slab_total = slab_w * slab_h;
  for (var k = tid; k < slab_total; k = k + 64u) {
    let lx = k % slab_w;
    let ly = k / slab_w;
    let x = sx0 + lx;
    let y = y0 + ly;
    let idx = base + y * p.nx + x;
    let ss = shell_state[idx];
    loc_abs = loc_abs + ss.z;

    if (x >= sx0 + 3u && x <= sx1 - 3u) {
      let ez = ez_field[idx];
      let dex = 0.5 * (ez_field[idx + 1u] - ez_field[idx - 1u]);
      let dey = 0.5 * (ez_field[idx + p.nx] - ez_field[idx - p.nx]);
      loc_e2 = loc_e2 + ez * ez;
      loc_grad2 = loc_grad2 + (dex * dex + dey * dey);

      let hy = 0.5 * (hy_field[idx] + hy_field[idx - 1u]);
      let hx = 0.5 * (hx_field[idx] + hx_field[idx - p.nx]);
      // TM_z Poynting vector: S_x = -E_z * H_y, S_y = +E_z * H_x
      let sx = -ez * hy;
      let sy = ez * hx;
      if (sx > 0.0) {
        loc_sx_slab = loc_sx_slab + sx;
        loc_sy_slab = loc_sy_slab + sy;
      }
    }
  }

  sh_inc[tid] = loc_inc;
  sh_ref[tid] = loc_ref;
  sh_tr[tid] = loc_tr;
  sh_abs[tid] = loc_abs;
  sh_e2[tid] = loc_e2;
  sh_grad2[tid] = loc_grad2;
  sh_sx_slab[tid] = loc_sx_slab;
  sh_sy_slab[tid] = loc_sy_slab;
  workgroupBarrier();

  for (var stride = 32u; stride > 0u; stride = stride >> 1u) {
    if (tid < stride) {
      sh_inc[tid] = sh_inc[tid] + sh_inc[tid + stride];
      sh_ref[tid] = sh_ref[tid] + sh_ref[tid + stride];
      sh_tr[tid] = sh_tr[tid] + sh_tr[tid + stride];
      sh_abs[tid] = sh_abs[tid] + sh_abs[tid + stride];
      sh_e2[tid] = sh_e2[tid] + sh_e2[tid + stride];
      sh_grad2[tid] = sh_grad2[tid] + sh_grad2[tid + stride];
      sh_sx_slab[tid] = sh_sx_slab[tid] + sh_sx_slab[tid + stride];
      sh_sy_slab[tid] = sh_sy_slab[tid] + sh_sy_slab[tid + stride];
    }
    workgroupBarrier();
  }

  if (tid == 0u) {
    let o0 = obs_accum[ch * 2u + 0u];
    let o1 = obs_accum[ch * 2u + 1u];
    obs_accum[ch * 2u + 0u] = vec4<f32>(
      o0.x + sh_inc[0],
      o0.y + sh_ref[0],
      o0.z + sh_tr[0],
      o0.w + sh_abs[0]
    );
    obs_accum[ch * 2u + 1u] = vec4<f32>(
      o1.x + sh_e2[0],
      o1.y + sh_grad2[0],
      o1.z + sh_sx_slab[0],
      o1.w + sh_sy_slab[0]
    );
  }
}
`,J=new WeakMap;function te(e){let t=J.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg-photon-shell-fdtd-2d-wgsl`,code:q}),r=e.createBindGroupLayout({label:`ulg-photon-shell-fdtd-2d-bgl`,entries:[{binding:0,visibility:4,buffer:{type:`uniform`}},{binding:1,visibility:4,buffer:{type:`storage`}},{binding:2,visibility:4,buffer:{type:`storage`}},{binding:3,visibility:4,buffer:{type:`storage`}},{binding:4,visibility:4,buffer:{type:`storage`}},{binding:5,visibility:4,buffer:{type:`storage`}},{binding:6,visibility:4,buffer:{type:`storage`}},{binding:7,visibility:4,buffer:{type:`storage`}},{binding:8,visibility:4,buffer:{type:`storage`}}]}),i=e.createPipelineLayout({bindGroupLayouts:[r]});return t={bgl:r,stepHPipe:e.createComputePipeline({label:`ulg-fdtd2d-step-h`,layout:i,compute:{module:n,entryPoint:`fdtd2d_step_h`}}),stepEPipe:e.createComputePipeline({label:`ulg-fdtd2d-step-e`,layout:i,compute:{module:n,entryPoint:`fdtd2d_step_e_and_shells`}}),reducePipe:e.createComputePipeline({label:`ulg-fdtd2d-reduce`,layout:i,compute:{module:n,entryPoint:`fdtd2d_reduce_observables`}})},J.set(e,t),t}function ne(e,t={},{probeWavelengthNm:n=535,pulseWidthSteps:r=34,pulseT0Steps:i=78}={}){if(!e||typeof e.createComputePipeline!=`function`)throw TypeError(`createPhotonShellOpticsSessionWebGpu requires a valid WebGPU GPUDevice.`);let{bgl:a,stepHPipe:o,stepEPipe:s,reducePipe:c}=te(e),l=L*4,u=l*4,d=l*16,f=e.createBuffer({label:`ulg-fdtd2d-ez`,size:u,usage:W.STORAGE|W.COPY_DST|W.COPY_SRC}),p=e.createBuffer({label:`ulg-fdtd2d-hx`,size:u,usage:W.STORAGE|W.COPY_DST}),m=e.createBuffer({label:`ulg-fdtd2d-hy`,size:u,usage:W.STORAGE|W.COPY_DST}),h=e.createBuffer({label:`ulg-fdtd2d-jd`,size:u,usage:W.STORAGE|W.COPY_DST}),g=e.createBuffer({label:`ulg-fdtd2d-pcurr`,size:d,usage:W.STORAGE|W.COPY_DST}),_=e.createBuffer({label:`ulg-fdtd2d-pprev`,size:d,usage:W.STORAGE|W.COPY_DST}),v=e.createBuffer({label:`ulg-fdtd2d-shell`,size:d,usage:W.STORAGE|W.COPY_DST|W.COPY_SRC}),y=e.createBuffer({size:128,usage:W.STORAGE|W.COPY_DST|W.COPY_SRC}),b=e.createBuffer({size:128,usage:W.MAP_READ|W.COPY_DST}),x=Array.from({length:24},()=>e.createBuffer({size:144,usage:W.UNIFORM|W.COPY_DST})),S=x.map(t=>e.createBindGroup({layout:a,entries:[t,f,p,m,h,g,_,v,y].map((e,t)=>({binding:t,resource:{buffer:e}}))})),C=G(t,{probeWavelengthNm:n}),w=0,T=null,E=!1,D=new Float32Array(l),O=new Float32Array(l*4),k=new Float32Array(32),A=24*Math.PI/180,j=Math.sin(A),M=Math.cos(A);function N(t,n){let a=new ArrayBuffer(144),o=new Uint32Array(a),s=new Float32Array(a);o[0]=128,o[1]=128,o[2]=4,o[3]=n>>>0,o[4]=C.slabX0,o[5]=C.slabX1,o[6]=18,o[7]=42,o[8]=110,o[9]=36,o[10]=12,o[11]=0,s[12]=z,s[13]=C.kDrude,s[14]=C.betaDrude,s[15]=i,s[16]=r,s[17]=j,s[18]=M,s[19]=11.5;for(let e=0;e<4;e+=1)s[20+e]=C.omegaDtChannels[e],s[24+e]=C.oscillators[e].a,s[28+e]=C.oscillators[e].b,s[32+e]=C.oscillators[e].c;e.queue.writeBuffer(t,0,a)}function P(n=null,{nextProbeWavelengthNm:r=null}={}){E||((n||r!=null)&&(C=G(n||t,{probeWavelengthNm:r??C.wavelengthsNm[3]}),n&&(t=n)),w=0,e.queue.writeBuffer(f,0,D),e.queue.writeBuffer(p,0,D),e.queue.writeBuffer(m,0,D),e.queue.writeBuffer(h,0,D),e.queue.writeBuffer(g,0,O),e.queue.writeBuffer(_,0,O),e.queue.writeBuffer(v,0,O),e.queue.writeBuffer(y,0,k))}P();function I(t=4){if(E)return;let n=Math.max(1,Math.min(24,Math.trunc(t)));for(let e=0;e<n;e+=1)N(x[e],w+e);let r=Math.ceil(l/64),i=e.createCommandEncoder({label:`ulg-fdtd2d-batch`}),a=i.beginComputePass({label:`ulg-fdtd2d-pass`});for(let e=0;e<n;e+=1){let t=S[e];a.setPipeline(o),a.setBindGroup(0,t),a.dispatchWorkgroups(r),a.setPipeline(s),a.setBindGroup(0,t),a.dispatchWorkgroups(r),a.setPipeline(c),a.setBindGroup(0,t),a.dispatchWorkgroups(4)}a.end(),e.queue.submit([i.finish()]),w+=n}async function R({nonBlocking:t=!1}={}){if(E)return null;for(;T;){if(t)return null;try{await T}catch{}if(E)return null}let n=(async()=>{if(E)return null;let t=w,n=C,r=e.createCommandEncoder({label:`ulg-fdtd2d-read-obs`});r.copyBufferToBuffer(y,0,b,0,128),e.queue.submit([r.finish()]);try{await b.mapAsync(W.MAP_READ)}catch(e){if(E||e?.name===`AbortError`)return null;throw e}if(E){try{b.unmap()}catch{}return null}let i;try{i=new Float32Array(b.getMappedRange().slice(0,128))}finally{try{b.unmap()}catch{}}let a=[];for(let e=0;e<4;e+=1){let t=e*8,r=i[t+0],o=i[t+1],s=i[t+2],c=i[t+3],l=i[t+4],u=i[t+5],d=i[t+6],f=i[t+7],p=r>1e-4,m=p?Math.max(0,Math.min(1.1,o/r)):0,h=p?Math.max(0,Math.min(1.1,s/r)):0,g=p?Math.max(0,Math.min(1.1,c/r)):0,_=n.omegaDtChannels[e]/z,v=null;if(!n.isMetal&&l>.001&&u>1e-6&&_>1e-5){let e=Math.asin(Math.min(.99,Math.sqrt(u/l)))/_;Number.isFinite(e)&&e>=.95&&e<=5.5&&(v=e)}let y=null,b=null;if(!n.isMetal&&d>.001){let e=Math.atan2(Math.abs(f),d);if(b=e*180/Math.PI,e>.04){let t=j/Math.sin(e);Number.isFinite(t)&&t>=.95&&t<=5.5&&(y=t)}}let x=ee(n,n.wavelengthsNm[e]);a.push(Object.freeze({wavelengthNm:n.wavelengthsNm[e],photonEv:H/n.wavelengthsNm[e],fluxInc:r,fluxRef:o,fluxTr:s,fluxAbs:c,reflectance:m,transmittance:h,absorption:g,energyBalance:m+h+g,nPhaseFdtd:v,nSnellFdtd:y,refractAngleDeg:b,nMeasuredFdtd:v??y??null,analyticNRe:x.nRe,analyticKIm:x.kIm,analyticReflectance:x.reflectance}))}let o=Math.max(0,Math.min(1,a[0].reflectance)),s=Math.max(0,Math.min(1,a[1].reflectance)),c=Math.max(0,Math.min(1,a[2].reflectance)),l=[K(o),K(s),K(c)];return Object.freeze({schema:F,stepIndex:t,simTimeFs:t*B*0x38d7ea4c68000,isMetal:n.isMetal,plasmaEv:n.plasmaEv,drudeGammaEv:n.drudeGammaEv,oscillators:n.oscillators,channels:Object.freeze(a),emergentReflectedSrgb:Object.freeze(l),analyticReflectedSrgb:Object.freeze([K(a[0].analyticReflectance),K(a[1].analyticReflectance),K(a[2].analyticReflectance)])})})();T=n;try{return await n}finally{T===n&&(T=null)}}async function V(e=16,{readObs:t=!0}={}){let n=Math.max(1,Math.trunc(e));for(;n>0;){let e=Math.min(24,n);I(e),n-=e}return t?R({nonBlocking:!1}):null}function U(){E=!0;for(let e of[f,p,m,h,g,_,v,y,b,...x])try{e.destroy()}catch{}}return Object.freeze({schema:F,nx:128,ny:128,nCells:L,nChannels:4,slabX0:64,slabX1:104,eFieldBuffer:f,ezFieldBuffer:f,hxFieldBuffer:p,hyFieldBuffer:m,shellPowerBuffer:v,shellStateBuffer:v,getParams:()=>C,getStepIndex:()=>w,reset:P,stepSync:I,stepBatch:V,readTelemetry:R,destroy:U})}var Y=256,re=`
struct TdseParams {
  n: u32,
  r_touch_idx: u32,
  r_turn_idx: u32,
  pad0: u32,
  inv_2mu_dx2: f32,
  dt_scale: f32,
  cap_start: f32,
  cap_strength: f32,
};

@group(0) @binding(0) var<uniform> p: TdseParams;
@group(0) @binding(1) var<storage, read> pot_v: array<f32>;
@group(0) @binding(2) var<storage, read_write> psi_re: array<f32>;
@group(0) @binding(3) var<storage, read_write> psi_im: array<f32>;
@group(0) @binding(4) var<storage, read_write> prob_out: array<f32>;

@compute @workgroup_size(64)
fn tdse_step_re(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let n = p.n;
  if (i >= n) { return; }
  if (i == 0u || i + 1u == n) { psi_re[i] = 0.0; return; }
  let lap = psi_im[i + 1u] - 2.0 * psi_im[i] + psi_im[i - 1u];
  let h_im = -p.inv_2mu_dx2 * lap + pot_v[i] * psi_im[i];
  var next_re = psi_re[i] + p.dt_scale * h_im;
  let frac = f32(i) / f32(n - 1u);
  if (frac > p.cap_start) {
    let s = (frac - p.cap_start) / max(0.01, 1.0 - p.cap_start);
    next_re = next_re * exp(-p.cap_strength * s * s);
  }
  psi_re[i] = next_re;
}

@compute @workgroup_size(64)
fn tdse_step_im(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let n = p.n;
  if (i >= n) { return; }
  if (i == 0u || i + 1u == n) { psi_im[i] = 0.0; prob_out[i] = 0.0; return; }
  let lap = psi_re[i + 1u] - 2.0 * psi_re[i] + psi_re[i - 1u];
  let h_re = -p.inv_2mu_dx2 * lap + pot_v[i] * psi_re[i];
  let prev_im = psi_im[i];
  var next_im = prev_im - p.dt_scale * h_re;
  let frac = f32(i) / f32(n - 1u);
  if (frac > p.cap_start) {
    let s = (frac - p.cap_start) / max(0.01, 1.0 - p.cap_start);
    next_im = next_im * exp(-p.cap_strength * s * s);
  }
  psi_im[i] = next_im;
  // Exact Visscher (1991) time-centered conserved probability density P(t_n) = Re(t_n)^2 + Im(t_n - dt/2) * Im(t_n + dt/2)!
  prob_out[i] = max(0.0, psi_re[i] * psi_re[i] + prev_im * next_im);
}
`,ie=new WeakMap;function ae(e){let t=ie.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg-nuclear-tdse-wgsl`,code:re}),r=e.createBindGroupLayout({entries:[{binding:0,visibility:4,buffer:{type:`uniform`}},{binding:1,visibility:4,buffer:{type:`read-only-storage`}},{binding:2,visibility:4,buffer:{type:`storage`}},{binding:3,visibility:4,buffer:{type:`storage`}},{binding:4,visibility:4,buffer:{type:`storage`}}]}),i=e.createPipelineLayout({bindGroupLayouts:[r]});return t={bgl:r,stepRe:e.createComputePipeline({layout:i,compute:{module:n,entryPoint:`tdse_step_re`}}),stepIm:e.createComputePipeline({layout:i,compute:{module:n,entryPoint:`tdse_step_im`}})},ie.set(e,t),t}function oe(e,t){if(!e||typeof e.createComputePipeline!=`function`)return null;let{bgl:n,stepRe:r,stepIm:i}=ae(e),a=t?.alphaWkb,o=(Array.isArray(a?.rFm)||ArrayBuffer.isView(a?.rFm))&&a.rFm.length>=8,s=(Array.isArray(a?.vMeV)||ArrayBuffer.isView(a?.vMeV))&&a.vMeV.length===a?.rFm?.length,c=o?a.rFm:Array.from({length:64},(e,t)=>t/63*45),l=s?a.vMeV:c.map(e=>e<6?-20:120/e),u=Math.max(24,Number(c[c.length-1])||45),d=Math.max(2.5,Number(a?.rTouchFm)||(t?.chargeRadiusFm||4)*1.35),f=u/(Y-1),p=new Float32Array(Y),m=new Float32Array(Y),h=1;for(let e=0;e<Y;e+=1){let t=e*f;p[e]=t;let n=t/u*(c.length-1),r=Math.max(0,Math.min(c.length-2,Math.floor(n))),i=Math.max(0,Math.min(1,n-r)),a=l[r]*(1-i)+l[r+1]*i;m[e]=a,a>h&&(h=a)}let g=Number(t?.qAlphaMeV),_=Number.isFinite(g)?g>.05:!!a?.tunnelingAllowed,v=_?Math.max(.25,Math.min(h*.92,g)):0,y=Math.max(5,Number(t?.A)||56),b=Math.max(1,y-4),x=197.32698*197.32698/(2*(Number.isFinite(Number(a?.muMeV))&&Number(a.muMeV)>100?Number(a.muMeV):4*b/(4+b)*931.4941)*f*f),S=4*x+Math.max(h,25),C=.35/Math.max(1,S),w=Math.max(4,Math.min(Y-16,Math.round(d/f))),T=Math.min(Y-12,w+24);if(_){for(let e=w+1;e<Y-4;e+=1)if(m[e]<=v){T=e;break}}else T=Y-2;let E=e.createBuffer({size:32,usage:W.UNIFORM|W.COPY_DST}),D=e.createBuffer({size:Y*4,usage:W.STORAGE|W.COPY_DST}),O=e.createBuffer({size:Y*4,usage:W.STORAGE|W.COPY_DST}),k=e.createBuffer({size:Y*4,usage:W.STORAGE|W.COPY_DST}),A=e.createBuffer({size:Y*4,usage:W.STORAGE|W.COPY_DST|W.COPY_SRC}),j=e.createBuffer({size:Y*4,usage:W.MAP_READ|W.COPY_DST}),M=new ArrayBuffer(32);new Uint32Array(M,0,4).set([Y,w,T,0]),new Float32Array(M,16,4).set([x,C,.88,.08]),e.queue.writeBuffer(E,0,M),e.queue.writeBuffer(D,0,m);let N=e.createBindGroup({layout:n,entries:[E,D,O,k,A].map((e,t)=>({binding:t,resource:{buffer:e}}))}),P=0,F=null,L=!1;function R(){P=0;let t=new Float32Array(Y),n=new Float32Array(Y),r=new Float32Array(Y),i=new Float32Array(Y),a=Math.max(1.5,d*.52),o=Math.max(.75,d*.2),s=Math.max(1,Math.min(Y-2,Math.round(a/f))),c=Math.max(1,-m[s]),l=_?Math.sqrt(Math.max(.1,(v+c*.45)/Math.max(1e-4,x*f*f))):0,u=0;for(let e=1;e<Y-1;e+=1){let r=p[e],i=Math.exp(-.5*((r-a)/o)**2);t[e]=i*Math.cos(l*(r-a)),n[e]=i*Math.sin(l*(r-a)),u+=t[e]*t[e]+n[e]*n[e]}let h=1/Math.sqrt(Math.max(1e-12,u));for(let e=0;e<Y;e+=1)t[e]*=h,n[e]*=h;for(let e=1;e<Y-1;e+=1){let a=t[e+1]-2*t[e]+t[e-1],o=-x*a+m[e]*t[e];r[e]=n[e]-.5*C*o,i[e]=t[e]*t[e]+n[e]*n[e]}e.queue.writeBuffer(O,0,t),e.queue.writeBuffer(k,0,r),e.queue.writeBuffer(A,0,i)}R();async function z(t=12,{nonBlocking:n=!1}={}){if(L)return null;if(F){if(n)return null;try{await F}catch{}if(L)return null}let a=(async()=>{if(L)return null;let n=Math.max(1,Math.min(64,Math.trunc(t))),a=Math.ceil(Y/64),o=e.createCommandEncoder({label:`ulg-nuclear-tdse`}),s=o.beginComputePass();for(let e=0;e<n;e+=1)s.setPipeline(r),s.setBindGroup(0,N),s.dispatchWorkgroups(a),s.setPipeline(i),s.setBindGroup(0,N),s.dispatchWorkgroups(a);if(s.end(),o.copyBufferToBuffer(A,0,j,0,Y*4),e.queue.submit([o.finish()]),P+=n,await j.mapAsync(W.MAP_READ),L){try{j.unmap()}catch{}return null}let c=new Float32Array(j.getMappedRange().slice(0,Y*4));j.unmap();let l=0,u=0,f=0;for(let e=0;e<Y;e+=1)e<=w?l+=c[e]:e<=T?u+=c[e]:f+=c[e];return Object.freeze({schema:I,stepCount:P,rGridFm:p,potRawMeV:m,prob:c,qEffMeV:v,rTouchFm:d,pInside:l,pBarrier:u,pTunneled:f})})();F=a;try{return await a}finally{F===a&&(F=null)}}function B(){L=!0;for(let e of[E,D,O,k,A,j])try{e.destroy()}catch{}}return Object.freeze({schema:I,rGridFm:p,potRawMeV:m,qEffMeV:v,resetWavepacket:R,stepBatch:z,destroy:B})}async function se({closureRegistry:e,materialKey:t=`unknown`,electromagnetic:n={},telemetry:r=null,closureId:i=null}={}){let a=G(n),o={closureId:i||`ulg-photon-shell-fdtd-optics:${t}.v1`,closureKind:`optical-photon-shell-fdtd-dispersion`,inputHash:`${t}:metal=${+!!a.isMetal}:wp=${a.plasmaEv.toFixed(3)}:osc=${a.oscillators.filter(e=>e.active).length}`,methodHash:`maxwell-2d-ade-fdtd-drude-lorentz-webgpu.v1`,execution:{mode:`webgpu-2d-maxwell-ade-fdtd`,params:a,measuredChannels:r?.channels??null,emergentReflectedSrgb:r?.emergentReflectedSrgb??null},validity:{wavelengthNm:[380,780],dxMeters:R,courant:z,incidenceDeg:24},provenance:{schema:F,sourceModule:`src/runtime/material/photonShellOpticsWebGpu.js`,scientificValidation:!1}};return{ref:e?await e.store(o):null,artifact:o}}function ce(e){return!e||typeof e.registerModule!=`function`?null:{opticsMod:e.registerModule({method:{model:`photon-shell-fdtd`,version:`1`},kernel:{sourceModule:`src/runtime/material/photonShellOpticsWebGpu.js`,entryPoint:`fdtd2d_step_e_and_shells`,workgroupSize:64,wgsl:q},parameterSchema:{steps:{type:`number`,min:1,max:4096},probeWavelengthNm:{type:`number`,min:380,max:780}},stateLayout:{tensorId:`fdtd2d_em_shell_fields`,dtype:`f32`,components:4},stepCapsule:async(e,t)=>{let n=t?.device;if(!n)throw Error(`photon-shell-fdtd@1 requires a WebGPU device`);let r=e?.parameters||{},i=ne(n,r.electromagnetic||{},{probeWavelengthNm:r.probeWavelengthNm??535});try{return{status:`ok`,telemetry:await i.stepBatch(r.steps??280,{readObs:!0})}}finally{i.destroy()}}}),tdseMod:e.registerModule({method:{model:`nuclear-tunneling-tdse`,version:`1`},kernel:{sourceModule:`src/runtime/material/photonShellOpticsWebGpu.js`,entryPoint:`tdse_step_re`,workgroupSize:64,wgsl:re},parameterSchema:{steps:{type:`number`,min:1,max:2048}},stateLayout:{tensorId:`tdse_wavepacket_prob`,dtype:`f32`,components:1},stepCapsule:async(e,t)=>{let n=t?.device;if(!n)throw Error(`nuclear-tunneling-tdse@1 requires a WebGPU device`);let r=e?.parameters||{},i=oe(n,r.nuclear||{});try{return{status:`ok`,telemetry:await i.stepBatch(r.steps??48)}}finally{i.destroy()}}})}}var le=`ulg.electronic.orbital-cloud-webgpu.v1`,ue=1/137.035999084,X=512,Z=256,Q=Object.freeze({COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128});function $(e){let t=1;for(let n=2;n<=e;n+=1)t*=n;return t}function de(e,t){return t<0||t>e?0:$(e)/($(t)*$(e-t))}function fe(e,t,n){let r=0,i=1;for(let a=0;a<=e;a+=1){let o=a&1?-1:1;r+=o*de(e+t,e-a)/$(a)*i,i*=n}return r}function pe(e,t,n){let r=Math.max(-1,Math.min(1,n)),i=1;if(t>0){let e=Math.sqrt(Math.max(0,(1-r)*(1+r))),n=1;for(let r=1;r<=t;r+=1)i*=-n*e,n+=2}if(e===t)return i;let a=r*(2*t+1)*i;if(e===t+1)return a;let o=0;for(let n=t+2;n<=e;n+=1)o=((2*n-1)*r*a-(n+t-1)*i)/(n-t),i=a,a=o;return o}function me(e,t,n,r){if(!r)return e;let i=0;for(let e=1;e<t;e+=1)i+=2*e*e;let a=Math.max(0,Math.min(2*t*t,e-i)),o=t>1?i-2*(t-1)*(t-1):0,s=t>1?Math.max(0,Math.min(2*(t-1)*(t-1),e-o-a)):0,c=Math.max(0,a-1),l=Math.max(0,e-a-s),u=n<=1?.85:1,d=n>0?.02*((2*n+1)/Math.max(1,t)):0;return Math.max(1,Math.min(e,e-(.35*c+u*s+l)+d))}function he(e,t,n,r){if(!r)return e;let i=(ue*e)**2,a=n<=1?1+i*.36/(Math.max(1,t)*(n+1)):Math.max(.75,1-i*.18/Math.max(1,t));return Math.max(.8,e*a)}function ge({Z:e=26,n:t=3,l:n=2,m:r=0,rGrid:i=null,orbitalU:a=null,screeningExchange:o=!0,relativisticSpinOrbit:s=!0}={}){let c=Math.max(1,Math.min(8,Math.trunc(t))),l=Math.max(0,Math.min(c-1,Math.trunc(n))),u=Math.max(-l,Math.min(l,Math.trunc(r))),d=Math.abs(u),f=new Float32Array(X),p=new Float32Array(X),m=new Float32Array(X),h=new Float32Array(X),g=(Array.isArray(i)||ArrayBuffer.isView(i))&&i.length>=32,_=(Array.isArray(a)||ArrayBuffer.isView(a))&&a.length===i?.length,v=g&&_,y=6,b=`analytic-laguerre-slater`;if(v){b=`webgpu-kohn-sham-eigenstate`;let e=new Float64Array(i.length),t=0;for(let n=0;n<i.length;n+=1){let r=n===0?i[1]-i[0]:n===i.length-1?i[n]-i[n-1]:.5*(i[n+1]-i[n-1]),o=a[n],s=o*o*Math.max(1e-8,r);e[n]=s,t+=s}let n=0;y=Math.max(1.5,i[i.length-1]*.5);for(let r=0;r<i.length;r+=1)if(n+=e[r],n>=t*.994){y=Math.max(.8,Math.min(36,i[r]*1.15));break}let r=0,o=0,s=0,c=0;for(let e=0;e<X;e+=1){let t=(e+.5)/X*y;for(f[e]=t;c+1<i.length&&i[c+1]<t;)c+=1;let n=Math.min(i.length-2,c),l=i[n],u=Math.max(l+1e-9,i[n+1]),d=Math.max(0,Math.min(1,(t-l)/(u-l))),g=a[n]*(1-d)+a[n+1]*d,_=g>=0?1:-1;s!==0&&_!==s&&Math.abs(g)>1e-6&&(o+=1),Math.abs(g)>1e-6&&(s=_),r+=g*g,p[e]=r,m[e]=o,h[e]=_}let l=r>0?1/r:1;for(let e=0;e<X;e+=1)p[e]*=l}else{let t=he(me(e,c,l,o),c,l,s),n=(3*c*c-l*(l+1))/(2*Math.max(.5,t));y=Math.max(1.2,Math.min(42,n*2.55+1.4/Math.sqrt(Math.max(1,t))));let r=Math.sqrt((2*t/c)**3*($(c-l-1)/(2*c*$(c+l)))),i=0,a=0,u=0;for(let e=0;e<X;e+=1){let n=(e+.5)/X*y;f[e]=n;let o=2*t*n/c,s=fe(c-l-1,2*l+1,o),d=n*(r*Math.exp(-.5*o)*o**+l*s),g=d>=0?1:-1;u!==0&&g!==u&&Math.abs(d)>1e-8&&(a+=1),Math.abs(d)>1e-8&&(u=g),i+=d*d,p[e]=i,m[e]=a,h[e]=g}let d=i>0?1/i:1;for(let e=0;e<X;e+=1)p[e]*=d}let x=(ue*me(e,c,l,o))**2,S=s&&l>0?Math.min(.45,x*.65):0,C=Math.min(l,Math.abs(d===l?Math.max(0,d-1):d+1)),w=new Float32Array(Z),T=new Float32Array(Z),E=0,D=1;if(S>0){let e=0,t=0;for(let n=0;n<Z;n+=1){let r=-1+(n+.5)/Z*2,i=pe(l,d,r),a=pe(l,C,r);e+=i*i,t+=a*a}D=t>1e-12?e/t:1}for(let e=0;e<Z;e+=1){let t=-1+(e+.5)/Z*2,n=pe(l,d,t),r=n*n;if(S>0){let e=pe(l,C,t);r=(1-S)*r+S*(e*e*D)}E+=r,w[e]=E,T[e]=n>=0?1:-1}let O=E>0?1/E:1;for(let e=0;e<Z;e+=1)w[e]*=O;let k=new Float32Array(X*4);for(let e=0;e<X;e+=1)k[e*4+0]=f[e]/Math.max(1e-6,y),k[e*4+1]=p[e],k[e*4+2]=m[e],k[e*4+3]=h[e];let A=new Float32Array(Z*2);for(let e=0;e<Z;e+=1)A[e*2+0]=w[e],A[e*2+1]=T[e];return Object.freeze({radialPacked:k,polarPacked:A,rExtentBohr:y,n:c,l,m:u,radialNodeCount:Math.max(0,Math.round(m[X-1])),sourceKind:b})}var _e=`
struct OrbitalSampleParams {
  point_count: u32,
  radial_bins: u32,
  polar_bins: u32,
  seed: u32,
  m_signed: i32,
  m_abs: u32,
  color_mode: u32, // 0 = alternating radial shells (MoonLab), 1 = signed wavefunction phase (+psi / -psi)
  pad0: u32,
};

@group(0) @binding(0) var<uniform> p: OrbitalSampleParams;
// radial_table[i] = vec4(r_norm, cdf, shell_idx, radial_sign)
@group(0) @binding(1) var<storage, read> radial_table: array<vec4<f32>>;
// polar_table[i] = vec2(cdf, polar_sign)
@group(0) @binding(2) var<storage, read> polar_table: array<vec2<f32>>;
// Output points: vec4(x_norm, y_norm, z_norm, packed_meta)
//   packed_meta: sign bit encodes shell/phase color parity (+1 = Color A, -1 = Color B),
//                abs(packed_meta) in (0.1..1.0) encodes radial brightness falloff!
@group(0) @binding(3) var<storage, read_write> points_out: array<vec4<f32>>;

const TWO_PI: f32 = 6.283185307179586;

fn pcg_next(state: ptr<function, u32>) -> u32 {
  let old = *state;
  *state = old * 747796405u + 2891336453u;
  let word = ((old >> ((old >> 28u) + 4u)) ^ old) * 277803737u;
  return (word >> 22u) ^ word;
}

fn rand01(state: ptr<function, u32>) -> f32 {
  return f32(pcg_next(state) & 0x00ffffffu) * (1.0 / 16777216.0);
}

@compute @workgroup_size(64)
fn sample_orbital_cloud(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= p.point_count) { return; }

  var rng = ((idx + 1u) * 1664525u) ^ (p.seed * 22695477u + 1013904223u);
  let _w = pcg_next(&rng);

  // 1. Exact continuous radial inverse-CDF sampling (binary search in 512 bins)
  let u_r = rand01(&rng);
  var lo = 0u;
  var hi = p.radial_bins - 1u;
  for (var iter = 0u; iter < 10u; iter = iter + 1u) {
    let mid = (lo + hi) >> 1u;
    if (radial_table[mid].y < u_r) { lo = mid + 1u; } else { hi = mid; }
  }
  let r_idx = min(lo, p.radial_bins - 1u);
  let r_prev = select(0.0, radial_table[r_idx - 1u].x, r_idx > 0u);
  let r_curr = radial_table[r_idx].x;
  let c_prev = select(0.0, radial_table[r_idx - 1u].y, r_idx > 0u);
  let c_curr = radial_table[r_idx].y;
  let frac_r = clamp((u_r - c_prev) / max(1e-7, c_curr - c_prev), 0.0, 1.0);
  let r_norm = mix(r_prev, r_curr, frac_r);
  let shell_idx = u32(max(0.0, floor(radial_table[r_idx].z + 0.5)));
  let rad_sign = radial_table[r_idx].w;

  // 2. Exact continuous polar inverse-CDF sampling (binary search in 256 bins)
  let u_th = rand01(&rng);
  var plo = 0u;
  var phi_hi = p.polar_bins - 1u;
  for (var iter = 0u; iter < 9u; iter = iter + 1u) {
    let mid = (plo + phi_hi) >> 1u;
    if (polar_table[mid].x < u_th) { plo = mid + 1u; } else { phi_hi = mid; }
  }
  let p_idx = min(plo, p.polar_bins - 1u);
  let pc_prev = select(0.0, polar_table[p_idx - 1u].x, p_idx > 0u);
  let pc_curr = polar_table[p_idx].x;
  let frac_p = clamp((u_th - pc_prev) / max(1e-7, pc_curr - pc_prev), 0.0, 1.0);
  let mu_bin = (f32(p_idx) + frac_p) / f32(p.polar_bins);
  let cos_theta = clamp(-1.0 + 2.0 * mu_bin, -1.0, 1.0);
  let sin_theta = sqrt(max(0.0, 1.0 - cos_theta * cos_theta));
  let pol_sign = polar_table[p_idx].y;

  // 3. Exact azimuthal rejection sampling for cos^2(m phi) or sin^2(m phi)
  var phi = rand01(&rng) * TWO_PI;
  var az_sign = 1.0;
  if (p.m_abs > 0u) {
    let mf = f32(p.m_abs);
    for (var attempt = 0u; attempt < 16u; attempt = attempt + 1u) {
      let cand = rand01(&rng) * TWO_PI;
      let trig = select(sin(mf * cand), cos(mf * cand), p.m_signed > 0);
      if (rand01(&rng) <= trig * trig) {
        phi = cand;
        az_sign = select(-1.0, 1.0, trig >= 0.0);
        break;
      }
    }
  }

  // Standard physics spherical -> 3D viewport (Y-up = polar z-axis for crisp vertical d_z2/p_z lobes!)
  let x = r_norm * sin_theta * cos(phi);
  let y = r_norm * cos_theta;
  let z = r_norm * sin_theta * sin(phi);

  let shade = clamp(0.95 - 0.42 * r_norm, 0.25, 1.0);
  var parity = 1.0;
  if (p.color_mode == 0u) {
    parity = select(-1.0, 1.0, (shell_idx & 1u) == 0u);
  } else {
    let psi_sign = rad_sign * pol_sign * az_sign;
    parity = select(-1.0, 1.0, psi_sign >= 0.0);
  }
  points_out[idx] = vec4<f32>(x, y, z, parity * shade);
}
`,ve=`
struct MolCloudParams {
  point_count: u32,
  atom_count: u32,
  mode: u32, // 0 = Total electron density, 1 = HOMO signed orbital, 2 = LUMO signed orbital
  seed: u32,
  box_half_bohr: f32,
  pad0: f32,
  pad1: f32,
  pad2: f32,
};

@group(0) @binding(0) var<uniform> p: MolCloudParams;
@group(0) @binding(1) var<storage, read> atoms_pos_zeta: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> atoms_weights: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> points_out: array<vec4<f32>>;

fn pcg_next(state: ptr<function, u32>) -> u32 {
  let old = *state;
  *state = old * 747796405u + 2891336453u;
  let word = ((old >> ((old >> 28u) + 4u)) ^ old) * 277803737u;
  return (word >> 22u) ^ word;
}

fn rand01(state: ptr<function, u32>) -> f32 {
  return f32(pcg_next(state) & 0x00ffffffu) * (1.0 / 16777216.0);
}

fn eval_mol_field(pos: vec3<f32>) -> vec2<f32> {
  var rho_tot = 0.0;
  var psi_orb = 0.0;
  for (var a = 0u; a < p.atom_count; a = a + 1u) {
    let az = atoms_pos_zeta[a];
    let aw = atoms_weights[a];
    let r = length(pos - az.xyz);
    let phi = exp(-az.w * r);
    rho_tot = rho_tot + aw.x * phi * phi;
    let c = select(aw.z, aw.y, p.mode == 1u);
    psi_orb = psi_orb + c * phi;
  }
  if (p.mode == 0u) {
    return vec2<f32>(rho_tot, select(-1.0, 1.0, psi_orb >= 0.0));
  }
  return vec2<f32>(psi_orb * psi_orb, select(-1.0, 1.0, psi_orb >= 0.0));
}

@compute @workgroup_size(64)
fn sample_molecular_cloud(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= p.point_count || p.atom_count == 0u) { return; }

  var rng = ((idx + 1u) * 747796405u) ^ (p.seed * 2891336453u + 1234567u);
  let _w = pcg_next(&rng);

  // Seed around a randomly chosen nucleus with exponential radial draw + Metropolis refinement
  let a0 = pcg_next(&rng) % p.atom_count;
  let az0 = atoms_pos_zeta[a0];
  let inv_z = 1.0 / max(0.55, az0.w);

  // Draw initial point near atom center
  let r_init = -log(max(1e-5, rand01(&rng))) * inv_z * 1.15;
  let cz = -1.0 + 2.0 * rand01(&rng);
  let sz = sqrt(max(0.0, 1.0 - cz * cz));
  let ph = rand01(&rng) * 6.2831853;
  var pos = az0.xyz + vec3<f32>(sz * cos(ph), cz, sz * sin(ph)) * r_init;
  var cur = eval_mol_field(pos);

  let step_s = max(0.35, p.box_half_bohr * 0.24);
  for (var mstep = 0u; mstep < 14u; mstep = mstep + 1u) {
    let cand = pos + vec3<f32>(rand01(&rng) - 0.5, rand01(&rng) - 0.5, rand01(&rng) - 0.5) * (2.0 * step_s);
    let ev = eval_mol_field(cand);
    let ratio = ev.x / max(1e-10, cur.x);
    if (ratio >= 1.0 || rand01(&rng) < ratio) {
      pos = cand;
      cur = ev;
    }
  }

  let p_norm = clamp(pos / max(0.5, p.box_half_bohr), vec3<f32>(-1.0), vec3<f32>(1.0));
  let shade = clamp(0.95 - 0.35 * length(p_norm), 0.32, 1.0);
  points_out[idx] = vec4<f32>(p_norm, cur.y * shade);
}
`,ye=new WeakMap;function be(e){let t=ye.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg-orbital-cloud-sampler`,code:_e}),r=e.createComputePipeline({label:`ulg-orbital-cloud-sampler-pipe`,layout:`auto`,compute:{module:n,entryPoint:`sample_orbital_cloud`}}),i=e.createShaderModule({label:`ulg-mol-cloud-sampler`,code:ve});return t={atomPipe:r,molPipe:e.createComputePipeline({label:`ulg-mol-cloud-sampler-pipe`,layout:`auto`,compute:{module:i,entryPoint:`sample_molecular_cloud`}}),atomParamsBuf:e.createBuffer({size:32,usage:Q.UNIFORM|Q.COPY_DST}),radialTableBuf:e.createBuffer({size:X*16,usage:Q.STORAGE|Q.COPY_DST}),polarTableBuf:e.createBuffer({size:Z*8,usage:Q.STORAGE|Q.COPY_DST}),molParamsBuf:e.createBuffer({size:32,usage:Q.UNIFORM|Q.COPY_DST}),molAzBuf:null,molAzSize:0,molWBuf:null,molWSize:0},ye.set(e,t),t}function xe(e,{Z:t=26,n=3,l:r=2,m:i=0,pointCount:a=25e4,rGrid:o=null,orbitalU:s=null,screeningExchange:c=!0,relativisticSpinOrbit:l=!0,colorMode:u=0,seed:d=1,reuseBuffer:f=null}={}){let p=Math.max(4096,Math.min(5e5,Math.trunc(a))),m=ge({Z:t,n,l:r,m:i,rGrid:o,orbitalU:s,screeningExchange:c,relativisticSpinOrbit:l}),{atomPipe:h,atomParamsBuf:g,radialTableBuf:_,polarTableBuf:v}=be(e),y=p*16,b=f&&f.size>=y?f:e.createBuffer({label:`ulg-orbital-cloud-pts`,size:y,usage:Q.STORAGE|Q.VERTEX|Q.COPY_SRC}),x=new ArrayBuffer(32),S=new Uint32Array(x),C=new Int32Array(x);S[0]=p>>>0,S[1]=X>>>0,S[2]=Z>>>0,S[3]=d>>>0||1,C[4]=m.m,S[5]=Math.abs(m.m)>>>0,S[6]=u>>>0,S[7]=0,e.queue.writeBuffer(g,0,x),e.queue.writeBuffer(_,0,m.radialPacked),e.queue.writeBuffer(v,0,m.polarPacked);let w=e.createBindGroup({layout:h.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:g}},{binding:1,resource:{buffer:_}},{binding:2,resource:{buffer:v}},{binding:3,resource:{buffer:b}}]}),T=e.createCommandEncoder({label:`ulg-orbital-cloud-sample-enc`}),E=T.beginComputePass();return E.setPipeline(h),E.setBindGroup(0,w),E.dispatchWorkgroups(Math.ceil(p/64)),E.end(),e.queue.submit([T.finish()]),Object.freeze({schema:le,pointsBuffer:b,pointCount:p,rExtentBohr:m.rExtentBohr,n:m.n,l:m.l,m:m.m,radialNodeCount:m.radialNodeCount,sourceKind:m.sourceKind})}function Se(e,{posZeta:t,weights:n,boxHalfBohr:r=4,mode:i=0,pointCount:a=16e4,seed:o=1,reuseBuffer:s=null}={}){if(!t||!n||t.length<4)return null;let c=Math.floor(t.length/4),l=Math.max(4096,Math.min(35e4,Math.trunc(a))),u=be(e),{molPipe:d,molParamsBuf:f}=u,p=l*16,m=s&&s.size>=p?s:e.createBuffer({label:`ulg-mol-cloud-pts`,size:p,usage:Q.STORAGE|Q.VERTEX|Q.COPY_SRC}),h=Math.max(16,t.byteLength),g=Math.max(16,n.byteLength);(!u.molAzBuf||u.molAzSize<h)&&(u.molAzBuf=e.createBuffer({size:Math.max(256,h),usage:Q.STORAGE|Q.COPY_DST}),u.molAzSize=Math.max(256,h)),(!u.molWBuf||u.molWSize<g)&&(u.molWBuf=e.createBuffer({size:Math.max(256,g),usage:Q.STORAGE|Q.COPY_DST}),u.molWSize=Math.max(256,g));let _=new ArrayBuffer(32);new Uint32Array(_,0,4).set([l>>>0,c>>>0,i>>>0,o>>>0||1]),new Float32Array(_,16,4).set([Math.max(1,Number(r)||4),0,0,0]),e.queue.writeBuffer(f,0,_),e.queue.writeBuffer(u.molAzBuf,0,t),e.queue.writeBuffer(u.molWBuf,0,n);let v=e.createBindGroup({layout:d.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:f}},{binding:1,resource:{buffer:u.molAzBuf}},{binding:2,resource:{buffer:u.molWBuf}},{binding:3,resource:{buffer:m}}]}),y=e.createCommandEncoder({label:`ulg-mol-cloud-sample-enc`}),b=y.beginComputePass();return b.setPipeline(d),b.setBindGroup(0,v),b.dispatchWorkgroups(Math.ceil(l/64)),b.end(),e.queue.submit([y.finish()]),Object.freeze({schema:le,pointsBuffer:m,pointCount:l,boxHalfBohr:Math.max(1,Number(r)||4),mode:i,sourceKind:`webgpu-molecular-rhf`})}function Ce(e){return!e||typeof e.registerModule!=`function`?null:{orbitalCloudMod:e.registerModule({method:{model:`quantum-orbital-cloud`,version:`1`},kernel:{sourceModule:`src/runtime/electronicStructure/orbitalPointCloudWebGpu.js`,entryPoint:`sample_orbital_cloud`,workgroupSize:64,wgsl:_e},parameterSchema:{Z:{type:`number`,min:1,max:118,required:!0},n:{type:`number`,min:1,max:8,required:!0},l:{type:`number`,min:0,max:7,required:!0},m:{type:`number`,min:-7,max:7},pointCount:{type:`number`,min:4096,max:5e5}},stateLayout:{tensorId:`orbital_points_vec4`,dtype:`f32`,components:4},stepCapsule:async(e,t)=>{let n=t?.device;if(!n)throw Error(`quantum-orbital-cloud@1 requires a WebGPU device`);let r=xe(n,e?.parameters||{});return{status:`ok`,pointCount:r.pointCount,rExtentBohr:r.rExtentBohr,radialNodeCount:r.radialNodeCount,sourceKind:r.sourceKind,pointsBuffer:r.pointsBuffer}}}),tdksPhotonMod:e.registerModule({method:{model:`quantum-tdks-photon`,version:`1`},kernel:{sourceModule:`src/runtime/electronicStructure/orbitalPointCloudWebGpu.js`,entryPoint:`sample_dipole_coupled_pair`,workgroupSize:64,wgsl:we},parameterSchema:{Z:{type:`number`,min:1,max:118,required:!0},pointCount:{type:`number`,min:4096,max:3e5}},stateLayout:{tensorId:`tdks_dipole_pair_cloud`,dtype:`f32`,components:8},stepCapsule:async(e,t)=>{let n=t?.device;if(!n)throw Error(`quantum-tdks-photon@1 requires a WebGPU device`);let r=Oe(n,e?.parameters||{});return{status:`ok`,pointCount:r.pointCount,rExtentBohr:r.rExtentBohr}}})}}var we=`
struct DipolePairParams {
  point_count: u32,
  radial_bins: u32,
  polar_bins: u32,
  seed: u32,
  m_abs: u32,
  m_signed: i32,
  pad0: u32,
  pad1: u32,
};

@group(0) @binding(0) var<uniform> p: DipolePairParams;
// joint_radial[i] = vec4(r_norm, joint_cdf, R0_norm, R1_norm)
@group(0) @binding(1) var<storage, read> joint_radial: array<vec4<f32>>;
// joint_polar[i]  = vec4(joint_cdf, Y0_norm, Y1_norm, cos_theta)
@group(0) @binding(2) var<storage, read> joint_polar: array<vec4<f32>>;
// Output pos_out[i] = vec4(x_norm, y_norm, z_norm, r_norm)
@group(0) @binding(3) var<storage, read_write> pos_out: array<vec4<f32>>;
// Output amp_out[i] = vec4(phi0_tilde, phi1_tilde, y_dipole, shell_parity)
@group(0) @binding(4) var<storage, read_write> amp_out: array<vec4<f32>>;

const TWO_PI: f32 = 6.283185307179586;

fn pcg_next(state: ptr<function, u32>) -> u32 {
  let old = *state;
  *state = old * 747796405u + 2891336453u;
  let word = ((old >> ((old >> 28u) + 4u)) ^ old) * 277803737u;
  return (word >> 22u) ^ word;
}

fn rand01(state: ptr<function, u32>) -> f32 {
  return f32(pcg_next(state) & 0x00ffffffu) * (1.0 / 16777216.0);
}

@compute @workgroup_size(64)
fn sample_dipole_coupled_pair(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= p.point_count) { return; }

  var rng = ((idx + 1u) * 2654435761u) ^ (p.seed * 2246822519u + 3266489917u);
  let _w = pcg_next(&rng);

  // 1. Sample radius r continuously from joint radial envelope 0.5*(|u0|^2 + |u1|^2)
  let u_r = rand01(&rng);
  var rlo = 0u;
  var rhi = p.radial_bins - 1u;
  for (var it = 0u; it < 10u; it = it + 1u) {
    let mid = (rlo + rhi) >> 1u;
    if (joint_radial[mid].y < u_r) { rlo = mid + 1u; } else { rhi = mid; }
  }
  let ri = min(rlo, p.radial_bins - 1u);
  let rp = select(vec4<f32>(0.0, 0.0, 0.0, 0.0), joint_radial[ri - 1u], ri > 0u);
  let rc = joint_radial[ri];
  let fr = clamp((u_r - rp.y) / max(1e-7, rc.y - rp.y), 0.0, 1.0);
  let r_norm = mix(rp.x, rc.x, fr);
  let r0_amp = mix(rp.z, rc.z, fr);
  let r1_amp = mix(rp.w, rc.w, fr);

  // 2. Sample polar angle cos(theta) continuously from joint polar envelope 0.5*(|Y0|^2 + |Y1|^2)
  let u_p = rand01(&rng);
  var plo = 0u;
  var phi_hi = p.polar_bins - 1u;
  for (var it = 0u; it < 9u; it = it + 1u) {
    let mid = (plo + phi_hi) >> 1u;
    if (joint_polar[mid].x < u_p) { plo = mid + 1u; } else { phi_hi = mid; }
  }
  let pi_idx = min(plo, p.polar_bins - 1u);
  let pp = select(vec4<f32>(0.0, joint_polar[0].y, joint_polar[0].z, -1.0), joint_polar[pi_idx - 1u], pi_idx > 0u);
  let pc = joint_polar[pi_idx];
  let fp = clamp((u_p - pp.x) / max(1e-7, pc.x - pp.x), 0.0, 1.0);
  let cos_th = clamp(mix(pp.w, pc.w, fp), -1.0, 1.0);
  let sin_th = sqrt(max(0.0, 1.0 - cos_th * cos_th));
  let y0_amp = mix(pp.y, pc.y, fp);
  let y1_amp = mix(pp.z, pc.z, fp);

  // 3. Azimuthal angle phi (same m for Delta m = 0 linear E_y dipole transition!)
  var phi = rand01(&rng) * TWO_PI;
  var az = 1.0;
  if (p.m_abs > 0u) {
    let mf = f32(p.m_abs);
    for (var attempt = 0u; attempt < 16u; attempt = attempt + 1u) {
      let cand = rand01(&rng) * TWO_PI;
      let trig = select(sin(mf * cand), cos(mf * cand), p.m_signed > 0);
      if (rand01(&rng) <= trig * trig) {
        phi = cand;
        az = trig;
        break;
      }
    }
  }

  // Exact importance-normalized amplitudes phi0_tilde, phi1_tilde with |phi0|^2 + |phi1|^2 = 2
  let raw0 = r0_amp * y0_amp * az;
  let raw1 = r1_amp * y1_amp * az;
  let inv_env = 1.0 / sqrt(max(1e-8, 0.5 * (raw0 * raw0 + raw1 * raw1)));
  let phi0_t = clamp(raw0 * inv_env, -1.4142, 1.4142);
  let phi1_t = clamp(raw1 * inv_env, -1.4142, 1.4142);

  // Y-axis = electric field polarization axis E_y (so dipole interference sloshes vertically!)
  let x = r_norm * sin_th * cos(phi);
  let y = r_norm * cos_th;
  let z = r_norm * sin_th * sin(phi);
  let parity = select(-1.0, 1.0, r0_amp >= 0.0);

  pos_out[idx] = vec4<f32>(x, y, z, r_norm);
  amp_out[idx] = vec4<f32>(phi0_t, phi1_t, y, parity);
}
`,Te=new WeakMap;function Ee(e){let t=Te.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg-dipole-pair-sampler`,code:we});return t={pipe:e.createComputePipeline({label:`ulg-dipole-pair-sampler-pipe`,layout:`auto`,compute:{module:n,entryPoint:`sample_dipole_coupled_pair`}}),paramsBuf:e.createBuffer({size:32,usage:Q.UNIFORM|Q.COPY_DST}),radBuf:e.createBuffer({size:X*16,usage:Q.STORAGE|Q.COPY_DST}),polBuf:e.createBuffer({size:Z*16,usage:Q.STORAGE|Q.COPY_DST})},Te.set(e,t),t}function De(e,t,n,r,i,a,o,s){let c=new Float32Array(a.length);if((Array.isArray(r)||ArrayBuffer.isView(r))&&r.length>=32&&(Array.isArray(i)||ArrayBuffer.isView(i))&&i.length===r.length){let e=0;for(let t=0;t<a.length;t+=1){let n=a[t];for(;e+1<r.length&&r[e+1]<n;)e+=1;let o=Math.min(r.length-2,e),s=r[o],l=Math.max(s+1e-9,r[o+1]),u=Math.max(0,Math.min(1,(n-s)/(l-s)));c[t]=i[o]*(1-u)+i[o+1]*u}}else{let r=he(me(e,t,n,o),t,n,s),i=Math.sqrt((2*r/t)**3*($(t-n-1)/(2*t*$(t+n))));for(let e=0;e<a.length;e+=1){let o=a[e],s=2*r*o/t,l=fe(t-n-1,2*n+1,s);c[e]=o*i*Math.exp(-.5*s)*s**+n*l}}let l=0;for(let e=0;e<c.length;e+=1)l+=c[e]*c[e];let u=1/Math.sqrt(Math.max(1e-12,l));for(let e=0;e<c.length;e+=1)c[e]*=u;return c}function Oe(e,{Z:t=79,n0:n=5,l0:r=2,n1:i=6,l1:a=1,m:o=0,rGrid:s=null,u0:c=null,u1:l=null,pointCount:u=18e4,screeningExchange:d=!0,relativisticSpinOrbit:f=!0,seed:p=1,reusePosBuffer:m=null,reuseAmpBuffer:h=null}={}){let g=Math.max(8192,Math.min(3e5,Math.trunc(u))),_=Math.max(1,Math.min(8,Math.trunc(n))),v=Math.max(0,Math.min(_-1,Math.trunc(r))),y=Math.max(1,Math.min(8,Math.trunc(i))),b=Math.max(0,Math.min(y-1,Math.trunc(a))),x=Math.max(-Math.min(v,b),Math.min(Math.min(v,b),Math.trunc(o))),S=Math.abs(x),C=ge({Z:t,n:_,l:v,m:x,rGrid:s,orbitalU:c,screeningExchange:d,relativisticSpinOrbit:f}),w=ge({Z:t,n:y,l:b,m:x,rGrid:s,orbitalU:l,screeningExchange:d,relativisticSpinOrbit:f}),T=Math.max(C.rExtentBohr,Math.min(C.rExtentBohr*1.45,w.rExtentBohr)),E=new Float32Array(X);for(let e=0;e<X;e+=1)E[e]=(e+.5)/X*T;let D=De(t,_,v,s,c,E,d,f),O=De(t,y,b,s,l,E,d,f),k=new Float32Array(X*4),A=0;for(let e=0;e<X;e+=1)A+=.5*(D[e]*D[e]+O[e]*O[e]),k[e*4+0]=E[e]/T,k[e*4+1]=A,k[e*4+2]=D[e],k[e*4+3]=O[e];let j=A>0?1/A:1;for(let e=0;e<X;e+=1)k[e*4+1]*=j;let M=new Float32Array(Z),N=new Float32Array(Z),P=0,F=0;for(let e=0;e<Z;e+=1){let t=-1+(e+.5)/Z*2;M[e]=pe(v,S,t),N[e]=pe(b,S,t),P+=M[e]*M[e],F+=N[e]*N[e]}let I=1/Math.sqrt(Math.max(1e-12,P/Z)),L=1/Math.sqrt(Math.max(1e-12,F/Z)),R=new Float32Array(Z*4),z=0;for(let e=0;e<Z;e+=1){let t=-1+(e+.5)/Z*2,n=M[e]*I,r=N[e]*L;z+=.5*(n*n+r*r),R[e*4+0]=z,R[e*4+1]=n,R[e*4+2]=r,R[e*4+3]=t}let B=z>0?1/z:1;for(let e=0;e<Z;e+=1)R[e*4+0]*=B;let{pipe:V,paramsBuf:H,radBuf:U,polBuf:W}=Ee(e),G=g*16,K=m&&m.size>=G?m:e.createBuffer({label:`ulg-tdks-pair-pos`,size:G,usage:Q.STORAGE|Q.VERTEX}),ee=h&&h.size>=G?h:e.createBuffer({label:`ulg-tdks-pair-amp`,size:G,usage:Q.STORAGE}),q=new ArrayBuffer(32),J=new Uint32Array(q),te=new Int32Array(q);J[0]=g>>>0,J[1]=X>>>0,J[2]=Z>>>0,J[3]=p>>>0||1,J[4]=S>>>0,te[5]=x,J[6]=0,J[7]=0,e.queue.writeBuffer(H,0,q),e.queue.writeBuffer(U,0,k),e.queue.writeBuffer(W,0,R);let ne=e.createBindGroup({layout:V.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:H}},{binding:1,resource:{buffer:U}},{binding:2,resource:{buffer:W}},{binding:3,resource:{buffer:K}},{binding:4,resource:{buffer:ee}}]}),Y=e.createCommandEncoder({label:`ulg-tdks-pair-sample`}),re=Y.beginComputePass();return re.setPipeline(V),re.setBindGroup(0,ne),re.dispatchWorkgroups(Math.ceil(g/64)),re.end(),e.queue.submit([Y.finish()]),Object.freeze({posBuffer:K,ampBuffer:ee,pointCount:g,rExtentBohr:T,n0:_,l0:v,n1:y,l1:b,m:x,groundSource:C.sourceKind,excitedSource:w.sourceKind})}function ke(e={},{probeWavelengthNm:t=440}={}){let n=1239.841984,r=.6582119569,i=!!e?.isMetal,a=Array.isArray(e?.interbandOscillators)?e.interbandOscillators:[],o=5,s=.45,c=`Valence→Cond`;if(i&&a.length>0){let e=a.find(e=>e.energyEv>=2.2&&e.energyEv<=4.2)||a[0];o=Math.max(.6,Number(e.energyEv)||3),s=Math.max(.22,Number(e.dampingEv)||.55),c=e.transitionLabel||`d→p`}else if(i){let t=Math.max(1.2,Math.min(8.5,Number(e?.plasmaEnergyEv)||4.5));o=t,s=Math.max(.22,Math.min(1.1,(Number(e?.drudeDampingEv)||.25)*1.4)),c=`Plasma/Valence (${t.toFixed(2)} eV)`}else{let t=Math.max(.5,Number(e?.bandGapEv)||5.5);o=Math.max(2.6,t+1.4),s=t<3.4?.4:.14,c=`Valence→Cond (${o.toFixed(1)} eV)`}let l=o/r,u=s/r,d=u*.42,f=1.65,p=[610,535,440,Math.max(380,Math.min(780,Number(t)||440))].map(e=>({wavelengthNm:e,photonEv:n/e,omega:n/e/r,rho01Re:0,rho01Im:0,rho11:0,dipole:0,dipolePrev:0,dipoleAccel:0,absorbedEnergy:0,incidentEnergy:0,eNow:0,radHistory:new Float32Array(128)})),m=0,h=0,g=4.2,_=2.4;function v(e,t){let n=t-g;return Math.exp(n/_*-.5*(n/_))*Math.cos(e.omega*n)}function y(e=null){if(m=0,h=0,e!=null){let t=Math.max(380,Math.min(780,Number(e)||440));p[3].wavelengthNm=t,p[3].photonEv=n/t,p[3].omega=p[3].photonEv/r}for(let e of p)e.rho01Re=0,e.rho01Im=0,e.rho11=0,e.dipole=0,e.dipolePrev=0,e.dipoleAccel=0,e.absorbedEnergy=0,e.incidentEnergy=0,e.eNow=0,e.radHistory.fill(0)}function b(e=.08){let t=e/12;for(let e=0;e<12;e+=1){let n=m+e*t;for(let e of p){let r=f*v(e,n),i=(e,t,n,r)=>{let i=2*n-1;return[-l*t-.5*u*e,l*e-.5*u*t+r*i,-d*n-2*r*t]},[a,o,s]=i(e.rho01Re,e.rho01Im,e.rho11,r),c=f*v(e,n+.5*t),[p,m,h]=i(e.rho01Re+.5*t*a,e.rho01Im+.5*t*o,e.rho11+.5*t*s,c),[g,_,y]=i(e.rho01Re+.5*t*p,e.rho01Im+.5*t*m,e.rho11+.5*t*h,c),b=v(e,n+t),x=f*b,[S,C,w]=i(e.rho01Re+t*g,e.rho01Im+t*_,e.rho11+t*y,x),T=2*e.rho01Re;e.rho01Re+=t/6*(a+2*p+2*g+S),e.rho01Im+=t/6*(o+2*m+2*_+C),e.rho11=Math.max(0,Math.min(.98,e.rho11+t/6*(s+2*h+2*y+w)));let E=2*e.rho01Re,D=(E-T)/t;e.dipoleAccel=(E-2*e.dipole+e.dipolePrev)/Math.max(1e-6,t*t),e.dipolePrev=e.dipole,e.dipole=E,e.eNow=b,e.absorbedEnergy+=Math.max(0,b*D*t),e.incidentEnergy+=b*b*t}}m+=e,h=(h+1)%128;for(let e of p)e.radHistory[h]=Math.max(-2.5,Math.min(2.5,-e.dipoleAccel*.045));m>13.5&&y()}return Object.freeze({transEv:o,gammaEv:s,transLabel:c,historyLen:128,channels:p,getTimeFs:()=>m,getHistCursor:()=>h,pulseT0Fs:g,pulseWidthFs:_,reset:y,stepFs:b})}var Ae=27.211386245988,je=.529177210903,Me=51.4220674763;function Ne({atomResult:e=null,eFieldVPerA:t=0}={}){let n=Number(t)||0,r=n/Me,i=4,a=24,o=Math.max(1,Number(e?.electronCount)||1);if(e?.radialGrid?.r&&e?.radialGrid?.rho){let{r:t,rho:n,dx:r}=e.radialGrid,s=0,c=0,l=0;for(let e=0;e<t.length;e+=1){let i=4*Math.PI*t[e]**3*n[e]*r;s+=i,c+=i*t[e]**2,l+=i*t[e]**4}s>.1&&(o=s,i=c/s,a=l/s)}let s=Array.isArray(e?.orbitals)?e.orbitals.filter(e=>Number(e.occupancy??1)>0):[],c=s.length?Math.max(...s.map(e=>Number(e.energyHa??e.energy??-.35))):-.35,l=Math.max(.12,-c),u=Math.max(1,Math.sqrt(Math.max(1,a))*.85),d=Math.max(.8,Math.min(450,.55*(4/9*o*i*i)+.45*(2*u/(3*l)))),f=d*je**3,p=d*r,m=p*2.541746473,h=-.5*d*r*r*Ae,g=Math.max(-.65,Math.min(.65,p/Math.max(1.2,Math.sqrt(u)*3)));return Object.freeze({eFieldVPerA:n,eFieldAu:r,alpha0Bohr3:d,alpha0Angstrom3:f,inducedDipoleAu:p,inducedDipoleDebye:m,starkShiftEv:h,starkMixLambda:g,homoBindingEv:l*Ae})}async function Pe(e,{Z:t,solveAtomFullWebGpu:n,baseConfiguration:r,baseAtomResult:i,functional:a=`pbe`,scalarRelativistic:o=!0,spinOrbit:s=!0,nuclearChargeRadiusBohr:c=null,nuclearMassU:l=null}={}){if(!e||typeof n!=`function`)throw TypeError(`solveDeltaScfIonizationWebGpu requires GPUDevice and solveAtomFullWebGpu.`);let u=(r||[]).map(e=>({...e})),d=-1,f=-1;for(let e=0;e<u.length;e+=1)if((u[e].occupancy||0)>0){let t=u[e].n*10+u[e].l;t>=f&&(f=t,d=e)}if(d<0)return null;let p=u[d],m=`${p.n}${[`s`,`p`,`d`,`f`,`g`][p.l]||p.l}`;u[d].occupancy=Math.max(0,u[d].occupancy-1);let h=await n(e,t,{functional:a,scalarRelativistic:o,spinOrbit:s,configuration:u,nuclearChargeRadiusBohr:c,nuclearMassU:l,maxScf:50,gridPointsN:Math.max(64,Math.min(512,Number(i?.radialGrid?.r?.length)||512)),returnRadialDensity:!0,returnOrbitalWavefunctions:!0}),g=Number(h.totalEnergyHa)-Number(i?.totalEnergyHa??0),_=(i?.orbitals||[]).find(e=>e.n===p.n&&e.l===p.l),v=(h?.orbitals||[]).find(e=>e.n===p.n&&e.l===p.l),y=Number(_?.energyHa??_?.energy),b=Number(v?.energyHa??v?.energy),x=Number.isFinite(y)&&Number.isFinite(b)?-.5*(y+b)*Ae:g*Ae,S=Math.max(1.5,x);return Object.freeze({Z:t,chargeState:1,removedShell:m,neutralEnergyHa:Number(i?.totalEnergyHa??0),cationEnergyHa:Number(h.totalEnergyHa),rawDeltaScfEv:g*Ae,neutralOrbitalEv:Number.isFinite(y)?y*Ae:null,cationOrbitalEv:Number.isFinite(b)?b*Ae:null,ionizationEnergyEv:S,cationAtom:h})}export{Oe as a,oe as c,ce as d,P as f,xe as i,ne as l,ke as n,Se as o,Ce as r,Pe as s,Ne as t,se as u};