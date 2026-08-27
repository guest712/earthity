const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const ts = require('typescript');

const previousTsLoader = Module._extensions['.ts'];

Module._extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      esModuleInterop: true,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
    fileName: filename,
  });
  module._compile(outputText, filename);
};

try {
  const { runStage0Invariants } = require('./stage0-invariants.js');
  runStage0Invariants();

  const {
    activeCompostJobForBin,
    collectReadyCompostJobs,
  } = require('../features/garden/compost.logic.ts');
  const {
    fertilizePlant,
    plantAtContainer,
    removePlant,
    waterPlant,
  } = require('../features/garden/garden.logic.ts');
  const {
    activeExtractionJobForTable,
    collectReadyExtractionJobs,
  } = require('../features/perfume/perfume.logic.ts');
  const {
  mapLayerVisibilityForLatitudeDelta,
  mapLayerVisibilityForZoom,
} = require('../lib/map/mapCameraConstants.ts');
  const {
    planetaryHorizonGeometry,
  } = require('../lib/map/mapHorizonGeometry.ts');
  const {
    MAP_TILT_LOOK_AHEAD_M,
    MAP_TILT_PITCH_DEG,
  } = require('../lib/map/mapTiltConstants.ts');
  const {
    mapLibreWaterAppearance,
    waterLightVectorForAzimuth,
  } = require('../lib/map/mapLibreEarthityStyle.ts');
  const {
    applySolarPreview,
    moonPhaseForDate,
    resolveSolarCycle,
  } = require('../lib/world/solarCycle.ts');
  const {
    calculateHorizontalStarField,
    calculateMoonHorizontalPosition,
    calculateMoonSurfaceLight,
    equatorialToHorizontal,
    greenwichSiderealAngleDeg,
    moonHorizontalPositionForCycle,
    projectHorizontalCoordinate,
    projectVisibleStars,
  } = require('../lib/world/celestialSky.ts');
  const {
    BRIGHT_STAR_CATALOG,
  } = require('../lib/world/brightStarCatalog.generated.ts');
  const {
    defaultHomeRoomSave,
    floorItemAtScreenPoint,
    gridToScreen,
    moveRoomItem,
    normalizeHomeRoomSave,
    placeRoomItem,
    previewRoomPlacement,
    removeRoomItem,
    roomCanvasCameraZoom,
    rotateRoomItem,
    screenToGrid,
    surfaceItemOnSupport,
  } = require('../features/homeRoom/homeRoom.logic.ts');
  const {
    ROOM_ITEM_DEFS,
    canCraftItemAtWorkbench,
  } = require('../features/homeRoom/homeRoomItems.ts');
  const {
    resolveTutorialAnchor,
  } = require('../features/tutorial/tutorialSpawns.ts');
  const {
    FREEDOM_FEATURE_UNLOCKS,
    getFeatureUnlocksForTutorialStep,
    migrateLegacyTutorialStep,
  } = require('../features/tutorial/tutorial.progression.ts');
  const {
    generateDailyQuests,
  } = require('../lib/shared/daily-engine.ts');
  const {
    applyAchievementAwards,
  } = require('../features/achievements/achievements.logic.ts');
  const {
    computeCleanupCleaningRewards,
    VERIFIED_CLEANUP_SALVAGE,
  } = require('../features/cleanupSpots/cleanupReward.ts');
  const {
    TRASH_PICKUP_AMOUNT,
    BIO_PICKUP_AMOUNT,
    RESOURCE_SPOT_RESPAWN_MS,
  } = require('../features/resources/resource.constants.ts');
  const {
    DAILY_QUEST_TEMPLATES,
  } = require('../features/dailyQuests/dailyQuest.constants.ts');
  const {
    ENERGY_REGEN_INTERVAL_MS,
    HOME_ENERGY_MAX,
    activateHomeRest,
    defaultEnergySave,
    grantEnergy,
    settleEnergy,
    spendEnergy,
  } = require('../features/energy/energy.logic.ts');
  const {
    acknowledgeFirstAnomalyOmen,
    completeFirstAnomalyCleanse,
    defaultFirstAnomalyStorySave,
    manifestFirstAnomaly,
    recordFirstAnomalyDigitalTrace,
    recordFirstAnomalyVerifiedCleanup,
  } = require('../features/storyQuests/firstAnomaly/firstAnomaly.logic.ts');
  const {
    DEV_SCENARIO_DEFINITIONS,
    observeDevScenarioSave,
  } = require('../lib/dev/devScenarioDefinitions.ts');
  const {
    applyWeatherPreview,
    applyWeatherToSolarCycle,
    coarseWeatherCoordinate,
    parseOpenMeteoWeatherResponse,
  } = require('../lib/world/regionalWeather.ts');

  const now = 10_000;

  // --- DEV Scenario Lab: deterministic checkpoints and assertions ---------

  const scenarioBase = {
    onboarded: false,
    welcomeVideoSeen: false,
    starterAvatarChosen: false,
    tutorialCompleted: false,
    tutorialStep: 'eva_wakeup',
    tutorialVersion: 0,
    tutorialChapter: 'awakening',
    completedTutorialSteps: [],
    claimedTutorialRewards: [],
    claimedAchievementRewards: [],
    unlockedFeatures: [],
    seenContextHints: [],
    firstRealActionState: 'not_started',
    energy: { current: 5, max: 5, updatedAt: now, regenEnabled: false },
    homeJourney: {
      digitalTracesCollected: 0,
      homeOrigin: 'unselected',
      homeUnlockedAt: null,
      firstRestAt: null,
    },
    homeRoom: { shell: 'empty', placed: [] },
    crafted: {},
    storyQuests: {
      firstAnomaly: {
        stage: 'dormant',
        pressure: 0,
        digitalTraces: 0,
        verifiedCleanups: 0,
        spawn: null,
        cleansedCount: 0,
      },
    },
    deeds: 0,
    outdoorDeeds: 0,
    homeDeeds: 0,
    petDeeds: 0,
    testDeeds: 0,
    dobri: 0,
    totalDobri: 0,
    xp: 0,
    unlockedTitles: [],
    resources: {
      water: 0,
      feed: 0,
      glue: 0,
      fertilizer: 0,
      trash: { paper: 0, plastic: 0, glass: 0, bio: 0 },
    },
  };

  assert.equal(DEV_SCENARIO_DEFINITIONS.length, 5);
  for (const definition of DEV_SCENARIO_DEFINITIONS) {
    const prepared = {
      ...scenarioBase,
      ...definition.prepare(scenarioBase, now),
    };
    assert.equal(
      definition.readiness(prepared).every((item) => item.pass),
      true,
      `${definition.id} must prepare a valid checkpoint`
    );
    const baseline = observeDevScenarioSave(prepared);
    let completed;
    switch (definition.id) {
      case 'tutorial_cleanup_reward':
        completed = {
          ...prepared,
          tutorialStep: 'reward_dobri',
          claimedTutorialRewards: [...prepared.claimedTutorialRewards, 'first_trace'],
          dobri: prepared.dobri + 10,
          totalDobri: prepared.totalDobri + 10,
          xp: prepared.xp + 5,
          resources: {
            ...prepared.resources,
            trash: {
              ...prepared.resources.trash,
              paper: prepared.resources.trash.paper + 4,
              plastic: prepared.resources.trash.plastic + 3,
            },
          },
        };
        break;
      case 'energy_final_trace':
        completed = {
          ...prepared,
          energy: { ...prepared.energy, current: 0 },
          homeJourney: {
            ...prepared.homeJourney,
            digitalTracesCollected: 3,
            homeUnlockedAt: now + 1,
          },
          unlockedFeatures: [...prepared.unlockedFeatures, 'home'],
        };
        break;
      case 'home_workbench_placement':
        completed = {
          ...prepared,
          homeRoom: {
            ...prepared.homeRoom,
            placed: [
              {
                id: 'scenario-workbench-1',
                itemId: 'workbench',
                mount: 'floor',
                gridX: 2,
                gridY: 2,
                rotation: 0,
              },
            ],
          },
          crafted: { ...prepared.crafted, workbench: 0 },
          unlockedFeatures: [...prepared.unlockedFeatures, 'workbench'],
        };
        break;
      case 'achievement_first_deed':
        completed = {
          ...prepared,
          deeds: 1,
          dobri: prepared.dobri + 10,
          claimedAchievementRewards: ['first_deed'],
        };
        break;
      case 'first_anomaly_omen':
        completed = {
          ...prepared,
          storyQuests: {
            ...prepared.storyQuests,
            firstAnomaly: {
              ...prepared.storyQuests.firstAnomaly,
              stage: 'omen',
              pressure: 6,
              omenSeenAt: now + 1,
            },
          },
        };
        break;
      default:
        throw new Error(`Unhandled DEV scenario ${definition.id}`);
    }
    assert.equal(
      definition.outcome(completed, baseline).every((item) => item.pass),
      true,
      `${definition.id} must recognize its expected result`
    );
  }
  const energyScenario = DEV_SCENARIO_DEFINITIONS.find(
    (definition) => definition.id === 'energy_final_trace'
  );
  const pollutedEnergySave = {
    ...scenarioBase,
    crafted: { workbench: 3 },
    homeRoom: {
      shell: 'ruin',
      placed: [
        {
          id: 'old-workbench',
          itemId: 'workbench',
          mount: 'floor',
          gridX: 0,
          gridY: 0,
          rotation: 0,
        },
      ],
    },
    unlockedFeatures: ['home', 'workbench', 'shop'],
  };
  const cleanEnergyCheckpoint = {
    ...pollutedEnergySave,
    ...energyScenario.prepare(pollutedEnergySave, now),
  };
  assert.equal(cleanEnergyCheckpoint.crafted.workbench, 0);
  assert.equal(
    cleanEnergyCheckpoint.homeRoom.placed.some((item) => item.itemId === 'workbench'),
    false,
    'energy checkpoint must remove old workbench paths that re-unlock Home during normalization'
  );

  // --- Real regional weather normalization + solar composition ------------

  const liveRain = parseOpenMeteoWeatherResponse(
    {
      current: {
        weather_code: 61,
        temperature_2m: 9.5,
        precipitation: 2.4,
        rain: 1.8,
        showers: 0.6,
        snowfall: 0,
        cloud_cover: 91,
        visibility: 4_500,
        wind_speed_10m: 22,
        wind_direction_10m: 275,
      },
    },
    now
  );
  assert.equal(liveRain.condition, 'rain');
  assert.equal(liveRain.cloudCover, 0.91);
  assert.equal(liveRain.rain, 2.4);
  assert.equal(liveRain.source, 'live');
  assert.ok(liveRain.intensity > 0.5);

  const fog = parseOpenMeteoWeatherResponse(
    { current: { weather_code: 45, cloud_cover: 100, visibility: 700 } },
    now
  );
  assert.equal(fog.condition, 'fog');
  assert.ok(fog.fogDensity > 0.8);

  const realDay = resolveSolarCycle(new Date('2026-08-26T12:00:00Z'), 52.52, 13.41);
  const rainyDay = applyWeatherToSolarCycle(realDay, liveRain);
  assert.equal(rainyDay.elevationDeg, realDay.elevationDeg);
  assert.equal(rainyDay.azimuthDeg, realDay.azimuthDeg);
  assert.notDeepEqual(rainyDay.colors.skyTop, realDay.colors.skyTop);
  assert.ok(rainyDay.colors.worldTintAlpha > realDay.colors.worldTintAlpha);

  const stormPreview = applyWeatherPreview(liveRain, 'storm');
  assert.equal(stormPreview.condition, 'storm');
  assert.equal(stormPreview.source, 'preview');
  assert.ok(stormPreview.windSpeedKmh >= 48);
  assert.equal(coarseWeatherCoordinate(52.52083), 52.52);

  assert.equal(TRASH_PICKUP_AMOUNT, 1, 'a digital trace must grant one material');
  assert.equal(BIO_PICKUP_AMOUNT, 1, 'a digital bio trace must grant one material');
  assert.equal(
    RESOURCE_SPOT_RESPAWN_MS,
    10 * 60 * 1000,
    'digital traces must not respawn as a one-minute farm'
  );
  assert.equal(
    DAILY_QUEST_TEMPLATES.find((quest) => quest.kind === 'collect_trash')?.target,
    3,
    'Daily digital collection must count interactions rather than old five-unit pickups'
  );
  const verifiedCleanupReward = computeCleanupCleaningRewards({
    kind: 'trash',
    rewardMultiplier: 1,
  });
  assert.deepEqual(verifiedCleanupReward.materials, VERIFIED_CLEANUP_SALVAGE);
  assert.deepEqual(
    verifiedCleanupReward.materials,
    { paper: 4, plastic: 4, glass: 2 },
    'a verified cleanup must outweigh ten digital traces'
  );
  assert.equal(
    resolveTutorialAnchor(null, true),
    null,
    'tutorial must never invent a Berlin player location'
  );
  assert.deepEqual(
    resolveTutorialAnchor({ latitude: 48.1, longitude: 11.5 }, false),
    { latitude: 48.1, longitude: 11.5 },
    'tutorial must anchor to the real user coordinate'
  );
  assert.equal(migrateLegacyTutorialStep('cleanup_sheet'), 'training_marker');
  assert.deepEqual(
    getFeatureUnlocksForTutorialStep('eva_wakeup'),
    ['map'],
    'the V2 prologue must expose only the map capability'
  );
  const rewardFeatures = getFeatureUnlocksForTutorialStep('reward_dobri');
  assert.ok(rewardFeatures.includes('dobri') && rewardFeatures.includes('xp'));
  assert.equal(
    rewardFeatures.includes('shop'),
    false,
    'the shop must not unlock with the tutorial reward'
  );
  assert.equal(
    FREEDOM_FEATURE_UNLOCKS.includes('home'),
    false,
    'home unlocks only after the post-FTUE digital trace chain'
  );
  assert.ok(
    FREEDOM_FEATURE_UNLOCKS.includes('energy'),
    'energy becomes visible when ordinary map play begins'
  );
  const awakeningEnergy = defaultEnergySave(now);
  const afterFirstTrace = spendEnergy(awakeningEnergy, 1, now + 1);
  const afterSecondTrace = spendEnergy(afterFirstTrace, 1, now + 2);
  const afterThirdTrace = spendEnergy(afterSecondTrace, 1, now + 3);
  assert.equal(afterThirdTrace.current, 0, 'three FTUE traces exhaust the awakening reserve');
  assert.equal(spendEnergy(afterThirdTrace, 1, now + 4), null, 'empty energy blocks only the digital action');
  const rested = activateHomeRest(afterThirdTrace, now + 5);
  assert.equal(rested.current, HOME_ENERGY_MAX, 'claiming a home grants the first full rest');
  assert.equal(rested.regenEnabled, true, 'the home enables offline regeneration');
  const passivelyRecovered = settleEnergy(
    { ...rested, current: 0, updatedAt: now + 5 },
    now + 5 + ENERGY_REGEN_INTERVAL_MS * 2
  );
  assert.equal(passivelyRecovered.current, 2, 'offline time restores whole energy units');
  assert.equal(
    ENERGY_REGEN_INTERVAL_MS,
    60 * 60 * 1000,
    'sleep must restore exactly one energy point per real hour'
  );
  assert.equal(
    grantEnergy(passivelyRecovered, 3, now + 6 + ENERGY_REGEN_INTERVAL_MS * 2).current,
    HOME_ENERGY_MAX,
    'real cleanup energy is capped by the home maximum'
  );
  assert.equal(
    FREEDOM_FEATURE_UNLOCKS.includes('workbench'),
    false,
    'craft navigation unlocks only after manual workbench placement'
  );
  let anomaly = defaultFirstAnomalyStorySave();
  for (let i = 0; i < 5; i += 1) anomaly = recordFirstAnomalyDigitalTrace(anomaly);
  assert.equal(anomaly.stage, 'dormant', 'five digital traces must only build tension');
  anomaly = recordFirstAnomalyDigitalTrace(anomaly);
  assert.equal(anomaly.stage, 'omen', 'the sixth digital trace must reveal the omen');
  for (let i = 0; i < 4; i += 1) anomaly = recordFirstAnomalyDigitalTrace(anomaly);
  assert.equal(
    manifestFirstAnomaly({
      save: anomaly,
      latitude: 52.52,
      longitude: 13.405,
      tutorialCompleted: true,
      workbenchPlaced: true,
    }).stage,
    'omen',
    'the anomaly must not skip Eva omen acknowledgement'
  );
  anomaly = acknowledgeFirstAnomalyOmen(anomaly, now);
  const manifestedAnomaly = manifestFirstAnomaly({
    save: anomaly,
    latitude: 52.52,
    longitude: 13.405,
    tutorialCompleted: true,
    workbenchPlaced: true,
    now,
  });
  assert.equal(manifestedAnomaly.stage, 'manifested');
  assert.ok(manifestedAnomaly.spawn, 'a ready anomaly must receive a persistent map spawn');
  const cleansedAnomaly = completeFirstAnomalyCleanse(manifestedAnomaly, now + 1);
  assert.equal(cleansedAnomaly.stage, 'cleansed');
  assert.equal(cleansedAnomaly.cleansedCount, 1);

  let realCleanupAnomaly = defaultFirstAnomalyStorySave();
  realCleanupAnomaly = recordFirstAnomalyVerifiedCleanup(realCleanupAnomaly);
  realCleanupAnomaly = recordFirstAnomalyVerifiedCleanup(realCleanupAnomaly);
  assert.equal(realCleanupAnomaly.pressure, 10, 'two verified cleanups must fill the first signal');
  assert.equal(realCleanupAnomaly.stage, 'omen');
  assert.equal(realCleanupAnomaly.verifiedCleanups, 2);
  const starterDaily = generateDailyQuests('2026-08-01', [
    'walk_meters',
    'feed_animals',
    'collect_feed',
  ]);
  assert.ok(
    starterDaily.quests.every((quest) => quest.kind !== 'do_crafts' && quest.kind !== 'water_flowers'),
    'Daily must not teach locked crafting or garden mechanics'
  );
  const completedCompostJob = {
    id: 'compost-ready',
    binId: 'bin-1',
    startedAt: 1_000,
    completesAt: 9_000,
  };
  const garden = { plants: [], compostJobs: [completedCompostJob] };

  assert.equal(
    activeCompostJobForBin(garden, 'bin-1', now)?.id,
    completedCompostJob.id,
    'a completed compost job must remain visible until collection'
  );

  const planted = plantAtContainer(garden, 'carrot', 'bed', 'bed-1', now);
  assert.ok(planted, 'a valid seed should be planted');
  assert.deepEqual(
    planted.compostJobs,
    garden.compostJobs,
    'planting must preserve compost jobs'
  );
  assert.deepEqual(
    removePlant(planted, planted.plants[0].id).compostJobs,
    garden.compostJobs,
    'removing a plant must preserve compost jobs'
  );
  assert.deepEqual(
    waterPlant(planted, planted.plants[0].id, now + 24 * 60 * 60 * 1000)?.compostJobs,
    garden.compostJobs,
    'watering must preserve compost jobs'
  );
  assert.deepEqual(
    fertilizePlant(planted, planted.plants[0].id, now)?.compostJobs,
    garden.compostJobs,
    'fertilizing must preserve compost jobs'
  );

  const compostCollection = collectReadyCompostJobs(
    garden,
    {
      water: 0,
      feed: 0,
      glue: 0,
      fertilizer: 0,
      trash: { plastic: 0, glass: 0, paper: 0, bio: 0 },
    },
    now
  );
  assert.equal(compostCollection.collected, 1);
  assert.equal(compostCollection.garden.compostJobs?.length, 0);

  const completedExtractionJob = {
    id: 'oil-ready',
    tableId: 'table-1',
    oilId: 'rose',
    startedAt: 1_000,
    completesAt: 9_000,
  };
  const perfume = { extractionJobs: [completedExtractionJob] };

  assert.equal(
    activeExtractionJobForTable(perfume, 'table-1', now)?.id,
    completedExtractionJob.id,
    'a completed extraction must remain visible until collection'
  );

  const extractionCollection = collectReadyExtractionJobs(perfume, {}, now);
  assert.equal(extractionCollection.collected, 1);
  assert.equal(extractionCollection.essentialOils.rose, 1);
  assert.equal(extractionCollection.home.extractionJobs.length, 0);

  assert.deepEqual(mapLayerVisibilityForLatitudeDelta(0.0032), {
    ambient: true,
    creatures: true,
    resources: true,
  });
  assert.deepEqual(mapLayerVisibilityForLatitudeDelta(0.01), {
    ambient: true,
    creatures: true,
    resources: false,
  });
  assert.deepEqual(mapLayerVisibilityForLatitudeDelta(0.02), {
    ambient: true,
    creatures: false,
    resources: false,
  });
assert.deepEqual(mapLayerVisibilityForLatitudeDelta(0.04), {
    ambient: false,
    creatures: false,
    resources: false,
});
assert.deepEqual(mapLayerVisibilityForZoom(15.55), {
  ambient: true,
  creatures: true,
  resources: true,
});
assert.deepEqual(mapLayerVisibilityForZoom(15), {
  ambient: true,
  creatures: true,
  resources: false,
});
assert.deepEqual(mapLayerVisibilityForZoom(14.2), {
  ambient: true,
  creatures: false,
  resources: false,
});
  const horizon = planetaryHorizonGeometry(400, 800, true);
  assert.equal(horizon.peakY, 160, 'tilted horizon must occupy the upper fifth of the screen');
  assert.equal(horizon.radius, 552, 'planetary limb must visibly curve down at the sides');
  assert.ok(
    horizon.hazeWidth >= 96 && horizon.hazeWidth <= 138,
    'horizon haze must hide the edge without covering the gameplay view'
  );
  assert.ok(MAP_TILT_PITCH_DEG >= 88, 'tilted camera must request a near-horizon pitch');
  assert.ok(MAP_TILT_LOOK_AHEAD_M >= 300, 'tilted camera must frame the player low in view');
  const northWaterLight = waterLightVectorForAzimuth(0, 2);
  assert.ok(
    Math.abs(northWaterLight[0]) < 0.00001 && Math.abs(northWaterLight[1] + 2) < 0.00001,
    'northbound celestial light must remain map-anchored above water'
  );
  const eastWaterLight = waterLightVectorForAzimuth(90, 2);
  assert.ok(
    Math.abs(eastWaterLight[0] - 2) < 0.00001 && Math.abs(eastWaterLight[1]) < 0.00001,
    'eastbound celestial light must remain map-anchored to the right'
  );
  const waterAppearance = mapLibreWaterAppearance(
    resolveSolarCycle(new Date('2026-08-15T12:00:00.000Z'), 52.52, 13.405)
  );
  assert.ok(
    waterAppearance.reflectionOpacity >= 0.08 && waterAppearance.reflectionOpacity <= 0.36,
    'celestial water reflection must remain visible without overpowering the mobile map'
  );
  assert.ok(
    waterAppearance.reflectionTranslate.every(Number.isFinite),
    'water reflection direction must always be finite'
  );
  const rainyWaterAppearance = mapLibreWaterAppearance(
    resolveSolarCycle(new Date('2026-08-15T12:00:00.000Z'), 52.52, 13.405),
    liveRain
  );
  assert.ok(
    rainyWaterAppearance.shimmerAmplitude > waterAppearance.shimmerAmplitude,
    'real rain must increase ambient water ripples'
  );
  assert.ok(
    rainyWaterAppearance.reflectionOpacity < waterAppearance.reflectionOpacity,
    'heavy cloud cover must soften celestial water reflection'
  );
  const realSolarCycle = resolveSolarCycle(
    new Date('2026-08-15T12:00:00.000Z'),
    52.52,
    13.405
  );
  assert.equal(
    applySolarPreview(realSolarCycle, 'real'),
    realSolarCycle,
    'real solar preview must preserve the geographic production cycle'
  );
  const nightPreview = applySolarPreview(realSolarCycle, 'night');
  assert.equal(nightPreview.phase, 'night');
  assert.equal(nightPreview.daylight, 0);
  assert.equal(nightPreview.previewMode, 'night');
  assert.equal(new Date(nightPreview.timestampMs).getHours(), 0);
  const previewMoon = moonHorizontalPositionForCycle(nightPreview);
  assert.deepEqual(previewMoon, {
    azimuthDeg: 0,
    altitudeDeg: 28,
    phase: 0.5,
  });
  assert.equal(
    calculateMoonSurfaceLight(previewMoon, nightPreview.daylight).strength,
    1,
    'NIGHT preview must guarantee visible full-moon surface light'
  );
  assert.ok(
    nightPreview.colors.starAlpha >= 0.7,
    'NIGHT preview must expose the dark-sky star palette'
  );
  const sunsetPreview = applySolarPreview(realSolarCycle, 'sunset');
  assert.equal(sunsetPreview.phase, 'sunset');
  assert.ok(sunsetPreview.daylight > 0 && sunsetPreview.daylight < 0.2);
  assert.equal(applySolarPreview(realSolarCycle, 'dawn').phase, 'dawn');
  assert.ok(
    moonPhaseForDate(new Date(Date.UTC(2000, 0, 6, 18, 14))) < 0.00001,
    'known new moon must resolve to phase zero'
  );
  const nearFullMoon = moonPhaseForDate(
    new Date(Date.UTC(2000, 0, 6, 18, 14) + 14.765294335 * 86400000)
  );
  assert.ok(
    Math.abs(nearFullMoon - 0.5) < 0.00001,
    'half a synodic month must resolve to a full moon'
  );
  assert.equal(BRIGHT_STAR_CATALOG.length, 1200, 'mobile sky must ship the compact bright-star subset');
  const skyTestDate = new Date('2026-08-15T01:40:00.000Z');
  const zenith = equatorialToHorizontal(
    skyTestDate,
    52,
    0,
    greenwichSiderealAngleDeg(skyTestDate) / 15,
    52
  );
  assert.ok(Math.abs(zenith.altitudeDeg - 90) < 0.00001, 'local meridian star must reach zenith');
  assert.deepEqual(
    projectHorizontalCoordinate(25, 0, 25, 400, 160),
    { x: 200, y: 160 },
    'an object on the viewed horizon must project to the center of the limb'
  );
  const berlinStars = calculateHorizontalStarField(skyTestDate, 52.52, 13.405);
  const visibleBerlinStars = projectVisibleStars(berlinStars, 0, 400, 160, 0.72);
  assert.ok(visibleBerlinStars.length > 10, 'a dark real sky must expose visible catalog stars');
  assert.ok(
    visibleBerlinStars.every((star) => star.x >= 0 && star.x <= 400 && star.y >= 0 && star.y <= 160),
    'all projected stars must remain inside the sky strip'
  );
  const moon = calculateMoonHorizontalPosition(skyTestDate, 52.52, 13.405);
  assert.ok(moon.azimuthDeg >= 0 && moon.azimuthDeg < 360);
  assert.ok(moon.altitudeDeg >= -90 && moon.altitudeDeg <= 90);
  assert.ok(moon.phase >= 0 && moon.phase < 1);
  assert.equal(
    calculateMoonSurfaceLight(
      { azimuthDeg: 180, altitudeDeg: 45, phase: 0.5 },
      0
    ).strength,
    1,
    'a high full moon must provide the strongest nighttime surface light'
  );
  assert.equal(
    calculateMoonSurfaceLight(
      { azimuthDeg: 180, altitudeDeg: 45, phase: 0 },
      0
    ).strength,
    0,
    'a new moon must not create a false surface glow'
  );
  assert.equal(
    calculateMoonSurfaceLight(
      { azimuthDeg: 180, altitudeDeg: -8, phase: 0.5 },
      0
    ).strength,
    0,
    'moonlight must disappear while the Moon is below the horizon'
  );

  const emptyRoom = defaultHomeRoomSave();
  assert.deepEqual(
    emptyRoom.placed,
    [],
    'new rooms must not auto-place the workbench'
  );

  const migratedRoom = normalizeHomeRoomSave({
    wallStyle: 'default',
    floorStyle: 'default',
    placed: [
      {
        id: 'starter-workbench',
        itemId: 'workbench',
        mount: 'floor',
        gridX: 1,
        gridY: 1,
      },
    ],
  });
  assert.deepEqual(
    migratedRoom.placed,
    [],
    'the legacy starter workbench must be removed for manual placement'
  );

  const expandedGridCell = { gridX: 5, gridY: 4 };
  const placedAtFarCell = placeRoomItem(
    emptyRoom,
    'flowerpot',
    'floor',
    expandedGridCell.gridX,
    expandedGridCell.gridY
  );
  assert.ok(placedAtFarCell, 'the expanded 6x5 room grid must accept its far cell');
  const farCellScreen = gridToScreen(expandedGridCell.gridX, expandedGridCell.gridY);
  assert.deepEqual(
    screenToGrid(farCellScreen.x, farCellScreen.y),
    expandedGridCell,
    'screen-to-grid mapping must cover the expanded room'
  );
  assert.equal(
    floorItemAtScreenPoint(
      placedAtFarCell,
      farCellScreen.x,
      farCellScreen.y - 24
    )?.itemId,
    'flowerpot',
    'tapping the visible model above its tile must hit the placed item'
  );
  const placedWorkbench = placeRoomItem(emptyRoom, 'workbench', 'floor', 2, 2);
  assert.ok(placedWorkbench, 'a 2x1 workbench must fit at a central anchor');
  const placedWorkbenchId = placedWorkbench.placed[0].id;
  let rotatedRoom = placedWorkbench;
  for (let expected = 1; expected <= 3; expected += 1) {
    rotatedRoom = rotateRoomItem(rotatedRoom, placedWorkbenchId);
    assert.equal(
      rotatedRoom.placed[0].rotation,
      expected,
      `room item must rotate to direction ${expected}`
    );
  }
  rotatedRoom = rotateRoomItem(rotatedRoom, placedWorkbenchId);
  assert.equal(
    rotatedRoom.placed[0].rotation,
    0,
    'four rotations must return an item to its initial direction'
  );

  const cabinetRoom = placeRoomItem(emptyRoom, 'kitchen_cabinet', 'floor', 2, 2);
  assert.ok(cabinetRoom, 'the countertop must fit on a floor cell');
  const cabinetId = cabinetRoom.placed[0].id;
  const vaseOnCounter = placeRoomItem(
    cabinetRoom,
    'papier_vase',
    'surface',
    2,
    2,
    { supportId: cabinetId }
  );
  assert.equal(
    surfaceItemOnSupport(vaseOnCounter, cabinetId)?.itemId,
    'papier_vase',
    'small decor must attach to the countertop support id'
  );
  assert.equal(
    placeRoomItem(vaseOnCounter, 'earth_planter', 'surface', 2, 2, { supportId: cabinetId }),
    null,
    'a countertop must reject a second surface object'
  );
  assert.equal(
    removeRoomItem(vaseOnCounter, cabinetId).placed.length,
    0,
    'removing a countertop must safely return its supported object too'
  );

  // --- Fullscreen home rework: mount contract + stable-id move -------------

  const MOUNT_CONTRACT = [
    ['bed', ['floor'], { width: 2, depth: 1 }],
    ['workbench', ['floor'], { width: 2, depth: 1 }],
    ['perfume_table', ['floor'], { width: 2, depth: 1 }],
    ['kitchen_cabinet', ['floor'], { width: 1, depth: 1 }],
    ['compost_bin', ['floor'], { width: 1, depth: 1 }],
    ['flowerpot', ['floor'], { width: 1, depth: 1 }],
    ['earth_planter', ['floor', 'surface'], { width: 1, depth: 1 }],
    ['yard_gate', ['floor'], { width: 1, depth: 1 }],
    ['papier_vase', ['floor', 'surface'], { width: 1, depth: 1 }],
    ['papier_mask', ['wall'], { width: 1, depth: 1 }],
    ['paper_lantern', ['ceiling'], { width: 1, depth: 1 }],
  ];
  for (const [itemId, mounts, footprint] of MOUNT_CONTRACT) {
    const def = ROOM_ITEM_DEFS[itemId];
    assert.deepEqual(def.mounts, mounts, `${itemId} must keep its declared mounts`);
    assert.deepEqual(
      def.footprint,
      footprint,
      `${itemId} must keep its declared footprint`
    );
  }
  assert.equal(
    ROOM_ITEM_DEFS.kitchen_cabinet.acceptsSurfaceItem,
    true,
    'the kitchen countertop must be the surface that accepts small items'
  );
  assert.notEqual(
    ROOM_ITEM_DEFS.compost_bin.acceptsSurfaceItem,
    true,
    'the composter must never behave as a countertop'
  );
  assert.equal(
    placeRoomItem(cabinetRoom, 'papier_mask', 'floor', 0, 0),
    null,
    'a wall-only item must be rejected by the floor mount'
  );
  assert.equal(
    placeRoomItem(cabinetRoom, 'paper_lantern', 'floor', 0, 0),
    null,
    'a ceiling-only item must be rejected by the floor mount'
  );
  assert.equal(
    placeRoomItem(cabinetRoom, 'bed', 'wall', 0, 0),
    null,
    'the bed must be rejected by the wall mount'
  );

  const compostFloor = placeRoomItem(emptyRoom, 'compost_bin', 'floor', 1, 1);
  assert.equal(
    placeRoomItem(compostFloor, 'papier_vase', 'surface', 1, 1, {
      supportId: compostFloor.placed[0].id,
    }),
    null,
    'a forbidden surface must reject an item even when the models visually overlap'
  );

  // A move keeps the id so garden plants, compost and perfume jobs stay linked.
  const movedRoom = moveRoomItem(placedWorkbench, placedWorkbenchId, 'floor', 0, 4);
  assert.ok(movedRoom, 'a placed workbench must move to a free floor anchor');
  assert.equal(movedRoom.placed.length, 1, 'a move must not duplicate the item');
  assert.equal(
    movedRoom.placed[0].id,
    placedWorkbenchId,
    'moving an item must preserve its stable id'
  );
  assert.deepEqual(
    { gridX: movedRoom.placed[0].gridX, gridY: movedRoom.placed[0].gridY },
    { gridX: 0, gridY: 4 },
    'a move must write the new anchor cell'
  );
  assert.ok(
    moveRoomItem(placedWorkbench, placedWorkbenchId, 'floor', 2, 2),
    'an item must be allowed to move onto the cells it already occupies'
  );
  assert.equal(
    moveRoomItem(placedWorkbench, placedWorkbenchId, 'floor', 5, 0),
    null,
    'a 2x1 item must not move past the right room boundary'
  );
  assert.equal(
    moveRoomItem(placedWorkbench, placedWorkbenchId, 'wall', 1, 0),
    null,
    'a move must respect the item mount contract'
  );

  const movedCounter = moveRoomItem(vaseOnCounter, cabinetId, 'floor', 4, 4);
  assert.ok(movedCounter, 'a loaded countertop must be movable');
  const carriedVase = movedCounter.placed.find((item) => item.mount === 'surface');
  assert.equal(
    carriedVase.supportId,
    cabinetId,
    'the surface item must stay bound to the moved countertop'
  );
  assert.deepEqual(
    { gridX: carriedVase.gridX, gridY: carriedVase.gridY },
    { gridX: 4, gridY: 4 },
    'the surface item must travel with its countertop'
  );

  // The ghost of a moving item must not collide with the item itself.
  assert.equal(
    previewRoomPlacement(placedWorkbench, 'workbench', 2, 2, 0).valid,
    false,
    'a fresh ghost must collide with the item already standing there'
  );
  assert.equal(
    previewRoomPlacement(placedWorkbench, 'workbench', 2, 2, 0, {
      ignoreId: placedWorkbenchId,
    }).valid,
    true,
    'a moving item must not block its own footprint'
  );

  const designedZoom = roomCanvasCameraZoom(1, 300, 230);
  assert.equal(
    roomCanvasCameraZoom(1, 360, 800),
    designedZoom * (360 / 300),
    'portrait fullscreen must keep the width-fit zoom of the designed canvas'
  );
  assert.ok(
    roomCanvasCameraZoom(1, 800, 360) < designedZoom * (800 / 300),
    'a short landscape viewport must zoom out instead of clipping the room'
  );
  assert.equal(
    roomCanvasCameraZoom(2, 300, 230),
    designedZoom * 2,
    'user zoom is a multiplier on the fitted base zoom'
  );

  assert.equal(canCraftItemAtWorkbench('compost_bin'), true);
  assert.equal(canCraftItemAtWorkbench('perfume_table'), true);
  assert.equal(
    canCraftItemAtWorkbench('vetiver_perfume'),
    false,
    'garden perfume recipes must not leak into the workbench'
  );

  const universalProgress = {
    deeds: 0,
    xp: 0,
    outdoorDeeds: 1,
    homeDeeds: 1,
    petDeeds: 0,
    totalDobri: 0,
    testDeeds: 0,
    dobri: 5,
    claimedAchievementRewards: [],
    unlockedTitles: [],
  };
  const firstAchievementAward = applyAchievementAwards(universalProgress);
  assert.deepEqual(
    firstAchievementAward.newlyAwarded.map((achievement) => achievement.id),
    ['universal'],
    'newly reached achievements must be claimed immediately'
  );
  assert.equal(firstAchievementAward.rewardDobri, 300);
  assert.equal(firstAchievementAward.save.dobri, 305);
  assert.equal(firstAchievementAward.save.totalDobri, 300);
  assert.equal(
    firstAchievementAward.save.unlockedTitles[0]?.id,
    'universal',
    'a title achievement must grant its title in the same transaction'
  );

  const repeatedAchievementAward = applyAchievementAwards(firstAchievementAward.save);
  assert.equal(repeatedAchievementAward.changed, false);
  assert.equal(repeatedAchievementAward.rewardDobri, 0);
  assert.equal(
    repeatedAchievementAward.save.dobri,
    305,
    'achievement currency must not be granted twice'
  );

  const repairedLegacyTitle = applyAchievementAwards({
    ...universalProgress,
    claimedAchievementRewards: ['universal'],
  });
  assert.equal(repairedLegacyTitle.rewardDobri, 0);
  assert.equal(
    repairedLegacyTitle.save.unlockedTitles[0]?.id,
    'universal',
    'legacy saves with a claimed reward must still receive a missing title'
  );

  const chainedAchievementAward = applyAchievementAwards({
    ...universalProgress,
    dobri: 2450,
    totalDobri: 2450,
  });
  assert.deepEqual(
    chainedAchievementAward.newlyAwarded.map((achievement) => achievement.id),
    ['universal', 'dobri_2500'],
    'an achievement reward crossing a threshold must unlock the next achievement atomically'
  );
  assert.equal(chainedAchievementAward.rewardDobri, 400);
  assert.deepEqual(
    chainedAchievementAward.save.unlockedTitles.map((title) => title.id),
    ['universal', 'dobri_2500']
  );

  console.log('Stage 0 logic smoke checks passed.');
} finally {
  if (previousTsLoader) {
    Module._extensions['.ts'] = previousTsLoader;
  } else {
    delete Module._extensions['.ts'];
  }
}
