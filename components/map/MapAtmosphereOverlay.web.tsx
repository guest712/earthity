import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { rgbCss, type SolarCycle } from '../../lib/world/solarCycle';
import type { RegionalWeather } from '../../lib/world/regionalWeather';
import { planetaryHorizonGeometry } from '../../lib/map/mapHorizonGeometry';

type Props = {
  cycle: SolarCycle;
  mapMode: '2D' | '3D_Tilt';
  cameraHeadingDeg?: number;
  weather: RegionalWeather;
};

export default function MapAtmosphereOverlay({ cycle, mapMode }: Props) {
  const { width, height } = useWindowDimensions();
  const isTilt = mapMode === '3D_Tilt';
  const { colors } = cycle;
  const horizon = planetaryHorizonGeometry(width, height, isTilt);
  const disc = horizon.radius * 2;
  const peakY = horizon.peakY;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: rgbCss(colors.worldTint, colors.worldTintAlpha) },
        ]}
      />
      {isTilt ? (
        <View
          style={{
            position: 'absolute',
            top: peakY - disc / 2,
            left: (width - disc) / 2,
            width: disc,
            height: disc,
            borderRadius: disc / 2,
            backgroundColor: 'transparent',
            borderTopWidth: disc / 2,
            borderLeftWidth: 0,
            borderRightWidth: 0,
            borderBottomWidth: 0,
            borderColor: rgbCss(colors.skyTop, 1),
          }}
        />
      ) : null}
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: isTilt ? peakY + 8 : height * 0.12,
          backgroundColor: rgbCss(colors.skyTop, isTilt ? 1 : 0.26),
        }}
      />
      {isTilt ? (
        <View
          style={{
            position: 'absolute',
            top: peakY - 10,
            left: (width - disc) / 2,
            width: disc,
            height: disc,
            borderRadius: disc / 2,
            borderWidth: isTilt ? Math.max(18, horizon.hazeWidth * 0.2) : 0,
            borderColor: rgbCss(colors.skyHorizon, 0.16),
            backgroundColor: 'transparent',
          }}
        />
      ) : null}
    </View>
  );
}
