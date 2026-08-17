import type { SpawnedCreature } from '../../../lib/shared/types';
import { getDistance } from '../../../lib/shared/game-utils';
import type { StoryPartPickup, WhiteFoxStorySave } from '../../../lib/shared/storyQuest.types';
import { E_PARTS_ITEM_ID } from '../../items/questItems.constants';
import {
  WHITE_FOX_APPROACH_DISTANCE_M,
  WHITE_FOX_CREATURE_ID,
  WHITE_FOX_DELIVER_DISTANCE_M,
  WHITE_FOX_MAX_SPAWN_RADIUS_M,
  WHITE_FOX_MIN_SPAWN_RADIUS_M,
  WHITE_FOX_PART_MAX_RADIUS_M,
  WHITE_FOX_PART_MIN_RADIUS_M,
  WHITE_FOX_PART_PICKUP_DISTANCE_M,
  WHITE_FOX_PARTS_REQUIRED,
  WHITE_FOX_SPAWN_CHANCE,
  WHITE_FOX_SPAWN_LIFETIME_MS,
  WHITE_FOX_SPAWN_ROLL_COOLDOWN_MS,
} from './whiteFox.constants';

function randomBetween(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

function metersToLatitude(meters: number) {
  return meters / 111320;
}

function metersToLongitude(meters: number, latitude: number) {
  return meters / (111320 * Math.cos((latitude * Math.PI) / 180));
}

export function defaultWhiteFoxStorySave(): WhiteFoxStorySave {
  return {
    stage: 'idle',
    spawn: null,
    partsCollected: 0,
    partPickups: [],
  };
}

export function isWhiteFoxStoryActive(save: WhiteFoxStorySave): boolean {
  return save.stage === 'spawned' || save.stage === 'repair_active';
}

export function shouldShowWhiteFoxHint(save: WhiteFoxStorySave): boolean {
  return save.stage === 'spawned' && save.spawn != null;
}

export function canRollWhiteFoxSpawn(params: {
  save: WhiteFoxStorySave;
  tutorialCompleted: boolean;
  now?: number;
}): boolean {
  const { save, tutorialCompleted, now = Date.now() } = params;
  if (!tutorialCompleted) return false;
  if (save.stage !== 'idle') return false;
  if (save.lastSpawnRollAt != null && now - save.lastSpawnRollAt < WHITE_FOX_SPAWN_ROLL_COOLDOWN_MS) {
    return false;
  }
  return true;
}

export function createWhiteFoxSpawn(params: {
  baseLatitude: number;
  baseLongitude: number;
  now?: number;
}): SpawnedCreature {
  const { baseLatitude, baseLongitude, now = Date.now() } = params;
  const radius = randomBetween(WHITE_FOX_MIN_SPAWN_RADIUS_M, WHITE_FOX_MAX_SPAWN_RADIUS_M);
  const angle = Math.random() * Math.PI * 2;
  const dx = Math.cos(angle) * radius;
  const dy = Math.sin(angle) * radius;

  return {
    spawnId: `${WHITE_FOX_CREATURE_ID}_story_${now}`,
    creatureId: WHITE_FOX_CREATURE_ID,
    latitude: baseLatitude + metersToLatitude(dy),
    longitude: baseLongitude + metersToLongitude(dx, baseLatitude),
    spawnedAt: now,
    expiresAt: now + WHITE_FOX_SPAWN_LIFETIME_MS,
  };
}

export function rollWhiteFoxSpawn(params: {
  save: WhiteFoxStorySave;
  baseLatitude: number;
  baseLongitude: number;
  tutorialCompleted: boolean;
  now?: number;
  rng?: number;
  spawnChance?: number;
}): WhiteFoxStorySave {
  const { save, baseLatitude, baseLongitude, tutorialCompleted, now = Date.now(), rng = Math.random() } =
    params;

  if (!canRollWhiteFoxSpawn({ save, tutorialCompleted, now })) {
    return save;
  }

  const nextRollAt = { ...save, lastSpawnRollAt: now };
  if (rng >= (params.spawnChance ?? WHITE_FOX_SPAWN_CHANCE)) {
    return nextRollAt;
  }

  const spawn = createWhiteFoxSpawn({ baseLatitude, baseLongitude, now });
  return {
    ...nextRollAt,
    stage: 'spawned',
    spawn,
    partsCollected: 0,
    partPickups: [],
  };
}

export function generateRepairPartPickups(params: {
  foxLatitude: number;
  foxLongitude: number;
  count?: number;
  now?: number;
}): StoryPartPickup[] {
  const { foxLatitude, foxLongitude, count = WHITE_FOX_PARTS_REQUIRED, now = Date.now() } = params;
  const pickups: StoryPartPickup[] = [];

  for (let i = 0; i < count; i++) {
    const radius = randomBetween(WHITE_FOX_PART_MIN_RADIUS_M, WHITE_FOX_PART_MAX_RADIUS_M);
    const angle = (i / count) * Math.PI * 2 + randomBetween(-0.35, 0.35);
    const dx = Math.cos(angle) * radius;
    const dy = Math.sin(angle) * radius;

    pickups.push({
      partId: `${E_PARTS_ITEM_ID}_${now}_${i}`,
      itemId: E_PARTS_ITEM_ID,
      latitude: foxLatitude + metersToLatitude(dy),
      longitude: foxLongitude + metersToLongitude(dx, foxLatitude),
      collected: false,
    });
  }

  return pickups;
}

export function distanceToWhiteFoxSpawn(
  save: WhiteFoxStorySave,
  location: { latitude: number; longitude: number }
): number | null {
  if (!save.spawn) return null;
  return getDistance(location.latitude, location.longitude, save.spawn.latitude, save.spawn.longitude);
}

export function isWithinWhiteFoxApproach(
  save: WhiteFoxStorySave,
  location: { latitude: number; longitude: number },
  bypass = false
): boolean {
  if (bypass) return true;
  const dist = distanceToWhiteFoxSpawn(save, location);
  return dist != null && dist <= WHITE_FOX_APPROACH_DISTANCE_M;
}

export function isWithinWhiteFoxDeliver(
  save: WhiteFoxStorySave,
  location: { latitude: number; longitude: number },
  bypass = false
): boolean {
  if (bypass) return true;
  const dist = distanceToWhiteFoxSpawn(save, location);
  return dist != null && dist <= WHITE_FOX_DELIVER_DISTANCE_M;
}

export function beginWhiteFoxRepair(save: WhiteFoxStorySave, now = Date.now()): WhiteFoxStorySave {
  if (!save.spawn || save.stage !== 'spawned') return save;
  return {
    ...save,
    stage: 'repair_active',
    discoveredAt: save.discoveredAt ?? now,
    partPickups:
      save.partPickups.length > 0
        ? save.partPickups
        : generateRepairPartPickups({
            foxLatitude: save.spawn.latitude,
            foxLongitude: save.spawn.longitude,
            now,
          }),
  };
}

export function tryCollectWhiteFoxPart(params: {
  save: WhiteFoxStorySave;
  partId: string;
  location: { latitude: number; longitude: number };
  bypass?: boolean;
}): WhiteFoxStorySave {
  const { save, partId, location, bypass = false } = params;
  if (save.stage !== 'repair_active') return save;

  const pickup = save.partPickups.find((p) => p.partId === partId && !p.collected);
  if (!pickup) return save;

  const dist = getDistance(location.latitude, location.longitude, pickup.latitude, pickup.longitude);
  if (!bypass && dist > WHITE_FOX_PART_PICKUP_DISTANCE_M) return save;

  const partPickups = save.partPickups.map((p) =>
    p.partId === partId ? { ...p, collected: true } : p
  );
  const partsCollected = partPickups.filter((p) => p.collected).length;

  return { ...save, partPickups, partsCollected };
}

export function canDeliverWhiteFoxRepair(save: WhiteFoxStorySave): boolean {
  return save.stage === 'repair_active' && save.partsCollected >= WHITE_FOX_PARTS_REQUIRED;
}

export function completeWhiteFoxChapter1(save: WhiteFoxStorySave, now = Date.now()): WhiteFoxStorySave {
  return {
    ...save,
    stage: 'chapter1_done',
    spawn: null,
    partPickups: [],
    completedAt: now,
  };
}

export function devForceWhiteFoxSpawn(params: {
  save: WhiteFoxStorySave;
  baseLatitude: number;
  baseLongitude: number;
  now?: number;
}): WhiteFoxStorySave {
  const { save, baseLatitude, baseLongitude, now = Date.now() } = params;
  const spawn = createWhiteFoxSpawn({ baseLatitude, baseLongitude, now });
  return {
    ...save,
    stage: 'spawned',
    spawn,
    partsCollected: 0,
    partPickups: [],
    discoveredAt: undefined,
    completedAt: undefined,
  };
}
