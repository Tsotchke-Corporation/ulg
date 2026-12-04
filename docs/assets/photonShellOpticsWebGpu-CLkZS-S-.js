import{Ja as e,Ua as t}from"./src-DVbjPy2K.js";import{An as n,C as r,Dn as i,F as a,Mn as o,On as s,Tn as c,V as l,ht as u,jn as d,kn as f}from"./canonicalMaterialLookup-D_0fitf4.js";import{l as p,o as m,s as h}from"./recursiveCompoundPipeline-CiD5d_7P.js";import{t as g}from"./radialKohnShamWebGpu-BmRznWhA.js";var _=`ulg.thermodynamic.element-md-webgpu.v1`,v=1380649e-29,y=602214076e15,b=1602176634e-28,x=8.314462618,S=2.44300455e-8;function C(e,t,n){let r=Math.max(.5,Number(e)),i=Math.max(1,Number(t)),a=i/r,o=0,s=a/32;for(let e=0;e<32;e+=1){let t=(e+.5)*s;if(t>60)continue;let n=Math.exp(t);o+=t*t*t*t*n/((n-1)*(n-1))*s}return 9*v*(r/i)**3*o/Math.max(1e-30,n)}function w({Z:e,bulkResult:t}){let n=t.crystalStructure,r=Math.max(2,t.latticeConstantA),i=Math.max(.005,t.cohesiveEnergyEv),a=t.coordinationNumber||12,o=n===`bcc`?r*Math.sqrt(3)/2:n===`diamond`?r*Math.sqrt(3)/4:r/Math.SQRT2;if(n===`vdw-fcc`){let e=o/2**(1/6),t=Math.max(5e-4,i/8.61);return Object.freeze({potentialModel:m.LENNARD_JONES,modelName:`shifted-force-lj-london`,epsilonEv:t,sigmaOrR0A:e,alphaOrLambda:0,rcutA:Math.min(r*1.45,e*2.5),eamAEv:0,eamBeta:0,swGamma:0,rNearestNeighborA:o})}if(n===`diamond`){let e=o/1.1225,t=Math.max(.2,i/2);return Object.freeze({potentialModel:m.STILLINGER_WEBER,modelName:`stillinger-weber-sp3`,epsilonEv:t,sigmaOrR0A:e,alphaOrLambda:21,rcutA:Math.min(r*1.35,e*1.8),eamAEv:0,eamBeta:0,swGamma:1.2,rNearestNeighborA:o})}let s=(t.bulkModulusPa||5e10)/160217663400,c=r**3/(n===`bcc`?2:4),l=.55*i/(.5*a),u=.45*i/Math.sqrt(a),d=f(Math.max(1,Math.min(118,Math.trunc(Number(e)||1)))),p=d.reduce((e,t)=>Math.max(e,t.n),1),h=d.find(e=>e.n===p-2&&e.l===3)?.occupancy??0,g=h>0&&h<14?p>=7?.78:.88:1,_=Math.sqrt(Math.max(.08,9*s*c/Math.max(1e-4,2*a*l*o*o))),v=Math.max(.85,Math.min(2.25,_*g)),y=Math.min(r*1.45,o*1.85),b=v*1.05,x=(n===`bcc`?[[8,1],[6,2/Math.sqrt(3)],[12,Math.sqrt(8/3)],[24,Math.sqrt(11/3)]]:n===`hcp`?[[12,1],[6,Math.SQRT2],[2,Math.sqrt(8/3)],[18,Math.sqrt(3)]]:[[12,1],[6,Math.SQRT2],[24,Math.sqrt(3)]]).map(([e,t])=>({count:e,r:o*t})).filter(e=>e.r<y-1e-4),S=e=>{let t=0;for(let n of x){let r=1-n.r/y;t+=n.count*Math.exp(-b*(n.r-e))*r*r}let n=-u/(2*Math.sqrt(Math.max(t,1e-8))),r=0;for(let t of x){let i=1-t.r/y,a=i*i,o=Math.exp(-v*(t.r-e)),s=l*(o*o-2*o),c=2*l*v*(o-o*o)*a-s*(2*i/y),u=Math.exp(-b*(t.r-e))*(-b*a-2*i/y),d=-c-2*n*u;r+=t.count*t.r*d}return r},C=o+.01/v,w=o+1.8/v;for(;S(w)<0&&w<o+4/v;)w+=.6/v;for(let e=0;e<24;e+=1){let e=.5*(C+w);S(e)<0?C=e:w=e}let T=.5*(C+w);return Object.freeze({potentialModel:m.MORSE_EAM,modelName:`morse-finnis-sinclair-eam`,epsilonEv:l,sigmaOrR0A:T,alphaOrLambda:v,rcutA:y,eamAEv:u,eamBeta:b,swGamma:0,rNearestNeighborA:o,fShellSoftness:g})}async function T(e,{Z:n,atomicMassU:r=null,bulkResult:a,emResult:o,temperatureK:s=300,runLiveMd:l=!0,mdSteps:u=20,mdCellsPerSide:d=3}={}){let f=Number(r),m=Number.isFinite(f)&&f>0?f:c[n-1]||i(n)/16605390666e-37,g=m*16605390666e-37,T=m*.001,E=w({Z:n,bulkResult:a}),D=Math.max(15,a.debyeTemperatureK),O=a.cohesiveEnergyEv*b,k=E.rNearestNeighborA*1e-10,A=g*(v*D/1054571817e-43)**2*(.095*k)**2/(9*v),j=a.crystalStructure===`vdw-fcc`?.68*E.epsilonEv*b/v:.032*O/v,M=Math.min(.35*j,.085*D),N;if(a.crystalStructure===`vdw-fcc`){let e=Math.max(1e-24,E.epsilonEv*b),t=662607015e-42/(Math.max(15e-11,E.sigmaOrR0A*1e-10)*Math.sqrt(Math.max(1e-50,g*e)));N=Math.max(1.06,j*Math.exp(-.48*t))}else N=Math.max(1.5,.62*j+.38*Math.min(j*1.65,A)-.15*M);let P=Math.max(1.05,Math.min(4200,N)),F=Math.max(50,O*y*(a.crystalStructure===`vdw-fcc`?.92:.88)),I=a.crystalStructure===`vdw-fcc`?88:104,L=Math.max(P*1.15+2,F/I),R=x*1.15*P/T,z=F/T,B=C(s,D,g)+(o?.isMetal?Math.PI*Math.PI/3*v*v*((a.dosAtFermiStatesPerEvAtom||.5)/b)/g:0)*s,V=a.crystalStructure===`diamond`?.85:1.75,H=V*B*a.densityKgPerM3/Math.max(1e6,a.bulkModulusPa),U=B+s*a.bulkModulusPa*H*H/Math.max(1,a.densityKgPerM3),W=null;if(l&&e&&typeof e.createBuffer==`function`){let t=Math.max(10,Math.min(s,.65*P)),n=p(e,{...h({crystalStructure:a.crystalStructure,cellsPerSide:d,latticeConstantA:Math.max(2.2,a.latticeConstantA),massU:m,temperatureK:t}),potentialModel:E.potentialModel,epsilonEv:E.epsilonEv,sigmaOrR0A:E.sigmaOrR0A,alphaOrLambda:E.alphaOrLambda,rcutA:E.rcutA,eamAEv:E.eamAEv,eamBeta:E.eamBeta,swGamma:E.swGamma,dtFs:Math.min(2,Math.max(.4,.08*Math.sqrt(m))),targetTemperatureK:t,thermostatCouplingFs:40});try{W=await n.stepBatch(u,{readTelemetry:!0,temperatureK:t})}finally{n.destroy()}}let ee=P;if(W&&Number.isFinite(W.temperatureK)&&W.temperatureK>0){let e=Math.max(0,Number(W.msdA2)||0),t=Math.max(1.2,E.rNearestNeighborA),n=Math.sqrt(e)/t;if(n>1e-4&&n<.45){let e=W.temperatureK*(.1/Math.max(.015,n))**2,t=Math.max(.85,Math.min(1.15,e/Math.max(1,P)));ee=Math.max(1,Math.min(4200,P*(.85+.15*t)))}}let G=ee,te=Math.max(G*1.15+2,L),K=a.densityKgPerM3*(a.crystalStructure===`diamond`?1.05:.92),ne=Math.max(s,P*1.05),q=Math.max(1e-5,18e-8*Math.sqrt(m*P)/(T/Math.max(1,K)*1e6)**(2/3)*Math.exp(2.6*(P/ne-1))),re=Math.max(18e-11,E.rNearestNeighborA*92e-12),ie=5/(16*Math.sqrt(Math.PI))*Math.sqrt(g*v*Math.max(s,L))/(re*re),ae=(g/Math.max(1,K))**(2/3),oe=Math.max(.001,.16*O/Math.max(1e-21,ae)),J=o?.isMetal?S*(o.electricalConductivitySPerM||0)*s:0,Y=Math.max(.02,31e-9*m*Math.cbrt(g/Math.max(1,a.densityKgPerM3))*1e10*D**3/Math.max(1,V*V*s)),se=Math.min(2500,J+Math.min(400,Y)),ce=1/K-1/a.densityKgPerM3,le=Math.max(-60,Math.min(180,P*ce/Math.max(1e3,R)*101325*Math.LN10)),X=Math.max(5,Math.min(900,x*L*L*Math.LN10/Math.max(1e3,F)));return Object.freeze({schema:_,backend:W?`webgpu-md+qha`:`qha-analytical`,Z:n,temperatureK:s,potential:E,heatCapacityCvJPerKgK:B,heatCapacityCpJPerKgK:U,thermalExpansionVolPerK:H,meltingPointK:G,boilingPointK:te,latentHeatFusionJPerKg:R,latentHeatVaporizationJPerKg:z,meltingSlopeKPerLogP:le,boilingSlopeKPerLogP:X,liquidDensityKgPerM3:K,dynamicViscosityLiquidPaS:q,dynamicViscosityGasPaS:ie,surfaceTensionNPerM:oe,thermalConductivityWPerMK:se,kElectronicWPerMK:J,kPhononWPerMK:Math.min(400,Y),mdTelemetry:W,accuracyTier:n<=100?t.TIER_2_REPRESENTATIVE_EFFECTIVE:t.TIER_3_THEORETICAL_ENVELOPE,provenance:Object.freeze({status:W?`webgpu-derived`:`reduced-estimate`,scientificValidation:!1,model:`dft-fitted-md-qha-wiedemann-franz-andrade`})})}var E=`ulg-periodic-table-engine-webgpu.v1`,D=Object.freeze({1:{symbol:`H`,bPerAMeV:0,rhoKgM3:88,meltingK:14.01,boilingK:20.28,mag:`diamagnetic`},2:{symbol:`He`,bPerAMeV:7.074,rhoKgM3:145,meltingK:.95,boilingK:4.22,mag:`diamagnetic`},6:{symbol:`C`,bPerAMeV:7.68,rhoKgM3:3515,meltingK:3823,boilingK:4300,mag:`diamagnetic`},10:{symbol:`Ne`,bPerAMeV:8.032,rhoKgM3:1444,meltingK:24.56,boilingK:27.07,mag:`diamagnetic`},11:{symbol:`Na`,bPerAMeV:8.111,rhoKgM3:968,meltingK:370.9,boilingK:1156,mag:`paramagnetic`},13:{symbol:`Al`,bPerAMeV:8.332,rhoKgM3:2700,meltingK:933.5,boilingK:2792,mag:`paramagnetic`},14:{symbol:`Si`,bPerAMeV:8.448,rhoKgM3:2329,meltingK:1687,boilingK:3538,mag:`diamagnetic`},18:{symbol:`Ar`,bPerAMeV:8.595,rhoKgM3:1623,meltingK:83.8,boilingK:87.3,mag:`diamagnetic`},26:{symbol:`Fe`,bPerAMeV:8.79,rhoKgM3:7874,meltingK:1811,boilingK:3134,mag:`ferromagnetic`},29:{symbol:`Cu`,bPerAMeV:8.752,rhoKgM3:8960,meltingK:1358,boilingK:2835,mag:`diamagnetic`},47:{symbol:`Ag`,bPerAMeV:8.554,rhoKgM3:10490,meltingK:1235,boilingK:2435,mag:`diamagnetic`},79:{symbol:`Au`,bPerAMeV:8,rhoKgM3:19300,meltingK:1337,boilingK:3129,mag:`diamagnetic`},80:{symbol:`Hg`,bPerAMeV:7.921,rhoKgM3:13534,meltingK:234.3,boilingK:629.9,mag:`diamagnetic`},82:{symbol:`Pb`,bPerAMeV:7.867,rhoKgM3:11340,meltingK:600.6,boilingK:2022,mag:`diamagnetic`},92:{symbol:`U`,bPerAMeV:7.57,rhoKgM3:19050,meltingK:1405,boilingK:4404,mag:`paramagnetic`}});function O(e,t){let n=D[e]||null;if(!n)return Object.freeze({g7Advisory:!0,hasReference:!1,note:e>100?`Superheavy element: no experimental bulk properties exist (tier-3 theoretical prediction).`:`No checked-in G7 snapshot benchmark row for this Z.`});let r=(e,t)=>t>0?Math.abs(e-t)/t:Math.abs(e-t);return Object.freeze({g7Advisory:!0,hasReference:!0,bindingPerNucleonRelErr:r(t.nuclear.bindingPerNucleonMeV,n.bPerAMeV),densityRelErr:r(t.mechanical.densityKgPerM3,n.rhoKgM3),meltingRelErr:r(t.thermodynamic.meltingPointK,n.meltingK),boilingRelErr:r(t.thermodynamic.boilingPointK,n.boilingK),magneticPhaseMatch:t.electromagnetic.magneticPhase===n.mag,reference:n})}async function k(i,c,{massNumberA:p=null,temperatureK:m=300,runNuclearGpuVolume:h=!0,runLiveMd:_=!0,mdSteps:v=16,mdCellsPerSide:y=3,atomicMaxScf:b=55,atomicGridPointsN:x=256,nuclearVolDim:S=24,blochGridN:C=16,functional:w=`pbe`,scalarRelativistic:D=!0,spinOrbit:k=!0,returnOrbitalWavefunctions:A=!1}={}){let j=Math.trunc(Number(c));if(!(j>=1&&j<=118))throw RangeError(`Element atomicNumberZ out of range 1..118: ${c}`);let M=d(j),N=h?await l(i,j,p,{volDim:S}):a(j,p),P=f(j),F=P.map(e=>({...e})),I=(e,t)=>{let n=Math.max(e,t+1);for(;F.some(e=>e.n===n&&e.l===t);)n+=1;F.push({n,l:t,occupancy:0})};for(let e of P)e.occupancy>0&&e.l>=2&&(e.l-1>=0&&I(e.n+1,e.l-1),e.l+1<=4&&I(e.n+1,e.l+1));F.sort((e,t)=>e.n+e.l-(t.n+t.l)||e.n-t.n||e.l-t.l);let L=await g(i,j,{functional:w,spinOrbit:k,scalarRelativistic:D,configuration:F,nuclearChargeRadiusBohr:N.chargeRadiusBohr,nuclearMassU:N.atomicMassU,nuclearSpinI:N.spinI,nuclearMagneticMomentMuN:N.magneticMomentMuN,gridPointsN:x,rMinBohr:Math.min(1e-4,Math.max(1e-5,N.chargeRadiusBohr*.5)),maxScf:b,returnRadialDensity:!0,returnOrbitalWavefunctions:A}),R=await u(i,j,L,{densityGridN:C,atomicMassU:N.atomicMassU}),z=await r(i,{Z:j,atomResult:L,bulkResult:R,temperatureK:m}),B=await T(i,{Z:j,atomicMassU:N.atomicMassU,bulkResult:R,emResult:z,temperatureK:m,runLiveMd:_,mdSteps:v,mdCellsPerSide:y}),V=j>100?t.TIER_3_THEORETICAL_ENVELOPE:R.accuracyTier===t.TIER_1_QUANTITATIVE?t.TIER_1_QUANTITATIVE:t.TIER_2_REPRESENTATIVE_EFFECTIVE,H=e({materialKey:p==null?M:N.isotope,symbol:M,atomicNumber:j,massNumberA:N.A,isotope:N.isotope,family:`element`,accuracyTier:V,generatorFingerprint:E,nuclear:{isotope:N.isotope,Z:N.Z,N:N.N,A:N.A,bindingEnergyMeV:N.bindingEnergyMeV,bindingPerNucleonMeV:N.bindingPerNucleonMeV,atomicMassU:N.atomicMassU,massExcessMeV:N.massExcessMeV,chargeRadiusFm:N.chargeRadiusFm,chargeRadiusBohr:N.chargeRadiusBohr,spinI:N.spinI,parity:N.parity,shellLabel:N.shellLabel,magneticMomentMuN:N.magneticMomentMuN,fissility:N.fissility,fissionBarrierMeV:N.fissionBarrierMeV,qAlphaMeV:N.qAlphaMeV,qBetaMinusMeV:N.qBetaMinusMeV,qElectronCaptureMeV:N.qElectronCaptureMeV,dominantMode:N.dominantMode,daughterZ:N.daughterZ,daughterA:N.daughterA,log10HalfLifeS:N.log10HalfLifeS},atomic:{configurationString:s(j),configuration:f(j),spinConfiguration:n(j),unpairedElectrons:o(j),totalEnergyHa:L.totalEnergyHa,qedRadiativeShiftHa:L.qedRadiativeShiftHa??0,reducedMassFactor:L.reducedMassFactor??1,isotopeMassShiftHa:L.isotopeMassShiftHa??0,hyperfineSplittingHz:L.hyperfineSplittingHz??0,finiteNucleusUsed:!!L.finiteNucleusUsed,dirac4Component:!!L.dirac4Component,totalSmallComponentNormSq:L.totalSmallComponentNormSq??0,relativisticMethod:L.relativisticMethod,resolverStatus:L.resolverStatus,perScfCpuReadbacks:L.perScfCpuReadbacks,integratedElectrons:L.integratedElectrons,orbitals:L.orbitals},electromagnetic:{isMetal:z.isMetal,bandGapEv:z.bandGapEv,mbjCParameter:R.mbjCParameter??z.mbjCParameter??null,dftUHubbardEv:R.dftUHubbardEv??z.dftUHubbardEv??0,dftUExchangeSplittingEv:R.dftUExchangeSplittingEv??0,fermiEnergyEv:R.fermiEnergyEv,dosAtFermiStatesPerEvAtom:R.dosAtFermiStatesPerEvAtom,plasmaEnergyEv:z.plasmaEnergyEv,drudeDampingEv:z.drudeDampingEv,interbandOscillators:z.interbandOscillators,workFunctionEv:z.workFunctionEv,electricalConductivitySPerM:z.electricalConductivitySPerM,electricalResistivityOhmM:z.electricalResistivityOhmM,mottSdKasuyaApplied:!!z.mottSdKasuyaApplied,staticDielectricConstant:z.staticDielectricConstant,magneticPhase:z.magneticPhase,stonerProduct:z.stonerProduct,magneticMomentMuB:z.magneticMomentMuB,curieOrNeelTempK:z.curieOrNeelTempK,magneticSusceptibilitySi:z.magneticSusceptibilitySi,superconductingTcK:z.superconductingTcK,opticalSrgb:z.opticalSrgb,refractiveIndex550Nm:z.refractiveIndex550Nm,reflectance550Nm:z.reflectance550Nm,spectralWavelengthsNm:z.spectralWavelengthsNm,spectralReflectance:z.spectralReflectance,spectralNRe:z.spectralNRe,spectralAbsorptionPerM:z.spectralAbsorptionPerM,oscillatorSource:z.provenance?.oscillatorSource??`none`},mechanical:{bulkDftVersion:R.bulkDftVersion??2,crystalStructure:R.crystalStructure,spaceGroup:R.spaceGroup,coordinationNumber:R.coordinationNumber,latticeConstantA:R.latticeConstantA,wignerSeitzRadiusBohr:R.wignerSeitzRadiusBohr,densityKgPerM3:R.densityKgPerM3,cohesiveEnergyEv:R.cohesiveEnergyEv,bulkModulusPa:R.bulkModulusPa,shearModulusPa:R.shearModulusPa,poissonRatio:R.poissonRatio,elasticConstantsGPa:R.elasticConstantsGPa,soundSpeedLongMPerS:R.soundSpeedLongMPerS,soundSpeedTransMPerS:R.soundSpeedTransMPerS,debyeTemperatureK:R.debyeTemperatureK},thermodynamic:{temperatureK:m,heatCapacityCvJPerKgK:B.heatCapacityCvJPerKgK,heatCapacityCpJPerKgK:B.heatCapacityCpJPerKgK,thermalExpansionVolPerK:B.thermalExpansionVolPerK,meltingPointK:B.meltingPointK,boilingPointK:B.boilingPointK,latentHeatFusionJPerKg:B.latentHeatFusionJPerKg,latentHeatVaporizationJPerKg:B.latentHeatVaporizationJPerKg,meltingSlopeKPerLogP:B.meltingSlopeKPerLogP,boilingSlopeKPerLogP:B.boilingSlopeKPerLogP,liquidDensityKgPerM3:B.liquidDensityKgPerM3,dynamicViscosityLiquidPaS:B.dynamicViscosityLiquidPaS,dynamicViscosityGasPaS:B.dynamicViscosityGasPaS,surfaceTensionNPerM:B.surfaceTensionNPerM,thermalConductivityWPerMK:B.thermalConductivityWPerMK,potentialModel:B.potential.modelName,mdEnergyEv:B.mdTelemetry?.totalEnergyEv??null,mdTempK:B.mdTelemetry?.temperatureK??null,mdPressureGPa:B.mdTelemetry?.pressureGPa??null,mdMsdA2:B.mdTelemetry?.msdA2??null},provenance:{status:z.provenance?.status===`hybrid-webgpu-spectral-cpu-oscillators`?`hybrid-webgpu-spectral-cpu-oscillators`:`webgpu-derived`,scientificValidation:!1,extrapolationPolicy:`fail-closed`}}),U=O(j,H);return Object.freeze({bundle:H,g7Advisory:U,visualData:Object.freeze({nuclear:N,atom:L,bulk:R,em:z,thermo:B})})}var A=`ulg.electronic.orbital-cloud-webgpu.v1`,j=1/137.035999084,M=512,N=256,P=Object.freeze({COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128});function F(e){let t=1;for(let n=2;n<=e;n+=1)t*=n;return t}function I(e,t){return t<0||t>e?0:F(e)/(F(t)*F(e-t))}function L(e,t,n){let r=0,i=1;for(let a=0;a<=e;a+=1){let o=a&1?-1:1;r+=o*I(e+t,e-a)/F(a)*i,i*=n}return r}function R(e,t,n){let r=Math.max(-1,Math.min(1,n)),i=1;if(t>0){let e=Math.sqrt(Math.max(0,(1-r)*(1+r))),n=1;for(let r=1;r<=t;r+=1)i*=-n*e,n+=2}if(e===t)return i;let a=r*(2*t+1)*i;if(e===t+1)return a;let o=0;for(let n=t+2;n<=e;n+=1)o=((2*n-1)*r*a-(n+t-1)*i)/(n-t),i=a,a=o;return o}function z(e,t,n,r){if(!r)return e;let i=0;for(let e=1;e<t;e+=1)i+=2*e*e;let a=Math.max(0,Math.min(2*t*t,e-i)),o=t>1?i-2*(t-1)*(t-1):0,s=t>1?Math.max(0,Math.min(2*(t-1)*(t-1),e-o-a)):0,c=Math.max(0,a-1),l=Math.max(0,e-a-s),u=n<=1?.85:1,d=n>0?.02*((2*n+1)/Math.max(1,t)):0;return Math.max(1,Math.min(e,e-(.35*c+u*s+l)+d))}function B(e,t,n,r){if(!r)return e;let i=(j*e)**2,a=n<=1?1+i*.36/(Math.max(1,t)*(n+1)):Math.max(.75,1-i*.18/Math.max(1,t));return Math.max(.8,e*a)}function V({Z:e=26,n:t=3,l:n=2,m:r=0,rGrid:i=null,orbitalU:a=null,screeningExchange:o=!0,relativisticSpinOrbit:s=!0}={}){let c=Math.max(1,Math.min(8,Math.trunc(t))),l=Math.max(0,Math.min(c-1,Math.trunc(n))),u=Math.max(-l,Math.min(l,Math.trunc(r))),d=Math.abs(u),f=new Float32Array(M),p=new Float32Array(M),m=new Float32Array(M),h=new Float32Array(M),g=(Array.isArray(i)||ArrayBuffer.isView(i))&&i.length>=32,_=(Array.isArray(a)||ArrayBuffer.isView(a))&&a.length===i?.length,v=g&&_,y=6,b=`analytic-laguerre-slater`;if(v){b=`webgpu-kohn-sham-eigenstate`;let e=new Float64Array(i.length),t=0;for(let n=0;n<i.length;n+=1){let r=n===0?i[1]-i[0]:n===i.length-1?i[n]-i[n-1]:.5*(i[n+1]-i[n-1]),o=a[n],s=o*o*Math.max(1e-8,r);e[n]=s,t+=s}let n=0;y=Math.max(1.5,i[i.length-1]*.5);for(let r=0;r<i.length;r+=1)if(n+=e[r],n>=t*.994){y=Math.max(.8,Math.min(36,i[r]*1.15));break}let r=0,o=0,s=0,c=0;for(let e=0;e<M;e+=1){let t=(e+.5)/M*y;for(f[e]=t;c+1<i.length&&i[c+1]<t;)c+=1;let n=Math.min(i.length-2,c),l=i[n],u=Math.max(l+1e-9,i[n+1]),d=Math.max(0,Math.min(1,(t-l)/(u-l))),g=a[n]*(1-d)+a[n+1]*d,_=g>=0?1:-1;s!==0&&_!==s&&Math.abs(g)>1e-6&&(o+=1),Math.abs(g)>1e-6&&(s=_),r+=g*g,p[e]=r,m[e]=o,h[e]=_}let l=r>0?1/r:1;for(let e=0;e<M;e+=1)p[e]*=l}else{let t=B(z(e,c,l,o),c,l,s),n=(3*c*c-l*(l+1))/(2*Math.max(.5,t));y=Math.max(1.2,Math.min(42,n*2.55+1.4/Math.sqrt(Math.max(1,t))));let r=Math.sqrt((2*t/c)**3*(F(c-l-1)/(2*c*F(c+l)))),i=0,a=0,u=0;for(let e=0;e<M;e+=1){let n=(e+.5)/M*y;f[e]=n;let o=2*t*n/c,s=L(c-l-1,2*l+1,o),d=n*(r*Math.exp(-.5*o)*o**+l*s),g=d>=0?1:-1;u!==0&&g!==u&&Math.abs(d)>1e-8&&(a+=1),Math.abs(d)>1e-8&&(u=g),i+=d*d,p[e]=i,m[e]=a,h[e]=g}let d=i>0?1/i:1;for(let e=0;e<M;e+=1)p[e]*=d}let x=(j*z(e,c,l,o))**2,S=s&&l>0?Math.min(.45,x*.65):0,C=Math.min(l,Math.abs(d===l?Math.max(0,d-1):d+1)),w=new Float32Array(N),T=new Float32Array(N),E=0,D=1;if(S>0){let e=0,t=0;for(let n=0;n<N;n+=1){let r=-1+(n+.5)/N*2,i=R(l,d,r),a=R(l,C,r);e+=i*i,t+=a*a}D=t>1e-12?e/t:1}for(let e=0;e<N;e+=1){let t=-1+(e+.5)/N*2,n=R(l,d,t),r=n*n;if(S>0){let e=R(l,C,t);r=(1-S)*r+S*(e*e*D)}E+=r,w[e]=E,T[e]=n>=0?1:-1}let O=E>0?1/E:1;for(let e=0;e<N;e+=1)w[e]*=O;let k=new Float32Array(M*4);for(let e=0;e<M;e+=1)k[e*4+0]=f[e]/Math.max(1e-6,y),k[e*4+1]=p[e],k[e*4+2]=m[e],k[e*4+3]=h[e];let A=new Float32Array(N*2);for(let e=0;e<N;e+=1)A[e*2+0]=w[e],A[e*2+1]=T[e];return Object.freeze({radialPacked:k,polarPacked:A,rExtentBohr:y,n:c,l,m:u,radialNodeCount:Math.max(0,Math.round(m[M-1])),sourceKind:b})}var H=`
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
`,U=`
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
`,W=new WeakMap;function ee(e){let t=W.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg-orbital-cloud-sampler`,code:H}),r=e.createComputePipeline({label:`ulg-orbital-cloud-sampler-pipe`,layout:`auto`,compute:{module:n,entryPoint:`sample_orbital_cloud`}}),i=e.createShaderModule({label:`ulg-mol-cloud-sampler`,code:U});return t={atomPipe:r,molPipe:e.createComputePipeline({label:`ulg-mol-cloud-sampler-pipe`,layout:`auto`,compute:{module:i,entryPoint:`sample_molecular_cloud`}}),atomParamsBuf:e.createBuffer({size:32,usage:P.UNIFORM|P.COPY_DST}),radialTableBuf:e.createBuffer({size:M*16,usage:P.STORAGE|P.COPY_DST}),polarTableBuf:e.createBuffer({size:N*8,usage:P.STORAGE|P.COPY_DST}),molParamsBuf:e.createBuffer({size:32,usage:P.UNIFORM|P.COPY_DST}),molAzBuf:null,molAzSize:0,molWBuf:null,molWSize:0},W.set(e,t),t}function G(e,{Z:t=26,n=3,l:r=2,m:i=0,pointCount:a=25e4,rGrid:o=null,orbitalU:s=null,screeningExchange:c=!0,relativisticSpinOrbit:l=!0,colorMode:u=0,seed:d=1,reuseBuffer:f=null}={}){let p=Math.max(4096,Math.min(5e5,Math.trunc(a))),m=V({Z:t,n,l:r,m:i,rGrid:o,orbitalU:s,screeningExchange:c,relativisticSpinOrbit:l}),{atomPipe:h,atomParamsBuf:g,radialTableBuf:_,polarTableBuf:v}=ee(e),y=p*16,b=f&&f.size>=y?f:e.createBuffer({label:`ulg-orbital-cloud-pts`,size:y,usage:P.STORAGE|P.VERTEX|P.COPY_SRC}),x=new ArrayBuffer(32),S=new Uint32Array(x),C=new Int32Array(x);S[0]=p>>>0,S[1]=M>>>0,S[2]=N>>>0,S[3]=d>>>0||1,C[4]=m.m,S[5]=Math.abs(m.m)>>>0,S[6]=u>>>0,S[7]=0,e.queue.writeBuffer(g,0,x),e.queue.writeBuffer(_,0,m.radialPacked),e.queue.writeBuffer(v,0,m.polarPacked);let w=e.createBindGroup({layout:h.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:g}},{binding:1,resource:{buffer:_}},{binding:2,resource:{buffer:v}},{binding:3,resource:{buffer:b}}]}),T=e.createCommandEncoder({label:`ulg-orbital-cloud-sample-enc`}),E=T.beginComputePass();return E.setPipeline(h),E.setBindGroup(0,w),E.dispatchWorkgroups(Math.ceil(p/64)),E.end(),e.queue.submit([T.finish()]),Object.freeze({schema:A,pointsBuffer:b,pointCount:p,rExtentBohr:m.rExtentBohr,n:m.n,l:m.l,m:m.m,radialNodeCount:m.radialNodeCount,sourceKind:m.sourceKind})}function te(e,{posZeta:t,weights:n,boxHalfBohr:r=4,mode:i=0,pointCount:a=16e4,seed:o=1,reuseBuffer:s=null}={}){if(!t||!n||t.length<4)return null;let c=Math.floor(t.length/4),l=Math.max(4096,Math.min(35e4,Math.trunc(a))),u=ee(e),{molPipe:d,molParamsBuf:f}=u,p=l*16,m=s&&s.size>=p?s:e.createBuffer({label:`ulg-mol-cloud-pts`,size:p,usage:P.STORAGE|P.VERTEX|P.COPY_SRC}),h=Math.max(16,t.byteLength),g=Math.max(16,n.byteLength);(!u.molAzBuf||u.molAzSize<h)&&(u.molAzBuf=e.createBuffer({size:Math.max(256,h),usage:P.STORAGE|P.COPY_DST}),u.molAzSize=Math.max(256,h)),(!u.molWBuf||u.molWSize<g)&&(u.molWBuf=e.createBuffer({size:Math.max(256,g),usage:P.STORAGE|P.COPY_DST}),u.molWSize=Math.max(256,g));let _=new ArrayBuffer(32);new Uint32Array(_,0,4).set([l>>>0,c>>>0,i>>>0,o>>>0||1]),new Float32Array(_,16,4).set([Math.max(1,Number(r)||4),0,0,0]),e.queue.writeBuffer(f,0,_),e.queue.writeBuffer(u.molAzBuf,0,t),e.queue.writeBuffer(u.molWBuf,0,n);let v=e.createBindGroup({layout:d.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:f}},{binding:1,resource:{buffer:u.molAzBuf}},{binding:2,resource:{buffer:u.molWBuf}},{binding:3,resource:{buffer:m}}]}),y=e.createCommandEncoder({label:`ulg-mol-cloud-sample-enc`}),b=y.beginComputePass();return b.setPipeline(d),b.setBindGroup(0,v),b.dispatchWorkgroups(Math.ceil(l/64)),b.end(),e.queue.submit([y.finish()]),Object.freeze({schema:A,pointsBuffer:m,pointCount:l,boxHalfBohr:Math.max(1,Number(r)||4),mode:i,sourceKind:`webgpu-molecular-rhf`})}function K(e){return!e||typeof e.registerModule!=`function`?null:{orbitalCloudMod:e.registerModule({method:{model:`quantum-orbital-cloud`,version:`1`},kernel:{sourceModule:`src/runtime/electronicStructure/orbitalPointCloudWebGpu.js`,entryPoint:`sample_orbital_cloud`,workgroupSize:64,wgsl:H},parameterSchema:{Z:{type:`number`,min:1,max:118,required:!0},n:{type:`number`,min:1,max:8,required:!0},l:{type:`number`,min:0,max:7,required:!0},m:{type:`number`,min:-7,max:7},pointCount:{type:`number`,min:4096,max:5e5}},stateLayout:{tensorId:`orbital_points_vec4`,dtype:`f32`,components:4},stepCapsule:async(e,t)=>{let n=t?.device;if(!n)throw Error(`quantum-orbital-cloud@1 requires a WebGPU device`);let r=G(n,e?.parameters||{});return{status:`ok`,pointCount:r.pointCount,rExtentBohr:r.rExtentBohr,radialNodeCount:r.radialNodeCount,sourceKind:r.sourceKind,pointsBuffer:r.pointsBuffer}}}),tdksPhotonMod:e.registerModule({method:{model:`quantum-tdks-photon`,version:`1`},kernel:{sourceModule:`src/runtime/electronicStructure/orbitalPointCloudWebGpu.js`,entryPoint:`sample_dipole_coupled_pair`,workgroupSize:64,wgsl:ne},parameterSchema:{Z:{type:`number`,min:1,max:118,required:!0},pointCount:{type:`number`,min:4096,max:3e5}},stateLayout:{tensorId:`tdks_dipole_pair_cloud`,dtype:`f32`,components:8},stepCapsule:async(e,t)=>{let n=t?.device;if(!n)throw Error(`quantum-tdks-photon@1 requires a WebGPU device`);let r=ae(n,e?.parameters||{});return{status:`ok`,pointCount:r.pointCount,rExtentBohr:r.rExtentBohr}}})}}var ne=`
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
`,q=new WeakMap;function re(e){let t=q.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg-dipole-pair-sampler`,code:ne});return t={pipe:e.createComputePipeline({label:`ulg-dipole-pair-sampler-pipe`,layout:`auto`,compute:{module:n,entryPoint:`sample_dipole_coupled_pair`}}),paramsBuf:e.createBuffer({size:32,usage:P.UNIFORM|P.COPY_DST}),radBuf:e.createBuffer({size:M*16,usage:P.STORAGE|P.COPY_DST}),polBuf:e.createBuffer({size:N*16,usage:P.STORAGE|P.COPY_DST})},q.set(e,t),t}function ie(e,t,n,r,i,a,o,s){let c=new Float32Array(a.length);if((Array.isArray(r)||ArrayBuffer.isView(r))&&r.length>=32&&(Array.isArray(i)||ArrayBuffer.isView(i))&&i.length===r.length){let e=0;for(let t=0;t<a.length;t+=1){let n=a[t];for(;e+1<r.length&&r[e+1]<n;)e+=1;let o=Math.min(r.length-2,e),s=r[o],l=Math.max(s+1e-9,r[o+1]),u=Math.max(0,Math.min(1,(n-s)/(l-s)));c[t]=i[o]*(1-u)+i[o+1]*u}}else{let r=B(z(e,t,n,o),t,n,s),i=Math.sqrt((2*r/t)**3*(F(t-n-1)/(2*t*F(t+n))));for(let e=0;e<a.length;e+=1){let o=a[e],s=2*r*o/t,l=L(t-n-1,2*n+1,s);c[e]=o*i*Math.exp(-.5*s)*s**+n*l}}let l=0;for(let e=0;e<c.length;e+=1)l+=c[e]*c[e];let u=1/Math.sqrt(Math.max(1e-12,l));for(let e=0;e<c.length;e+=1)c[e]*=u;return c}function ae(e,{Z:t=79,n0:n=5,l0:r=2,n1:i=6,l1:a=1,m:o=0,rGrid:s=null,u0:c=null,u1:l=null,pointCount:u=18e4,screeningExchange:d=!0,relativisticSpinOrbit:f=!0,seed:p=1,reusePosBuffer:m=null,reuseAmpBuffer:h=null}={}){let g=Math.max(8192,Math.min(3e5,Math.trunc(u))),_=Math.max(1,Math.min(8,Math.trunc(n))),v=Math.max(0,Math.min(_-1,Math.trunc(r))),y=Math.max(1,Math.min(8,Math.trunc(i))),b=Math.max(0,Math.min(y-1,Math.trunc(a))),x=Math.max(-Math.min(v,b),Math.min(Math.min(v,b),Math.trunc(o))),S=Math.abs(x),C=V({Z:t,n:_,l:v,m:x,rGrid:s,orbitalU:c,screeningExchange:d,relativisticSpinOrbit:f}),w=V({Z:t,n:y,l:b,m:x,rGrid:s,orbitalU:l,screeningExchange:d,relativisticSpinOrbit:f}),T=Math.max(C.rExtentBohr,Math.min(C.rExtentBohr*1.45,w.rExtentBohr)),E=new Float32Array(M);for(let e=0;e<M;e+=1)E[e]=(e+.5)/M*T;let D=ie(t,_,v,s,c,E,d,f),O=ie(t,y,b,s,l,E,d,f),k=new Float32Array(M*4),A=0;for(let e=0;e<M;e+=1)A+=.5*(D[e]*D[e]+O[e]*O[e]),k[e*4+0]=E[e]/T,k[e*4+1]=A,k[e*4+2]=D[e],k[e*4+3]=O[e];let j=A>0?1/A:1;for(let e=0;e<M;e+=1)k[e*4+1]*=j;let F=new Float32Array(N),I=new Float32Array(N),L=0,z=0;for(let e=0;e<N;e+=1){let t=-1+(e+.5)/N*2;F[e]=R(v,S,t),I[e]=R(b,S,t),L+=F[e]*F[e],z+=I[e]*I[e]}let B=1/Math.sqrt(Math.max(1e-12,L/N)),H=1/Math.sqrt(Math.max(1e-12,z/N)),U=new Float32Array(N*4),W=0;for(let e=0;e<N;e+=1){let t=-1+(e+.5)/N*2,n=F[e]*B,r=I[e]*H;W+=.5*(n*n+r*r),U[e*4+0]=W,U[e*4+1]=n,U[e*4+2]=r,U[e*4+3]=t}let ee=W>0?1/W:1;for(let e=0;e<N;e+=1)U[e*4+0]*=ee;let{pipe:G,paramsBuf:te,radBuf:K,polBuf:ne}=re(e),q=g*16,ae=m&&m.size>=q?m:e.createBuffer({label:`ulg-tdks-pair-pos`,size:q,usage:P.STORAGE|P.VERTEX}),oe=h&&h.size>=q?h:e.createBuffer({label:`ulg-tdks-pair-amp`,size:q,usage:P.STORAGE}),J=new ArrayBuffer(32),Y=new Uint32Array(J),se=new Int32Array(J);Y[0]=g>>>0,Y[1]=M>>>0,Y[2]=N>>>0,Y[3]=p>>>0||1,Y[4]=S>>>0,se[5]=x,Y[6]=0,Y[7]=0,e.queue.writeBuffer(te,0,J),e.queue.writeBuffer(K,0,k),e.queue.writeBuffer(ne,0,U);let ce=e.createBindGroup({layout:G.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:te}},{binding:1,resource:{buffer:K}},{binding:2,resource:{buffer:ne}},{binding:3,resource:{buffer:ae}},{binding:4,resource:{buffer:oe}}]}),le=e.createCommandEncoder({label:`ulg-tdks-pair-sample`}),X=le.beginComputePass();return X.setPipeline(G),X.setBindGroup(0,ce),X.dispatchWorkgroups(Math.ceil(g/64)),X.end(),e.queue.submit([le.finish()]),Object.freeze({posBuffer:ae,ampBuffer:oe,pointCount:g,rExtentBohr:T,n0:_,l0:v,n1:y,l1:b,m:x,groundSource:C.sourceKind,excitedSource:w.sourceKind})}function oe(e={},{probeWavelengthNm:t=440}={}){let n=1239.841984,r=.6582119569,i=!!e?.isMetal,a=Array.isArray(e?.interbandOscillators)?e.interbandOscillators:[],o=5,s=.45,c=`Valence→Cond`;if(i&&a.length>0){let e=a.find(e=>e.energyEv>=2.2&&e.energyEv<=4.2)||a[0];o=Math.max(.6,Number(e.energyEv)||3),s=Math.max(.22,Number(e.dampingEv)||.55),c=e.transitionLabel||`d→p`}else if(i){let t=Math.max(1.2,Math.min(8.5,Number(e?.plasmaEnergyEv)||4.5));o=t,s=Math.max(.22,Math.min(1.1,(Number(e?.drudeDampingEv)||.25)*1.4)),c=`Plasma/Valence (${t.toFixed(2)} eV)`}else{let t=Math.max(.5,Number(e?.bandGapEv)||5.5);o=Math.max(2.6,t+1.4),s=t<3.4?.4:.14,c=`Valence→Cond (${o.toFixed(1)} eV)`}let l=o/r,u=s/r,d=u*.42,f=1.65,p=[610,535,440,Math.max(380,Math.min(780,Number(t)||440))].map(e=>({wavelengthNm:e,photonEv:n/e,omega:n/e/r,rho01Re:0,rho01Im:0,rho11:0,dipole:0,dipolePrev:0,dipoleAccel:0,absorbedEnergy:0,incidentEnergy:0,eNow:0,radHistory:new Float32Array(128)})),m=0,h=0,g=4.2,_=2.4;function v(e,t){let n=t-g;return Math.exp(n/_*-.5*(n/_))*Math.cos(e.omega*n)}function y(e=null){if(m=0,h=0,e!=null){let t=Math.max(380,Math.min(780,Number(e)||440));p[3].wavelengthNm=t,p[3].photonEv=n/t,p[3].omega=p[3].photonEv/r}for(let e of p)e.rho01Re=0,e.rho01Im=0,e.rho11=0,e.dipole=0,e.dipolePrev=0,e.dipoleAccel=0,e.absorbedEnergy=0,e.incidentEnergy=0,e.eNow=0,e.radHistory.fill(0)}function b(e=.08){let t=e/12;for(let e=0;e<12;e+=1){let n=m+e*t;for(let e of p){let r=f*v(e,n),i=(e,t,n,r)=>{let i=2*n-1;return[-l*t-.5*u*e,l*e-.5*u*t+r*i,-d*n-2*r*t]},[a,o,s]=i(e.rho01Re,e.rho01Im,e.rho11,r),c=f*v(e,n+.5*t),[p,m,h]=i(e.rho01Re+.5*t*a,e.rho01Im+.5*t*o,e.rho11+.5*t*s,c),[g,_,y]=i(e.rho01Re+.5*t*p,e.rho01Im+.5*t*m,e.rho11+.5*t*h,c),b=v(e,n+t),x=f*b,[S,C,w]=i(e.rho01Re+t*g,e.rho01Im+t*_,e.rho11+t*y,x),T=2*e.rho01Re;e.rho01Re+=t/6*(a+2*p+2*g+S),e.rho01Im+=t/6*(o+2*m+2*_+C),e.rho11=Math.max(0,Math.min(.98,e.rho11+t/6*(s+2*h+2*y+w)));let E=2*e.rho01Re,D=(E-T)/t;e.dipoleAccel=(E-2*e.dipole+e.dipolePrev)/Math.max(1e-6,t*t),e.dipolePrev=e.dipole,e.dipole=E,e.eNow=b,e.absorbedEnergy+=Math.max(0,b*D*t),e.incidentEnergy+=b*b*t}}m+=e,h=(h+1)%128;for(let e of p)e.radHistory[h]=Math.max(-2.5,Math.min(2.5,-e.dipoleAccel*.045));m>13.5&&y()}return Object.freeze({transEv:o,gammaEv:s,transLabel:c,historyLen:128,channels:p,getTimeFs:()=>m,getHistCursor:()=>h,pulseT0Fs:g,pulseWidthFs:_,reset:y,stepFs:b})}var J=27.211386245988,Y=.529177210903,se=51.4220674763;function ce({atomResult:e=null,eFieldVPerA:t=0}={}){let n=Number(t)||0,r=n/se,i=4,a=24,o=Math.max(1,Number(e?.electronCount)||1);if(e?.radialGrid?.r&&e?.radialGrid?.rho){let{r:t,rho:n,dx:r}=e.radialGrid,s=0,c=0,l=0;for(let e=0;e<t.length;e+=1){let i=4*Math.PI*t[e]**3*n[e]*r;s+=i,c+=i*t[e]**2,l+=i*t[e]**4}s>.1&&(o=s,i=c/s,a=l/s)}let s=Array.isArray(e?.orbitals)?e.orbitals.filter(e=>Number(e.occupancy??1)>0):[],c=s.length?Math.max(...s.map(e=>Number(e.energyHa??e.energy??-.35))):-.35,l=Math.max(.12,-c),u=Math.max(1,Math.sqrt(Math.max(1,a))*.85),d=Math.max(.8,Math.min(450,.55*(4/9*o*i*i)+.45*(2*u/(3*l)))),f=d*Y**3,p=d*r,m=p*2.541746473,h=-.5*d*r*r*J,g=Math.max(-.65,Math.min(.65,p/Math.max(1.2,Math.sqrt(u)*3)));return Object.freeze({eFieldVPerA:n,eFieldAu:r,alpha0Bohr3:d,alpha0Angstrom3:f,inducedDipoleAu:p,inducedDipoleDebye:m,starkShiftEv:h,starkMixLambda:g,homoBindingEv:l*J})}async function le(e,{Z:t,solveAtomFullWebGpu:n,baseConfiguration:r,baseAtomResult:i,functional:a=`pbe`,scalarRelativistic:o=!0,spinOrbit:s=!0,nuclearChargeRadiusBohr:c=null,nuclearMassU:l=null}={}){if(!e||typeof n!=`function`)throw TypeError(`solveDeltaScfIonizationWebGpu requires GPUDevice and solveAtomFullWebGpu.`);let u=(r||[]).map(e=>({...e})),d=-1,f=-1;for(let e=0;e<u.length;e+=1)if((u[e].occupancy||0)>0){let t=u[e].n*10+u[e].l;t>=f&&(f=t,d=e)}if(d<0)return null;let p=u[d],m=`${p.n}${[`s`,`p`,`d`,`f`,`g`][p.l]||p.l}`;u[d].occupancy=Math.max(0,u[d].occupancy-1);let h=await n(e,t,{functional:a,scalarRelativistic:o,spinOrbit:s,configuration:u,nuclearChargeRadiusBohr:c,nuclearMassU:l,maxScf:50,gridPointsN:Math.max(64,Math.min(512,Number(i?.radialGrid?.r?.length)||512)),returnRadialDensity:!0,returnOrbitalWavefunctions:!0}),g=Number(h.totalEnergyHa)-Number(i?.totalEnergyHa??0),_=(i?.orbitals||[]).find(e=>e.n===p.n&&e.l===p.l),v=(h?.orbitals||[]).find(e=>e.n===p.n&&e.l===p.l),y=Number(_?.energyHa??_?.energy),b=Number(v?.energyHa??v?.energy),x=Number.isFinite(y)&&Number.isFinite(b)?-.5*(y+b)*J:g*J,S=Math.max(1.5,x);return Object.freeze({Z:t,chargeState:1,removedShell:m,neutralEnergyHa:Number(i?.totalEnergyHa??0),cationEnergyHa:Number(h.totalEnergyHa),rawDeltaScfEv:g*J,neutralOrbitalEv:Number.isFinite(y)?y*J:null,cationOrbitalEv:Number.isFinite(b)?b*J:null,ionizationEnergyEv:S,cationAtom:h})}var X=`ulg.optics.photon-shell-fdtd-2d-webgpu.v1`,ue=`ulg.nuclear.tunneling-tdse-webgpu.v1`,de=16384,fe=2e-8,pe=.5,me=pe*fe/299792458,he=6582119569e-25,ge=1239.841984,_e=.36,Z=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128});function ve(e={},{probeWavelengthNm:t=535}={}){let n=!!e?.isMetal,r=n?Math.max(.5,Math.min(24,Number(e?.plasmaEnergyEv)||8)):0,i=n?Math.max(.05,Math.min(4,Number(e?.drudeDampingEv)||Math.max(.15,r/25))):0,a=[];if(n){let t=Array.isArray(e?.interbandOscillators)?e.interbandOscillators:[],n=r*r;for(let e=0;e<Math.min(4,t.length);e+=1){let r=t[e],i=Math.max(.25,Math.min(18,Number(r.energyEv)||3)),o=Math.max(.12,Math.min(6,Number(r.dampingEv)||.45)),s=Math.max(0,Math.min(8,Number(r.strengthWeight)||0)),c=_e*n*s/(i*i);a.push({energyEv:i,dampingEv:o,deltaEps:Math.min(25,c),label:r.transitionLabel||`Interband #${e+1}`})}}else{let t=Math.max(.25,Math.min(18,Number(e?.bandGapEv)||5)),n=Number(e?.refractiveIndex550Nm),r=Number.isFinite(n)&&n>=1.005?Math.min(3.8,n):Math.min(3.8,Math.sqrt(1+(13.6/(t+3.47))**2)),i=ge/550,o=Math.max(i*1.48,t+1.65),s=Math.max(.02,r*r-1)*(1-i*i/(o*o));if(a.push({energyEv:o,dampingEv:t<3.4?.42:.06,deltaEps:Math.min(16,Math.max(.02,s)),label:`Valence→Cond UV (${o.toFixed(1)} eV)`}),t<3.35){let e=Math.max(.6,t+.35);a.push({energyEv:e,dampingEv:Math.max(.25,.22*t),deltaEps:Math.min(4,Math.max(.15,(3.4-t)*.6)),label:`Band-Edge (${e.toFixed(2)} eV)`})}}for(;a.length<4;)a.push({energyEv:10,dampingEv:1,deltaEps:0,label:`inactive`});let o=me/he,s=r*o,c=i*o,l=n?(1-.5*c)/(1+.5*c):0,u=n?s*s/(1+.5*c):0,d=a.map(e=>{let t=e.energyEv*o,n=1.35/Math.sqrt(1+Math.max(0,e.deltaEps)),r=Math.min(t,n),i=e.dampingEv*o,a=1+.5*i;return{a:(1-.5*i)/a,b:r*r/a,c:e.deltaEps,active:+(e.deltaEps>1e-6),...e}}),f=[610,535,440,Math.max(380,Math.min(780,Number(t)||535))],p=f.map(e=>ge/e*o);return Object.freeze({isMetal:n,plasmaEv:r,drudeGammaEv:i,kDrude:l,betaDrude:u,oscillators:Object.freeze(d),wavelengthsNm:Object.freeze(f),omegaDtChannels:Object.freeze(p),expectedIor550:Number(e?.refractiveIndex550Nm)||1,slabX0:64,slabX1:104,incidenceDeg:24})}function Q(e){let t=Math.max(0,Math.min(1,Number(e)||0));return t<=.0031308?12.92*t:1.055*t**(1/2.4)-.055}function ye(e,t){let n=ge/Math.max(200,t),r=1,i=0;if(e.isMetal&&e.plasmaEv>0){let t=e.plasmaEv*e.plasmaEv,a=n*n,o=n*e.drudeGammaEv,s=Math.max(1e-30,a*a+o*o);r-=t*a/s,i+=t*o/s}for(let t of e.oscillators){if(!(t.deltaEps>1e-6))continue;let e=t.deltaEps*t.energyEv*t.energyEv,a=t.energyEv*t.energyEv-n*n,o=-t.dampingEv*n,s=Math.max(1e-30,a*a+o*o);r+=e*a/s,i-=e*o/s}let a=Math.hypot(r,i),o=Math.sqrt(Math.max(0,.5*(a+r))),s=Math.sqrt(Math.max(0,.5*(a-r))),c=(o-1)*(o-1)+s*s,l=Math.max(1e-30,(o+1)*(o+1)+s*s);return{nRe:o,kIm:s,reflectance:Math.max(0,Math.min(1,c/l))}}var be=`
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
`,xe=new WeakMap;function Se(e){let t=xe.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg-photon-shell-fdtd-2d-wgsl`,code:be}),r=e.createBindGroupLayout({label:`ulg-photon-shell-fdtd-2d-bgl`,entries:[{binding:0,visibility:4,buffer:{type:`uniform`}},{binding:1,visibility:4,buffer:{type:`storage`}},{binding:2,visibility:4,buffer:{type:`storage`}},{binding:3,visibility:4,buffer:{type:`storage`}},{binding:4,visibility:4,buffer:{type:`storage`}},{binding:5,visibility:4,buffer:{type:`storage`}},{binding:6,visibility:4,buffer:{type:`storage`}},{binding:7,visibility:4,buffer:{type:`storage`}},{binding:8,visibility:4,buffer:{type:`storage`}}]}),i=e.createPipelineLayout({bindGroupLayouts:[r]});return t={bgl:r,stepHPipe:e.createComputePipeline({label:`ulg-fdtd2d-step-h`,layout:i,compute:{module:n,entryPoint:`fdtd2d_step_h`}}),stepEPipe:e.createComputePipeline({label:`ulg-fdtd2d-step-e`,layout:i,compute:{module:n,entryPoint:`fdtd2d_step_e_and_shells`}}),reducePipe:e.createComputePipeline({label:`ulg-fdtd2d-reduce`,layout:i,compute:{module:n,entryPoint:`fdtd2d_reduce_observables`}})},xe.set(e,t),t}function Ce(e,t={},{probeWavelengthNm:n=535,pulseWidthSteps:r=34,pulseT0Steps:i=78}={}){if(!e||typeof e.createComputePipeline!=`function`)throw TypeError(`createPhotonShellOpticsSessionWebGpu requires a valid WebGPU GPUDevice.`);let{bgl:a,stepHPipe:o,stepEPipe:s,reducePipe:c}=Se(e),l=de*4,u=l*4,d=l*16,f=e.createBuffer({label:`ulg-fdtd2d-ez`,size:u,usage:Z.STORAGE|Z.COPY_DST|Z.COPY_SRC}),p=e.createBuffer({label:`ulg-fdtd2d-hx`,size:u,usage:Z.STORAGE|Z.COPY_DST}),m=e.createBuffer({label:`ulg-fdtd2d-hy`,size:u,usage:Z.STORAGE|Z.COPY_DST}),h=e.createBuffer({label:`ulg-fdtd2d-jd`,size:u,usage:Z.STORAGE|Z.COPY_DST}),g=e.createBuffer({label:`ulg-fdtd2d-pcurr`,size:d,usage:Z.STORAGE|Z.COPY_DST}),_=e.createBuffer({label:`ulg-fdtd2d-pprev`,size:d,usage:Z.STORAGE|Z.COPY_DST}),v=e.createBuffer({label:`ulg-fdtd2d-shell`,size:d,usage:Z.STORAGE|Z.COPY_DST|Z.COPY_SRC}),y=e.createBuffer({size:128,usage:Z.STORAGE|Z.COPY_DST|Z.COPY_SRC}),b=e.createBuffer({size:128,usage:Z.MAP_READ|Z.COPY_DST}),x=Array.from({length:24},()=>e.createBuffer({size:144,usage:Z.UNIFORM|Z.COPY_DST})),S=x.map(t=>e.createBindGroup({layout:a,entries:[t,f,p,m,h,g,_,v,y].map((e,t)=>({binding:t,resource:{buffer:e}}))})),C=ve(t,{probeWavelengthNm:n}),w=0,T=null,E=!1,D=new Float32Array(l),O=new Float32Array(l*4),k=new Float32Array(32),A=24*Math.PI/180,j=Math.sin(A),M=Math.cos(A);function N(t,n){let a=new ArrayBuffer(144),o=new Uint32Array(a),s=new Float32Array(a);o[0]=128,o[1]=128,o[2]=4,o[3]=n>>>0,o[4]=C.slabX0,o[5]=C.slabX1,o[6]=18,o[7]=42,o[8]=110,o[9]=36,o[10]=12,o[11]=0,s[12]=pe,s[13]=C.kDrude,s[14]=C.betaDrude,s[15]=i,s[16]=r,s[17]=j,s[18]=M,s[19]=11.5;for(let e=0;e<4;e+=1)s[20+e]=C.omegaDtChannels[e],s[24+e]=C.oscillators[e].a,s[28+e]=C.oscillators[e].b,s[32+e]=C.oscillators[e].c;e.queue.writeBuffer(t,0,a)}function P(n=null,{nextProbeWavelengthNm:r=null}={}){E||((n||r!=null)&&(C=ve(n||t,{probeWavelengthNm:r??C.wavelengthsNm[3]}),n&&(t=n)),w=0,e.queue.writeBuffer(f,0,D),e.queue.writeBuffer(p,0,D),e.queue.writeBuffer(m,0,D),e.queue.writeBuffer(h,0,D),e.queue.writeBuffer(g,0,O),e.queue.writeBuffer(_,0,O),e.queue.writeBuffer(v,0,O),e.queue.writeBuffer(y,0,k))}P();function F(t=4){if(E)return;let n=Math.max(1,Math.min(24,Math.trunc(t)));for(let e=0;e<n;e+=1)N(x[e],w+e);let r=Math.ceil(l/64),i=e.createCommandEncoder({label:`ulg-fdtd2d-batch`}),a=i.beginComputePass({label:`ulg-fdtd2d-pass`});for(let e=0;e<n;e+=1){let t=S[e];a.setPipeline(o),a.setBindGroup(0,t),a.dispatchWorkgroups(r),a.setPipeline(s),a.setBindGroup(0,t),a.dispatchWorkgroups(r),a.setPipeline(c),a.setBindGroup(0,t),a.dispatchWorkgroups(4)}a.end(),e.queue.submit([i.finish()]),w+=n}async function I({nonBlocking:t=!1}={}){if(E)return null;for(;T;){if(t)return null;try{await T}catch{}if(E)return null}let n=(async()=>{if(E)return null;let t=w,n=C,r=e.createCommandEncoder({label:`ulg-fdtd2d-read-obs`});r.copyBufferToBuffer(y,0,b,0,128),e.queue.submit([r.finish()]);try{await b.mapAsync(Z.MAP_READ)}catch(e){if(E||e?.name===`AbortError`)return null;throw e}if(E){try{b.unmap()}catch{}return null}let i;try{i=new Float32Array(b.getMappedRange().slice(0,128))}finally{try{b.unmap()}catch{}}let a=[];for(let e=0;e<4;e+=1){let t=e*8,r=i[t+0],o=i[t+1],s=i[t+2],c=i[t+3],l=i[t+4],u=i[t+5],d=i[t+6],f=i[t+7],p=r>1e-4,m=p?Math.max(0,Math.min(1.1,o/r)):0,h=p?Math.max(0,Math.min(1.1,s/r)):0,g=p?Math.max(0,Math.min(1.1,c/r)):0,_=n.omegaDtChannels[e]/pe,v=null;if(!n.isMetal&&l>.001&&u>1e-6&&_>1e-5){let e=Math.asin(Math.min(.99,Math.sqrt(u/l)))/_;Number.isFinite(e)&&e>=.95&&e<=5.5&&(v=e)}let y=null,b=null;if(!n.isMetal&&d>.001){let e=Math.atan2(Math.abs(f),d);if(b=e*180/Math.PI,e>.04){let t=j/Math.sin(e);Number.isFinite(t)&&t>=.95&&t<=5.5&&(y=t)}}let x=ye(n,n.wavelengthsNm[e]);a.push(Object.freeze({wavelengthNm:n.wavelengthsNm[e],photonEv:ge/n.wavelengthsNm[e],fluxInc:r,fluxRef:o,fluxTr:s,fluxAbs:c,reflectance:m,transmittance:h,absorption:g,energyBalance:m+h+g,nPhaseFdtd:v,nSnellFdtd:y,refractAngleDeg:b,nMeasuredFdtd:v??y??null,analyticNRe:x.nRe,analyticKIm:x.kIm,analyticReflectance:x.reflectance}))}let o=Math.max(0,Math.min(1,a[0].reflectance)),s=Math.max(0,Math.min(1,a[1].reflectance)),c=Math.max(0,Math.min(1,a[2].reflectance)),l=[Q(o),Q(s),Q(c)];return Object.freeze({schema:X,stepIndex:t,simTimeFs:t*me*0x38d7ea4c68000,isMetal:n.isMetal,plasmaEv:n.plasmaEv,drudeGammaEv:n.drudeGammaEv,oscillators:n.oscillators,channels:Object.freeze(a),emergentReflectedSrgb:Object.freeze(l),analyticReflectedSrgb:Object.freeze([Q(a[0].analyticReflectance),Q(a[1].analyticReflectance),Q(a[2].analyticReflectance)])})})();T=n;try{return await n}finally{T===n&&(T=null)}}async function L(e=16,{readObs:t=!0}={}){let n=Math.max(1,Math.trunc(e));for(;n>0;){let e=Math.min(24,n);F(e),n-=e}return t?I({nonBlocking:!1}):null}function R(){E=!0;for(let e of[f,p,m,h,g,_,v,y,b,...x])try{e.destroy()}catch{}}return Object.freeze({schema:X,nx:128,ny:128,nCells:de,nChannels:4,slabX0:64,slabX1:104,eFieldBuffer:f,ezFieldBuffer:f,hxFieldBuffer:p,hyFieldBuffer:m,shellPowerBuffer:v,shellStateBuffer:v,getParams:()=>C,getStepIndex:()=>w,reset:P,stepSync:F,stepBatch:L,readTelemetry:I,destroy:R})}var $=256,we=`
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
`,Te=new WeakMap;function Ee(e){let t=Te.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg-nuclear-tdse-wgsl`,code:we}),r=e.createBindGroupLayout({entries:[{binding:0,visibility:4,buffer:{type:`uniform`}},{binding:1,visibility:4,buffer:{type:`read-only-storage`}},{binding:2,visibility:4,buffer:{type:`storage`}},{binding:3,visibility:4,buffer:{type:`storage`}},{binding:4,visibility:4,buffer:{type:`storage`}}]}),i=e.createPipelineLayout({bindGroupLayouts:[r]});return t={bgl:r,stepRe:e.createComputePipeline({layout:i,compute:{module:n,entryPoint:`tdse_step_re`}}),stepIm:e.createComputePipeline({layout:i,compute:{module:n,entryPoint:`tdse_step_im`}})},Te.set(e,t),t}function De(e,t){if(!e||typeof e.createComputePipeline!=`function`)return null;let{bgl:n,stepRe:r,stepIm:i}=Ee(e),a=t?.alphaWkb,o=(Array.isArray(a?.rFm)||ArrayBuffer.isView(a?.rFm))&&a.rFm.length>=8,s=(Array.isArray(a?.vMeV)||ArrayBuffer.isView(a?.vMeV))&&a.vMeV.length===a?.rFm?.length,c=o?a.rFm:Array.from({length:64},(e,t)=>t/63*45),l=s?a.vMeV:c.map(e=>e<6?-20:120/e),u=Math.max(24,Number(c[c.length-1])||45),d=Math.max(2.5,Number(a?.rTouchFm)||(t?.chargeRadiusFm||4)*1.35),f=u/($-1),p=new Float32Array($),m=new Float32Array($),h=1;for(let e=0;e<$;e+=1){let t=e*f;p[e]=t;let n=t/u*(c.length-1),r=Math.max(0,Math.min(c.length-2,Math.floor(n))),i=Math.max(0,Math.min(1,n-r)),a=l[r]*(1-i)+l[r+1]*i;m[e]=a,a>h&&(h=a)}let g=Number(t?.qAlphaMeV),_=Number.isFinite(g)?g>.05:!!a?.tunnelingAllowed,v=_?Math.max(.25,Math.min(h*.92,g)):0,y=Math.max(5,Number(t?.A)||56),b=Math.max(1,y-4),x=197.32698*197.32698/(2*(Number.isFinite(Number(a?.muMeV))&&Number(a.muMeV)>100?Number(a.muMeV):4*b/(4+b)*931.4941)*f*f),S=4*x+Math.max(h,25),C=.35/Math.max(1,S),w=Math.max(4,Math.min($-16,Math.round(d/f))),T=Math.min($-12,w+24);if(_){for(let e=w+1;e<$-4;e+=1)if(m[e]<=v){T=e;break}}else T=$-2;let E=e.createBuffer({size:32,usage:Z.UNIFORM|Z.COPY_DST}),D=e.createBuffer({size:$*4,usage:Z.STORAGE|Z.COPY_DST}),O=e.createBuffer({size:$*4,usage:Z.STORAGE|Z.COPY_DST}),k=e.createBuffer({size:$*4,usage:Z.STORAGE|Z.COPY_DST}),A=e.createBuffer({size:$*4,usage:Z.STORAGE|Z.COPY_DST|Z.COPY_SRC}),j=e.createBuffer({size:$*4,usage:Z.MAP_READ|Z.COPY_DST}),M=new ArrayBuffer(32);new Uint32Array(M,0,4).set([$,w,T,0]),new Float32Array(M,16,4).set([x,C,.88,.08]),e.queue.writeBuffer(E,0,M),e.queue.writeBuffer(D,0,m);let N=e.createBindGroup({layout:n,entries:[E,D,O,k,A].map((e,t)=>({binding:t,resource:{buffer:e}}))}),P=0,F=null,I=!1;function L(){P=0;let t=new Float32Array($),n=new Float32Array($),r=new Float32Array($),i=new Float32Array($),a=Math.max(1.5,d*.52),o=Math.max(.75,d*.2),s=Math.max(1,Math.min($-2,Math.round(a/f))),c=Math.max(1,-m[s]),l=_?Math.sqrt(Math.max(.1,(v+c*.45)/Math.max(1e-4,x*f*f))):0,u=0;for(let e=1;e<$-1;e+=1){let r=p[e],i=Math.exp(-.5*((r-a)/o)**2);t[e]=i*Math.cos(l*(r-a)),n[e]=i*Math.sin(l*(r-a)),u+=t[e]*t[e]+n[e]*n[e]}let h=1/Math.sqrt(Math.max(1e-12,u));for(let e=0;e<$;e+=1)t[e]*=h,n[e]*=h;for(let e=1;e<$-1;e+=1){let a=t[e+1]-2*t[e]+t[e-1],o=-x*a+m[e]*t[e];r[e]=n[e]-.5*C*o,i[e]=t[e]*t[e]+n[e]*n[e]}e.queue.writeBuffer(O,0,t),e.queue.writeBuffer(k,0,r),e.queue.writeBuffer(A,0,i)}L();async function R(t=12,{nonBlocking:n=!1}={}){if(I)return null;if(F){if(n)return null;try{await F}catch{}if(I)return null}let a=(async()=>{if(I)return null;let n=Math.max(1,Math.min(64,Math.trunc(t))),a=Math.ceil($/64),o=e.createCommandEncoder({label:`ulg-nuclear-tdse`}),s=o.beginComputePass();for(let e=0;e<n;e+=1)s.setPipeline(r),s.setBindGroup(0,N),s.dispatchWorkgroups(a),s.setPipeline(i),s.setBindGroup(0,N),s.dispatchWorkgroups(a);if(s.end(),o.copyBufferToBuffer(A,0,j,0,$*4),e.queue.submit([o.finish()]),P+=n,await j.mapAsync(Z.MAP_READ),I){try{j.unmap()}catch{}return null}let c=new Float32Array(j.getMappedRange().slice(0,$*4));j.unmap();let l=0,u=0,f=0;for(let e=0;e<$;e+=1)e<=w?l+=c[e]:e<=T?u+=c[e]:f+=c[e];return Object.freeze({schema:ue,stepCount:P,rGridFm:p,potRawMeV:m,prob:c,qEffMeV:v,rTouchFm:d,pInside:l,pBarrier:u,pTunneled:f})})();F=a;try{return await a}finally{F===a&&(F=null)}}function z(){I=!0;for(let e of[E,D,O,k,A,j])try{e.destroy()}catch{}}return Object.freeze({schema:ue,rGridFm:p,potRawMeV:m,qEffMeV:v,resetWavepacket:L,stepBatch:R,destroy:z})}async function Oe({closureRegistry:e,materialKey:t=`unknown`,electromagnetic:n={},telemetry:r=null,closureId:i=null}={}){let a=ve(n),o={closureId:i||`ulg-photon-shell-fdtd-optics:${t}.v1`,closureKind:`optical-photon-shell-fdtd-dispersion`,inputHash:`${t}:metal=${+!!a.isMetal}:wp=${a.plasmaEv.toFixed(3)}:osc=${a.oscillators.filter(e=>e.active).length}`,methodHash:`maxwell-2d-ade-fdtd-drude-lorentz-webgpu.v1`,execution:{mode:`webgpu-2d-maxwell-ade-fdtd`,params:a,measuredChannels:r?.channels??null,emergentReflectedSrgb:r?.emergentReflectedSrgb??null},validity:{wavelengthNm:[380,780],dxMeters:fe,courant:pe,incidenceDeg:24},provenance:{schema:X,sourceModule:`src/runtime/material/photonShellOpticsWebGpu.js`,scientificValidation:!1}};return{ref:e?await e.store(o):null,artifact:o}}function ke(e){return!e||typeof e.registerModule!=`function`?null:{opticsMod:e.registerModule({method:{model:`photon-shell-fdtd`,version:`1`},kernel:{sourceModule:`src/runtime/material/photonShellOpticsWebGpu.js`,entryPoint:`fdtd2d_step_e_and_shells`,workgroupSize:64,wgsl:be},parameterSchema:{steps:{type:`number`,min:1,max:4096},probeWavelengthNm:{type:`number`,min:380,max:780}},stateLayout:{tensorId:`fdtd2d_em_shell_fields`,dtype:`f32`,components:4},stepCapsule:async(e,t)=>{let n=t?.device;if(!n)throw Error(`photon-shell-fdtd@1 requires a WebGPU device`);let r=e?.parameters||{},i=Ce(n,r.electromagnetic||{},{probeWavelengthNm:r.probeWavelengthNm??535});try{return{status:`ok`,telemetry:await i.stepBatch(r.steps??280,{readObs:!0})}}finally{i.destroy()}}}),tdseMod:e.registerModule({method:{model:`nuclear-tunneling-tdse`,version:`1`},kernel:{sourceModule:`src/runtime/material/photonShellOpticsWebGpu.js`,entryPoint:`tdse_step_re`,workgroupSize:64,wgsl:we},parameterSchema:{steps:{type:`number`,min:1,max:2048}},stateLayout:{tensorId:`tdse_wavepacket_prob`,dtype:`f32`,components:1},stepCapsule:async(e,t)=>{let n=t?.device;if(!n)throw Error(`nuclear-tunneling-tdse@1 requires a WebGPU device`);let r=e?.parameters||{},i=De(n,r.nuclear||{});try{return{status:`ok`,telemetry:await i.stepBatch(r.steps??48)}}finally{i.destroy()}}})}}export{ce as a,G as c,le as d,k as f,ke as i,ae as l,Ce as n,oe as o,Oe as r,K as s,De as t,te as u};