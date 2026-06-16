import type { RefObject } from 'react';
import type MapView from 'react-native-maps';

import { mapRegionForCoordinate } from '../map/mapCameraConstants';

type Coordinate = { latitude: number; longitude: number };

const TUTORIAL_MAP_PADDING = { top: 110, right: 40, bottom: 280, left: 40 };

export function focusMapOnTutorialTargets(
  mapRef: RefObject<MapView | null>,
  points: Coordinate[],
  attempt = 0
): void {
  if (points.length === 0) return;

  const map = mapRef.current;
  if (!map) {
    if (attempt < 8) {
      setTimeout(() => focusMapOnTutorialTargets(mapRef, points, attempt + 1), 250);
    }
    return;
  }

  if (points.length === 1) {
    void map.animateToRegion(mapRegionForCoordinate(points[0].latitude, points[0].longitude), 450);
    return;
  }

  void map.fitToCoordinates(points, {
    edgePadding: TUTORIAL_MAP_PADDING,
    animated: true,
  });
}
