import { useMemo } from 'react';

import { CREATURES } from '../../features/creatures/creature.constants';
import type { ARObject } from '../../components/map/mapAR.types';
import { MAP_AR_STABILITY_FIX } from '../dev/mapArStabilityFix';
import { MAP_3D_OVERLAY_ENABLED } from '../dev/map3dRuntime';
import { resolveCreatureARAppearance } from '../shared/game-engine';
import type { CareDiaryEntry, SpawnedCreature } from '../shared/types';

const PLAYER_MAP_MODEL = require('../../assets/models/characters/test_humanoid.glb');
const PLAYER_MAP_HEADING_OFFSET_DEG = 180;

/** Auto-fit: largest model dimension on screen, px. Unit-proof (cm vs m GLB exports). */
const MAP_MODEL_FIT_PX = 60;

function stableYawFromSpawnId(spawnId: string): number {
  let hash = 2166136261;
  for (let i = 0; i < spawnId.length; i++) {
    hash ^= spawnId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % 360;
}

type MapMode = '2D' | '3D_Tilt';

type Args = {
  mapMode: MapMode;
  location: { latitude: number; longitude: number } | null;
  heading: number | null;
  playerArEnabled: boolean;
  activeSpawns: SpawnedCreature[];
  careDiary: CareDiaryEntry[];
};

/**
 * Dev-only 3D overlay for `MapARScene` — only in `3D_Tilt` (Pokémon GO style:
 * 2D map uses PNG markers; GLB appears in tilted 3D view, upright via `pose: 'auto'`).
 */
export function useHomeMapArObjects({
  mapMode,
  location,
  heading,
  playerArEnabled,
  activeSpawns,
  careDiary,
}: Args): ARObject[] {
  return useMemo(() => {
    if (!MAP_3D_OVERLAY_ENABLED) return [];
    if (mapMode !== '3D_Tilt') return [];

    // Stability fix: one DEV toggle gates the whole map GLB overlay (player + creatures).
    if (MAP_AR_STABILITY_FIX && !playerArEnabled) return [];

    const objects: ARObject[] = [];

    if (playerArEnabled && location) {
      objects.push({
        id: 'player',
        coordinate: { latitude: location.latitude, longitude: location.longitude },
        modelSource: PLAYER_MAP_MODEL,
        scale: 30,
        fitPx: MAP_MODEL_FIT_PX,
        heading: heading ?? undefined,
        headingOffsetDeg: PLAYER_MAP_HEADING_OFFSET_DEG,
        followCompass: true,
        locomotion: true,
        locomotionClipHints: {
          idle: ['Idle'],
          walk: ['Walk'],
        },
        fallbackProjectionCenter: true,
        pose: 'auto',
      });
    }

    for (const spawn of activeSpawns) {
      const creature = CREATURES.find((c) => c.id === spawn.creatureId);
      if (!creature) continue;

      const interactions =
        careDiary.find((e) => e.creatureId === creature.id)?.interactions ?? 0;
      const appearance = resolveCreatureARAppearance(creature, interactions);
      if (!appearance) continue;

      objects.push({
        id: spawn.spawnId,
        coordinate: { latitude: spawn.latitude, longitude: spawn.longitude },
        modelSource: appearance.modelSource,
        scale: appearance.scale,
        fitPx: MAP_MODEL_FIT_PX,
        followCompass: false,
        modelYawDeg: stableYawFromSpawnId(spawn.spawnId),
        headingOffsetDeg: appearance.headingOffsetDeg,
        pose: creature.arMapPose ?? 'auto',
        flatPoseAdjust: creature.arFlatPoseAdjust,
        uprightPoseAdjust: creature.arUprightPoseAdjust,
        useDreiClone: creature.arUseDreiClone,
        basicMaterialColor: creature.arBasicMaterialColor,
      });
    }

    return objects;
  }, [mapMode, location, heading, playerArEnabled, activeSpawns, careDiary]);
}
