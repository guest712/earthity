import { useCallback, type Dispatch, type RefObject, type SetStateAction } from 'react';
import type { Region } from 'react-native-maps';

import { mapRegionForCoordinate } from '../map/mapCameraConstants';

export function useHomeScreenMapCallbacks(input: {
  mapRegionTickRef: RefObject<number>;
  setMapRegionSnapshot: Dispatch<SetStateAction<Region | null>>;
  location: { latitude: number; longitude: number } | null;
  syncMapCameraHeading: () => void;
  notifyMapReady: () => void;
}) {
  const bumpMapProjection = useCallback(() => {
    input.mapRegionTickRef.current += 1;
  }, [input.mapRegionTickRef]);

  const onMapRegionChangeComplete = useCallback(
    (region: Region) => {
      input.setMapRegionSnapshot(region);
      input.mapRegionTickRef.current += 1;
      input.syncMapCameraHeading();
    },
    [input.mapRegionTickRef, input.setMapRegionSnapshot, input.syncMapCameraHeading]
  );

  const onMapLayoutReady = useCallback(() => {
    bumpMapProjection();
    input.syncMapCameraHeading();
    input.notifyMapReady();
    input.setMapRegionSnapshot((prev) => {
      if (prev || !input.location) return prev;
      return mapRegionForCoordinate(input.location.latitude, input.location.longitude);
    });
  }, [
    bumpMapProjection,
    input.location,
    input.notifyMapReady,
    input.setMapRegionSnapshot,
    input.syncMapCameraHeading,
  ]);

  return {
    bumpMapProjection,
    onMapRegionChangeComplete,
    onMapLayoutReady,
  };
}
