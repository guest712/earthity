import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

import {
  coarseWeatherCoordinate,
  distanceKm,
  FALLBACK_WEATHER,
  parseOpenMeteoWeatherResponse,
  WEATHER_CACHE_MAX_AGE_MS,
  WEATHER_REFRESH_MS,
  type OpenMeteoCurrentResponse,
  type RegionalWeather,
} from './regionalWeather';

const WEATHER_CACHE_KEY = 'earthity_regional_weather_v1';
const WEATHER_CURRENT_FIELDS = [
  'temperature_2m',
  'precipitation',
  'rain',
  'showers',
  'snowfall',
  'weather_code',
  'cloud_cover',
  'visibility',
  'wind_speed_10m',
  'wind_direction_10m',
].join(',');

type CachedWeather = {
  latitude: number;
  longitude: number;
  weather: RegionalWeather;
};

function weatherApiUrl(latitude: number, longitude: number): string {
  const configuredBase = process.env.EXPO_PUBLIC_WEATHER_API_BASE_URL?.trim();
  const apiKey = process.env.EXPO_PUBLIC_OPEN_METEO_API_KEY?.trim();
  const base = (configuredBase || 'https://api.open-meteo.com').replace(/\/$/, '');
  const query = [
    `latitude=${encodeURIComponent(latitude.toFixed(2))}`,
    `longitude=${encodeURIComponent(longitude.toFixed(2))}`,
    `current=${encodeURIComponent(WEATHER_CURRENT_FIELDS)}`,
    'wind_speed_unit=kmh',
    'precipitation_unit=mm',
    'forecast_days=1',
    ...(apiKey ? [`apikey=${encodeURIComponent(apiKey)}`] : []),
  ].join('&');
  return `${base}/v1/forecast?${query}`;
}

async function readCachedWeather(
  latitude: number,
  longitude: number
): Promise<RegionalWeather | null> {
  try {
    const raw = await AsyncStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    const cached = JSON.parse(raw) as CachedWeather;
    if (!cached?.weather || !Number.isFinite(cached.latitude) || !Number.isFinite(cached.longitude)) {
      return null;
    }
    if (Date.now() - cached.weather.fetchedAtMs > WEATHER_CACHE_MAX_AGE_MS) return null;
    if (distanceKm(latitude, longitude, cached.latitude, cached.longitude) > 40) return null;
    return { ...cached.weather, source: 'cache' };
  } catch {
    return null;
  }
}

async function writeCachedWeather(
  latitude: number,
  longitude: number,
  weather: RegionalWeather
): Promise<void> {
  try {
    const cached: CachedWeather = { latitude, longitude, weather };
    await AsyncStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(cached));
  } catch {
    /* Weather cache is optional. */
  }
}

async function fetchRegionalWeather(
  latitude: number,
  longitude: number,
  signal: AbortSignal
): Promise<RegionalWeather> {
  const response = await fetch(weatherApiUrl(latitude, longitude), { signal });
  if (!response.ok) throw new Error(`Weather request failed (${response.status}).`);
  const payload = (await response.json()) as OpenMeteoCurrentResponse;
  return parseOpenMeteoWeatherResponse(payload);
}

export function useRegionalWeather(
  latitude?: number | null,
  longitude?: number | null
): RegionalWeather {
  const coordinates = useMemo(() => {
    if (
      typeof latitude !== 'number' ||
      !Number.isFinite(latitude) ||
      typeof longitude !== 'number' ||
      !Number.isFinite(longitude)
    ) {
      return null;
    }
    return {
      latitude: coarseWeatherCoordinate(latitude),
      longitude: coarseWeatherCoordinate(longitude),
    };
  }, [latitude, longitude]);
  const [weather, setWeather] = useState<RegionalWeather>(FALLBACK_WEATHER);

  useEffect(() => {
    if (!coordinates) {
      setWeather(FALLBACK_WEATHER);
      return;
    }

    let cancelled = false;
    let activeController: AbortController | null = null;
    let lastRefreshAttemptAt = 0;

    const refresh = async () => {
      const now = Date.now();
      if (now - lastRefreshAttemptAt < WEATHER_REFRESH_MS) return;
      lastRefreshAttemptAt = now;
      activeController?.abort();
      const controller = new AbortController();
      activeController = controller;
      try {
        const live = await fetchRegionalWeather(
          coordinates.latitude,
          coordinates.longitude,
          controller.signal
        );
        if (cancelled) return;
        setWeather(live);
        if (__DEV__) {
          console.info(
            `[weather] live: ${live.condition}, clouds ${Math.round(live.cloudCover * 100)}%, wind ${Math.round(live.windSpeedKmh)} km/h`
          );
        }
        void writeCachedWeather(coordinates.latitude, coordinates.longitude, live);
      } catch (error) {
        if (cancelled || controller.signal.aborted) return;
        if (__DEV__) console.info('[weather] live update unavailable; using cache', error);
      }
    };

    void readCachedWeather(coordinates.latitude, coordinates.longitude).then((cached) => {
      if (cancelled) return;
      setWeather(cached ?? FALLBACK_WEATHER);
      void refresh();
    });

    const interval = setInterval(() => {
      if (AppState.currentState === 'active') void refresh();
    }, WEATHER_REFRESH_MS);
    const appStateSubscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });

    return () => {
      cancelled = true;
      activeController?.abort();
      clearInterval(interval);
      appStateSubscription.remove();
    };
  }, [coordinates]);

  return weather;
}
