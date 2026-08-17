export type SolarPhase =
  | 'night'
  | 'dawn'
  | 'sunrise'
  | 'day'
  | 'golden'
  | 'sunset'
  | 'dusk';

export type SolarPreviewMode = 'real' | 'dawn' | 'day' | 'sunset' | 'night';

export type Rgb = readonly [number, number, number];

export type SolarPalette = {
  /** Translucent wash over the map / world. */
  worldTint: Rgb;
  worldTintAlpha: number;
  skyTop: Rgb;
  skyHorizon: Rgb;
  haze: Rgb;
  hazeAlpha: number;
  sun: Rgb;
  sunGlow: Rgb;
  moon: Rgb;
  vignette: Rgb;
  vignetteAlpha: number;
  starAlpha: number;
};

export type SolarCycle = {
  /** Present only for visual DEV previews; production geography always leaves it undefined. */
  previewMode?: Exclude<SolarPreviewMode, 'real'>;
  phase: SolarPhase;
  timestampMs: number;
  observerLatitudeDeg: number;
  observerLongitudeDeg: number;
  /** Device-local clock hour, 0–24. */
  localHour: number;
  elevationDeg: number;
  azimuthDeg: number;
  /** 0 = night, 1 = high sun. */
  daylight: number;
  isMorning: boolean;
  /** Synodic lunar phase: 0 = new moon, 0.5 = full moon. */
  moonPhase: number;
  colors: SolarPalette;
};

const SOLAR_PREVIEW_PRESETS: Record<
  Exclude<SolarPreviewMode, 'real'>,
  {
    localHour: number;
    elevationDeg: number;
    azimuthDeg: number;
    isMorning: boolean;
  }
> = {
  dawn: { localHour: 5.5, elevationDeg: -6, azimuthDeg: 72, isMorning: true },
  day: { localHour: 12, elevationDeg: 48, azimuthDeg: 180, isMorning: true },
  sunset: { localHour: 20.5, elevationDeg: 0.8, azimuthDeg: 288, isMorning: false },
  night: { localHour: 0, elevationDeg: -18, azimuthDeg: 0, isMorning: false },
};

type SolarKeyframe = {
  elevation: number;
  morning: SolarPalette;
  evening: SolarPalette;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return [
    Math.round(lerp(a[0], b[0], t)),
    Math.round(lerp(a[1], b[1], t)),
    Math.round(lerp(a[2], b[2], t)),
  ];
}

export function rgbCss(rgb: Rgb, alpha = 1): string {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

export function rgbHex(rgb: Rgb): string {
  return `#${rgb.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

const NIGHT: SolarPalette = {
  worldTint: [5, 10, 30],
  worldTintAlpha: 0.58,
  skyTop: [6, 10, 28],
  skyHorizon: [18, 28, 62],
  haze: [40, 56, 98],
  hazeAlpha: 0.28,
  sun: [255, 214, 150],
  sunGlow: [90, 110, 180],
  moon: [226, 232, 248],
  vignette: [2, 4, 14],
  vignetteAlpha: 0.46,
  starAlpha: 0.72,
};

const DAWN: SolarPalette = {
  worldTint: [48, 28, 72],
  worldTintAlpha: 0.34,
  skyTop: [28, 24, 68],
  skyHorizon: [255, 146, 168],
  haze: [255, 176, 148],
  hazeAlpha: 0.38,
  sun: [255, 186, 132],
  sunGlow: [255, 120, 150],
  moon: [230, 226, 240],
  vignette: [18, 10, 32],
  vignetteAlpha: 0.32,
  starAlpha: 0.18,
};

const SUNRISE: SolarPalette = {
  worldTint: [255, 132, 64],
  worldTintAlpha: 0.2,
  skyTop: [74, 92, 168],
  skyHorizon: [255, 164, 78],
  haze: [255, 196, 110],
  hazeAlpha: 0.4,
  sun: [255, 214, 120],
  sunGlow: [255, 150, 70],
  moon: [240, 230, 220],
  vignette: [40, 18, 12],
  vignetteAlpha: 0.22,
  starAlpha: 0,
};

const DAY: SolarPalette = {
  worldTint: [186, 214, 255],
  worldTintAlpha: 0.05,
  skyTop: [118, 176, 232],
  skyHorizon: [198, 226, 248],
  haze: [230, 240, 250],
  hazeAlpha: 0.18,
  sun: [255, 244, 196],
  sunGlow: [255, 228, 150],
  moon: [240, 240, 246],
  vignette: [20, 32, 28],
  vignetteAlpha: 0.14,
  starAlpha: 0,
};

const NOON: SolarPalette = {
  worldTint: [210, 228, 255],
  worldTintAlpha: 0.03,
  skyTop: [86, 162, 228],
  skyHorizon: [186, 220, 246],
  haze: [236, 244, 252],
  hazeAlpha: 0.12,
  sun: [255, 250, 220],
  sunGlow: [255, 236, 170],
  moon: [240, 240, 246],
  vignette: [16, 28, 24],
  vignetteAlpha: 0.12,
  starAlpha: 0,
};

const GOLDEN: SolarPalette = {
  worldTint: [255, 150, 64],
  worldTintAlpha: 0.18,
  skyTop: [92, 118, 186],
  skyHorizon: [255, 152, 72],
  haze: [255, 186, 96],
  hazeAlpha: 0.36,
  sun: [255, 196, 96],
  sunGlow: [255, 128, 48],
  moon: [240, 228, 214],
  vignette: [36, 16, 8],
  vignetteAlpha: 0.2,
  starAlpha: 0,
};

const DUSK: SolarPalette = {
  worldTint: [42, 18, 68],
  worldTintAlpha: 0.38,
  skyTop: [18, 16, 48],
  skyHorizon: [255, 92, 118],
  haze: [186, 82, 140],
  hazeAlpha: 0.34,
  sun: [255, 150, 110],
  sunGlow: [210, 70, 120],
  moon: [226, 228, 246],
  vignette: [10, 6, 22],
  vignetteAlpha: 0.36,
  starAlpha: 0.28,
};

const KEYFRAMES: SolarKeyframe[] = [
  { elevation: -18, morning: NIGHT, evening: NIGHT },
  { elevation: -10, morning: { ...NIGHT, skyHorizon: [42, 36, 88], starAlpha: 0.4 }, evening: DUSK },
  { elevation: -5, morning: DAWN, evening: DUSK },
  { elevation: -0.4, morning: SUNRISE, evening: GOLDEN },
  { elevation: 7, morning: SUNRISE, evening: GOLDEN },
  { elevation: 22, morning: DAY, evening: DAY },
  { elevation: 52, morning: NOON, evening: NOON },
];

function mixPalette(a: SolarPalette, b: SolarPalette, t: number): SolarPalette {
  const k = clamp(t, 0, 1);
  return {
    worldTint: lerpRgb(a.worldTint, b.worldTint, k),
    worldTintAlpha: lerp(a.worldTintAlpha, b.worldTintAlpha, k),
    skyTop: lerpRgb(a.skyTop, b.skyTop, k),
    skyHorizon: lerpRgb(a.skyHorizon, b.skyHorizon, k),
    haze: lerpRgb(a.haze, b.haze, k),
    hazeAlpha: lerp(a.hazeAlpha, b.hazeAlpha, k),
    sun: lerpRgb(a.sun, b.sun, k),
    sunGlow: lerpRgb(a.sunGlow, b.sunGlow, k),
    moon: lerpRgb(a.moon, b.moon, k),
    vignette: lerpRgb(a.vignette, b.vignette, k),
    vignetteAlpha: lerp(a.vignetteAlpha, b.vignetteAlpha, k),
    starAlpha: lerp(a.starAlpha, b.starAlpha, k),
  };
}

export function paletteForElevation(elevationDeg: number, isMorning: boolean): SolarPalette {
  const side = isMorning ? 'morning' : 'evening';
  if (elevationDeg <= KEYFRAMES[0].elevation) return KEYFRAMES[0][side];
  const last = KEYFRAMES[KEYFRAMES.length - 1];
  if (elevationDeg >= last.elevation) return last[side];

  for (let i = 1; i < KEYFRAMES.length; i++) {
    const prev = KEYFRAMES[i - 1];
    const next = KEYFRAMES[i];
    if (elevationDeg <= next.elevation) {
      const t = (elevationDeg - prev.elevation) / (next.elevation - prev.elevation);
      return mixPalette(prev[side], next[side], t);
    }
  }
  return last[side];
}

export function phaseForElevation(elevationDeg: number, isMorning: boolean): SolarPhase {
  if (elevationDeg < -10) return 'night';
  if (elevationDeg < -4) return isMorning ? 'dawn' : 'dusk';
  if (elevationDeg < 6) return isMorning ? 'sunrise' : 'sunset';
  if (elevationDeg < 16 && !isMorning) return 'golden';
  return 'day';
}

function wrapDeg(value: number): number {
  return ((value % 360) + 360) % 360;
}

const SYNODIC_MONTH_DAYS = 29.53058867;
const KNOWN_NEW_MOON_UTC_MS = Date.UTC(2000, 0, 6, 18, 14, 0);

/** Lightweight visual phase; accurate enough for the atmospheric moon disc. */
export function moonPhaseForDate(date: Date): number {
  const daysSinceNewMoon = (date.getTime() - KNOWN_NEW_MOON_UTC_MS) / 86400000;
  return ((daysSinceNewMoon / SYNODIC_MONTH_DAYS) % 1 + 1) % 1;
}

/**
 * Apparent solar position from device clock + geographic coordinates.
 * Timezone is implicit in `Date` (local offset); longitude sets true solar hour.
 */
export function solarPosition(
  date: Date,
  latitudeDeg: number,
  longitudeDeg: number
): { elevationDeg: number; azimuthDeg: number } {
  const lat = (latitudeDeg * Math.PI) / 180;
  const jd = date.getTime() / 86400000 + 2440587.5;
  const n = jd - 2451545.0;
  const L = wrapDeg(280.46 + 0.9856474 * n);
  const gRad = (wrapDeg(357.528 + 0.9856003 * n) * Math.PI) / 180;
  const lambdaRad =
    ((L + 1.915 * Math.sin(gRad) + 0.02 * Math.sin(2 * gRad)) * Math.PI) / 180;
  const epsilonRad = ((23.439 - 0.0000004 * n) * Math.PI) / 180;
  const declination = Math.asin(Math.sin(epsilonRad) * Math.sin(lambdaRad));
  const rightAscension = Math.atan2(
    Math.cos(epsilonRad) * Math.sin(lambdaRad),
    Math.cos(lambdaRad)
  );

  const gmst = wrapDeg(280.46061837 + 360.98564736629 * n);
  const lstRad = (wrapDeg(gmst + longitudeDeg) * Math.PI) / 180;
  const hourAngle = lstRad - rightAscension;

  const elevation = Math.asin(
    Math.sin(lat) * Math.sin(declination) +
      Math.cos(lat) * Math.cos(declination) * Math.cos(hourAngle)
  );
  const azimuth = Math.atan2(
    Math.sin(hourAngle),
    Math.cos(hourAngle) * Math.sin(lat) - Math.tan(declination) * Math.cos(lat)
  );

  return {
    elevationDeg: (elevation * 180) / Math.PI,
    azimuthDeg: wrapDeg((azimuth * 180) / Math.PI + 180),
  };
}

export function resolveSolarCycle(
  date: Date,
  latitudeDeg?: number | null,
  longitudeDeg?: number | null
): SolarCycle {
  const localHour = date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
  const hasGeo =
    typeof latitudeDeg === 'number' &&
    Number.isFinite(latitudeDeg) &&
    typeof longitudeDeg === 'number' &&
    Number.isFinite(longitudeDeg);

  const fallbackLat = 52.52;
  const fallbackLng = (12 - localHour) * 15;
  const lat = hasGeo ? latitudeDeg : fallbackLat;
  const lng = hasGeo ? longitudeDeg : fallbackLng;
  const { elevationDeg, azimuthDeg } = solarPosition(date, lat, lng);
  const isMorning = localHour < 12;
  const daylight = clamp((elevationDeg + 6) / 46, 0, 1);

  return {
    phase: phaseForElevation(elevationDeg, isMorning),
    timestampMs: date.getTime(),
    observerLatitudeDeg: lat,
    observerLongitudeDeg: lng,
    localHour,
    elevationDeg,
    azimuthDeg,
    daylight,
    isMorning,
    moonPhase: moonPhaseForDate(date),
    colors: paletteForElevation(elevationDeg, isMorning),
  };
}

/** Visual-only DEV preview. Geographic production time remains untouched in `real`. */
export function applySolarPreview(
  cycle: SolarCycle,
  mode: SolarPreviewMode
): SolarCycle {
  if (mode === 'real') return cycle;

  const preset = SOLAR_PREVIEW_PRESETS[mode];
  const previewDate = new Date(cycle.timestampMs);
  const hour = Math.floor(preset.localHour);
  const minute = Math.round((preset.localHour - hour) * 60);
  previewDate.setHours(hour, minute, 0, 0);
  const daylight = clamp((preset.elevationDeg + 6) / 46, 0, 1);

  return {
    ...cycle,
    previewMode: mode,
    phase: phaseForElevation(preset.elevationDeg, preset.isMorning),
    timestampMs: previewDate.getTime(),
    localHour: preset.localHour,
    elevationDeg: preset.elevationDeg,
    azimuthDeg: preset.azimuthDeg,
    daylight,
    isMorning: preset.isMorning,
    moonPhase: moonPhaseForDate(previewDate),
    colors: paletteForElevation(preset.elevationDeg, preset.isMorning),
  };
}

/** Shortest signed heading delta, −180…180. */
export function headingDeltaDeg(fromDeg: number, toDeg: number): number {
  return ((toDeg - fromDeg + 540) % 360) - 180;
}
