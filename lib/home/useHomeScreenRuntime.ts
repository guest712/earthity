import { useCallback, type RefObject, type Dispatch, type SetStateAction } from 'react';

import type { useCreatureSystem } from '../../features/creatures/creature.hook';
import type { useDailyQuests } from '../../features/dailyQuests/dailyQuests.context';
import type { useInventory } from '../../features/inventory/inventory.context';
import type { LocaleStrings } from '../i18n/locale-strings';
import type { ActiveBuffsSave, DropId, EarthitySave, LanguageCode } from '../shared/types';
import { useCleanupSpotsMap } from './useCleanupSpotsMap';
import { useHomeScreenCleanupReward } from './useHomeScreenCleanupReward';
import { useHomeScreenDevActions } from './useHomeScreenDevActions';
import type { HomeScreenDevToolsState } from './useHomeScreenDevToolsState';
import { useHomeScreenMapLayer } from './useHomeScreenMapLayer';
import { useHomeScreenOnboarding } from './useHomeScreenOnboarding';
import { useHomeScreenResourceStrip } from './useHomeScreenResourceStrip';
import { useHomeScreenStoryQuests } from './useHomeScreenStoryQuests';
import { useHomeScreenTutorialSpawn } from './useHomeScreenTutorialSpawn';
import { useHomeScreenTutorialReward } from './useHomeScreenTutorialReward';
import type { useHomeScreenCoreState } from './useHomeScreenCoreState';
import type { useHomeScreenStorySave } from './useHomeScreenStorySave';
import type { HomeScreenMapStack } from './useHomeScreenMapStack';
import type { UserLocationSource } from '../../features/location/useLocationState';
import type { useActionCooldown } from './useActionCooldown';
import { useFirstAnomalyQuest } from './useFirstAnomalyQuest';
import { useHomeGardenState } from '../../features/garden/homeGarden.context';
import { normalizeHomeGardenSave } from '../../features/garden/garden.logic';
import { useHomeRoomState } from '../../features/homeRoom/homeRoom.context';
import { normalizeHomeRoomSave } from '../../features/homeRoom/homeRoom.logic';
import { useHomePerfumeState } from '../../features/perfume/homePerfume.context';
import { normalizeHomePerfumeSave } from '../../features/perfume/perfume.logic';

export function useHomeScreenRuntime(input: {
  core: ReturnType<typeof useHomeScreenCoreState>;
  storySave: ReturnType<typeof useHomeScreenStorySave>;
  mapStack: HomeScreenMapStack;
  location: { latitude: number; longitude: number } | null;
  locationSource: UserLocationSource;
  heading: number | null;
  isLocationFallback: boolean;
  setOnboarded: Dispatch<SetStateAction<boolean>>;
  mapBridgeT: LocaleStrings;
  mapBridgeLang: LanguageCode;
  resources: ReturnType<typeof useInventory>['resources'];
  feedCount: number;
  plastic: number;
  glass: number;
  paper: number;
  bio: number;
  activeBuffs: ActiveBuffsSave;
  consumeWater: ReturnType<typeof useInventory>['consumeWater'];
  consumeFeed: ReturnType<typeof useInventory>['consumeFeed'];
  addFeedInv: ReturnType<typeof useInventory>['addFeed'];
  addWaterInv: ReturnType<typeof useInventory>['addWater'];
  addTrashInv: ReturnType<typeof useInventory>['addTrash'];
  consumeDigitalTraceEnergy: () => boolean;
  refillWaterInv: ReturnType<typeof useInventory>['refillWater'];
  reloadInventory: ReturnType<typeof useInventory>['reload'];
  addDrop: ReturnType<typeof useInventory>['addDrop'];
  incrementDaily: ReturnType<typeof useDailyQuests>['increment'];
  animateReward: () => void;
  playRewardSound: () => void;
  triggerDropToast: (dropId: DropId, lang: string) => void;
  creature: Pick<
    ReturnType<typeof useCreatureSystem>,
    'creatureCooldowns' | 'setCreatureCooldowns' | 'isFeeding' | 'startFeeding'
  >;
  isActionCoolingDown: ReturnType<typeof useActionCooldown>['isActionCoolingDown'];
  tutorialCareCompleteRef: RefObject<(() => void) | undefined>;
  tutorialNeedFeedRef: RefObject<(() => boolean) | undefined>;
  devToolsState: HomeScreenDevToolsState;
  onMeaningfulRealAction: () => void;
  workbenchPlaced: boolean;
}) {
  const { adoptRoom } = useHomeRoomState();
  const { adoptGarden } = useHomeGardenState();
  const { adoptPerfume } = useHomePerfumeState();
  const adoptHomeLayout = useCallback(
    (save: EarthitySave) => {
      adoptRoom(normalizeHomeRoomSave(save.homeRoom));
      adoptGarden(normalizeHomeGardenSave(save.homeGarden));
      adoptPerfume(normalizeHomePerfumeSave(save.homePerfume));
    },
    [adoptGarden, adoptPerfume, adoptRoom]
  );

  const { mapState, devBypassDistance, resourceDistanceBypass, creatureCareDistanceBypass, spawns, resourceRespawn } =
    input.mapStack;

  const firstAnomalyQuest = useFirstAnomalyQuest({
    save: input.storySave.firstAnomalyStory,
    setSave: input.storySave.setFirstAnomalyStory,
    location: input.location,
    tutorialCompleted: input.core.tutorialSaveCompleted,
    workbenchPlaced: input.workbenchPlaced,
    consumeDigitalTraceEnergy: input.consumeDigitalTraceEnergy,
    setDobri: input.core.setDobri,
    setTotalDobri: input.core.setTotalDobri,
    setXp: input.core.setXp,
    animateReward: input.animateReward,
    playRewardSound: input.playRewardSound,
  });

  const storyQuests = useHomeScreenStoryQuests({
    firstAnomalyQuest,
    location: input.location,
    whiteFoxStory: input.storySave.whiteFoxStory,
    setWhiteFoxStory: input.storySave.setWhiteFoxStory,
    bumblebeeStory: input.storySave.bumblebeeStory,
    setBumblebeeStory: input.storySave.setBumblebeeStory,
    animonStory: input.storySave.animonStory,
    setAnimonStory: input.storySave.setAnimonStory,
    oiledCrowStory: input.storySave.oiledCrowStory,
    setOiledCrowStory: input.storySave.setOiledCrowStory,
    activeSpawns: spawns.activeSpawns,
    careDiary: input.core.careDiary,
    setCareDiary: input.core.setCareDiary,
    tutorialCompleted: input.core.tutorialSaveCompleted,
    isHydrated: input.core.isHydrated,
    creatureCareDistanceBypass,
    lastSpawnRefreshAt: spawns.lastSpawnRefreshAt,
    activeBuffs: input.activeBuffs,
    waterAvailable: input.resources.water,
    consumeWater: input.consumeWater,
    t: input.mapBridgeT,
  });

  const { buildDevToolsViewModel } = useHomeScreenDevActions({
    location: input.location,
    isLocationFallback: input.isLocationFallback,
    devToolsState: input.devToolsState,
    setActiveSpawns: spawns.setActiveSpawns,
    setSelectedCreature: input.core.setSelectedCreature,
    setSelectedSpawn: input.core.setSelectedSpawn,
    setCareDiary: input.core.setCareDiary,
    addWaterInv: input.addWaterInv,
    addFeedInv: input.addFeedInv,
    addTrashInv: input.addTrashInv,
    setDobri: input.core.setDobri,
    setTotalDobri: input.core.setTotalDobri,
    setXp: input.core.setXp,
    reloadInventory: input.reloadInventory,
    bootstrapSetters: {
      ...input.core.persistBootstrap,
      ...input.storySave.persistBootstrap,
      setOnboarded: input.setOnboarded,
      hydrateResourceRespawnUntil: resourceRespawn.hydrateResourceRespawnUntil,
      hydrateCreatureMapSpawns: spawns.hydrateCreatureMapSpawns,
    },
    setStreak: input.core.setStreak,
    setLastOpenDate: input.core.setLastOpenDate,
    setCleanupFootprints: input.core.setCleanupFootprints,
    setTutorialSaveCompleted: input.core.setTutorialSaveCompleted,
    setTutorialSaveStep: input.core.setTutorialSaveStep,
    adoptHomeLayout,
  });

  const onboarding = useHomeScreenOnboarding({
    setAvatar: input.core.setAvatar,
    setStarterAvatarChosen: input.core.setStarterAvatarChosen,
    setWelcomeVideoSeen: input.core.setWelcomeVideoSeen,
    setOnboarded: input.setOnboarded,
  });

  const onGrantCleanupReward = useHomeScreenCleanupReward({
    setDobri: input.core.setDobri,
    setTotalDobri: input.core.setTotalDobri,
    setXp: input.core.setXp,
    setDeeds: input.core.setDeeds,
    setOutdoorDeeds: input.core.setOutdoorDeeds,
    setCleanupFootprints: input.core.setCleanupFootprints,
    reloadInventory: input.reloadInventory,
    animateReward: input.animateReward,
    playRewardSound: input.playRewardSound,
    onMeaningfulRealAction: input.onMeaningfulRealAction,
    onVerifiedCleanup: firstAnomalyQuest.recordVerifiedCleanup,
  });

  const onGrantTutorialReward = useHomeScreenTutorialReward({
    setDobri: input.core.setDobri,
    setTotalDobri: input.core.setTotalDobri,
    setXp: input.core.setXp,
    reloadInventory: input.reloadInventory,
    animateReward: input.animateReward,
    playRewardSound: input.playRewardSound,
  });

  const cleanupSpotsMap = useCleanupSpotsMap({
    t: input.mapBridgeT,
    location: input.location,
    locationSource: input.locationSource,
    mapRegion: mapState.mapRegionSnapshot,
    devBypassDistance,
    onGrantCleanupReward,
  });

  const mapLayer = useHomeScreenMapLayer({
    mapBridgeT: input.mapBridgeT,
    mapBridgeLang: input.mapBridgeLang,
    location: input.location,
    mapMode: mapState.mapMode,
    heading: input.heading,
    playerArEnabled: input.devToolsState.playerArEnabled,
    activeSpawns: spawns.activeSpawns,
    selectedSpawn: input.core.selectedSpawn,
    selectedCreature: input.core.selectedCreature,
    careDiary: input.core.careDiary,
    resourceDistanceBypass,
    creatureCareDistanceBypass,
    resourcesWater: input.resources.water,
    feedCount: input.feedCount,
    plastic: input.plastic,
    glass: input.glass,
    paper: input.paper,
    bio: input.bio,
    isResourceSpotActive: resourceRespawn.isResourceSpotActive,
    despawnResourceSpot: resourceRespawn.despawnResourceSpot,
    isActionCoolingDown: input.isActionCoolingDown,
    incrementDaily: input.incrementDaily,
    refillWaterInv: input.refillWaterInv,
    addFeedInv: input.addFeedInv,
    addTrashInv: input.addTrashInv,
    consumeDigitalTraceEnergy: firstAnomalyQuest.consumeDigitalTraceEnergy,
    setSelectedCreature: input.core.setSelectedCreature,
    setSelectedSpawn: input.core.setSelectedSpawn,
    setCareDiary: input.core.setCareDiary,
    cleanupSpotsMap,
    cleanupFootprints: input.core.cleanupFootprints,
    storyQuestLayer: storyQuests.storyQuestLayer,
    creatureCooldowns: input.creature.creatureCooldowns,
    isFeeding: input.creature.isFeeding,
    dobri: input.core.dobri,
    totalDobri: input.core.totalDobri,
    xp: input.core.xp,
    consumeWater: input.consumeWater,
    consumeFeed: input.consumeFeed,
    animateReward: input.animateReward,
    playRewardSound: input.playRewardSound,
    triggerDropToast: input.triggerDropToast,
    addDrop: input.addDrop,
    startFeeding: input.creature.startFeeding,
    setDobri: input.core.setDobri,
    setTotalDobri: input.core.setTotalDobri,
    setXp: input.core.setXp,
    setCreatureCooldowns: input.creature.setCreatureCooldowns,
    setActiveSpawns: spawns.setActiveSpawns,
    tutorialCareCompleteRef: input.tutorialCareCompleteRef,
    tutorialNeedFeedRef: input.tutorialNeedFeedRef,
  });

  const handleTutorialCreatureSpawn = useHomeScreenTutorialSpawn({
    setActiveSpawns: spawns.setActiveSpawns,
    setCareDiary: input.core.setCareDiary,
  });

  const resourceStrip = useHomeScreenResourceStrip({
    water: input.resources.water,
    feedCount: input.feedCount,
    plastic: input.plastic,
    glass: input.glass,
    paper: input.paper,
    bio: input.bio,
  });

  return {
    firstAnomalyQuest,
    ...storyQuests,
    buildDevToolsViewModel,
    onboarding,
    onGrantCleanupReward,
    onGrantTutorialReward,
    cleanupSpotsMap,
    ...mapLayer,
    handleTutorialCreatureSpawn,
    resourceStrip,
  };
}
