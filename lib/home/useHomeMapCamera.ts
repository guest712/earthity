import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import type MapView from 'react-native-maps';
import type { Camera } from 'react-native-maps';
import type { UserLocationSource } from '../../features/location/useLocationState';

import {
  MAP_DEFAULT_LATITUDE_DELTA,
  MAP_MAX_GAMEPLAY_ZOOM,
  MAP_MIN_GAMEPLAY_ZOOM,
  MAP_ZOOM_2D,
  MAP_ZOOM_3D,
  mapRegionForCoordinate,
} from '../map/mapCameraConstants';
import {
  MAP_TILT_LOOK_AHEAD_M,
  MAP_TILT_PITCH_DEG,
} from '../map/mapTiltConstants';

/** Look-ahead so the player stays low in frame while the camera stares at the far limb. */
const EARTH_R_M = 6371000;
const RESUME_CAMERA_RESTORE_DELAY_MS = 80;
const RESUME_CAMERA_VERIFY_DELAY_MS = 380;
const CAMERA_ZOOM_EPSILON = 0.2;

export function offsetCenterForTilt(
  latitude: number,
  longitude: number,
  bearingDeg: number
): { latitude: number; longitude: number } {
  const bearRad = (bearingDeg * Math.PI) / 180;
  const dLat =
    (MAP_TILT_LOOK_AHEAD_M / EARTH_R_M) * (180 / Math.PI) * Math.cos(bearRad);
  const dLng =
    ((MAP_TILT_LOOK_AHEAD_M / EARTH_R_M) * (180 / Math.PI) * Math.sin(bearRad)) /
    Math.cos((latitude * Math.PI) / 180);
  return {
    latitude: latitude + dLat,
    longitude: longitude + dLng,
  };
}

type MapMode = '2D' | '3D_Tilt';

type Params = {
  mapRef: RefObject<MapView | null>;
  location: { latitude: number; longitude: number } | null;
  locationSource: UserLocationSource;
  heading: number | null;
  mapMode: MapMode;
  autoCompass2DEnabled: boolean;
  autoCompass3DEnabled: boolean;
};

type CameraOptions = {
  immediate?: boolean;
  modeSwitch?: boolean;
};

function finiteCoordinate(camera: Camera): boolean {
  return (
    Number.isFinite(camera.center.latitude) &&
    Number.isFinite(camera.center.longitude)
  );
}

function cameraInsideGameplayZoom(camera: Camera): boolean {
  if (!finiteCoordinate(camera)) return false;
  if (camera.zoom == null) return true;
  return (
    Number.isFinite(camera.zoom) &&
    camera.zoom >= MAP_MIN_GAMEPLAY_ZOOM - CAMERA_ZOOM_EPSILON &&
    camera.zoom <= MAP_MAX_GAMEPLAY_ZOOM + CAMERA_ZOOM_EPSILON
  );
}

function cloneCamera(camera: Camera): Camera {
  return {
    ...camera,
    center: { ...camera.center },
  };
}

export function useHomeMapCamera({
  mapRef,
  location,
  locationSource,
  heading,
  mapMode,
  autoCompass2DEnabled,
  autoCompass3DEnabled,
}: Params) {
  const lastMapCameraModeRef = useRef<MapMode | null>(null);
  const hasCenteredOnPlayerRef = useRef(false);
  const lastCenteredLocationSourceRef = useRef<UserLocationSource | null>(null);
  const mapReadyRef = useRef(false);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const lastStableCameraRef = useRef<Camera | null>(null);
  /** Current map camera bearing (deg, clockwise from north). Overlay yaw is relative to this. */
  const mapCameraHeadingRef = useRef(0);

  const syncMapCameraHeading = useCallback(async () => {
    try {
      const cam = await mapRef.current?.getCamera?.();
      if (cam == null) return;
      if (typeof cam.heading === 'number' && Number.isFinite(cam.heading)) {
        mapCameraHeadingRef.current = cam.heading;
      }
      // Ignore the transient "world camera" some native map surfaces report
      // while the app is backgrounded or being reattached.
      if (appStateRef.current === 'active' && cameraInsideGameplayZoom(cam)) {
        lastStableCameraRef.current = cloneCamera(cam);
      }
    } catch {
      /* getCamera unavailable on some platforms during layout */
    }
  }, [mapRef]);

  const applyCameraToPlayer = useCallback(
    ({ immediate = false, modeSwitch = false }: CameraOptions = {}) => {
      if (!location || !mapRef.current) return false;

      const duration = immediate ? 0 : modeSwitch ? 700 : 300;
      const bear = heading ?? 0;
      const heading2D = autoCompass2DEnabled ? bear : 0;
      const heading3D = autoCompass3DEnabled ? bear : 0;

      if (mapMode === '3D_Tilt') {
        const center = offsetCenterForTilt(
          location.latitude,
          location.longitude,
          heading3D
        );
        mapCameraHeadingRef.current = heading3D;
        lastStableCameraRef.current = {
          center,
          pitch: MAP_TILT_PITCH_DEG,
          heading: heading3D,
          zoom: MAP_ZOOM_3D,
        };
        mapRef.current.animateCamera(
          {
            center,
            pitch: MAP_TILT_PITCH_DEG,
            heading: heading3D,
            zoom: MAP_ZOOM_3D,
          },
          { duration }
        );
      } else {
        mapCameraHeadingRef.current = heading2D;
        lastStableCameraRef.current = {
          center: { latitude: location.latitude, longitude: location.longitude },
          pitch: 0,
          heading: heading2D,
          zoom: MAP_ZOOM_2D,
        };
        mapRef.current.animateCamera(
          {
            center: { latitude: location.latitude, longitude: location.longitude },
            pitch: 0,
            heading: heading2D,
            zoom: MAP_ZOOM_2D,
          },
          { duration }
        );
      }

      return true;
    },
    [mapRef, location, heading, mapMode, autoCompass2DEnabled, autoCompass3DEnabled]
  );

  const notifyMapReady = useCallback(() => {
    mapReadyRef.current = true;
    if (!location || hasCenteredOnPlayerRef.current) return;
    if (applyCameraToPlayer({ immediate: true })) {
      hasCenteredOnPlayerRef.current = true;
      lastCenteredLocationSourceRef.current = locationSource;
      lastMapCameraModeRef.current = mapMode;
    }
  }, [applyCameraToPlayer, location, locationSource, mapMode]);

  useEffect(() => {
    if (!location || !mapReadyRef.current) return;

    const freshFixArrived =
      locationSource === 'live' &&
      lastCenteredLocationSourceRef.current !== 'live';

    if (!hasCenteredOnPlayerRef.current || freshFixArrived) {
      if (applyCameraToPlayer({ immediate: true })) {
        hasCenteredOnPlayerRef.current = true;
        lastCenteredLocationSourceRef.current = locationSource;
        lastMapCameraModeRef.current = mapMode;
      }
      return;
    }

    const prevMode = lastMapCameraModeRef.current;
    const modeChanged = prevMode !== mapMode;
    if (prevMode !== null && !modeChanged) {
      return;
    }

    const isSwitching = prevMode !== null && prevMode !== mapMode;
    lastMapCameraModeRef.current = mapMode;
    applyCameraToPlayer({ modeSwitch: isSwitching });
  }, [applyCameraToPlayer, location, locationSource, mapMode]);

  useEffect(() => {
    if (!mapRef.current || heading == null) return;

    if (mapMode === '2D') {
      if (!autoCompass2DEnabled) return;
      mapCameraHeadingRef.current = heading;
      mapRef.current.animateCamera(
        {
          heading,
          pitch: 0,
        },
        { duration: 220 }
      );
      return;
    }

    if (mapMode === '3D_Tilt') {
      if (!autoCompass3DEnabled) return;
      if (!location) return;
      const center = offsetCenterForTilt(location.latitude, location.longitude, heading);
      mapCameraHeadingRef.current = heading;
      lastStableCameraRef.current = {
        center,
        heading,
        pitch: MAP_TILT_PITCH_DEG,
        zoom: MAP_ZOOM_3D,
      };
      mapRef.current.animateCamera(
        {
          center,
          heading,
          pitch: MAP_TILT_PITCH_DEG,
        },
        { duration: 220 }
      );
    }
  }, [
    mapRef,
    location,
    heading,
    mapMode,
    autoCompass2DEnabled,
    autoCompass3DEnabled,
  ]);

  const recenterOnUser = useCallback(() => {
    applyCameraToPlayer({ immediate: false });
  }, [applyCameraToPlayer]);

  const restoreStableCamera = useCallback(
    (verifyOnly = false) => {
      const map = mapRef.current;
      const stable = lastStableCameraRef.current;
      if (!mapReadyRef.current || !map || !stable) return;

      if (!verifyOnly) {
        mapCameraHeadingRef.current = stable.heading;
        map.animateCamera(stable, { duration: 0 });
        return;
      }

      void map
        .getCamera()
        .then((current) => {
          const zoomDrifted =
            stable.zoom != null &&
            (current.zoom == null ||
              Math.abs(current.zoom - stable.zoom) > CAMERA_ZOOM_EPSILON);
          const centerDrifted =
            Math.abs(current.center.latitude - stable.center.latitude) > 0.0005 ||
            Math.abs(current.center.longitude - stable.center.longitude) > 0.0005;

          if (!cameraInsideGameplayZoom(current) || zoomDrifted || centerDrifted) {
            mapCameraHeadingRef.current = stable.heading;
            map.animateCamera(stable, { duration: 0 });
          }
        })
        .catch(() => {
          mapCameraHeadingRef.current = stable.heading;
          map.animateCamera(stable, { duration: 0 });
        });
    },
    [mapRef]
  );

  useEffect(() => {
    let restoreTimer: ReturnType<typeof setTimeout> | null = null;
    let verifyTimer: ReturnType<typeof setTimeout> | null = null;

    const subscription = AppState.addEventListener('change', (nextState) => {
      const previousState = appStateRef.current;
      appStateRef.current = nextState;

      if (nextState !== 'active') {
        void syncMapCameraHeading();
        return;
      }
      if (previousState === 'active') return;

      if (restoreTimer) clearTimeout(restoreTimer);
      if (verifyTimer) clearTimeout(verifyTimer);
      restoreTimer = setTimeout(
        () => restoreStableCamera(false),
        RESUME_CAMERA_RESTORE_DELAY_MS
      );
      verifyTimer = setTimeout(
        () => restoreStableCamera(true),
        RESUME_CAMERA_VERIFY_DELAY_MS
      );
    });

    return () => {
      subscription.remove();
      if (restoreTimer) clearTimeout(restoreTimer);
      if (verifyTimer) clearTimeout(verifyTimer);
    };
  }, [restoreStableCamera, syncMapCameraHeading]);

  return {
    recenterOnUser,
    mapCameraHeadingRef,
    syncMapCameraHeading,
    notifyMapReady,
    mapRegionForPlayer: location
      ? mapRegionForCoordinate(location.latitude, location.longitude)
      : null,
  };
}

export { MAP_DEFAULT_LATITUDE_DELTA, mapRegionForCoordinate };
