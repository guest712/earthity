import type { SpawnedCreature } from '../../../lib/shared/types';
import { getDistance } from '../../../lib/shared/game-utils';
import type { AnimonStorySave } from '../../../lib/shared/storyQuest.types';
import {
  ANIMON_CREATURE_ID,
  ANIMON_MAX_SPAWN_RADIUS_M,
  ANIMON_MIN_SPAWN_RADIUS_M,
  ANIMON_SPAWN_CHANCE,
  ANIMON_SPAWN_LIFETIME_MS,
  ANIMON_SPAWN_ROLL_COOLDOWN_MS,
  ANIMON_TAP_DISTANCE_M,
} from './animon.constants';

function randomBetween(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

function metersToLatitude(meters: number) {
  return meters / 111320;
}

function metersToLongitude(meters: number, latitude: number) {
  return meters / (111320 * Math.cos((latitude * Math.PI) / 180));
}

export function defaultAnimonStorySave(): AnimonStorySave {
  return {
    stage: 'idle',
    spawn: null,
    tapCount: 0,
  };
}

export function isAnimonStoryActive(save: AnimonStorySave): boolean {
  return save.stage === 'spawned' && save.spawn != null;
}

export function canRollAnimonSpawn(params: {
  save: AnimonStorySave;
  tutorialCompleted: boolean;
  now?: number;
}): boolean {
  const { save, tutorialCompleted, now = Date.now() } = params;
  if (!tutorialCompleted) return false;
  if (save.stage !== 'idle') return false;
  if (
    save.lastSpawnRollAt != null &&
    now - save.lastSpawnRollAt < ANIMON_SPAWN_ROLL_COOLDOWN_MS
  ) {
    return false;
  }
  return true;
}

export function createAnimonSpawn(params: {
  baseLatitude: number;
  baseLongitude: number;
  now?: number;
}): SpawnedCreature {
  const { baseLatitude, baseLongitude, now = Date.now() } = params;
  const radius = randomBetween(ANIMON_MIN_SPAWN_RADIUS_M, ANIMON_MAX_SPAWN_RADIUS_M);
  const angle = Math.random() * Math.PI * 2;
  const dx = Math.cos(angle) * radius;
  const dy = Math.sin(angle) * radius;

  return {
    spawnId: `${ANIMON_CREATURE_ID}_story_${now}`,
    creatureId: ANIMON_CREATURE_ID,
    latitude: baseLatitude + metersToLatitude(dy),
    longitude: baseLongitude + metersToLongitude(dx, baseLatitude),
    spawnedAt: now,
    expiresAt: now + ANIMON_SPAWN_LIFETIME_MS,
  };
}

export function rollAnimonSpawn(params: {
  save: AnimonStorySave;
  baseLatitude: number;
  baseLongitude: number;
  tutorialCompleted: boolean;
  now?: number;
  rng?: number;
  spawnChance?: number;
}): AnimonStorySave {
  const {
    save,
    baseLatitude,
    baseLongitude,
    tutorialCompleted,
    now = Date.now(),
    rng = Math.random(),
  } = params;

  if (!canRollAnimonSpawn({ save, tutorialCompleted, now })) {
    return save;
  }

  const nextRollAt = { ...save, lastSpawnRollAt: now };
  if (rng >= (params.spawnChance ?? ANIMON_SPAWN_CHANCE)) {
    return nextRollAt;
  }

  return {
    ...nextRollAt,
    stage: 'spawned',
    spawn: createAnimonSpawn({ baseLatitude, baseLongitude, now }),
  };
}

export function isWithinAnimonTap(
  save: AnimonStorySave,
  location: { latitude: number; longitude: number },
  bypass = false
): boolean {
  if (bypass) return true;
  if (!save.spawn) return false;
  return (
    getDistance(location.latitude, location.longitude, save.spawn.latitude, save.spawn.longitude) <=
    ANIMON_TAP_DISTANCE_M
  );
}

export function completeAnimonTap(save: AnimonStorySave, now = Date.now()): AnimonStorySave {
  return {
    ...save,
    stage: 'met',
    spawn: null,
    tapCount: save.tapCount + 1,
    firstMetAt: save.firstMetAt ?? now,
  };
}

export function pruneExpiredAnimonSpawn(save: AnimonStorySave, now = Date.now()): AnimonStorySave {
  if (save.stage !== 'spawned' || !save.spawn) return save;
  if (now < save.spawn.expiresAt) return save;
  return { ...save, stage: 'idle', spawn: null };
}

export function devForceAnimonSpawn(params: {
  save: AnimonStorySave;
  baseLatitude: number;
  baseLongitude: number;
  now?: number;
}): AnimonStorySave {
  const { save, baseLatitude, baseLongitude, now = Date.now() } = params;
  const base = save.stage === 'met' || save.stage === 'chapter1_done' ? defaultAnimonStorySave() : save;
  return {
    ...base,
    stage: 'spawned',
    spawn: createAnimonSpawn({ baseLatitude, baseLongitude, now }),
  };
}
