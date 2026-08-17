import type { Region } from 'react-native-maps';

/** ~350 m viewport radius — street-level, fits interaction radii on the home map. */
export const MAP_DEFAULT_LATITUDE_DELTA = 0.0032;

/** Google Maps camera zoom paired with `MAP_DEFAULT_LATITUDE_DELTA`. */
export const MAP_ZOOM_2D = 17;
/** Pulled back so the tilted camera can see the far limb / horizon band. */
export const MAP_ZOOM_3D = 15.55;

/**
 * Gameplay viewport, not a world atlas:
 * - zoom 14 still shows the surrounding district and matches the outer ambient layer threshold;
 * - zoom 19.5 is close enough for precise marker interaction without extreme tile/marker churn.
 */
export const MAP_MIN_GAMEPLAY_ZOOM = 14;
export const MAP_MAX_GAMEPLAY_ZOOM = 19.5;

/**
 * MapLibre's tilted viewport includes the distant horizon in its geographic
 * bounds, so latitudeDelta is not a useful measure of gameplay detail there.
 * These thresholds use the actual camera zoom and keep the default tilted
 * view (15.55) fully populated.
 */
export const MAP_RESOURCE_DETAIL_MIN_ZOOM = 15.25;
export const MAP_CREATURE_DETAIL_MIN_ZOOM = 14.75;
export const MAP_AMBIENT_DETAIL_MIN_ZOOM = MAP_MIN_GAMEPLAY_ZOOM;

/** Lower-priority gameplay layers progressively disappear as the player zooms out. */
export const MAP_RESOURCE_DETAIL_MAX_LATITUDE_DELTA = 0.0075;
export const MAP_CREATURE_DETAIL_MAX_LATITUDE_DELTA = 0.014;
export const MAP_AMBIENT_DETAIL_MAX_LATITUDE_DELTA = 0.024;

export type MapLayerVisibility = {
  ambient: boolean;
  creatures: boolean;
  resources: boolean;
};

export function mapLayerVisibilityForLatitudeDelta(
  latitudeDelta: number | null | undefined
): MapLayerVisibility {
  const safeDelta =
    typeof latitudeDelta === 'number' && Number.isFinite(latitudeDelta) && latitudeDelta > 0
      ? latitudeDelta
      : MAP_DEFAULT_LATITUDE_DELTA;

  return {
    ambient: safeDelta <= MAP_AMBIENT_DETAIL_MAX_LATITUDE_DELTA,
    creatures: safeDelta <= MAP_CREATURE_DETAIL_MAX_LATITUDE_DELTA,
    resources: safeDelta <= MAP_RESOURCE_DETAIL_MAX_LATITUDE_DELTA,
  };
}

export function mapLayerVisibilityForZoom(
  zoom: number | null | undefined
): MapLayerVisibility {
  const safeZoom =
    typeof zoom === 'number' && Number.isFinite(zoom) ? zoom : MAP_ZOOM_3D;

  return {
    ambient: safeZoom >= MAP_AMBIENT_DETAIL_MIN_ZOOM,
    creatures: safeZoom >= MAP_CREATURE_DETAIL_MIN_ZOOM,
    resources: safeZoom >= MAP_RESOURCE_DETAIL_MIN_ZOOM,
  };
}

export function mapLongitudeDeltaForLatitude(latitude: number): number {
  const cosLat = Math.cos((latitude * Math.PI) / 180);
  if (!Number.isFinite(cosLat) || Math.abs(cosLat) < 0.01) {
    return MAP_DEFAULT_LATITUDE_DELTA;
  }
  return MAP_DEFAULT_LATITUDE_DELTA / cosLat;
}

export function mapRegionForCoordinate(
  latitude: number,
  longitude: number,
  latitudeDelta = MAP_DEFAULT_LATITUDE_DELTA
): Region {
  return {
    latitude,
    longitude,
    latitudeDelta,
    longitudeDelta: mapLongitudeDeltaForLatitude(latitude),
  };
}
