// Host-side Verification Suite for P3 (Living Worlds: Dynamic Sky, Reversed-Z, Tectonics,
// Exotic Oceans, Emergent Seasons, Xenobiology) & P4 (Dual-Caret Full-Spectrum EM Sensor Stack).

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import {
  buildLiveSurfaceCelestialSky,
  buildOrbitalCfdStreamlines,
  sampleCfdVelocity,
  evaluateSolarEclipseOccultation,
  sampleOrbitalBodySurfaceAtNormal
} from '../src/runtime/astrophysics/surfaceCelestialSkyAndSeasons.js';
import {
  deriveAtmosphereParamsFromBody
} from '../src/runtime/astrophysics/planetaryAtmosphereElectricGpu.js';
import {
  XENOBIOLOGY_PLANET_PRESETS,
  buildLifeLabXenobiologyUrl,
  deriveStellarPigmentRgb,
  deriveXenobiologyProfile,
  parseXenobiologyFromSearch
} from '../src/runtime/biology/xenobiologySynthesizer.js';
import {
  REAL_SOLAR_SYSTEM_CATALOG
} from '../src/runtime/astrophysics/solarSystemNBodyGpu.js';
import {
  deriveStarSystemFromGalacticLocation,
  synthesizeNebularPlanetarySystem
} from '../src/runtime/astrophysics/causalNebularSystemGenerator.js';
import {
  deriveSurfaceEnvironmentState
} from '../src/runtime/astrophysics/planetarySurfaceVehiclesGpu.js';
import {
  buildFloraTemplateMeshFloats
} from '../src/runtime/astrophysics/surfaceFloraPlacementGpu.js';
import { EM_SENSOR_WGSL } from '../src/visualization/ulgEmSpectrumWgsl.js';

function makeMockSolarEngine(catalog, positionsAuByIndex = {}) {
  return {
    catalog,
    massiveCount: catalog.length,
    simTimeYr: 0.25,
    getMassiveBodyState64(idx) {
      const spec = catalog[idx];
      const pos = positionsAuByIndex[idx] || [spec.aAu || 0, 0, 0];
      return {
        posAu: pos,
        velAuPerYr: [0, 0, 0],
        massSolar: spec.massSolar || 0
      };
    }
  };
}

test('P3: Dynamic Surface Celestial Sky computes diurnal sunrise/sunset, eclipses, Milankovitch seasons & freeze-thaw', () => {
  const earthIdx = REAL_SOLAR_SYSTEM_CATALOG.findIndex((b) => b.id === 'earth');
  const moonIdx = REAL_SOLAR_SYSTEM_CATALOG.findIndex((b) => b.id === 'moon');
  const earthSpec = REAL_SOLAR_SYSTEM_CATALOG[earthIdx];
  assert.ok(earthIdx > 0 && moonIdx > 0);
  assert.ok(Math.abs((earthSpec.axialObliquityDeg || 0) - 23.44) < 0.2);

  const engine = makeMockSolarEngine(REAL_SOLAR_SYSTEM_CATALOG, {
    0: [0, 0, 0],
    [earthIdx]: [1.0, 0, 0],
    [moonIdx]: [1.0 + 0.00257, 0, 0]
  });
  const env = deriveSurfaceEnvironmentState(earthSpec);

  // Sample across one full 24h planetary rotation -> Sun altitude must cross horizon (sunrise & sunset!)
  let minSinAlt = 2;
  let maxSinAlt = -2;
  let minHour = 25;
  let maxHour = -1;
  for (let h = 0; h < 24; h += 2) {
    const sky = buildLiveSurfaceCelestialSky({
      solarEngine: engine,
      catalog: REAL_SOLAR_SYSTEM_CATALOG,
      focusIdx: earthIdx,
      cameraPos: [0, 12, 0],
      env,
      surfaceSimSec: h * 3600,
      observerLatDeg: 32
    });
    const sunY = sky.lightDir[1];
    if (sunY < minSinAlt) minSinAlt = sunY;
    if (sunY > maxSinAlt) maxSinAlt = sunY;
    minHour = Math.min(minHour, sky.climate.localHour);
    maxHour = Math.max(maxHour, sky.climate.localHour);
    // True physical metric distance inside ULG's unified Reversed Logarithmic Depth Buffer [5e4 m .. 1e14 m]!
    for (const sp of sky.spheres) {
      const dist = Math.hypot(sp.pos[0], sp.pos[1], sp.pos[2]);
      assert.ok(dist >= 50_000 && dist <= 1.0e14, `Sky body distance ${dist} outside unified 10^14 m logarithmic depth range`);
    }
    const sunSp = sky.spheres.find((s) => s.kind === 0);
    if (sunY > 0.05) {
      assert.ok(sunSp, 'Host star sphere must be visible above horizon in daylight');
      const sunDistM = Math.hypot(sunSp.pos[0], sunSp.pos[1], sunSp.pos[2]);
      assert.ok(sunDistM > 1.0e11 && sunDistM < 2.0e11, `Sun must be at true ~1 AU metric distance (got ${sunDistM} m)`);
    } else if (sunY < -0.10) {
      assert.equal(sunSp, undefined, 'Host star below horizon must be physically occluded by the opaque planet');
    }
  }
  assert.ok(maxSinAlt > 0.35 && minSinAlt < -0.25,
    `Planetary spin must drive real sunrises & sunsets (minY=${minSinAlt.toFixed(3)}, maxY=${maxSinAlt.toFixed(3)})`);
  assert.ok(maxHour - minHour > 16, `Local solar clock must advance around the day (min=${minHour}, max=${maxHour})`);

  // Flying across the curved surface (craftPosM) must physically cross the terminator onto the pitch-black night side!
  const dayStart = buildLiveSurfaceCelestialSky({
    solarEngine: engine,
    catalog: REAL_SOLAR_SYSTEM_CATALOG,
    focusIdx: earthIdx,
    cameraPos: [0, 30, 0],
    craftPosM: [0, 30, 0],
    navRadiusM: 2800,
    env,
    surfaceSimSec: 0,
    observerLatDeg: 28
  });
  const nightFlown = buildLiveSurfaceCelestialSky({
    solarEngine: engine,
    catalog: REAL_SOLAR_SYSTEM_CATALOG,
    focusIdx: earthIdx,
    cameraPos: [6200, 30, 0],
    craftPosM: [6200, 30, 0],
    navRadiusM: 2800,
    env,
    surfaceSimSec: 0,
    observerLatDeg: 28
  });
  assert.ok(dayStart.primarySunElevDeg > 10, `Landing origin must start in daylight (got ${dayStart.primarySunElevDeg} deg)`);
  assert.ok(nightFlown.primarySunElevDeg < -10 && nightFlown.climate.isNightSide === true,
    `Flying across spherical horizon must reach true dark side (got elev=${nightFlown.primarySunElevDeg} deg)`);

  // Exact Solar Eclipse test: place Moon directly between Earth and Sun along -X line
  const eclipseEngine = makeMockSolarEngine(REAL_SOLAR_SYSTEM_CATALOG, {
    0: [0, 0, 0],
    [earthIdx]: [1.0, 0, 0],
    [moonIdx]: [1.0 - 0.00257, 0, 0]
  });
  const skyEcl = buildLiveSurfaceCelestialSky({
    solarEngine: eclipseEngine,
    catalog: REAL_SOLAR_SYSTEM_CATALOG,
    focusIdx: earthIdx,
    cameraPos: [0, 12, 0],
    env,
    surfaceSimSec: 12 * 3600,
    observerLatDeg: 0
  });
  assert.ok(skyEcl.climate.eclipseFactor < 0.35,
    `Aligned Moon between Earth and Sun must trigger solar eclipse (got eclipseFactor=${skyEcl.climate.eclipseFactor})`);

  // Exact circle-circle occultation unit verification (returns occluded fraction [0..1])
  const occFull = evaluateSolarEclipseOccultation(0.0, 0.00465, 0.0047);
  const occNone = evaluateSolarEclipseOccultation(0.25, 0.00465, 0.0047);
  assert.equal(occFull, 1.0, 'Concentric larger occulting disk must give total occultation (1.0)');
  assert.equal(occNone, 0.0, 'Separated disks must give 0 occultation');

  // Emergent seasons across orbital phase (opposite sides of Sun along spin axis) on tilted Earth
  const summerEng = makeMockSolarEngine(REAL_SOLAR_SYSTEM_CATALOG, { 0: [0, 0, 0], [earthIdx]: [0, 0, 1.0] });
  const winterEng = makeMockSolarEngine(REAL_SOLAR_SYSTEM_CATALOG, { 0: [0, 0, 0], [earthIdx]: [0, 0, -1.0] });
  const sumSky = buildLiveSurfaceCelestialSky({
    solarEngine: summerEng, catalog: REAL_SOLAR_SYSTEM_CATALOG, focusIdx: earthIdx, env, surfaceSimSec: 0, observerLatDeg: 52
  });
  const winSky = buildLiveSurfaceCelestialSky({
    solarEngine: winterEng, catalog: REAL_SOLAR_SYSTEM_CATALOG, focusIdx: earthIdx, env, surfaceSimSec: 0, observerLatDeg: 52
  });
  assert.notEqual(sumSky.climate.seasonName, winSky.climate.seasonName,
    `Opposite orbital points must exhibit opposite seasons (${sumSky.climate.seasonName} vs ${winSky.climate.seasonName})`);
  assert.ok(Math.abs(sumSky.climate.surfaceTempK - winSky.climate.surfaceTempK) > 10,
    `Seasonal temperature swing on tilted planet at 52 deg lat must exceed 10 K (got ${sumSky.climate.surfaceTempK} vs ${winSky.climate.surfaceTempK} K)`);
  assert.ok(Math.abs(sumSky.climate.snowlineM - winSky.climate.snowlineM) > 15,
    `Snowline altitude must shift dynamically with seasonal temperature (${sumSky.climate.snowlineM} vs ${winSky.climate.snowlineM} m)`);
});

test('P3: Orbital Atmospheric CFD streamlines fail closed without live GPU velocity and trace live GPU (uEast, vNorth) fields', () => {
  const earthAtmo = deriveAtmosphereParamsFromBody(REAL_SOLAR_SYSTEM_CATALOG.find((b) => b.id === 'earth'));
  const jupAtmo = deriveAtmosphereParamsFromBody(REAL_SOLAR_SYSTEM_CATALOG.find((b) => b.id === 'jupiter'));
  const moonAtmo = deriveAtmosphereParamsFromBody(REAL_SOLAR_SYSTEM_CATALOG.find((b) => b.id === 'moon'));

  // Strictly fail-closed when no live GPU CFD velocity field is provided (zero fake CPU Math.sin curves!)
  assert.equal(
    buildOrbitalCfdStreamlines({ radius: 2.2, atmoState: earthAtmo, timeSec: 1.5, alphaMul: 1.0 }).length,
    0,
    'Without a live GPU CFD velocity field, buildOrbitalCfdStreamlines must return []'
  );

  // Build structured spherical velocity grids matching planetaryAtmosphereElectricGpu.js layout
  const mkField = (W, H, fn) => {
    const uEast = new Float32Array(W * H);
    const vNorth = new Float32Array(W * H);
    for (let y = 0; y < H; y += 1) {
      const lat = (0.5 - (y + 0.5) / H) * Math.PI;
      for (let x = 0; x < W; x += 1) {
        const lon = ((x + 0.5) / W - 0.5) * Math.PI * 2;
        const [u, v] = fn(lon, lat);
        uEast[y * W + x] = u;
        vNorth[y * W + x] = v;
      }
    }
    return { width: W, height: H, uEast, vNorth };
  };
  const earthField = mkField(32, 16, (_lon, lat) => [0.55 * Math.sin(2 * lat) * Math.sin(2 * lat) - 0.28 * Math.cos(lat), 0.12 * Math.sin(2 * lat)]);
  const jupField = mkField(32, 16, (_lon, lat) => [0.80 * Math.cos(10 * lat), 0.06 * Math.sin(6 * lat)]);

  const [uSample] = sampleCfdVelocity(earthField, 0.0, 0.0);
  assert.ok(uSample < -0.1, `Equatorial trade wind sample must be retrograde/easterly (got ${uSample})`);

  const linesEarth = buildOrbitalCfdStreamlines({ radius: 2.2, atmoState: earthAtmo, cfdField: earthField, timeSec: 1.5, alphaMul: 1.0 });
  const linesJup = buildOrbitalCfdStreamlines({ radius: 2.2, atmoState: jupAtmo, cfdField: jupField, timeSec: 1.5, alphaMul: 1.0 });
  const linesMoon = buildOrbitalCfdStreamlines({ radius: 2.2, atmoState: moonAtmo, cfdField: earthField, timeSec: 1.5, alphaMul: 1.0 });

  assert.ok(linesEarth.length > 500, `Earth orbital CFD must produce 3D wind/cyclone streamlines from live field (got ${linesEarth.length})`);
  assert.ok(linesJup.length > linesEarth.length, `Fast-rotating gas giant Jupiter must produce denser multi-jet zonal CFD bands (${linesJup.length} vs ${linesEarth.length})`);
  assert.equal(linesMoon.length, 0, 'Airless Moon must produce 0 atmospheric CFD streamlines even if a grid is passed');
});

test('P3: Xenobiology Synthesizer classifies H2O, CH4, NH3, H2SO4 worlds & roundtrips URL cleanly', () => {
  const earth = deriveXenobiologyProfile({ worldName: 'Earth', tempK: 288, pressurePa: 101325, volatileFrac: 0.05 });
  const titan = deriveXenobiologyProfile({ worldName: 'Titan', tempK: 94, pressurePa: 146700, gravityMS2: 1.35, volatileFrac: 0.06 });
  const venus = deriveXenobiologyProfile({ worldName: 'Venus', tempK: 332, pressurePa: 9200000, gravityMS2: 8.87, volatileFrac: 0.02 });
  const europa = deriveXenobiologyProfile({ worldName: 'Europa', tempK: 102, pressurePa: 0, gravityMS2: 1.31, volatileFrac: 0.08, isCryoMoon: true });

  assert.equal(earth.solvent, 'H2O');
  assert.equal(titan.solvent, 'CH4');
  assert.ok(titan.labParams.memTempK >= 80 && titan.labParams.memTempK <= 115,
    `Titan membrane temperature should be cryogenic (got ${titan.labParams.memTempK} K)`);
  assert.equal(venus.solvent, 'H2SO4');
  assert.equal(europa.solvent, 'H2O-subsurface');

  // Red dwarf M-star host produces crimson-redder pigment than G/F-star host via Wien's law
  const rgbM = deriveStellarPigmentRgb(3050, 'H2O');
  const rgbG = deriveStellarPigmentRgb(5778, 'H2O');
  assert.ok(rgbM[0] > rgbM[1] && rgbG[1] > rgbG[0], 'M-dwarf pigment must be crimson-dominant while G-star pigment is green-dominant');

  // URL roundtrip for Titan -> life-lab.html?xeno=1...
  const url = buildLifeLabXenobiologyUrl(titan);
  assert.ok(url.startsWith('./life-lab.html?xeno=1'));
  const qs = url.slice(url.indexOf('?'));
  const parsed = parseXenobiologyFromSearch(qs);
  assert.ok(parsed?.profile);
  assert.equal(parsed.profile.worldName, titan.worldName);
  assert.equal(parsed.profile.solvent, 'CH4');
  assert.ok(Math.abs(parsed.profile.labParams.memTempK - titan.labParams.memTempK) <= 2);
  assert.ok(XENOBIOLOGY_PLANET_PRESETS.length >= 5);
});

test('P3: Procedural causal star systems populate axial obliquity, rotation period & emergent civilization index', () => {
  const starSys = deriveStarSystemFromGalacticLocation({ seed: 20261125, siteIndex: 7, radiusKpc: 8.1 });
  const sys = synthesizeNebularPlanetarySystem(starSys);
  const planets = sys.catalog.filter((b) => !b.isStar);
  assert.ok(planets.length >= 2);
  for (const p of planets) {
    assert.ok(Number.isFinite(p.axialObliquityDeg) && p.axialObliquityDeg >= 0 && p.axialObliquityDeg <= 180);
    assert.ok(Number.isFinite(p.rotationPeriodHr) && p.rotationPeriodHr > 1);
    assert.ok(Number.isFinite(p.civTechK) && p.civTechK >= 0 && p.civTechK <= 3.0);
  }
});

test('P3: GPU Flora template mesh builder produces valid non-zero triangle vertices across conifer/broadleaf/settlement', () => {
  const verts = buildFloraTemplateMeshFloats();
  assert.ok(verts instanceof Float32Array);
  const vertCount = Math.floor(verts.length / 8);
  assert.ok(vertCount >= 60 && vertCount % 3 === 0);
  const kindsSeen = new Set();
  for (let i = 0; i < vertCount; i += 1) {
    kindsSeen.add(Math.round(verts[i * 8 + 7]));
  }
  assert.ok(kindsSeen.has(0) && kindsSeen.has(1) && kindsSeen.has(2), 'Template must include conifer (0), broadleaf/xeno (1), and settlement (2)');
});

test('P4 & P3 Structural Invariants: Reversed-Z, Bit-Exact EM Bypass, 3-vec4 CFD flow & Space UFO isolation', () => {
  const rendererSrc = readFileSync(new URL('../src/demos/ulgUniversesRenderer.js', import.meta.url), 'utf8');
  const demoSrc = readFileSync(new URL('../src/demos/ulgUniversesDemo.js', import.meta.url), 'utf8');
  const atmoSrc = readFileSync(new URL('../src/runtime/astrophysics/planetaryAtmosphereElectricGpu.js', import.meta.url), 'utf8');

  // Reversed-Z Infinite Far Plane contracts
  assert.match(rendererSrc, /depthClearValue:\s*0\.0/);
  assert.match(rendererSrc, /depthCompare:\s*'greater-equal'/);
  assert.match(demoSrc, /m\[10\]\s*=\s*0\.0;[\s\S]*m\[11\]\s*=\s*-1\.0;[\s\S]*m\[14\]\s*=\s*near;/);

  // Bit-exact EM sensor passthrough when inactive (shared canonical EM_SENSOR_WGSL dogfooded by Universes & Workshop)
  assert.match(rendererSrc, /import\s*\{\s*EM_SENSOR_WGSL\s*\}\s*from\s*['"]\.\.\/visualization\/ulgEmSpectrumWgsl\.js['"]/);
  assert.match(EM_SENSOR_WGSL, /if\s*\(\s*cam\.em_sensor\.z\s*<\s*0\.5\s*\)\s*\{\s*return\s+vis_rgb;\s*\}/);

  // Dedicated spaceMeshCamBuf fixing neon-yellow UFO nose + 2-pass Kawase HDR Bloom
  assert.match(rendererSrc, /spaceMeshCamBuf/);
  assert.match(rendererSrc, /BLOOM_WGSL/);

  // Smooth filamentary polar aurora & 3-vec4 CFD flow advection
  assert.match(rendererSrc, /fn eval_filament_aurora/);
  assert.match(atmoSrc, /cfd_flow:\s*vec4<f32>/);
  assert.ok(!atmoSrc.includes('sin(lon * 6.0) * cos(lon * 4.0)'), 'Coarse beaded aurora pattern must stay retired');
});

test('Day/Night Cycle & Dark-Side Landing Fidelity: Earth dark-side, sunset/sunrise handedness, planet-locked moons & star-locked eyeball worlds', () => {
  const earthIdx = REAL_SOLAR_SYSTEM_CATALOG.findIndex((b) => b.id === 'earth');
  const moonIdx = REAL_SOLAR_SYSTEM_CATALOG.findIndex((b) => b.id === 'moon');
  const earthSpec = REAL_SOLAR_SYSTEM_CATALOG[earthIdx];
  const moonSpec = REAL_SOLAR_SYSTEM_CATALOG[moonIdx];
  const engine = makeMockSolarEngine(REAL_SOLAR_SYSTEM_CATALOG, {
    0: [0, 0, 0],
    [earthIdx]: [1.0, 0, 0],
    [moonIdx]: [1.0, 0, 0.00257]
  });
  const earthEnv = deriveSurfaceEnvironmentState(earthSpec);
  const moonEnv = deriveSurfaceEnvironmentState(moonSpec);

  // 1. Landing on Earth's dark side (anti-solar normal [-1, 0, 0] wrt lightDir [1, 0, 0]) -> pitch-black midnight!
  const darkSite = sampleOrbitalBodySurfaceAtNormal([-1, 0, 0], earthSpec, 7.81, [1, 0, 0]);
  assert.equal(darkSite.isNightSide, true);
  const darkSky = buildLiveSurfaceCelestialSky({
    solarEngine: engine,
    catalog: REAL_SOLAR_SYSTEM_CATALOG,
    focusIdx: earthIdx,
    env: earthEnv,
    surfaceSimSec: 0,
    landingSite: darkSite
  });
  assert.ok(darkSky.primarySunElevDeg < -55, `Dark-side Earth landing must start deep below horizon (got ${darkSky.primarySunElevDeg} deg)`);
  assert.equal(darkSky.climate.isNightSide, true, 'Dark-side landing must report isNightSide=true');

  // 2. Exact East/West handedness: east of noon (0, 0, -1) is 18:00 sunset (sun drops below horizon as planet spins);
  //    west of noon (0, 0, +1) is 06:00 sunrise (sun rises above horizon as planet spins)!
  const sunsetSite = sampleOrbitalBodySurfaceAtNormal([0, 0, -1], earthSpec, 7.81, [1, 0, 0]);
  const sunsetT0 = buildLiveSurfaceCelestialSky({ solarEngine: engine, catalog: REAL_SOLAR_SYSTEM_CATALOG, focusIdx: earthIdx, env: earthEnv, surfaceSimSec: 0, landingSite: sunsetSite });
  const sunsetT2 = buildLiveSurfaceCelestialSky({ solarEngine: engine, catalog: REAL_SOLAR_SYSTEM_CATALOG, focusIdx: earthIdx, env: earthEnv, surfaceSimSec: 2 * 3600, landingSite: sunsetSite });
  assert.ok(Math.abs(sunsetT0.climate.localHour - 18.0) < 1.5, `East-of-noon landing must be ~18:00 sunset (got ${sunsetT0.climate.localHour})`);
  assert.ok(sunsetT2.primarySunElevDeg < sunsetT0.primarySunElevDeg - 15, `2h after sunset sun must drop into night (${sunsetT0.primarySunElevDeg} -> ${sunsetT2.primarySunElevDeg})`);

  const sunriseSite = sampleOrbitalBodySurfaceAtNormal([0, 0, 1], earthSpec, 7.81, [1, 0, 0]);
  const sunriseT0 = buildLiveSurfaceCelestialSky({ solarEngine: engine, catalog: REAL_SOLAR_SYSTEM_CATALOG, focusIdx: earthIdx, env: earthEnv, surfaceSimSec: 0, landingSite: sunriseSite });
  const sunriseT2 = buildLiveSurfaceCelestialSky({ solarEngine: engine, catalog: REAL_SOLAR_SYSTEM_CATALOG, focusIdx: earthIdx, env: earthEnv, surfaceSimSec: 2 * 3600, landingSite: sunriseSite });
  assert.ok(Math.abs(sunriseT0.climate.localHour - 6.0) < 1.5, `West-of-noon landing must be ~06:00 sunrise (got ${sunriseT0.climate.localHour})`);
  assert.ok(sunriseT2.primarySunElevDeg > sunriseT0.primarySunElevDeg + 15, `2h after sunrise sun must climb into day (${sunriseT0.primarySunElevDeg} -> ${sunriseT2.primarySunElevDeg})`);

  // 3. Planet-locked Moon (parent > 0, tidallyLocked: true): dark-side landing starts in true night AND still rotates wrt Sun!
  const moonDarkSite = sampleOrbitalBodySurfaceAtNormal([-1, 0, 0], moonSpec, 9.1, [1, 0, 0]);
  const moonT0 = buildLiveSurfaceCelestialSky({ solarEngine: engine, catalog: REAL_SOLAR_SYSTEM_CATALOG, focusIdx: moonIdx, env: moonEnv, surfaceSimSec: 0, landingSite: moonDarkSite });
  const moonHalfMonth = buildLiveSurfaceCelestialSky({ solarEngine: engine, catalog: REAL_SOLAR_SYSTEM_CATALOG, focusIdx: moonIdx, env: moonEnv, surfaceSimSec: (moonSpec.rotationPeriodHr * 0.5) * 3600, landingSite: moonDarkSite });
  assert.ok(moonT0.primarySunElevDeg < -50 && moonT0.climate.isNightSide === true, `Dark-side Moon landing must start in night (got ${moonT0.primarySunElevDeg} deg)`);
  assert.ok(moonHalfMonth.primarySunElevDeg > 50 && moonHalfMonth.climate.isNightSide === false, `Half a lunar day later Moon must rotate into full sunlight (got ${moonHalfMonth.primarySunElevDeg} deg)`);

  // 4. Star-locked eyeball planet (parent === 0, tidallyLocked: true): dark-side landing stays in eternal night as time advances!
  const eyeballCatalog = REAL_SOLAR_SYSTEM_CATALOG.map((b, i) => (i === earthIdx ? { ...b, tidallyLocked: true, parent: 0 } : b));
  const eyeEnv = deriveSurfaceEnvironmentState(eyeballCatalog[earthIdx], { planetaryMode: 'eyeball-locked' });
  const eyeDark0 = buildLiveSurfaceCelestialSky({ solarEngine: engine, catalog: eyeballCatalog, focusIdx: earthIdx, env: eyeEnv, surfaceSimSec: 0, landingSite: darkSite });
  const eyeDark12h = buildLiveSurfaceCelestialSky({ solarEngine: engine, catalog: eyeballCatalog, focusIdx: earthIdx, env: eyeEnv, surfaceSimSec: 12 * 3600, landingSite: darkSite });
  assert.ok(eyeDark0.primarySunElevDeg < -50 && eyeDark12h.primarySunElevDeg < -50,
    `Star-locked eyeball dark side must stay in perpetual night (${eyeDark0.primarySunElevDeg}, ${eyeDark12h.primarySunElevDeg})`);
});

test('Hot Arid Polar Frost Regression & Nyquist Anti-Aliased Surface Snow Specular Glint', () => {
  // 1. Scorching 445 K arid world (e.g. Ceti-320 b, dry color1 + atm > 0.12) at 78 deg polar latitude
  //    must enter the dry-arid branch (isOcean === false) and NEVER condense a polar frost cap!
  const hotAridBody = {
    id: 'ceti-320-b',
    name: 'Ceti-320 b (Arid World)',
    type: 'rocky',
    tempK: 445,
    gravityMS2: 8.18,
    radiusKm: 6100,
    massEarth: 0.92,
    pressureAtm: 0.004,
    atm: 0.25,
    color0: [0.68, 0.44, 0.28],
    color1: [0.50, 0.22, 0.14],
    hasOcean: false
  };
  const polarNormal = [0.2079, 0.9781, 0.0]; // ~78 deg N
  const site = sampleOrbitalBodySurfaceAtNormal(polarNormal, hotAridBody, 3.14, [1, 0, 0]);
  assert.equal(site.isOcean, false, 'Dry arid body must exercise the dry-land branch (not ocean branch)');
  assert.equal(site.isPolarIce, false, '445 K arid world at 78 deg latitude must NOT form polar ice/frost');
  assert.ok(!/Polar Frost Cap/i.test(site.biomeLabel || ''), `445 K arid world must NOT be labeled Polar Frost Cap (got ${site.biomeLabel})`);
  // Same body cooled to 220 K MUST form genuine dry polar frost (mutation proof that dry-polar branch is active!)
  const coldAridSite = sampleOrbitalBodySurfaceAtNormal(polarNormal, { ...hotAridBody, tempK: 220 }, 3.14, [1, 0, 0]);
  assert.equal(coldAridSite.isOcean, false);
  assert.equal(coldAridSite.isPolarIce, true, 'Cold 220 K arid world with atm > 0.12 must condense dry polar frost');
  assert.match(coldAridSite.biomeLabel, /Polar Frost Cap/i);

  // Explicit hasOcean: false must override blue-ish color1 fallback cleanly!
  const explicitNoOcean = sampleOrbitalBodySurfaceAtNormal(polarNormal, { ...hotAridBody, color1: [0.1, 0.25, 0.55], hasOcean: false }, 3.14, [1, 0, 0]);
  assert.equal(explicitNoOcean.isOcean, false, 'Explicit hasOcean: false must stay non-oceanic');
  assert.equal(explicitNoOcean.isPolarIce, false);

  const env = deriveSurfaceEnvironmentState(hotAridBody, { landingSite: site });
  const hotCatalog = [{ id: 'star', massSolar: 0.9, aAu: 0 }, { ...hotAridBody, parent: 0, aAu: 0.45 }];
  const hotEngine = makeMockSolarEngine(hotCatalog, { 0: [0, 0, 0], 1: [0.45, 0, 0] });
  const hotSky = buildLiveSurfaceCelestialSky({ solarEngine: hotEngine, catalog: hotCatalog, focusIdx: 1, env, surfaceSimSec: 0, landingSite: site });
  assert.ok(hotSky.climate.snowlineM > 400, `445 K arid world sky.climate.snowlineM must stay well above 120 m terrain peaks (got ${hotSky.climate.snowlineM})`);
  const surfGpuSrc = readFileSync(new URL('../src/runtime/astrophysics/planetarySurfaceVehiclesGpu.js', import.meta.url), 'utf8');
  assert.match(surfGpuSrc, /hasActualPolarIce/, 'planetarySurfaceVehiclesGpu must gate polar ice elevation on freezing temperature');

  // 1b. null / "" / 0 tempK, temp, or solventMeltTempK must NEVER coerce to 0 K on dry-arid OR ocean worlds!
  const earthSpec = REAL_SOLAR_SYSTEM_CATALOG.find((b) => b.id === 'earth');
  for (const badVal of [null, '', '   ', 0]) {
    const dryBadTempK = sampleOrbitalBodySurfaceAtNormal(polarNormal, { ...hotAridBody, tempK: badVal, temp: 445, solventMeltTempK: badVal }, 3.14, [1, 0, 0]);
    assert.equal(dryBadTempK.isOcean, false);
    assert.equal(dryBadTempK.isPolarIce, false, `Dry arid tempK=${JSON.stringify(badVal)} with temp=445 must NOT coerce to 0 K`);
    const dryBadBoth = sampleOrbitalBodySurfaceAtNormal(polarNormal, { ...hotAridBody, tempK: badVal, temp: badVal, solventMeltTempK: badVal }, 3.14, [1, 0, 0]);
    assert.equal(dryBadBoth.isPolarIce, true, `Dry arid missing temp defaults to 288 K <= 295.15 K (tempK/temp=${JSON.stringify(badVal)})`);
    const oceanBadMelt = sampleOrbitalBodySurfaceAtNormal(polarNormal, { ...earthSpec, solventMeltTempK: badVal }, 3.14, [1, 0, 0]);
    assert.equal(oceanBadMelt.isPolarIce, true, `Earth solventMeltTempK=${JSON.stringify(badVal)} must default to 273.15 K (never 0 K)`);
  }

  // 1c. buildLiveSurfaceCelestialSky must NOT coerce omitted altitudeKm (null) or landingSite.solarLonOffsetRad (null) to 0!
  const jupIdx = REAL_SOLAR_SYSTEM_CATALOG.findIndex((b) => b.id === 'jupiter');
  const jupSpec = REAL_SOLAR_SYSTEM_CATALOG[jupIdx];
  const jupEnv = deriveSurfaceEnvironmentState(jupSpec);
  const jupEngine = makeMockSolarEngine(REAL_SOLAR_SYSTEM_CATALOG, { 0: [0, 0, 0], [jupIdx]: [5.2, 0, 0] });
  const jupOmittedAlt = buildLiveSurfaceCelestialSky({ solarEngine: jupEngine, catalog: REAL_SOLAR_SYSTEM_CATALOG, focusIdx: jupIdx, env: jupEnv, surfaceSimSec: 0 });
  const jup35KmAlt = buildLiveSurfaceCelestialSky({ solarEngine: jupEngine, catalog: REAL_SOLAR_SYSTEM_CATALOG, focusIdx: jupIdx, env: jupEnv, surfaceSimSec: 0, altitudeKm: 35.0 });
  const jup0KmAlt = buildLiveSurfaceCelestialSky({ solarEngine: jupEngine, catalog: REAL_SOLAR_SYSTEM_CATALOG, focusIdx: jupIdx, env: jupEnv, surfaceSimSec: 0, altitudeKm: 0.0 });
  assert.ok(Math.abs(jupOmittedAlt.gasGiantSkyTransmittance - jup35KmAlt.gasGiantSkyTransmittance) < 1e-6,
    `Omitted gas-giant altitudeKm must use 35 km default (${jupOmittedAlt.gasGiantSkyTransmittance} vs ${jup35KmAlt.gasGiantSkyTransmittance})`);
  assert.ok(jupOmittedAlt.gasGiantSkyTransmittance > jup0KmAlt.gasGiantSkyTransmittance * 1.5,
    `Omitted gas-giant altitudeKm must NOT coerce null to 0 km (${jupOmittedAlt.gasGiantSkyTransmittance} vs ${jup0KmAlt.gasGiantSkyTransmittance})`);

  const earthIdx = REAL_SOLAR_SYSTEM_CATALOG.findIndex((b) => b.id === 'earth');
  const earthEnv = deriveSurfaceEnvironmentState(earthSpec);
  const earthEngine = makeMockSolarEngine(REAL_SOLAR_SYSTEM_CATALOG, { 0: [0, 0, 0], [earthIdx]: [1.0, 0, 0] });
  const noLightSite = sampleOrbitalBodySurfaceAtNormal([1, 0, 0], earthSpec, 0, null);
  assert.equal(noLightSite.solarLonOffsetRad, null);
  const skyNullOffset = buildLiveSurfaceCelestialSky({ solarEngine: earthEngine, catalog: REAL_SOLAR_SYSTEM_CATALOG, focusIdx: earthIdx, env: earthEnv, surfaceSimSec: 0, landingSite: noLightSite });
  const skyZeroOffset = buildLiveSurfaceCelestialSky({ solarEngine: earthEngine, catalog: REAL_SOLAR_SYSTEM_CATALOG, focusIdx: earthIdx, env: earthEnv, surfaceSimSec: 0, landingSite: { ...noLightSite, solarLonOffsetRad: 0 } });
  assert.ok(Math.abs(skyNullOffset.climate.localHour - skyZeroOffset.climate.localHour) > 1.0,
    `landingSite.solarLonOffsetRad === null must use defaultSolarOffset (-0.52), not coerce to 0 (${skyNullOffset.climate.localHour} vs ${skyZeroOffset.climate.localHour})`);

  // 2. Cold Mars polar latitude (~210 K) CAN still condense polar frost genuinely from temperature!
  const marsSpec = REAL_SOLAR_SYSTEM_CATALOG.find((b) => b.id === 'mars');
  assert.ok(marsSpec);
  const marsPole = sampleOrbitalBodySurfaceAtNormal(polarNormal, marsSpec, 3.14, [1, 0, 0]);
  assert.equal(marsPole.isPolarIce, true, 'Cold Mars (~210 K) polar latitude should preserve genuine polar frost cap');

  // 3. SURFACE_MESH_WGSL must bandlimit rock grain & snow_sparkle via fwidth + sunlit specular alignment (zero dark-hill TV static!)
  const rendSrc = readFileSync(new URL('../src/demos/ulgUniversesRenderer.js', import.meta.url), 'utf8');
  assert.match(rendSrc, /let\s+footprint_m\s*=\s*length\(fwidth\(in\.world_pos\.xz\)\)/, 'SURFACE_MESH_WGSL must compute screen-space Nyquist footprint_m');
  assert.match(rendSrc, /let\s+sparkle_aa\s*=.*footprint_m.*smoothstep\(4\.0,\s*22\.0,\s*dist\)/, 'snow_sparkle must be Nyquist & near-field bandlimited');
  assert.match(rendSrc, /let\s+spec_glint\s*=\s*ndl\s*\*\s*pow\(/, 'snow_sparkle must be gated by sunlit specular reflection (0 in shadows)');
});
