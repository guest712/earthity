import type { MapRef } from '@maplibre/maplibre-react-native';
import {
  Canvas,
  Path,
  Shader,
  Skia,
  useClock,
} from '@shopify/react-native-skia';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { useDerivedValue } from 'react-native-reanimated';

import { mapLibreWaterAppearance } from '../../lib/map/mapLibreEarthityStyle';
import type { SolarCycle } from '../../lib/world/solarCycle';
import type { RegionalWeather } from '../../lib/world/regionalWeather';

type Props = {
  bearingDeg: number;
  cycle: SolarCycle;
  weather: RegionalWeather;
  enabled: boolean;
  height: number;
  mapRef: React.RefObject<MapRef | null>;
  moving: boolean;
  revision: number;
  width: number;
};

type Coordinate = readonly [number, number];
type WaterRing = Coordinate[];

const MAX_FEATURES = 12;
const MAX_PROJECTED_POINTS = 192;
const MAX_POINTS_PER_RING = 32;
const PROJECTION_BATCH_SIZE = 24;

const WATER_SHADER_SOURCE = `
uniform float2 resolution;
uniform float time;
uniform float2 lightDirection;
uniform float4 lightColor;
uniform float strength;

float hash21(float2 p) {
  p = fract(p * float2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

half4 main(float2 position) {
  float2 safeResolution = max(resolution, float2(1.0));
  float2 uv = position / safeResolution;
  float aspect = safeResolution.x / safeResolution.y;
  float2 centered = float2((uv.x - 0.5) * aspect, uv.y - 0.5);

  float2 direction = normalize(lightDirection + float2(0.0001));
  float2 perpendicular = float2(-direction.y, direction.x);
  float along = dot(centered, direction);
  float across = dot(centered, perpendicular);

  // The wide path is the reflected celestial light. It breaks into narrow,
  // irregular streaks so the result reads as moving water instead of a glow.
  float reflectionPath = exp(-abs(across) * 10.8);
  reflectionPath *= smoothstep(-0.78, 0.12, along);

  float waveA = sin(across * 310.0 + along * 37.0 + time * 2.1);
  float waveB = sin(across * 173.0 - along * 61.0 - time * 1.35);
  float waveC = sin(uv.y * 420.0 + sin(uv.x * 34.0 + time * 0.7) * 4.0);
  float wavePeak = smoothstep(0.82, 2.12, waveA + waveB + waveC * 0.58);

  float cells = hash21(floor(float2(uv.x * 34.0, uv.y * 72.0)));
  float brokenStreaks = smoothstep(0.18, 0.86, cells + wavePeak * 0.9);
  float specular = reflectionPath * wavePeak * brokenStreaks;

  // A narrow second reflection band creates short, high-energy glints. It is
  // evaluated in the same shader, so there is no extra Canvas or JS animation.
  float narrowPath = exp(-abs(across) * 25.0);
  float glintWave = 0.5 + 0.5 * sin(
    along * 225.0 + across * 510.0 + time * 3.15
  );
  float glintCells = hash21(
    floor(float2(uv.x * 58.0 + time * 0.22, uv.y * 104.0))
  );
  float glints = narrowPath
    * smoothstep(0.84, 0.99, glintWave)
    * smoothstep(0.56, 0.94, glintCells + wavePeak * 0.34);

  // Fine ripples remain visible away from the main light path, but are kept
  // deliberately faint so land labels and gameplay markers stay readable.
  float fineWave = smoothstep(0.82, 0.99, 0.5 + 0.5 * waveC);
  float ambientRipple = fineWave * (0.032 + reflectionPath * 0.105);
  float alpha = clamp(
    (specular * 0.76 + glints * 0.72 + ambientRipple) * strength,
    0.0,
    0.62
  );

  // Skia expects a premultiplied result. Returning full RGB with a small alpha
  // turns the complete mask into a pale opaque field on Android.
  float finalAlpha = lightColor.a * alpha;
  return half4(lightColor.rgb * finalAlpha, finalAlpha);
}
`;

function isCoordinate(value: unknown): value is Coordinate {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    typeof value[0] === 'number' &&
    Number.isFinite(value[0]) &&
    typeof value[1] === 'number' &&
    Number.isFinite(value[1])
  );
}

function geometryRings(geometry: GeoJSON.Geometry | null): WaterRing[] {
  if (!geometry) return [];
  if (geometry.type === 'Polygon') {
    return geometry.coordinates
      .map((ring) =>
        ring
          .filter(isCoordinate)
          .map((coordinate) => [coordinate[0], coordinate[1]] as Coordinate)
      )
      .filter((ring) => ring.length >= 3);
  }
  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates.flatMap((polygon) =>
      polygon
        .map((ring) =>
          ring
            .filter(isCoordinate)
            .map((coordinate) => [coordinate[0], coordinate[1]] as Coordinate)
        )
        .filter((ring) => ring.length >= 3)
    );
  }
  return [];
}

function sampleRing(ring: WaterRing, remaining: number): WaterRing {
  const target = Math.min(MAX_POINTS_PER_RING, remaining, ring.length);
  if (target < 3) return [];
  if (ring.length <= target) return ring;

  const sampled: Coordinate[] = [];
  const step = (ring.length - 1) / (target - 1);
  for (let index = 0; index < target; index += 1) {
    sampled.push(ring[Math.min(ring.length - 1, Math.round(index * step))]);
  }
  return sampled;
}

function parseHexColor(color: string): readonly [number, number, number, number] {
  const hex = color.replace('#', '');
  const value = Number.parseInt(hex.length === 3
    ? hex.split('').map((part) => `${part}${part}`).join('')
    : hex, 16);
  if (!Number.isFinite(value)) return [0.8, 0.9, 1, 1];
  return [
    ((value >> 16) & 255) / 255,
    ((value >> 8) & 255) / 255,
    (value & 255) / 255,
    1,
  ];
}

export default function MapLibreWaterShaderOverlay({
  bearingDeg,
  cycle,
  weather,
  enabled,
  height,
  mapRef,
  moving,
  revision,
  width,
}: Props) {
  const [waterPath, setWaterPath] = useState<ReturnType<typeof Skia.Path.Make> | null>(null);
  const lastLogKeyRef = useRef('');
  const clock = useClock();
  const effect = useMemo(
    () => Skia.RuntimeEffect.Make(WATER_SHADER_SOURCE),
    []
  );
  const appearance = useMemo(
    () => mapLibreWaterAppearance(cycle, weather),
    [cycle, weather]
  );
  const reflectionColor = useMemo(
    () => parseHexColor(appearance.reflectionColor),
    [appearance.reflectionColor]
  );
  const relativeLightRad =
    ((appearance.reflectionAzimuthDeg - bearingDeg) * Math.PI) / 180;
  const lightDirection = useMemo(
    () => [Math.sin(relativeLightRad), Math.cos(relativeLightRad)] as const,
    [relativeLightRad]
  );
  const shaderStrength = Math.min(
    1.48,
    0.68 + appearance.reflectionOpacity * 3.1 + appearance.shimmerAmplitude * 6
  );
  const uniforms = useDerivedValue(
    () => ({
      resolution: [width, height],
      time: clock.value / 1000,
      lightDirection,
      lightColor: reflectionColor,
      strength: shaderStrength,
    }),
    [height, lightDirection, reflectionColor, shaderStrength, width]
  );

  useEffect(() => {
    if (__DEV__ && !effect) {
      console.warn('[maplibre-water-shader] SkSL compilation failed');
    }
  }, [effect]);

  useEffect(() => {
    // Screen-projected geometry is valid only for the exact camera that made
    // it. Never let the previous mask float above land during a transition.
    if (!enabled || moving) setWaterPath(null);
  }, [enabled, moving]);

  useEffect(() => {
    if (!enabled || moving || width <= 0 || height <= 0 || !mapRef.current) {
      return;
    }

    let cancelled = false;
    const timeout = setTimeout(() => {
      const rebuildPath = async () => {
        const map = mapRef.current;
        if (!map || AppState.currentState !== 'active') return;

        try {
          // The Android native viewport overload currently forwards a null
          // bounds value and can throw before its Promise reaches JS. Passing
          // the explicit viewport avoids that native bridge edge case.
          const features = await map.queryRenderedFeatures(
            [[0, 0], [width, height]],
            // Query the stable style layer. Querying a dynamically inserted
            // React layer can throw inside MapLibre Native on Android.
            { layers: ['water'] }
          );
          const rings = features
            .slice(0, MAX_FEATURES)
            .flatMap((feature) => geometryRings(feature.geometry));
          const path = Skia.Path.Make();
          let projectedPointCount = 0;

          for (const ring of rings) {
            const sampled = sampleRing(
              ring,
              MAX_PROJECTED_POINTS - projectedPointCount
            );
            if (sampled.length < 3) break;
            const points: [number, number][] = [];
            for (
              let batchStart = 0;
              batchStart < sampled.length;
              batchStart += PROJECTION_BATCH_SIZE
            ) {
              const batch = sampled.slice(
                batchStart,
                batchStart + PROJECTION_BATCH_SIZE
              );
              const projectedBatch = await Promise.all(
                batch.map((coordinate) =>
                  map.project([coordinate[0], coordinate[1]])
                )
              );
              if (cancelled) return;
              points.push(...projectedBatch);
              if (batchStart + PROJECTION_BATCH_SIZE < sampled.length) {
                await new Promise<void>((resolve) => setTimeout(resolve, 0));
              }
            }

            path.moveTo(points[0][0], points[0][1]);
            for (let index = 1; index < points.length; index += 1) {
              path.lineTo(points[index][0], points[index][1]);
            }
            path.close();
            projectedPointCount += points.length;
            if (projectedPointCount >= MAX_PROJECTED_POINTS) break;
          }

          if (!cancelled) {
            setWaterPath(projectedPointCount >= 3 ? path : null);
            const logKey = `${features.length}:${projectedPointCount}`;
            if (__DEV__ && logKey !== lastLogKeyRef.current) {
              lastLogKeyRef.current = logKey;
              console.info(
                `[maplibre-water-shader] mask ready: ${features.length} features, ${projectedPointCount} points`
              );
            }
          }
        } catch (error) {
          if (__DEV__) {
            console.warn('[maplibre-water-shader] Unable to rebuild water mask', error);
          }
          if (!cancelled) setWaterPath(null);
        }
      };

      void rebuildPath();
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [enabled, height, mapRef, moving, revision, width]);

  if (!enabled || moving || !effect || !waterPath || width <= 0 || height <= 0) {
    return null;
  }

  return (
    <View pointerEvents="none" style={styles.overlay}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Path path={waterPath}>
          <Shader source={effect} uniforms={uniforms} />
        </Path>
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
  },
});
