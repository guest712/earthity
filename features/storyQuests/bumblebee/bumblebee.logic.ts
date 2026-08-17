import type { CareDiaryEntry, SpawnedCreature } from '../../../lib/shared/types';
import { getDistance } from '../../../lib/shared/game-utils';
import type { BumblebeeStorySave } from '../../../lib/shared/storyQuest.types';
import {
  BUMBLEBEE_CREATURE_ID,
  BUMBLEBEE_HOST_FLOWER_IDS,
  BUMBLEBEE_MIN_HOST_CARE_INTERACTIONS,
  BUMBLEBEE_SPAWN_CHANCE,
  BUMBLEBEE_SPAWN_LIFETIME_MS,
  BUMBLEBEE_SPAWN_OFFSET_MAX_M,
  BUMBLEBEE_SPAWN_OFFSET_MIN_M,
  BUMBLEBEE_SPAWN_ROLL_COOLDOWN_MS,
  BUMBLEBEE_TAP_DISTANCE_M,
} from './bumblebee.constants';

function randomBetween(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

function metersToLatitude(meters: number) {
  return meters / 111320;
}

function metersToLongitude(meters: number, latitude: number) {
  return meters / (111320 * Math.cos((latitude * Math.PI) / 180));
}

export function defaultBumblebeeStorySave(): BumblebeeStorySave {
  return {
    stage: 'idle',
    spawn: null,
    tapCount: 0,
  };
}

export function isBumblebeeStoryActive(save: BumblebeeStorySave): boolean {
  return save.stage === 'spawned' && save.spawn != null;
}

function hostFlowerCareInteractions(careDiary: CareDiaryEntry[], flowerId: string): number {
  return careDiary.find((e) => e.creatureId === flowerId)?.interactions ?? 0;
}

export function hasBumblebeeHostCare(careDiary: CareDiaryEntry[]): boolean {
  return BUMBLEBEE_HOST_FLOWER_IDS.some(
    (flowerId) => hostFlowerCareInteractions(careDiary, flowerId) >= BUMBLEBEE_MIN_HOST_CARE_INTERACTIONS
  );
}

export function findBumblebeeHostAnchors(
  activeSpawns: SpawnedCreature[],
  careDiary: CareDiaryEntry[]
): SpawnedCreature[] {
  if (!hasBumblebeeHostCare(careDiary)) return [];

  const hostIdSet = new Set<string>(BUMBLEBEE_HOST_FLOWER_IDS);
  return activeSpawns.filter((spawn) => hostIdSet.has(spawn.creatureId));
}

export function canRollBumblebeeSpawn(params: {
  save: BumblebeeStorySave;
  tutorialCompleted: boolean;
  activeSpawns: SpawnedCreature[];
  careDiary: CareDiaryEntry[];
  now?: number;
}): boolean {
  const { save, tutorialCompleted, activeSpawns, careDiary, now = Date.now() } = params;
  if (!tutorialCompleted) return false;
  if (save.stage !== 'idle') return false;
  if (findBumblebeeHostAnchors(activeSpawns, careDiary).length === 0) return false;
  if (
    save.lastSpawnRollAt != null &&
    now - save.lastSpawnRollAt < BUMBLEBEE_SPAWN_ROLL_COOLDOWN_MS
  ) {
    return false;
  }
  return true;
}

export function createBumblebeeSpawnNearFlower(params: {
  anchor: SpawnedCreature;
  now?: number;
}): SpawnedCreature {
  const { anchor, now = Date.now() } = params;
  const radius = randomBetween(BUMBLEBEE_SPAWN_OFFSET_MIN_M, BUMBLEBEE_SPAWN_OFFSET_MAX_M);
  const angle = Math.random() * Math.PI * 2;
  const dx = Math.cos(angle) * radius;
  const dy = Math.sin(angle) * radius;

  return {
    spawnId: `${BUMBLEBEE_CREATURE_ID}_story_${now}`,
    creatureId: BUMBLEBEE_CREATURE_ID,
    latitude: anchor.latitude + metersToLatitude(dy),
    longitude: anchor.longitude + metersToLongitude(dx, anchor.latitude),
    spawnedAt: now,
    expiresAt: now + BUMBLEBEE_SPAWN_LIFETIME_MS,
  };
}

export function rollBumblebeeSpawn(params: {
  save: BumblebeeStorySave;
  activeSpawns: SpawnedCreature[];
  careDiary: CareDiaryEntry[];
  tutorialCompleted: boolean;
  now?: number;
  rng?: number;
  spawnChance?: number;
}): BumblebeeStorySave {
  const {
    save,
    activeSpawns,
    careDiary,
    tutorialCompleted,
    now = Date.now(),
    rng = Math.random(),
  } = params;

  if (!canRollBumblebeeSpawn({ save, tutorialCompleted, activeSpawns, careDiary, now })) {
    return save;
  }

  const nextRollAt = { ...save, lastSpawnRollAt: now };
  if (rng >= (params.spawnChance ?? BUMBLEBEE_SPAWN_CHANCE)) {
    return nextRollAt;
  }

  const anchors = findBumblebeeHostAnchors(activeSpawns, careDiary);
  const anchor = anchors[Math.floor(Math.random() * anchors.length)];

  return {
    ...nextRollAt,
    stage: 'spawned',
    anchorSpawnId: anchor.spawnId,
    spawn: createBumblebeeSpawnNearFlower({ anchor, now }),
  };
}

export function isWithinBumblebeeTap(
  save: BumblebeeStorySave,
  location: { latitude: number; longitude: number },
  bypass = false
): boolean {
  if (bypass) return true;
  if (!save.spawn) return false;
  return (
    getDistance(location.latitude, location.longitude, save.spawn.latitude, save.spawn.longitude) <=
    BUMBLEBEE_TAP_DISTANCE_M
  );
}

export function completeBumblebeeTap(save: BumblebeeStorySave, now = Date.now()): BumblebeeStorySave {
  return {
    ...save,
    stage: 'met',
    spawn: null,
    tapCount: save.tapCount + 1,
    firstMetAt: save.firstMetAt ?? now,
  };
}

export function pruneExpiredBumblebeeSpawn(save: BumblebeeStorySave, now = Date.now()): BumblebeeStorySave {
  if (save.stage !== 'spawned' || !save.spawn) return save;
  if (now < save.spawn.expiresAt) return save;
  return { ...save, stage: 'idle', spawn: null, anchorSpawnId: undefined };
}

export function devForceBumblebeeSpawn(params: {
  save: BumblebeeStorySave;
  anchor: SpawnedCreature;
  now?: number;
}): BumblebeeStorySave {
  const { save, anchor, now = Date.now() } = params;
  const base = save.stage === 'met' || save.stage === 'chapter1_done' ? defaultBumblebeeStorySave() : save;
  return {
    ...base,
    stage: 'spawned',
    anchorSpawnId: anchor.spawnId,
    spawn: createBumblebeeSpawnNearFlower({ anchor, now }),
  };
}
