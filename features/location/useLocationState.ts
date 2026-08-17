import { useCallback, useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';

type UserLocation = {
  latitude: number;
  longitude: number;
} | null;

export type UserLocationSource =
  | 'requesting'
  | 'cached'
  | 'live'
  | 'denied'
  | 'unavailable';

const HEADING_CHANGE_THRESHOLD = 1.6;
const HEADING_SMOOTHING_ALPHA = 0.24;
const LAST_KNOWN_MAX_AGE_MS = 5 * 60 * 1000;
const CURRENT_FIX_TIMEOUT_MS = 10_000;

function normalizeHeading(heading: number): number {
  return ((heading % 360) + 360) % 360;
}

function shortestHeadingDelta(from: number, to: number): number {
  return ((to - from + 540) % 360) - 180;
}

function pointFromPosition(position: Location.LocationObject) {
  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
  };
}

async function withSoftTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number
): Promise<T | null> {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  try {
    return await Promise.race([
      promise,
      new Promise<null>((resolve) => {
        timeoutId = setTimeout(() => resolve(null), timeoutMs);
      }),
    ]);
  } catch {
    return null;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

export function useLocationState() {
  const [location, setLocation] = useState<UserLocation>(null);
  const [isLocationFallback, setIsLocationFallback] = useState(false);
  const [locationSource, setLocationSource] =
    useState<UserLocationSource>('requesting');
  const [heading, setHeading] = useState<number | null>(null);
  const lastHeadingRef = useRef<number | null>(null);
  const smoothedHeadingRef = useRef<number | null>(null);
  const shouldRequestPermissionRef = useRef(false);
  const [locationAttempt, setLocationAttempt] = useState(0);

  useEffect(() => {
    let positionSub: Location.LocationSubscription | null = null;
    let headingSub: Location.LocationSubscription | null = null;
    let cancelled = false;
    let hasLiveFix = false;

    const loadLocation = async () => {
      try {
        const permission = shouldRequestPermissionRef.current
          ? await Location.requestForegroundPermissionsAsync()
          : await Location.getForegroundPermissionsAsync();
        const { status } = permission;
        if (cancelled) return;

        if (status !== 'granted') {
          setLocation(null);
          setLocationSource('denied');
          setIsLocationFallback(true);
          return;
        }

        let cached: Location.LocationObject | null = null;
        try {
          cached = await Location.getLastKnownPositionAsync({
            maxAge: LAST_KNOWN_MAX_AGE_MS,
            requiredAccuracy: 1000,
          });
        } catch (error) {
          if (__DEV__) console.warn('Last known location unavailable', error);
        }
        if (!cancelled && cached) {
          setLocation(pointFromPosition(cached));
          setLocationSource('cached');
          setIsLocationFallback(false);
        }

        const currentPromise = withSoftTimeout(
          Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          }),
          CURRENT_FIX_TIMEOUT_MS
        );

        try {
          positionSub = await Location.watchPositionAsync(
            {
              accuracy: Location.Accuracy.Balanced,
              timeInterval: 4000,
              distanceInterval: 5,
            },
            (loc) => {
              if (cancelled) return;
              hasLiveFix = true;
              setLocation(pointFromPosition(loc));
              setLocationSource('live');
              setIsLocationFallback(false);
            }
          );
        } catch (error) {
          if (__DEV__) console.warn('Location watch unavailable', error);
        }

        try {
          headingSub = await Location.watchHeadingAsync((h) => {
            if (cancelled) return;
            const raw = normalizeHeading(
              h.trueHeading >= 0 ? h.trueHeading : h.magHeading
            );
            const previousSmoothed = smoothedHeadingRef.current;
            const smoothed =
              previousSmoothed == null
                ? raw
                : normalizeHeading(
                    previousSmoothed +
                      shortestHeadingDelta(previousSmoothed, raw) *
                        HEADING_SMOOTHING_ALPHA
                  );
            smoothedHeadingRef.current = smoothed;
            const prev = lastHeadingRef.current;
            if (
              prev === null ||
              Math.abs(shortestHeadingDelta(prev, smoothed)) >=
                HEADING_CHANGE_THRESHOLD
            ) {
              lastHeadingRef.current = smoothed;
              setHeading(smoothed);
            }
          });
        } catch (error) {
          if (__DEV__) console.warn('Heading watch unavailable', error);
        }

        const current = await currentPromise;
        if (!cancelled && current) {
          hasLiveFix = true;
          setLocation(pointFromPosition(current));
          setLocationSource('live');
          setIsLocationFallback(false);
        } else if (!cancelled && !cached && !hasLiveFix) {
          setLocationSource('unavailable');
          setIsLocationFallback(true);
        }
      } catch (error) {
        console.warn('Location load error', error);
        if (!cancelled) {
          setLocationSource('unavailable');
          setIsLocationFallback(true);
        }
      }
    };

    loadLocation();

    return () => {
      cancelled = true;
      positionSub?.remove();
      headingSub?.remove();
    };
  }, [locationAttempt]);

  const requestLocationPermission = useCallback(() => {
    shouldRequestPermissionRef.current = true;
    setLocationSource('requesting');
    setIsLocationFallback(false);
    setLocationAttempt((attempt) => attempt + 1);
  }, []);

  return {
    location,
    locationSource,
    isLocationFallback,
    heading,
    requestLocationPermission,
  };
}
