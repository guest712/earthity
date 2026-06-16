import { useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState, type RefObject } from 'react';
import type MapView from 'react-native-maps';
import type { Region } from 'react-native-maps';
import type { ImageRequireSource, ImageURISource, StyleProp, ViewStyle } from 'react-native';

import { useCreatureSystem } from '../../features/creatures/creature.hook';
import { CREATURES } from '../../features/creatures/creature.constants';
import { useDailyQuests } from '../../features/dailyQuests/dailyQuests.context';
import { useInventory } from '../../features/inventory/inventory.context';
import { useLocationState } from '../../features/location/useLocationState';
import {
  DEFAULT_AVATAR_ID,
  getAvatarById,
  type StarterAvatarId,
} from '../../features/profile/avatar.constants';
import type { HomeMapLayerProps } from '../../components/home/HomeMapLayer';
import type { HomeResourceStripProps } from '../../components/home/HomeResourceStrip';
import type { HomeScreenMapSectionProps } from '../../components/home/HomeScreenMapSection';
import type { ARObject } from '../../components/map/mapAR.types';
import { LANGS, FLAG } from '../i18n/i18n';
import { useAppLanguage } from '../i18n/LanguageContext';
import type { LocaleStrings } from '../i18n/locale-strings';
import { useOnboardingGate } from '../onboarding/OnboardingGateContext';
import { resetSaveToDefaults, patchSave } from '../storage/save.repository';
import { updateSave } from '../storage/storage';
import { getLevelName } from '../shared/game-utils';
import type {
  CareDiaryEntry,
  Creature,
  LanguageCode,
  SpawnedCreature,
  TutorialStepId,
} from '../shared/types';
import type { WhiteFoxStorySave, RaccoonSitStorySave, BumblebeeStorySave, AnimonStorySave } from '../shared/storyQuest.types';
import { defaultRaccoonSitStorySave } from '../../features/storyQuests/raccoonSit/raccoonSit.logic';
import { defaultAnimonStorySave, useAnimonStoryQuest } from './useAnimonStoryQuest';
import { defaultBumblebeeStorySave, useBumblebeeStoryQuest } from './useBumblebeeStoryQuest';
import { defaultWhiteFoxStorySave, useWhiteFoxStoryQuest } from './useWhiteFoxStoryQuest';
import { syncHomeBootstrapFromEarthitySave } from './syncHomeBootstrapFromEarthitySave';
import { useActionCooldown } from './useActionCooldown';
import { useCleanupSpotsMap } from './useCleanupSpotsMap';
import { useCreatureMapSpawns } from './useCreatureMapSpawns';
import { useDailyWalkTracking } from './useDailyWalkTracking';
import { useHomeBreathAnimation } from './useHomeBreathAnimation';
import { useHomeCreatureCareActions } from './useHomeCreatureCareActions';
import { useHomeMapArObjects } from './useHomeMapArObjects';
import { useHomeMapCamera } from './useHomeMapCamera';
import { mapRegionForCoordinate } from '../map/mapCameraConstants';
import { useHomeMapLayerProps } from './useHomeMapLayerProps';
import { useHomeRewardFeedback } from './useHomeRewardFeedback';
import { useHomeScreenPersist } from './useHomeScreenPersist';
import { useLevelUpDobriBonus } from './useLevelUpDobriBonus';
import { useRequestNotificationsOnMount } from './useRequestNotificationsOnMount';
import { useResourceSpotRespawn } from './useResourceSpotRespawn';

export type HomeScreenGate = 'language' | 'welcome' | 'starter_avatar' | 'onboarding' | 'main';

export type HomeScreenHeaderViewModel = {
  level: string;
  streak: number;
  dobri: number;
  deeds: number;
  xp: number;
  nextXp: number;
  xpProgress: number;
  dobrikiLabel: string;
  deedsLabel: string;
  flag: string;
  rewardAnimStyle: StyleProp<ViewStyle>;
};

export type HomeScreenStoryViewModel = {
  showHint: boolean;
  hintText: string;
  nudgeText: string | null;
  encounterOpen: boolean;
  closeEncounter: () => void;
  onDeliverRepair: () => void;
  partsCollected: number;
  partsRequired: number;
  canDeliver: boolean;
  deliverBlockedReason: string | null;
  bumblebeeTapOpen?: boolean;
  closeBumblebeeTap?: () => void;
  animonTapOpen?: boolean;
  closeAnimonTap?: () => void;
};

export type HomeScreenDevToolsViewModel = {
  isLocationFallback: boolean;
  showDevPanel: boolean;
  onToggleDevPanel: () => void;
  devIgnoreInteractionDistance: boolean;
  onToggleIgnoreDistance: () => void;
  autoCompass2DEnabled: boolean;
  onToggleAutoCompass2D: () => void;
  autoCompass3DEnabled: boolean;
  onToggleAutoCompass3D: () => void;
  onOpenThreeTest: () => void;
  onDevSpawnFox: () => void;
  onDevSpawnWhiteFox?: () => void;
  onDevSpawnBumblebee?: () => void;
  onDevSpawnAnimon?: () => void;
  onDevAddWater3: () => void;
  onDevAddFeed10: () => void;
  onDevAddAllTrash10: () => void;
  onDevAddDobri1000: () => void;
  onDevAddXp1000: () => void;
  onResetSave: () => Promise<void>;
  onDevResetTutorial?: () => void;
  playerArEnabled: boolean;
  onTogglePlayerAr: () => void;
};

export type HomeScreenCreatureViewModel = {
  selectedCreature: Creature;
  lang: LanguageCode;
  careInteractions: number;
  waterLevel: number;
  feedCount: number;
  isFeeding: boolean;
  feedingProgress: number;
  breathStyle: StyleProp<ViewStyle>;
  creatureCooldowns: Record<string, number>;
  onPressAction: () => void;
  onClose: () => void;
};

export type HomeScreenMapViewModel = {
  mapRef: RefObject<MapView | null>;
  mapTileStyle: 'standard' | 'satellite';
  mapMode: '2D' | '3D_Tilt';
  isAutoCompassCurrentModeEnabled: boolean;
  autoCompass2DEnabled: boolean;
  autoCompass3DEnabled: boolean;
  location: { latitude: number; longitude: number } | null;
  userAvatarSource: ImageRequireSource | ImageURISource;
  userAvatarId: string;
  homeMapLayerProps: HomeMapLayerProps;
  onSelectStandardMap: () => void;
  onSelectSatelliteMap: () => void;
  onToggle2D3D: () => void;
  onToggleAutoCompass: () => void;
  onRecenter: () => void;
  mapRegionTickRef: RefObject<number>;
  mapRegion: Region | null;
  mapArObjects: ARObject[];
  arCreatureSpawnIds: string[];
  mapCameraHeadingRef: RefObject<number>;
  hideUserMarker: boolean;
  onMapRegionChange: () => void;
  onMapRegionChangeComplete: (region: Region) => void;
  onMapLayoutReady: () => void;
  resourceStrip: Omit<HomeResourceStripProps, 'style'>;
  mapSectionProps: Pick<
    HomeScreenMapSectionProps,
    | 'onPressReportCleanup'
    | 'isCleanupSubmitting'
    | 'cleanupPlacementMode'
    | 'cleanupPlacementHint'
    | 'cleanupDraftReady'
    | 'cleanupDraftKind'
    | 'cleanupDraftNote'
    | 'onChangeCleanupDraftKind'
    | 'onChangeCleanupDraftNote'
    | 'placementT'
    | 'onMapPressPlacement'
    | 'onConfirmPlacement'
    | 'onCancelPlacement'
  >;
};

export type HomeScreenCleanupViewModel = {
  selectedSpot: NonNullable<ReturnType<typeof useCleanupSpotsMap>['selectedCleanupSpot']>;
  currentUserId: string | null;
  isSubmitting: boolean;
  onClose: () => void;
  onMarkCleaned: () => void;
  onDeleteOwn: () => void;
  onAcknowledgeOwnerCleanup: () => void;
};

export type HomeScreenDropToastViewModel = {
  msg: string;
  style: StyleProp<ViewStyle>;
  prefix: string;
};

export type TutorialMapLayerHandlers = {
  shouldAllowCreaturePress: (spawnId: string) => boolean;
  shouldBlockNonTutorialMapInteractions: boolean;
  showTutorialTrash: boolean;
  tutorialTrashCoordinate: { latitude: number; longitude: number } | null;
  onTutorialTrashPress: () => void;
  onCreatureMarkerPress: (spawnId: string) => void;
};

export type UseHomeScreenResult = {
  gate: HomeScreenGate;
  setAppLanguage: ReturnType<typeof useAppLanguage>['setAppLanguage'];
  onboarding: {
    onWelcomeDone: () => void;
    onStarterAvatarConfirm: (avatarId: StarterAvatarId) => void;
    onOnboardingDone: () => void;
  };
  tutorial: {
    isHydrated: boolean;
    initialCompleted: boolean;
    initialStep: TutorialStepId | null;
    location: { latitude: number; longitude: number } | null;
    isLocationFallback: boolean;
    onGrantCleanupReward: (grant: { dobri: number; xp: number }) => void;
    onCreatureSpawn: (spawn: SpawnedCreature) => void;
    bindTutorialCareComplete: (handler: (() => void) | undefined) => void;
    bindTutorialNeedFeed: (handler: (() => void) | undefined) => void;
  } | null;
  main: {
    t: LocaleStrings;
    lang: LanguageCode;
    openLanguagePicker: () => void;
    header: HomeScreenHeaderViewModel;
    devTools: HomeScreenDevToolsViewModel;
    creature: HomeScreenCreatureViewModel | null;
    map: HomeScreenMapViewModel;
    cleanup: HomeScreenCleanupViewModel | null;
    dropToast: HomeScreenDropToastViewModel | null;
    story: HomeScreenStoryViewModel | null;
  } | null;
};

export function useHomeScreen(): UseHomeScreenResult {
  const router = useRouter();
  const { lang, setAppLanguage, openLanguagePicker } = useAppLanguage();
  const [dobri, setDobri] = useState(0);
  const [totalDobri, setTotalDobri] = useState(0);
  const [xp, setXp] = useState(0);
  const [deeds, setDeeds] = useState(0);
  const [mapTileStyle, setMapTileStyle] = useState<'standard' | 'satellite'>('standard');
  const [mapMode, setMapMode] = useState<'2D' | '3D_Tilt'>('2D');

  const {
    creatureCooldowns,
    setCreatureCooldowns,
    feedingProgress,
    isFeeding,
    startFeeding,
  } = useCreatureSystem();

  const [selectedCreature, setSelectedCreature] = useState<Creature | null>(null);
  const [selectedSpawn, setSelectedSpawn] = useState<SpawnedCreature | null>(null);
  const [completed, setCompleted] = useState<number[]>([]);
  const { onboarded, setOnboarded } = useOnboardingGate();
  const [welcomeVideoSeen, setWelcomeVideoSeen] = useState(false);
  const [starterAvatarChosen, setStarterAvatarChosen] = useState(false);
  const [streak, setStreak] = useState(0);
  const { location, isLocationFallback, heading } = useLocationState();
  const [lastOpenDate, setLastOpenDate] = useState('');
  const [testDeeds, setTestDeeds] = useState(0);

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
    isBuffActive,
  } = useInventory();
  const { increment: incrementDaily, walkTrackingKind } = useDailyQuests();
  const feedCount = resources.feed;
  const plastic = resources.trash.plastic;
  const glass = resources.trash.glass;
  const paper = resources.trash.paper;
  const bio = resources.trash.bio;
  const [careDiary, setCareDiary] = useState<CareDiaryEntry[]>([]);
  const [whiteFoxStory, setWhiteFoxStory] = useState<WhiteFoxStorySave>(() =>
    defaultWhiteFoxStorySave()
  );
  const [raccoonSitStory, setRaccoonSitStory] = useState<RaccoonSitStorySave>(() =>
    defaultRaccoonSitStorySave()
  );
  const [bumblebeeStory, setBumblebeeStory] = useState<BumblebeeStorySave>(() =>
    defaultBumblebeeStorySave()
  );
  const [animonStory, setAnimonStory] = useState<AnimonStorySave>(() => defaultAnimonStorySave());
  const [isHydrated, setIsHydrated] = useState(false);
  const [tutorialSaveCompleted, setTutorialSaveCompleted] = useState(true);
  const [tutorialSaveStep, setTutorialSaveStep] = useState<TutorialStepId | null>(null);
  const tutorialCareCompleteRef = useRef<(() => void) | undefined>(undefined);
  const tutorialNeedFeedRef = useRef<(() => void) | undefined>(undefined);
  const bindTutorialCareComplete = useCallback((handler: (() => void) | undefined) => {
    tutorialCareCompleteRef.current = handler;
  }, []);
  const bindTutorialNeedFeed = useCallback((handler: (() => void) | undefined) => {
    tutorialNeedFeedRef.current = handler;
  }, []);
  const [showDevPanel, setShowDevPanel] = useState(false);
  const [devIgnoreInteractionDistance, setDevIgnoreInteractionDistance] = useState(false);
  const [autoCompass2DEnabled, setAutoCompass2DEnabled] = useState(false);
  const [autoCompass3DEnabled, setAutoCompass3DEnabled] = useState(true);
  const devBypassDistance = __DEV__ && devIgnoreInteractionDistance;
  const resourceDistanceBypass = devBypassDistance || isBuffActive('galleys_tail');
  const creatureCareDistanceBypass = devBypassDistance || isBuffActive('flora_drone');
  const [avatar, setAvatar] = useState(DEFAULT_AVATAR_ID);
  const {
    dropToast,
    dropToastStyle,
    rewardAnimStyle,
    playRewardSound,
    animateReward,
    triggerDropToast,
  } = useHomeRewardFeedback();
  const { isActionCoolingDown } = useActionCooldown();
  const mapRef = useRef<MapView | null>(null);
  const mapRegionTickRef = useRef(0);
  const [mapRegionSnapshot, setMapRegionSnapshot] = useState<Region | null>(null);
  const [playerArEnabled, setPlayerArEnabled] = useState(false);

  const bumpMapProjection = useCallback(() => {
    mapRegionTickRef.current += 1;
  }, []);

  const { recenterOnUser, mapCameraHeadingRef, syncMapCameraHeading, notifyMapReady } =
    useHomeMapCamera({
    mapRef,
    location,
    heading,
    mapMode,
    autoCompass2DEnabled,
    autoCompass3DEnabled,
  });

  const onMapRegionChangeComplete = useCallback(
    (r: Region) => {
      setMapRegionSnapshot(r);
      mapRegionTickRef.current += 1;
      syncMapCameraHeading();
    },
    [syncMapCameraHeading]
  );

  const onMapLayoutReady = useCallback(() => {
    bumpMapProjection();
    syncMapCameraHeading();
    notifyMapReady();
    setMapRegionSnapshot((prev) => {
      if (prev || !location) return prev;
      return mapRegionForCoordinate(location.latitude, location.longitude);
    });
  }, [bumpMapProjection, location, notifyMapReady, syncMapCameraHeading]);

  const {
    activeSpawns,
    setActiveSpawns,
    lastSpawnCenter,
    lastSpawnRefreshAt,
    hydrateCreatureMapSpawns,
  } = useCreatureMapSpawns(location);

  const {
    resourceRespawnUntil,
    isResourceSpotActive,
    despawnResourceSpot,
    hydrateResourceRespawnUntil,
  } = useResourceSpotRespawn();

  const isAutoCompassCurrentModeEnabled =
    mapMode === '3D_Tilt' ? autoCompass3DEnabled : autoCompass2DEnabled;

  const [outdoorDeeds, setOutdoorDeeds] = useState(0);
  const [homeDeeds, setHomeDeeds] = useState(0);
  const [petDeeds, setPetDeeds] = useState(0);

  const autosaveSnapshot = useMemo(
    () => ({
      dobri,
      xp,
      deeds,
      completed,
      onboarded,
      welcomeVideoSeen,
      starterAvatarChosen,
      outdoorDeeds,
      homeDeeds,
      petDeeds,
      totalDobri,
      streak,
      lastOpenDate,
      testDeeds,
      careDiary,
      resources,
      drops,
      resourceRespawnUntil,
      creatureMapSpawns: {
        activeSpawns,
        lastSpawnCenter,
        lastSpawnRefreshAt,
      },
      storyQuests: {
        whiteFox: whiteFoxStory,
        raccoonSit: raccoonSitStory,
        bumblebee: bumblebeeStory,
        animon: animonStory,
      },
    }),
    [
      dobri,
      xp,
      deeds,
      completed,
      onboarded,
      welcomeVideoSeen,
      starterAvatarChosen,
      outdoorDeeds,
      homeDeeds,
      petDeeds,
      totalDobri,
      streak,
      lastOpenDate,
      testDeeds,
      careDiary,
      resources,
      drops,
      resourceRespawnUntil,
      activeSpawns,
      lastSpawnCenter,
      lastSpawnRefreshAt,
      whiteFoxStory,
      raccoonSitStory,
      bumblebeeStory,
      animonStory,
    ]
  );

  useHomeScreenPersist({
    lang,
    isHydrated,
    setIsHydrated,
    hydrateResourceRespawnUntil,
    hydrateCreatureMapSpawns,
    bootstrap: {
      setDobri,
      setXp,
      setDeeds,
      setCompleted,
      setOnboarded,
      setWelcomeVideoSeen,
      setStarterAvatarChosen,
      setOutdoorDeeds,
      setHomeDeeds,
      setPetDeeds,
      setTestDeeds,
      setTotalDobri,
      setCareDiary,
      setAvatar,
      setStreak,
      setLastOpenDate,
      setTutorialSaveCompleted,
      setTutorialSaveStep,
      setWhiteFoxStory,
      setRaccoonSitStory,
      setBumblebeeStory,
      setAnimonStory,
    },
    autosaveSnapshot,
  });

  useRequestNotificationsOnMount();
  useLevelUpDobriBonus(xp, setDobri, setTotalDobri);
  useDailyWalkTracking(walkTrackingKind, location, isLocationFallback, incrementDaily);
  const { breathStyle } = useHomeBreathAnimation();

  const localeStringsForQuests = lang ? LANGS[lang] : null;
  const mapBridgeT = localeStringsForQuests ?? LANGS.en;
  const mapBridgeLang = (lang ?? 'en') as LanguageCode;

  const whiteFoxQuest = useWhiteFoxStoryQuest({
    location,
    whiteFoxStory,
    setWhiteFoxStory,
    tutorialCompleted: tutorialSaveCompleted,
    isHydrated,
    creatureCareDistanceBypass,
    lastSpawnRefreshAt,
    t: mapBridgeT,
  });

  const bumblebeeQuest = useBumblebeeStoryQuest({
    location,
    bumblebeeStory,
    setBumblebeeStory,
    activeSpawns,
    careDiary,
    setCareDiary,
    tutorialCompleted: tutorialSaveCompleted,
    isHydrated,
    creatureCareDistanceBypass,
    lastSpawnRefreshAt,
    t: mapBridgeT,
  });

  const animonQuest = useAnimonStoryQuest({
    location,
    animonStory,
    setAnimonStory,
    setCareDiary,
    tutorialCompleted: tutorialSaveCompleted,
    isHydrated,
    creatureCareDistanceBypass,
    lastSpawnRefreshAt,
    t: mapBridgeT,
  });

  const storyQuestLayer = useMemo((): HomeMapLayerProps['storyQuestLayer'] => {
    const wf = whiteFoxQuest.storyMapLayer;
    const storyMarkers: NonNullable<HomeMapLayerProps['storyQuestLayer']>['storyMarkers'] = [];

    if (wf?.whiteFoxSpawn && wf.whiteFoxImage) {
      storyMarkers.push({
        spawn: wf.whiteFoxSpawn,
        image: wf.whiteFoxImage,
        variant: 'white_fox_glow',
        onPress: wf.onWhiteFoxPress,
      });
    }

    if (bumblebeeQuest.storyMapMarker) {
      storyMarkers.push(bumblebeeQuest.storyMapMarker);
    }

    if (animonQuest.storyMapMarker) {
      storyMarkers.push(animonQuest.storyMapMarker);
    }

    if (storyMarkers.length === 0 && !(wf?.partPickups?.length)) return null;

    return {
      storyMarkers,
      partPickups: wf?.partPickups ?? [],
      onStoryPartPress: wf?.onStoryPartPress ?? (() => undefined),
    };
  }, [animonQuest.storyMapMarker, bumblebeeQuest.storyMapMarker, whiteFoxQuest.storyMapLayer]);

  const onGrantCleanupReward = useCallback(
    (grant: { dobri: number; xp: number }) => {
      setDobri((d) => d + grant.dobri);
      setTotalDobri((d) => d + grant.dobri);
      setXp((x) => x + grant.xp);
      setDeeds((d) => d + 1);
      setOutdoorDeeds((d) => d + 1);
      incrementDaily('collect_trash', 1);
      animateReward();
      playRewardSound();
    },
    [animateReward, incrementDaily, playRewardSound]
  );

  const cleanupSpotsMap = useCleanupSpotsMap({
    t: mapBridgeT,
    location,
    mapRegion: mapRegionSnapshot,
    devBypassDistance,
    onGrantCleanupReward,
  });

  const mapArObjects = useHomeMapArObjects({
    mapMode,
    location,
    heading,
    playerArEnabled,
    activeSpawns,
    careDiary,
  });

  const arCreatureSpawnIds = useMemo(
    () => mapArObjects.filter((o) => o.id !== 'player').map((o) => o.id),
    [mapArObjects]
  );

  const homeMapLayerProps = useHomeMapLayerProps({
    t: mapBridgeT,
    lang: mapBridgeLang,
    location,
    activeSpawns,
    selectedSpawn,
    resourceDistanceBypass,
    creatureCareDistanceBypass,
    resourcesWater: resources.water,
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
    setSelectedCreature,
    setSelectedSpawn,
    setCareDiary,
    cleanupSpots: cleanupSpotsMap.cleanupSpots,
    selectedCleanupSpotId: cleanupSpotsMap.selectedCleanupSpot?.id ?? null,
    onCleanupSpotPress: cleanupSpotsMap.onPressCleanupSpot,
    cleanupPlacementMode: cleanupSpotsMap.cleanupPlacementMode,
    cleanupDraftCoordinate: cleanupSpotsMap.cleanupDraftCoordinate,
    cleanupDraftKind: cleanupSpotsMap.cleanupDraftKind,
    storyQuestLayer,
  });

  const handleTutorialCreatureSpawn = useCallback((spawn: SpawnedCreature) => {
    setActiveSpawns((prev) => [
      spawn,
      ...prev.filter((item) => item.spawnId !== spawn.spawnId),
    ]);
    const creature = CREATURES.find((c) => c.id === spawn.creatureId);
    if (!creature) return;
    setCareDiary((prev) =>
      prev.some((entry) => entry.creatureId === creature.id)
        ? prev
        : [
            ...prev,
            {
              creatureId: creature.id,
              firstSeenAt: Date.now(),
              lastSeenAt: Date.now(),
              interactions: 0,
            },
          ]
    );
  }, []);

  const { onPressCreatureAction, onCloseCreaturePopup } = useHomeCreatureCareActions({
    selectedCreature,
    selectedSpawn,
    location,
    creatureCareDistanceBypass,
    resourcesWater: resources.water,
    feedCount,
    creatureCooldowns,
    isFeeding,
    isActionCoolingDown,
    dobri,
    totalDobri,
    xp,
    lang: mapBridgeLang,
    t: mapBridgeT,
    consumeWater,
    consumeFeed,
    incrementDaily,
    animateReward,
    playRewardSound,
    triggerDropToast,
    addDrop,
    startFeeding,
    setDobri,
    setTotalDobri,
    setXp,
    setCreatureCooldowns,
    setCareDiary,
    setActiveSpawns,
    setSelectedCreature,
    setSelectedSpawn,
    onCareComplete: () => tutorialCareCompleteRef.current?.(),
    onTutorialNeedFeed: () => tutorialNeedFeedRef.current?.(),
  });

  const handleDevSpawnFox = useCallback(() => {
    if (!location) {
      alert('DEV: no location yet');
      return;
    }

    const fox = CREATURES.find((creature) => creature.id === 'animal1');
    if (!fox) {
      alert('DEV: fox creature not found');
      return;
    }

    const now = Date.now();
    const spawn: SpawnedCreature = {
      spawnId: `animal1_dev_fox_${now}`,
      creatureId: 'animal1',
      latitude: location.latitude + 0.00025,
      longitude: location.longitude + 0.00025,
      spawnedAt: now,
      expiresAt: now + 30 * 60 * 1000,
    };

    setActiveSpawns((prev) => [
      spawn,
      ...prev.filter((item) => item.spawnId !== spawn.spawnId && item.creatureId !== 'animal1'),
    ]);
    setSelectedCreature(fox);
    setSelectedSpawn(spawn);
    setCareDiary((prev) =>
      prev.some((entry) => entry.creatureId === 'animal1')
        ? prev
        : [
            ...prev,
            {
              creatureId: 'animal1',
              firstSeenAt: now,
              lastSeenAt: now,
              interactions: 0,
            },
          ]
    );
  }, [location, setActiveSpawns]);

  const handleStarterAvatarConfirm = useCallback((avatarId: StarterAvatarId) => {
    setAvatar(avatarId);
    setStarterAvatarChosen(true);
    void patchSave({ avatar: avatarId, starterAvatarChosen: true }).catch((e) => {
      console.warn('Starter avatar save error', e);
    });
  }, []);

  const handleWelcomeVideoDone = useCallback(() => {
    setWelcomeVideoSeen(true);
    void patchSave({ welcomeVideoSeen: true }).catch((e) => {
      console.warn('Welcome video save error', e);
    });
  }, []);

  const handleOnboardingDone = useCallback(() => {
    setOnboarded(true);
    void patchSave({ onboarded: true }).catch((e) => {
      console.warn('Onboarding save error', e);
    });
  }, [setOnboarded]);

  const resourceStrip = useMemo(
    () => ({
      water: resources.water,
      feedCount,
      plastic,
      glass,
      paper,
      bio,
    }),
    [resources.water, feedCount, plastic, glass, paper, bio]
  );

  const onToggleAutoCompass = useCallback(() => {
    if (mapMode === '3D_Tilt') {
      setAutoCompass3DEnabled((prev) => !prev);
    } else {
      setAutoCompass2DEnabled((prev) => !prev);
    }
  }, [mapMode]);

  const handleDevResetSave = useCallback(async () => {
    const reset = await resetSaveToDefaults();
    syncHomeBootstrapFromEarthitySave(reset, {
      setDobri,
      setTotalDobri,
      setXp,
      setDeeds,
      setCompleted,
      setOnboarded,
      setWelcomeVideoSeen,
      setStarterAvatarChosen,
      setOutdoorDeeds,
      setHomeDeeds,
      setPetDeeds,
      setTestDeeds,
      setCareDiary,
      hydrateResourceRespawnUntil,
      hydrateCreatureMapSpawns,
    });
    await reloadInventory();
    setStreak(reset.streak);
    setLastOpenDate(reset.lastOpenDate);
    setTutorialSaveCompleted(reset.tutorialCompleted);
    setTutorialSaveStep(reset.tutorialStep);
    alert('DEV: save reset');
  }, [
    hydrateCreatureMapSpawns,
    hydrateResourceRespawnUntil,
    reloadInventory,
    setCareDiary,
    setCompleted,
    setDeeds,
    setDobri,
    setHomeDeeds,
    setLastOpenDate,
    setOnboarded,
    setOutdoorDeeds,
    setPetDeeds,
    setStreak,
    setStarterAvatarChosen,
    setTestDeeds,
    setTotalDobri,
    setWelcomeVideoSeen,
    setXp,
  ]);

  const gate = useMemo((): HomeScreenGate => {
    if (!lang) return 'language';
    if (!onboarded && !welcomeVideoSeen) return 'welcome';
    if (!onboarded && !starterAvatarChosen) return 'starter_avatar';
    if (!onboarded) return 'onboarding';
    return 'main';
  }, [lang, onboarded, welcomeVideoSeen, starterAvatarChosen]);

  const main = useMemo((): UseHomeScreenResult['main'] => {
    if (gate !== 'main' || !lang) return null;

    const t = LANGS[lang];
    const nextXp = xp < 50 ? 50 : xp < 150 ? 150 : xp < 300 ? 300 : 500;
    const prevXp = xp < 50 ? 0 : xp < 150 ? 50 : xp < 300 ? 150 : 300;
    const xpProgress = Math.min(100, ((xp - prevXp) / (nextXp - prevXp)) * 100);
    const currentAvatar = getAvatarById(avatar) ?? getAvatarById(DEFAULT_AVATAR_ID)!;

    return {
      t,
      lang,
      openLanguagePicker,
      header: {
        level: getLevelName(xp, t),
        streak,
        dobri,
        deeds,
        xp,
        nextXp,
        xpProgress,
        dobrikiLabel: t.dobriki,
        deedsLabel: t.deeds,
        flag: FLAG[lang],
        rewardAnimStyle,
      },
      devTools: {
        isLocationFallback,
        showDevPanel,
        onToggleDevPanel: () => setShowDevPanel((prev) => !prev),
        devIgnoreInteractionDistance,
        onToggleIgnoreDistance: () => setDevIgnoreInteractionDistance((v) => !v),
        autoCompass2DEnabled,
        onToggleAutoCompass2D: () => setAutoCompass2DEnabled((v) => !v),
        autoCompass3DEnabled,
        onToggleAutoCompass3D: () => setAutoCompass3DEnabled((v) => !v),
        onOpenThreeTest: () => router.push('/three-test'),
        onDevSpawnFox: handleDevSpawnFox,
        onDevSpawnWhiteFox: whiteFoxQuest.devSpawnWhiteFox,
        onDevSpawnBumblebee: bumblebeeQuest.devSpawnBumblebee,
        onDevSpawnAnimon: animonQuest.devSpawnAnimon,
        onDevAddWater3: () => addWaterInv(3),
        onDevAddFeed10: () => addFeedInv(10),
        onDevAddAllTrash10: () => {
          addTrashInv('plastic', 10);
          addTrashInv('glass', 10);
          addTrashInv('paper', 10);
          addTrashInv('bio', 10);
        },
        onDevAddDobri1000: () => {
          void updateSave((current) => {
            const nextDobri = current.dobri + 1000;
            return {
              dobri: nextDobri,
              totalDobri: Math.max(current.totalDobri, nextDobri),
            };
          })
            .then((next) => {
              setDobri(next.dobri);
              setTotalDobri(next.totalDobri);
            })
            .catch((e) => console.warn('DEV dobri patch error', e));
        },
        onDevAddXp1000: () => {
          void updateSave((current) => ({ xp: current.xp + 1000 }))
            .then((next) => setXp(next.xp))
            .catch((e) => console.warn('DEV xp patch error', e));
        },
        onResetSave: handleDevResetSave,
        playerArEnabled,
        onTogglePlayerAr: () => setPlayerArEnabled((v) => !v),
      },
      creature: selectedCreature
        ? {
            selectedCreature,
            lang,
            careInteractions:
              careDiary.find((e) => e.creatureId === selectedCreature.id)?.interactions ?? 0,
            waterLevel: resources.water,
            feedCount,
            isFeeding,
            feedingProgress,
            breathStyle,
            creatureCooldowns,
            onPressAction: onPressCreatureAction,
            onClose: onCloseCreaturePopup,
          }
        : null,
      map: {
        mapRef,
        mapTileStyle,
        mapMode,
        isAutoCompassCurrentModeEnabled,
        autoCompass2DEnabled,
        autoCompass3DEnabled,
        location,
        userAvatarSource: currentAvatar.image,
        userAvatarId: avatar,
        homeMapLayerProps,
        onSelectStandardMap: () => setMapTileStyle('standard'),
        onSelectSatelliteMap: () => setMapTileStyle('satellite'),
        onToggle2D3D: () => setMapMode((prev) => (prev === '2D' ? '3D_Tilt' : '2D')),
        onToggleAutoCompass,
        onRecenter: recenterOnUser,
        mapRegionTickRef,
        mapRegion: mapRegionSnapshot,
        mapArObjects,
        arCreatureSpawnIds,
        mapCameraHeadingRef,
        hideUserMarker: playerArEnabled && mapMode === '3D_Tilt',
        onMapRegionChange: bumpMapProjection,
        onMapRegionChangeComplete,
        onMapLayoutReady,
        resourceStrip,
        mapSectionProps: {
          onPressReportCleanup: cleanupSpotsMap.onPressReportTrash,
          isCleanupSubmitting: cleanupSpotsMap.isCleanupSubmitting,
          cleanupPlacementMode: cleanupSpotsMap.cleanupPlacementMode,
          cleanupPlacementHint: t.cleanupPlacementHint,
          cleanupDraftReady: cleanupSpotsMap.cleanupDraftCoordinate != null,
          cleanupDraftKind: cleanupSpotsMap.cleanupDraftKind,
          cleanupDraftNote: cleanupSpotsMap.cleanupDraftNote,
          onChangeCleanupDraftKind: cleanupSpotsMap.setCleanupDraftKind,
          onChangeCleanupDraftNote: cleanupSpotsMap.setCleanupDraftNote,
          placementT: t,
          onMapPressPlacement: cleanupSpotsMap.onMapPressPlacement,
          onConfirmPlacement: cleanupSpotsMap.confirmPlacementDraft,
          onCancelPlacement: cleanupSpotsMap.cancelPlacementMode,
        },
      },
      cleanup: cleanupSpotsMap.selectedCleanupSpot
        ? {
            selectedSpot: cleanupSpotsMap.selectedCleanupSpot,
            currentUserId: cleanupSpotsMap.currentUserId,
            isSubmitting: cleanupSpotsMap.isCleanupSubmitting,
            onClose: cleanupSpotsMap.dismissCleanupSpot,
            onMarkCleaned: cleanupSpotsMap.markSelectedCleanupCleaned,
            onDeleteOwn: cleanupSpotsMap.deleteSelectedOwnCleanupSpot,
            onAcknowledgeOwnerCleanup: cleanupSpotsMap.acknowledgeSelectedOwnerCleanup,
          }
        : null,
      dropToast: dropToast
        ? {
            msg: dropToast.msg,
            style: dropToastStyle,
            prefix: t.dropToastPrefix,
          }
        : null,
      story:
        whiteFoxQuest.encounterOpen ||
        whiteFoxQuest.showHint ||
        whiteFoxQuest.nudgeText ||
        bumblebeeQuest.tapSheetOpen ||
        bumblebeeQuest.nudgeText ||
        animonQuest.tapSheetOpen ||
        animonQuest.nudgeText
          ? {
              showHint: whiteFoxQuest.showHint,
              hintText: whiteFoxQuest.hintText,
              nudgeText:
                whiteFoxQuest.nudgeText ?? bumblebeeQuest.nudgeText ?? animonQuest.nudgeText,
              encounterOpen: whiteFoxQuest.encounterOpen,
              closeEncounter: whiteFoxQuest.closeEncounter,
              onDeliverRepair: whiteFoxQuest.onDeliverRepair,
              partsCollected: whiteFoxQuest.partsCollected,
              partsRequired: whiteFoxQuest.partsRequired,
              canDeliver: whiteFoxQuest.canDeliver,
              deliverBlockedReason: whiteFoxQuest.deliverBlockedReason,
              bumblebeeTapOpen: bumblebeeQuest.tapSheetOpen,
              closeBumblebeeTap: bumblebeeQuest.closeTapSheet,
              animonTapOpen: animonQuest.tapSheetOpen,
              closeAnimonTap: animonQuest.closeTapSheet,
            }
          : null,
    };
  }, [
    gate,
    lang,
    xp,
    avatar,
    streak,
    dobri,
    deeds,
    openLanguagePicker,
    rewardAnimStyle,
    isLocationFallback,
    showDevPanel,
    devIgnoreInteractionDistance,
    autoCompass2DEnabled,
    autoCompass3DEnabled,
    handleDevSpawnFox,
    handleDevResetSave,
    playerArEnabled,
    selectedCreature,
    careDiary,
    resources.water,
    feedCount,
    isFeeding,
    feedingProgress,
    breathStyle,
    creatureCooldowns,
    onPressCreatureAction,
    onCloseCreaturePopup,
    mapTileStyle,
    mapMode,
    isAutoCompassCurrentModeEnabled,
    location,
    homeMapLayerProps,
    onToggleAutoCompass,
    recenterOnUser,
    mapRegionSnapshot,
    mapArObjects,
    arCreatureSpawnIds,
    bumpMapProjection,
    onMapRegionChangeComplete,
    onMapLayoutReady,
    resourceStrip,
    cleanupSpotsMap,
    dropToast,
    dropToastStyle,
    router,
    addFeedInv,
    addTrashInv,
    addWaterInv,
  ]);

  return {
    gate,
    setAppLanguage,
    onboarding: {
      onWelcomeDone: handleWelcomeVideoDone,
      onStarterAvatarConfirm: handleStarterAvatarConfirm,
      onOnboardingDone: handleOnboardingDone,
    },
    tutorial:
      gate === 'main'
        ? {
            isHydrated,
            initialCompleted: tutorialSaveCompleted,
            initialStep: tutorialSaveStep,
            location,
            isLocationFallback,
            onGrantCleanupReward: onGrantCleanupReward,
            onCreatureSpawn: handleTutorialCreatureSpawn,
            bindTutorialCareComplete,
            bindTutorialNeedFeed,
          }
        : null,
    main,
  };
}
