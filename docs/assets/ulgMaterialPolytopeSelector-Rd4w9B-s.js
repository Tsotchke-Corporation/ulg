import{X as e,Y as t,et as n,it as r,st as i}from"./lawAdapterContract-Bnxs6_3s.js";import{Dt as a,F as o,St as s,dt as c,ft as l,ht as u,jt as d,vt as f,yt as p}from"./materialDynamicsBank-CicaSBAz.js";import{c as ee,f as te,l as m,m as h,s as g,u as ne}from"./workshopMaterialPhysics-D9C46rvN.js";var _=`ulg.material-catalog-store.v1`,v=`ulg_custom_material_catalog_v1`,y=`ulg-material-catalog-changed`,re=Object.freeze([Object.freeze({id:`all`,label:`All Compounds`}),Object.freeze({id:`custom`,label:`Custom Added`}),Object.freeze({id:`fluids-volatiles`,label:`Fluids & Molecules`}),Object.freeze({id:`oxides-ceramics`,label:`Oxides & Ceramics`}),Object.freeze({id:`salts-electrolytes`,label:`Salts & Electrolytes`}),Object.freeze({id:`carbides-semis`,label:`Carbides & Semis`}),Object.freeze({id:`alloys-magnets`,label:`Alloys & Magnets`}),Object.freeze({id:`nuclear`,label:`Nuclear Fuels`})]),b=new Set(re.map(e=>e.id).filter(e=>e!==`all`)),ie=Object.freeze({0:`₀`,1:`₁`,2:`₂`,3:`₃`,4:`₄`,5:`₅`,6:`₆`,7:`₇`,8:`₈`,9:`₉`});function x(e){let t=String(e||``).trim();return!t||t===`316LN`?t:t.replace(/([A-Za-z)])(\d+)/g,(e,t,n)=>t+n.replace(/[0-9]/g,e=>ie[e]||e))}var S=Object.freeze([{key:`H2O`,formula:`H2O`,name:`Water / Ice`,category:`fluids-volatiles`,defaultPolytopeId:`ice-Ih`,aliases:[`water`,`ice`,`steam`]},{key:`CO2`,formula:`CO2`,name:`Carbon Dioxide / Dry Ice`,category:`fluids-volatiles`,defaultPolytopeId:`vdw-fcc`,aliases:[`dry ice`]},{key:`NH3`,formula:`NH3`,name:`Ammonia`,category:`fluids-volatiles`,defaultPolytopeId:`vdw-fcc`,aliases:[`ammonia`]},{key:`CH4`,formula:`CH4`,name:`Methane`,category:`fluids-volatiles`,defaultPolytopeId:`vdw-fcc`,aliases:[`methane`]},{key:`H2`,formula:`H2`,name:`Molecular Hydrogen`,category:`fluids-volatiles`,defaultPolytopeId:`vdw-fcc`,aliases:[`hydrogen gas`]},{key:`O2`,formula:`O2`,name:`Molecular Oxygen`,category:`fluids-volatiles`,defaultPolytopeId:`vdw-fcc`,aliases:[`oxygen gas`]},{key:`N2`,formula:`N2`,name:`Molecular Nitrogen`,category:`fluids-volatiles`,defaultPolytopeId:`vdw-fcc`,aliases:[`nitrogen gas`]},{key:`Cl2`,formula:`Cl2`,name:`Molecular Chlorine`,category:`fluids-volatiles`,defaultPolytopeId:`vdw-fcc`,aliases:[`chlorine`]},{key:`HF`,formula:`HF`,name:`Hydrogen Fluoride`,category:`fluids-volatiles`,defaultPolytopeId:`vdw-fcc`,aliases:[`hydrofluoric acid`]},{key:`HCl`,formula:`HCl`,name:`Hydrogen Chloride`,category:`fluids-volatiles`,defaultPolytopeId:`vdw-fcc`,aliases:[`hydrochloric acid`]},{key:`H2SO4`,formula:`H2SO4`,name:`Sulfuric Acid`,category:`fluids-volatiles`,defaultPolytopeId:`ice-Ih`,aliases:[`sulfuric acid`]},{key:`H2O2`,formula:`H2O2`,name:`Hydrogen Peroxide`,category:`fluids-volatiles`,defaultPolytopeId:`ice-Ih`,aliases:[`peroxide`]},{key:`CO`,formula:`CO`,name:`Carbon Monoxide`,category:`fluids-volatiles`,defaultPolytopeId:`vdw-fcc`,aliases:[`carbon monoxide`]},{key:`C2H5OH`,formula:`C2H5OH`,name:`Ethanol`,category:`fluids-volatiles`,defaultPolytopeId:`vdw-fcc`,aliases:[`alcohol`,`ethanol`]},{key:`C6H6`,formula:`C6H6`,name:`Benzene`,category:`fluids-volatiles`,defaultPolytopeId:`vdw-fcc`,aliases:[`benzene`]},{key:`C8H18`,formula:`C8H18`,name:`Octane (Hydrocarbon Fuel)`,category:`fluids-volatiles`,defaultPolytopeId:`vdw-fcc`,aliases:[`gasoline`,`octane`]},{key:`SiO2`,formula:`SiO2`,name:`Silica (Quartz / Glass)`,category:`oxides-ceramics`,defaultPolytopeId:`alpha-quartz`,aliases:[`quartz`,`silica`,`glass`]},{key:`Al2O3`,formula:`Al2O3`,name:`Alumina (Corundum / Sapphire)`,category:`oxides-ceramics`,defaultPolytopeId:`corundum-D51`,aliases:[`sapphire`,`corundum`,`alumina`]},{key:`AlON`,formula:`Al23O27N5`,name:`AlON Transparent Aluminum`,category:`oxides-ceramics`,defaultPolytopeId:`cubic-spinel-H11`,aliases:[`transparent aluminum`,`alon`]},{key:`TiO2`,formula:`TiO2`,name:`Titanium Dioxide (Rutile / Anatase)`,category:`oxides-ceramics`,defaultPolytopeId:`rutile-C4`,aliases:[`rutile`,`anatase`,`titania`]},{key:`MgO`,formula:`MgO`,name:`Magnesium Oxide (Periclase)`,category:`oxides-ceramics`,defaultPolytopeId:`rocksalt-B1`,aliases:[`periclase`,`magnesia`]},{key:`Fe2O3`,formula:`Fe2O3`,name:`Hematite (Iron(III) Oxide)`,category:`oxides-ceramics`,defaultPolytopeId:`corundum-D51`,aliases:[`hematite`,`rust`,`thermite`]},{key:`Fe3O4`,formula:`Fe3O4`,name:`Magnetite`,category:`oxides-ceramics`,defaultPolytopeId:`cubic-spinel-H11`,aliases:[`magnetite`]},{key:`FeO`,formula:`FeO`,name:`Wüstite (Iron(II) Oxide)`,category:`oxides-ceramics`,defaultPolytopeId:`rocksalt-B1`,aliases:[`wustite`]},{key:`Na2O`,formula:`Na2O`,name:`Sodium Oxide`,category:`oxides-ceramics`,defaultPolytopeId:`fluorite-C1`,aliases:[`sodium oxide`]},{key:`ZrO2`,formula:`ZrO2`,name:`Zirconia (Zirconium Dioxide)`,category:`oxides-ceramics`,defaultPolytopeId:`fluorite-C1`,aliases:[`zirconia`]},{key:`CaO`,formula:`CaO`,name:`Calcium Oxide (Quicklime)`,category:`oxides-ceramics`,defaultPolytopeId:`rocksalt-B1`,aliases:[`lime`,`quicklime`]},{key:`CuO`,formula:`CuO`,name:`Copper(II) Oxide (Tenorite)`,category:`oxides-ceramics`,defaultPolytopeId:`rocksalt-B1`,aliases:[`cupric oxide`]},{key:`NaCl`,formula:`NaCl`,name:`Halite (Sodium Chloride)`,category:`salts-electrolytes`,defaultPolytopeId:`rocksalt-B1`,aliases:[`salt`,`halite`]},{key:`LiF`,formula:`LiF`,name:`Lithium Fluoride`,category:`salts-electrolytes`,defaultPolytopeId:`rocksalt-B1`,aliases:[`lithium fluoride`]},{key:`FLiBe`,formula:`Li2BeF4`,name:`FLiBe Molten Salt (Li₂BeF₄)`,category:`salts-electrolytes`,defaultPolytopeId:`rocksalt-B1`,aliases:[`flibe`,`molten salt`]},{key:`CsF`,formula:`CsF`,name:`Cesium Fluoride`,category:`salts-electrolytes`,defaultPolytopeId:`rocksalt-B1`,aliases:[`cesium fluoride`]},{key:`KCl`,formula:`KCl`,name:`Sylvite (Potassium Chloride)`,category:`salts-electrolytes`,defaultPolytopeId:`rocksalt-B1`,aliases:[`sylvite`]},{key:`CaF2`,formula:`CaF2`,name:`Fluorite (Calcium Fluoride)`,category:`salts-electrolytes`,defaultPolytopeId:`fluorite-C1`,aliases:[`fluorite`]},{key:`NaOH`,formula:`NaOH`,name:`Sodium Hydroxide`,category:`salts-electrolytes`,defaultPolytopeId:`rocksalt-B1`,aliases:[`lye`,`caustic soda`]},{key:`LiOH`,formula:`LiOH`,name:`Lithium Hydroxide`,category:`salts-electrolytes`,defaultPolytopeId:`rocksalt-B1`,aliases:[`lithium hydroxide`]},{key:`LiH`,formula:`LiH`,name:`Lithium Hydride`,category:`salts-electrolytes`,defaultPolytopeId:`rocksalt-B1`,aliases:[`lithium hydride`]},{key:`CaCO3`,formula:`CaCO3`,name:`Calcite (Calcium Carbonate)`,category:`salts-electrolytes`,defaultPolytopeId:`rhombohedral-A7-hopper`,aliases:[`calcite`,`limestone`]},{key:`BN`,formula:`BN`,name:`Boron Nitride (h-BN / c-BN)`,category:`carbides-semis`,defaultPolytopeId:`hexagonal-Bk`,aliases:[`boron nitride`,`h-bn`,`c-bn`]},{key:`SiC`,formula:`SiC`,name:`Silicon Carbide (Moissanite)`,category:`carbides-semis`,defaultPolytopeId:`zincblende-B3`,aliases:[`carborundum`,`moissanite`]},{key:`B4C`,formula:`B4C`,name:`Boron Carbide (Neutron Absorber)`,category:`carbides-semis`,defaultPolytopeId:`zincblende-B3`,aliases:[`boron carbide`]},{key:`WC`,formula:`WC`,name:`Tungsten Carbide`,category:`carbides-semis`,defaultPolytopeId:`hcp-A3`,aliases:[`tungsten carbide`]},{key:`TiN`,formula:`TiN`,name:`Titanium Nitride`,category:`carbides-semis`,defaultPolytopeId:`rocksalt-B1`,aliases:[`titanium nitride`]},{key:`GaAs`,formula:`GaAs`,name:`Gallium Arsenide`,category:`carbides-semis`,defaultPolytopeId:`zincblende-B3`,aliases:[`gallium arsenide`]},{key:`GaN`,formula:`GaN`,name:`Gallium Nitride`,category:`carbides-semis`,defaultPolytopeId:`lonsdaleite-2H`,aliases:[`gallium nitride`]},{key:`Nd2Fe14B`,formula:`Nd2Fe14B`,name:`Neodymium Hard Magnet`,category:`alloys-magnets`,defaultPolytopeId:`bct-A5`,aliases:[`neodymium magnet`]},{key:`Nb3Sn`,formula:`Nb3Sn`,name:`Niobium-Tin (High-Field SC)`,category:`alloys-magnets`,defaultPolytopeId:`bcc-A2`,aliases:[`superconductor`]},{key:`CoO2`,formula:`CoO2`,name:`Cobalt Dioxide (Layered Cathode)`,category:`alloys-magnets`,defaultPolytopeId:`hexagonal-Bk`,aliases:[`cathode`]},{key:`LiCoO2`,formula:`LiCoO2`,name:`Lithium Cobalt Oxide (LCO)`,category:`alloys-magnets`,defaultPolytopeId:`hexagonal-Bk`,aliases:[`battery cathode`,`lco`]},{key:`316LN`,formula:`Fe70Cr19Ni11`,name:`316LN Austenitic Stainless Steel`,category:`alloys-magnets`,defaultPolytopeId:`fcc-A1`,aliases:[`stainless steel`]},{key:`Steel`,formula:`Fe97Ni3`,name:`Carbon / Alloy Steel`,category:`alloys-magnets`,defaultPolytopeId:`bcc-A2`,aliases:[`steel`]},{key:`Brass`,formula:`Cu70Zn30`,name:`Cartridge Brass (Cu70Zn30)`,category:`alloys-magnets`,defaultPolytopeId:`fcc-A1`,aliases:[`brass`]},{key:`UO2`,formula:`UO2`,name:`Uranium Dioxide (Nuclear Fuel)`,category:`nuclear`,defaultPolytopeId:`fluorite-C1`,aliases:[`uranium oxide`,`nuclear fuel`]},{key:`UF6`,formula:`UF6`,name:`Uranium Hexafluoride`,category:`nuclear`,defaultPolytopeId:`vdw-fcc`,aliases:[`hex`]},{key:`ThO2`,formula:`ThO2`,name:`Thorium Dioxide (Thoria)`,category:`nuclear`,defaultPolytopeId:`fluorite-C1`,aliases:[`thoria`]},{key:`PuO2`,formula:`PuO2`,name:`Plutonium Dioxide`,category:`nuclear`,defaultPolytopeId:`fluorite-C1`,aliases:[`plutonia`,`mox`]},{key:`Li2O`,formula:`Li2O`,name:`Lithium Oxide (Tritium Breeder)`,category:`nuclear`,defaultPolytopeId:`fluorite-C1`,aliases:[`breeder blanket`]},{key:`Li6D`,formula:`6LiD`,displayFormula:`⁶LiD`,name:`Lithium-6 Deuteride (⁶LiD · Breeder Salt)`,category:`nuclear`,defaultIsotope:`Li-6`,defaultPolytopeId:`rocksalt-B1`,aliases:[`6lid`,`lid`,`lithium-6 deuteride`,`lithium deuteride`,`deuteride`,`breeder`]}]),C=new Map;for(let e of a?.elements||[]){let t=Math.trunc(Number(e?.atomicNumber));t>=1&&t<=118&&C.set(t,e)}var w=new Map;for(let e of a?.compounds||[])e?.formula&&w.set(String(e.formula).trim().toLowerCase(),e),e?.materialKey&&w.set(String(e.materialKey).trim().toLowerCase(),e);var ae=(()=>{let e=new Set,t=[],n=n=>{let r=String(n.key||n.formula||``).trim();if(!r)return;let i=r.toLowerCase();if(e.has(i))return;e.add(i);let a=ne(n.defaultPolytopeId)||null;t.push(Object.freeze({key:r,formula:String(n.formula||r).trim(),displayFormula:n.displayFormula?String(n.displayFormula):x(n.key||n.formula||r),name:String(n.name||r).trim(),category:b.has(n.category)?n.category:`fluids-volatiles`,defaultIsotope:m(r,n.defaultIsotope||null),defaultPolytopeId:a,aliases:Object.freeze(Array.isArray(n.aliases)?n.aliases.map(e=>String(e).toLowerCase()):[]),isCustom:!1,inFoundationAtlas:w.has(i)||w.has(String(n.formula||``).toLowerCase())}))};for(let e of S)n(e);for(let e of o?.records||[])!e?.formula||i(e.formula)||n({key:e.formula,formula:e.formula,name:e.name||e.formula,category:`fluids-volatiles`});for(let e of a?.compounds||[])!e?.formula||i(e.formula)||n({key:e.formula,formula:e.formula,name:e.formula,category:`fluids-volatiles`});return Object.freeze(t)})();function T(e){let t=l(),a=t.listPolymorphsForMaterial(e);if(a?.defaultStructureId&&t.getStructure(a.defaultStructureId))return a.defaultStructureId;let o=u(e);if(!o)return`fcc-A1`;let s=i(o)||(/^\d+$/.test(o)?Math.trunc(Number(o)):0);if(s>=1&&s<=118)return[2,10,18,36,54,86,118,1,7,8,9,17,35,53].includes(s)?`vdw-fcc`:[6,14,32].includes(s)?`diamond-A4`:[3,11,19,23,24,26,37,41,42,55,56,73,74,87,88].includes(s)?`bcc-A2`:[4,12,21,22,27,30,39,40,44,48,72,75,76].includes(s)?`hcp-A3`:`fcc-A1`;try{let e=p(f(o).expandedFormula||o),t=e?.elements||[];if(t.length===1)return T(r(t[0].Z));if(t.length>=2){let r=1/0,i=-1/0,a=0,o=new Set([1,2,6,7,8,9,10,15,16,17,18,34,35,36,53,54]),s=!0,c=!0;for(let e of t){let t=n(e.Z);t<r&&(r=t),t>i&&(i=t),a+=e.count,o.has(e.Z)||(s=!1),(o.has(e.Z)||[5,14,32,33,51,52].includes(e.Z))&&(c=!1)}let l=Math.max(0,i-r);return c?`fcc-A1`:s?e.atomCounts?.[1]&&e.atomCounts?.[8]?`ice-Ih`:`vdw-fcc`:l>=1.55?t.length===2&&t[0].count===1&&t[1].count===1?`rocksalt-B1`:t.length===2&&(t[0].count===1&&t[1].count===2||t[0].count===2&&t[1].count===1)?`fluorite-C1`:t.length===2&&(t[0].count===2&&t[1].count===3||t[0].count===3&&t[1].count===2)?`corundum-D51`:a>=7?`cubic-spinel-H11`:`rocksalt-B1`:t.length===2&&t[0].count===1&&t[1].count===1?`zincblende-B3`:`rutile-C4`}}catch{}return`rocksalt-B1`}function oe(e,t=null,n=null){let r=u(e),a=i(r)||(/^\d+$/.test(r)?Math.trunc(Number(r)):0),o=a>=1&&a<=118?C.get(a):w.get(r.toLowerCase());if(o&&Array.isArray(o.polytopes)&&o.polytopes.length>0&&!n)return Object.freeze({source:`foundation-polytope-atlas`,accuracyTier:o.accuracyTier||`tier-2-representative-effective`,closureHash:o.closureHash||null,phases:Object.freeze(o.polytopes.map(e=>Object.freeze({phase:String(e.phase||`solid`),tMinK:Number(e.tRangeK?.[0]??1),tMaxK:Number(e.tRangeK?.[1]??6e3),pMinPa:Number(e.pRangePa?.[0]??1),pMaxPa:Number(e.pRangePa?.[1]??1e9),facetCount:Array.isArray(e.inequalities)?e.inequalities.length:4})))});let s=h(r||`Fe`,t,n),c=Math.max(2,Number(s.meltTempK)||300),l=Math.max(c+5,Number(s.boilTempK)||c+200);return Object.freeze({source:n?`ice9-gate12-derived`:`gate12-derived`,accuracyTier:s.accuracyTier||`tier-2-representative-effective`,closureHash:null,phases:Object.freeze([Object.freeze({phase:`solid`,tMinK:1,tMaxK:c,pMinPa:100,pMaxPa:1e10,facetCount:5}),Object.freeze({phase:`liquid`,tMinK:c,tMaxK:l,pMinPa:100,pMaxPa:1e10,facetCount:6}),Object.freeze({phase:`gas`,tMinK:l,tMaxK:Math.max(l*2.5,6e3),pMinPa:100,pMaxPa:1e10,facetCount:5})])})}function se(e,t=null){let n=l().listPolymorphsForMaterial(e),r=n.defaultStructureId||T(e),i=n.knownPolymorphs.map(e=>Object.freeze({id:e.structureId,label:e.label,regime:e.regime,pressureBandPa:e.pressureBandPa,isKnown:!0,isDefault:e.structureId===r,structure:e.structure})),a=new Set(i.map(e=>e.id)),o=n.allWhatIfStructures.map(e=>Object.freeze({id:e.id,label:e.name.includes(e.strukturbericht)?e.name:`${e.name} (${e.strukturbericht})`,regime:`what-if`,pressureBandPa:Object.freeze([100,1e11]),isKnown:!1,isDefault:!a.size&&e.id===r,structure:e}));return Object.freeze({materialKey:n.materialKey||String(e||``),suggestedStructureId:r,knownPolymorphs:Object.freeze(i),whatIfPolytopes:Object.freeze(o),thermodynamicPolytopes:oe(e,t,null)})}var ce=[],E=new Set;function D(e){if(e!==void 0)return e;try{if(typeof globalThis<`u`&&globalThis.localStorage)return globalThis.localStorage}catch{return null}return null}function O(e){if(!e||typeof e!=`object`||Array.isArray(e))return null;let t=u(e.formula||e.key||``).slice(0,40).trim();if(!t||!/^[A-Za-z0-9()]+$/.test(t))return null;let n=null;try{n=p(t)}catch{return null}if(!n||!Array.isArray(n.elements)||n.elements.length===0||n.atomCount<=0||n.atomCount>500||n.elementCount===1&&n.atomCount<2)return null;let r=n.formula,i=String(e.name||``).replace(/[\r\n\t<>]/g,` `).trim().slice(0,64)||x(r),a=b.has(e.category)?e.category:`custom`,o=m(r,e.defaultIsotope||e.isotope||null),s=ne(e.defaultPolytopeId||e.polytopeId||null)||T(r),c=Number.isFinite(Number(e.createdAt))?Math.trunc(Number(e.createdAt)):Date.now();return Object.freeze({key:r,formula:r,displayFormula:x(r),name:i,category:a,defaultIsotope:o,defaultPolytopeId:s,aliases:Object.freeze([]),isCustom:!0,inFoundationAtlas:w.has(r.toLowerCase()),createdAt:c})}function k(e){if(!e||typeof e.getItem!=`function`)return[...ce];try{let t=e.getItem(v);if(!t||t.length>131072)return[];let n=JSON.parse(t),r=Array.isArray(n)?n:Array.isArray(n?.compounds)?n.compounds:[],i=[],a=new Set;for(let e of r){if(i.length>=64)break;let t=O(e);if(!t)continue;let n=t.key.toLowerCase();a.has(n)||(a.add(n),i.push(t))}return i}catch{return[]}}function A(e,t){let n=e.slice(0,64);if(ce=n,t&&typeof t.setItem==`function`){let e=JSON.stringify({schema:_,compounds:n});if(e.length<=131072)try{t.setItem(v,e)}catch{if(typeof t.removeItem==`function`){let n=[`peercompute.ulg.sph-static-table-cache.v1`,`peercompute.ulg.sph-cold-start-cache.v1`,`peercompute.ulg.sph-derived-closure-cache.v1`],r=!1;for(let e of n)try{(typeof t.getItem!=`function`||t.getItem(e)!==null)&&(t.removeItem(e),r=!0)}catch{}if(r)try{t.setItem(v,e)}catch{}}}}for(let e of E)try{e(n)}catch{}try{typeof window<`u`&&typeof window.dispatchEvent==`function`&&typeof CustomEvent==`function`&&window.dispatchEvent(new CustomEvent(y,{detail:{count:n.length}}))}catch{}return n}function le({formula:e=``,name:t=``,category:n=`custom`,defaultIsotope:r=null,defaultPolytopeId:i=null}={}){let a=u(e).slice(0,40).trim();if(!a)return{ok:!1,error:`Enter a chemical formula (e.g. SiC, TiB2, Mg2Si, C3H8, Li2CO3).`};if(!/^[A-Za-z0-9()]+$/.test(a))return{ok:!1,error:`Formula may only contain element symbols, digits, and parentheses.`};let o=null;try{o=p(a)}catch(e){return{ok:!1,error:e?.message||`Could not parse chemical formula "${a}".`}}if(!o||!Array.isArray(o.elements)||o.elements.length===0)return{ok:!1,error:`No valid Gate 1 elements found in "${a}".`};if(o.atomCount>500)return{ok:!1,error:`Formula atom count (${o.atomCount}) exceeds limit of 500.`};if(o.elementCount===1&&o.atomCount<2)return{ok:!1,error:`"${o.formula}" is a single element — select it directly in the Periodic Table tab (or enter a molecule like H2, O3, C60).`};let c=o.formula,l=m(c,r),d=ne(i)||T(c),f=h(c,l,d),te=s(o.atomCounts)*1e3,_=ee(c),v=se(c,l);return{ok:!0,entry:O({key:c,formula:c,name:t||x(c),category:n,defaultIsotope:l,defaultPolytopeId:d}),description:o,molarMassGPerMol:te,material:f,isotopes:_,polytopeOptions:v,canonicalKey:g(c,l,d)}}function j(e=void 0){return Object.freeze(k(D(e)))}function ue(e=void 0){let t=k(D(e)),n=new Map(t.map(e=>[e.key.toLowerCase(),e])),r=[];for(let e of t)r.push(e);for(let e of ae)n.has(e.key.toLowerCase())||r.push(e);return Object.freeze(r)}function de(e,t=void 0){let n=le(e);if(!n.ok||!n.entry)return{ok:!1,error:n.error||`Invalid compound definition.`};let r=D(t),i=k(r),a=n.entry,o=a.key.toLowerCase(),s=i.filter(e=>e.key.toLowerCase()!==o);if(s.length>=64)return{ok:!1,error:`Custom compound catalog reached max capacity (64). Remove an unused entry first.`};let c=[a,...s];return A(c,r),{ok:!0,entry:a,material:n.material,compounds:Object.freeze(c)}}function fe(e,t=void 0){let n=u(e).toLowerCase();if(!n)return{ok:!1,removed:!1,compounds:j(t)};let r=D(t),i=k(r),a=i.filter(e=>e.key.toLowerCase()!==n&&e.formula.toLowerCase()!==n),o=a.length!==i.length;return o&&A(a,r),{ok:!0,removed:o,compounds:Object.freeze(a)}}function pe(e){if(typeof e!=`function`)return()=>{};E.add(e);let t=t=>{(!t||t.key===`ulg_custom_material_catalog_v1`||t.key===null)&&e(j())},n=()=>e(j());return typeof window<`u`&&typeof window.addEventListener==`function`&&(window.addEventListener(`storage`,t),window.addEventListener(y,n)),()=>{E.delete(e),typeof window<`u`&&typeof window.removeEventListener==`function`&&(window.removeEventListener(`storage`,t),window.removeEventListener(y,n))}}function me(e,t=null,n=null){let r=h(e,t,n),i=r.metallic>.45?r.f0Rgb:r.albedoLinear;return`rgb(${Math.round(Math.max(0,Math.min(1,i[0]))**(1/2.2)*255)}, ${Math.round(Math.max(0,Math.min(1,i[1]))**(1/2.2)*255)}, ${Math.round(Math.max(0,Math.min(1,i[2]))**(1/2.2)*255)})`}var he=Object.freeze(`Hydrogen.Helium.Lithium.Beryllium.Boron.Carbon.Nitrogen.Oxygen.Fluorine.Neon.Sodium.Magnesium.Aluminum.Silicon.Phosphorus.Sulfur.Chlorine.Argon.Potassium.Calcium.Scandium.Titanium.Vanadium.Chromium.Manganese.Iron.Cobalt.Nickel.Copper.Zinc.Gallium.Germanium.Arsenic.Selenium.Bromine.Krypton.Rubidium.Strontium.Yttrium.Zirconium.Niobium.Molybdenum.Technetium.Ruthenium.Rhodium.Palladium.Silver.Cadmium.Indium.Tin.Antimony.Tellurium.Iodine.Xenon.Cesium.Barium.Lanthanum.Cerium.Praseodymium.Neodymium.Promethium.Samarium.Europium.Gadolinium.Terbium.Dysprosium.Holmium.Erbium.Thulium.Ytterbium.Lutetium.Hafnium.Tantalum.Tungsten.Rhenium.Osmium.Iridium.Platinum.Gold.Mercury.Thallium.Lead.Bismuth.Polonium.Astatine.Radon.Francium.Radium.Actinium.Thorium.Protactinium.Uranium.Neptunium.Plutonium.Americium.Curium.Berkelium.Californium.Einsteinium.Fermium.Mendelevium.Nobelium.Lawrencium.Rutherfordium.Dubnium.Seaborgium.Bohrium.Hassium.Meitnerium.Darmstadtium.Roentgenium.Copernicium.Nihonium.Flerovium.Moscovium.Livermorium.Tennessine.Oganesson`.split(`.`)),ge=Object.freeze({alkali:{label:`Alkali Metal`,color:`#fb923c`},"alkaline-earth":{label:`Alkaline Earth`,color:`#facc15`},transition:{label:`Transition Metal`,color:`#60a5fa`},"post-transition":{label:`Post-Transition`,color:`#38bdf8`},metalloid:{label:`Metalloid`,color:`#2dd4bf`},nonmetal:{label:`Reactive Nonmetal`,color:`#34d399`},halogen:{label:`Halogen`,color:`#4ade80`},noble:{label:`Noble Gas`,color:`#c084fc`},lanthanide:{label:`Lanthanide`,color:`#f472b6`},actinide:{label:`Actinide`,color:`#fb7185`}}),M=new Set([3,11,19,37,55,87]),_e=new Set([4,12,20,38,56,88]),N=new Set([5,14,32,33,51,52,84]),ve=new Set([1,6,7,8,15,16,34]),ye=new Set([9,17,35,53,85,117]),be=new Set([2,10,18,36,54,86,118]),P=new Set([13,31,49,50,81,82,83,113,114,115,116]),xe=new Set([26,27,28,64,66]),Se=new Set([13,22,23,30,41,42,43,44,49,50,57,73,74,75,76,77,80,81,82,90]),Ce=new Set([3,11,12,13,19,20,30,37,38,55,56,87,88]);function F(e){return e>=57&&e<=71?`lanthanide`:e>=89&&e<=103?`actinide`:M.has(e)?`alkali`:_e.has(e)?`alkaline-earth`:be.has(e)?`noble`:ye.has(e)?`halogen`:ve.has(e)?`nonmetal`:N.has(e)?`metalloid`:P.has(e)?`post-transition`:`transition`}function we(e){return e===1?{row:1,col:1}:e===2?{row:1,col:18}:e<=4?{row:2,col:e-2}:e<=10?{row:2,col:e+8}:e<=12?{row:3,col:e-10}:e<=18?{row:3,col:e}:e<=36?{row:4,col:e-18}:e<=54?{row:5,col:e-36}:e<=56?{row:6,col:e-54}:e<=71?{row:8,col:e-53}:e<=86?{row:6,col:e-68}:e<=88?{row:7,col:e-86}:e<=103?{row:9,col:e-85}:{row:7,col:e-100}}function I(){let n=[];for(let r=1;r<=118;r+=1){let i=we(r),a=F(r);n.push({Z:r,symbol:e[r-1],name:he[r-1],massU:t[r-1],row:i.row,col:i.col,family:a,isFerromagnet:xe.has(r),isSuperconductor:Se.has(r),isReactiveMetal:Ce.has(r)})}return n}var Te=`ulg.ui.material-polytope-selector.v1`,Ee=`ulg-mat-polytope-selector-styles-v1`,De=`http://www.w3.org/2000/svg`,Oe=I();function L(e,t={},n=null){let r=document.createElement(e);if(t&&typeof t==`object`){for(let[e,n]of Object.entries(t))if(!(n==null||n===!1))if(e===`className`)r.className=String(n);else if(e===`dataset`&&typeof n==`object`)for(let[e,t]of Object.entries(n))t!=null&&(r.dataset[e]=String(t));else e===`style`&&typeof n==`object`?Object.assign(r.style,n):n===!0?r.setAttribute(e,``):r.setAttribute(e,String(n))}return n!=null&&(r.textContent=String(n)),r}function ke(e,t=``){let n=Number(e);if(!Number.isFinite(n))return`—`;let r=Math.abs(n);return r===0?`0${t?` ${t}`:``}`:r>=1e9?`${(n/1e9).toFixed(2)} G${t}`:r>=1e6?`${(n/1e6).toFixed(2)} M${t}`:r>=1e3?`${(n/1e3).toFixed(2)} k${t}`:r>=1?`${n.toFixed(r>=100?0:2)}${t?` ${t}`:``}`:r>=.001?`${(n*1e3).toFixed(2)} m${t}`:`${n.toExponential(1)}${t?` ${t}`:``}`}var R=new Map;function z(e){let t=l(),n=t.getStructure(e)||t.getStructure(`fcc-A1`);if(!n)return[];if(R.has(n.id))return R.get(n.id);let r=c(n,{scale:1}).edgeVertices,i=.62,a=.44,o=Math.cos(i),s=Math.sin(i),u=Math.cos(a),d=Math.sin(a),f=[],p=1e-4,ee=(e,t,n)=>{let r=e*o+n*s,i=-e*s+n*o,a=t*u-i*d,c=t*d+i*u;return[r,-a,c]},te=Math.floor(r.length/6),m=Math.max(1,Math.floor(te/180));for(let e=0;e<te;e+=m){let t=e*6,n=ee(r[t],r[t+1],r[t+2]),i=ee(r[t+3],r[t+4],r[t+5]);p=Math.max(p,Math.abs(n[0]),Math.abs(n[1]),Math.abs(i[0]),Math.abs(i[1])),f.push([n[0],n[1],i[0],i[1],.5*(n[2]+i[2])])}let h=f.map(([e,t,n,r,i])=>[36+e/p*28,36+t/p*28,36+n/p*28,36+r/p*28,i]);return R.set(n.id,h),h}function Ae(e,t,n){if(!e)return;for(;e.firstChild;)e.removeChild(e.firstChild);let r=z(t);for(let[t,i,a,o,s]of r){let r=document.createElementNS(De,`line`);r.setAttribute(`x1`,t.toFixed(1)),r.setAttribute(`y1`,i.toFixed(1)),r.setAttribute(`x2`,a.toFixed(1)),r.setAttribute(`y2`,o.toFixed(1)),r.setAttribute(`stroke`,n||`#56f0b8`),r.setAttribute(`stroke-width`,s>=0?`1.35`:`0.75`),r.setAttribute(`stroke-opacity`,s>=0?`0.92`:`0.35`),e.appendChild(r)}}function je(){if(typeof document>`u`||document.getElementById(Ee))return;let e=document.createElement(`style`);e.id=Ee,e.textContent=`
.ulg-mps-modal {
  display: none;
  position: fixed;
  inset: 0;
  z-index: 160;
  background: rgba(4, 8, 16, 0.80);
  backdrop-filter: blur(4px);
  padding: 14px;
  align-items: center;
  justify-content: center;
  font-family: Inter, system-ui, -apple-system, sans-serif;
}
.ulg-mps-modal.open {
  display: flex;
}
.ulg-mps-inline {
  display: flex;
  width: 100%;
  font-family: Inter, system-ui, -apple-system, sans-serif;
}
.ulg-mps-panel {
  --mps-bg: #08101c;
  --mps-card: rgba(14, 24, 38, 0.94);
  --mps-input: rgba(6, 12, 22, 0.96);
  --mps-border: rgba(86, 194, 255, 0.28);
  --mps-accent: #56f0b8;
  --mps-cyan: #56c2ff;
  --mps-amber: #f59e0b;
  --mps-danger: #f87171;
  --mps-text: #e6f4f0;
  --mps-muted: #8fb2aa;
  background: var(--mps-bg);
  color: var(--mps-text);
  border: 1px solid var(--mps-border);
  border-radius: 12px;
  box-shadow: 0 22px 64px rgba(0, 0, 0, 0.72);
  width: min(1140px, 96vw);
  max-height: 92dvh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
html[data-ulg-theme="paper-light"] .ulg-mps-panel,
html[data-ulg-theme="paper"] .ulg-mps-panel,
html[data-ulg-theme-mode="light"] .ulg-mps-panel {
  --mps-bg: #f6f4ee;
  --mps-card: #ffffff;
  --mps-input: #f8f7f3;
  --mps-border: rgba(20, 62, 52, 0.24);
  --mps-accent: #0c7a57;
  --mps-cyan: #0369a1;
  --mps-amber: #b45309;
  --mps-danger: #b91c1c;
  --mps-text: #162420;
  --mps-muted: #4b635c;
  box-shadow: 0 18px 48px rgba(15, 30, 24, 0.22);
}
.ulg-mps-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--mps-border);
  flex-wrap: wrap;
}
.ulg-mps-title-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex-wrap: wrap;
}
.ulg-mps-title {
  margin: 0;
  font-size: 13.5px;
  font-weight: 800;
  letter-spacing: 0.04em;
  color: var(--mps-accent);
}
.ulg-mps-tabs {
  display: inline-flex;
  gap: 4px;
  background: var(--mps-input);
  border: 1px solid var(--mps-border);
  border-radius: 8px;
  padding: 3px;
}
.ulg-mps-tab {
  border: 1px solid transparent;
  background: transparent;
  color: var(--mps-muted);
  font-size: 11px;
  font-weight: 700;
  padding: 5px 11px;
  border-radius: 6px;
  cursor: pointer;
  min-height: 28px;
}
.ulg-mps-tab:hover { color: var(--mps-text); }
.ulg-mps-tab.active {
  background: rgba(86, 240, 184, 0.18);
  border-color: var(--mps-accent);
  color: var(--mps-text);
}
.ulg-mps-head-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.ulg-mps-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  background: var(--mps-card);
  border: 1px solid var(--mps-border);
  color: var(--mps-text);
  border-radius: 7px;
  padding: 5px 10px;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  min-height: 30px;
  white-space: nowrap;
}
.ulg-mps-btn:hover { border-color: var(--mps-accent); }
.ulg-mps-btn.primary {
  background: rgba(86, 240, 184, 0.20);
  border-color: var(--mps-accent);
}
.ulg-mps-btn.cyan {
  background: rgba(86, 194, 255, 0.18);
  border-color: var(--mps-cyan);
}
.ulg-mps-btn.danger {
  background: rgba(248, 113, 113, 0.14);
  border-color: var(--mps-danger);
  color: var(--mps-danger);
}
.ulg-mps-input, .ulg-mps-select {
  background: var(--mps-input);
  color: var(--mps-text);
  border: 1px solid var(--mps-border);
  border-radius: 6px;
  padding: 5px 8px;
  font-size: 11px;
  min-height: 30px;
}
.ulg-mps-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 10px 14px;
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.ulg-mps-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.ulg-mps-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.ulg-mps-chip {
  background: var(--mps-card);
  border: 1px solid var(--mps-border);
  color: var(--mps-muted);
  border-radius: 999px;
  padding: 3px 9px;
  font-size: 10px;
  font-weight: 700;
  cursor: pointer;
}
.ulg-mps-chip:hover { color: var(--mps-text); border-color: var(--mps-cyan); }
.ulg-mps-chip.active, .ulg-mps-chip.gold {
  background: rgba(86, 240, 184, 0.20);
  border-color: var(--mps-accent);
  color: var(--mps-text);
}
.ulg-mps-hover-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 5px 9px;
  border-radius: 7px;
  background: var(--mps-card);
  border: 1px solid var(--mps-border);
  font-size: 11px;
  color: var(--mps-muted);
  flex-wrap: wrap;
}
.ulg-mps-pt-scroll {
  overflow-x: auto;
  padding-bottom: 4px;
}
.ulg-mps-pt-grid {
  display: grid;
  grid-template-columns: repeat(18, minmax(46px, 1fr));
  grid-template-rows: repeat(7, 48px) 8px repeat(2, 48px);
  gap: 3px;
  min-width: 870px;
}
.ulg-mps-pt-grid .pt-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: 5px;
  border: 1px dashed var(--mps-border);
  color: var(--mps-muted);
  font-size: 9px;
  font-family: ui-monospace, monospace;
}
.ulg-mps-pt-grid .pt-cell {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2px;
  border-radius: 5px;
  border: 1px solid var(--mps-border);
  background: var(--mps-card);
  color: var(--mps-text);
  cursor: pointer;
  overflow: hidden;
  transition: transform 0.08s ease, border-color 0.08s ease;
}
.ulg-mps-pt-grid .pt-cell:hover {
  transform: translateY(-1px);
  border-color: var(--mps-accent);
  z-index: 2;
}
.ulg-mps-pt-grid .pt-cell.active {
  border-color: var(--mps-accent);
  box-shadow: 0 0 0 1.5px var(--mps-accent) inset;
  background: rgba(86, 240, 184, 0.18);
}
.ulg-mps-pt-grid .pt-cell.dimmed {
  opacity: 0.22;
}
.ulg-mps-pt-grid .pt-cell .c-z {
  position: absolute;
  top: 2px;
  left: 4px;
  font-size: 8px;
  color: var(--mps-muted);
  font-family: ui-monospace, monospace;
}
.ulg-mps-pt-grid .pt-cell .c-sym {
  font-size: 13px;
  font-weight: 800;
  line-height: 1.05;
  margin-top: 4px;
}
.ulg-mps-pt-grid .pt-cell .c-name {
  font-size: 7.5px;
  color: var(--mps-muted);
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ulg-mps-pt-grid .pt-cell .c-pbr-bar {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3px;
}
.ulg-mps-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 9.5px;
  color: var(--mps-muted);
}
.ulg-mps-legend span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.ulg-mps-legend i {
  display: inline-block;
  width: 9px;
  height: 9px;
  border-radius: 2px;
}
/* Compounds & Molecules Tab */
.ulg-mps-comp-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(185px, 1fr));
  gap: 6px;
}
.ulg-mps-comp-card {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 7px 9px;
  border-radius: 8px;
  border: 1px solid var(--mps-border);
  background: var(--mps-card);
  color: var(--mps-text);
  cursor: pointer;
  text-align: left;
  position: relative;
}
.ulg-mps-comp-card:hover { border-color: var(--mps-cyan); }
.ulg-mps-comp-card.active {
  border-color: var(--mps-accent);
  background: rgba(86, 240, 184, 0.14);
  box-shadow: 0 0 0 1px var(--mps-accent) inset;
}
.ulg-mps-comp-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.ulg-mps-comp-formula {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: ui-monospace, monospace;
  font-size: 13px;
  font-weight: 800;
}
.ulg-mps-swatch {
  display: inline-block;
  width: 11px;
  height: 11px;
  border-radius: 3px;
  border: 1px solid rgba(255, 255, 255, 0.42);
  flex-shrink: 0;
}
.ulg-mps-comp-name {
  font-size: 10.5px;
  color: var(--mps-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ulg-mps-comp-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  font-size: 9px;
  font-family: ui-monospace, monospace;
  color: var(--mps-cyan);
}
.ulg-mps-badge-custom {
  font-size: 8.5px;
  font-weight: 800;
  padding: 1px 5px;
  border-radius: 4px;
  background: rgba(245, 158, 11, 0.22);
  border: 1px solid var(--mps-amber);
  color: var(--mps-amber);
}
.ulg-mps-del-btn {
  border: 1px solid rgba(248, 113, 113, 0.45);
  background: rgba(248, 113, 113, 0.12);
  color: var(--mps-danger);
  border-radius: 4px;
  font-size: 10px;
  padding: 0 5px;
  cursor: pointer;
  line-height: 16px;
}
/* Define New Compound Form */
.ulg-mps-creator {
  border: 1px solid var(--mps-cyan);
  background: var(--mps-card);
  border-radius: 9px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ulg-mps-creator.hidden { display: none; }
.ulg-mps-creator-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 7px;
}
.ulg-mps-field {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.ulg-mps-field label {
  font-size: 9.5px;
  font-weight: 700;
  color: var(--mps-muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.ulg-mps-creator-preview {
  font-size: 10.5px;
  font-family: ui-monospace, monospace;
  padding: 6px 8px;
  border-radius: 6px;
  background: var(--mps-input);
  border: 1px solid var(--mps-border);
  color: var(--mps-text);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.ulg-mps-creator-preview.err {
  border-color: var(--mps-danger);
  color: var(--mps-danger);
}
/* Bottom Configurator Footer (Isotope + Polytope + Live SVG Wulff Preview + Actions) */
.ulg-mps-footer {
  border-top: 1px solid var(--mps-border);
  background: var(--mps-card);
  padding: 10px 14px;
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 12px;
  align-items: center;
}
.ulg-mps-poly-preview {
  display: flex;
  align-items: center;
  gap: 10px;
}
.ulg-mps-wulff-svg {
  width: 68px;
  height: 68px;
  border-radius: 8px;
  background: var(--mps-input);
  border: 1px solid var(--mps-border);
  flex-shrink: 0;
}
.ulg-mps-config-mid {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.ulg-mps-sel-head {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
  font-size: 12px;
  font-weight: 800;
}
.ulg-mps-pickers-row {
  display: grid;
  grid-template-columns: 1fr 1.25fr;
  gap: 8px;
}
.ulg-mps-metrics-row {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  font-size: 10px;
  font-family: ui-monospace, monospace;
  color: var(--mps-muted);
}
.ulg-mps-metric-pill {
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--mps-input);
  border: 1px solid var(--mps-border);
  color: var(--mps-text);
}
.ulg-mps-actions-col {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 152px;
}
.ulg-mps-hidden { display: none !important; }
@media (max-width: 780px) {
  .ulg-mps-modal { padding: 6px; }
  .ulg-mps-panel { width: 98vw; max-height: 95dvh; }
  .ulg-mps-footer { grid-template-columns: 1fr; gap: 8px; }
  .ulg-mps-pickers-row { grid-template-columns: 1fr; }
  .ulg-mps-actions-col { flex-direction: row; flex-wrap: wrap; }
  .ulg-mps-actions-col .ulg-mps-btn { flex: 1; }
}
`,document.head.appendChild(e)}function Me({mode:e=`modal`,container:t=null,title:n=`ULG Material, Isotope & Polytope Selector`,initialSelection:r=null,showIsotope:a=!0,showPolytope:o=!0,allowSpawnPolytopeAction:s=!1,actionModes:c=null,ids:u={},onSelect:f=null,onClose:p=null}={}){je();let g=t||document.body,_=`elements`,v=`all`,y=`all`,b=!1,ie=!1,S={kind:`element`,material:`Fe`,isotope:null,polytopeId:null};function C(e){if(!e||typeof e!=`object`)return;let t=String(e.material||``).trim();if(!t)return;let n=i(t)||(/^\d+$/.test(t)?Math.trunc(Number(t)):0),r=e.kind===`compound`?`compound`:e.kind===`element`||n>=1&&n<=118?`element`:`compound`;S.kind=r,S.material=t,S.isotope=m(t,e.isotope||null),S.polytopeId=ne(e.polytopeId||null),_=r===`compound`?`compounds`:`elements`}r&&C(r);let w=L(`div`,{id:u.modalId||void 0,className:e===`modal`?`ulg-mps-modal`:`ulg-mps-inline`,role:e===`modal`?`dialog`:`region`,"aria-modal":e===`modal`?`true`:void 0,"aria-label":n,dataset:{ulgMpsRoot:`1`}}),ae=L(`div`,{className:`ulg-mps-panel`});w.appendChild(ae);let T=L(`div`,{className:`ulg-mps-head`}),oe=L(`div`,{className:`ulg-mps-title-wrap`}),ce=L(`h2`,{id:u.titleId||void 0,className:`ulg-mps-title`},n);oe.appendChild(ce);let E=L(`div`,{className:`ulg-mps-tabs`,role:`tablist`,"aria-label":`Material Catalog Tabs`}),D=L(`button`,{type:`button`,className:`ulg-mps-tab active`,role:`tab`,"aria-selected":`true`,dataset:{mpsTab:`elements`}},`⚛ Periodic Table (118)`),O=L(`button`,{type:`button`,className:`ulg-mps-tab`,role:`tab`,"aria-selected":`false`,dataset:{mpsTab:`compounds`}},`⚗ Compounds & Molecules`);E.appendChild(D),E.appendChild(O),oe.appendChild(E),T.appendChild(oe);let k=L(`div`,{className:`ulg-mps-head-actions`}),A=null;if(Array.isArray(c)&&c.length>0){A=L(`select`,{id:u.actionModeId||void 0,className:`ulg-mps-select`,"aria-label":`Selection Action Mode`});for(let e of c)A.appendChild(L(`option`,{value:e.value},e.label));k.appendChild(A)}let j=e===`modal`?L(`button`,{id:u.closeBtnId||void 0,type:`button`,className:`ulg-mps-btn`,"aria-label":`Close Material Selector`},`✕ Close`):null;j&&k.appendChild(j),T.appendChild(k),ae.appendChild(T);let he=L(`div`,{className:`ulg-mps-body`});ae.appendChild(he);let M=L(`div`,{style:{display:`flex`,flexDirection:`column`,gap:`8px`}}),_e=L(`div`,{className:`ulg-mps-toolbar`}),N=L(`input`,{id:u.searchId||void 0,type:`search`,className:`ulg-mps-input`,placeholder:`Search symbol, name, or Z (1..118)...`,"aria-label":`Search elements`,style:{flex:`1 1 220px`}});_e.appendChild(N);let ve=L(`div`,{id:u.filterChipsId||void 0,className:`ulg-mps-chips`});for(let[e,t]of[[`all`,`All 118`],[`ferromagnet`,`Ferromagnets`],[`superconductor`,`Superconductors`],[`reactive-metal`,`Reactive Metals`],[`halogen`,`Halogens`],[`noble`,`Noble Gases`],[`nonmetal`,`Nonmetals`],[`lanthanide`,`Lanthanides`],[`actinide`,`Actinides`]]){let n=L(`button`,{type:`button`,className:`ulg-mps-chip${e===`all`?` active`:``}`,dataset:{ptFilter:e}},t);n.addEventListener(`click`,()=>{v=e;for(let e of ve.querySelectorAll(`button`))e.classList.toggle(`active`,e===n);it()}),ve.appendChild(n)}_e.appendChild(ve),M.appendChild(_e);let ye=L(`div`,{className:`ulg-mps-hover-bar`}),be=L(`span`,{id:u.hoverTextId||void 0},`Click any element to configure its Gate 1 isotope (Z, A) and Ice9 crystal polytope.`);ye.appendChild(be);let P=null;if(a){let e=L(`label`,{style:{display:`inline-flex`,alignItems:`center`,gap:`5px`,fontSize:`10.5px`}},`Isotope A:`);P=L(`input`,{id:u.isotopeInputId||void 0,type:`number`,min:`1`,max:`310`,placeholder:`Natural`,className:`ulg-mps-input`,style:{width:`78px`,minHeight:`24px`,padding:`2px 6px`}}),e.appendChild(P),ye.appendChild(e)}M.appendChild(ye);let xe=L(`div`,{className:`ulg-mps-pt-scroll`}),Se=L(`div`,{id:u.gridId||void 0,className:`ulg-mps-pt-grid iupac-grid`});xe.appendChild(Se),M.appendChild(xe);let Ce=L(`div`,{id:u.legendId||void 0,className:`ulg-mps-legend`});for(let[,e]of Object.entries(ge)){let t=L(`span`);t.appendChild(L(`i`,{style:{background:e.color}})),t.appendChild(document.createTextNode(e.label)),Ce.appendChild(t)}M.appendChild(Ce),he.appendChild(M);let F=L(`div`,{className:`ulg-mps-hidden`,style:{display:`flex`,flexDirection:`column`,gap:`9px`}}),we=L(`div`,{className:`ulg-mps-toolbar`}),I=L(`input`,{type:`search`,className:`ulg-mps-input`,placeholder:`Search compounds & molecules (e.g. H2O, SiO2, AlON, NaCl, quartz)...`,"aria-label":`Search compounds and molecules`,dataset:{mpsCompSearch:`1`},style:{flex:`1 1 240px`}}),Ee=L(`button`,{type:`button`,className:`ulg-mps-btn cyan`,dataset:{mpsToggleCreator:`1`}},`+ Define & Add Compound`);we.appendChild(I),we.appendChild(Ee),F.appendChild(we);let R=L(`div`,{className:`ulg-mps-chips`});for(let e of re){let t=L(`button`,{type:`button`,className:`ulg-mps-chip${e.id===`all`?` active`:``}`,dataset:{compCat:e.id}},e.label);t.addEventListener(`click`,()=>{y=e.id;for(let e of R.querySelectorAll(`button`))e.classList.toggle(`active`,e===t);X()}),R.appendChild(t)}F.appendChild(R);let z=L(`div`,{className:`ulg-mps-creator hidden`,dataset:{mpsCreator:`1`}}),Me=L(`div`,{style:{display:`flex`,justifyContent:`space-between`,alignItems:`center`,gap:`8px`}});Me.appendChild(L(`strong`,{style:{fontSize:`11.5px`,color:`var(--mps-cyan)`}},`Define New Compound / Molecule (Gate 1–2 First-Principles Derivation)`));let Ne=L(`button`,{type:`button`,className:`ulg-mps-btn`,style:{minHeight:`24px`,padding:`2px 7px`}},`Hide`);Me.appendChild(Ne),z.appendChild(Me);let B=L(`div`,{className:`ulg-mps-creator-grid`}),Pe=L(`div`,{className:`ulg-mps-field`});Pe.appendChild(L(`label`,{},`Chemical Formula *`));let V=L(`input`,{type:`text`,className:`ulg-mps-input`,placeholder:`e.g. TiB2, Mg2Si, C3H8, Li2CO3`,dataset:{mpsNewFormula:`1`}});Pe.appendChild(V);let Fe=L(`div`,{className:`ulg-mps-field`});Fe.appendChild(L(`label`,{},`Display Name (Optional)`));let H=L(`input`,{type:`text`,className:`ulg-mps-input`,placeholder:`e.g. Titanium Diboride`,dataset:{mpsNewName:`1`}});Fe.appendChild(H);let Ie=L(`div`,{className:`ulg-mps-field`});Ie.appendChild(L(`label`,{},`Category`));let U=L(`select`,{className:`ulg-mps-select`,dataset:{mpsNewCategory:`1`}});for(let e of re)e.id!==`all`&&U.appendChild(L(`option`,{value:e.id},e.label));Ie.appendChild(U);let Le=L(`div`,{className:`ulg-mps-field`});Le.appendChild(L(`label`,{},`Default Isotope`));let W=L(`select`,{className:`ulg-mps-select`,dataset:{mpsNewIsotope:`1`}});W.appendChild(L(`option`,{value:``},`Natural / Standard`)),Le.appendChild(W);let Re=L(`div`,{className:`ulg-mps-field`});Re.appendChild(L(`label`,{},`Default Crystal Polytope`));let G=L(`select`,{className:`ulg-mps-select`,dataset:{mpsNewPolytope:`1`}});G.appendChild(L(`option`,{value:``},`Auto (Derived from Bonding)`));for(let e of l().listAllStructures())G.appendChild(L(`option`,{value:e.id},`${e.name} (${e.spaceGroup.symbol})`));Re.appendChild(G),B.appendChild(Pe),B.appendChild(Fe),B.appendChild(Ie),B.appendChild(Le),B.appendChild(Re),z.appendChild(B);let K=L(`div`,{className:`ulg-mps-creator-preview`,dataset:{mpsCreatorPreview:`1`}}),ze=L(`span`,{},`Enter any valid chemical formula to preview Gate 1–2 derived properties.`),Be=L(`button`,{type:`button`,className:`ulg-mps-btn primary`,disabled:!0,dataset:{mpsSaveCompound:`1`}},`+ Add to Shared Catalog & Select`);K.appendChild(ze),K.appendChild(Be),z.appendChild(K),F.appendChild(z);let Ve=L(`div`,{className:`ulg-mps-comp-grid`,dataset:{mpsCompGrid:`1`}});F.appendChild(Ve),he.appendChild(F);let He=L(`div`,{className:`ulg-mps-footer`}),Ue=L(`div`,{className:`ulg-mps-poly-preview`}),q=document.createElementNS(De,`svg`);q.setAttribute(`viewBox`,`0 0 72 72`),q.setAttribute(`class`,`ulg-mps-wulff-svg`),q.setAttribute(`role`,`img`),q.setAttribute(`aria-label`,`Crystal Polytope Wulff Habit Preview`),Ue.appendChild(q),He.appendChild(Ue);let We=L(`div`,{className:`ulg-mps-config-mid`}),Ge=L(`div`,{className:`ulg-mps-sel-head`}),Ke=L(`span`,{className:`ulg-mps-swatch`}),qe=L(`span`,{dataset:{mpsSelectedTitle:`1`}},`Iron (Fe)`),Je=L(`span`,{style:{fontSize:`10px`,color:`var(--mps-muted)`,fontWeight:`600`}});Ge.appendChild(Ke),Ge.appendChild(qe),Ge.appendChild(Je),We.appendChild(Ge);let Ye=L(`div`,{className:`ulg-mps-pickers-row`}),Xe=L(`div`,{className:`ulg-mps-field`});Xe.appendChild(L(`label`,{},`Isotope (Gate 1 Z, A)`));let J=L(`select`,{className:`ulg-mps-select`,dataset:{mpsIsotopeSelect:`1`}});Xe.appendChild(J),a||Xe.classList.add(`ulg-mps-hidden`);let Ze=L(`div`,{className:`ulg-mps-field`});Ze.appendChild(L(`label`,{},`Material Polytope / Crystal Structure (Ice9)`));let Y=L(`select`,{className:`ulg-mps-select`,dataset:{mpsPolytopeSelect:`1`}});Ze.appendChild(Y),o||Ze.classList.add(`ulg-mps-hidden`),Ye.appendChild(Xe),Ye.appendChild(Ze),We.appendChild(Ye);let Qe=L(`div`,{className:`ulg-mps-metrics-row`,dataset:{mpsMetrics:`1`}});We.appendChild(Qe),He.appendChild(We);let $e=L(`div`,{className:`ulg-mps-actions-col`}),et=L(`button`,{type:`button`,className:`ulg-mps-btn primary`,dataset:{mpsApply:`1`}},`✓ Apply Selection`);$e.appendChild(et);let tt=null;s&&(tt=L(`button`,{type:`button`,className:`ulg-mps-btn cyan`,dataset:{mpsSpawnPolytope:`1`},title:`Spawn this material directly as a watertight 3D Ice9 Wulff crystal polytope mesh at the active Schroeder scale`},`◇ Spawn Crystal Polytope`),$e.appendChild(tt)),He.appendChild($e),ae.appendChild(He);let nt=new Map,rt=(e,t,n,r)=>{let i=L(`div`,{className:`pt-placeholder`,style:{gridRow:String(e),gridColumn:String(t)}});return i.appendChild(L(`span`,{},r)),i.appendChild(L(`span`,{style:{fontSize:`7.5px`,opacity:`0.8`}},n)),i};Se.appendChild(rt(6,3,`La–Lu`,`57–71`)),Se.appendChild(rt(7,3,`Ac–Lr`,`89–103`));for(let e of Oe){let t=L(`button`,{type:`button`,className:`pt-cell pt-fam-${e.family}`,dataset:{z:String(e.Z),symbol:e.symbol},title:`${e.name} (${e.symbol}, Z=${e.Z}) · ${ge[e.family]?.label||e.family} · ${e.massU} u`,style:{gridRow:String(e.row>=8?e.row+1:e.row),gridColumn:String(e.col)}});t.appendChild(L(`span`,{className:`c-z`},String(e.Z))),t.appendChild(L(`span`,{className:`c-sym`},e.symbol)),t.appendChild(L(`span`,{className:`c-name`},e.name));let n=me(e.symbol);t.appendChild(L(`span`,{className:`c-pbr-bar`,style:{background:n}})),t.addEventListener(`mouseenter`,()=>{let t=ge[e.family]?.label||e.family,n=[e.isFerromagnet?`Ferromagnet`:null,e.isSuperconductor?`Superconductor`:null,e.isReactiveMetal?`Reactive`:null].filter(Boolean).join(` · `);be.textContent=`${e.symbol} (Z=${e.Z}) · ${e.name} — ${t} · ${e.massU} u · A*=${d(e.Z)}${n?` · ${n}`:``}`}),t.addEventListener(`click`,()=>{let t=A?.value||`select`;if(t===`reactant-a`||t===`reactant-b`){$(t,{kind:`element`,material:e.symbol,isotope:null,polytopeId:null});return}if(S.kind=`element`,S.material=e.symbol,S.isotope=null,P){let t=P.value.trim(),n=t?Math.trunc(Number(t)):null;n&&n>=e.Z&&n<=310&&(S.isotope=m(e.symbol,{Z:e.Z,A:n}))}S.polytopeId=null,Q()}),t.addEventListener(`dblclick`,()=>{S.kind=`element`,S.material=e.symbol,Q(),$(`select`)}),nt.set(e.Z,t),Se.appendChild(t)}function it(){let e=String(N.value||``).trim().toLowerCase();for(let t of Oe){let n=nt.get(t.Z);if(!n)continue;let r=!0;v===`ferromagnet`?r=t.isFerromagnet:v===`superconductor`?r=t.isSuperconductor:v===`reactive-metal`?r=t.isReactiveMetal:v!==`all`&&(r=t.family===v);let i=!0;e&&(i=String(t.Z)===e||t.symbol.toLowerCase().includes(e)||t.name.toLowerCase().includes(e)||t.family.includes(e)),n.classList.toggle(`dimmed`,!(r&&i))}}function X(){Ve.replaceChildren();let e=String(I.value||``).trim().toLowerCase(),t=ue(),n=0;for(let r of t){if(y===`custom`&&!r.isCustom||y!==`all`&&y!==`custom`&&r.category!==y||e&&!`${r.key} ${r.formula} ${r.name} ${(r.aliases||[]).join(` `)}`.toLowerCase().includes(e))continue;n+=1;let t=L(`div`,{role:`button`,tabindex:`0`,className:`ulg-mps-comp-card${S.kind===`compound`&&S.material.toLowerCase()===r.key.toLowerCase()?` active`:``}`,dataset:{compoundKey:r.key}}),i=L(`div`,{className:`ulg-mps-comp-top`}),a=L(`span`,{className:`ulg-mps-comp-formula`});if(a.appendChild(L(`span`,{className:`ulg-mps-swatch`,style:{background:me(r.key,r.defaultIsotope,r.defaultPolytopeId)}})),a.appendChild(document.createTextNode(r.displayFormula||x(r.key))),i.appendChild(a),r.isCustom){let e=L(`span`,{style:{display:`inline-flex`,alignItems:`center`,gap:`4px`}});e.appendChild(L(`span`,{className:`ulg-mps-badge-custom`},`CUSTOM`));let t=L(`button`,{type:`button`,className:`ulg-mps-del-btn`,title:`Remove ${r.key} from custom catalog`,"aria-label":`Remove ${r.key}`},`×`);t.addEventListener(`click`,e=>{e.stopPropagation(),fe(r.key),X()}),e.appendChild(t),i.appendChild(e)}t.appendChild(i),t.appendChild(L(`div`,{className:`ulg-mps-comp-name`},r.name));let o=L(`div`,{className:`ulg-mps-comp-meta`});o.appendChild(L(`span`,{},r.defaultPolytopeId||`auto polytope`)),o.appendChild(L(`span`,{},r.inFoundationAtlas?`Gate 2 Atlas`:`Gate 1–2 Live`)),t.appendChild(o);let s=()=>{let e=A?.value||`select`;if(e===`reactant-a`||e===`reactant-b`){$(e,{kind:`compound`,material:r.key,isotope:r.defaultIsotope||null,polytopeId:r.defaultPolytopeId||null});return}S.kind=`compound`,S.material=r.key,S.isotope=r.defaultIsotope||null,S.polytopeId=r.defaultPolytopeId||null,Q(),X()};t.addEventListener(`click`,s),t.addEventListener(`dblclick`,()=>{s(),$(`select`)}),t.addEventListener(`keydown`,e=>{(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),s())}),Ve.appendChild(t)}n===0&&Ve.appendChild(L(`div`,{style:{gridColumn:`1 / -1`,padding:`16px`,textAlign:`center`,color:`var(--mps-muted)`,fontSize:`11.5px`}},`No matching compounds in catalog — click "+ Define & Add Compound" above to derive and add any chemical formula!`))}function Z(){let e=le({formula:V.value.trim(),name:H.value.trim(),category:U.value||`custom`,defaultIsotope:W.value||null,defaultPolytopeId:G.value||null});if(!e.ok)return K.classList.add(`err`),ze.textContent=e.error,Be.disabled=!0,null;K.classList.remove(`err`);let t=W.value;W.replaceChildren(),W.appendChild(L(`option`,{value:``},`Natural / Standard`));for(let t of e.isotopes)W.appendChild(L(`option`,{value:t.isotope},t.label));W.value=e.isotopes.some(e=>e.isotope===t)?t:``;let n=e.material;return ze.textContent=`${x(e.entry.key)} (${e.molarMassGPerMol.toFixed(2)} g/mol) · ρ=${Math.round(n.rhoSolid)} kg/m³ · Tm=${Math.round(n.meltTempK)} K · Tb=${Math.round(n.boilTempK)} K · σ=${ke(n.sigmaSPerM,`S/m`)} · Polytope: ${e.entry.defaultPolytopeId}`,Be.disabled=!1,e}function at(e){_=e===`compounds`?`compounds`:`elements`;let t=_===`compounds`;D.classList.toggle(`active`,!t),D.setAttribute(`aria-selected`,String(!t)),O.classList.toggle(`active`,t),O.setAttribute(`aria-selected`,String(t)),M.classList.toggle(`ulg-mps-hidden`,t),F.classList.toggle(`ulg-mps-hidden`,!t),t&&X()}function Q(){let e=S.kind===`element`&&i(S.material)||0;for(let[t,n]of nt.entries())n.classList.toggle(`active`,e>0&&t===e);let t=ee(S.material);J.replaceChildren(),J.appendChild(L(`option`,{value:``},`Natural / Standard`));for(let e of t)J.appendChild(L(`option`,{value:e.isotope},e.label));let n=m(S.material,S.isotope);if(n&&!t.some(e=>e.isotope===n)&&J.appendChild(L(`option`,{value:n},`${n} (Custom Gate 1)`)),S.isotope=n,J.value=n||``,P&&e>0){let t=n?te(n):null;document.activeElement!==P&&(P.value=t&&t.Z===e?String(t.A):``)}let r=se(S.material,S.isotope);Y.replaceChildren();let a=r.suggestedStructureId||`fcc-A1`;if(Y.appendChild(L(`option`,{value:``},`Auto / Default (${a})`)),r.knownPolymorphs.length>0){let e=L(`optgroup`,{label:`Known Polymorphs (${r.materialKey})`});for(let t of r.knownPolymorphs)e.appendChild(L(`option`,{value:t.id},`${t.label} [${t.structure.spaceGroup.symbol}]`));Y.appendChild(e)}let o=L(`optgroup`,{label:`All Ice9 Crystal Polytopes (What-If)`});for(let e of r.whatIfPolytopes)o.appendChild(L(`option`,{value:e.id},`${e.label} [${e.structure.spaceGroup.symbol}]`));Y.appendChild(o);let s=ne(S.polytopeId);S.polytopeId=s,Y.value=s||``;let c=h(S.material,S.isotope,S.polytopeId),u=S.polytopeId||a,d=me(S.material,S.isotope,S.polytopeId);Ke.style.background=d,qe.textContent=c.name;let f=l().getStructure(u);Je.textContent=f?`${f.crystalSystem} · ${f.spaceGroup.symbol} · ${f.bondingTopology}`:``,Ae(q,u,typeof document<`u`&&(document.documentElement.getAttribute(`data-ulg-theme`)===`paper-light`||document.documentElement.getAttribute(`data-ulg-theme`)===`paper`||document.documentElement.getAttribute(`data-ulg-theme-mode`)===`light`)?`#0c7a57`:`#56f0b8`),Qe.replaceChildren();let p=c.nuclear?.macroSigA1>1e-6?c.nuclear.nuFiss*c.nuclear.macroSigF1/c.nuclear.macroSigA1:0,g=[`ρ ${Math.round(c.rhoSolid)} kg/m³`,`Tm/Tb ${Math.round(c.meltTempK)}/${Math.round(c.boilTempK)} K`,`σ ${ke(c.sigmaSPerM,`S/m`)}`,`K ${ke(c.bulkModulusPa,`Pa`)}`,c.transmission>.05?`IOR ${c.ior.toFixed(2)} · Transp`:`Metallic ${Math.round(c.metallic*100)}%`,`μ ${c.frictionMu.toFixed(3)}`];p>.05?g.push(`Fast k∞ ${p.toFixed(2)}`):c.mSatT>.05?g.push(`Br ${c.mSatT.toFixed(2)} T`):c.tcScK>1&&g.push(`Tc ${c.tcScK.toFixed(1)} K`);let _=r.thermodynamicPolytopes?.phases||[];_.length>0&&g.push(`Atlas: ${_.map(e=>e.phase).join(`/`)}`);for(let e of g)Qe.appendChild(L(`span`,{className:`ulg-mps-metric-pill`},e))}function ot(){let e=h(S.material,S.isotope,S.polytopeId),t=se(S.material,S.isotope),n=S.kind===`compound`?ue().find(e=>e.key===S.material):null;return{schema:Te,kind:S.kind,material:S.material,formula:n?.formula||S.material,isotope:S.isotope,polytopeId:S.polytopeId,effectivePolytopeId:S.polytopeId||t.suggestedStructureId||`fcc-A1`,resolvedMaterial:e}}function $(t=`select`,n=null){n&&C(n);let r={...ot(),action:t};return typeof f==`function`&&f(r),e===`modal`&&ct(),r}function st(t=null,{tab:n=null,actionMode:r=null}={}){ie||(t&&C(t),r&&A&&(A.value=r),at(n||(S.kind===`compound`?`compounds`:`elements`)),Q(),it(),e===`modal`&&(w.classList.add(`open`),_===`elements`?N.focus():I.focus()))}function ct(){e===`modal`&&(w.classList.remove(`open`),typeof p==`function`&&p())}function lt(){return e===`modal`?w.classList.contains(`open`):!0}D.addEventListener(`click`,()=>at(`elements`)),O.addEventListener(`click`,()=>at(`compounds`)),N.addEventListener(`input`,it),I.addEventListener(`input`,X),Ee.addEventListener(`click`,()=>{b=!b,z.classList.toggle(`hidden`,!b),b&&(V.focus(),Z())}),Ne.addEventListener(`click`,()=>{b=!1,z.classList.add(`hidden`)}),V.addEventListener(`input`,Z),H.addEventListener(`input`,Z),U.addEventListener(`change`,Z),W.addEventListener(`change`,Z),G.addEventListener(`change`,Z),Be.addEventListener(`click`,()=>{let e=de({formula:V.value.trim(),name:H.value.trim(),category:U.value||`custom`,defaultIsotope:W.value||null,defaultPolytopeId:G.value||null});if(!e.ok||!e.entry){K.classList.add(`err`),ze.textContent=e.error||`Could not add compound.`;return}S.kind=`compound`,S.material=e.entry.key,S.isotope=e.entry.defaultIsotope||null,S.polytopeId=e.entry.defaultPolytopeId||null,V.value=``,H.value=``,W.value=``,G.value=``,b=!1,z.classList.add(`hidden`),y=`all`;for(let e of R.querySelectorAll(`button`))e.classList.toggle(`active`,e.dataset.compCat===`all`);Q(),X()}),J.addEventListener(`change`,()=>{S.isotope=J.value||null,Q()}),Y.addEventListener(`change`,()=>{S.polytopeId=Y.value||null,Q()}),P&&P.addEventListener(`change`,()=>{let e=S.kind===`element`&&i(S.material)||0,t=P.value.trim();if(!t||e<=0)S.isotope=null;else{let n=Math.trunc(Number(t));S.isotope=m(S.material,{Z:e,A:n})}Q()}),et.addEventListener(`click`,()=>$(`select`)),tt&&tt.addEventListener(`click`,()=>$(`spawn-polytope`)),j&&j.addEventListener(`click`,ct),e===`modal`&&w.addEventListener(`click`,e=>{e.target===w&&ct()});let ut=t=>{t.key===`Escape`&&e===`modal`&&lt()&&(t.stopPropagation(),ct())};document.addEventListener(`keydown`,ut);let dt=pe(()=>{!ie&&_===`compounds`&&X()});return g.appendChild(w),Q(),X(),Object.freeze({schema:Te,element:w,open:st,close:ct,isOpen:lt,setTab:at,setSelection(e){C(e),Q(),_===`compounds`&&X()},getSelection:ot,refreshCatalog(){X(),Q()},destroy(){ie=!0,document.removeEventListener(`keydown`,ut),dt(),w.remove()}})}export{se as a,j as i,ge as n,pe as o,I as r,T as s,Me as t};