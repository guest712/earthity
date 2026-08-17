import { useCreatureSystem } from '../../features/creatures/creature.hook';
import { useEffect } from 'react';
import { useDailyQuests } from '../../features/dailyQuests/dailyQuests.context';
import { useInventory } from '../../features/inventory/inventory.context';
import { useLocationState } from '../../features/location/useLocationState';
import { useAppLanguage } from '../i18n/LanguageContext';
import { useOnboardingGate } from '../onboarding/OnboardingGateContext';
import { useActionCooldown } from './useActionCooldown';
import { useHomeRewardFeedback } from './useHomeRewardFeedback';
import { useHomeScreenCoreState } from './useHomeScreenCoreState';
import { useHomeScreenEffects } from './useHomeScreenEffects';
import { useHomeScreenGateAndMain } from './useHomeScreenGateAndMain';
import { useHomeScreenLocaleBridge } from './useHomeScreenLocaleBridge';
import { useHomeScreenMapStack } from './useHomeScreenMapStack';
import { useHomeScreenPersistSession } from './useHomeScreenPersistSession';
import { useHomeScreenRuntime } from './useHomeScreenRuntime';
import { useHomeScreenStorySave } from './useHomeScreenStorySave';
import { useHomeScreenTutorialRefs } from './useHomeScreenTutorialRefs';
import type { UseHomeScreenResult } from './useHomeScreen.types';
import { subscribeAchievementAwards } from '../storage/storage';
import { useFeatureGate } from '../tutorial/FeatureGateContext';
import { useEnergy } from '../../features/energy/energy.context';
import { useHomeRoomState } from '../../features/homeRoom/homeRoom.context';

export type {
  HomeScreenGate,
  HomeScreenHeaderViewModel,
  HomeScreenStoryViewModel,
  HomeScreenDevToolsViewModel,
  HomeScreenCreatureViewModel,
  HomeScreenMapViewModel,
  HomeScreenCleanupViewModel,
  HomeScreenDropToastViewModel,
  TutorialMapLayerHandlers,
  UseHomeScreenResult,
} from './useHomeScreen.types';

export function useHomeScreen(): UseHomeScreenResult {
  const { lang, setAppLanguage, openLanguagePicker } = useAppLanguage();
  const core = useHomeScreenCoreState();
  const energyJourney = useEnergy();
  const { room: homeRoom } = useHomeRoomState();
  const { markFirstRealActionCompleted } = useFeatureGate();
  const storySave = useHomeScreenStorySave();
  const { onboarded, setOnboarded } = useOnboardingGate();

  const {
    location,
    locationSource,
    isLocationFallback,
    heading,
    requestLocationPermission,
  } =
    useLocationState();

  useEffect(
    () =>
      subscribeAchievementAwards(({ rewardDobri }) => {
        if (rewardDobri <= 0) return;
        core.setDobri((value) => value + rewardDobri);
        core.setTotalDobri((value) => value + rewardDobri);
      }),
    [core.setDobri, core.setTotalDobri]
  );

  const creature = useCreatureSystem();
  const inventory = useInventory();
  // Derive compatibility fallbacks only after the provider hook has returned.
  const inventoryWithOptionalBuffs = inventory as typeof inventory & {
    activeBuffs?: Record<string, number>;
    isBuffActive?: (kind: 'galleys_tail' | 'flora_drone') => boolean;
  };
  const { increment: incrementDaily, walkTrackingKind, claimableCount } = useDailyQuests();

  const {
    resources,
    drops,
    addDrop,
    consumeFeed,
    consumeWater,
    addFeed: addFeedInv,
    addWater: addWaterInv,
    addTrash: addTrashInv,
    refillWater: refillWaterInv,
    reload: reloadInventory,
    isBuffActive = () => false,
    activeBuffs = {},
  } = inventoryWithOptionalBuffs;

  const feedCount = resources.feed;
  const plastic = resources.trash.plastic;
  const glass = resources.trash.glass;
  const paper = resources.trash.paper;
  const bio = resources.trash.bio;

  const tutorialRefs = useHomeScreenTutorialRefs({
    setCreatureCooldowns: creature.setCreatureCooldowns,
    setSelectedCreature: core.setSelectedCreature,
    setSelectedSpawn: core.setSelectedSpawn,
    setTutorialSaveCompleted: core.setTutorialSaveCompleted,
    setTutorialSaveStep: core.setTutorialSaveStep,
  });

  const rewardFeedback = useHomeRewardFeedback();
  const { isActionCoolingDown } = useActionCooldown();

  const mapStack = useHomeScreenMapStack({
    location,
    locationSource,
    heading,
    isHydrated: core.isHydrated,
    activeBuffs,
    isBuffActive,
  });

  useHomeScreenPersistSession({
    lang,
    onboarded,
    setOnboarded,
    core,
    storySave,
    resources,
    drops,
    spawns: mapStack.spawns,
    resourceRespawn: mapStack.resourceRespawn,
  });

  const { breathStyle } = useHomeScreenEffects({
    isHydrated: core.isHydrated,
    tutorialCompleted: core.tutorialSaveCompleted,
    lang,
    streak: core.streak,
    claimableCount,
    xp: core.xp,
    setDobri: core.setDobri,
    setTotalDobri: core.setTotalDobri,
    walkTrackingKind,
    location,
    isLocationFallback,
    incrementDaily,
  });

  const { mapBridgeT, mapBridgeLang } = useHomeScreenLocaleBridge(lang);

  const runtime = useHomeScreenRuntime({
    core,
    storySave,
    mapStack,
    location,
    locationSource,
    heading,
    isLocationFallback,
    setOnboarded,
    mapBridgeT,
    mapBridgeLang,
    resources,
    feedCount,
    plastic,
    glass,
    paper,
    bio,
    activeBuffs,
    consumeWater,
    consumeFeed,
    addFeedInv,
    addWaterInv,
    addTrashInv,
    consumeDigitalTraceEnergy: energyJourney.consumeForDigitalTrace,
    refillWaterInv,
    reloadInventory,
    addDrop,
    incrementDaily,
    animateReward: rewardFeedback.animateReward,
    playRewardSound: rewardFeedback.playRewardSound,
    triggerDropToast: rewardFeedback.triggerDropToast,
    creature,
    isActionCoolingDown,
    tutorialCareCompleteRef: tutorialRefs.tutorialCareCompleteRef,
    tutorialNeedFeedRef: tutorialRefs.tutorialNeedFeedRef,
    devToolsState: mapStack.devToolsState,
    onMeaningfulRealAction: markFirstRealActionCompleted,
    workbenchPlaced: homeRoom.placed.some((item) => item.itemId === 'workbench'),
  });

  const { gate, main } = useHomeScreenGateAndMain({
    lang,
    onboarded,
    core,
    openLanguagePicker,
    mapStack,
    location,
    locationSource,
    heading,
    runtime,
    rewardAnimStyle: rewardFeedback.rewardAnimStyle,
    resourcesWater: resources.water,
    feedCount,
    creature,
    breathStyle,
    dropToast: rewardFeedback.dropToast,
    dropToastStyle: rewardFeedback.dropToastStyle,
    energy: energyJourney.energy,
  });

  return {
    gate,
    setAppLanguage,
    onboarding: runtime.onboarding,
    tutorial:
      gate === 'main'
        ? {
            isHydrated: core.isHydrated,
            initialCompleted: core.tutorialSaveCompleted,
            initialStep: core.tutorialSaveStep,
            location,
            locationSource,
            isLocationFallback,
            requestLocationPermission,
            onGrantTutorialReward: runtime.onGrantTutorialReward,
            onCreatureSpawn: runtime.handleTutorialCreatureSpawn,
            bindTutorialCareComplete: tutorialRefs.bindTutorialCareComplete,
            bindTutorialNeedFeed: tutorialRefs.bindTutorialNeedFeed,
            resetTutorialRuntimeState: tutorialRefs.resetTutorialRuntimeState,
            completeTutorialRuntimeState: tutorialRefs.completeTutorialRuntimeState,
          }
        : null,
    main,
  };
}
