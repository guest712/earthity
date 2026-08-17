import type { ActiveBuffsSave } from '../shared/types';
import type { UserLocationSource } from '../../features/location/useLocationState';
import { useCreatureMapSpawns } from './useCreatureMapSpawns';
import { useHomeMapCamera } from './useHomeMapCamera';
import { useHomeScreenDevToolsState } from './useHomeScreenDevToolsState';
import { useHomeScreenMapCallbacks } from './useHomeScreenMapCallbacks';
import { useHomeScreenMapState } from './useHomeScreenMapState';
import { useResourceSpotRespawn } from './useResourceSpotRespawn';

export function useHomeScreenMapStack(input: {
  location: { latitude: number; longitude: number } | null;
  locationSource: UserLocationSource;
  heading: number | null;
  isHydrated: boolean;
  activeBuffs: ActiveBuffsSave;
  isBuffActive: (kind: 'galleys_tail' | 'flora_drone') => boolean;
}) {
  const mapState = useHomeScreenMapState();
  const devToolsState = useHomeScreenDevToolsState();
  const { devBypassDistance, autoCompass2DEnabled, autoCompass3DEnabled, onToggleAutoCompass } =
    devToolsState;

  const resourceDistanceBypass = devBypassDistance || input.isBuffActive('galleys_tail');
  const creatureCareDistanceBypass = devBypassDistance || input.isBuffActive('flora_drone');

  const camera = useHomeMapCamera({
    mapRef: mapState.mapRef,
    location: input.location,
    locationSource: input.locationSource,
    heading: input.heading,
    mapMode: mapState.mapMode,
    autoCompass2DEnabled,
    autoCompass3DEnabled,
  });

  const mapCallbacks = useHomeScreenMapCallbacks({
    mapRegionTickRef: mapState.mapRegionTickRef,
    setMapRegionSnapshot: mapState.setMapRegionSnapshot,
    location: input.location,
    syncMapCameraHeading: camera.syncMapCameraHeading,
    notifyMapReady: camera.notifyMapReady,
  });

  const spawns = useCreatureMapSpawns(input.location, input.activeBuffs, input.isHydrated);
  const resourceRespawn = useResourceSpotRespawn();

  const isAutoCompassCurrentModeEnabled =
    mapState.mapMode === '3D_Tilt' ? autoCompass3DEnabled : autoCompass2DEnabled;

  return {
    mapState,
    devToolsState,
    devBypassDistance,
    resourceDistanceBypass,
    creatureCareDistanceBypass,
    camera,
    mapCallbacks,
    spawns,
    resourceRespawn,
    isAutoCompassCurrentModeEnabled,
  };
}

export type HomeScreenMapStack = ReturnType<typeof useHomeScreenMapStack>;
