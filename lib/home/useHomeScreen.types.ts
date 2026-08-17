import type { RefObject } from 'react';
import type MapView from 'react-native-maps';
import type { Region } from 'react-native-maps';
import type { ImageRequireSource, ImageURISource, StyleProp, ViewStyle } from 'react-native';

import type { HomeMapLayerProps } from '../../components/home/HomeMapLayer';
import type { UserLocationSource } from '../../features/location/useLocationState';
import type { HomeResourceStripProps } from '../../components/home/HomeResourceStrip';
import type { HomeScreenMapSectionProps } from '../../components/home/HomeScreenMapSection';
import type { ARObject } from '../../components/map/mapAR.types';
import type { StarterAvatarId } from '../../features/profile/avatar.constants';
import type { useCleanupSpotsMap } from './useCleanupSpotsMap';
import type { useAppLanguage } from '../i18n/LanguageContext';
import type { LocaleStrings } from '../i18n/locale-strings';
import type { Creature, LanguageCode, SpawnedCreature, TutorialStepId } from '../shared/types';

export type HomeScreenGate = 'language' | 'welcome' | 'starter_avatar' | 'onboarding' | 'main';

export type HomeScreenHeaderViewModel = {
  level: string;
  streak: number;
  dobri: number;
  deeds: number;
  xp: number;
  nextXp: number;
  xpProgress: number;
  energy: number;
  maxEnergy: number;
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
  oiledCrowSheetOpen?: boolean;
  oiledCrowSheetPhase?: 'encounter' | 'cleaned';
  closeOiledCrowSheet?: () => void;
  onHelpOiledCrow?: () => void;
  oiledCrowWaterAvailable?: number;
  oiledCrowWaterRequired?: number;
  canHelpOiledCrow?: boolean;
  oiledCrowHelpBlockedReason?: string | null;
  firstAnomalyOmenOpen?: boolean;
  acknowledgeFirstAnomalyOmen?: () => void;
  firstAnomalyEncounterOpen?: boolean;
  closeFirstAnomalyEncounter?: () => void;
  completeFirstAnomalyCleanse?: () => Promise<boolean>;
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
  mapEngine: 'google' | 'maplibre';
  onToggleMapEngine: () => void;
  onDevSpawnFox: () => void;
  onDevSpawnWhiteFox?: () => void;
  onDevSpawnBumblebee?: () => void;
  onDevSpawnAnimon?: () => void;
  onDevSpawnOiledCrow?: () => void;
  onDevSpawnFirstAnomaly?: () => void;
  onDevAddAllConsumables10: () => void;
  onDevAddDobri1000: () => void;
  onDevAddXp1000: () => void;
  onResetSave: () => Promise<void>;
  onResetHome: () => Promise<void>;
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
  mapEngine: 'google' | 'maplibre';
  deviceHeading: number | null;
  isAutoCompassCurrentModeEnabled: boolean;
  autoCompass2DEnabled: boolean;
  autoCompass3DEnabled: boolean;
  location: { latitude: number; longitude: number } | null;
  locationSource: UserLocationSource;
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
    locationSource: UserLocationSource;
    isLocationFallback: boolean;
    requestLocationPermission: () => void;
    onGrantTutorialReward: (grant: { dobri: number; xp: number }) => Promise<void>;
    onCreatureSpawn: (spawn: SpawnedCreature) => void;
    bindTutorialCareComplete: (handler: (() => void) | undefined) => void;
    bindTutorialNeedFeed: (handler: (() => boolean) | undefined) => void;
    resetTutorialRuntimeState: () => void;
    completeTutorialRuntimeState: () => void;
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
