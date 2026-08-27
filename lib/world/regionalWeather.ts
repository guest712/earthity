import { lerpRgb, type Rgb, type SolarCycle } from './solarCycle';

export type WeatherCondition =
  | 'clear'
  | 'cloudy'
  | 'overcast'
  | 'rain'
  | 'snow'
  | 'fog'
  | 'storm';

export type WeatherPreviewMode = 'real' | WeatherCondition;

export type RegionalWeather = {
  condition: WeatherCondition;
  /** Overall visual severity, 0–1. */
  intensity: number;
  cloudCover: number;
  precipitation: number;
  rain: number;
  snowfall: number;
  fogDensity: number;
  visibilityMeters: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
  temperatureC: number;
  weatherCode: number;
  observedAtMs: number;
  fetchedAtMs: number;
  source: 'live' | 'cache' | 'fallback' | 'preview';
};

export type OpenMeteoCurrentResponse = {
  current?: Partial<{
    time: string;
    temperature_2m: number;
    precipitation: number;
    rain: number;
    showers: number;
    snowfall: number;
    weather_code: number;
    cloud_cover: number;
    visibility: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
  }>;
};

export const WEATHER_REFRESH_MS = 20 * 60 * 1000;
export const WEATHER_CACHE_MAX_AGE_MS = 6 * 60 * 60 * 1000;

export const FALLBACK_WEATHER: RegionalWeather = {
  condition: 'clear',
  intensity: 0,
  cloudCover: 0.12,
  precipitation: 0,
  rain: 0,
  snowfall: 0,
  fogDensity: 0,
  visibilityMeters: 24_000,
  windSpeedKmh: 5,
  windDirectionDeg: 0,
  temperatureC: 15,
  weatherCode: 0,
  observedAtMs: 0,
  fetchedAtMs: 0,
  source: 'fallback',
};

function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

function finite(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function weatherConditionForCode(code: number, cloudCover: number): WeatherCondition {
  if (code === 0) return 'clear';
  if (code === 1 || code === 2) return 'cloudy';
  if (code === 3) return 'overcast';
  if (code === 45 || code === 48) return 'fog';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95 && code <= 99) return 'storm';
  if (cloudCover >= 0.82) return 'overcast';
  if (cloudCover >= 0.35) return 'cloudy';
  return 'clear';
}

function severityForCondition(
  condition: WeatherCondition,
  precipitationMm: number,
  snowfallCm: number,
  cloudCover: number,
  fogDensity: number
): number {
  switch (condition) {
    case 'storm':
      return clamp(0.78 + precipitationMm / 18);
    case 'snow':
      return clamp(0.3 + snowfallCm / 3.5);
    case 'rain':
      return clamp(0.2 + precipitationMm / 6);
    case 'fog':
      return clamp(0.35 + fogDensity * 0.65);
    case 'overcast':
      return clamp(0.35 + cloudCover * 0.42);
    case 'cloudy':
      return clamp(0.18 + cloudCover * 0.36);
    default:
      return 0;
  }
}

export function parseOpenMeteoWeatherResponse(
  payload: OpenMeteoCurrentResponse,
  fetchedAtMs = Date.now()
): RegionalWeather {
  const current = payload.current;
  if (!current || typeof current.weather_code !== 'number') {
    throw new Error('Weather response has no current weather code.');
  }

  const weatherCode = finite(current.weather_code);
  const cloudCover = clamp(finite(current.cloud_cover) / 100);
  const rain = Math.max(0, finite(current.rain) + finite(current.showers));
  const snowfall = Math.max(0, finite(current.snowfall));
  const precipitation = Math.max(0, finite(current.precipitation, rain));
  const visibilityMeters = Math.max(100, finite(current.visibility, 24_000));
  const fogDensity = clamp(1 - visibilityMeters / 8_000);
  const condition = weatherConditionForCode(weatherCode, cloudCover);

  return {
    condition,
    intensity: severityForCondition(
      condition,
      precipitation,
      snowfall,
      cloudCover,
      fogDensity
    ),
    cloudCover,
    precipitation,
    rain,
    snowfall,
    fogDensity,
    visibilityMeters,
    windSpeedKmh: Math.max(0, finite(current.wind_speed_10m)),
    windDirectionDeg: ((finite(current.wind_direction_10m) % 360) + 360) % 360,
    temperatureC: finite(current.temperature_2m, 15),
    weatherCode,
    observedAtMs: fetchedAtMs,
    fetchedAtMs,
    source: 'live',
  };
}

const WEATHER_PRESETS: Record<WeatherCondition, Partial<RegionalWeather>> = {
  clear: { condition: 'clear', intensity: 0, cloudCover: 0.06, fogDensity: 0 },
  cloudy: { condition: 'cloudy', intensity: 0.42, cloudCover: 0.58, fogDensity: 0.05 },
  overcast: { condition: 'overcast', intensity: 0.7, cloudCover: 0.94, fogDensity: 0.12 },
  rain: { condition: 'rain', intensity: 0.68, cloudCover: 0.92, precipitation: 2.8, rain: 2.8, snowfall: 0, fogDensity: 0.16 },
  snow: { condition: 'snow', intensity: 0.64, cloudCover: 0.88, precipitation: 1.4, rain: 0, snowfall: 1.2, fogDensity: 0.2, temperatureC: -3 },
  fog: { condition: 'fog', intensity: 0.74, cloudCover: 0.82, precipitation: 0, rain: 0, snowfall: 0, fogDensity: 0.88, visibilityMeters: 850 },
  storm: { condition: 'storm', intensity: 0.92, cloudCover: 1, precipitation: 7, rain: 7, snowfall: 0, fogDensity: 0.28, windSpeedKmh: 48 },
};

export function applyWeatherPreview(
  weather: RegionalWeather,
  mode: WeatherPreviewMode
): RegionalWeather {
  if (mode === 'real') return weather;
  return {
    ...weather,
    ...WEATHER_PRESETS[mode],
    source: 'preview',
  };
}

function weatherSkyTarget(condition: WeatherCondition, daylight: number): Rgb {
  if (condition === 'storm') return daylight > 0.2 ? [34, 43, 52] : [4, 7, 16];
  if (condition === 'rain' || condition === 'overcast') {
    return daylight > 0.2 ? [78, 92, 104] : [7, 12, 25];
  }
  if (condition === 'snow') return daylight > 0.2 ? [170, 184, 194] : [20, 28, 45];
  if (condition === 'fog') return daylight > 0.2 ? [170, 180, 178] : [24, 30, 42];
  return daylight > 0.2 ? [132, 154, 170] : [10, 16, 32];
}

/** Keeps astronomical geometry intact and only lets weather grade the palette. */
export function applyWeatherToSolarCycle(
  cycle: SolarCycle,
  weather: RegionalWeather
): SolarCycle {
  const cover = clamp(weather.cloudCover);
  const severity = clamp(weather.intensity);
  const fog = clamp(weather.fogDensity);
  const grade = clamp(cover * 0.42 + severity * 0.28 + fog * 0.24);
  if (grade <= 0.015) return cycle;

  const skyTarget = weatherSkyTarget(weather.condition, cycle.daylight);
  const hazeTarget: Rgb =
    weather.condition === 'storm' ? [82, 92, 98] : [194, 204, 202];
  const tintTarget: Rgb =
    weather.condition === 'storm' ? [14, 22, 28] : [78, 92, 98];

  return {
    ...cycle,
    colors: {
      ...cycle.colors,
      worldTint: lerpRgb(cycle.colors.worldTint, tintTarget, grade * 0.72),
      worldTintAlpha: clamp(cycle.colors.worldTintAlpha + grade * 0.22, 0, 0.76),
      skyTop: lerpRgb(cycle.colors.skyTop, skyTarget, grade * 0.88),
      skyHorizon: lerpRgb(cycle.colors.skyHorizon, skyTarget, grade * 0.7),
      haze: lerpRgb(cycle.colors.haze, hazeTarget, clamp(grade + fog * 0.3)),
      hazeAlpha: clamp(cycle.colors.hazeAlpha + grade * 0.26 + fog * 0.28, 0, 0.78),
      sunGlow: lerpRgb(cycle.colors.sunGlow, skyTarget, cover * 0.52),
      vignetteAlpha: clamp(cycle.colors.vignetteAlpha + severity * 0.15, 0, 0.72),
      starAlpha: cycle.colors.starAlpha * clamp(1 - cover * 0.94 - fog * 0.4),
    },
  };
}

/** Weather does not need house-level coordinates; ~1 km precision is enough. */
export function coarseWeatherCoordinate(value: number): number {
  return Math.round(value * 100) / 100;
}

export function distanceKm(
  latitudeA: number,
  longitudeA: number,
  latitudeB: number,
  longitudeB: number
): number {
  const toRad = Math.PI / 180;
  const dLat = (latitudeB - latitudeA) * toRad;
  const dLon = (longitudeB - longitudeA) * toRad;
  const latA = latitudeA * toRad;
  const latB = latitudeB * toRad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(latA) * Math.cos(latB) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
