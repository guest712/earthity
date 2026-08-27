import {
  BlurMask,
  Canvas,
  Circle,
  FillType,
  Group,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Skia,
  useClock,
  vec,
} from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import {
  headingDeltaDeg,
  lerpRgb,
  rgbCss,
  type SolarCycle,
} from '../../lib/world/solarCycle';
import { planetaryHorizonGeometry } from '../../lib/map/mapHorizonGeometry';
import {
  calculateHorizontalStarField,
  calculateMoonSurfaceLight,
  moonHorizontalPositionForCycle,
  projectHorizontalCoordinate,
  projectVisibleStars,
  type ScreenStar,
} from '../../lib/world/celestialSky';
import type { RegionalWeather } from '../../lib/world/regionalWeather';

type Props = {
  cycle: SolarCycle;
  mapMode: '2D' | '3D_Tilt';
  cameraHeadingDeg?: number;
  weather: RegionalWeather;
};

type AtmosphericCloudSeed = {
  y: number;
  width: number;
  height: number;
  speed: number;
  start: number;
  alpha: number;
  blur: number;
};

const CLOUD_SEEDS = [
  { y: 0.29, width: 0.38, height: 52, speed: 0.0032, start: 0.08, alpha: 0.78, blur: 10 },
  { y: 0.47, width: 0.5, height: 68, speed: 0.0021, start: 0.61, alpha: 0.68, blur: 12 },
  { y: 0.66, width: 0.34, height: 48, speed: 0.0038, start: 0.36, alpha: 0.64, blur: 9 },
  { y: 0.83, width: 0.56, height: 62, speed: 0.0016, start: 0.84, alpha: 0.56, blur: 13 },
] as const satisfies readonly AtmosphericCloudSeed[];

const DENSE_CLOUD_SEEDS = [
  ...CLOUD_SEEDS,
  { y: 0.2, width: 0.46, height: 58, speed: 0.0025, start: 0.48, alpha: 0.7, blur: 12 },
  { y: 0.38, width: 0.62, height: 72, speed: 0.0018, start: 0.92, alpha: 0.74, blur: 15 },
] as const satisfies readonly AtmosphericCloudSeed[];

const SURFACE_MIST_SEEDS = [
  { y: 1.02, width: 0.62, height: 29, speed: 0.00135, start: 0.18, alpha: 0.18, blur: 14 },
  { y: 1.24, width: 0.76, height: 33, speed: 0.00092, start: 0.7, alpha: 0.13, blur: 18 },
] as const satisfies readonly AtmosphericCloudSeed[];

const SUN_RAY_SEEDS = [
  { angle: -168, length: 70, width: 3.2, alpha: 0.34, blur: 5, band: 0 },
  { angle: -143, length: 94, width: 5.2, alpha: 0.24, blur: 8, band: 1 },
  { angle: -119, length: 62, width: 2.4, alpha: 0.46, blur: 4, band: 0 },
  { angle: -94, length: 106, width: 5.8, alpha: 0.22, blur: 9, band: 1 },
  { angle: -69, length: 76, width: 3.6, alpha: 0.4, blur: 6, band: 0 },
  { angle: -42, length: 92, width: 4.8, alpha: 0.27, blur: 8, band: 1 },
  { angle: -17, length: 66, width: 2.8, alpha: 0.44, blur: 5, band: 0 },
  { angle: 9, length: 102, width: 5.4, alpha: 0.23, blur: 9, band: 1 },
  { angle: 35, length: 74, width: 3.4, alpha: 0.42, blur: 6, band: 0 },
  { angle: 61, length: 90, width: 4.6, alpha: 0.28, blur: 8, band: 1 },
  { angle: 86, length: 64, width: 2.5, alpha: 0.48, blur: 4, band: 0 },
  { angle: 111, length: 104, width: 5.6, alpha: 0.22, blur: 9, band: 1 },
  { angle: 137, length: 78, width: 3.5, alpha: 0.39, blur: 6, band: 0 },
  { angle: 161, length: 88, width: 4.4, alpha: 0.29, blur: 7, band: 1 },
] as const;

type AnimatedClock = SharedValue<number>;

function SunRayCorona({
  clock,
  centerX,
  centerY,
  color,
  strength,
}: {
  clock: AnimatedClock;
  centerX: number;
  centerY: number;
  color: SolarCycle['colors']['sunGlow'];
  strength: number;
}) {
  const softPulse = useDerivedValue(
    () => strength * (0.88 + Math.sin(clock.value * 0.00052) * 0.12),
    [strength]
  );
  const slowPulse = useDerivedValue(
    () => strength * (0.9 + Math.sin(clock.value * 0.00037 + 2.2) * 0.1),
    [strength]
  );
  const rays = useMemo(
    () =>
      SUN_RAY_SEEDS.map((seed, index) => {
        const angleRad = (seed.angle * Math.PI) / 180;
        const innerRadius = 25 + (index % 3) * 2;
        return {
          ...seed,
          start: vec(
            centerX + Math.cos(angleRad) * innerRadius,
            centerY + Math.sin(angleRad) * innerRadius
          ),
          end: vec(
            centerX + Math.cos(angleRad) * seed.length,
            centerY + Math.sin(angleRad) * seed.length
          ),
        };
      }),
    [centerX, centerY]
  );

  const renderBand = (band: 0 | 1) =>
    rays
      .filter((ray) => ray.band === band)
      .map((ray) => (
        <Line
          key={ray.angle}
          p1={ray.start}
          p2={ray.end}
          color={rgbCss(color, ray.alpha)}
          strokeCap="round"
          strokeWidth={ray.width}
        >
          <BlurMask blur={ray.blur} style="normal" />
        </Line>
      ));

  return (
    <>
      <Group opacity={softPulse}>{renderBand(0)}</Group>
      <Group opacity={slowPulse}>{renderBand(1)}</Group>
    </>
  );
}

function RealStarField({
  clock,
  stars,
}: {
  clock: AnimatedClock;
  stars: readonly ScreenStar[];
}) {
  const twinkleA = useDerivedValue(
    () => 0.84 + Math.sin(clock.value * 0.00113) * 0.16,
    []
  );
  const twinkleB = useDerivedValue(
    () => 0.86 + Math.sin(clock.value * 0.00089 + 2.1) * 0.14,
    []
  );
  const twinkleC = useDerivedValue(
    () => 0.88 + Math.sin(clock.value * 0.00137 + 4.2) * 0.12,
    []
  );

  const renderBand = (band: 0 | 1 | 2) =>
    stars
      .filter((star) => star.twinkleBand === band)
      .map((star) => (
        <Circle
          key={star.id}
          cx={star.x}
          cy={star.y}
          r={star.radius}
          color={rgbCss(star.color, star.opacity)}
        />
      ));

  return (
    <>
      <Group opacity={twinkleA}>{renderBand(0)}</Group>
      <Group opacity={twinkleB}>{renderBand(1)}</Group>
      <Group opacity={twinkleC}>{renderBand(2)}</Group>
    </>
  );
}

function AtmosphericCloud({
  clock,
  seed,
  width,
  horizonPeakY,
  cameraHeadingDeg,
  color,
  opacity,
  driftMultiplier = 1,
}: {
  clock: AnimatedClock;
  seed: AtmosphericCloudSeed;
  width: number;
  horizonPeakY: number;
  cameraHeadingDeg: number;
  color: string;
  opacity: number;
  driftMultiplier?: number;
}) {
  const cloudWidth = Math.max(118, width * seed.width);
  const cloudHeight = seed.height;
  const cloudPath = useMemo(() => {
    const path = Skia.Path.Make();
    path.addOval(Skia.XYWHRect(0, cloudHeight * 0.42, cloudWidth, cloudHeight * 0.58));
    path.addOval(Skia.XYWHRect(cloudWidth * 0.15, cloudHeight * 0.2, cloudWidth * 0.36, cloudHeight * 0.7));
    path.addOval(Skia.XYWHRect(cloudWidth * 0.4, 0, cloudWidth * 0.31, cloudHeight * 0.9));
    path.addOval(Skia.XYWHRect(cloudWidth * 0.62, cloudHeight * 0.3, cloudWidth * 0.28, cloudHeight * 0.62));
    return path;
  }, [cloudHeight, cloudWidth]);
  const transform = useDerivedValue(() => {
    // Keep the next veil close enough that the sky never spends a long stretch
    // completely empty while the layer drifts across a portrait viewport.
    const travel = width + cloudWidth * 1.18;
    const headingShift = (cameraHeadingDeg / 360) * width * 0.18;
    const translateX = ((clock.value * seed.speed * driftMultiplier + seed.start * travel - headingShift) % travel + travel) % travel - cloudWidth;
    return [{ translateX }, { translateY: horizonPeakY * seed.y }];
  }, [cameraHeadingDeg, cloudWidth, driftMultiplier, horizonPeakY, seed.speed, seed.start, seed.y, width]);

  return (
    <Group transform={transform}>
      <Path path={cloudPath} color={color} opacity={opacity * seed.alpha * 0.56}>
        <BlurMask blur={seed.blur * 1.7} style="normal" />
      </Path>
      <Path path={cloudPath} color={color} opacity={opacity * seed.alpha * 0.82}>
        <BlurMask blur={seed.blur * 0.42} style="normal" />
      </Path>
    </Group>
  );
}

function WeatherParticles({
  clock,
  weather,
  width,
  height,
  cameraHeadingDeg,
  daylight,
}: {
  clock: AnimatedClock;
  weather: RegionalWeather;
  width: number;
  height: number;
  cameraHeadingDeg: number;
  daylight: number;
}) {
  const isSnow = weather.condition === 'snow';
  const isWet = weather.condition === 'rain' || weather.condition === 'storm';
  const visible = isSnow || isWet;
  const relativeWind = headingDeltaDeg(cameraHeadingDeg, weather.windDirectionDeg);
  const windLean = Math.sin((relativeWind * Math.PI) / 180);
  const path = useMemo(() => {
    const next = Skia.Path.Make();
    const count = isSnow ? 48 : 72;
    for (let index = 0; index < count; index++) {
      const noiseX = (Math.sin(index * 91.713 + 0.41) + 1) / 2;
      const noiseY = (Math.sin(index * 47.271 + 1.83) + 1) / 2;
      const x = -width * 0.18 + noiseX * width * 1.36;
      const y = -height + noiseY * height * 2;
      if (isSnow) {
        next.addCircle(x, y, 1.1 + (index % 4) * 0.42);
      } else {
        const length = 12 + (index % 5) * 3;
        next.moveTo(x, y);
        next.lineTo(x + windLean * length * 0.62, y + length);
      }
    }
    return next;
  }, [height, isSnow, width, windLean]);
  const transform = useDerivedValue(() => {
    const fallSpeed = isSnow
      ? 0.018 + weather.intensity * 0.018
      : 0.105 + weather.intensity * 0.09;
    const translateY = ((clock.value * fallSpeed) % height + height) % height;
    const translateX = windLean * translateY * (isSnow ? 0.13 : 0.05);
    return [{ translateX }, { translateY }];
  }, [height, isSnow, weather.intensity, windLean]);

  if (!visible || weather.intensity <= 0.04) return null;
  const color = isSnow
    ? rgbCss([242, 248, 252], 0.5 + weather.intensity * 0.36)
    : rgbCss(
        lerpRgb([168, 196, 218], [214, 230, 242], daylight),
        0.3 + weather.intensity * 0.42
      );

  return (
    <Group transform={transform}>
      <Path
        path={path}
        color={color}
        style={isSnow ? 'fill' : 'stroke'}
        strokeWidth={isSnow ? 1 : 1.15}
        strokeCap="round"
      />
    </Group>
  );
}

function SurfaceMistVeil({
  earthClip,
  horizonPeakY,
  height,
  width,
  color,
}: {
  earthClip: ReturnType<typeof Skia.Path.Make>;
  horizonPeakY: number;
  height: number;
  width: number;
  color: SolarCycle['colors']['haze'];
}) {
  const veilHeight = Math.max(115, height * 0.2);
  return (
    <Group clip={earthClip}>
      <Rect
        x={0}
        y={horizonPeakY - 4}
        width={width}
        height={veilHeight}
      >
        <LinearGradient
          start={vec(0, horizonPeakY)}
          end={vec(0, horizonPeakY + veilHeight)}
          colors={[
            rgbCss(color, 0.115),
            rgbCss(color, 0.065),
            rgbCss(color, 0.018),
            rgbCss(color, 0),
          ]}
          positions={[0, 0.24, 0.68, 1]}
        />
      </Rect>
    </Group>
  );
}

function HorizonHaze({
  clock,
  horizonPath,
  horizonPeakY,
  horizonEdgeY,
  hazeWidth,
  color,
  vignetteColor,
  hazeAlpha,
}: {
  clock: AnimatedClock;
  horizonPath: ReturnType<typeof Skia.Path.Make>;
  horizonPeakY: number;
  horizonEdgeY: number;
  hazeWidth: number;
  color: SolarCycle['colors']['haze'];
  vignetteColor: SolarCycle['colors']['vignette'];
  hazeAlpha: number;
}) {
  const breathingOpacity = useDerivedValue(
    () => 0.9 + Math.sin(clock.value * 0.00016) * 0.1,
    []
  );
  const edgeAlpha = 0.32 + hazeAlpha * 0.72;

  return (
    <Group opacity={breathingOpacity}>
      <Path
        path={horizonPath}
        color={rgbCss(color, edgeAlpha)}
        style="stroke"
        strokeWidth={hazeWidth}
      >
        <LinearGradient
          start={vec(0, horizonPeakY - hazeWidth * 0.2)}
          end={vec(0, horizonEdgeY + hazeWidth * 0.88)}
          colors={[
            rgbCss(color, edgeAlpha),
            rgbCss(color, edgeAlpha * 0.64),
            rgbCss(color, edgeAlpha * 0.22),
            rgbCss(vignetteColor, 0),
          ]}
        />
        <BlurMask blur={14} style="normal" />
      </Path>
      <Path
        path={horizonPath}
        color={rgbCss(vignetteColor, 0.22)}
        style="stroke"
        strokeWidth={2.2}
      />
    </Group>
  );
}

function MoonSurfaceGlow({
  earthClip,
  centerX,
  centerY,
  radius,
  color,
  strength,
}: {
  earthClip: ReturnType<typeof Skia.Path.Make>;
  centerX: number;
  centerY: number;
  radius: number;
  color: SolarCycle['colors']['moon'];
  strength: number;
}) {
  if (strength < 0.008) return null;

  return (
    <Group clip={earthClip}>
      <Circle cx={centerX} cy={centerY} r={radius}>
        <RadialGradient
          c={vec(centerX, centerY)}
          r={radius}
          colors={[
            rgbCss(color, strength * 0.2),
            rgbCss([166, 196, 242], strength * 0.09),
            rgbCss([112, 148, 208], strength * 0.025),
            rgbCss(color, 0),
          ]}
          positions={[0, 0.28, 0.68, 1]}
        />
        <BlurMask blur={18} style="normal" />
      </Circle>
    </Group>
  );
}

function RareMeteor({
  clock,
  width,
  horizonPeakY,
  starAlpha,
}: {
  clock: AnimatedClock;
  width: number;
  horizonPeakY: number;
  starAlpha: number;
}) {
  // One short pass every 3.5 minutes. The offset prevents an event on mount.
  const progress = useDerivedValue(() => {
    const phaseMs = (clock.value + 65_000) % 210_000;
    return Math.min(1, Math.max(0, phaseMs / 950));
  }, []);
  const opacity = useDerivedValue(() => {
    const phaseMs = (clock.value + 65_000) % 210_000;
    if (phaseMs >= 950) return 0;
    const envelope = Math.sin((phaseMs / 950) * Math.PI);
    return envelope * starAlpha * 0.9;
  }, [starAlpha]);
  const head = useDerivedValue(() => ({
    x: width * (0.84 - progress.value * 0.32),
    y: horizonPeakY * (0.12 + progress.value * 0.42),
  }), [horizonPeakY, width]);
  const tail = useDerivedValue(() => ({
    x: head.value.x + width * 0.13,
    y: head.value.y - horizonPeakY * 0.19,
  }), [horizonPeakY, width]);

  return (
    <Group opacity={opacity}>
      <Line
        p1={tail}
        p2={head}
        color={rgbCss([192, 218, 255], 0.42)}
        strokeWidth={5}
        strokeCap="round"
      >
        <BlurMask blur={7} style="normal" />
      </Line>
      <Line
        p1={tail}
        p2={head}
        color={rgbCss([248, 252, 255], 0.96)}
        strokeWidth={1.4}
        strokeCap="round"
      />
    </Group>
  );
}

export default function MapAtmosphereOverlay({
  cycle,
  weather,
  mapMode,
  cameraHeadingDeg = 0,
}: Props) {
  const { width, height } = useWindowDimensions();
  const isTilt = mapMode === '3D_Tilt';
  const { colors, elevationDeg, azimuthDeg, daylight } = cycle;

  const horizon = planetaryHorizonGeometry(width, height, isTilt);
  const horizonPeakY = horizon.peakY;
  const earthCx = horizon.centerX;
  const clock = useClock();
  const previewNight = cycle.previewMode === 'night';
  const celestialVisibility = clamp(
    1 - weather.cloudCover * 0.88 - weather.fogDensity * 0.65,
    0.04,
    1
  );
  const effectiveStarAlpha = (previewNight ? 1 : colors.starAlpha) * celestialVisibility;

  const skyPath = useMemo(() => {
    const path = Skia.Path.Make();
    path.addRect(Skia.XYWHRect(0, 0, width, height));
    path.moveTo(0, horizon.edgeY);
    path.cubicTo(
      width * 0.24,
      horizon.controlY,
      width * 0.76,
      horizon.controlY,
      width,
      horizon.edgeY
    );
    path.lineTo(width, height);
    path.lineTo(0, height);
    path.close();
    path.setFillType(FillType.EvenOdd);
    return path;
  }, [height, horizon.controlY, horizon.edgeY, width]);
  const earthClip = useMemo(() => {
    const path = Skia.Path.Make();
    path.moveTo(0, horizon.edgeY);
    path.cubicTo(
      width * 0.24,
      horizon.controlY,
      width * 0.76,
      horizon.controlY,
      width,
      horizon.edgeY
    );
    path.lineTo(width, height);
    path.lineTo(0, height);
    path.close();
    return path;
  }, [height, horizon.controlY, horizon.edgeY, width]);
  const horizonPath = useMemo(() => {
    const path = Skia.Path.Make();
    path.moveTo(0, horizon.edgeY);
    path.cubicTo(
      width * 0.24,
      horizon.controlY,
      width * 0.76,
      horizon.controlY,
      width,
      horizon.edgeY
    );
    return path;
  }, [horizon.controlY, horizon.edgeY, width]);

  const sunDelta = headingDeltaDeg(cameraHeadingDeg, azimuthDeg);
  const sunX = earthCx + (sunDelta / 95) * (width * 0.42);
  const sunLift = isTilt ? clamp(elevationDeg * 2.4, -18, horizonPeakY - 18) : 8;
  const sunY = horizonPeakY - sunLift;
  const showSun = elevationDeg > -8;
  const lowSunBoost = 1 - clamp(Math.abs(elevationDeg) / 42, 0, 1);
  const sunRayStrength = (0.42 + lowSunBoost * 0.32) * celestialVisibility;
  const observationDate = useMemo(() => new Date(cycle.timestampMs), [cycle.timestampMs]);
  const horizontalStars = useMemo(
    () =>
      calculateHorizontalStarField(
        observationDate,
        cycle.observerLatitudeDeg,
        cycle.observerLongitudeDeg
      ),
    [cycle.observerLatitudeDeg, cycle.observerLongitudeDeg, observationDate]
  );
  const visibleStars = useMemo(() => {
    if (!isTilt) return [];
    const projected = projectVisibleStars(
      horizontalStars,
      cameraHeadingDeg,
      width,
      horizonPeakY,
      effectiveStarAlpha
    );
    if (!previewNight) return projected;
    return projected.map((star) => ({
      ...star,
      radius: Math.min(2.8, star.radius * 1.24),
      opacity: Math.min(1, star.opacity * 1.3),
    }));
  }, [
    cameraHeadingDeg,
    effectiveStarAlpha,
    horizonPeakY,
    horizontalStars,
    isTilt,
    previewNight,
    width,
  ]);
  const moonHorizontal = useMemo(
    () => moonHorizontalPositionForCycle(cycle),
    [cycle]
  );
  const moonSurfaceLight = calculateMoonSurfaceLight(moonHorizontal, daylight);
  const moonLightHeadingDelta = headingDeltaDeg(
    cameraHeadingDeg,
    moonHorizontal.azimuthDeg
  );
  const moonLightX =
    earthCx + clamp(moonLightHeadingDelta / 135, -1.25, 1.25) * width * 0.54;
  const moonLightY =
    horizonPeakY +
    height *
      (0.08 + clamp(moonHorizontal.altitudeDeg / 90, 0, 1) * 0.28);
  const moonLightRadius = Math.max(width, height) * 0.48;
  const moonPoint = projectHorizontalCoordinate(
    moonHorizontal.azimuthDeg,
    moonHorizontal.altitudeDeg,
    cameraHeadingDeg,
    width,
    horizonPeakY
  );
  const showMoon = elevationDeg < 8 && moonPoint != null;
  const moonX = moonPoint?.x ?? earthCx;
  const moonY = moonPoint?.y ?? horizonPeakY;
  const moonRadius = 18;
  const moonPhase = moonHorizontal.phase;
  const moonTowardFull = moonPhase <= 0.5 ? moonPhase / 0.5 : (1 - moonPhase) / 0.5;
  const moonShadowDirection = moonPhase <= 0.5 ? 1 : -1;
  const moonShadowX = moonX + moonShadowDirection * moonRadius * 2 * moonTowardFull;
  const moonSkyMix = clamp(moonY / Math.max(1, horizonPeakY + 70), 0, 1);
  const moonShadowColor = rgbCss(
    lerpRgb(colors.skyTop, colors.skyHorizon, moonSkyMix),
    0.96
  );
  const moonClip = useMemo(() => {
    const path = Skia.Path.Make();
    path.addCircle(moonX, moonY, moonRadius);
    return path;
  }, [moonX, moonY]);

  const baseCloudColor = lerpRgb([126, 140, 166], [250, 252, 250], daylight);
  const cloudColor = rgbCss(
    lerpRgb(baseCloudColor, [62, 72, 82], weather.intensity * 0.58),
    1
  );
  // Readable on an actual phone display while remaining a veil rather than a
  // foreground sprite. The previous compounded opacity dropped below 5% for
  // several seeds after blur and was effectively invisible.
  const cloudOpacity = clamp(
    0.08 + weather.cloudCover * 0.76 + weather.intensity * 0.12,
    0,
    1
  );
  const cloudCount = Math.max(1, Math.ceil(weather.cloudCover * DENSE_CLOUD_SEEDS.length));
  const windSign = Math.sin(
    (headingDeltaDeg(cameraHeadingDeg, weather.windDirectionDeg) * Math.PI) / 180
  ) >= 0 ? 1 : -1;
  const cloudDriftMultiplier = windSign * clamp(0.55 + weather.windSpeedKmh / 20, 0.45, 2.8);
  const weatherFogAlpha = clamp(
    weather.fogDensity * 0.62 +
      (weather.condition === 'rain' || weather.condition === 'storm'
        ? weather.intensity * 0.08
        : 0),
    0,
    1
  );

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.overlay]}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Rect x={0} y={0} width={width} height={height} color={rgbCss(colors.worldTint, colors.worldTintAlpha)} />

        {isTilt ? (
          <>
            <Path path={skyPath}>
              <LinearGradient
                start={vec(0, 0)}
                end={vec(0, horizonPeakY + 70)}
                colors={[
                  rgbCss(colors.skyTop, 1),
                  rgbCss(colors.skyTop, 0.98),
                  rgbCss(colors.skyHorizon, 0.96),
                ]}
              />
            </Path>

            <Group clip={skyPath}>
              <RealStarField clock={clock} stars={visibleStars} />
            </Group>

            {effectiveStarAlpha >= 0.2 ? (
              <RareMeteor
                clock={clock}
                width={width}
                horizonPeakY={horizonPeakY}
                starAlpha={effectiveStarAlpha}
              />
            ) : null}

            <Group clip={skyPath}>
              {DENSE_CLOUD_SEEDS.slice(0, cloudCount).map((seed, index) => (
                <AtmosphericCloud
                  key={index}
                  clock={clock}
                  seed={seed}
                  width={width}
                  horizonPeakY={horizonPeakY}
                  cameraHeadingDeg={cameraHeadingDeg}
                  color={cloudColor}
                  opacity={cloudOpacity}
                  driftMultiplier={cloudDriftMultiplier}
                />
              ))}
            </Group>

            {showMoon ? (
              <Group opacity={celestialVisibility}>
                <Circle
                  cx={moonX}
                  cy={moonY}
                  r={54}
                >
                  <RadialGradient
                    c={vec(moonX, moonY)}
                    r={54}
                    colors={[
                      rgbCss(colors.moon, 0.2 + (1 - daylight) * 0.12),
                      rgbCss(colors.moon, 0),
                    ]}
                  />
                </Circle>
                <Group clip={moonClip}>
                  <Circle
                    cx={moonX}
                    cy={moonY}
                    r={moonRadius}
                    color={rgbCss(colors.moon, 0.82 + (1 - daylight) * 0.16)}
                  />
                  <Circle cx={moonX - 5} cy={moonY - 4} r={3.2} color={rgbCss(colors.vignette, 0.14)} />
                  <Circle cx={moonX + 6} cy={moonY + 4} r={2.4} color={rgbCss(colors.vignette, 0.12)} />
                  <Circle cx={moonX - 1} cy={moonY + 7} r={1.8} color={rgbCss(colors.vignette, 0.1)} />
                  <Circle
                    cx={moonShadowX}
                    cy={moonY}
                    r={moonRadius + 0.6}
                    color={moonShadowColor}
                  />
                </Group>
              </Group>
            ) : null}

            {showSun ? (
              <Group clip={skyPath} opacity={celestialVisibility}>
                <SunRayCorona
                  clock={clock}
                  centerX={sunX}
                  centerY={sunY}
                  color={colors.sunGlow}
                  strength={sunRayStrength}
                />
                <Circle cx={sunX} cy={sunY} r={76}>
                  <RadialGradient
                    c={vec(sunX, sunY)}
                    r={76}
                    colors={[
                      rgbCss(colors.sunGlow, 0.42),
                      rgbCss(colors.sunGlow, 0.12),
                      rgbCss(colors.sunGlow, 0),
                    ]}
                  />
                </Circle>
                <Circle cx={sunX} cy={sunY} r={20} color={rgbCss(colors.sun, 0.96)} />
                <Circle cx={sunX - 5} cy={sunY - 6} r={5} color={rgbCss([255, 255, 244], 0.34)} />
              </Group>
            ) : null}

            <MoonSurfaceGlow
              earthClip={earthClip}
              centerX={moonLightX}
              centerY={moonLightY}
              radius={moonLightRadius}
              color={colors.moon}
              strength={moonSurfaceLight.strength * celestialVisibility}
            />

            <SurfaceMistVeil
              earthClip={earthClip}
              horizonPeakY={horizonPeakY}
              height={height}
              width={width}
              color={colors.haze}
            />

            <Group clip={earthClip}>
              {SURFACE_MIST_SEEDS.map((seed, index) => (
                <AtmosphericCloud
                  key={`surface-mist-${index}`}
                  clock={clock}
                  seed={seed}
                  width={width}
                  horizonPeakY={horizonPeakY}
                  cameraHeadingDeg={cameraHeadingDeg}
                  color={rgbCss(colors.haze, 1)}
                  opacity={1}
                />
              ))}
            </Group>

            <HorizonHaze
              clock={clock}
              horizonPath={horizonPath}
              horizonPeakY={horizonPeakY}
              horizonEdgeY={horizon.edgeY}
              hazeWidth={horizon.hazeWidth}
              color={colors.haze}
              vignetteColor={colors.vignette}
              hazeAlpha={colors.hazeAlpha}
            />

            <Path
              path={horizonPath}
              color={rgbCss(colors.skyHorizon, 0.68)}
              style="stroke"
              strokeWidth={1.6}
            />
          </>
        ) : (
          <Rect x={0} y={0} width={width} height={height * 0.16}>
            <LinearGradient
              start={vec(0, 0)}
              end={vec(0, height * 0.16)}
              colors={[rgbCss(colors.skyTop, 0.28), rgbCss(colors.skyHorizon, 0)]}
            />
          </Rect>
        )}

        {weatherFogAlpha > 0.015 ? (
          <Rect
            x={0}
            y={isTilt ? Math.max(0, horizonPeakY * 0.56) : 0}
            width={width}
            height={height}
          >
            <LinearGradient
              start={vec(0, isTilt ? horizonPeakY * 0.58 : 0)}
              end={vec(0, height)}
              colors={[
                rgbCss(colors.haze, weatherFogAlpha * 0.88),
                rgbCss(colors.haze, weatherFogAlpha * 0.5),
                rgbCss(colors.haze, weatherFogAlpha * 0.2),
              ]}
            />
          </Rect>
        ) : null}

        <WeatherParticles
          clock={clock}
          weather={weather}
          width={width}
          height={height}
          cameraHeadingDeg={cameraHeadingDeg}
          daylight={daylight}
        />

        <Rect x={0} y={0} width={width} height={height}>
          <RadialGradient
            c={vec(width / 2, isTilt ? height * 0.7 : height * 0.5)}
            r={Math.max(width, height) * (isTilt ? 0.86 : 0.78)}
            colors={[
              rgbCss(colors.vignette, 0),
              rgbCss(colors.vignette, colors.vignetteAlpha * 0.28),
              rgbCss(colors.vignette, colors.vignetteAlpha),
            ]}
          />
        </Rect>
      </Canvas>
    </View>
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

const styles = StyleSheet.create({
  overlay: {
    zIndex: 4,
  },
});
