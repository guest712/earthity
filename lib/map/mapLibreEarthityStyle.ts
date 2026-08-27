import type { LightSpecification } from '@maplibre/maplibre-react-native';

import {
  lerpRgb,
  rgbHex,
  type Rgb,
  type SolarCycle,
} from '../world/solarCycle';
import {
  calculateMoonSurfaceLight,
  moonHorizontalPositionForCycle,
} from '../world/celestialSky';
import type { RegionalWeather } from '../world/regionalWeather';

export type MapLibreWaterAppearance = {
  baseColor: string;
  edgeColor: string;
  reflectionColor: string;
  reflectionOpacity: number;
  shimmerAmplitude: number;
  reflectionAzimuthDeg: number;
  reflectionTranslate: readonly [number, number];
  waterwayGlowOpacity: number;
};

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function mixRgb(
  day: Rgb,
  night: Rgb,
  amount: number
): string {
  const t = clamp01(amount);
  return rgbHex([
    Math.round(day[0] + (night[0] - day[0]) * t),
    Math.round(day[1] + (night[1] - day[1]) * t),
    Math.round(day[2] + (night[2] - day[2]) * t),
  ]);
}

/** Map-anchored pixel offset: north is up, east is right. */
export function waterLightVectorForAzimuth(
  azimuthDeg: number,
  distance: number
): readonly [number, number] {
  const radians = (azimuthDeg * Math.PI) / 180;
  return [Math.sin(radians) * distance, -Math.cos(radians) * distance];
}

export function mapLibreWaterAppearance(
  cycle: SolarCycle,
  weather?: RegionalWeather
): MapLibreWaterAppearance {
  const night = 1 - cycle.daylight;
  const weatherDimming = weather
    ? clamp01(weather.cloudCover * 0.5 + weather.intensity * 0.24)
    : 0;
  const rainRipples =
    weather?.condition === 'rain' || weather?.condition === 'storm'
      ? weather.intensity
      : 0;
  const warm =
    cycle.phase === 'dawn' ||
    cycle.phase === 'sunrise' ||
    cycle.phase === 'golden' ||
    cycle.phase === 'sunset' ||
    cycle.phase === 'dusk'
      ? 1
      : 0;
  const moon = moonHorizontalPositionForCycle(cycle);
  const moonlight = calculateMoonSurfaceLight(moon, cycle.daylight).strength;
  const useMoon = cycle.daylight < 0.22;
  const daylightReflection = clamp01((cycle.elevationDeg + 4) / 34);
  const sourceStrength = useMoon ? moonlight : daylightReflection;
  const sourceAzimuth = useMoon ? moon.azimuthDeg : cycle.azimuthDeg;
  const reflectionDistance = 0.9 + sourceStrength * 3.2 + warm * 0.8;
  const reflectionRgb = useMoon
    ? lerpRgb(cycle.colors.skyHorizon, cycle.colors.moon, 0.72)
    : lerpRgb(
        cycle.colors.skyHorizon,
        cycle.colors.sunGlow,
        warm > 0 ? 0.78 : 0.42
      );

  return {
    baseColor: mixRgb(
      [53, 146, 191],
      [2, 8, 27],
      night * 0.95 + weatherDimming * 0.28
    ),
    edgeColor: mixRgb(
      warm > 0 ? [255, 205, 154] : [206, 241, 245],
      [119, 166, 234],
      night * 0.72 + weatherDimming * 0.18
    ),
    reflectionColor: rgbHex(reflectionRgb),
    reflectionOpacity:
      (useMoon
        ? 0.04 + moonlight * 0.28
        : 0.09 + cycle.daylight * 0.09 + warm * 0.15) *
      (1 - weatherDimming * 0.58),
    shimmerAmplitude:
      (useMoon
        ? 0.012 + moonlight * 0.025
        : 0.014 + warm * 0.018) +
      rainRipples * 0.035,
    reflectionAzimuthDeg: sourceAzimuth,
    reflectionTranslate: waterLightVectorForAzimuth(
      sourceAzimuth,
      reflectionDistance
    ),
    waterwayGlowOpacity: useMoon
      ? 0.1 + moonlight * 0.24
      : 0.11 + warm * 0.2,
  };
}

export function mapLibreSurfacePalette(cycle: SolarCycle, weather?: RegionalWeather) {
  const night = 1 - cycle.daylight;
  const weatherDimming = weather
    ? clamp01(weather.cloudCover * 0.42 + weather.intensity * 0.25)
    : 0;
  const surfaceDarkness = clamp01(night + weatherDimming * 0.24);
  const water = mapLibreWaterAppearance(cycle, weather);
  const warm =
    cycle.phase === 'sunrise' || cycle.phase === 'sunset' || cycle.phase === 'golden'
      ? 0.32
      : 0;

  return {
    water: water.baseColor,
    waterEdge: water.edgeColor,
    park: mixRgb([142, 194, 137], [5, 31, 20], surfaceDarkness * 0.84),
    wood: mixRgb([119, 173, 119], [4, 25, 17], surfaceDarkness * 0.86),
    grass: mixRgb([174, 207, 151], [8, 34, 22], surfaceDarkness * 0.82),
    building: mixRgb(
      [225 + Math.round(warm * 22), 218 + Math.round(warm * 10), 202],
      [43, 41, 43],
      surfaceDarkness * 0.78
    ),
    buildingRoof: mixRgb([239, 234, 219], [59, 53, 47], surfaceDarkness * 0.74),
    windowGlow: mixRgb([255, 222, 143], [226, 183, 91], night * 0.2),
  };
}

export function mapLibreLightForSolarCycle(
  cycle: SolarCycle,
  weather?: RegionalWeather
): LightSpecification {
  const night = 1 - cycle.daylight;
  const weatherDimming = weather
    ? clamp01(weather.cloudCover * 0.4 + weather.intensity * 0.3)
    : 0;
  const polar = Math.max(18, Math.min(82, 90 - cycle.elevationDeg));
  return {
    anchor: 'map',
    color:
      weather?.condition === 'storm'
        ? '#b4c0c7'
        : night > 0.58
          ? '#a9c4ef'
          : '#fff1d2',
    intensity: (0.26 + cycle.daylight * 0.38) * (1 - weatherDimming * 0.42),
    position: [1.5, cycle.azimuthDeg, polar],
  };
}
