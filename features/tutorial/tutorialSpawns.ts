import type { SpawnedCreature } from '../../lib/shared/types';

export const TUTORIAL_TRASH_MARKER_ID = 'tutorial-trash';
export const TUTORIAL_CREATURE_SPAWN_ID = 'tutorial-creature-spawn';
export const TUTORIAL_CREATURE_ID = 'animal1';

/** ~35 m trash marker; ~40 m creature — close enough to see on first zoom. */
const TRASH_DISTANCE_M = 35;
const CREATURE_DISTANCE_M = 40;
const FEED_DISTANCE_M = 32;
const TRASH_BEARING_DEG = 30;
const CREATURE_BEARING_DEG = 150;
const FEED_BEARING_DEG = 285;

/** Single carrot pickup during FTUE find_feed step. */
export const TUTORIAL_FEED_PICKUP_AMOUNT = 1;

export type MapCoordinate = { latitude: number; longitude: number };

export function offsetCoordinate(
  base: MapCoordinate,
  distanceM: number,
  bearingDeg: number
): MapCoordinate {
  const earthRadiusM = 6371000;
  const bearingRad = (bearingDeg * Math.PI) / 180;
  const latRad = (base.latitude * Math.PI) / 180;
  const lngRad = (base.longitude * Math.PI) / 180;
  const angularDist = distanceM / earthRadiusM;

  const lat2 = Math.asin(
    Math.sin(latRad) * Math.cos(angularDist) +
      Math.cos(latRad) * Math.sin(angularDist) * Math.cos(bearingRad)
  );
  const lng2 =
    lngRad +
    Math.atan2(
      Math.sin(bearingRad) * Math.sin(angularDist) * Math.cos(latRad),
      Math.cos(angularDist) - Math.sin(latRad) * Math.sin(lat2)
    );

  return {
    latitude: (lat2 * 180) / Math.PI,
    longitude: (lng2 * 180) / Math.PI,
  };
}

export function resolveTutorialAnchor(
  location: MapCoordinate | null,
  _isLocationFallback: boolean
): MapCoordinate | null {
  return location;
}

export function computeTutorialTrashCoordinate(anchor: MapCoordinate): MapCoordinate {
  return offsetCoordinate(anchor, TRASH_DISTANCE_M, TRASH_BEARING_DEG);
}

export function computeTutorialCreatureCoordinate(anchor: MapCoordinate): MapCoordinate {
  return offsetCoordinate(anchor, CREATURE_DISTANCE_M, CREATURE_BEARING_DEG);
}

export function computeTutorialFeedCoordinate(anchor: MapCoordinate): MapCoordinate {
  return offsetCoordinate(anchor, FEED_DISTANCE_M, FEED_BEARING_DEG);
}

export function buildTutorialCreatureSpawn(coordinate: MapCoordinate, now = Date.now()): SpawnedCreature {
  return {
    spawnId: TUTORIAL_CREATURE_SPAWN_ID,
    creatureId: TUTORIAL_CREATURE_ID,
    latitude: coordinate.latitude,
    longitude: coordinate.longitude,
    spawnedAt: now,
    expiresAt: now + 60 * 60 * 1000,
  };
}
