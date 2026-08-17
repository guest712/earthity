import { Dimensions, Platform } from 'react-native';
import MapView, {
  Circle,
  Marker,
  type MapPressEvent,
  type Region,
  type UserLocationChangeEvent,
} from 'react-native-maps';
import { forwardRef, ReactNode, useEffect, useRef, useState } from 'react';
import type { ImageRequireSource, ImageURISource, ViewStyle } from 'react-native';

import { MAP_LAYER_Z_INDEX } from '../../lib/map/mapMarker.constants';
import { CALM_STANDARD_MAP_STYLE } from '../../lib/map/calmMapStyle';
import type { MapStyleElement } from 'react-native-maps';
import {
  MAP_MAX_GAMEPLAY_ZOOM,
  MAP_MIN_GAMEPLAY_ZOOM,
} from '../../lib/map/mapCameraConstants';

/**
 * Читаемость слоёв (спокойный базовый вид): 1) игрок / выбранное существо и круг дистанции —
 * всегда на переднем плане; 2) активные ресурсы и квесты; 3) базовые POI/подписи карты —
 * приглушены через `customMapStyle` в режиме standard; 4) спутник без стилизации тайлов.
 */

export type WorldMapChromePadding = { top: number; right: number; bottom: number; left: number };

/**
 * Map marker strategy:
 *
 * AVATAR — pre-rendered density-aware PNG through native `Marker.image`.
 * PULSE — native map circles, not a custom marker view. This avoids Android's
 * unreliable custom-view-to-bitmap capture path.
 */
type Props = {
  /** Initial viewport only; do not pass changing coordinates here or the map will fight user pan/zoom. */
  initialRegion: any;
  mapTileStyle: 'standard' | 'satellite';
  /** Optional solar-cycle restyle; falls back to the calm daylight palette. */
  customMapStyle?: MapStyleElement[];
  userLocation?: { latitude: number; longitude: number } | null;
  userAvatarSource?: ImageRequireSource | ImageURISource;
  userAvatarId?: string;
  /**
   * When true: omit the custom 2D avatar `Marker`.
   * The native location dot stays enabled as a permanent rendering fallback.
   */
  hideUserMarker?: boolean;
  /** Override default style. Pass `{ flex: 1 }` when wrapping in a sized container. */
  style?: ViewStyle;
  /** Fires on every region delta during pan/zoom (high-frequency). */
  onRegionChange?: (region: Region) => void;
  /** Fires once when pan/zoom settles (low-frequency, exact). */
  onRegionChangeComplete?: (region: Region) => void;
  /** Fires when the native map finishes layout (helps AR overlay call `pointForCoordinate` reliably). */
  onMapReady?: () => void;
  onPress?: (event: MapPressEvent) => void;
  /**
   * Отступы для системных элементов карты (лого Google, компас, кнопка «моё местоположение»)
   * и согласования с HUD поверх `MapView`.
   */
  mapChromePadding?: WorldMapChromePadding;
  /** A full-screen overlay hides the map: stop the marker animation loops. */
  isObscured?: boolean;
  children?: ReactNode;
};

const PLAYER_RIPPLE_DURATION_MS = 2800;
const PLAYER_RIPPLE_FRAME_MS = 60;
const PLAYER_AURA_RADIUS_DP = 27;
const PLAYER_RIPPLE_MIN_RADIUS_DP = 25;
const PLAYER_RIPPLE_MAX_RADIUS_DP = 112;
const PLAYER_RIPPLE_COLORS = [
  [94, 232, 255],
  [126, 232, 150],
  [192, 132, 252],
] as const;

function rgba(color: readonly [number, number, number], alpha: number) {
  return `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha.toFixed(3)})`;
}

function PlayerLocationPulse({
  coordinate,
  metersPerDp,
  paused,
}: {
  coordinate: { latitude: number; longitude: number };
  metersPerDp: number;
  paused?: boolean;
}) {
  const startedAtRef = useRef(Date.now());
  const [frameAt, setFrameAt] = useState(startedAtRef.current);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => setFrameAt(Date.now()), PLAYER_RIPPLE_FRAME_MS);
    return () => clearInterval(timer);
  }, [paused]);

  const elapsed = frameAt - startedAtRef.current;

  return (
    <>
      <Circle
        center={coordinate}
        radius={PLAYER_AURA_RADIUS_DP * metersPerDp}
        fillColor="rgba(71, 218, 184, 0.12)"
        strokeColor="rgba(94, 232, 255, 0.34)"
        strokeWidth={1}
        zIndex={MAP_LAYER_Z_INDEX.playerPulse}
      />
      {PLAYER_RIPPLE_COLORS.map((color, index) => {
        const phase =
          ((elapsed / PLAYER_RIPPLE_DURATION_MS + index / PLAYER_RIPPLE_COLORS.length) % 1 + 1) %
          1;
        const radiusDp =
          PLAYER_RIPPLE_MIN_RADIUS_DP +
          (PLAYER_RIPPLE_MAX_RADIUS_DP - PLAYER_RIPPLE_MIN_RADIUS_DP) * phase;
        const alpha = Math.max(0, 1 - phase) * (0.82 - index * 0.1);

        return (
          <Circle
            key={index}
            center={coordinate}
            radius={radiusDp * metersPerDp}
            fillColor="rgba(0, 0, 0, 0)"
            strokeColor={rgba(color, alpha)}
            strokeWidth={phase < 0.72 ? 2 : 1}
            zIndex={MAP_LAYER_Z_INDEX.playerPulse}
          />
        );
      })}
    </>
  );
}

// ─── component ──────────────────────────────────────────────────────────────

const WorldMap = forwardRef<MapView, Props>(function WorldMap(
  {
    initialRegion,
    mapTileStyle,
    customMapStyle,
    userLocation,
    userAvatarSource,
    userAvatarId,
    hideUserMarker,
    style,
    onRegionChange,
    onRegionChangeComplete,
    onMapReady,
    onPress,
    mapChromePadding,
    isObscured,
    children,
  },
  ref
) {
  const [nativeUserLocation, setNativeUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [viewportLatitudeDelta, setViewportLatitudeDelta] = useState<number>(
    typeof initialRegion?.latitudeDelta === 'number' ? initialRegion.latitudeDelta : 0.01
  );
  const playerCoordinate = userLocation ?? nativeUserLocation;
  const showCustomMarker =
    !hideUserMarker && playerCoordinate != null && userAvatarSource != null;
  const showNativeUserLocation = !showCustomMarker;
  const metersPerDp = Math.max(
    0.05,
    (viewportLatitudeDelta * 111_320) / Math.max(1, Dimensions.get('window').height)
  );

  const resolvedMapStyle =
    mapTileStyle === 'standard' ? customMapStyle ?? CALM_STANDARD_MAP_STYLE : undefined;

  const handleNativeUserLocationChange = (event: UserLocationChangeEvent) => {
    const coordinate = event.nativeEvent.coordinate;
    if (
      coordinate == null ||
      !Number.isFinite(coordinate.latitude) ||
      !Number.isFinite(coordinate.longitude)
    ) {
      return;
    }
    setNativeUserLocation((previous) => {
      if (
        previous != null &&
        Math.abs(previous.latitude - coordinate.latitude) < 0.0000001 &&
        Math.abs(previous.longitude - coordinate.longitude) < 0.0000001
      ) {
        return previous;
      }
      return {
        latitude: coordinate.latitude,
        longitude: coordinate.longitude,
      };
    });
  };

  const handleRegionChangeComplete = (region: Region) => {
    if (Number.isFinite(region.latitudeDelta) && region.latitudeDelta > 0) {
      setViewportLatitudeDelta(region.latitudeDelta);
    }
    onRegionChangeComplete?.(region);
  };

  return (
    <MapView
      ref={ref}
      style={[
        style ?? { height: 220, margin: 12, borderRadius: 16 },
        Platform.OS === 'android' ? { zIndex: 0, elevation: 0 } : null,
      ]}
      initialRegion={initialRegion}
      showsUserLocation={showNativeUserLocation}
      showsMyLocationButton={false}
      followsUserLocation={false}
      mapType={mapTileStyle}
      minZoomLevel={MAP_MIN_GAMEPLAY_ZOOM}
      maxZoomLevel={MAP_MAX_GAMEPLAY_ZOOM}
      onMapReady={onMapReady}
      onPress={onPress}
      onUserLocationChange={handleNativeUserLocationChange}
      onRegionChange={onRegionChange}
      onRegionChangeComplete={handleRegionChangeComplete}
      showsCompass
      customMapStyle={resolvedMapStyle}
      mapPadding={mapChromePadding}
      {...(Platform.OS === 'android'
        ? { googleRenderer: 'LATEST', liteMode: false }
        : {})}
    >
      {playerCoordinate != null ? (
        <PlayerLocationPulse
          coordinate={playerCoordinate}
          metersPerDp={metersPerDp}
          paused={isObscured}
        />
      ) : null}
      {showCustomMarker ? (
        <Marker
          key={`player-${userAvatarId ?? 'default'}`}
          coordinate={playerCoordinate}
          anchor={{ x: 0.5, y: 0.5 }}
          zIndex={MAP_LAYER_Z_INDEX.player}
          tracksViewChanges={false}
          image={userAvatarSource}
        />
      ) : null}
      {children}
    </MapView>
  );
});

export default WorldMap;
