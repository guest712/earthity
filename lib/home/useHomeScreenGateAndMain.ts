import { useMemo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type { useAppLanguage } from '../i18n/LanguageContext';
import type { LanguageCode } from '../shared/types';
import { buildHomeScreenMainViewModel } from './buildHomeScreenMainViewModel';
import { computeHomeScreenGate } from './computeHomeScreenGate';
import type { useHomeRewardFeedback } from './useHomeRewardFeedback';
import type { HomeScreenMapStack } from './useHomeScreenMapStack';
import type { useHomeScreenCoreState } from './useHomeScreenCoreState';
import type { useHomeScreenRuntime } from './useHomeScreenRuntime';
import type { UseHomeScreenResult } from './useHomeScreen.types';
import type { useCreatureSystem } from '../../features/creatures/creature.hook';
import type { UserLocationSource } from '../../features/location/useLocationState';
import type { EnergySave } from '../shared/types';

export function useHomeScreenGateAndMain(input: {
  lang: LanguageCode | null;
  onboarded: boolean;
  core: ReturnType<typeof useHomeScreenCoreState>;
  openLanguagePicker: ReturnType<typeof useAppLanguage>['openLanguagePicker'];
  mapStack: HomeScreenMapStack;
  location: { latitude: number; longitude: number } | null;
  locationSource: UserLocationSource;
  heading: number | null;
  runtime: ReturnType<typeof useHomeScreenRuntime>;
  rewardAnimStyle: StyleProp<ViewStyle>;
  resourcesWater: number;
  feedCount: number;
  creature: Pick<ReturnType<typeof useCreatureSystem>, 'creatureCooldowns' | 'isFeeding' | 'feedingProgress'>;
  breathStyle: StyleProp<ViewStyle>;
  dropToast: ReturnType<typeof useHomeRewardFeedback>['dropToast'];
  dropToastStyle: StyleProp<ViewStyle>;
  energy: EnergySave;
}) {
  const { mapState, camera, mapCallbacks, devToolsState, isAutoCompassCurrentModeEnabled } =
    input.mapStack;
  const { autoCompass2DEnabled, autoCompass3DEnabled, onToggleAutoCompass, playerArEnabled } =
    devToolsState;

  const gate = useMemo(
    () =>
      computeHomeScreenGate({
        lang: input.lang,
        onboarded: input.onboarded,
        welcomeVideoSeen: input.core.welcomeVideoSeen,
        starterAvatarChosen: input.core.starterAvatarChosen,
      }),
    [input.core.starterAvatarChosen, input.core.welcomeVideoSeen, input.lang, input.onboarded]
  );

  const main = useMemo((): UseHomeScreenResult['main'] => {
    if (gate !== 'main' || !input.lang) return null;

    return buildHomeScreenMainViewModel({
      lang: input.lang,
      openLanguagePicker: input.openLanguagePicker,
      xp: input.core.xp,
      avatar: input.core.avatar,
      streak: input.core.streak,
      dobri: input.core.dobri,
      deeds: input.core.deeds,
      energy: input.energy,
      rewardAnimStyle: input.rewardAnimStyle,
      buildDevToolsViewModel: input.runtime.buildDevToolsViewModel,
      quests: {
        firstAnomalyQuest: input.runtime.firstAnomalyQuest,
        whiteFoxQuest: input.runtime.whiteFoxQuest,
        bumblebeeQuest: input.runtime.bumblebeeQuest,
        animonQuest: input.runtime.animonQuest,
        oiledCrowQuest: input.runtime.oiledCrowQuest,
      },
      selectedCreature: input.core.selectedCreature,
      careDiary: input.core.careDiary,
      resourcesWater: input.resourcesWater,
      feedCount: input.feedCount,
      isFeeding: input.creature.isFeeding,
      feedingProgress: input.creature.feedingProgress,
      breathStyle: input.breathStyle,
      creatureCooldowns: input.creature.creatureCooldowns,
      onPressCreatureAction: input.runtime.onPressCreatureAction,
      onCloseCreaturePopup: input.runtime.onCloseCreaturePopup,
      map: {
        mapRef: mapState.mapRef,
        mapTileStyle: mapState.mapTileStyle,
        mapMode: mapState.mapMode,
        mapEngine: devToolsState.mapEngine,
        deviceHeading: input.heading,
        isAutoCompassCurrentModeEnabled,
        autoCompass2DEnabled,
        autoCompass3DEnabled,
        location: input.location,
        locationSource: input.locationSource,
        homeMapLayerProps: input.runtime.homeMapLayerProps,
        onSelectStandardMap: () => mapState.setMapTileStyle('standard'),
        onSelectSatelliteMap: () => mapState.setMapTileStyle('satellite'),
        onToggle2D3D: () =>
          mapState.setMapMode((prev) => (prev === '2D' ? '3D_Tilt' : '2D')),
        onToggleAutoCompass: () => onToggleAutoCompass(mapState.mapMode),
        onRecenter: camera.recenterOnUser,
        mapRegionTickRef: mapState.mapRegionTickRef,
        mapRegion: mapState.mapRegionSnapshot,
        mapArObjects: input.runtime.mapArObjects,
        arCreatureSpawnIds: input.runtime.arCreatureSpawnIds,
        mapCameraHeadingRef: camera.mapCameraHeadingRef,
        hideUserMarker: playerArEnabled && mapState.mapMode === '3D_Tilt',
        onMapRegionChange: mapCallbacks.bumpMapProjection,
        onMapRegionChangeComplete: mapCallbacks.onMapRegionChangeComplete,
        onMapLayoutReady: mapCallbacks.onMapLayoutReady,
        resourceStrip: input.runtime.resourceStrip,
      },
      cleanupSpotsMap: input.runtime.cleanupSpotsMap,
      dropToast: input.dropToast,
      dropToastStyle: input.dropToastStyle,
    });
  }, [
    gate,
    input.lang,
    input.openLanguagePicker,
    input.core.xp,
    input.core.avatar,
    input.core.streak,
    input.core.dobri,
    input.core.deeds,
    input.energy,
    input.core.selectedCreature,
    input.core.careDiary,
    input.rewardAnimStyle,
    input.runtime.buildDevToolsViewModel,
    input.runtime.firstAnomalyQuest,
    input.runtime.whiteFoxQuest,
    input.runtime.bumblebeeQuest,
    input.runtime.animonQuest,
    input.runtime.oiledCrowQuest,
    input.runtime.onPressCreatureAction,
    input.runtime.onCloseCreaturePopup,
    input.runtime.homeMapLayerProps,
    input.runtime.mapArObjects,
    input.runtime.arCreatureSpawnIds,
    input.runtime.resourceStrip,
    input.runtime.cleanupSpotsMap,
    input.resourcesWater,
    input.feedCount,
    input.creature.isFeeding,
    input.creature.feedingProgress,
    input.breathStyle,
    input.creature.creatureCooldowns,
    mapState,
    isAutoCompassCurrentModeEnabled,
    autoCompass2DEnabled,
    autoCompass3DEnabled,
    input.location,
    input.locationSource,
    input.heading,
    onToggleAutoCompass,
    camera.recenterOnUser,
    camera.mapCameraHeadingRef,
    playerArEnabled,
    devToolsState.mapEngine,
    mapCallbacks.bumpMapProjection,
    mapCallbacks.onMapRegionChangeComplete,
    mapCallbacks.onMapLayoutReady,
    input.dropToast,
    input.dropToastStyle,
  ]);

  return { gate, main };
}
