import { useCallback, useMemo, type Dispatch, type SetStateAction } from 'react';

import type { HomeMapLayerProps } from '../../components/home/HomeMapLayer';
import { registerCreatureSeen } from '../shared/game-engine';
import type { CleanupFootprint } from '../../features/cleanupSpots/cleanupFootprint';
import type { CleanupSpot, CleanupSpotKind, MapLatLng } from '../../features/cleanupSpots/cleanupSpot.types';
import type { CareDiaryEntry, Creature, SpawnedCreature } from '../shared/types';
import type { LocaleStrings } from '../i18n/locale-strings';

type UseHomeMapLayerPropsArgs = {
  t: LocaleStrings;
  location: HomeMapLayerProps['location'];
  activeSpawns: SpawnedCreature[];
  selectedSpawn: SpawnedCreature | null;
  resourceDistanceBypass: boolean;
  creatureCareDistanceBypass: boolean;
  resourcesWater: number;
  feedCount: number;
  plastic: number;
  glass: number;
  paper: number;
  bio: number;
  isResourceSpotActive: HomeMapLayerProps['isResourceSpotActive'];
  despawnResourceSpot: HomeMapLayerProps['despawnResourceSpot'];
  isActionCoolingDown: HomeMapLayerProps['isActionCoolingDown'];
  incrementDaily: HomeMapLayerProps['incrementDaily'];
  refillWaterInv: HomeMapLayerProps['refillWaterInv'];
  addFeedInv: HomeMapLayerProps['addFeedInv'];
  addTrashInv: HomeMapLayerProps['addTrashInv'];
  consumeDigitalTraceEnergy: HomeMapLayerProps['consumeDigitalTraceEnergy'];
  setSelectedCreature: Dispatch<SetStateAction<Creature | null>>;
  setSelectedSpawn: Dispatch<SetStateAction<SpawnedCreature | null>>;
  setCareDiary: Dispatch<SetStateAction<CareDiaryEntry[]>>;
  cleanupSpots: CleanupSpot[];
  selectedCleanupSpotId: string | null;
  onCleanupSpotPress: (spot: CleanupSpot) => void;
  cleanupPlacementMode: boolean;
  cleanupDraftCoordinate: MapLatLng | null;
  cleanupDraftKind: CleanupSpotKind;
  cleanupFootprints?: CleanupFootprint[];
  tutorialMapHandlers?: {
    shouldAllowCreaturePress: (spawnId: string) => boolean;
    shouldBlockNonTutorialMapInteractions: boolean;
    allowFeedSpotsOnly?: boolean;
    showTutorialTrash: boolean;
    tutorialTrashCoordinate: { latitude: number; longitude: number } | null;
    onTutorialTrashPress: () => void;
    showTutorialFeed?: boolean;
    tutorialFeedCoordinate: { latitude: number; longitude: number } | null;
    onTutorialFeedPress?: () => void;
    onCreatureMarkerPress: (spawnId: string) => void;
  } | null;
  storyQuestLayer?: HomeMapLayerProps['storyQuestLayer'];
};

export function useHomeMapLayerProps({
  t,
  location,
  activeSpawns,
  selectedSpawn,
  resourceDistanceBypass,
  creatureCareDistanceBypass,
  resourcesWater,
  feedCount,
  plastic,
  glass,
  paper,
  bio,
  isResourceSpotActive,
  despawnResourceSpot,
  isActionCoolingDown,
  incrementDaily,
  refillWaterInv,
  addFeedInv,
  addTrashInv,
  consumeDigitalTraceEnergy,
  setSelectedCreature,
  setSelectedSpawn,
  setCareDiary,
  cleanupSpots,
  selectedCleanupSpotId,
  onCleanupSpotPress,
  cleanupPlacementMode,
  cleanupDraftCoordinate,
  cleanupDraftKind,
  cleanupFootprints = [],
  tutorialMapHandlers = null,
  storyQuestLayer = null,
}: UseHomeMapLayerPropsArgs): HomeMapLayerProps {
  const onCreatureSpawnPress = useCallback(
    (creature: Creature, spawn: SpawnedCreature) => {
      if (tutorialMapHandlers && !tutorialMapHandlers.shouldAllowCreaturePress(spawn.spawnId)) {
        return;
      }
      tutorialMapHandlers?.onCreatureMarkerPress(spawn.spawnId);
      setSelectedCreature(creature);
      setSelectedSpawn(spawn);
      setCareDiary((prev) =>
        registerCreatureSeen({
          diary: prev,
          creatureId: creature.id,
        })
      );
    },
    [setCareDiary, setSelectedCreature, setSelectedSpawn, tutorialMapHandlers]
  );

  const onCleanupSpotPressWrapped = useCallback(
    (spot: CleanupSpot) => {
      if (tutorialMapHandlers?.shouldBlockNonTutorialMapInteractions) return;
      onCleanupSpotPress(spot);
    },
    [onCleanupSpotPress, tutorialMapHandlers]
  );

  return useMemo(
    () => ({
      t,
      location,
      activeSpawns,
      selectedSpawn,
      resourceDistanceBypass,
      creatureCareDistanceBypass,
      resourcesWater,
      feedCount,
      plastic,
      glass,
      paper,
      bio,
      isResourceSpotActive,
      despawnResourceSpot,
      isActionCoolingDown,
      incrementDaily,
      refillWaterInv,
      addFeedInv,
      addTrashInv,
      consumeDigitalTraceEnergy,
      onCreatureSpawnPress,
      cleanupSpots,
      selectedCleanupSpotId,
      onCleanupSpotPress: onCleanupSpotPressWrapped,
      cleanupPlacementMode,
      cleanupDraftCoordinate,
      cleanupDraftKind,
      cleanupFootprints,
      tutorialMapHandlers,
      storyQuestLayer,
    }),
    [
      t,
      location,
      activeSpawns,
      selectedSpawn,
      resourceDistanceBypass,
      creatureCareDistanceBypass,
      resourcesWater,
      feedCount,
      plastic,
      glass,
      paper,
      bio,
      isResourceSpotActive,
      despawnResourceSpot,
      isActionCoolingDown,
      incrementDaily,
      refillWaterInv,
      addFeedInv,
      addTrashInv,
      consumeDigitalTraceEnergy,
      onCreatureSpawnPress,
      cleanupSpots,
      selectedCleanupSpotId,
      onCleanupSpotPressWrapped,
      cleanupPlacementMode,
      cleanupDraftCoordinate,
      cleanupDraftKind,
      cleanupFootprints,
      tutorialMapHandlers,
      storyQuestLayer,
    ]
  );
}
