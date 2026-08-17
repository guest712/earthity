import type { RefObject } from 'react';
import type MapView from 'react-native-maps';
import type { Region } from 'react-native-maps';
import type { StyleProp, ViewStyle } from 'react-native';

import { DEFAULT_AVATAR_ID, getAvatarById } from '../../features/profile/avatar.constants';
import type { ARObject } from '../../components/map/mapAR.types';
import { LANGS } from '../i18n/i18n';
import type { CareDiaryEntry, Creature, EnergySave, LanguageCode } from '../shared/types';
import { buildHomeScreenHeaderViewModel } from './buildHomeScreenHeaderViewModel';
import { buildHomeScreenStoryViewModel } from './buildHomeScreenStoryViewModel';
import type {
  HomeScreenDevToolsViewModel,
  HomeScreenMapViewModel,
  UseHomeScreenResult,
} from './useHomeScreen.types';
import type { useAnimonStoryQuest } from './useAnimonStoryQuest';
import type { useBumblebeeStoryQuest } from './useBumblebeeStoryQuest';
import type { useCleanupSpotsMap } from './useCleanupSpotsMap';
import type { useHomeMapLayerProps } from './useHomeMapLayerProps';
import type { useOiledCrowStoryQuest } from './useOiledCrowStoryQuest';
import type { useWhiteFoxStoryQuest } from './useWhiteFoxStoryQuest';
import type { useFirstAnomalyQuest } from './useFirstAnomalyQuest';

type StoryQuestBundle = {
  firstAnomalyQuest: ReturnType<typeof useFirstAnomalyQuest>;
  whiteFoxQuest: ReturnType<typeof useWhiteFoxStoryQuest>;
  bumblebeeQuest: ReturnType<typeof useBumblebeeStoryQuest>;
  animonQuest: ReturnType<typeof useAnimonStoryQuest>;
  oiledCrowQuest: ReturnType<typeof useOiledCrowStoryQuest>;
};

export type BuildHomeScreenMainViewModelInput = {
  lang: LanguageCode;
  openLanguagePicker: () => void;
  xp: number;
  avatar: string;
  streak: number;
  dobri: number;
  deeds: number;
  energy: EnergySave;
  rewardAnimStyle: StyleProp<ViewStyle>;
  buildDevToolsViewModel: (quests: StoryQuestBundle) => HomeScreenDevToolsViewModel;
  quests: StoryQuestBundle;
  selectedCreature: Creature | null;
  careDiary: CareDiaryEntry[];
  resourcesWater: number;
  feedCount: number;
  isFeeding: boolean;
  feedingProgress: number;
  breathStyle: StyleProp<ViewStyle>;
  creatureCooldowns: Record<string, number>;
  onPressCreatureAction: () => void;
  onCloseCreaturePopup: () => void;
  map: {
    mapRef: RefObject<MapView | null>;
    mapTileStyle: HomeScreenMapViewModel['mapTileStyle'];
    mapMode: HomeScreenMapViewModel['mapMode'];
    mapEngine: HomeScreenMapViewModel['mapEngine'];
    deviceHeading: HomeScreenMapViewModel['deviceHeading'];
    isAutoCompassCurrentModeEnabled: boolean;
    autoCompass2DEnabled: boolean;
    autoCompass3DEnabled: boolean;
    location: HomeScreenMapViewModel['location'];
    locationSource: HomeScreenMapViewModel['locationSource'];
    homeMapLayerProps: ReturnType<typeof useHomeMapLayerProps>;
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
    resourceStrip: HomeScreenMapViewModel['resourceStrip'];
  };
  cleanupSpotsMap: ReturnType<typeof useCleanupSpotsMap>;
  dropToast: { msg: string } | null;
  dropToastStyle: StyleProp<ViewStyle>;
};

export function buildHomeScreenMainViewModel(
  input: BuildHomeScreenMainViewModelInput
): NonNullable<UseHomeScreenResult['main']> {
  const t = LANGS[input.lang];
  const currentAvatar = getAvatarById(input.avatar) ?? getAvatarById(DEFAULT_AVATAR_ID)!;

  return {
    t,
    lang: input.lang,
    openLanguagePicker: input.openLanguagePicker,
    header: buildHomeScreenHeaderViewModel({
      lang: input.lang,
      xp: input.xp,
      streak: input.streak,
      dobri: input.dobri,
      deeds: input.deeds,
      energy: input.energy,
      t,
      rewardAnimStyle: input.rewardAnimStyle,
    }),
    devTools: input.buildDevToolsViewModel(input.quests),
    creature: input.selectedCreature
      ? {
          selectedCreature: input.selectedCreature,
          lang: input.lang,
          careInteractions:
            input.careDiary.find((e) => e.creatureId === input.selectedCreature!.id)?.interactions ??
            0,
          waterLevel: input.resourcesWater,
          feedCount: input.feedCount,
          isFeeding: input.isFeeding,
          feedingProgress: input.feedingProgress,
          breathStyle: input.breathStyle,
          creatureCooldowns: input.creatureCooldowns,
          onPressAction: input.onPressCreatureAction,
          onClose: input.onCloseCreaturePopup,
        }
      : null,
    map: {
      mapRef: input.map.mapRef,
      mapTileStyle: input.map.mapTileStyle,
      mapMode: input.map.mapMode,
      mapEngine: input.map.mapEngine,
      deviceHeading: input.map.deviceHeading,
      isAutoCompassCurrentModeEnabled: input.map.isAutoCompassCurrentModeEnabled,
      autoCompass2DEnabled: input.map.autoCompass2DEnabled,
      autoCompass3DEnabled: input.map.autoCompass3DEnabled,
      location: input.map.location,
      locationSource: input.map.locationSource,
      userAvatarSource: currentAvatar.markerImage,
      userAvatarId: input.avatar,
      homeMapLayerProps: input.map.homeMapLayerProps,
      onSelectStandardMap: input.map.onSelectStandardMap,
      onSelectSatelliteMap: input.map.onSelectSatelliteMap,
      onToggle2D3D: input.map.onToggle2D3D,
      onToggleAutoCompass: input.map.onToggleAutoCompass,
      onRecenter: input.map.onRecenter,
      mapRegionTickRef: input.map.mapRegionTickRef,
      mapRegion: input.map.mapRegion,
      mapArObjects: input.map.mapArObjects,
      arCreatureSpawnIds: input.map.arCreatureSpawnIds,
      mapCameraHeadingRef: input.map.mapCameraHeadingRef,
      hideUserMarker: input.map.hideUserMarker,
      onMapRegionChange: input.map.onMapRegionChange,
      onMapRegionChangeComplete: input.map.onMapRegionChangeComplete,
      onMapLayoutReady: input.map.onMapLayoutReady,
      resourceStrip: input.map.resourceStrip,
      mapSectionProps: {
        onPressReportCleanup: input.cleanupSpotsMap.onPressReportTrash,
        isCleanupSubmitting: input.cleanupSpotsMap.isCleanupSubmitting,
        cleanupPlacementMode: input.cleanupSpotsMap.cleanupPlacementMode,
        cleanupPlacementHint: t.cleanupPlacementHint,
        cleanupDraftReady: input.cleanupSpotsMap.cleanupDraftCoordinate != null,
        cleanupDraftKind: input.cleanupSpotsMap.cleanupDraftKind,
        cleanupDraftNote: input.cleanupSpotsMap.cleanupDraftNote,
        onChangeCleanupDraftKind: input.cleanupSpotsMap.setCleanupDraftKind,
        onChangeCleanupDraftNote: input.cleanupSpotsMap.setCleanupDraftNote,
        placementT: t,
        onMapPressPlacement: input.cleanupSpotsMap.onMapPressPlacement,
        onConfirmPlacement: input.cleanupSpotsMap.confirmPlacementDraft,
        onCancelPlacement: input.cleanupSpotsMap.cancelPlacementMode,
      },
    },
    cleanup: input.cleanupSpotsMap.selectedCleanupSpot
      ? {
          selectedSpot: input.cleanupSpotsMap.selectedCleanupSpot,
          currentUserId: input.cleanupSpotsMap.currentUserId,
          isSubmitting: input.cleanupSpotsMap.isCleanupSubmitting,
          onClose: input.cleanupSpotsMap.dismissCleanupSpot,
          onMarkCleaned: input.cleanupSpotsMap.markSelectedCleanupCleaned,
          onDeleteOwn: input.cleanupSpotsMap.deleteSelectedOwnCleanupSpot,
          onAcknowledgeOwnerCleanup: input.cleanupSpotsMap.acknowledgeSelectedOwnerCleanup,
        }
      : null,
    dropToast: input.dropToast
      ? {
          msg: input.dropToast.msg,
          style: input.dropToastStyle,
          prefix: t.dropToastPrefix,
        }
      : null,
    story: buildHomeScreenStoryViewModel(input.quests),
  };
}
