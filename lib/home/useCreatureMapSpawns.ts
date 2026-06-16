import { useCallback, useEffect, useRef, useState } from 'react';

import {
  CREATURE_MAP_TARGET_COUNT,
  CREATURE_SPAWN_MAX_RADIUS_M,
  CREATURE_SPAWN_MIN_GAP_M,
  CREATURE_SPAWN_MIN_RADIUS_M,
  CREATURE_SPAWN_PRUNE_RADIUS_M,
  CREATURE_SPAWN_REFRESH_DISTANCE_M,
} from '../../features/creatures/creatureMapSpawn.constants';
import { CREATURES } from '../../features/creatures/creature.constants';
import {
  generateCreatureSpawnsSpread,
  pruneCreatureSpawns,
  shouldRefreshCreatureSpawns,
} from '../shared/game-engine';
import type { CreatureMapSpawnsSave, SpawnedCreature } from '../shared/types';

export function useCreatureMapSpawns(location: { latitude: number; longitude: number } | null) {
  const [activeSpawns, setActiveSpawns] = useState<SpawnedCreature[]>([]);
  const [lastSpawnCenter, setLastSpawnCenter] = useState<{ latitude: number; longitude: number } | null>(
    null
  );
  const [lastSpawnRefreshAt, setLastSpawnRefreshAt] = useState(0);
  const lastSpawnCenterRef = useRef<{ latitude: number; longitude: number } | null>(null);
  const lastSpawnRefreshAtRef = useRef(0);

  useEffect(() => {
    if (!location) return;

    const now = Date.now();
    let shouldUpdateSpawnMeta = false;

    setActiveSpawns((prev) => {
      const cleaned = pruneCreatureSpawns({
        spawns: prev,
        userLatitude: location.latitude,
        userLongitude: location.longitude,
        now,
        maxDistanceMeters: CREATURE_SPAWN_PRUNE_RADIUS_M,
      });

      const needsRefresh = shouldRefreshCreatureSpawns({
        lastSpawnCenter: lastSpawnCenterRef.current,
        currentLatitude: location.latitude,
        currentLongitude: location.longitude,
        lastRefreshAt: lastSpawnRefreshAtRef.current,
        now,
        refreshDistanceMeters: CREATURE_SPAWN_REFRESH_DISTANCE_M,
      });

      const missingCount = Math.max(0, CREATURE_MAP_TARGET_COUNT - cleaned.length);

      if (!needsRefresh && missingCount === 0) {
        return cleaned;
      }

      const newSpawns =
        missingCount > 0
          ? generateCreatureSpawnsSpread({
              baseLatitude: location.latitude,
              baseLongitude: location.longitude,
              creatureIds: CREATURES.filter((c) => !c.storyOnly).map((c) => c.id),
              existingSpawns: cleaned,
              count: missingCount,
              minRadiusMeters: CREATURE_SPAWN_MIN_RADIUS_M,
              maxRadiusMeters: CREATURE_SPAWN_MAX_RADIUS_M,
              minGapMeters: CREATURE_SPAWN_MIN_GAP_M,
              maxAttemptsPerSpawn: 24,
              now,
            })
          : [];

      if (needsRefresh) {
        shouldUpdateSpawnMeta = true;
      }

      return [...cleaned, ...newSpawns];
    });

    if (shouldUpdateSpawnMeta) {
      const center = {
        latitude: location.latitude,
        longitude: location.longitude,
      };
      lastSpawnCenterRef.current = center;
      lastSpawnRefreshAtRef.current = now;
      setLastSpawnCenter(center);
      setLastSpawnRefreshAt(now);
    }
  }, [location]);

  const hydrateCreatureMapSpawns = useCallback((snapshot: CreatureMapSpawnsSave) => {
    setActiveSpawns(snapshot.activeSpawns);
    lastSpawnCenterRef.current = snapshot.lastSpawnCenter;
    lastSpawnRefreshAtRef.current = snapshot.lastSpawnRefreshAt;
    setLastSpawnCenter(snapshot.lastSpawnCenter);
    setLastSpawnRefreshAt(snapshot.lastSpawnRefreshAt);
  }, []);

  return {
    activeSpawns,
    setActiveSpawns,
    lastSpawnCenter,
    lastSpawnRefreshAt,
    hydrateCreatureMapSpawns,
  };
}
