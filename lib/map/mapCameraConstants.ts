import type { Region } from 'react-native-maps';

/** ~350 m viewport radius — street-level, fits interaction radii on the home map. */
export const MAP_DEFAULT_LATITUDE_DELTA = 0.0032;

/** Google Maps camera zoom paired with `MAP_DEFAULT_LATITUDE_DELTA`. */
export const MAP_ZOOM_2D = 17;
export const MAP_ZOOM_3D = 17;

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
