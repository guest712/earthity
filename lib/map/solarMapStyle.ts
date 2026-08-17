import type { MapStyleElement } from 'react-native-maps';

import { rgbHex, type SolarCycle } from '../world/solarCycle';
import { CALM_STANDARD_MAP_STYLE } from './calmMapStyle';

function mixHex(dayHex: string, nightRgb: [number, number, number], nightMix: number): string {
  const raw = dayHex.replace('#', '');
  const r = parseInt(raw.slice(0, 2), 16);
  const g = parseInt(raw.slice(2, 4), 16);
  const b = parseInt(raw.slice(4, 6), 16);
  const t = Math.max(0, Math.min(1, nightMix));
  const hex = (n: number) =>
    Math.round(n)
      .toString(16)
      .padStart(2, '0');
  return `#${hex(r + (nightRgb[0] - r) * t)}${hex(g + (nightRgb[1] - g) * t)}${hex(
    b + (nightRgb[2] - b) * t
  )}`;
}

/**
 * Recolors the calm base map so tiles follow the solar cycle.
 * Night pulls landscape/water toward indigo; dawn/dusk warm the roads.
 */
export function mapStyleForSolarCycle(cycle: SolarCycle): MapStyleElement[] {
  const nightMix = 1 - cycle.daylight;
  const warmMix =
    cycle.phase === 'sunrise' || cycle.phase === 'sunset' || cycle.phase === 'golden'
      ? 0.35
      : cycle.phase === 'dawn' || cycle.phase === 'dusk'
        ? 0.22
        : 0;

  const landscape = mixHex('#e4eddd', [7, 14, 18], nightMix * 0.88);
  const nature = mixHex('#d9e9cf', [7, 22, 17], nightMix * 0.84);
  // Native Google tiles do not expose individual roofs. A restrained warm
  // man-made/POI palette is the closest stable building-light layer.
  const manMade = mixHex('#efeee5', [36, 34, 32], nightMix * 0.78);
  const litPoi = mixHex('#eee8d8', [48, 42, 31], nightMix * 0.76);
  const park = mixHex('#a9d4a5', [6, 28, 19], nightMix * 0.8);
  const road = mixHex('#faf8ef', [25, 27, 34], nightMix * 0.76);
  const highway = mixHex('#efd5a8', [53, 42, 30], nightMix * 0.62 + warmMix * 0.2);
  const water = mixHex('#82b9dc', [5, 13, 34], nightMix * 0.9);
  const roadLabel = mixHex('#667064', [126, 139, 160], nightMix * 0.62);
  const roadStroke = mixHex('#f7f7f1', [8, 10, 18], nightMix * 0.82);

  return [
    ...CALM_STANDARD_MAP_STYLE.filter(
      (rule) =>
        !(
          (rule.featureType === 'landscape' ||
            rule.featureType === 'landscape.natural' ||
            rule.featureType === 'landscape.man_made' ||
            rule.featureType === 'poi.park' ||
            rule.featureType === 'road' ||
            rule.featureType === 'road.highway' ||
            rule.featureType === 'water') &&
          rule.elementType === 'geometry'
        ) &&
        !(
          rule.featureType === 'road' &&
          (rule.elementType === 'labels.text.fill' || rule.elementType === 'labels.text.stroke')
        ) &&
        !(rule.featureType === 'all' && rule.elementType === 'geometry')
    ),
    {
      featureType: 'all',
      elementType: 'geometry',
      stylers: [
        { saturation: Math.round(-8 - nightMix * 18) },
        { lightness: Math.round(6 - nightMix * 42) },
      ],
    },
    { featureType: 'landscape', elementType: 'geometry', stylers: [{ color: landscape }] },
    { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: nature }] },
    { featureType: 'landscape.man_made', elementType: 'geometry', stylers: [{ color: manMade }] },
    { featureType: 'poi', elementType: 'geometry', stylers: [{ color: litPoi }] },
    { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: park }] },
    { featureType: 'road', elementType: 'geometry', stylers: [{ color: road }] },
    { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: highway }] },
    { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: roadLabel }] },
    {
      featureType: 'road',
      elementType: 'labels.text.stroke',
      stylers: [{ color: roadStroke }, { weight: 3 }],
    },
    { featureType: 'water', elementType: 'geometry', stylers: [{ color: water }] },
    {
      featureType: 'water',
      elementType: 'labels.text.fill',
      stylers: [{ color: rgbHex(cycle.colors.skyHorizon) }],
    },
  ];
}
