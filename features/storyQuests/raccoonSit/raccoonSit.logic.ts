import type { SpawnedCreature } from '../../../lib/shared/types';
import type { RaccoonSitStorySave, WhiteFoxStorySave } from '../../../lib/shared/storyQuest.types';
import {
  RACCOON_SIT_CREATURE_ID,
  RACCOON_SIT_MAX_SPAWN_RADIUS_M,
  RACCOON_SIT_MIN_SPAWN_RADIUS_M,
  RACCOON_SIT_SPAWN_CHANCE,
  RACCOON_SIT_SPAWN_LIFETIME_MS,
  RACCOON_SIT_SPAWN_ROLL_COOLDOWN_MS,
} from './raccoonSit.constants';
import { isWhiteFoxStoryActive } from '../whiteFox/whiteFox.logic';

function randomBetween(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

function metersToLatitude(meters: number) {
  return meters / 111320;
}

function metersToLongitude(meters: number, latitude: number) {
  return meters / (111320 * Math.cos((latitude * Math.PI) / 180));
}

export function defaultRaccoonSitStorySave(): RaccoonSitStorySave {
  return {
    stage: 'idle',
    spawn: null,
  };
}

export function isRaccoonSitStoryActive(save: RaccoonSitStorySave): boolean {
  return save.stage === 'spawned';
}

export function canRollRaccoonSitSpawn(params: {
  save: RaccoonSitStorySave;
  tutorialCompleted: boolean;
  /** Block while another story creature is on the map. */
  whiteFoxSave?: WhiteFoxStorySave;
  now?: number;
}): boolean {
  const { save, tutorialCompleted, whiteFoxSave, now = Date.now() } = params;
  if (!tutorialCompleted) return false;
  if (save.stage !== 'idle') return false;
  if (whiteFoxSave && isWhiteFoxStoryActive(whiteFoxSave)) return false;
  if (
    save.lastSpawnRollAt != null &&
    now - save.lastSpawnRollAt < RACCOON_SIT_SPAWN_ROLL_COOLDOWN_MS
  ) {
    return false;
  }
  return true;
}

export function createRaccoonSitSpawn(params: {
  baseLatitude: number;
  baseLongitude: number;
  now?: number;
}): SpawnedCreature {
  const { baseLatitude, baseLongitude, now = Date.now() } = params;
  const radius = randomBetween(RACCOON_SIT_MIN_SPAWN_RADIUS_M, RACCOON_SIT_MAX_SPAWN_RADIUS_M);
  const angle = Math.random() * Math.PI * 2;
  const dx = Math.cos(angle) * radius;
  const dy = Math.sin(angle) * radius;

  return {
    spawnId: `${RACCOON_SIT_CREATURE_ID}_story_${now}`,
    creatureId: RACCOON_SIT_CREATURE_ID,
    latitude: baseLatitude + metersToLatitude(dy),
    longitude: baseLongitude + metersToLongitude(dx, baseLatitude),
    spawnedAt: now,
    expiresAt: now + RACCOON_SIT_SPAWN_LIFETIME_MS,
  };
}

export function rollRaccoonSitSpawn(params: {
  save: RaccoonSitStorySave;
  baseLatitude: number;
  baseLongitude: number;
  tutorialCompleted: boolean;
  whiteFoxSave?: WhiteFoxStorySave;
  now?: number;
  rng?: number;
  spawnChance?: number;
}): RaccoonSitStorySave {
  const {
    save,
    baseLatitude,
    baseLongitude,
    tutorialCompleted,
    whiteFoxSave,
    now = Date.now(),
    rng = Math.random(),
  } = params;

  if (!canRollRaccoonSitSpawn({ save, tutorialCompleted, whiteFoxSave, now })) {
    return save;
  }

  const nextRollAt = { ...save, lastSpawnRollAt: now };
  if (rng >= (params.spawnChance ?? RACCOON_SIT_SPAWN_CHANCE)) {
    return nextRollAt;
  }

  return {
    ...nextRollAt,
    stage: 'spawned',
    spawn: createRaccoonSitSpawn({ baseLatitude, baseLongitude, now }),
  };
}

export function completeRaccoonSitChapter1(save: RaccoonSitStorySave, now = Date.now()): RaccoonSitStorySave {
  return {
    ...save,
    stage: 'chapter1_done',
    spawn: null,
    completedAt: now,
  };
}

export function devForceRaccoonSitSpawn(params: {
  save: RaccoonSitStorySave;
  baseLatitude: number;
  baseLongitude: number;
  now?: number;
}): RaccoonSitStorySave {
  const { save, baseLatitude, baseLongitude, now = Date.now() } = params;
  return {
    ...(save.stage === 'chapter1_done' ? defaultRaccoonSitStorySave() : save),
    stage: 'spawned',
    spawn: createRaccoonSitSpawn({ baseLatitude, baseLongitude, now }),
    firstSeenAt: undefined,
    completedAt: undefined,
  };
}
