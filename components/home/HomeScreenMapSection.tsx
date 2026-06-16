import React, { type RefObject, useCallback, useMemo } from 'react';
import type { ImageRequireSource, ImageURISource } from 'react-native';
import { Platform, ScrollView, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import type MapView from 'react-native-maps';
import type { MapPressEvent, Region } from 'react-native-maps';

import type { CleanupSpotKind } from '../../features/cleanupSpots/cleanupSpot.types';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';
import type { ARObject } from '../map/mapAR.types';
import MapARSceneGate from '../map/MapARSceneGate';
import WorldMap from '../map/WorldMap';
import HomeMapControls from './HomeMapControls';
import HomeResourceStrip, { type HomeResourceStripProps } from './HomeResourceStrip';
import MapActiveBuffsOverlay from './MapActiveBuffsOverlay';
import HomeMapLayer, { type HomeMapLayerProps } from './HomeMapLayer';
import CleanupPlacementPanel from './CleanupPlacementPanel';
import StoryHintBanner from '../story/StoryHintBanner';
import { mapRegionForCoordinate } from '../../lib/map/mapCameraConstants';
import { homeScreenStyles as styles, HOME_MAP_CHROME_PADDING } from './homeScreen.styles';

const HOME_MAP_HEIGHT_MIN = 284;
const HOME_MAP_HEIGHT_MAX = 400;
const HOME_MAP_SCREEN_FRACTION = 0.42;

export type HomeScreenMapSectionProps = {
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
  storyHintText?: string | null;
  storyNudgeText?: string | null;
  onSelectStandardMap: () => void;
  onSelectSatelliteMap: () => void;
  onToggle2D3D: () => void;
  onToggleAutoCompass: () => void;
  onRecenter: () => void;
  resourceStrip: Omit<HomeResourceStripProps, 'style'>;
  mapRegionTickRef: RefObject<number>;
  mapRegion?: Region | null;
  mapArObjects: ARObject[];
  /** Spawn ids with creature GLB in `mapArObjects` (excludes player). */
  arCreatureSpawnIds?: readonly string[];
  /** Map camera bearing — overlay model yaw is relative to this. */
  mapCameraHeadingRef?: React.RefObject<number>;
  /** Hide custom 2D avatar marker (used when 3D player is rendered through `MapARScene`). */
  hideUserMarker?: boolean;
  /** High-frequency, fires during pan/zoom gestures — keep it cheap (ref bump, no setState). */
  onMapRegionChange?: (region: Region) => void;
  onMapRegionChangeComplete: (region: Region) => void;
  onMapLayoutReady: () => void;
  onPressReportCleanup: () => void;
  isCleanupSubmitting: boolean;
  cleanupPlacementMode: boolean;
  cleanupPlacementHint: string;
  cleanupDraftReady: boolean;
  cleanupDraftKind: CleanupSpotKind;
  cleanupDraftNote: string;
  onChangeCleanupDraftKind: (kind: CleanupSpotKind) => void;
  onChangeCleanupDraftNote: (note: string) => void;
  placementT: LocaleStrings;
  onMapPressPlacement: (coord: { latitude: number; longitude: number }) => void;
  onConfirmPlacement: () => void;
  onCancelPlacement: () => void;
};

export default function HomeScreenMapSection(props: HomeScreenMapSectionProps) {
  const {
    mapRef,
    mapTileStyle,
    mapMode,
    isAutoCompassCurrentModeEnabled,
    autoCompass2DEnabled,
    autoCompass3DEnabled,
    location,
    userAvatarSource,
    userAvatarId,
    homeMapLayerProps,
    onSelectStandardMap,
    onSelectSatelliteMap,
    onToggle2D3D,
    onToggleAutoCompass,
    onRecenter,
    resourceStrip,
    mapRegionTickRef,
    mapRegion,
    mapArObjects,
    arCreatureSpawnIds,
    mapCameraHeadingRef,
    hideUserMarker,
    onMapRegionChange,
    onMapRegionChangeComplete,
    onMapLayoutReady,
    onPressReportCleanup,
    isCleanupSubmitting,
    cleanupPlacementMode,
    cleanupPlacementHint,
    cleanupDraftReady,
    cleanupDraftKind,
    cleanupDraftNote,
    onChangeCleanupDraftKind,
    onChangeCleanupDraftNote,
    placementT,
    onMapPressPlacement,
    onConfirmPlacement,
    onCancelPlacement,
    storyHintText,
    storyNudgeText,
  } = props;

  const handleMapPress = useCallback(
    (event: MapPressEvent) => {
      if (!cleanupPlacementMode) return;
      const { coordinate } = event.nativeEvent;
      onMapPressPlacement(coordinate);
    },
    [cleanupPlacementMode, onMapPressPlacement]
  );

  const { height: windowHeight } = useWindowDimensions();
  const mapHeight = useMemo(() => {
    const fromScreen = Math.round(windowHeight * HOME_MAP_SCREEN_FRACTION);
    return Math.min(HOME_MAP_HEIGHT_MAX, Math.max(HOME_MAP_HEIGHT_MIN, fromScreen));
  }, [windowHeight]);

  const initialRegion = useMemo(
    () =>
      location
        ? mapRegionForCoordinate(location.latitude, location.longitude)
        : null,
    [location?.latitude, location?.longitude]
  );

  return (
    <>
      <HomeMapControls
        mapTileStyle={mapTileStyle}
        mapMode={mapMode}
        isAutoCompassCurrentModeEnabled={isAutoCompassCurrentModeEnabled}
        autoCompass2DEnabled={autoCompass2DEnabled}
        autoCompass3DEnabled={autoCompass3DEnabled}
        hasLocation={location != null}
        onSelectStandardMap={onSelectStandardMap}
        onSelectSatelliteMap={onSelectSatelliteMap}
        onToggle2D3D={onToggle2D3D}
        onToggleAutoCompass={onToggleAutoCompass}
        onRecenter={onRecenter}
      />

      <View
        style={[styles.mapWrapper, { height: mapHeight }]}
        onLayout={onMapLayoutReady}
      >
        {initialRegion ? (
          <WorldMap
            ref={mapRef}
            style={styles.mapInner}
            initialRegion={initialRegion}
            mapTileStyle={mapTileStyle}
            mapChromePadding={HOME_MAP_CHROME_PADDING}
            userLocation={location}
            userAvatarSource={userAvatarSource}
            userAvatarId={userAvatarId}
            hideUserMarker={hideUserMarker}
            onRegionChange={onMapRegionChange}
            onRegionChangeComplete={onMapRegionChangeComplete}
            onMapReady={onMapLayoutReady}
            onPress={cleanupPlacementMode ? handleMapPress : undefined}
          >
            <HomeMapLayer {...homeMapLayerProps} arCreatureSpawnIds={arCreatureSpawnIds} />
          </WorldMap>
        ) : (
          <View style={styles.mapInner} />
        )}
        {storyHintText ? <StoryHintBanner text={storyHintText} /> : null}
        {storyNudgeText ? (
          <View style={styles.storyNudgeBanner} pointerEvents="none">
            <Text style={styles.storyNudgeText}>{storyNudgeText}</Text>
          </View>
        ) : null}
        {cleanupPlacementMode ? (
          <View style={styles.cleanupPlacementBanner} pointerEvents="box-none">
            <Text style={styles.cleanupPlacementBannerText}>{cleanupPlacementHint}</Text>
            <View style={styles.cleanupPlacementActions}>
              <TouchableOpacity
                style={styles.cleanupPlacementActionBtn}
                onPress={onCancelPlacement}
                disabled={isCleanupSubmitting}
              >
                <Text style={styles.cleanupPlacementCancelText}>✕</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
        {cleanupPlacementMode && cleanupDraftReady ? (
          <CleanupPlacementPanel
            t={placementT}
            kind={cleanupDraftKind}
            note={cleanupDraftNote}
            isSubmitting={isCleanupSubmitting}
            onChangeKind={onChangeCleanupDraftKind}
            onChangeNote={onChangeCleanupDraftNote}
            onSubmit={onConfirmPlacement}
            onCancel={onCancelPlacement}
          />
        ) : null}
        {mapArObjects.length > 0 ? (
          <MapARSceneGate
            mapRef={mapRef}
            objects={mapArObjects}
            mapMode={mapMode}
            mapRegion={mapRegion}
            regionTickRef={mapRegionTickRef}
            mapCameraHeadingRef={mapCameraHeadingRef}
          />
        ) : null}
        <MapActiveBuffsOverlay />
        <TouchableOpacity
          style={[
            styles.cleanupReportBtn,
            cleanupPlacementMode && styles.cleanupReportBtnActive,
          ]}
          onPress={onPressReportCleanup}
          disabled={isCleanupSubmitting}
          activeOpacity={0.85}
        >
          <Text style={styles.cleanupReportBtnText}>📍</Text>
        </TouchableOpacity>
        <View
          style={[styles.mapResourceOverlay, Platform.OS === 'android' && { elevation: 8 }]}
          pointerEvents="box-none"
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            style={styles.mapResourceOverlayScroll}
            contentContainerStyle={styles.mapResourceOverlayScrollContent}
          >
            <View style={styles.mapResourcesChipsShell}>
              <HomeResourceStrip {...resourceStrip} style={styles.resourcesStripOnMap} />
            </View>
          </ScrollView>
        </View>
      </View>
    </>
  );
}
