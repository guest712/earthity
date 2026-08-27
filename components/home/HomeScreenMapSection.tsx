import React, {
  type RefObject,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ImageRequireSource, ImageURISource } from 'react-native';
import {
  Linking,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import type MapView from 'react-native-maps';
import type { MapPressEvent, Region } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { CleanupSpotKind } from '../../features/cleanupSpots/cleanupSpot.types';
import type { LocaleStrings } from '../../lib/i18n/locale-strings';
import type { ARObject } from '../map/mapAR.types';
import type { UserLocationSource } from '../../features/location/useLocationState';
import MapARSceneGate from '../map/MapARSceneGate';
import WorldMap from '../map/WorldMap';
import HomeMapControls from './HomeMapControls';
import HomeResourceStrip, { type HomeResourceStripProps } from './HomeResourceStrip';
import MapActiveBuffsOverlay from './MapActiveBuffsOverlay';
import HomeMapLayer, { type HomeMapLayerProps } from './HomeMapLayer';
import CleanupPlacementPanel from './CleanupPlacementPanel';
import StoryHintBanner from '../story/StoryHintBanner';
import { mapRegionForCoordinate } from '../../lib/map/mapCameraConstants';
import { mapStyleForSolarCycle } from '../../lib/map/solarMapStyle';
import { useSolarCycle } from '../../lib/world/useSolarCycle';
import { useRegionalWeather } from '../../lib/world/useRegionalWeather';
import { appToast } from '../../lib/ui/appAlert';
import {
  applySolarPreview,
  type SolarPreviewMode,
} from '../../lib/world/solarCycle';
import {
  applyWeatherPreview,
  applyWeatherToSolarCycle,
  type WeatherPreviewMode,
} from '../../lib/world/regionalWeather';
import MapAtmosphereOverlay from '../map/MapAtmosphereOverlay';
import EarthityMapLibreGate from '../map/EarthityMapLibreGate';
import type { MapLibreProjectionAdapter } from '../map/earthityMapLibreProps';
import EarthityLoadingLoop from '../loading/EarthityLoadingLoop';
import { homeScreenStyles as styles, HOME_MAP_CHROME_PADDING } from './homeScreen.styles';

export type HomeScreenMapSectionProps = {
  hud?: ReactNode;
  mapRef: RefObject<MapView | null>;
  mapTileStyle: 'standard' | 'satellite';
  mapMode: '2D' | '3D_Tilt';
  mapEngine: 'google' | 'maplibre';
  solarPreviewMode?: SolarPreviewMode;
  weatherPreviewMode?: WeatherPreviewMode;
  deviceHeading: number | null;
  isAutoCompassCurrentModeEnabled: boolean;
  autoCompass2DEnabled: boolean;
  autoCompass3DEnabled: boolean;
  location: { latitude: number; longitude: number } | null;
  locationSource: UserLocationSource;
  userAvatarSource: ImageRequireSource | ImageURISource;
  userAvatarId: string;
  homeMapLayerProps: HomeMapLayerProps;
  storyHintText?: string | null;
  storyNudgeText?: string | null;
  showMapControls?: boolean;
  showResourceStrip?: boolean;
  showCreateQuest?: boolean;
  showActiveBuffs?: boolean;
  isObscured?: boolean;
  /** A full-screen scene (home) covers the map completely — idle everything. */
  isCovered?: boolean;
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
  const insets = useSafeAreaInsets();
  const {
    hud,
    mapRef,
    mapTileStyle,
    mapMode,
    mapEngine,
    solarPreviewMode = 'real',
    weatherPreviewMode = 'real',
    deviceHeading,
    isAutoCompassCurrentModeEnabled,
    autoCompass2DEnabled,
    autoCompass3DEnabled,
    location,
    locationSource,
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
    showMapControls = true,
    showResourceStrip = true,
    showCreateQuest = true,
    showActiveBuffs = true,
    isObscured = false,
    isCovered = false,
  } = props;

  const handleMapPress = useCallback(
    (event: MapPressEvent) => {
      if (!cleanupPlacementMode) return;
      const { coordinate } = event.nativeEvent;
      onMapPressPlacement(coordinate);
    },
    [cleanupPlacementMode, onMapPressPlacement]
  );

  const hasLocation = location != null;
  const [mapRenderPhase, setMapRenderPhase] = useState<0 | 1 | 2>(0);
  const liveSolarCycle = useSolarCycle(location?.latitude, location?.longitude);
  const astronomicalCycle = useMemo(
    () => applySolarPreview(liveSolarCycle, solarPreviewMode),
    [liveSolarCycle, solarPreviewMode]
  );
  const liveWeather = useRegionalWeather(location?.latitude, location?.longitude);
  const weather = useMemo(
    () => applyWeatherPreview(liveWeather, weatherPreviewMode),
    [liveWeather, weatherPreviewMode]
  );
  const solarCycle = useMemo(
    () => applyWeatherToSolarCycle(astronomicalCycle, weather),
    [astronomicalCycle, weather]
  );
  const solarMapStyle = useMemo(() => mapStyleForSolarCycle(solarCycle), [solarCycle]);
  const [cameraHeadingDeg, setCameraHeadingDeg] = useState(0);
  const [mapLibreRecenterTick, setMapLibreRecenterTick] = useState(0);
  const mapLibreProjectionRef = useRef<MapLibreProjectionAdapter | null>(null);

  const handleCameraHeadingChange = useCallback(
    (heading: number) => {
      if (!Number.isFinite(heading)) return;
      const normalizedHeading = ((heading % 360) + 360) % 360;
      if (mapCameraHeadingRef) mapCameraHeadingRef.current = normalizedHeading;
      setCameraHeadingDeg((previousHeading) => {
        const shortestDelta =
          ((normalizedHeading - previousHeading + 540) % 360) - 180;
        return Math.abs(shortestDelta) >= 0.5
          ? normalizedHeading
          : previousHeading;
      });
    },
    [mapCameraHeadingRef]
  );

  useEffect(() => {
    if (isObscured) return;
    const syncHeading = () => {
      const heading = mapCameraHeadingRef?.current;
      if (typeof heading === 'number' && Number.isFinite(heading)) {
        setCameraHeadingDeg((prev) => (Math.abs(prev - heading) > 1.5 ? heading : prev));
      }
    };
    syncHeading();
    const id = setInterval(syncHeading, 800);
    return () => clearInterval(id);
  }, [isObscured, mapCameraHeadingRef]);

  useEffect(() => {
    if (!hasLocation) return;
    const gameplayTimer = setTimeout(() => setMapRenderPhase(1), 120);
    const richTimer = setTimeout(() => setMapRenderPhase(2), 650);
    return () => {
      clearTimeout(gameplayTimer);
      clearTimeout(richTimer);
    };
  }, [hasLocation]);

  const initialRegion = useMemo(
    () =>
      location
        ? mapRegionForCoordinate(location.latitude, location.longitude)
        : null,
    [location]
  );

  return (
    <View style={styles.mapShell}>
      <View
        style={[
          styles.mapWrapper,
          { backgroundColor: `rgb(${solarCycle.colors.skyTop.join(',')})` },
        ]}
        onLayout={onMapLayoutReady}
      >
        {initialRegion && location ? (
          mapEngine === 'maplibre' ? (
            <EarthityMapLibreGate
              location={location}
              userAvatarSource={userAvatarSource}
              userAvatarId={userAvatarId}
              mapMode={mapMode}
              deviceHeading={deviceHeading}
              autoCompass2DEnabled={autoCompass2DEnabled}
              autoCompass3DEnabled={autoCompass3DEnabled}
              solarCycle={solarCycle}
              weather={weather}
              homeMapLayerProps={homeMapLayerProps}
              arCreatureSpawnIds={mapMode === '3D_Tilt' ? arCreatureSpawnIds ?? [] : []}
              hideUserMarker={hideUserMarker ?? false}
              isObscured={isObscured}
              isCovered={isCovered}
              mapRenderPhase={mapRenderPhase}
              mapLatitudeDelta={mapRegion?.latitudeDelta ?? initialRegion.latitudeDelta}
              recenterTick={mapLibreRecenterTick}
              onMapReady={onMapLayoutReady}
              onRegionChange={() => onMapRegionChange?.(mapRegion ?? initialRegion)}
              onCameraHeadingChange={handleCameraHeadingChange}
              onRegionChangeComplete={onMapRegionChangeComplete}
              onMapPress={cleanupPlacementMode ? onMapPressPlacement : undefined}
              projectionRef={mapLibreProjectionRef}
            />
          ) : (
            <WorldMap
              ref={mapRef}
              style={styles.mapInner}
              initialRegion={initialRegion}
              mapTileStyle={mapTileStyle}
              customMapStyle={solarMapStyle}
              mapChromePadding={HOME_MAP_CHROME_PADDING}
              userLocation={location}
              userAvatarSource={userAvatarSource}
              userAvatarId={userAvatarId}
              hideUserMarker={hideUserMarker}
              isObscured={isObscured}
              onRegionChange={onMapRegionChange}
              onRegionChangeComplete={onMapRegionChangeComplete}
              onMapReady={onMapLayoutReady}
              onPress={cleanupPlacementMode ? handleMapPress : undefined}
            >
              <HomeMapLayer
                {...homeMapLayerProps}
                arCreatureSpawnIds={
                  mapMode === '3D_Tilt' ? arCreatureSpawnIds : []
                }
                mapRenderPhase={mapRenderPhase}
                mapLatitudeDelta={mapRegion?.latitudeDelta ?? initialRegion.latitudeDelta}
              />
            </WorldMap>
          )
        ) : (
          <View style={[styles.mapInner, styles.mapLoading]}>
            <EarthityLoadingLoop
              label={
                locationSource === 'denied'
                ? placementT.mapLocationDenied
                : locationSource === 'unavailable'
                  ? placementT.mapLocationUnavailable
                  : placementT.mapLocatingUser
              }
            />
          </View>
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
        {mapMode === '3D_Tilt' && mapArObjects.length > 0 ? (
          <MapARSceneGate
            mapRef={
              mapEngine === 'maplibre'
                ? (mapLibreProjectionRef as unknown as RefObject<MapView | null>)
                : mapRef
            }
            objects={mapArObjects}
            mapMode={mapMode}
            mapRegion={mapRegion}
            regionTickRef={mapRegionTickRef}
            mapCameraHeadingRef={mapCameraHeadingRef}
            paused={isObscured}
          />
        ) : null}
        {hasLocation && !isObscured ? (
          <MapAtmosphereOverlay
            cycle={solarCycle}
            weather={weather}
            mapMode={mapMode}
            cameraHeadingDeg={cameraHeadingDeg}
          />
        ) : null}
        {weather.source !== 'fallback' && !isCovered ? (
          <TouchableOpacity
            accessibilityRole="link"
            onPress={() => {
              void Linking.openURL('https://open-meteo.com/');
            }}
            style={[
              weatherStyles.attribution,
              { bottom: Math.max(5, insets.bottom + 3) },
            ]}
          >
            <Text style={weatherStyles.attributionText}>Weather: Open-Meteo</Text>
          </TouchableOpacity>
        ) : null}
        {!cleanupPlacementMode ? hud : null}
        {!cleanupPlacementMode && showMapControls ? (
          <HomeMapControls
            mapTileStyle={mapTileStyle}
            mapMode={mapMode}
            isAutoCompassCurrentModeEnabled={isAutoCompassCurrentModeEnabled}
            autoCompass2DEnabled={autoCompass2DEnabled}
            autoCompass3DEnabled={autoCompass3DEnabled}
            hasLocation={location != null}
            onSelectStandardMap={onSelectStandardMap}
            onSelectSatelliteMap={
              mapEngine === 'maplibre'
                ? () => appToast('Спутниковый источник для MapLibre ещё не подключён.')
                : onSelectSatelliteMap
            }
            onToggle2D3D={onToggle2D3D}
            onToggleAutoCompass={onToggleAutoCompass}
            onRecenter={
              mapEngine === 'maplibre'
                ? () => setMapLibreRecenterTick((tick) => tick + 1)
                : onRecenter
            }
          />
        ) : null}
        {showActiveBuffs && !isObscured ? <MapActiveBuffsOverlay /> : null}
        {!cleanupPlacementMode && showCreateQuest ? (
          <TouchableOpacity
            style={[
              styles.cleanupReportBtn,
              { bottom: Math.max(18, insets.bottom + 14) },
            ]}
            onPress={onPressReportCleanup}
            disabled={isCleanupSubmitting}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={placementT.cleanupReportBtn}
          >
            <Text style={styles.cleanupReportBtnIcon}>＋</Text>
            <Text style={styles.cleanupReportBtnText}>{placementT.cleanupReportBtn}</Text>
          </TouchableOpacity>
        ) : null}
        {!cleanupPlacementMode && showResourceStrip ? (
          <View
            style={[styles.mapResourceOverlay, Platform.OS === 'android' && { elevation: 8 }]}
            pointerEvents="box-none"
          >
            <HomeResourceStrip
              {...resourceStrip}
              collapsible
              style={styles.resourcesStripOnMap}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const weatherStyles = StyleSheet.create({
  attribution: {
    backgroundColor: 'rgba(5, 14, 10, 0.58)',
    borderRadius: 7,
    paddingHorizontal: 6,
    paddingVertical: 3,
    position: 'absolute',
    right: 7,
    zIndex: 18,
  },
  attributionText: {
    color: 'rgba(225, 241, 230, 0.78)',
    fontSize: 9,
    fontWeight: '600',
  },
});
