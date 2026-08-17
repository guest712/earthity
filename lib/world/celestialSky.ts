import {
  Body,
  Equator,
  Horizon,
  MoonPhase,
  Observer,
} from 'astronomy-engine';

import {
  BRIGHT_STAR_CATALOG,
  type BrightStarTuple,
} from './brightStarCatalog.generated';
import type { SolarCycle } from './solarCycle';

export type HorizontalStar = {
  id: number;
  azimuthDeg: number;
  altitudeDeg: number;
  magnitude: number;
  colorIndex: number;
};

export type ScreenStar = HorizontalStar & {
  x: number;
  y: number;
  radius: number;
  opacity: number;
  color: readonly [number, number, number];
  twinkleBand: 0 | 1 | 2;
};

export type MoonHorizontalPosition = {
  azimuthDeg: number;
  altitudeDeg: number;
  /** 0 = new moon, 0.5 = full moon. */
  phase: number;
};

export type ScreenCoordinate = {
  x: number;
  y: number;
};

export type MoonSurfaceLight = {
  strength: number;
  illuminatedFraction: number;
};

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const SKY_HALF_FOV_DEG = 105;
const SKY_MAX_ALTITUDE_DEG = 62;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function wrapDeg(value: number): number {
  return ((value % 360) + 360) % 360;
}

/** Shortest signed rotation from the camera heading to a celestial azimuth. */
export function celestialHeadingDeltaDeg(fromDeg: number, toDeg: number): number {
  return ((toDeg - fromDeg + 540) % 360) - 180;
}

/** Greenwich mean sidereal angle, sufficient for a mobile sky renderer. */
export function greenwichSiderealAngleDeg(date: Date): number {
  const julianDate = date.getTime() / 86400000 + 2440587.5;
  const daysSinceJ2000 = julianDate - 2451545;
  return wrapDeg(280.46061837 + 360.98564736629 * daysSinceJ2000);
}

export function equatorialToHorizontal(
  date: Date,
  latitudeDeg: number,
  longitudeDeg: number,
  rightAscensionHours: number,
  declinationDeg: number
): { azimuthDeg: number; altitudeDeg: number } {
  const latitude = latitudeDeg * DEG_TO_RAD;
  const declination = declinationDeg * DEG_TO_RAD;
  const localSiderealDeg = greenwichSiderealAngleDeg(date) + longitudeDeg;
  const hourAngle = (localSiderealDeg - rightAscensionHours * 15) * DEG_TO_RAD;

  const altitude = Math.asin(
    Math.sin(latitude) * Math.sin(declination) +
      Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle)
  );
  const azimuth = Math.atan2(
    Math.sin(hourAngle),
    Math.cos(hourAngle) * Math.sin(latitude) -
      Math.tan(declination) * Math.cos(latitude)
  );

  return {
    azimuthDeg: wrapDeg(azimuth * RAD_TO_DEG + 180),
    altitudeDeg: altitude * RAD_TO_DEG,
  };
}

export function calculateHorizontalStarField(
  date: Date,
  latitudeDeg: number,
  longitudeDeg: number,
  catalog: readonly BrightStarTuple[] = BRIGHT_STAR_CATALOG
): HorizontalStar[] {
  return catalog.map(([rightAscensionHours, declinationDeg, magnitude, colorIndex], id) => ({
    id,
    ...equatorialToHorizontal(
      date,
      latitudeDeg,
      longitudeDeg,
      rightAscensionHours,
      declinationDeg
    ),
    magnitude,
    colorIndex,
  }));
}

export function calculateMoonHorizontalPosition(
  date: Date,
  latitudeDeg: number,
  longitudeDeg: number
): MoonHorizontalPosition {
  const observer = new Observer(latitudeDeg, longitudeDeg, 0);
  const equatorial = Equator(Body.Moon, date, observer, true, true);
  const horizontal = Horizon(
    date,
    observer,
    equatorial.ra,
    equatorial.dec,
    'normal'
  );

  return {
    azimuthDeg: horizontal.azimuth,
    altitudeDeg: horizontal.altitude,
    phase: MoonPhase(date) / 360,
  };
}

/** Uses a guaranteed readable full moon only inside the explicit NIGHT DEV preview. */
export function moonHorizontalPositionForCycle(
  cycle: SolarCycle
): MoonHorizontalPosition {
  if (cycle.previewMode === 'night') {
    return {
      azimuthDeg: cycle.azimuthDeg,
      altitudeDeg: 28,
      phase: 0.5,
    };
  }
  return calculateMoonHorizontalPosition(
    new Date(cycle.timestampMs),
    cycle.observerLatitudeDeg,
    cycle.observerLongitudeDeg
  );
}

/** Physically based phase brightness, softened for a readable game map. */
export function calculateMoonSurfaceLight(
  moon: MoonHorizontalPosition,
  daylight: number
): MoonSurfaceLight {
  const illuminatedFraction = (1 - Math.cos(moon.phase * Math.PI * 2)) / 2;
  const readableMoonlight = Math.pow(illuminatedFraction, 0.58);
  const aboveHorizon = clamp((moon.altitudeDeg + 1.2) / 18, 0, 1);
  const night = clamp((0.38 - daylight) / 0.38, 0, 1);

  return {
    illuminatedFraction,
    strength: night * readableMoonlight * aboveHorizon,
  };
}

export function projectHorizontalCoordinate(
  azimuthDeg: number,
  altitudeDeg: number,
  cameraHeadingDeg: number,
  width: number,
  horizonPeakY: number
): ScreenCoordinate | null {
  const headingDelta = celestialHeadingDeltaDeg(cameraHeadingDeg, azimuthDeg);
  if (
    Math.abs(headingDelta) > SKY_HALF_FOV_DEG ||
    altitudeDeg < -1.2 ||
    altitudeDeg > SKY_MAX_ALTITUDE_DEG
  ) {
    return null;
  }

  return {
    x: width / 2 + (headingDelta / SKY_HALF_FOV_DEG) * (width / 2),
    y:
      horizonPeakY -
      (clamp(altitudeDeg, 0, SKY_MAX_ALTITUDE_DEG) / SKY_MAX_ALTITUDE_DEG) *
        (horizonPeakY - 5),
  };
}

export function projectVisibleStars(
  stars: readonly HorizontalStar[],
  cameraHeadingDeg: number,
  width: number,
  horizonPeakY: number,
  starAlpha: number
): ScreenStar[] {
  if (starAlpha < 0.025) return [];
  const limitingMagnitude = 0.8 + starAlpha * 6.7;
  const visible: ScreenStar[] = [];

  for (const star of stars) {
    if (star.magnitude > limitingMagnitude) continue;
    const point = projectHorizontalCoordinate(
      star.azimuthDeg,
      star.altitudeDeg,
      cameraHeadingDeg,
      width,
      horizonPeakY
    );
    if (!point) continue;

    const magnitudeStrength = clamp(
      (limitingMagnitude - star.magnitude + 0.35) / (limitingMagnitude + 1.9),
      0.1,
      1
    );
    const horizonExtinction = clamp((star.altitudeDeg + 2) / 12, 0.18, 1);
    visible.push({
      ...star,
      ...point,
      radius: clamp(0.45 + (2.35 - star.magnitude) * 0.34, 0.42, 2.15),
      opacity: clamp(starAlpha * magnitudeStrength * horizonExtinction * 1.35, 0.04, 0.95),
      color: colorForIndex(star.colorIndex),
      twinkleBand: (star.id % 3) as 0 | 1 | 2,
    });
  }

  return visible;
}

export function colorForIndex(colorIndex: number): readonly [number, number, number] {
  if (colorIndex < -0.18) return [184, 210, 255];
  if (colorIndex < 0.22) return [218, 231, 255];
  if (colorIndex < 0.72) return [248, 245, 238];
  if (colorIndex < 1.25) return [255, 224, 188];
  return [255, 190, 150];
}
