import { useMemo, type Dispatch, type RefObject, type SetStateAction } from 'react';

import type { HomeMapLayerProps } from '../../components/home/HomeMapLayer';
import type { CleanupFootprint } from '../../features/cleanupSpots/cleanupFootprint';
import type { LocaleStrings } from '../i18n/locale-strings';
import type {
  CareDiaryEntry,
  Creature,
  DailyQuestKind,
  DropId,
  LanguageCode,
  SpawnedCreature,
} from '../shared/types';
import type { ActionCooldownKind } from './useActionCooldown';
import type { useCleanupSpotsMap } from './useCleanupSpotsMap';
import { useHomeCreatureCareActions } from './useHomeCreatureCareActions';
import { useHomeMapArObjects } from './useHomeMapArObjects';
import { useHomeMapLayerProps } from './useHomeMapLayerProps';

export function useHomeScreenMapLayer(input: {
  mapBridgeT: LocaleStrings;
  mapBridgeLang: LanguageCode;
  location: { latitude: number; longitude: number } | null;
  mapMode: '2D' | '3D_Tilt';
  heading: number | null;
  playerArEnabled: boolean;
  activeSpawns: SpawnedCreature[];
  selectedSpawn: SpawnedCreature | null;
  selectedCreature: Creature | null;
  careDiary: CareDiaryEntry[];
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
  isActionCoolingDown: (kind: ActionCooldownKind) => boolean;
  incrementDaily: (kind: DailyQuestKind, amount?: number) => void;
  refillWaterInv: HomeMapLayerProps['refillWaterInv'];
  addFeedInv: HomeMapLayerProps['addFeedInv'];
  addTrashInv: HomeMapLayerProps['addTrashInv'];
  consumeDigitalTraceEnergy: HomeMapLayerProps['consumeDigitalTraceEnergy'];
  setSelectedCreature: Dispatch<SetStateAction<Creature | null>>;
  setSelectedSpawn: Dispatch<SetStateAction<SpawnedCreature | null>>;
  setCareDiary: Dispatch<SetStateAction<CareDiaryEntry[]>>;
  cleanupSpotsMap: ReturnType<typeof useCleanupSpotsMap>;
  cleanupFootprints: CleanupFootprint[];
  storyQuestLayer: HomeMapLayerProps['storyQuestLayer'];
  creatureCooldowns: Record<string, number>;
  isFeeding: boolean;
  dobri: number;
  totalDobri: number;
  xp: number;
  consumeWater: (amount?: number) => void;
  consumeFeed: (amount?: number) => void;
  animateReward: () => void;
  playRewardSound: () => void;
  triggerDropToast: (dropId: DropId, lang: string) => void;
  addDrop: (id: DropId, amount: number) => void;
  startFeeding: (onComplete: () => void) => void;
  setDobri: Dispatch<SetStateAction<number>>;
  setTotalDobri: Dispatch<SetStateAction<number>>;
  setXp: Dispatch<SetStateAction<number>>;
  setCreatureCooldowns: Dispatch<SetStateAction<Record<string, number>>>;
  setActiveSpawns: Dispatch<SetStateAction<SpawnedCreature[]>>;
  tutorialCareCompleteRef: RefObject<(() => void) | undefined>;
  tutorialNeedFeedRef: RefObject<(() => boolean) | undefined>;
}) {
  const mapArObjects = useHomeMapArObjects({
    mapMode: input.mapMode,
    location: input.location,
    heading: input.heading,
    playerArEnabled: input.playerArEnabled,
    activeSpawns: input.activeSpawns,
    careDiary: input.careDiary,
  });

  const arCreatureSpawnIds = useMemo(
    () => mapArObjects.filter((o) => o.id !== 'player').map((o) => o.id),
    [mapArObjects]
  );

  const homeMapLayerProps = useHomeMapLayerProps({
    t: input.mapBridgeT,
    location: input.location,
    activeSpawns: input.activeSpawns,
    selectedSpawn: input.selectedSpawn,
    resourceDistanceBypass: input.resourceDistanceBypass,
    creatureCareDistanceBypass: input.creatureCareDistanceBypass,
    resourcesWater: input.resourcesWater,
    feedCount: input.feedCount,
    plastic: input.plastic,
    glass: input.glass,
    paper: input.paper,
    bio: input.bio,
    isResourceSpotActive: input.isResourceSpotActive,
    despawnResourceSpot: input.despawnResourceSpot,
    isActionCoolingDown: input.isActionCoolingDown,
    incrementDaily: input.incrementDaily,
    refillWaterInv: input.refillWaterInv,
    addFeedInv: input.addFeedInv,
    addTrashInv: input.addTrashInv,
    consumeDigitalTraceEnergy: input.consumeDigitalTraceEnergy,
    setSelectedCreature: input.setSelectedCreature,
    setSelectedSpawn: input.setSelectedSpawn,
    setCareDiary: input.setCareDiary,
    cleanupSpots: input.cleanupSpotsMap.cleanupSpots,
    selectedCleanupSpotId: input.cleanupSpotsMap.selectedCleanupSpot?.id ?? null,
    onCleanupSpotPress: input.cleanupSpotsMap.onPressCleanupSpot,
    cleanupPlacementMode: input.cleanupSpotsMap.cleanupPlacementMode,
    cleanupDraftCoordinate: input.cleanupSpotsMap.cleanupDraftCoordinate,
    cleanupDraftKind: input.cleanupSpotsMap.cleanupDraftKind,
    cleanupFootprints: input.cleanupFootprints,
    storyQuestLayer: input.storyQuestLayer,
  });

  const { onPressCreatureAction, onCloseCreaturePopup } = useHomeCreatureCareActions({
    selectedCreature: input.selectedCreature,
    selectedSpawn: input.selectedSpawn,
    location: input.location,
    creatureCareDistanceBypass: input.creatureCareDistanceBypass,
    resourcesWater: input.resourcesWater,
    feedCount: input.feedCount,
    creatureCooldowns: input.creatureCooldowns,
    isFeeding: input.isFeeding,
    isActionCoolingDown: input.isActionCoolingDown,
    dobri: input.dobri,
    totalDobri: input.totalDobri,
    xp: input.xp,
    lang: input.mapBridgeLang,
    t: input.mapBridgeT,
    consumeWater: input.consumeWater,
    consumeFeed: input.consumeFeed,
    incrementDaily: input.incrementDaily,
    animateReward: input.animateReward,
    playRewardSound: input.playRewardSound,
    triggerDropToast: input.triggerDropToast,
    addDrop: input.addDrop,
    startFeeding: input.startFeeding,
    setDobri: input.setDobri,
    setTotalDobri: input.setTotalDobri,
    setXp: input.setXp,
    setCreatureCooldowns: input.setCreatureCooldowns,
    setCareDiary: input.setCareDiary,
    setActiveSpawns: input.setActiveSpawns,
    setSelectedCreature: input.setSelectedCreature,
    setSelectedSpawn: input.setSelectedSpawn,
    onCareComplete: () => input.tutorialCareCompleteRef.current?.(),
    onTutorialNeedFeed: () => input.tutorialNeedFeedRef.current?.() ?? false,
  });

  return {
    homeMapLayerProps,
    mapArObjects,
    arCreatureSpawnIds,
    onPressCreatureAction,
    onCloseCreaturePopup,
  };
}
