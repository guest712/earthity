import type { SpawnedCreature } from '../../../lib/shared/types';
import { getDistance } from '../../../lib/shared/game-utils';
import type { OiledCrowStorySave } from '../../../lib/shared/storyQuest.types';
import {
  OILED_CROW_CREATURE_ID,
  OILED_CROW_INTERACT_DISTANCE_M,
  OILED_CROW_MAX_SPAWN_RADIUS_M,
  OILED_CROW_MIN_SPAWN_RADIUS_M,
  OILED_CROW_SPAWN_CHANCE,
  OILED_CROW_SPAWN_LIFETIME_MS,
  OILED_CROW_SPAWN_ROLL_COOLDOWN_MS,
  OILED_CROW_WATER_REQUIRED,
} from './oiledCrow.constants';

function randomBetween(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

function metersToLatitude(meters: number) {
  return meters / 111320;
}

function metersToLongitude(meters: number, latitude: number) {
  return meters / (111320 * Math.cos((latitude * Math.PI) / 180));
}

export function defaultOiledCrowStorySave(): OiledCrowStorySave {
  return {
    stage: 'idle',
    spawn: null,
    helpCount: 0,
  };
}

export function isOiledCrowStoryActive(save: OiledCrowStorySave): boolean {
  return save.stage === 'spawned' && save.spawn != null;
}

export function shouldShowOiledCrowMapHint(save: OiledCrowStorySave): boolean {
  return save.stage === 'spawned' && save.spawn != null;
}

export function canRollOiledCrowSpawn(params: {
  save: OiledCrowStorySave;
  tutorialCompleted: boolean;
  now?: number;
}): boolean {
  const { save, tutorialCompleted, now = Date.now() } = params;
  if (!tutorialCompleted) return false;
  if (save.stage !== 'idle') return false;
  if (
    save.lastSpawnRollAt != null &&
    now - save.lastSpawnRollAt < OILED_CROW_SPAWN_ROLL_COOLDOWN_MS
  ) {
    return false;
  }
  return true;
}

export function createOiledCrowSpawn(params: {
  baseLatitude: number;
  baseLongitude: number;
  now?: number;
}): SpawnedCreature {
  const { baseLatitude, baseLongitude, now = Date.now() } = params;
  const radius = randomBetween(OILED_CROW_MIN_SPAWN_RADIUS_M, OILED_CROW_MAX_SPAWN_RADIUS_M);
  const angle = Math.random() * Math.PI * 2;
  const dx = Math.cos(angle) * radius;
  const dy = Math.sin(angle) * radius;

  return {
    spawnId: `${OILED_CROW_CREATURE_ID}_story_${now}`,
    creatureId: OILED_CROW_CREATURE_ID,
    latitude: baseLatitude + metersToLatitude(dy),
    longitude: baseLongitude + metersToLongitude(dx, baseLatitude),
    spawnedAt: now,
    expiresAt: now + OILED_CROW_SPAWN_LIFETIME_MS,
  };
}

export function rollOiledCrowSpawn(params: {
  save: OiledCrowStorySave;
  baseLatitude: number;
  baseLongitude: number;
  tutorialCompleted: boolean;
  now?: number;
  rng?: number;
  spawnChance?: number;
}): OiledCrowStorySave {
  const {
    save,
    baseLatitude,
    baseLongitude,
    tutorialCompleted,
    now = Date.now(),
    rng = Math.random(),
  } = params;

  if (!canRollOiledCrowSpawn({ save, tutorialCompleted, now })) {
    return save;
  }

  const nextRollAt = { ...save, lastSpawnRollAt: now };
  if (rng >= (params.spawnChance ?? OILED_CROW_SPAWN_CHANCE)) {
    return nextRollAt;
  }

  return {
    ...nextRollAt,
    stage: 'spawned',
    spawn: createOiledCrowSpawn({ baseLatitude, baseLongitude, now }),
    discoveredAt: now,
  };
}

export function isWithinOiledCrowInteract(
  save: OiledCrowStorySave,
  location: { latitude: number; longitude: number },
  bypass = false
): boolean {
  if (bypass) return true;
  if (!save.spawn) return false;
  return (
    getDistance(location.latitude, location.longitude, save.spawn.latitude, save.spawn.longitude) <=
    OILED_CROW_INTERACT_DISTANCE_M
  );
}

export function canHelpOiledCrow(waterAvailable: number): boolean {
  return waterAvailable >= OILED_CROW_WATER_REQUIRED;
}

export function completeOiledCrowHelp(save: OiledCrowStorySave, now = Date.now()): OiledCrowStorySave {
  return {
    ...save,
    stage: 'idle',
    spawn: null,
    helpCount: save.helpCount + 1,
    completedAt: now,
    discoveredAt: undefined,
  };
}

export function pruneExpiredOiledCrowSpawn(
  save: OiledCrowStorySave,
  now = Date.now()
): OiledCrowStorySave {
  if (save.stage !== 'spawned' || !save.spawn) return save;
  if (now < save.spawn.expiresAt) return save;
  return { ...save, stage: 'idle', spawn: null, discoveredAt: undefined };
}

export function devForceOiledCrowSpawn(params: {
  save: OiledCrowStorySave;
  baseLatitude: number;
  baseLongitude: number;
  now?: number;
}): OiledCrowStorySave {
  const { save, baseLatitude, baseLongitude, now = Date.now() } = params;
  return {
    ...defaultOiledCrowStorySave(),
    stage: 'spawned',
    spawn: createOiledCrowSpawn({ baseLatitude, baseLongitude, now }),
    discoveredAt: now,
    helpCount: save.helpCount,
  };
}

export { OILED_CROW_WATER_REQUIRED };
