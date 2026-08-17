/**
 * Named pure-function invariants for `npm run stage0:check`.
 * No UI, MapLibre, R3F, AsyncStorage, or network.
 */
const assert = require('node:assert/strict');

function check(name, fn) {
  try {
    fn();
  } catch (error) {
    error.message = `${name}\n${error.message}`;
    throw error;
  }
}

function emptyResources() {
  return {
    water: 0,
    feed: 0,
    glue: 0,
    fertilizer: 0,
    trash: { plastic: 0, glass: 0, paper: 0, bio: 0 },
  };
}

function emptyEnergy(now) {
  return {
    current: 5,
    max: 5,
    updatedAt: now,
    regenEnabled: true,
  };
}

function emptyClaimState(now) {
  return {
    dobri: 10,
    totalDobri: 10,
    xp: 4,
    deeds: 2,
    outdoorDeeds: 1,
    resources: emptyResources(),
    claimedCleanupRewards: [],
    cleanupFootprints: [],
    energy: emptyEnergy(now),
  };
}

function runStage0Invariants() {
  const {
    LEGACY_STARTER_WORKBENCH_ID,
    choosePickedRoomItem,
    defaultHomeRoomSave,
    defaultRoomCamera,
    moveRoomItem,
    normalizeHomeRoomSave,
    placeRoomItem,
    previewRoomPlacement,
    removeRoomItem,
    roomCanvasCameraZoom,
    roomItemAtScreenPointOrbit,
    roomItemWorldPosition,
    roomOrbitCamera,
    rotateRoomItem,
    roomItemFootprint,
  } = require('../features/homeRoom/homeRoom.logic.ts');
  const {
    ROOM_ITEM_DEFS,
    canPlaceRoomItem,
  } = require('../features/homeRoom/homeRoomItems.ts');
  const { applyAchievementAwards } = require('../features/achievements/achievements.logic.ts');
  const { addTrash } = require('../features/resources/resource.logic.ts');
  const {
    BIO_PICKUP_AMOUNT,
    MAX_BIO,
    MAX_TRASH_PER_TYPE,
    TRASH_PICKUP_AMOUNT,
  } = require('../features/resources/resource.constants.ts');
  const {
    ENERGY_REGEN_INTERVAL_MS,
    HOME_ENERGY_MAX,
    settleEnergy,
    startBedRest,
  } = require('../features/energy/energy.logic.ts');
  const {
    activeCompostJobForBin,
    collectReadyCompostJobs,
  } = require('../features/garden/compost.logic.ts');
  const { normalizeHomeGardenSave } = require('../features/garden/garden.logic.ts');
  const {
    activeExtractionJobForTable,
    collectReadyExtractionJobs,
    normalizeHomePerfumeSave,
  } = require('../features/perfume/perfume.logic.ts');
  const {
    VERIFIED_CLEANUP_SALVAGE,
    computeCleanupCleaningRewards,
  } = require('../features/cleanupSpots/cleanupReward.ts');
  const { applyClientCleanupReward } = require('../features/cleanupSpots/cleanupClaim.logic.ts');
  const { VERIFIED_CLEANUP_ENERGY_REWARD } = require('../features/energy/energy.logic.ts');

  const now = 1_700_000_000_000;

  check('normalizes a missing home room into an empty usable shell', () => {
    const room = normalizeHomeRoomSave(undefined);
    assert.deepEqual(room, defaultHomeRoomSave());
    assert.deepEqual(room.placed, []);
  });

  check('strips the legacy auto-placed starter workbench from an old save', () => {
    const room = normalizeHomeRoomSave({
      wallStyle: 'sage',
      floorStyle: 'clay',
      placed: [
        {
          id: LEGACY_STARTER_WORKBENCH_ID,
          itemId: 'workbench',
          mount: 'floor',
          gridX: 1,
          gridY: 1,
        },
      ],
    });
    assert.equal(room.wallStyle, 'sage');
    assert.equal(room.floorStyle, 'clay');
    assert.equal(room.shell, 'legacy');
    assert.deepEqual(room.placed, []);
  });

  check('keeps a real placed item id while dropping invalid mounts and garbage rows', () => {
    const room = normalizeHomeRoomSave({
      placed: [
        { id: 'keep-bed', itemId: 'bed', mount: 'floor', gridX: 0, gridY: 0, rotation: 0 },
        { id: 'bad-bed-wall', itemId: 'bed', mount: 'wall', gridX: 1, gridY: 0 },
        { id: 'not-an-item', itemId: 'spaceship', mount: 'floor', gridX: 2, gridY: 2 },
        null,
        { itemId: 'flowerpot', mount: 'floor', gridX: 3, gridY: 3 },
      ],
    });
    assert.deepEqual(
      room.placed.map((item) => item.id),
      ['keep-bed']
    );
  });

  check('drops a surface item whose support is not a countertop even if the old save stored it', () => {
    const room = normalizeHomeRoomSave({
      placed: [
        { id: 'bin-1', itemId: 'compost_bin', mount: 'floor', gridX: 1, gridY: 1, rotation: 0 },
        {
          id: 'vase-1',
          itemId: 'papier_vase',
          mount: 'surface',
          gridX: 1,
          gridY: 1,
          rotation: 0,
          supportId: 'bin-1',
        },
      ],
    });
    assert.equal(room.placed.length, 1);
    assert.equal(room.placed[0].id, 'bin-1');
  });

  check('preserves compost job ids when normalizing an old garden save', () => {
    const garden = normalizeHomeGardenSave({
      plants: [{ id: 'broken' }],
      compostJobs: [
        { id: 'job-keep', binId: 'bin-1', startedAt: 10, completesAt: 20 },
        { id: 'job-bad', binId: 'bin-1' },
      ],
    });
    assert.deepEqual(
      garden.compostJobs.map((job) => job.id),
      ['job-keep']
    );
  });

  check('grants an achievement reward once and never again', () => {
    const progress = {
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
    const first = applyAchievementAwards(progress);
    assert.deepEqual(
      first.newlyAwarded.map((achievement) => achievement.id),
      ['universal']
    );
    assert.equal(first.rewardDobri, 300);
    assert.equal(first.save.dobri, 305);
    const second = applyAchievementAwards(first.save);
    assert.equal(second.changed, false);
    assert.equal(second.rewardDobri, 0);
    assert.equal(second.save.dobri, 305);
  });

  check('repairs a missing title without paying the achievement again', () => {
    const repaired = applyAchievementAwards({
      deeds: 0,
      xp: 0,
      outdoorDeeds: 1,
      homeDeeds: 1,
      petDeeds: 0,
      totalDobri: 0,
      testDeeds: 0,
      dobri: 5,
      claimedAchievementRewards: ['universal'],
      unlockedTitles: [],
    });
    assert.equal(repaired.rewardDobri, 0);
    assert.equal(repaired.save.unlockedTitles[0]?.id, 'universal');
    assert.equal(repaired.save.dobri, 5);
  });

  check('a digital trash pickup grants exactly one material and respects the cap', () => {
    const afterPlastic = addTrash(emptyResources(), 'plastic', TRASH_PICKUP_AMOUNT);
    assert.equal(afterPlastic.trash.plastic, 1);
    assert.equal(afterPlastic.trash.glass, 0);
    const afterBio = addTrash(emptyResources(), 'bio', BIO_PICKUP_AMOUNT);
    assert.equal(afterBio.trash.bio, 1);
    const capped = addTrash(
      {
        ...emptyResources(),
        trash: { plastic: MAX_TRASH_PER_TYPE, glass: 0, paper: 0, bio: 0 },
      },
      'plastic',
      TRASH_PICKUP_AMOUNT
    );
    assert.equal(capped.trash.plastic, MAX_TRASH_PER_TYPE);
    const bioCapped = addTrash(
      {
        ...emptyResources(),
        trash: { plastic: 0, glass: 0, paper: 0, bio: MAX_BIO },
      },
      'bio',
      BIO_PICKUP_AMOUNT
    );
    assert.equal(bioCapped.trash.bio, MAX_BIO);
  });

  check('a verified cleanup salvage outweighs ten digital traces', () => {
    const reward = computeCleanupCleaningRewards({ kind: 'trash', rewardMultiplier: 1 });
    assert.deepEqual(reward.materials, VERIFIED_CLEANUP_SALVAGE);
    const digitalTen =
      TRASH_PICKUP_AMOUNT * 10;
    const verifiedTotal =
      reward.materials.paper + reward.materials.plastic + reward.materials.glass;
    assert.ok(verifiedTotal >= digitalTen);
  });

  check('offline energy regenerates whole hours only, and not without rest enabled', () => {
    const empty = {
      current: 0,
      max: HOME_ENERGY_MAX,
      updatedAt: now,
      regenEnabled: true,
    };
    assert.equal(settleEnergy(empty, now + ENERGY_REGEN_INTERVAL_MS - 1).current, 0);
    assert.equal(settleEnergy(empty, now + ENERGY_REGEN_INTERVAL_MS).current, 1);
    assert.equal(settleEnergy(empty, now + ENERGY_REGEN_INTERVAL_MS * 2).current, 2);
    assert.equal(
      settleEnergy(empty, now + ENERGY_REGEN_INTERVAL_MS * 99).current,
      HOME_ENERGY_MAX
    );
    assert.equal(
      settleEnergy({ ...empty, regenEnabled: false }, now + ENERGY_REGEN_INTERVAL_MS * 8)
        .current,
      0
    );
  });

  check('starting bed rest enables offline regen without instantly filling energy', () => {
    const tired = {
      current: 1,
      max: HOME_ENERGY_MAX,
      updatedAt: now,
      regenEnabled: false,
    };
    const resting = startBedRest(tired, now);
    assert.equal(resting.regenEnabled, true);
    assert.equal(resting.current, 1);
    assert.equal(settleEnergy(resting, now + ENERGY_REGEN_INTERVAL_MS).current, 2);
  });

  check('a completed compost job stays until collection and cannot be collected twice', () => {
    const garden = {
      plants: [],
      compostJobs: [
        { id: 'compost-ready', binId: 'bin-1', startedAt: now - 10, completesAt: now - 1 },
        { id: 'compost-busy', binId: 'bin-2', startedAt: now, completesAt: now + 60_000 },
      ],
    };
    assert.equal(activeCompostJobForBin(garden, 'bin-1', now)?.id, 'compost-ready');
    const first = collectReadyCompostJobs(garden, emptyResources(), now);
    assert.equal(first.collected, 1);
    assert.deepEqual(
      first.garden.compostJobs.map((job) => job.id),
      ['compost-busy']
    );
    const second = collectReadyCompostJobs(first.garden, first.resources, now);
    assert.equal(second.collected, 0);
    assert.equal(second.garden.compostJobs[0].id, 'compost-busy');
  });

  check('a completed perfume job stays until collection and cannot be collected twice', () => {
    const perfume = {
      extractionJobs: [
        {
          id: 'oil-ready',
          tableId: 'table-1',
          oilId: 'rose',
          startedAt: now - 10,
          completesAt: now - 1,
        },
      ],
    };
    assert.equal(normalizeHomePerfumeSave(perfume).extractionJobs[0].id, 'oil-ready');
    assert.equal(activeExtractionJobForTable(perfume, 'table-1', now)?.id, 'oil-ready');
    const first = collectReadyExtractionJobs(perfume, {}, now);
    assert.equal(first.collected, 1);
    assert.equal(first.essentialOils.rose, 1);
    assert.equal(first.home.extractionJobs.length, 0);
    const second = collectReadyExtractionJobs(first.home, first.essentialOils, now);
    assert.equal(second.collected, 0);
    assert.equal(second.essentialOils.rose, 1);
  });

  check('the client path refuses a second grant of the same cleanup reward id', () => {
    const grant = {
      rewardId: 'spot-42',
      dobri: 10,
      xp: 5,
      materials: VERIFIED_CLEANUP_SALVAGE,
    };
    const first = applyClientCleanupReward(emptyClaimState(now), grant);
    assert.equal(first.granted, true);
    assert.deepEqual(first.next.claimedCleanupRewards, ['spot-42']);
    assert.equal(first.next.dobri, 20);
    assert.equal(first.next.deeds, 3);
    assert.equal(first.next.resources.trash.paper, VERIFIED_CLEANUP_SALVAGE.paper);
    const second = applyClientCleanupReward(first.next, grant);
    assert.equal(second.granted, false);
    assert.equal(second.next.dobri, first.next.dobri);
    assert.deepEqual(second.next.claimedCleanupRewards, ['spot-42']);
    const other = applyClientCleanupReward(first.next, { ...grant, rewardId: 'spot-99' });
    assert.equal(other.granted, true);
    assert.deepEqual(other.next.claimedCleanupRewards, ['spot-42', 'spot-99']);
  });

  check('verified cleanup energy is granted only on the first claim of that id', () => {
    const drained = {
      ...emptyClaimState(now),
      energy: {
        current: 0,
        max: HOME_ENERGY_MAX,
        updatedAt: Date.now(),
        regenEnabled: true,
      },
    };
    const grant = {
      rewardId: 'spot-energy',
      dobri: 1,
      xp: 1,
      materials: { paper: 0, plastic: 0, glass: 0 },
    };
    const first = applyClientCleanupReward(drained, grant);
    assert.equal(first.next.energy.current, VERIFIED_CLEANUP_ENERGY_REWARD);
    const second = applyClientCleanupReward(first.next, grant);
    assert.equal(second.next.energy.current, VERIFIED_CLEANUP_ENERGY_REWARD);
  });

  check('placing, rotating and moving a 2x1 item keeps its stable id', () => {
    const empty = defaultHomeRoomSave();
    const placed = placeRoomItem(empty, 'workbench', 'floor', 2, 2);
    const id = placed.placed[0].id;
    assert.ok(id);
    const rotated = rotateRoomItem(placed, id);
    assert.equal(rotated.placed[0].id, id);
    const moved = moveRoomItem(rotated, id, 'floor', 0, 3);
    assert.equal(moved.placed[0].id, id);
    assert.deepEqual(
      { gridX: moved.placed[0].gridX, gridY: moved.placed[0].gridY },
      { gridX: 0, gridY: 3 }
    );
  });

  check('a surface item keeps its id and rides with the moved countertop', () => {
    const cabinet = placeRoomItem(defaultHomeRoomSave(), 'kitchen_cabinet', 'floor', 1, 1);
    const cabinetId = cabinet.placed[0].id;
    const withVase = placeRoomItem(cabinet, 'papier_vase', 'surface', 1, 1, {
      supportId: cabinetId,
    });
    const vaseId = withVase.placed.find((item) => item.mount === 'surface').id;
    const moved = moveRoomItem(withVase, cabinetId, 'floor', 4, 3);
    const vase = moved.placed.find((item) => item.id === vaseId);
    assert.equal(vase.supportId, cabinetId);
    assert.deepEqual({ gridX: vase.gridX, gridY: vase.gridY }, { gridX: 4, gridY: 3 });
    assert.equal(removeRoomItem(moved, cabinetId).placed.length, 0);
    const [, vy] = roomItemWorldPosition(
      withVase,
      withVase.placed.find((item) => item.id === vaseId)
    );
    const [, cabinetY] = roomItemWorldPosition(withVase, withVase.placed[0]);
    assert.equal(vy, cabinetY + ROOM_ITEM_DEFS.kitchen_cabinet.height);
  });

  check('a tap on a vase sitting on a cabinet picks the vase, not the cabinet', () => {
    const cabinet = placeRoomItem(defaultHomeRoomSave(), 'kitchen_cabinet', 'floor', 2, 2);
    const cabinetId = cabinet.placed[0].id;
    const withVase = placeRoomItem(cabinet, 'papier_vase', 'surface', 2, 2, {
      supportId: cabinetId,
    });
    const vase = withVase.placed.find((item) => item.mount === 'surface');
    assert.equal(
      choosePickedRoomItem([
        { item: withVase.placed[0], distance: 2 },
        { item: vase, distance: 3 },
      ]).id,
      vase.id,
      'the closer cabinet AABB must not steal the tap'
    );
    assert.equal(
      choosePickedRoomItem([{ item: withVase.placed[0], distance: 2 }]).id,
      cabinetId,
      'a tap that misses the vase still picks the cabinet'
    );

    const camera = defaultRoomCamera();
    const [x, y, z] = roomItemWorldPosition(withVase, vase);
    const { position, xAxis, yAxis } = roomOrbitCamera(camera);
    const width = 300;
    const height = 230;
    const zoom = roomCanvasCameraZoom(camera.zoom, width, height);
    const halfW = width / (2 * zoom);
    const halfH = height / (2 * zoom);
    const midY = y + ROOM_ITEM_DEFS.papier_vase.height / 2;
    const rx = x - position.x;
    const ry = midY - position.y;
    const rz = z - position.z;
    const ndcX = (rx * xAxis.x + ry * xAxis.y + rz * xAxis.z) / halfW;
    const ndcY = (rx * yAxis.x + ry * yAxis.y + rz * yAxis.z) / halfH;
    const px = ((ndcX + 1) / 2) * width;
    const py = ((1 - ndcY) / 2) * height;
    const picked = roomItemAtScreenPointOrbit(withVase, px, py, camera);
    assert.equal(picked && picked.id, vase.id);
  });

  check('1x1 and 2x1 footprints rotate and stay inside the room', () => {
    assert.deepEqual(roomItemFootprint('flowerpot', 0), { width: 1, depth: 1 });
    assert.deepEqual(roomItemFootprint('flowerpot', 1), { width: 1, depth: 1 });
    assert.deepEqual(roomItemFootprint('bed', 0), { width: 2, depth: 1 });
    assert.deepEqual(roomItemFootprint('bed', 1), { width: 1, depth: 2 });
    const bed = placeRoomItem(defaultHomeRoomSave(), 'bed', 'floor', 4, 0);
    assert.ok(bed, 'a 2x1 bed fits along the back wall');
    assert.equal(
      placeRoomItem(defaultHomeRoomSave(), 'bed', 'floor', 5, 0),
      null,
      'a 2x1 bed cannot start on the last column'
    );
    const id = bed.placed[0].id;
    const rotated = rotateRoomItem(bed, id);
    assert.equal(rotated.placed[0].rotation, 1);
    assert.deepEqual(roomItemFootprint('bed', rotated.placed[0].rotation), {
      width: 1,
      depth: 2,
    });
    const jammed = placeRoomItem(defaultHomeRoomSave(), 'bed', 'floor', 0, 4);
    assert.ok(jammed);
    assert.equal(
      rotateRoomItem(jammed, jammed.placed[0].id).placed[0].rotation,
      0,
      'a 2x1 item does not rotate when the new footprint would leave the grid'
    );
  });

  check('floor, wall, ceiling and surface mounts are validated on place and preview', () => {
    const empty = defaultHomeRoomSave();
    assert.ok(placeRoomItem(empty, 'flowerpot', 'floor', 0, 0));
    assert.equal(placeRoomItem(empty, 'papier_mask', 'floor', 0, 0), null);
    assert.ok(placeRoomItem(empty, 'papier_mask', 'wall', 2, 0));
    assert.equal(placeRoomItem(empty, 'paper_lantern', 'floor', 0, 0), null);
    assert.ok(placeRoomItem(empty, 'paper_lantern', 'ceiling', 1, 1));
    assert.equal(canPlaceRoomItem(empty, 'bed', 1, 'wall').ok, false);
    assert.equal(canPlaceRoomItem(empty, 'bed', 1, 'wall').reason, 'wrong_mount');
    assert.equal(canPlaceRoomItem(empty, 'bed', 1, 'floor').ok, true);
    const wallPreview = previewRoomPlacement(empty, 'papier_mask', 3, 2, 0);
    assert.equal(wallPreview.mount, 'wall');
    assert.equal(wallPreview.gridY, 0);
    const ceilingPreview = previewRoomPlacement(empty, 'paper_lantern', 2, 3, 0);
    assert.equal(ceilingPreview.mount, 'ceiling');
    assert.equal(ceilingPreview.valid, true);
  });

  check('a forbidden surface never accepts an item even when cells visually overlap', () => {
    const bin = placeRoomItem(defaultHomeRoomSave(), 'compost_bin', 'floor', 2, 2);
    const binId = bin.placed[0].id;
    assert.notEqual(ROOM_ITEM_DEFS.compost_bin.acceptsSurfaceItem, true);
    assert.equal(
      placeRoomItem(bin, 'papier_vase', 'surface', 2, 2, { supportId: binId }),
      null
    );
    const cabinet = placeRoomItem(defaultHomeRoomSave(), 'kitchen_cabinet', 'floor', 2, 2);
    const cabinetId = cabinet.placed[0].id;
    const vase = placeRoomItem(cabinet, 'papier_vase', 'surface', 2, 2, {
      supportId: cabinetId,
    });
    assert.ok(vase);
    assert.equal(
      placeRoomItem(vase, 'earth_planter', 'surface', 2, 2, { supportId: cabinetId }),
      null
    );
    const surfacePreview = previewRoomPlacement(bin, 'papier_vase', 2, 2, 0);
    assert.equal(surfacePreview.mount, 'floor');
  });

  check('the first watering is allowed immediately after planting', () => {
    const {
      canWaterPlant,
      defaultHomeGardenSave,
      tryPlantSeed,
    } = require('../features/garden/garden.logic.ts');
    const planted = tryPlantSeed(defaultHomeGardenSave(), 'radish', 'bed', 'bed_0', 1, 1_000);
    assert.equal(planted.ok, true);
    assert.equal(canWaterPlant(planted.garden.plants[0], 1_001), true);
  });

  check('the first seed pack starts Eva garden journey and grants a door plus a bed', () => {
    const { beginGardenJourneyOnFirstSeeds } = require('../features/garden/garden.journey.ts');
    const { defaultHomeGardenSave } = require('../features/garden/garden.logic.ts');
    const empty = {
      gardenSeeds: {},
      homeGarden: defaultHomeGardenSave(),
      crafted: {},
      unlockedFeatures: ['map'],
    };
    const first = beginGardenJourneyOnFirstSeeds(empty);
    assert.equal(first.homeGarden.journey, 'seeds_found');
    assert.equal(first.crafted.yard_gate, 1);
    assert.equal(first.crafted.earth_planter, 1);
    const second = beginGardenJourneyOnFirstSeeds({
      ...empty,
      gardenSeeds: { carrot: 5 },
      homeGarden: first.homeGarden,
      crafted: first.crafted,
      unlockedFeatures: first.unlockedFeatures,
    });
    assert.deepEqual(second, {});
  });

  check('first seeds still start Eva if the garden is empty but journey is leftover done', () => {
    const { beginGardenJourneyOnFirstSeeds } = require('../features/garden/garden.journey.ts');
    const { defaultHomeGardenSave } = require('../features/garden/garden.logic.ts');
    const stale = beginGardenJourneyOnFirstSeeds({
      gardenSeeds: {},
      homeGarden: { ...defaultHomeGardenSave(), journey: 'done' },
      crafted: {},
      unlockedFeatures: ['map'],
    });
    assert.equal(stale.homeGarden.journey, 'seeds_found');
  });

  check('origin choice starts from an empty room, not leftover furniture', () => {
    const { roomSaveForHomeOrigin } = require('../features/homeRoom/homeRoom.logic.ts');
    const abandoned = roomSaveForHomeOrigin('abandoned');
    assert.equal(abandoned.placed.length, 0);
    assert.equal(abandoned.shell, 'ruin');
    const custom = roomSaveForHomeOrigin('custom');
    assert.equal(custom.placed.length, 0);
    assert.equal(custom.shell, 'open');
  });

  check('an external save snapshot replaces a pending room slice, but an unrelated snapshot does not', () => {
    const { shouldApplyExternalSaveSlice } = require('../lib/home/saveSliceSync.ts');
    const same = (a, b) => a === b;
    assert.equal(
      shouldApplyExternalSaveSlice({
        incoming: 'disk',
        pending: 'local',
        confirmed: 'disk',
        same,
      }),
      'ignore'
    );
    assert.equal(
      shouldApplyExternalSaveSlice({
        incoming: 'reset',
        pending: 'local',
        confirmed: 'disk',
        same,
      }),
      'apply'
    );
    assert.equal(
      shouldApplyExternalSaveSlice({
        incoming: 'local',
        pending: 'local',
        confirmed: 'disk',
        same,
      }),
      'ack-pending'
    );
    assert.equal(
      shouldApplyExternalSaveSlice({
        incoming: 'reset',
        pending: null,
        confirmed: 'disk',
        same,
      }),
      'apply'
    );
  });

  check('a garden bed fits on the 8x8 yard and not past the fence', () => {
    const { GARDEN_YARD_GRID } = require('../features/homeRoom/homeRoom.constants.ts');
    const { asYardRoom, defaultHomeGardenSave } = require('../features/garden/garden.logic.ts');
    const yard = asYardRoom(defaultHomeGardenSave().yard);
    assert.ok(placeRoomItem(yard, 'earth_planter', 'floor', 7, 7, { grid: GARDEN_YARD_GRID }));
    assert.equal(
      placeRoomItem(yard, 'earth_planter', 'floor', 8, 0, { grid: GARDEN_YARD_GRID }),
      null
    );
  });
}

module.exports = { runStage0Invariants };
